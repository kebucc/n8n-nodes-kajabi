import type {
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	IN8nHttpFullResponse,
	INodeExecutionData,
	INodeProperties,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import {
	buildIncludeField,
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

const RELATIONSHIP_PAGINATION_OUTPUT = {
	postReceive: [
		{
			type: 'rootProperty' as const,
			properties: {
				property: 'data',
			},
		},
	],
};

/**
 * Validates a numeric ID parameter and throws a clear error when missing/invalid,
 * preventing URLs like /v1/contacts/ that the API treats as a list.
 */
/**
 * Validates a numeric ID parameter and rejects non-numeric / path-injecting input
 * (Kajabi resource IDs are always numeric strings). Prevents URLs like
 * `/v1/contacts/123/relationships/...` that would arise from a contactId of
 * `123/relationships`. Throws a clear error before the request leaves n8n.
 */
async function validateRequiredId(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
	parameterName: string,
): Promise<IHttpRequestOptions> {
	const value = this.getNodeParameter(parameterName, '') as string;
	const trimmed = `${value}`.trim();
	if (!trimmed) {
		throw new NodeOperationError(
			this.getNode(),
			`${parameterName} is required and cannot be empty.`,
		);
	}
	if (!/^[0-9]+$/.test(trimmed)) {
		throw new NodeOperationError(
			this.getNode(),
			`${parameterName} must be a numeric ID (got "${trimmed}").`,
		);
	}
	return requestOptions;
}

async function validateContactId(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	return validateRequiredId.call(this, requestOptions, 'contactId');
}

/**
 * preSend hook that builds a JSON:API relationship body from a comma-separated
 * list of IDs. Used by addTags/removeTags/replaceTags/grantOffers/revokeOffers/replaceOffers.
 */
function buildRelationshipBodyPreSend(
	parameterName: string,
	jsonApiType: string,
	options: { includeMeta?: boolean } = {},
) {
	return async function (
		this: IExecuteSingleFunctions,
		requestOptions: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const raw = this.getNodeParameter(parameterName, '') as string;
		const ids = raw
			.split(',')
			.map((id) => id.trim())
			.filter(Boolean);

		if (ids.length === 0) {
			throw new NodeOperationError(
				this.getNode(),
				`${parameterName} must contain at least one ID`,
			);
		}

		const data = ids.map((id) => ({ id, type: jsonApiType }));
		const body: Record<string, unknown> = { data };

		if (options.includeMeta) {
			const grantOpts = this.getNodeParameter('grantOptions', {}) as {
				sendCustomerWelcomeEmail?: boolean;
			};
			if (typeof grantOpts.sendCustomerWelcomeEmail === 'boolean') {
				body.meta = { send_customer_welcome_email: grantOpts.sendCustomerWelcomeEmail };
			}
		}

		requestOptions.body = body;
		return requestOptions;
	};
}

/**
 * postReceive helper that returns an empty success object for 204 No Content responses
 * (DELETE relationship endpoints typically return 204 with no body).
 */
async function returnSuccessOnNoContent(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (response.statusCode === 204 || items.length === 0) {
		return [{ json: { success: true, statusCode: response.statusCode } }];
	}
	return items;
}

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
					send: {
						preSend: [
							validateContactId,
							buildRelationshipBodyPreSend('tagIds', 'contact_tags'),
						],
					},
					output: {
						postReceive: [returnSuccessOnNoContent],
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
					send: {
						preSend: [validateContactId],
					},
					output: {
						postReceive: [returnSuccessOnNoContent],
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
					send: {
						preSend: [validateContactId],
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
					send: {
						paginate: '={{$parameter["returnAll"] === true}}',
					},
					operations: {
						pagination: jsonApiPagination,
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
					send: {
						preSend: [
							validateContactId,
							buildRelationshipBodyPreSend('offerIds', 'offers', { includeMeta: true }),
						],
					},
					output: {
						postReceive: [returnSuccessOnNoContent],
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
					send: {
						preSend: [validateContactId],
					},
					output: RELATIONSHIP_PAGINATION_OUTPUT,
				},
			},
			{
				name: 'List Tags',
				value: 'listTags',
				description: 'List all tags for a contact',
				action: 'List tags for a contact',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/contacts/{{$parameter["contactId"]}}/relationships/tags',
					},
					send: {
						preSend: [validateContactId],
					},
					output: RELATIONSHIP_PAGINATION_OUTPUT,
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
					send: {
						preSend: [
							validateContactId,
							buildRelationshipBodyPreSend('tagIds', 'contact_tags'),
						],
					},
					output: {
						postReceive: [returnSuccessOnNoContent],
					},
				},
			},
			{
				name: 'Replace Offers',
				value: 'replaceOffers',
				description: 'Replace all offers for a contact (sets the full list)',
				action: 'Replace offers for a contact',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/v1/contacts/{{$parameter["contactId"]}}/relationships/offers',
					},
					send: {
						preSend: [
							validateContactId,
							buildRelationshipBodyPreSend('offerIds', 'offers'),
						],
					},
					output: {
						postReceive: [returnSuccessOnNoContent],
					},
				},
			},
			{
				name: 'Replace Tags',
				value: 'replaceTags',
				description: 'Replace all tags for a contact (sets the full list)',
				action: 'Replace tags for a contact',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/v1/contacts/{{$parameter["contactId"]}}/relationships/tags',
					},
					send: {
						preSend: [
							validateContactId,
							buildRelationshipBodyPreSend('tagIds', 'contact_tags'),
						],
					},
					output: {
						postReceive: [returnSuccessOnNoContent],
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
					send: {
						preSend: [
							validateContactId,
							buildRelationshipBodyPreSend('offerIds', 'offers'),
						],
					},
					output: {
						postReceive: [returnSuccessOnNoContent],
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
					send: {
						preSend: [validateContactId],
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
				operation: [
					'get',
					'update',
					'delete',
					'addTags',
					'removeTags',
					'replaceTags',
					'listTags',
					'grantOffers',
					'listOffers',
					'replaceOffers',
					'revokeOffers',
				],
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
				displayName: 'External User ID',
				name: 'externalUserId',
				type: 'string',
				default: '',
				description: 'External identifier for integration purposes',
				routing: { send: { type: 'body', property: 'data.attributes.external_user_id' } },
			},
			{
				displayName: 'Name',
				name: 'name',
				type: 'string',
				default: '',
				description: 'Full name of the contact',
				routing: { send: { type: 'body', property: 'data.attributes.name' } },
			},
			{
				displayName: 'Phone Number',
				name: 'phoneNumber',
				type: 'string',
				default: '',
				description: 'Phone number of the contact',
				routing: { send: { type: 'body', property: 'data.attributes.phone_number' } },
			},
			{
				displayName: 'State',
				name: 'addressState',
				type: 'string',
				default: '',
				description: 'State or province',
				routing: { send: { type: 'body', property: 'data.attributes.address_state' } },
			},
			{
				displayName: 'Subscribed',
				name: 'subscribed',
				type: 'boolean',
				default: true,
				description: 'Whether the contact is subscribed to emails',
				routing: { send: { type: 'body', property: 'data.attributes.subscribed' } },
			},
			{
				displayName: 'ZIP Code',
				name: 'addressZip',
				type: 'string',
				default: '',
				description: 'Postal or ZIP code',
				routing: { send: { type: 'body', property: 'data.attributes.address_zip' } },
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
	//         Get All: Pagination + Sort + Sparse + Include
	// ----------------------------------
	...buildPaginationFields('contact'),
	buildSortField('contact', '-created_at'),
	buildSparseFieldsField('contact', 'contacts'),
	buildIncludeField('contact', [
		{ name: 'Site', value: 'site' },
		{ name: 'Tags', value: 'tags' },
		{ name: 'Offers', value: 'offers' },
	]),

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
				routing: { send: { type: 'query', property: 'filter[created_in_last]' } },
			},
			{
				displayName: 'Email Contains',
				name: 'emailCont',
				type: 'string',
				default: '',
				description: 'Filter contacts whose email contains this string',
				routing: { send: { type: 'query', property: 'filter[email_cont]' } },
			},
			{
				displayName: 'Has Offer ID',
				name: 'hasOfferId',
				type: 'string',
				default: '',
				description: 'Filter contacts that have this offer',
				routing: { send: { type: 'query', property: 'filter[has_offer_id]' } },
			},
			{
				displayName: 'Has Tag ID',
				name: 'hasTagId',
				type: 'string',
				default: '',
				description: 'Filter contacts that have this tag',
				routing: { send: { type: 'query', property: 'filter[has_tag_id]' } },
			},
			{
				displayName: 'Joined In Last (Days)',
				name: 'joinedInLast',
				type: 'number',
				default: '',
				description: 'Filter contacts that joined within the last N days',
				routing: { send: { type: 'query', property: 'filter[joined_in_last]' } },
			},
			{
				displayName: 'Name Contains',
				name: 'nameCont',
				type: 'string',
				default: '',
				description: 'Filter contacts whose name contains this string',
				routing: { send: { type: 'query', property: 'filter[name_cont]' } },
			},
			{
				displayName: 'Net Revenue Greater Than (Cents)',
				name: 'netRevenueGreaterThan',
				type: 'number',
				default: '',
				description: 'Filter contacts with revenue above this amount, in cents (e.g. 9900 = $99.00)',
				routing: { send: { type: 'query', property: 'filter[net_revenue_greater_than]' } },
			},
			{
				displayName: 'Net Revenue Less Than (Cents)',
				name: 'netRevenueLessThan',
				type: 'number',
				default: '',
				description: 'Filter contacts with revenue below this amount, in cents',
				routing: { send: { type: 'query', property: 'filter[net_revenue_less_than]' } },
			},
			{
				displayName: 'Phone Number Contains',
				name: 'phoneNumberCont',
				type: 'string',
				default: '',
				description: 'Filter contacts whose phone number contains this string',
				routing: { send: { type: 'query', property: 'filter[phone_number_cont]' } },
			},
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				description: 'Fuzzy search on name and email',
				routing: { send: { type: 'query', property: 'filter[search]' } },
			},
			{
				displayName: 'Site ID',
				name: 'siteId',
				type: 'string',
				default: '={{$credentials.siteId}}',
				description:
					'Filter by Site ID (required for multi-site accounts). Defaults to credential siteId.',
				routing: { send: { type: 'query', property: 'filter[site_id]' } },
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
				description: 'Filter by subscription status. "Any" disables the filter.',
				routing: { send: { type: 'query', property: 'filter[subscribed]' } },
			},
		],
	},

	// ----------------------------------
	//         Add/Remove/Replace Tags
	// ----------------------------------
	{
		displayName: 'Tag IDs',
		name: 'tagIds',
		type: 'string',
		default: '',
		required: true,
		placeholder: '12345,67890',
		displayOptions: {
			show: {
				resource: ['contact'],
				operation: ['addTags', 'removeTags', 'replaceTags'],
			},
		},
		description: 'Comma-separated list of tag IDs. Numeric IDs only. Body is built as JSON:API `{data:[{ID,type:"contact_tags"}]}`.',
	},

	// ----------------------------------
	//         Grant/Revoke/Replace Offers
	// ----------------------------------
	{
		displayName: 'Offer IDs',
		name: 'offerIds',
		type: 'string',
		default: '',
		required: true,
		placeholder: '12345,67890',
		displayOptions: {
			show: {
				resource: ['contact'],
				operation: ['grantOffers', 'revokeOffers', 'replaceOffers'],
			},
		},
		description: 'Comma-separated list of offer IDs',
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
				displayName: 'Send Customer Welcome Email',
				name: 'sendCustomerWelcomeEmail',
				type: 'boolean',
				default: true,
				description:
					'Whether Kajabi should send the customer welcome email when granting the offer (default true)',
			},
		],
	},
];
