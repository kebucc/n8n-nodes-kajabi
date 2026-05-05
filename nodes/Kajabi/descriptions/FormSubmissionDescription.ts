import type { INodeProperties } from 'n8n-workflow';

import {
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

export const formSubmissionOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['formSubmission'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a form submission by ID',
				action: 'Get a form submission',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/form_submissions/{{$parameter["formSubmissionId"]}}',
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
				description: 'Get many form submissions',
				action: 'Get many form submissions',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/form_submissions',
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

export const formSubmissionFields: INodeProperties[] = [
	// ----------------------------------
	//         Form Submission ID
	// ----------------------------------
	{
		displayName: 'Form Submission ID',
		name: 'formSubmissionId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['formSubmission'],
				operation: ['get'],
			},
		},
		description: 'The unique identifier of the form submission',
	},

	// ----------------------------------
	//         Get All: Pagination + Sort + Sparse
	// ----------------------------------
	...buildPaginationFields('formSubmission'),
	buildSortField('formSubmission', '-created_at'),
	buildSparseFieldsField('formSubmission', 'form_submissions'),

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
				resource: ['formSubmission'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Form ID',
				name: 'formId',
				type: 'string',
				default: '',
				description: 'Filter by specific form',
				routing: { send: { type: 'query', property: 'filter[form_id]' } },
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
