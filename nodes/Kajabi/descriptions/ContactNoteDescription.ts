import type {
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	IN8nHttpFullResponse,
	INodeExecutionData,
	INodeProperties,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import {
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

async function validateNoteId(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const value = this.getNodeParameter('noteId', '') as string;
	const trimmed = `${value}`.trim();
	if (!trimmed) {
		throw new NodeOperationError(this.getNode(), 'noteId is required and cannot be empty.');
	}
	if (!/^[0-9]+$/.test(trimmed)) {
		throw new NodeOperationError(
			this.getNode(),
			`noteId must be a numeric ID (got "${trimmed}").`,
		);
	}
	return requestOptions;
}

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

export const contactNoteOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['contactNote'],
			},
		},
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Create a new contact note',
				action: 'Create a contact note',
				routing: {
					request: {
						method: 'POST',
						url: '/v1/contact_notes',
					},
					output: {
						postReceive: [
							{ type: 'rootProperty', properties: { property: 'data' } },
						],
					},
				},
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete a contact note',
				action: 'Delete a contact note',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/v1/contact_notes/{{$parameter["noteId"]}}',
					},
					send: { preSend: [validateNoteId] },
					output: { postReceive: [returnSuccessOnNoContent] },
				},
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a contact note by ID',
				action: 'Get a contact note',
				routing: {
					request: {
						method: 'GET',
						url: '=/v1/contact_notes/{{$parameter["noteId"]}}',
					},
					send: { preSend: [validateNoteId] },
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
				description: 'Get many contact notes',
				action: 'Get many contact notes',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/contact_notes',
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
				name: 'Update',
				value: 'update',
				description: 'Update a contact note (only the body can be updated)',
				action: 'Update a contact note',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/v1/contact_notes/{{$parameter["noteId"]}}',
					},
					send: { preSend: [validateNoteId] },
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

export const contactNoteFields: INodeProperties[] = [
	// ----------------------------------
	//         Note ID
	// ----------------------------------
	{
		displayName: 'Note ID',
		name: 'noteId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['contactNote'],
				operation: ['get', 'update', 'delete'],
			},
		},
		description: 'The unique identifier of the contact note',
	},

	// ----------------------------------
	//         Create: Required Fields
	// ----------------------------------
	{
		displayName: 'Contact ID',
		name: 'contactId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['contactNote'],
				operation: ['create'],
			},
		},
		description: 'The contact this note belongs to',
		routing: {
			send: {
				type: 'body',
				property: 'data.relationships.contact.data.id',
			},
		},
	},
	{
		displayName: 'Body',
		name: 'noteBody',
		type: 'string',
		default: '',
		required: true,
		typeOptions: {
			rows: 4,
		},
		displayOptions: {
			show: {
				resource: ['contactNote'],
				operation: ['create', 'update'],
			},
		},
		description: 'Text content of the note',
		routing: {
			send: {
				type: 'body',
				property: 'data.attributes.body',
			},
		},
	},
	{
		displayName: 'Data Type',
		name: 'dataType',
		type: 'hidden',
		default: 'contact_notes',
		displayOptions: {
			show: {
				resource: ['contactNote'],
				operation: ['create', 'update'],
			},
		},
		routing: { send: { type: 'body', property: 'data.type' } },
	},
	{
		displayName: 'Contact Relationship Type',
		name: 'contactRelType',
		type: 'hidden',
		default: 'contacts',
		displayOptions: {
			show: {
				resource: ['contactNote'],
				operation: ['create'],
			},
		},
		routing: {
			send: { type: 'body', property: 'data.relationships.contact.data.type' },
		},
	},
	{
		displayName: 'Note ID for Body',
		name: 'noteIdBody',
		type: 'hidden',
		default: '={{$parameter["noteId"]}}',
		displayOptions: {
			show: {
				resource: ['contactNote'],
				operation: ['update'],
			},
		},
		routing: { send: { type: 'body', property: 'data.id' } },
	},

	// ----------------------------------
	//         Get All: Pagination + Sort + Sparse
	// ----------------------------------
	...buildPaginationFields('contactNote'),
	buildSortField('contactNote', '-created_at'),
	buildSparseFieldsField('contactNote', 'contact_notes'),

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
				resource: ['contactNote'],
				operation: ['getAll'],
			},
		},
		options: [
			{
				displayName: 'Contact ID',
				name: 'contactIdFilter',
				type: 'string',
				default: '',
				description: 'Filter notes by contact',
				routing: { send: { type: 'query', property: 'filter[contact_id]' } },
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
