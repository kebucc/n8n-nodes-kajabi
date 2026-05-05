import type { INodeProperties } from 'n8n-workflow';

import {
	buildIncludeField,
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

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
							{ type: 'rootProperty', properties: { property: 'data' } },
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
				name: 'Submit',
				value: 'submit',
				description: 'Submit a form programmatically',
				action: 'Submit a form',
				routing: {
					request: {
						method: 'POST',
						url: '=/v1/forms/{{$parameter["formId"]}}/submit',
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
	//         Get All: Pagination + Sort + Sparse + Include
	// ----------------------------------
	...buildPaginationFields('form'),
	buildSortField('form', 'title'),
	buildSparseFieldsField('form', 'forms'),
	buildIncludeField('form', [{ name: 'Site', value: 'site' }]),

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
				default: '={{$credentials.siteId}}',
				description: 'Filter by Site ID. Defaults to credential siteId.',
				routing: { send: { type: 'query', property: 'filter[site_id]' } },
			},
			{
				displayName: 'Title Contains',
				name: 'titleCont',
				type: 'string',
				default: '',
				description: 'Filter forms whose title contains this string',
				routing: { send: { type: 'query', property: 'filter[title_cont]' } },
			},
		],
	},

	// ----------------------------------
	//         Submit: Required Fields (Email + Name)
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
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['form'],
				operation: ['submit'],
			},
		},
		description:
			'Full name of the submitter. Required by Kajabi API. If you only have email, pass the local part of the email.',
		routing: {
			send: {
				type: 'body',
				property: 'data.attributes.name',
			},
		},
	},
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
				routing: { send: { type: 'body', property: 'data.attributes.address_line_1' } },
			},
			{
				displayName: 'Address Line 2',
				name: 'addressLine2',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'data.attributes.address_line_2' } },
			},
			{
				displayName: 'Business Phone',
				name: 'businessNumber',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'data.attributes.business_number' } },
			},
			{
				displayName: 'City',
				name: 'addressCity',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'data.attributes.address_city' } },
			},
			{
				displayName: 'Country',
				name: 'addressCountry',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'data.attributes.address_country' } },
			},
			{
				displayName: 'Custom Field 1',
				name: 'custom1',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'data.attributes.custom_1' } },
			},
			{
				displayName: 'Custom Field 2',
				name: 'custom2',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'data.attributes.custom_2' } },
			},
			{
				displayName: 'Custom Field 3',
				name: 'custom3',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'data.attributes.custom_3' } },
			},
			{
				displayName: 'Phone Number',
				name: 'phoneNumber',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'data.attributes.phone_number' } },
			},
			{
				displayName: 'State',
				name: 'addressState',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'data.attributes.address_state' } },
			},
			{
				displayName: 'ZIP Code',
				name: 'addressZip',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'data.attributes.address_zip' } },
			},
		],
	},
];
