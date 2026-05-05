import type { INodeProperties } from 'n8n-workflow';

import {
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

export const siteOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['site'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a site by ID',
				action: 'Get a site',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/sites/{{$parameter["siteId"]}}',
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
				description: 'Get many sites',
				action: 'Get many sites',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/sites',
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

export const siteFields: INodeProperties[] = [
	{
		displayName: 'Site ID',
		name: 'siteId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['site'],
				operation: ['get'],
			},
		},
		description: 'The unique identifier of the site',
	},
	...buildPaginationFields('site'),
	buildSortField('site', 'title'),
	buildSparseFieldsField('site', 'sites'),
];
