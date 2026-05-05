import type { INodeProperties } from 'n8n-workflow';

import {
	buildIncludeField,
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

export const offerOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['offer'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get an offer by ID',
				action: 'Get an offer',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/offers/{{$parameter["offerId"]}}',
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
				description: 'Get many offers',
				action: 'Get many offers',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/offers',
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
				name: 'List Products',
				value: 'listProducts',
				description: 'List all products included in an offer',
				action: 'List products for an offer',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/offers/{{$parameter["offerId"]}}/relationships/products',
					},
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

export const offerFields: INodeProperties[] = [
	// ----------------------------------
	//         Offer ID
	// ----------------------------------
	{
		displayName: 'Offer ID',
		name: 'offerId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['offer'],
				operation: ['get', 'listProducts'],
			},
		},
		description: 'The unique identifier of the offer',
	},

	// ----------------------------------
	//         Get All: Pagination + Sort + Sparse + Include
	// ----------------------------------
	...buildPaginationFields('offer'),
	buildSortField('offer', '-created_at'),
	buildSparseFieldsField('offer', 'offers'),
	buildIncludeField('offer', [
		{ name: 'Site', value: 'site' },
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
				resource: ['offer'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Description Contains',
				name: 'descriptionCont',
				type: 'string',
				default: '',
				description: 'Filter offers whose description contains this string',
				routing: { send: { type: 'query', property: 'filter[description_cont]' } },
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
				displayName: 'Title Contains',
				name: 'titleCont',
				type: 'string',
				default: '',
				description: 'Filter offers whose title contains this string',
				routing: { send: { type: 'query', property: 'filter[title_cont]' } },
			},
		],
	},
];
