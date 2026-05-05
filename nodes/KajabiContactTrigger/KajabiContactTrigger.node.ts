import {
	type IDataObject,
	type IPollFunctions,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
} from 'n8n-workflow';

const KAJABI_API_BASE = 'https://api.kajabi.com';

interface KajabiContact {
	id: string;
	type: string;
	attributes: {
		created_at?: string;
		updated_at?: string;
		[key: string]: unknown;
	};
	relationships?: Record<string, unknown>;
}

interface KajabiContactsResponse {
	data?: KajabiContact[];
}

const MAX_FLATTEN_DEPTH = 64;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function flattenObject(
	obj: Record<string, unknown>,
	prefix = '',
	separator = '.',
	depth = 0,
): Record<string, unknown> {
	const result: Record<string, unknown> = Object.create(null);
	if (depth >= MAX_FLATTEN_DEPTH) return result;

	for (const [key, value] of Object.entries(obj)) {
		if (FORBIDDEN_KEYS.has(key)) continue;
		const newKey = prefix ? `${prefix}${separator}${key}` : key;

		if (value && typeof value === 'object' && !Array.isArray(value)) {
			Object.assign(
				result,
				flattenObject(value as Record<string, unknown>, newKey, separator, depth + 1),
			);
		} else {
			result[newKey] = value;
		}
	}

	return result;
}

export class KajabiContactTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Kajabi Contact Trigger',
		name: 'kajabiContactTrigger',
		// eslint-disable-next-line n8n-nodes-base/node-class-description-icon-not-svg
		icon: 'file:kajabi.png',
		group: ['trigger'],
		version: 1,
		description:
			'Polls Kajabi for newly created or updated contacts. Use the webhook-based "Kajabi Trigger" when possible.',
		subtitle: '={{$parameter["event"]}}',
		defaults: {
			name: 'Kajabi Contact Trigger',
		},
		polling: true,
		inputs: [],
		outputs: ['main'],
		credentials: [
			{
				name: 'kajabiOAuth2Api',
				required: true,
				displayOptions: {
					show: {
						authentication: ['oAuth2'],
					},
				},
			},
			{
				name: 'kajabiApi',
				required: true,
				displayOptions: {
					show: {
						authentication: ['apiKey'],
					},
				},
			},
		],
		properties: [
			{
				displayName: 'Authentication',
				name: 'authentication',
				type: 'options',
				options: [
					{ name: 'OAuth2', value: 'oAuth2' },
					{ name: 'API Key', value: 'apiKey' },
				],
				default: 'oAuth2',
			},
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				options: [
					{
						name: 'Contact Created',
						value: 'contactCreated',
						description: 'Fires when a new contact is created in Kajabi',
					},
					{
						name: 'Contact Updated',
						value: 'contactUpdated',
						description:
							'Fires when an existing contact is updated. Note: newly created contacts also have updated_at set, so they appear here too.',
					},
				],
				default: 'contactCreated',
				required: true,
			},
			{
				displayName: 'Page Size',
				name: 'pageSize',
				type: 'number',
				typeOptions: {
					minValue: 1,
					maxValue: 100,
				},
				default: 50,
				description: 'Maximum contacts to fetch per poll (Kajabi caps at 100)',
			},
			{
				displayName: 'Trigger On Existing Items',
				name: 'triggerOnExistingItems',
				type: 'boolean',
				default: false,
				description:
					'Whether to emit existing items on the first poll. Default false: first poll seeds the cursor without emitting, so only items created/updated after activation trigger the workflow.',
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Flatten Response',
						name: 'flattenResponse',
						type: 'boolean',
						default: false,
						description: 'Whether to flatten nested attributes into dot.path keys',
					},
					{
						displayName: 'Site ID Filter',
						name: 'siteId',
						type: 'string',
						default: '={{$credentials.siteId}}',
						description:
							'Restrict polling to a specific site (recommended for multi-site accounts)',
					},
				],
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const event = this.getNodeParameter('event') as string;
		const pageSize = this.getNodeParameter('pageSize', 50) as number;
		const triggerOnExisting = this.getNodeParameter('triggerOnExistingItems', false) as boolean;
		const options = this.getNodeParameter('options', {}) as {
			flattenResponse?: boolean;
			siteId?: string;
		};
		const authentication = this.getNodeParameter('authentication', 'oAuth2') as string;
		const credentialName = authentication === 'apiKey' ? 'kajabiApi' : 'kajabiOAuth2Api';

		const cursorField = event === 'contactCreated' ? 'created_at' : 'updated_at';
		const staticData = this.getWorkflowStaticData('node');
		const lastCursor = staticData.lastCursor as string | undefined;
		const seenIds = (staticData.seenIds as string[] | undefined) ?? [];

		const qs: Record<string, string | number> = {
			sort: `-${cursorField}`,
			'page[size]': pageSize,
		};
		// Use _gte and dedup by ID to avoid losing records that share the cursor timestamp
		if (lastCursor) {
			qs[`filter[${cursorField}_gte]`] = lastCursor;
		}
		if (options.siteId) {
			qs['filter[site_id]'] = options.siteId;
		}

		const response = (await this.helpers.httpRequestWithAuthentication.call(this, credentialName, {
			method: 'GET',
			url: `${KAJABI_API_BASE}/v1/contacts`,
			qs,
			json: true,
		})) as KajabiContactsResponse;

		const items = response.data ?? [];

		if (items.length === 0) {
			return null;
		}

		// Compute newest cursor across this poll
		const newestCursor = items.reduce<string | undefined>((acc, item) => {
			const value = item.attributes?.[cursorField] as string | undefined;
			if (!value) return acc;
			if (!acc || value > acc) return value;
			return acc;
		}, undefined);

		// Filter out already-seen IDs (handles overlapping _gte boundary)
		const fresh = items.filter((item) => !seenIds.includes(item.id));

		// Update static data
		if (newestCursor) {
			staticData.lastCursor = newestCursor;
		}
		// Keep enough IDs to dedup across overlapping polls. Sized 3x pageSize so two
		// consecutive polls at the same _gte boundary cannot overflow the buffer.
		const dedupRingSize = Math.max(200, pageSize * 3);
		const newSeen = [...new Set([...seenIds, ...items.map((i) => i.id)])];
		staticData.seenIds = newSeen.slice(-dedupRingSize);

		// On first poll without triggerOnExistingItems, just seed and return null
		if (!lastCursor && !triggerOnExisting) {
			return null;
		}

		if (fresh.length === 0) {
			return null;
		}

		const executionData: INodeExecutionData[] = fresh.map((item) => {
			const raw: IDataObject = { ...item } as IDataObject;
			const json = options.flattenResponse
				? (flattenObject(raw as Record<string, unknown>, '', '.') as IDataObject)
				: raw;
			return { json };
		});

		return [executionData];
	}
}
