import type { INodeProperties } from 'n8n-workflow';

import {
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

export const productOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['product'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a product by ID',
				action: 'Get a product',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/products/{{$parameter["productId"]}}',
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
				description: 'Get many products',
				action: 'Get many products',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/products',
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

export const productFields: INodeProperties[] = [
	{
		displayName: 'Product ID',
		name: 'productId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['product'],
				operation: ['get'],
			},
		},
		description: 'The unique identifier of the product',
	},
	...buildPaginationFields('product'),
	buildSortField('product', '-created_at'),
	buildSparseFieldsField('product', 'products'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: {
			show: {
				resource: ['product'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Site ID',
				name: 'siteId',
				type: 'string',
				default: '={{$credentials.siteId}}',
				routing: { send: { type: 'query', property: 'filter[site_id]' } },
			},
			{
				displayName: 'Title Contains',
				name: 'titleCont',
				type: 'string',
				default: '',
				routing: { send: { type: 'query', property: 'filter[title_cont]' } },
			},
			{
				displayName: 'Publish Status',
				name: 'publishStatusEq',
				type: 'options',
				options: [
					{ name: 'Any', value: '' },
					{ name: 'Draft', value: 'draft' },
					{ name: 'Published', value: 'published' },
				],
				default: '',
				description: 'Filter by publish status. "Any" disables the filter.',
				routing: { send: { type: 'query', property: 'filter[publish_status_eq]' } },
			},
		],
	},
];
