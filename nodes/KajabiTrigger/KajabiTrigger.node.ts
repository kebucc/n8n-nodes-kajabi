import {
	NodeOperationError,
	type IHookFunctions,
	type IWebhookFunctions,
	type INodeType,
	type INodeTypeDescription,
	type IWebhookResponseData,
} from 'n8n-workflow';

const KAJABI_API_BASE = 'https://api.kajabi.com';

const NATIVE_API_EVENTS = new Set(['tagAdded', 'tagRemoved']);

const EVENT_TO_KAJABI: Record<string, string> = {
	tagAdded: 'tag_added',
	tagRemoved: 'tag_removed',
};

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

export class KajabiTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Kajabi Trigger',
		name: 'kajabiTrigger',
		// eslint-disable-next-line n8n-nodes-base/node-class-description-icon-not-svg
		icon: 'file:kajabi.png',
		group: ['trigger'],
		version: 1,
		description: 'Starts the workflow when Kajabi events occur via webhooks',
		subtitle: '={{$parameter["event"]}}',
		defaults: {
			name: 'Kajabi Trigger',
		},
		inputs: [],
		outputs: ['main'],
		credentials: [
			{
				name: 'kajabiOAuth2Api',
				required: true,
				displayOptions: {
					show: {
						authentication: ['oAuth2'],
						event: ['tagAdded', 'tagRemoved'],
					},
				},
			},
			{
				name: 'kajabiApi',
				required: true,
				displayOptions: {
					show: {
						authentication: ['apiKey'],
						event: ['tagAdded', 'tagRemoved'],
					},
				},
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				options: [
					{
						name: 'Tag Added',
						value: 'tagAdded',
						description: 'Triggered when a tag is added to a contact (auto-registered via Kajabi API)',
					},
					{
						name: 'Tag Removed',
						value: 'tagRemoved',
						description: 'Triggered when a tag is removed from a contact (auto-registered via Kajabi API)',
					},
					{
						name: 'Form Submission',
						value: 'formSubmission',
						description: 'Triggered when a Kajabi form is submitted (manual setup in Kajabi form settings)',
					},
					{
						name: 'Any Webhook',
						value: 'anyWebhook',
						description: 'Receives any webhook payload from Kajabi (manual setup)',
					},
				],
				default: 'tagAdded',
				required: true,
				description: 'The type of event to listen for',
			},
			{
				displayName: 'Authentication',
				name: 'authentication',
				type: 'options',
				options: [
					{
						name: 'OAuth2',
						value: 'oAuth2',
						description: 'Use OAuth2 with Client Credentials (recommended for hooks API)',
					},
					{
						name: 'API Key',
						value: 'apiKey',
						description: 'Use a User API Key (may lack scope to manage hooks)',
					},
				],
				default: 'oAuth2',
				displayOptions: {
					show: {
						event: ['tagAdded', 'tagRemoved'],
					},
				},
			},
			{
				displayName: 'Tag Filter (Optional)',
				name: 'tagFilter',
				type: 'string',
				default: '',
				placeholder: 'e.g. 12345',
				displayOptions: {
					show: {
						event: ['tagAdded', 'tagRemoved'],
					},
				},
				description:
					'Optional Kajabi tag ID to filter events. Leave empty to receive events for all tags.',
			},
			{
				displayName:
					'This event auto-registers a webhook in Kajabi when the workflow is activated and removes it on deactivation. Make sure your Kajabi API credential includes a valid Site ID.',
				name: 'autoNotice',
				type: 'notice',
				default: '',
				displayOptions: {
					show: {
						event: ['tagAdded', 'tagRemoved'],
					},
				},
			},
			{
				displayName:
					'Manual setup: copy the webhook URL above and paste it into your Kajabi Form settings under "Webhook URL".',
				name: 'setupNotice',
				type: 'notice',
				default: '',
				displayOptions: {
					show: {
						event: ['formSubmission'],
					},
				},
			},
			{
				displayName:
					'Manual setup: paste this webhook URL anywhere in Kajabi (e.g. an Automation action) to receive arbitrary payloads.',
				name: 'genericNotice',
				type: 'notice',
				default: '',
				displayOptions: {
					show: {
						event: ['anyWebhook'],
					},
				},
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
						default: true,
						description: 'Whether to flatten nested webhook data for easier access',
					},
					{
						displayName: 'Include Raw Body',
						name: 'includeRawBody',
						type: 'boolean',
						default: false,
						description: 'Whether to include the raw request body in the output',
					},
				],
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const event = this.getNodeParameter('event') as string;

				if (!NATIVE_API_EVENTS.has(event)) {
					return true;
				}

				const authentication = this.getNodeParameter('authentication', 'oAuth2') as string;
				const credentialName = authentication === 'apiKey' ? 'kajabiApi' : 'kajabiOAuth2Api';
				const webhookUrl = this.getNodeWebhookUrl('default');
				const kajabiEvent = EVENT_TO_KAJABI[event];
				const webhookData = this.getWorkflowStaticData('node');

				const response = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					credentialName,
					{
						method: 'GET',
						url: `${KAJABI_API_BASE}/v1/hooks`,
						qs: {
							'filter[event_eq]': kajabiEvent,
							'page[size]': 100,
						},
						json: true,
					},
				)) as { data?: Array<{ id: string; attributes?: { target_url?: string } }> };

				const match = response.data?.find(
					(hook) => hook.attributes?.target_url === webhookUrl,
				);

				if (match) {
					webhookData.webhookId = match.id;
					return true;
				}

				return false;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const event = this.getNodeParameter('event') as string;

				if (!NATIVE_API_EVENTS.has(event)) {
					return true;
				}

				const authentication = this.getNodeParameter('authentication', 'oAuth2') as string;
				const credentialName = authentication === 'apiKey' ? 'kajabiApi' : 'kajabiOAuth2Api';

				const credentials = await this.getCredentials(credentialName);
				const siteId = (credentials.siteId as string) ?? '';
				if (!siteId) {
					throw new NodeOperationError(
						this.getNode(),
						'Site ID is required in your Kajabi credential to auto-register webhooks for tag events.',
					);
				}

				const tagFilter = this.getNodeParameter('tagFilter', '') as string;
				const webhookUrl = this.getNodeWebhookUrl('default');
				const kajabiEvent = EVENT_TO_KAJABI[event];
				const webhookData = this.getWorkflowStaticData('node');

				const attributes: Record<string, unknown> = {
					target_url: webhookUrl,
					event: kajabiEvent,
				};
				if (tagFilter) {
					const parsed = Number(tagFilter);
					attributes.resource_id = Number.isFinite(parsed) ? parsed : tagFilter;
				}

				const response = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					credentialName,
					{
						method: 'POST',
						url: `${KAJABI_API_BASE}/v1/hooks`,
						body: {
							data: {
								type: 'hooks',
								attributes,
								relationships: {
									site: {
										data: {
											id: siteId,
											type: 'sites',
										},
									},
								},
							},
						},
						json: true,
					},
				)) as { data?: { id?: string } };

				if (!response.data?.id) {
					throw new NodeOperationError(
						this.getNode(),
						'Kajabi webhook creation did not return an id.',
					);
				}

				webhookData.webhookId = response.data.id;
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const event = this.getNodeParameter('event') as string;

				if (!NATIVE_API_EVENTS.has(event)) {
					return true;
				}

				const authentication = this.getNodeParameter('authentication', 'oAuth2') as string;
				const credentialName = authentication === 'apiKey' ? 'kajabiApi' : 'kajabiOAuth2Api';
				const webhookData = this.getWorkflowStaticData('node');
				const webhookId = webhookData.webhookId as string | undefined;

				if (!webhookId) {
					return true;
				}

				try {
					await this.helpers.httpRequestWithAuthentication.call(this, credentialName, {
						method: 'DELETE',
						url: `${KAJABI_API_BASE}/v1/hooks/${webhookId}`,
						json: true,
					});
				} catch (error) {
					return false;
				}

				delete webhookData.webhookId;
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const body = this.getBodyData();
		const options = this.getNodeParameter('options', {}) as {
			flattenResponse?: boolean;
			includeRawBody?: boolean;
		};

		let responseData = body;

		if (options.flattenResponse !== false) {
			responseData = flattenObject(body as Record<string, unknown>) as typeof body;
		}

		if (options.includeRawBody) {
			const req = this.getRequestObject();
			responseData = {
				...responseData,
				_rawBody: req.body,
			};
		}

		return {
			workflowData: [this.helpers.returnJsonArray(responseData)],
		};
	}
}
