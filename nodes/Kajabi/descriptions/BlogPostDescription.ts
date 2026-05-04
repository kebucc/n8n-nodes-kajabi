import type { INodeProperties } from 'n8n-workflow';

export const blogPostOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['blogPost'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a blog post by ID',
				action: 'Get a blog post',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/blog_posts/{{$parameter["blogPostId"]}}',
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
				description: 'Get many blog posts',
				action: 'Get many blog posts',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/blog_posts',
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

export const blogPostFields: INodeProperties[] = [
	// ----------------------------------
	//         Blog Post ID
	// ----------------------------------
	{
		displayName: 'Blog Post ID',
		name: 'blogPostId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['blogPost'],
				operation: ['get'],
			},
		},
		description: 'The unique identifier of the blog post',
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
				resource: ['blogPost'],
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
				resource: ['blogPost'],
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
				resource: ['blogPost'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Content Contains',
				name: 'contentCont',
				type: 'string',
				default: '',
				description: 'Filter posts whose content contains this string',
				routing: {
					send: {
						type: 'query',
						property: 'filter[content_cont]',
					},
				},
			},
			{
				displayName: 'Published After',
				name: 'publishedAtGt',
				type: 'dateTime',
				default: '',
				description: 'Filter posts published after this date',
				routing: {
					send: {
						type: 'query',
						property: 'filter[published_at_gt]',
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
				displayName: 'Tags Contain',
				name: 'tagsCont',
				type: 'string',
				default: '',
				description: 'Filter posts that have tags containing this string',
				routing: {
					send: {
						type: 'query',
						property: 'filter[tags_cont]',
					},
				},
			},
			{
				displayName: 'Title Contains',
				name: 'titleCont',
				type: 'string',
				default: '',
				description: 'Filter posts whose title contains this string',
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
