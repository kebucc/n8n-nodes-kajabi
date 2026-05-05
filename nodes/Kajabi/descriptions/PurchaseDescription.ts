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
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

async function validatePurchaseId(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const value = this.getNodeParameter('purchaseId', '') as string;
	const trimmed = `${value}`.trim();
	if (!trimmed) {
		throw new NodeOperationError(
			this.getNode(),
			'purchaseId is required and cannot be empty.',
		);
	}
	if (!/^[0-9]+$/.test(trimmed)) {
		throw new NodeOperationError(
			this.getNode(),
			`purchaseId must be a numeric ID (got "${trimmed}").`,
		);
	}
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

export const purchaseOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['purchase'],
			},
		},
		options: [
			{
				name: 'Cancel Subscription',
				value: 'cancelSubscription',
				description: 'Cancel a subscription purchase (recurring billing stops)',
				action: 'Cancel a subscription',
				routing: {
					request: {
						method: 'POST',
						url: '=/v1/purchases/{{$parameter["purchaseId"]}}/cancel_subscription',
					},
					send: { preSend: [validatePurchaseId] },
					output: { postReceive: [returnSuccessOnNoContent] },
				},
			},
			{
				name: 'Deactivate',
				value: 'deactivate',
				description: 'Deactivate a purchase (revoke offer access)',
				action: 'Deactivate a purchase',
				routing: {
					request: {
						method: 'POST',
						url: '=/v1/purchases/{{$parameter["purchaseId"]}}/deactivate',
					},
					send: { preSend: [validatePurchaseId] },
					output: { postReceive: [returnSuccessOnNoContent] },
				},
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a purchase by ID',
				action: 'Get a purchase',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/purchases/{{$parameter["purchaseId"]}}',
					},
					send: { preSend: [validatePurchaseId] },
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
				description: 'Get many purchases',
				action: 'Get many purchases',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/purchases',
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
			{
				name: 'Reactivate',
				value: 'reactivate',
				description: 'Reactivate a deactivated purchase',
				action: 'Reactivate a purchase',
				routing: {
					request: {
						method: 'POST',
						url: '=/v1/purchases/{{$parameter["purchaseId"]}}/reactivate',
					},
					send: { preSend: [validatePurchaseId] },
					output: { postReceive: [returnSuccessOnNoContent] },
				},
			},
		],
		default: 'getAll',
	},
];

export const purchaseFields: INodeProperties[] = [
	{
		displayName: 'Purchase ID',
		name: 'purchaseId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['purchase'],
				operation: ['get', 'cancelSubscription', 'deactivate', 'reactivate'],
			},
		},
		description: 'The unique identifier of the purchase',
	},

	...buildPaginationFields('purchase'),
	buildSortField('purchase', '-created_at'),
	buildSparseFieldsField('purchase', 'purchases'),

	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: {
			show: {
				resource: ['purchase'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Customer ID',
				name: 'customerId',
				type: 'string',
				default: '',
				routing: { send: { type: 'query', property: 'filter[customer_id]' } },
			},
			{
				displayName: 'Offer ID',
				name: 'offerId',
				type: 'string',
				default: '',
				routing: { send: { type: 'query', property: 'filter[offer_id]' } },
			},
			{
				displayName: 'Payment Type',
				name: 'paymentType',
				type: 'options',
				options: [
					{ name: 'Any', value: '' },
					{ name: 'Multi-Pay', value: 'multipay' },
					{ name: 'Recurring', value: 'recurring' },
					{ name: 'Single', value: 'single' },
				],
				default: '',
				description: 'Filter by payment type. "Any" disables the filter.',
				routing: { send: { type: 'query', property: 'filter[payment_type]' } },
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
