import type { INodeProperties } from 'n8n-workflow';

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
							{
								type: 'rootProperty',
								properties: {
									property: 'data',
								},
							},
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
					output: {
						postReceive: [
							{
								type: 'rootProperty',
								properties: {
									property: 'data',
								},
							},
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
	//         Get All: Pagination
	// ----------------------------------
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		default: 50,
		displayOptions: {
			show: {
				resource: ['formSubmission'],
				operation: ['getAll'],
			},
		},
		typeOptions: {
			minValue: 1,
		},
		description: 'Max number of results to return',
		routing: {
			send: {
				type: 'query',
				property: 'page[size]',
			},
		},
	},
	{
		displayName: 'Page',
		name: 'page',
		type: 'number',
		default: 1,
		displayOptions: {
			show: {
				resource: ['formSubmission'],
				operation: ['getAll'],
			},
		},
		typeOptions: {
			minValue: 1,
		},
		description: 'Page number to retrieve (starts at 1)',
		routing: {
			send: {
				type: 'query',
				property: 'page[number]',
			},
		},
	},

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
				displayName: 'Site ID',
				name: 'siteId',
				type: 'string',
				default: '',
				description: 'Filter by Site ID (required for multi-site accounts)',
				routing: {
					send: {
						type: 'query',
						property: 'filter[site_id]',
					},
				},
			},
			{
				displayName: 'Form ID',
				name: 'formId',
				type: 'string',
				default: '',
				description: 'Filter by specific form',
				routing: {
					send: {
						type: 'query',
						property: 'filter[form_id]',
					},
				},
			},
		],
	},
];
