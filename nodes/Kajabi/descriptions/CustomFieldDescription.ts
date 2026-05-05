import type { INodeProperties } from 'n8n-workflow';

import {
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

export const customFieldOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['customField'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a custom field by ID',
				action: 'Get a custom field',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/custom_fields/{{$parameter["customFieldId"]}}',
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
				description: 'Get many custom fields',
				action: 'Get many custom fields',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/custom_fields',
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

export const customFieldFields: INodeProperties[] = [
	{
		displayName: 'Custom Field ID',
		name: 'customFieldId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['customField'],
				operation: ['get'],
			},
		},
		description: 'The unique identifier of the custom field',
	},
	...buildPaginationFields('customField'),
	buildSortField('customField', 'title'),
	buildSparseFieldsField('customField', 'custom_fields'),

	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: {
			show: {
				resource: ['customField'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Archived',
				name: 'archived',
				type: 'options',
				options: [
					{ name: 'Any', value: '' },
					{ name: 'Active Only', value: 'false' },
					{ name: 'Archived Only', value: 'true' },
				],
				default: '',
				description: 'Filter by archived status. "Any" disables the filter.',
				routing: { send: { type: 'query', property: 'filter[archived]' } },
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
