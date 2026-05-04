import type { INodeProperties } from 'n8n-workflow';

export const contactOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['contact'],
			},
		},
		options: [
			{
				name: 'Add Tags',
				value: 'addTags',
				description: 'Add tags to a contact',
				action: 'Add tags to a contact',
				routing: {
					request: {
						method: 'POST',
						url: '=/v1/contacts/{{$parameter["contactId"]}}/relationships/tags',
					},
				},
			},
			{
				name: 'Create',
				value: 'create',
				description: 'Create a new contact',
				action: 'Create a contact',
				routing: {
					request: {
						method: 'POST',
						url: '/v1/contacts',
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
				name: 'Delete',
				value: 'delete',
				description: 'Delete a contact',
				action: 'Delete a contact',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/v1/contacts/{{$parameter["contactId"]}}',
					},
				},
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a contact by ID',
				action: 'Get a contact',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/contacts/{{$parameter["contactId"]}}',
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
				description: 'Get many contacts',
				action: 'Get many contacts',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/contacts',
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
				description: 'Grant offers to a contact',
				action: 'Grant offers to a contact',
				routing: {
					request: {
						method: 'POST',
						url: '=/v1/contacts/{{$parameter["contactId"]}}/relationships/offers',
					},
				},
			},
			{
				name: 'List Offers',
				value: 'listOffers',
				description: 'List all offers for a contact',
				action: 'List offers for a contact',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/contacts/{{$parameter["contactId"]}}/relationships/offers',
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
				name: 'Remove Tags',
				value: 'removeTags',
				description: 'Remove tags from a contact',
				action: 'Remove tags from a contact',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/v1/contacts/{{$parameter["contactId"]}}/relationships/tags',
					},
				},
			},
			{
				name: 'Revoke Offers',
				value: 'revokeOffers',
				description: 'Revoke offers from a contact',
				action: 'Revoke offers from a contact',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/v1/contacts/{{$parameter["contactId"]}}/relationships/offers',
					},
				},
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Update a contact',
				action: 'Update a contact',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/v1/contacts/{{$parameter["contactId"]}}',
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

export const contactFields: INodeProperties[] = [
	// ----------------------------------
	//         Contact ID
	// ----------------------------------
	{
		displayName: 'Contact ID',
		name: 'contactId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['contact'],
				operation: ['get', 'update', 'delete', 'addTags', 'removeTags', 'grantOffers', 'listOffers', 'revokeOffers'],
			},
		},
		description: 'The unique identifier of the contact',
	},

	// ----------------------------------
	//         Create: Required Fields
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
				resource: ['contact'],
				operation: ['create'],
			},
		},
		description: 'Email address of the contact',
		routing: {
			send: {
				type: 'body',
				property: 'data.attributes.email',
			},
		},
	},
	{
		displayName: 'Site ID',
		name: 'siteId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['contact'],
				operation: ['create'],
			},
		},
		description: 'The Kajabi Site ID to create the contact in',
		routing: {
			send: {
				type: 'body',
				property: 'data.relationships.site.data.id',
			},
		},
	},
	// Hidden field to set the relationship type
	{
		displayName: 'Site Type',
		name: 'siteType',
		type: 'hidden',
		default: 'sites',
		displayOptions: {
			show: {
				resource: ['contact'],
				operation: ['create'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'data.relationships.site.data.type',
			},
		},
	},
	// Hidden field to set the data type
	{
		displayName: 'Data Type',
		name: 'dataType',
		type: 'hidden',
		default: 'contacts',
		displayOptions: {
			show: {
				resource: ['contact'],
				operation: ['create', 'update'],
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
	//         Create/Update: Additional Fields
	// ----------------------------------
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: {
			show: {
				resource: ['contact'],
				operation: ['create', 'update'],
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
				displayName: 'External User ID',
				name: 'externalUserId',
				type: 'string',
				default: '',
				description: 'External identifier for integration purposes',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.external_user_id',
					},
				},
			},
			{
				displayName: 'Name',
				name: 'name',
				type: 'string',
				default: '',
				description: 'Full name of the contact',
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
				description: 'Phone number of the contact',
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
				description: 'State or province',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.address_state',
					},
				},
			},
			{
				displayName: 'Subscribed',
				name: 'subscribed',
				type: 'boolean',
				default: true,
				description: 'Whether the contact is subscribed to emails',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.subscribed',
					},
				},
			},
			{
				displayName: 'ZIP Code',
				name: 'addressZip',
				type: 'string',
				default: '',
				description: 'Postal or ZIP code',
				routing: {
					send: {
						type: 'body',
						property: 'data.attributes.address_zip',
					},
				},
			},
		],
	},

	// ----------------------------------
	//         Update: Contact ID in body
	// ----------------------------------
	{
		displayName: 'Contact ID for Body',
		name: 'contactIdBody',
		type: 'hidden',
		default: '={{$parameter["contactId"]}}',
		displayOptions: {
			show: {
				resource: ['contact'],
				operation: ['update'],
			},
		},
		routing: {
			send: {
				type: 'body',
				property: 'data.id',
			},
		},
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
				resource: ['contact'],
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
				resource: ['contact'],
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
				resource: ['contact'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Created In Last (Days)',
				name: 'createdInLast',
				type: 'number',
				default: '',
				description: 'Filter contacts created within the last N days',
				routing: {
					send: {
						type: 'query',
						property: 'filter[created_in_last]',
					},
				},
			},
			{
				displayName: 'Email Contains',
				name: 'emailContains',
				type: 'string',
				default: '',
				description: 'Filter contacts whose email contains this string',
				routing: {
					send: {
						type: 'query',
						property: 'filter[email_contains]',
					},
				},
			},
			{
				displayName: 'Has Offer ID',
				name: 'hasOfferId',
				type: 'string',
				default: '',
				description: 'Filter contacts that have this offer',
				routing: {
					send: {
						type: 'query',
						property: 'filter[has_offer_id]',
					},
				},
			},
			{
				displayName: 'Has Tag ID',
				name: 'hasTagId',
				type: 'string',
				default: '',
				description: 'Filter contacts that have this tag',
				routing: {
					send: {
						type: 'query',
						property: 'filter[has_tag_id]',
					},
				},
			},
			{
				displayName: 'Joined In Last (Days)',
				name: 'joinedInLast',
				type: 'number',
				default: '',
				description: 'Filter contacts that joined within the last N days',
				routing: {
					send: {
						type: 'query',
						property: 'filter[joined_in_last]',
					},
				},
			},
			{
				displayName: 'Name Contains',
				name: 'nameContains',
				type: 'string',
				default: '',
				description: 'Filter contacts whose name contains this string',
				routing: {
					send: {
						type: 'query',
						property: 'filter[name_contains]',
					},
				},
			},
			{
				displayName: 'Net Revenue Greater Than',
				name: 'netRevenueGreaterThan',
				type: 'number',
				default: '',
				description: 'Filter contacts with revenue above this amount (in cents)',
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
				description: 'Filter contacts with revenue below this amount (in cents)',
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
				description: 'Filter by subscription status',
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
	//         Add/Remove Tags
	// ----------------------------------
	{
		displayName: 'Tag IDs',
		name: 'tagIds',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['contact'],
				operation: ['addTags', 'removeTags'],
			},
		},
		description: 'Comma-separated list of tag IDs to add or remove',
	},

	// ----------------------------------
	//         Grant/Revoke Offers
	// ----------------------------------
	{
		displayName: 'Offer IDs',
		name: 'offerIds',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['contact'],
				operation: ['grantOffers', 'revokeOffers'],
			},
		},
		description: 'Comma-separated list of offer IDs to grant or revoke',
	},
	{
		displayName: 'Options',
		name: 'grantOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: {
			show: {
				resource: ['contact'],
				operation: ['grantOffers'],
			},
		},
		options: [
			{
				displayName: 'Suppress Welcome Email',
				name: 'suppressWelcomeEmail',
				type: 'boolean',
				default: false,
				description: 'Whether to suppress the welcome email when granting the offer',
				routing: {
					send: {
						type: 'body',
						property: 'meta.suppress_welcome_email',
					},
				},
			},
		],
	},
];
