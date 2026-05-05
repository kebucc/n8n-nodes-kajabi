import type { INodeProperties } from 'n8n-workflow';

import {
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

export const contactTagOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['contactTag'],
			},
		},
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many contact tags',
				action: 'Get many contact tags',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/contact_tags',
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

export const contactTagFields: INodeProperties[] = [
	// ----------------------------------
	//         Get All: Pagination + Sort + Sparse
	// ----------------------------------
	...buildPaginationFields('contactTag'),
	buildSortField('contactTag', 'name'),
	buildSparseFieldsField('contactTag', 'contact_tags', ['getAll']),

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
				resource: ['contactTag'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Name Contains',
				name: 'nameCont',
				type: 'string',
				default: '',
				description: 'Filter tags whose name contains this string',
				routing: { send: { type: 'query', property: 'filter[name_cont]' } },
			},
			{
				displayName: 'Site ID',
				name: 'siteId',
				type: 'string',
				default: '={{$credentials.siteId}}',
				description: 'Filter by Site ID. Defaults to credential siteId.',
				routing: { send: { type: 'query', property: 'filter[site_id]' } },
			},
		],
	},
];
