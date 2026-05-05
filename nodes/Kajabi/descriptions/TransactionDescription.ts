import type { INodeProperties } from 'n8n-workflow';

import {
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

export const transactionOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['transaction'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a transaction by ID',
				action: 'Get a transaction',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/transactions/{{$parameter["transactionId"]}}',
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
				description: 'Get many transactions',
				action: 'Get many transactions',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/transactions',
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

export const transactionFields: INodeProperties[] = [
	{
		displayName: 'Transaction ID',
		name: 'transactionId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['transaction'],
				operation: ['get'],
			},
		},
		description: 'The unique identifier of the transaction',
	},

	...buildPaginationFields('transaction'),
	buildSortField('transaction', '-created_at'),
	buildSparseFieldsField('transaction', 'transactions'),

	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: {
			show: {
				resource: ['transaction'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Action',
				name: 'action',
				type: 'options',
				options: [
					{ name: 'Any', value: '' },
					{ name: 'Charge', value: 'charge' },
					{ name: 'Refund', value: 'refund' },
				],
				default: '',
				description: 'Filter by transaction action. "Any" disables the filter.',
				routing: { send: { type: 'query', property: 'filter[action]' } },
			},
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
				displayName: 'Site ID',
				name: 'siteId',
				type: 'string',
				default: '={{$credentials.siteId}}',
				routing: { send: { type: 'query', property: 'filter[site_id]' } },
			},
			{
				displayName: 'State',
				name: 'state',
				type: 'options',
				options: [
					{ name: 'Any', value: '' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'Pending', value: 'pending' },
					{ name: 'Succeeded', value: 'succeeded' },
				],
				default: '',
				description: 'Filter by transaction state. "Any" disables the filter.',
				routing: { send: { type: 'query', property: 'filter[state]' } },
			},
		],
	},
];
