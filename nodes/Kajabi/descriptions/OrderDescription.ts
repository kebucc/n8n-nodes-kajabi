import type { INodeProperties } from 'n8n-workflow';

import {
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

export const orderOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['order'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get an order by ID',
				action: 'Get an order',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/orders/{{$parameter["orderId"]}}',
					},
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
				description: 'Get many orders',
				action: 'Get many orders',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/orders',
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

export const orderFields: INodeProperties[] = [
	{
		displayName: 'Order ID',
		name: 'orderId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['order'],
				operation: ['get'],
			},
		},
		description: 'The unique identifier of the order',
	},

	...buildPaginationFields('order'),
	buildSortField('order', '-created_at'),
	buildSparseFieldsField('order', 'orders'),

	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: {
			show: {
				resource: ['order'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Created After',
				name: 'createdAtGt',
				type: 'dateTime',
				default: '',
				routing: { send: { type: 'query', property: 'filter[created_at_gt]' } },
			},
			{
				displayName: 'Created Before',
				name: 'createdAtLt',
				type: 'dateTime',
				default: '',
				routing: { send: { type: 'query', property: 'filter[created_at_lt]' } },
			},
			{
				displayName: 'Customer ID',
				name: 'customerId',
				type: 'string',
				default: '',
				routing: { send: { type: 'query', property: 'filter[customer_id]' } },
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
