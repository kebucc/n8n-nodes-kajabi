import type { INodeProperties } from 'n8n-workflow';

/**
 * Factory builders for properties shared across multiple resources.
 * Reduces duplication for pagination, sort, sparse fields, and JSON:API include.
 */

/**
 * Build the standard "Return All" + "Limit" pair for a getAll operation.
 * When Return All is true, n8n auto-paginates via the routing.operations.pagination
 * configured at the operation level (see jsonApiPagination below).
 */
export function buildPaginationFields(resource: string): INodeProperties[] {
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			default: false,
			displayOptions: {
				show: {
					resource: [resource],
					operation: ['getAll'],
				},
			},
			description: 'Whether to return all results or only up to a given limit',
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			default: 50,
			displayOptions: {
				show: {
					resource: [resource],
					operation: ['getAll'],
					returnAll: [false],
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
					resource: [resource],
					operation: ['getAll'],
					returnAll: [false],
				},
			},
			typeOptions: {
				minValue: 1,
			},
			description: 'Page number to retrieve (starts at 1, ignored when Return All is true)',
			routing: {
				send: {
					type: 'query',
					property: 'page[number]',
				},
			},
		},
		// Hidden field: when Return All is enabled, force the largest possible page size
		// (100, the Kajabi maximum) so auto-pagination needs as few HTTP round-trips as possible.
		{
			displayName: 'Page Size (Return All)',
			name: 'pageSizeReturnAll',
			type: 'hidden',
			default: 100,
			displayOptions: {
				show: {
					resource: [resource],
					operation: ['getAll'],
					returnAll: [true],
				},
			},
			routing: {
				send: {
					type: 'query',
					property: 'page[size]',
				},
			},
		},
	];
}

/**
 * Build a JSON:API sort field that maps to the `sort` query param.
 * Accepts comma-separated fields with `-` prefix for descending.
 */
export function buildSortField(resource: string, placeholder = '-created_at'): INodeProperties {
	return {
		displayName: 'Sort',
		name: 'sort',
		type: 'string',
		default: '',
		placeholder,
		displayOptions: {
			show: {
				resource: [resource],
				operation: ['getAll'],
			},
		},
		description:
			'JSON:API sort. Comma-separated field names; prefix with `-` for descending. Example: `-created_at,name`',
		routing: {
			send: {
				type: 'query',
				property: 'sort',
			},
		},
	};
}

/**
 * Build a sparse fields ("fields[<jsonApiType>]=...") field for getAll/get operations.
 * jsonApiType is the JSON:API resource type (e.g. "contacts", "kajabi_payments_payouts").
 */
export function buildSparseFieldsField(
	resource: string,
	jsonApiType: string,
	operations: string[] = ['getAll', 'get'],
): INodeProperties {
	return {
		displayName: 'Sparse Fields',
		name: 'sparseFields',
		type: 'string',
		default: '',
		placeholder: 'name,email,created_at',
		displayOptions: {
			show: {
				resource: [resource],
				operation: operations,
			},
		},
		description:
			'Comma-separated list of attributes to return. Reduces payload size; leave empty for all fields.',
		routing: {
			send: {
				type: 'query',
				property: `fields[${jsonApiType}]`,
			},
		},
	};
}

/**
 * Build an Include field for eager-loading JSON:API relationships.
 */
export function buildIncludeField(
	resource: string,
	options: Array<{ name: string; value: string }>,
	operations: string[] = ['getAll', 'get'],
): INodeProperties {
	return {
		displayName: 'Include',
		name: 'include',
		type: 'multiOptions',
		default: [],
		displayOptions: {
			show: {
				resource: [resource],
				operation: operations,
			},
		},
		options,
		description: 'Relationships to eager-load (returned in response "included" array)',
		routing: {
			send: {
				type: 'query',
				property: 'include',
				value: '={{ ($value || []).join(",") }}',
			},
		},
	};
}

/**
 * Standard JSON:API pagination config for n8n declarative routing.
 * Uses `links.next` for cursor-style pagination over page-based API.
 *
 * Safety: capped at 1000 pages to avoid runaway loops if the upstream
 * returns a self-referential or malformed `links.next`. The continue
 * predicate also rejects empty-string URLs.
 */
export const jsonApiPagination = {
	type: 'generic' as const,
	properties: {
		continue:
			'={{ $response.body?.links?.next != null && typeof $response.body.links.next === "string" && $response.body.links.next.length > 0 }}',
		request: {
			url: '={{ $response.body.links.next }}',
		},
		maxRequests: 1000,
	},
};
