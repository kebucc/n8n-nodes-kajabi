import type {
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	IN8nHttpFullResponse,
	INodeExecutionData,
	INodeProperties,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import {
	buildIncludeField,
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

async function validateCustomerId(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const value = this.getNodeParameter('customerId', '') as string;
	const trimmed = `${value}`.trim();
	if (!trimmed) {
		throw new NodeOperationError(
			this.getNode(),
			'customerId is required and cannot be empty.',
		);
	}
	if (!/^[0-9]+$/.test(trimmed)) {
		throw new NodeOperationError(
			this.getNode(),
			`customerId must be a numeric ID (got "${trimmed}").`,
		);
	}
	return requestOptions;
}

function buildOfferRelationshipPreSend() {
	return async function (
		this: IExecuteSingleFunctions,
		requestOptions: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const raw = this.getNodeParameter('offerIds', '') as string;
		const ids = raw
			.split(',')
			.map((id) => id.trim())
			.filter(Boolean);
		if (ids.length === 0) {
			throw new NodeOperationError(this.getNode(), 'offerIds must contain at least one ID');
		}
		requestOptions.body = { data: ids.map((id) => ({ id, type: 'offers' })) };
		return requestOptions;
	};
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

export const customerOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['customer'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a customer by ID',
				action: 'Get a customer',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/customers/{{$parameter["customerId"]}}',
					},
					send: { preSend: [validateCustomerId] },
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
				description: 'Get many customers',
				action: 'Get many customers',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/customers',
					},
					send: {
						paginate: '={{$parameter["returnAll"] === true}}',
					},
					operations: {
						pagination: jsonApiPagination,
					},
					output: {
						postReceive: [
							{ type: 'rootProperty', properties: { property: 'data' } },
						],
					},
				},
			},
			{
				name: 'Grant Offers',
				value: 'grantOffers',
				description: 'Grant offers to a customer',
				action: 'Grant offers to a customer',
				routing: {
					request: {
						method: 'POST',
						url: '=/v1/customers/{{$parameter["customerId"]}}/relationships/offers',
					},
					send: {
						preSend: [validateCustomerId, buildOfferRelationshipPreSend()],
					},
					output: { postReceive: [returnSuccessOnNoContent] },
				},
			},
			{
				name: 'List Offers',
				value: 'listOffers',
				description: 'List all offers for a customer',
				action: 'List offers for a customer',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/customers/{{$parameter["customerId"]}}/relationships/offers',
					},
					send: { preSend: [validateCustomerId] },
					output: {
						postReceive: [
							{ type: 'rootProperty', properties: { property: 'data' } },
						],
					},
				},
			},
			{
				name: 'Replace Offers',
				value: 'replaceOffers',
				description: 'Replace all offers for a customer (sets the full list)',
				action: 'Replace offers for a customer',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/v1/customers/{{$parameter["customerId"]}}/relationships/offers',
					},
					send: {
						preSend: [validateCustomerId, buildOfferRelationshipPreSend()],
					},
					output: { postReceive: [returnSuccessOnNoContent] },
				},
			},
			{
				name: 'Revoke Offers',
				value: 'revokeOffers',
				description: 'Revoke offers from a customer',
				action: 'Revoke offers from a customer',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/v1/customers/{{$parameter["customerId"]}}/relationships/offers',
					},
					send: {
						preSend: [validateCustomerId, buildOfferRelationshipPreSend()],
					},
					output: { postReceive: [returnSuccessOnNoContent] },
				},
			},
		],
		default: 'getAll',
	},
];

export const customerFields: INodeProperties[] = [
	// ----------------------------------
	//         Customer ID
	// ----------------------------------
	{
		displayName: 'Customer ID',
		name: 'customerId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['customer'],
				operation: ['get', 'grantOffers', 'listOffers', 'replaceOffers', 'revokeOffers'],
			},
		},
		description: 'The unique identifier of the customer',
	},

	// ----------------------------------
	//         Get All: Pagination + Sort + Sparse + Include
	// ----------------------------------
	...buildPaginationFields('customer'),
	buildSortField('customer', '-created_at'),
	buildSparseFieldsField('customer', 'customers'),
	buildIncludeField('customer', [
		{ name: 'Site', value: 'site' },
		{ name: 'Contact', value: 'contact' },
		{ name: 'Products', value: 'products' },
	]),

	// ----------------------------------
	//         Get All: Filters
	// ----------------------------------
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: {
			show: {
				resource: ['customer'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Bounced Email Broadcast ID',
				name: 'bouncedEmailBroadcastId',
				type: 'string',
				default: '',
				description: 'Filter customers whose email bounced for this broadcast',
				routing: { send: { type: 'query', property: 'filter[bounced_email_broadcast_id]' } },
			},
			{
				displayName: 'Clicked Email Broadcast ID',
				name: 'clickedEmailBroadcastId',
				type: 'string',
				default: '',
				description: 'Filter customers who clicked this broadcast',
				routing: { send: { type: 'query', property: 'filter[clicked_email_broadcast_id]' } },
			},
			{
				displayName: 'Created In Last (Days)',
				name: 'createdInLast',
				type: 'number',
				default: '',
				routing: { send: { type: 'query', property: 'filter[created_in_last]' } },
			},
			{
				displayName: 'Email Contains',
				name: 'emailCont',
				type: 'string',
				default: '',
				routing: { send: { type: 'query', property: 'filter[email_cont]' } },
			},
			{
				displayName: 'Has Offer ID',
				name: 'hasOfferId',
				type: 'string',
				default: '',
				description: 'Filter customers who have this offer',
				routing: { send: { type: 'query', property: 'filter[has_offer_id]' } },
			},
			{
				displayName: 'Has Product ID',
				name: 'hasProductId',
				type: 'string',
				default: '',
				description: 'Filter customers who purchased this product',
				routing: { send: { type: 'query', property: 'filter[has_product_id]' } },
			},
			{
				displayName: 'Has Tag ID',
				name: 'hasTagId',
				type: 'string',
				default: '',
				description: 'Filter customers who have this tag',
				routing: { send: { type: 'query', property: 'filter[has_tag_id]' } },
			},
			{
				displayName: 'Joined In Last (Days)',
				name: 'joinedInLast',
				type: 'number',
				default: '',
				routing: { send: { type: 'query', property: 'filter[joined_in_last]' } },
			},
			{
				displayName: 'Last Request After',
				name: 'lastRequestAtGt',
				type: 'dateTime',
				default: '',
				description: 'Filter customers active after this date',
				routing: { send: { type: 'query', property: 'filter[last_request_at_gt]' } },
			},
			{
				displayName: 'Last Request Before',
				name: 'lastRequestAtLt',
				type: 'dateTime',
				default: '',
				routing: { send: { type: 'query', property: 'filter[last_request_at_lt]' } },
			},
			{
				displayName: 'Name Contains',
				name: 'nameCont',
				type: 'string',
				default: '',
				routing: { send: { type: 'query', property: 'filter[name_cont]' } },
			},
			{
				displayName: 'Net Revenue Greater Than (Cents)',
				name: 'netRevenueGreaterThan',
				type: 'number',
				default: '',
				description: 'Net revenue above this value (in cents, e.g. 9900 = $99.00)',
				routing: { send: { type: 'query', property: 'filter[net_revenue_greater_than]' } },
			},
			{
				displayName: 'Net Revenue Less Than (Cents)',
				name: 'netRevenueLessThan',
				type: 'number',
				default: '',
				routing: { send: { type: 'query', property: 'filter[net_revenue_less_than]' } },
			},
			{
				displayName: 'Opened Email Broadcast ID',
				name: 'openedEmailBroadcastId',
				type: 'string',
				default: '',
				routing: { send: { type: 'query', property: 'filter[opened_email_broadcast_id]' } },
			},
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				description: 'Fuzzy search on name and email',
				routing: { send: { type: 'query', property: 'filter[search]' } },
			},
			{
				displayName: 'Sign In Count Greater Than',
				name: 'signInCountGt',
				type: 'number',
				default: '',
				routing: { send: { type: 'query', property: 'filter[sign_in_count_gt]' } },
			},
			{
				displayName: 'Sign In Count Less Than',
				name: 'signInCountLt',
				type: 'number',
				default: '',
				routing: { send: { type: 'query', property: 'filter[sign_in_count_lt]' } },
			},
			{
				displayName: 'Site ID',
				name: 'siteId',
				type: 'string',
				default: '={{$credentials.siteId}}',
				description: 'Filter by Site ID. Defaults to credential siteId.',
				routing: { send: { type: 'query', property: 'filter[site_id]' } },
			},
			{
				displayName: 'Subscribed',
				name: 'subscribed',
				type: 'options',
				options: [
					{ name: 'Any', value: '' },
					{ name: 'Yes', value: 'true' },
					{ name: 'No', value: 'false' },
				],
				default: '',
				description: 'Filter by newsletter subscription status. "Any" disables the filter.',
				routing: { send: { type: 'query', property: 'filter[subscribed]' } },
			},
		],
	},

	// ----------------------------------
	//         Grant/Replace/Revoke Offers
	// ----------------------------------
	{
		displayName: 'Offer IDs',
		name: 'offerIds',
		type: 'string',
		default: '',
		required: true,
		placeholder: '12345,67890',
		displayOptions: {
			show: {
				resource: ['customer'],
				operation: ['grantOffers', 'replaceOffers', 'revokeOffers'],
			},
		},
		description: 'Comma-separated list of offer IDs',
	},
];
