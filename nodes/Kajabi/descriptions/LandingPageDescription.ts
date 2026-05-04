import type { INodeProperties } from 'n8n-workflow';

export const landingPageOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['landingPage'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a landing page by ID',
				action: 'Get a landing page',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/landing_pages/{{$parameter["landingPageId"]}}',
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
				description: 'Get many landing pages',
				action: 'Get many landing pages',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/landing_pages',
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

export const landingPageFields: INodeProperties[] = [
	// ----------------------------------
	//         Landing Page ID
	// ----------------------------------
	{
		displayName: 'Landing Page ID',
		name: 'landingPageId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['landingPage'],
				operation: ['get'],
			},
		},
		description: 'The unique identifier of the landing page',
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
				resource: ['landingPage'],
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
				resource: ['landingPage'],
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
				resource: ['landingPage'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Published',
				name: 'published',
				type: 'options',
				options: [
					{ name: 'Any', value: '' },
					{ name: 'Yes', value: 'true' },
					{ name: 'No', value: 'false' },
				],
				default: '',
				description: 'Filter by published status',
				routing: {
					send: {
						type: 'query',
						property: 'filter[published]',
					},
				},
			},
			{
				displayName: 'Published After',
				name: 'publishAtGt',
				type: 'dateTime',
				default: '',
				description: 'Filter pages published after this date',
				routing: {
					send: {
						type: 'query',
						property: 'filter[publish_at_gt]',
					},
				},
			},
			{
				displayName: 'Published Before',
				name: 'publishAtLt',
				type: 'dateTime',
				default: '',
				description: 'Filter pages published before this date',
				routing: {
					send: {
						type: 'query',
						property: 'filter[publish_at_lt]',
					},
				},
			},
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
				description: 'Filter pages whose title contains this string',
				routing: {
					send: {
						type: 'query',
						property: 'filter[title_cont]',
					},
				},
			},
		],
	},
];
