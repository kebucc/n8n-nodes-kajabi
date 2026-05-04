import type { INodeProperties } from 'n8n-workflow';

export const courseOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['course'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a course by ID',
				action: 'Get a course',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/courses/{{$parameter["courseId"]}}',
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
				description: 'Get many courses',
				action: 'Get many courses',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/courses',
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

export const courseFields: INodeProperties[] = [
	// ----------------------------------
	//         Course ID
	// ----------------------------------
	{
		displayName: 'Course ID',
		name: 'courseId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['course'],
				operation: ['get'],
			},
		},
		description: 'The unique identifier of the course',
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
				resource: ['course'],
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
				resource: ['course'],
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
				resource: ['course'],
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
				displayName: 'Title Contains',
				name: 'titleCont',
				type: 'string',
				default: '',
				description: 'Filter courses whose title contains this string',
				routing: {
					send: {
						type: 'query',
						property: 'filter[title_cont]',
					},
				},
			},
			{
				displayName: 'Description Contains',
				name: 'descriptionCont',
				type: 'string',
				default: '',
				description: 'Filter courses whose description contains this string',
				routing: {
					send: {
						type: 'query',
						property: 'filter[description_cont]',
					},
				},
			},
			{
				displayName: 'Publish Status',
				name: 'publishStatusEq',
				type: 'options',
				options: [
					{ name: 'Any', value: '' },
					{ name: 'Published', value: 'published' },
					{ name: 'Draft', value: 'draft' },
				],
				default: '',
				description: 'Filter by publish status',
				routing: {
					send: {
						type: 'query',
						property: 'filter[publish_status_eq]',
					},
				},
			},
		],
	},
];
