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

function flattenObject(obj: Record<string, unknown>, prefix = ''): Record<string, unknown> {
	const result: Record<string, unknown> = {};

	for (const [key, value] of Object.entries(obj)) {
		const newKey = prefix ? `${prefix}_${key}` : key;

		if (value && typeof value === 'object' && !Array.isArray(value)) {
			Object.assign(result, flattenObject(value as Record<string, unknown>, newKey));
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
			'Polls Kajabi for newly created or updated contacts (Kajabi has no native webhook for these events)',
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
					{
						name: 'OAuth2',
						value: 'oAuth2',
						description: 'Use OAuth2 with Client Credentials (recommended)',
					},
					{
						name: 'API Key',
						value: 'apiKey',
						description: 'Use a User API Key',
					},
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
						description: 'Triggered when a new contact is created in Kajabi',
					},
					{
						name: 'Contact Updated',
						value: 'contactUpdated',
						description:
							'Triggered when an existing contact is updated. Note: newly created contacts also have updated_at set, so they appear here too.',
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
				description: 'Maximum number of contacts to fetch per poll (Kajabi caps at 100)',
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
						description: 'Whether to flatten nested attributes into top-level fields',
					},
				],
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const event = this.getNodeParameter('event') as string;
		const pageSize = this.getNodeParameter('pageSize', 50) as number;
		const options = this.getNodeParameter('options', {}) as { flattenResponse?: boolean };
		const authentication = this.getNodeParameter('authentication', 'oAuth2') as string;
		const credentialName = authentication === 'apiKey' ? 'kajabiApi' : 'kajabiOAuth2Api';

		const cursorField = event === 'contactCreated' ? 'created_at' : 'updated_at';
		const staticData = this.getWorkflowStaticData('node');
		const lastCursor = staticData.lastCursor as string | undefined;

		const qs: Record<string, string | number> = {
			sort: `-${cursorField}`,
			'page[size]': pageSize,
		};
		if (lastCursor) {
			qs[`filter[${cursorField}_gt]`] = lastCursor;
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

		const newestCursor = items.reduce<string | undefined>((acc, item) => {
			const value = item.attributes?.[cursorField] as string | undefined;
			if (!value) return acc;
			if (!acc || value > acc) return value;
			return acc;
		}, undefined);

		if (newestCursor) {
			staticData.lastCursor = newestCursor;
		}

		if (!lastCursor) {
			return null;
		}

		const executionData: INodeExecutionData[] = items.map((item) => {
			const raw = item as unknown as IDataObject;
			const json = options.flattenResponse
				? (flattenObject(raw as Record<string, unknown>) as IDataObject)
				: raw;
			return { json };
		});

		return [executionData];
	}
}
