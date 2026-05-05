import type { INodeProperties } from 'n8n-workflow';

import {
	buildPaginationFields,
	buildSortField,
	buildSparseFieldsField,
	jsonApiPagination,
} from './SharedFields';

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
							{ type: 'rootProperty', properties: { property: 'data' } },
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
					send: { paginate: '={{$parameter["returnAll"] === true}}' },
					operations: { pagination: jsonApiPagination },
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
	//         Get All: Pagination + Sort + Sparse
	// ----------------------------------
	...buildPaginationFields('course'),
	buildSortField('course', '-created_at'),
	buildSparseFieldsField('course', 'courses'),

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
				displayName: 'Description Contains',
				name: 'descriptionCont',
				type: 'string',
				default: '',
				description: 'Filter courses whose description contains this string',
				routing: { send: { type: 'query', property: 'filter[description_cont]' } },
			},
			{
				displayName: 'Publish Status',
				name: 'publishStatusEq',
				type: 'options',
				options: [
					{ name: 'Any', value: '' },
					{ name: 'Draft', value: 'draft' },
					{ name: 'Published', value: 'published' },
				],
				default: '',
				description: 'Filter by publish status. "Any" disables the filter.',
				routing: { send: { type: 'query', property: 'filter[publish_status_eq]' } },
			},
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
				description: 'Filter courses whose title contains this string',
				routing: { send: { type: 'query', property: 'filter[title_cont]' } },
			},
		],
	},
];
