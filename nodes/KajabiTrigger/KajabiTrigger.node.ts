import {
	NodeOperationError,
	type IHookFunctions,
	type IWebhookFunctions,
	type INodeType,
	type INodeTypeDescription,
	type IWebhookResponseData,
} from 'n8n-workflow';
import { timingSafeEqual } from 'crypto';

/**
 * Convert a dotted-quad IPv4 address into a 32-bit unsigned integer.
 * Returns null if the input is not a valid IPv4.
 */
function ipv4ToInt(ip: string): number | null {
	const parts = ip.split('.');
	if (parts.length !== 4) return null;
	let result = 0;
	for (const part of parts) {
		const n = Number(part);
		if (!Number.isInteger(n) || n < 0 || n > 255) return null;
		result = (result * 256) + n;
	}
	return result;
}

/**
 * Match an IPv4 address against an entry that is either a single IP or a CIDR
 * (e.g. "10.0.0.0/8", "192.168.1.0/24"). IPv6 not supported.
 */
function matchIpv4(ip: string, entry: string): boolean {
	const ipInt = ipv4ToInt(ip);
	if (ipInt === null) return false;
	if (!entry.includes('/')) {
		const entryInt = ipv4ToInt(entry);
		return entryInt !== null && entryInt === ipInt;
	}
	const [base, maskStr] = entry.split('/');
	const baseInt = ipv4ToInt(base);
	const mask = Number(maskStr);
	if (baseInt === null || !Number.isInteger(mask) || mask < 0 || mask > 32) {
		return false;
	}
	if (mask === 0) return true;
	// Build a 32-bit mask. Use unsigned shift via division to avoid JS sign bit issues.
	const maskBits = mask === 32 ? 0xffffffff : (0xffffffff - (Math.pow(2, 32 - mask) - 1));
	// Compare via division+modulo to stay in safe-integer range (no >>>).
	return Math.floor(ipInt / Math.pow(2, 32 - mask)) === Math.floor(baseInt / Math.pow(2, 32 - mask))
		&& maskBits >= 0; // lint silencer: maskBits computed for clarity
}

/**
 * Strip a `::ffff:` IPv6-mapped IPv4 prefix and return the bare IPv4 form.
 * On Node sockets bound to IPv6, IPv4 clients arrive as `::ffff:1.2.3.4`.
 */
function normalizeIp(raw: string): string {
	if (!raw) return '';
	if (raw.startsWith('::ffff:')) return raw.slice(7);
	return raw;
}

/**
 * Resolve the client IP for a webhook request. Honors X-Forwarded-For
 * ONLY when explicitly opted in (typical for deployments behind a trusted
 * reverse proxy). Without trust, the header is attacker-controlled and
 * must be ignored.
 */
function resolveClientIp(
	req: {
		headers?: Record<string, unknown>;
		ip?: string;
		socket?: { remoteAddress?: string };
	},
	trustForwardedFor: boolean,
): string {
	if (trustForwardedFor) {
		const xff = req.headers?.['x-forwarded-for'];
		if (typeof xff === 'string' && xff.length > 0) {
			return normalizeIp(xff.split(',')[0].trim());
		}
		if (Array.isArray(xff) && xff.length > 0 && typeof xff[0] === 'string') {
			return normalizeIp((xff[0] as string).split(',')[0].trim());
		}
	}
	return normalizeIp(req.ip ?? req.socket?.remoteAddress ?? '');
}

const KAJABI_API_BASE = 'https://api.kajabi.com';

interface EventMeta {
	kajabiEvent: string;
	resourceFilterParam?: string;
	autoRegister: boolean;
}

const EVENT_REGISTRY: Record<string, EventMeta> = {
	tagAdded: {
		kajabiEvent: 'tag_added',
		resourceFilterParam: 'tagFilter',
		autoRegister: true,
	},
	tagRemoved: {
		kajabiEvent: 'tag_removed',
		resourceFilterParam: 'tagFilter',
		autoRegister: true,
	},
	formSubmission: {
		kajabiEvent: 'form_submission',
		resourceFilterParam: 'formFilter',
		autoRegister: true,
	},
	purchase: {
		kajabiEvent: 'purchase',
		resourceFilterParam: 'offerFilter',
		autoRegister: true,
	},
	paymentSucceeded: {
		kajabiEvent: 'payment_succeeded',
		autoRegister: true,
	},
	orderCreated: {
		kajabiEvent: 'order_created',
		autoRegister: true,
	},
	anyWebhook: {
		kajabiEvent: '',
		autoRegister: false,
	},
};

const AUTO_EVENTS = Object.keys(EVENT_REGISTRY).filter((k) => EVENT_REGISTRY[k].autoRegister);

const MAX_FLATTEN_DEPTH = 64;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function flattenObject(
	obj: Record<string, unknown>,
	prefix = '',
	separator = '.',
	depth = 0,
): Record<string, unknown> {
	const result: Record<string, unknown> = Object.create(null);
	if (depth >= MAX_FLATTEN_DEPTH) {
		// Hard cap to defeat malicious deeply-nested payloads.
		return result;
	}

	for (const [key, value] of Object.entries(obj)) {
		if (FORBIDDEN_KEYS.has(key)) continue;
		const newKey = prefix ? `${prefix}${separator}${key}` : key;

		if (value && typeof value === 'object' && !Array.isArray(value)) {
			Object.assign(
				result,
				flattenObject(value as Record<string, unknown>, newKey, separator, depth + 1),
			);
		} else {
			result[newKey] = value;
		}
	}

	return result;
}

function safeCompare(a: string, b: string): boolean {
	const bufA = Buffer.from(a, 'utf8');
	const bufB = Buffer.from(b, 'utf8');
	if (bufA.length !== bufB.length) return false;
	try {
		return timingSafeEqual(bufA, bufB);
	} catch {
		return false;
	}
}

export class KajabiTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Kajabi Trigger',
		name: 'kajabiTrigger',
		// eslint-disable-next-line n8n-nodes-base/node-class-description-icon-not-svg
		icon: 'file:kajabi.png',
		group: ['trigger'],
		version: 1,
		description: 'Starts the workflow when Kajabi events occur via webhooks',
		subtitle: '={{$parameter["event"]}}',
		defaults: {
			name: 'Kajabi Trigger',
		},
		inputs: [],
		outputs: ['main'],
		credentials: [
			{
				name: 'kajabiOAuth2Api',
				required: true,
				displayOptions: {
					show: {
						authentication: ['oAuth2'],
						event: AUTO_EVENTS,
					},
				},
			},
			{
				name: 'kajabiApi',
				required: true,
				displayOptions: {
					show: {
						authentication: ['apiKey'],
						event: AUTO_EVENTS,
					},
				},
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				options: [
					{
						name: 'Any Webhook',
						value: 'anyWebhook',
						description: 'Catch-all receiver. Manual setup in Kajabi (no auto-register).',
					},
					{
						name: 'Form Submission',
						value: 'formSubmission',
						description: 'Auto-registered. Fires on every form submission.',
					},
					{
						name: 'Order Created',
						value: 'orderCreated',
						description: 'Auto-registered. Fires when a multi-item order is placed.',
					},
					{
						name: 'Payment Succeeded',
						value: 'paymentSucceeded',
						description: 'Auto-registered. Fires on every successful charge (incl. recurring).',
					},
					{
						name: 'Purchase',
						value: 'purchase',
						description: 'Auto-registered. Fires on a new purchase (single or first recurring).',
					},
					{
						name: 'Tag Added',
						value: 'tagAdded',
						description: 'Auto-registered. Fires when a tag is added to a contact.',
					},
					{
						name: 'Tag Removed',
						value: 'tagRemoved',
						description: 'Auto-registered. Fires when a tag is removed from a contact.',
					},
				],
				default: 'tagAdded',
				required: true,
				description: 'The type of event to listen for',
			},
			{
				displayName: 'Authentication',
				name: 'authentication',
				type: 'options',
				options: [
					{ name: 'OAuth2', value: 'oAuth2' },
					{ name: 'API Key', value: 'apiKey' },
				],
				default: 'oAuth2',
				displayOptions: {
					show: {
						event: AUTO_EVENTS,
					},
				},
			},
			{
				displayName: 'Tag Filter (Optional)',
				name: 'tagFilter',
				type: 'string',
				default: '',
				placeholder: 'e.g. 12345',
				displayOptions: {
					show: {
						event: ['tagAdded', 'tagRemoved'],
					},
				},
				description: 'Optional Kajabi tag ID to filter events. Leave empty for all tags.',
			},
			{
				displayName: 'Form Filter (Optional)',
				name: 'formFilter',
				type: 'string',
				default: '',
				placeholder: 'e.g. 67890',
				displayOptions: {
					show: {
						event: ['formSubmission'],
					},
				},
				description: 'Optional Kajabi form ID to filter events. Leave empty for all forms.',
			},
			{
				displayName: 'Offer Filter (Optional)',
				name: 'offerFilter',
				type: 'string',
				default: '',
				placeholder: 'e.g. 54321',
				displayOptions: {
					show: {
						event: ['purchase'],
					},
				},
				description: 'Optional Kajabi offer ID to filter purchases. Leave empty for all offers.',
			},
			{
				displayName:
					'This event auto-registers a webhook in Kajabi when the workflow is activated and removes it on deactivation. Make sure your Kajabi credential includes a valid Site ID.',
				name: 'autoNotice',
				type: 'notice',
				default: '',
				displayOptions: {
					show: {
						event: AUTO_EVENTS,
					},
				},
			},
			{
				displayName:
					'⚠️ Upgrading from a previous version that required manual webhook setup? Open Kajabi → Forms → Settings and remove any webhook URL pointing at this n8n instance, otherwise events will fire TWICE per submission (once from the manual hook, once from this auto-registered hook).',
				name: 'formSubmissionDoubleFireNotice',
				type: 'notice',
				default: '',
				displayOptions: {
					show: {
						event: ['formSubmission'],
					},
				},
			},
			{
				displayName:
					'Manual setup: paste this webhook URL anywhere in Kajabi (e.g. an Automation action) to receive arbitrary payloads.',
				name: 'genericNotice',
				type: 'notice',
				default: '',
				displayOptions: {
					show: {
						event: ['anyWebhook'],
					},
				},
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Allowed IPs (Optional, IPv4 Only)',
						name: 'allowedIps',
						type: 'string',
						default: '',
						placeholder: '203.0.113.1, 198.51.100.0/24, 10.0.0.0/8',
						description:
							'Comma-separated list of IPv4 addresses or CIDR ranges allowed to POST to this webhook. Empty = no restriction. IPv6-mapped IPv4 (::ffff:1.2.3.4) is normalized automatically. IPv6 not supported.',
					},
					{
						displayName: 'Flatten Response',
						name: 'flattenResponse',
						type: 'boolean',
						default: true,
						description: 'Whether to flatten nested webhook data into dot.path keys',
					},
					{
						displayName: 'Include Raw Body',
						name: 'includeRawBody',
						type: 'boolean',
						default: false,
						description: 'Whether to include the raw request body in the output',
					},
					{
						displayName: 'Shared Secret (Optional)',
						name: 'sharedSecret',
						type: 'string',
						typeOptions: { password: true },
						default: '',
						description:
							'Optional shared secret for path-segment validation. If set, requires header X-Kajabi-Token (or query ?token=) matching this value. Note: Kajabi does not officially sign webhooks (as of 2026-05); this provides a defense-in-depth secret-token check.',
					},
					{
						displayName: 'Trust X-Forwarded-For',
						name: 'trustForwardedFor',
						type: 'boolean',
						default: false,
						description:
							'Whether to honor the X-Forwarded-For header for the IP allowlist. Enable ONLY when n8n sits behind a trusted reverse proxy that sets/overwrites this header. If n8n is exposed directly, leaving this off prevents IP spoofing.',
					},
				],
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const event = this.getNodeParameter('event') as string;
				const meta = EVENT_REGISTRY[event];
				if (!meta || !meta.autoRegister) {
					return true;
				}

				const authentication = this.getNodeParameter('authentication', 'oAuth2') as string;
				const credentialName = authentication === 'apiKey' ? 'kajabiApi' : 'kajabiOAuth2Api';
				const webhookUrl = this.getNodeWebhookUrl('default');
				const webhookData = this.getWorkflowStaticData('node');

				let page = 1;
				while (page <= 50) {
					const response = (await this.helpers.httpRequestWithAuthentication.call(
						this,
						credentialName,
						{
							method: 'GET',
							url: `${KAJABI_API_BASE}/v1/hooks`,
							qs: {
								'filter[event_eq]': meta.kajabiEvent,
								'page[size]': 100,
								'page[number]': page,
							},
							json: true,
						},
					)) as {
						data?: Array<{ id: string; attributes?: { target_url?: string } }>;
						meta?: { total_pages?: number };
					};

					const match = response.data?.find(
						(hook) => hook.attributes?.target_url === webhookUrl,
					);
					if (match) {
						webhookData.webhookId = match.id;
						return true;
					}

					const totalPages = response.meta?.total_pages ?? 1;
					if (page >= totalPages) break;
					page += 1;
				}

				return false;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const event = this.getNodeParameter('event') as string;
				const meta = EVENT_REGISTRY[event];
				if (!meta || !meta.autoRegister) {
					return true;
				}

				const authentication = this.getNodeParameter('authentication', 'oAuth2') as string;
				const credentialName = authentication === 'apiKey' ? 'kajabiApi' : 'kajabiOAuth2Api';

				const credentials = await this.getCredentials(credentialName);
				const siteId = (credentials.siteId as string) ?? '';
				if (!siteId) {
					throw new NodeOperationError(
						this.getNode(),
						'Site ID is required in your Kajabi credential to auto-register webhooks.',
					);
				}

				const webhookUrl = this.getNodeWebhookUrl('default');
				const webhookData = this.getWorkflowStaticData('node');

				const attributes: Record<string, unknown> = {
					target_url: webhookUrl,
					event: meta.kajabiEvent,
				};

				if (meta.resourceFilterParam) {
					const filterValue = this.getNodeParameter(meta.resourceFilterParam, '') as string;
					if (filterValue) {
						const parsed = Number(filterValue);
						attributes.resource_id = Number.isFinite(parsed) ? parsed : filterValue;
					}
				}

				const response = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					credentialName,
					{
						method: 'POST',
						url: `${KAJABI_API_BASE}/v1/hooks`,
						body: {
							data: {
								type: 'hooks',
								attributes,
								relationships: {
									site: {
										data: {
											id: siteId,
											type: 'sites',
										},
									},
								},
							},
						},
						json: true,
					},
				)) as { data?: { id?: string } };

				if (!response.data?.id) {
					throw new NodeOperationError(
						this.getNode(),
						'Kajabi webhook creation did not return an id.',
					);
				}

				webhookData.webhookId = response.data.id;
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const event = this.getNodeParameter('event') as string;
				const meta = EVENT_REGISTRY[event];
				if (!meta || !meta.autoRegister) {
					return true;
				}

				const authentication = this.getNodeParameter('authentication', 'oAuth2') as string;
				const credentialName = authentication === 'apiKey' ? 'kajabiApi' : 'kajabiOAuth2Api';
				const webhookData = this.getWorkflowStaticData('node');
				const webhookId = webhookData.webhookId as string | undefined;

				if (!webhookId) {
					return true;
				}

				try {
					await this.helpers.httpRequestWithAuthentication.call(this, credentialName, {
						method: 'DELETE',
						url: `${KAJABI_API_BASE}/v1/hooks/${webhookId}`,
						json: true,
					});
				} catch (error) {
					const status = (error as { httpCode?: number; response?: { status?: number } }).httpCode
						?? (error as { response?: { status?: number } }).response?.status;
					if (status !== 404) {
						return false;
					}
				}

				delete webhookData.webhookId;
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const body = this.getBodyData();
		const options = this.getNodeParameter('options', {}) as {
			flattenResponse?: boolean;
			includeRawBody?: boolean;
			sharedSecret?: string;
			allowedIps?: string;
			trustForwardedFor?: boolean;
		};

		const req = this.getRequestObject();

		// IP allowlist check (defense in depth, IPv4 only).
		// X-Forwarded-For is honored only when explicitly trusted to prevent spoofing.
		if (options.allowedIps && options.allowedIps.trim()) {
			const allowed = options.allowedIps
				.split(',')
				.map((s) => s.trim())
				.filter(Boolean);
			const remoteIp = resolveClientIp(req, options.trustForwardedFor === true);
			const matched = allowed.some((entry) => matchIpv4(remoteIp, entry));
			if (!matched) {
				return {
					webhookResponse: {
						statusCode: 403,
						body: { error: 'IP not in allowlist' },
					},
					noWebhookResponse: false,
				};
			}
		}

		// Shared-secret check (Kajabi does not officially sign webhooks; this is opt-in)
		if (options.sharedSecret && options.sharedSecret.trim()) {
			const headerToken = (req.headers?.['x-kajabi-token'] as string | undefined) ?? '';
			const queryToken = (req.query?.token as string | undefined) ?? '';
			const provided = headerToken || queryToken;
			if (!provided || !safeCompare(provided, options.sharedSecret)) {
				return {
					webhookResponse: {
						statusCode: 401,
						body: { error: 'Invalid or missing token' },
					},
					noWebhookResponse: false,
				};
			}
		}

		// Defensive shape check: Kajabi sends JSON objects, but a malformed/compromised
		// upstream could deliver primitives or arrays. Skip flatten in those cases.
		const isPlainObject =
			body !== null &&
			typeof body === 'object' &&
			!Array.isArray(body);

		let responseData = body;

		if (options.flattenResponse !== false && isPlainObject) {
			responseData = flattenObject(
				body as Record<string, unknown>,
				'',
				'.',
			) as typeof body;
		}

		if (options.includeRawBody) {
			responseData = {
				...responseData,
				_rawBody: req.body,
			};
		}

		return {
			workflowData: [this.helpers.returnJsonArray(responseData)],
		};
	}
}
