import type {
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	IN8nHttpFullResponse,
	INodeExecutionData,
	INodeProperties,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import {
	buildPaginationFields,
	buildSortField,
	jsonApiPagination,
} from './SharedFields';

async function validateWebhookId(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const value = this.getNodeParameter('webhookId', '') as string;
	const trimmed = `${value}`.trim();
	if (!trimmed) {
		throw new NodeOperationError(
			this.getNode(),
			'webhookId is required and cannot be empty.',
		);
	}
	if (!/^[0-9]+$/.test(trimmed)) {
		throw new NodeOperationError(
			this.getNode(),
			`webhookId must be a numeric ID (got "${trimmed}").`,
		);
	}
	return requestOptions;
}

async function buildWebhookCreateBody(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const targetUrl = this.getNodeParameter('targetUrl', '') as string;
	const event = this.getNodeParameter('event', '') as string;
	const resourceId = this.getNodeParameter('resourceId', '') as string;
	const siteId = this.getNodeParameter('siteId', '') as string;

	if (!targetUrl) throw new NodeOperationError(this.getNode(), 'targetUrl is required');
	if (!event) throw new NodeOperationError(this.getNode(), 'event is required');
	if (!siteId) throw new NodeOperationError(this.getNode(), 'siteId is required');

	const attributes: Record<string, unknown> = {
		target_url: targetUrl,
		event,
	};
	if (resourceId) {
		const parsed = Number(resourceId);
		attributes.resource_id = Number.isFinite(parsed) ? parsed : resourceId;
	}

	requestOptions.body = {
		data: {
			type: 'hooks',
			attributes,
			relationships: {
				site: { data: { id: siteId, type: 'sites' } },
			},
		},
	};
	return requestOptions;
}

async function returnSuccessOnNoContent(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (response.statusCode === 204 || items.length === 0) {
		return [{ json: { success: true, statusCode: response.statusCode } }];
	}
	return items;
}

export const webhookOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['webhook'],
			},
		},
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Create a webhook (Kajabi will POST events to your URL)',
				action: 'Create a webhook',
				routing: {
					request: {
						method: 'POST',
						url: '/v1/hooks',
					},
					send: { preSend: [buildWebhookCreateBody] },
					output: {
						postReceive: [
							{ type: 'rootProperty', properties: { property: 'data' } },
						],
					},
				},
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete a webhook',
				action: 'Delete a webhook',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/v1/hooks/{{$parameter["webhookId"]}}',
					},
					send: { preSend: [validateWebhookId] },
					output: { postReceive: [returnSuccessOnNoContent] },
				},
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a webhook by ID',
				action: 'Get a webhook',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/hooks/{{$parameter["webhookId"]}}',
					},
					send: { preSend: [validateWebhookId] },
					output: {
						postReceive: [
							{ type: 'rootProperty', properties: { property: 'data' } },
						],
					},
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many webhooks',
				action: 'Get many webhooks',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/hooks',
					},
					send: { paginate: '={{$parameter["returnAll"] === true}}' },
					operations: { pagination: jsonApiPagination },
					output: {
						postReceive: [
							{ type: 'rootProperty', properties: { property: 'data' } },
						],
					},
				},
			},
		],
		default: 'getAll',
	},
];

export const webhookFields: INodeProperties[] = [
	{
		displayName: 'Webhook ID',
		name: 'webhookId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['webhook'],
				operation: ['get', 'delete'],
			},
		},
		description: 'The unique identifier of the webhook',
	},

	// ----------------------------------
	//         Create
	// ----------------------------------
	{
		displayName: 'Target URL',
		name: 'targetUrl',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'https://your-server.com/webhook',
		displayOptions: {
			show: {
				resource: ['webhook'],
				operation: ['create'],
			},
		},
		description: 'URL where Kajabi will POST events',
	},
	{
		displayName: 'Event',
		name: 'event',
		type: 'options',
		default: 'tag_added',
		required: true,
		options: [
			{ name: 'Form Submission', value: 'form_submission' },
			{ name: 'Order Created', value: 'order_created' },
			{ name: 'Payment Succeeded', value: 'payment_succeeded' },
			{ name: 'Purchase', value: 'purchase' },
			{ name: 'Tag Added', value: 'tag_added' },
			{ name: 'Tag Removed', value: 'tag_removed' },
		],
		displayOptions: {
			show: {
				resource: ['webhook'],
				operation: ['create'],
			},
		},
		description: 'The Kajabi event to subscribe to',
	},
	{
		displayName: 'Resource ID (Optional)',
		name: 'resourceId',
		type: 'string',
		default: '',
		displayOptions: {
			show: {
				resource: ['webhook'],
				operation: ['create'],
			},
		},
		description:
			'Filter by resource (tag_id for tag_added/tag_removed, offer_id for purchase, form_id for form_submission). Omit for wildcard.',
	},
	{
		displayName: 'Site ID',
		name: 'siteId',
		type: 'string',
		default: '={{$credentials.siteId}}',
		required: true,
		displayOptions: {
			show: {
				resource: ['webhook'],
				operation: ['create'],
			},
		},
		description: 'The site this webhook belongs to. Defaults to credential siteId.',
	},

	// ----------------------------------
	//         Get All
	// ----------------------------------
	...buildPaginationFields('webhook'),
	buildSortField('webhook', '-created_at'),

	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: {
			show: {
				resource: ['webhook'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Event',
				name: 'eventEq',
				type: 'options',
				options: [
					{ name: 'Form Submission', value: 'form_submission' },
					{ name: 'Order Created', value: 'order_created' },
					{ name: 'Payment Succeeded', value: 'payment_succeeded' },
					{ name: 'Purchase', value: 'purchase' },
					{ name: 'Tag Added', value: 'tag_added' },
					{ name: 'Tag Removed', value: 'tag_removed' },
				],
				default: 'tag_added',
				routing: { send: { type: 'query', property: 'filter[event_eq]' } },
			},
			{
				displayName: 'Site ID',
				name: 'siteId',
				type: 'string',
				default: '={{$credentials.siteId}}',
				routing: { send: { type: 'query', property: 'filter[site_id]' } },
			},
		],
	},
];
