import type { INodeProperties } from 'n8n-workflow';

export const formOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['form'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a form by ID',
				action: 'Get a form',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/forms/{{$parameter["formId"]}}',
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
				description: 'Get many forms',
				action: 'Get many forms',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/forms',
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
				name: 'Submit',
				value: 'submit',
				description: 'Submit a form programmatically',
				action: 'Submit a form',
				routing: {
					request: {
						method: 'POST',
						url: '=/v1/forms/{{$parameter["formId"]}}/submissions',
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

export const formFields: INodeProperties[] = [
	// ----------------------------------
	//         Form ID
	// ----------------------------------
	{
		displayName: 'Form ID',
		name: 'formId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['form'],
				operation: ['get', 'submit'],
			},
		},
		description: 'The unique identifier of the form',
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
				resource: ['form'],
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
				resource: ['form'],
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
				resource: ['form'],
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
		],
	},

	// ----------------------------------
	//         Submit: Required Fields
	// ----------------------------------
	{
		displayName: 'Email',
		name: 'email',
		type: 'string',
		placeholder: 'name@email.com',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['form'],
				operation: ['submit'],
			},
		},
		description: 'Email address for the form submission',
		routing: {
			send: {
				type: 'body',
				property: 'data.attributes.email',
			},
		},
	},
	// Hidden field to set the data type
	{
		displayName: 'Data Type',
		name: 'dataType',
		type: 'hidden',
		default: 'form_submissions',
		displayOptions: {
			show: {
				resource: ['form'],
				operation: ['submit'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'data.type',
			},
		},
	},

	// ----------------------------------
	//         Submit: Additional Fields
	// ----------------------------------
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['form'],
				operation: ['submit'],
			},
		},
		options: [
			{
				displayName: 'Address Line 1',
				name: 'addressLine1',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.address_line_1',
					},
				},
			},
			{
				displayName: 'Address Line 2',
				name: 'addressLine2',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.address_line_2',
					},
				},
			},
			{
				displayName: 'Business Phone',
				name: 'businessNumber',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.business_number',
					},
				},
			},
			{
				displayName: 'City',
				name: 'addressCity',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.address_city',
					},
				},
			},
			{
				displayName: 'Country',
				name: 'addressCountry',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.address_country',
					},
				},
			},
			{
				displayName: 'Custom Field 1',
				name: 'custom1',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.custom_1',
					},
				},
			},
			{
				displayName: 'Custom Field 2',
				name: 'custom2',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.custom_2',
					},
				},
			},
			{
				displayName: 'Custom Field 3',
				name: 'custom3',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.custom_3',
					},
				},
			},
			{
				displayName: 'Name',
				name: 'name',
				type: 'string',
				default: '',
				description: 'Full name of the submitter',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.name',
					},
				},
			},
			{
				displayName: 'Phone Number',
				name: 'phoneNumber',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.phone_number',
					},
				},
			},
			{
				displayName: 'State',
				name: 'addressState',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.address_state',
					},
				},
			},
			{
				displayName: 'ZIP Code',
				name: 'addressZip',
				type: 'string',
				default: '',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.address_zip',
					},
				},
			},
		],
	},
];
