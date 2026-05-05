import type { INodeProperties } from 'n8n-workflow';

import {
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

export const orderItemOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['orderItem'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get an order item by ID',
				action: 'Get an order item',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/order_items/{{$parameter["orderItemId"]}}',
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
				description: 'Get many order items',
				action: 'Get many order items',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/order_items',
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

export const orderItemFields: INodeProperties[] = [
	{
		displayName: 'Order Item ID',
		name: 'orderItemId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['orderItem'],
				operation: ['get'],
			},
		},
		description: 'The unique identifier of the order item',
	},

	...buildPaginationFields('orderItem'),
	buildSortField('orderItem', '-created_at'),
	buildSparseFieldsField('orderItem', 'order_items'),

	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: {
			show: {
				resource: ['orderItem'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Order ID',
				name: 'orderId',
				type: 'string',
				default: '',
				routing: { send: { type: 'query', property: 'filter[order_id]' } },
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
