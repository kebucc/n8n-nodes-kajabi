import type { INodeProperties } from 'n8n-workflow';

export const customerOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['customer'],
			},
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a customer by ID',
				action: 'Get a customer',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/customers/{{$parameter["customerId"]}}',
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
				description: 'Get many customers',
				action: 'Get many customers',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/customers',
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
				name: 'Grant Offers',
				value: 'grantOffers',
				description: 'Grant offers to a customer',
				action: 'Grant offers to a customer',
				routing: {
					request: {
						method: 'POST',
						url: '=/v1/customers/{{$parameter["customerId"]}}/relationships/offers',
					},
				},
			},
			{
				name: 'List Offers',
				value: 'listOffers',
				description: 'List all offers for a customer',
				action: 'List offers for a customer',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/customers/{{$parameter["customerId"]}}/relationships/offers',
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
				name: 'Replace Offers',
				value: 'replaceOffers',
				description: 'Replace all offers for a customer',
				action: 'Replace offers for a customer',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/v1/customers/{{$parameter["customerId"]}}/relationships/offers',
					},
				},
			},
			{
				name: 'Revoke Offers',
				value: 'revokeOffers',
				description: 'Revoke offers from a customer',
				action: 'Revoke offers from a customer',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/v1/customers/{{$parameter["customerId"]}}/relationships/offers',
					},
				},
			},
		],
		default: 'getAll',
	},
];

export const customerFields: INodeProperties[] = [
	// ----------------------------------
	//         Customer ID
	// ----------------------------------
	{
		displayName: 'Customer ID',
		name: 'customerId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['customer'],
				operation: ['get', 'grantOffers', 'listOffers', 'replaceOffers', 'revokeOffers'],
			},
		},
		description: 'The unique identifier of the customer',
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
				resource: ['customer'],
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
				resource: ['customer'],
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
				resource: ['customer'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Has Offer ID',
				name: 'hasOfferId',
				type: 'string',
				default: '',
				description: 'Filter customers who have this offer',
				routing: {
					send: {
						type: 'query',
						property: 'filter[has_offer_id]',
					},
				},
			},
			{
				displayName: 'Has Product ID',
				name: 'hasProductId',
				type: 'string',
				default: '',
				description: 'Filter customers who purchased this product',
				routing: {
					send: {
						type: 'query',
						property: 'filter[has_product_id]',
					},
				},
			},
			{
				displayName: 'Has Tag ID',
				name: 'hasTagId',
				type: 'string',
				default: '',
				description: 'Filter customers who have this tag',
				routing: {
					send: {
						type: 'query',
						property: 'filter[has_tag_id]',
					},
				},
			},
			{
				displayName: 'Net Revenue Greater Than',
				name: 'netRevenueGreaterThan',
				type: 'number',
				default: '',
				description: 'Filter customers with revenue above this amount (in cents)',
				routing: {
					send: {
						type: 'query',
						property: 'filter[net_revenue_greater_than]',
					},
				},
			},
			{
				displayName: 'Net Revenue Less Than',
				name: 'netRevenueLessThan',
				type: 'number',
				default: '',
				description: 'Filter customers with revenue below this amount (in cents)',
				routing: {
					send: {
						type: 'query',
						property: 'filter[net_revenue_less_than]',
					},
				},
			},
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				description: 'Fuzzy search on name and email',
				routing: {
					send: {
						type: 'query',
						property: 'filter[search]',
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
				displayName: 'Subscribed',
				name: 'subscribed',
				type: 'options',
				options: [
					{ name: 'Any', value: '' },
					{ name: 'Yes', value: 'true' },
					{ name: 'No', value: 'false' },
				],
				default: '',
				description: 'Filter by newsletter subscription status',
				routing: {
					send: {
						type: 'query',
						property: 'filter[subscribed]',
					},
				},
			},
		],
	},

	// ----------------------------------
	//         Sort
	// ----------------------------------
	{
		displayName: 'Sort',
		name: 'sort',
		type: 'options',
		displayOptions: {
			show: {
				resource: ['customer'],
				operation: ['getAll'],
			},
		},
		options: [
			{ name: 'Created At (Ascending)', value: 'created_at' },
			{ name: 'Created At (Descending)', value: '-created_at' },
			{ name: 'Email (Ascending)', value: 'email' },
			{ name: 'Email (Descending)', value: '-email' },
			{ name: 'Last Request At (Ascending)', value: 'last_request_at' },
			{ name: 'Last Request At (Descending)', value: '-last_request_at' },
			{ name: 'Name (Ascending)', value: 'name' },
			{ name: 'Name (Descending)', value: '-name' },
			{ name: 'Net Revenue (Ascending)', value: 'net_revenue' },
			{ name: 'Net Revenue (Descending)', value: '-net_revenue' },
		],
		default: '-created_at',
		description: 'Sort order for results',
		routing: {
			send: {
				type: 'query',
				property: 'sort',
			},
		},
	},

	// ----------------------------------
	//         Grant/Replace/Revoke Offers
	// ----------------------------------
	{
		displayName: 'Offer IDs',
		name: 'offerIds',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['customer'],
				operation: ['grantOffers', 'replaceOffers', 'revokeOffers'],
			},
		},
		description: 'Comma-separated list of offer IDs',
	},
];
