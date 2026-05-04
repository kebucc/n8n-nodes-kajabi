import type {
	IDataObject,
	IExecuteFunctions,
	IHookFunctions,
	IHttpRequestMethods,
	ILoadOptionsFunctions,
	IRequestOptions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

/**
 * Make an authenticated request to the Kajabi API
 */
export async function kajabiApiRequest(
	this: IExecuteFunctions | ILoadOptionsFunctions | IHookFunctions,
	method: IHttpRequestMethods,
	endpoint: string,
	body: IDataObject = {},
	qs: IDataObject = {},
	uri?: string,
): Promise<IDataObject> {
	const authenticationMethod = this.getNodeParameter('authentication', 0, 'oAuth2') as string;

	const options: IRequestOptions = {
		method,
		qs,
		uri: uri || `https://api.kajabi.com${endpoint}`,
		json: true,
		headers: {
			Accept: 'application/vnd.api+json',
			'Content-Type': 'application/vnd.api+json',
		},
	};

	if (Object.keys(body).length > 0) {
		options.body = body;
	}

	try {
		if (authenticationMethod === 'oAuth2') {
			return await this.helpers.requestOAuth2.call(this, 'kajabiOAuth2Api', options);
		} else {
			return await this.helpers.requestWithAuthentication.call(this, 'kajabiApi', options);
		}
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject);
	}
}

/**
 * Make an authenticated request and return all items (handles pagination)
 */
export async function kajabiApiRequestAllItems(
	this: IExecuteFunctions | ILoadOptionsFunctions,
	method: IHttpRequestMethods,
	endpoint: string,
	body: IDataObject = {},
	qs: IDataObject = {},
): Promise<IDataObject[]> {
	const returnData: IDataObject[] = [];
	let page = 1;
	let hasMorePages = true;

	qs['page[size]'] = 100;

	while (hasMorePages) {
		qs['page[number]'] = page;

		const response = await kajabiApiRequest.call(this, method, endpoint, body, qs);

		if (response.data && Array.isArray(response.data)) {
			returnData.push(...(response.data as IDataObject[]));
		}

		// Check if there are more pages
		const meta = response.meta as IDataObject | undefined;
		const links = response.links as IDataObject | undefined;

		if (meta && typeof meta.total_pages === 'number') {
			hasMorePages = page < meta.total_pages;
		} else if (links && links.next === null) {
			hasMorePages = false;
		} else if (!links?.next) {
			hasMorePages = false;
		}

		page++;

		// Safety limit to prevent infinite loops
		if (page > 1000) {
			hasMorePages = false;
		}
	}

	return returnData;
}

/**
 * Format tag IDs for JSON:API relationship format
 */
export function formatTagsForJsonApi(tagIds: string): IDataObject[] {
	if (!tagIds || tagIds.trim() === '') {
		return [];
	}
	return tagIds.split(',').map((id) => ({
		id: id.trim(),
		type: 'contact_tags',
	}));
}

/**
 * Format offer IDs for JSON:API relationship format
 */
export function formatOffersForJsonApi(offerIds: string): IDataObject[] {
	if (!offerIds || offerIds.trim() === '') {
		return [];
	}
	return offerIds.split(',').map((id) => ({
		id: id.trim(),
		type: 'offers',
	}));
}

/**
 * Transform JSON:API response to flat structure
 */
export function flattenJsonApiResponse(item: IDataObject): IDataObject {
	const result: IDataObject = {
		id: item.id,
		type: item.type,
	};

	// Flatten attributes
	if (item.attributes && typeof item.attributes === 'object') {
		Object.assign(result, item.attributes);
	}

	// Include relationship IDs
	if (item.relationships && typeof item.relationships === 'object') {
		const relationships = item.relationships as IDataObject;
		for (const [key, value] of Object.entries(relationships)) {
			const rel = value as IDataObject;
			if (rel.data) {
				if (Array.isArray(rel.data)) {
					result[`${key}_ids`] = (rel.data as IDataObject[]).map((d) => d.id);
				} else if (typeof rel.data === 'object') {
					result[`${key}_id`] = (rel.data as IDataObject).id;
				}
			}
		}
	}

	return result;
}

/**
 * Build JSON:API request body for creating/updating resources
 */
export function buildJsonApiBody(
	resourceType: string,
	attributes: IDataObject,
	relationships?: IDataObject,
	id?: string,
): IDataObject {
	const data: IDataObject = {
		type: resourceType,
		attributes,
	};

	if (id) {
		data.id = id;
	}

	if (relationships && Object.keys(relationships).length > 0) {
		data.relationships = relationships;
	}

	return { data };
}

/**
 * Handle Kajabi error responses
 */
export function handleKajabiError(error: IDataObject): string {
	if (error.errors && Array.isArray(error.errors)) {
		const errors = error.errors as IDataObject[];
		return errors
			.map((e) => {
				const status = e.status || 'Unknown';
				const title = e.title || 'Error';
				const detail = e.detail || 'An error occurred';
				return `[${status}] ${title}: ${detail}`;
			})
			.join('; ');
	}
	return 'An unknown error occurred';
}
