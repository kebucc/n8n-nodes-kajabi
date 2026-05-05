import type { INodeProperties } from 'n8n-workflow';

import {
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

export const payoutOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['payout'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a payout by ID',
				action: 'Get a payout',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/kajabi_payments_payouts/{{$parameter["payoutId"]}}',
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
				description: 'Get many payouts (filter[site_id] is mandatory on Kajabi side)',
				action: 'Get many payouts',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/kajabi_payments_payouts',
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

export const payoutFields: INodeProperties[] = [
	// ----------------------------------
	//         Payout ID
	// ----------------------------------
	{
		displayName: 'Payout ID',
		name: 'payoutId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['payout'],
				operation: ['get'],
			},
		},
		description: 'The unique identifier of the payout',
	},

	// ----------------------------------
	//         Get All: Required Site ID (top-level)
	// ----------------------------------
	{
		displayName: 'Site ID',
		name: 'siteId',
		type: 'string',
		default: '={{$credentials.siteId}}',
		required: true,
		displayOptions: {
			show: {
				resource: ['payout'],
				operation: ['getAll'],
			},
		},
		description:
			'Site ID is REQUIRED by the Kajabi Payouts API. Defaults to your credential siteId.',
		routing: {
			send: {
				type: 'query',
				property: 'filter[site_id]',
			},
		},
	},

	// ----------------------------------
	//         Get All: Pagination + Sort + Sparse
	// ----------------------------------
	...buildPaginationFields('payout'),
	buildSortField('payout', '-arrival_date'),
	buildSparseFieldsField('payout', 'kajabi_payments_payouts'),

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
				resource: ['payout'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Any', value: '' },
					{ name: 'Canceled', value: 'canceled' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'In Transit', value: 'in_transit' },
					{ name: 'Paid', value: 'paid' },
					{ name: 'Pending', value: 'pending' },
				],
				default: '',
				description: 'Filter by payout status. "Any" disables the filter.',
				routing: {
					send: { type: 'query', property: 'filter[status]' },
				},
			},
			{
				displayName: 'Start Date',
				name: 'startDate',
				type: 'dateTime',
				default: '',
				description:
					'Filter payouts initiated on or after this date. Kajabi expects YYYY-MM-DD; the time portion is stripped automatically.',
				routing: {
					send: {
						type: 'query',
						property: 'filter[start_date]',
						value: '={{ $value ? String($value).split("T")[0] : "" }}',
					},
				},
			},
			{
				displayName: 'End Date',
				name: 'endDate',
				type: 'dateTime',
				default: '',
				description:
					'Filter payouts initiated on or before this date. Kajabi expects YYYY-MM-DD; the time portion is stripped automatically.',
				routing: {
					send: {
						type: 'query',
						property: 'filter[end_date]',
						value: '={{ $value ? String($value).split("T")[0] : "" }}',
					},
				},
			},
		],
	},
];
