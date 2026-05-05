import type { INodeType, INodeTypeDescription } from 'n8n-workflow';

import { contactOperations, contactFields } from './descriptions/ContactDescription';
import { customerOperations, customerFields } from './descriptions/CustomerDescription';
import { offerOperations, offerFields } from './descriptions/OfferDescription';
import { courseOperations, courseFields } from './descriptions/CourseDescription';
import { formOperations, formFields } from './descriptions/FormDescription';
import {
	formSubmissionOperations,
	formSubmissionFields,
} from './descriptions/FormSubmissionDescription';
import { blogPostOperations, blogPostFields } from './descriptions/BlogPostDescription';
import { landingPageOperations, landingPageFields } from './descriptions/LandingPageDescription';
import { payoutOperations, payoutFields } from './descriptions/PayoutDescription';
import { contactTagOperations, contactTagFields } from './descriptions/ContactTagDescription';
import { contactNoteOperations, contactNoteFields } from './descriptions/ContactNoteDescription';
import { userOperations, userFields } from './descriptions/UserDescription';
import { siteOperations, siteFields } from './descriptions/SiteDescription';
import { productOperations, productFields } from './descriptions/ProductDescription';
import { purchaseOperations, purchaseFields } from './descriptions/PurchaseDescription';
import { orderOperations, orderFields } from './descriptions/OrderDescription';
import { orderItemOperations, orderItemFields } from './descriptions/OrderItemDescription';
import { transactionOperations, transactionFields } from './descriptions/TransactionDescription';
import { webhookOperations, webhookFields } from './descriptions/WebhookDescription';
import { customFieldOperations, customFieldFields } from './descriptions/CustomFieldDescription';

export class Kajabi implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Kajabi',
		name: 'kajabi',
		// eslint-disable-next-line n8n-nodes-base/node-class-description-icon-not-svg
		icon: 'file:kajabi.png',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Interact with Kajabi API to manage contacts, customers, offers, courses, purchases, orders and more',
		defaults: {
			name: 'Kajabi',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'kajabiOAuth2Api',
				required: true,
				displayOptions: {
					show: {
						authentication: ['oAuth2'],
					},
				},
			},
			{
				name: 'kajabiApi',
				required: true,
				displayOptions: {
					show: {
						authentication: ['apiKey'],
					},
				},
			},
		],
		requestDefaults: {
			baseURL: 'https://api.kajabi.com',
			headers: {
				Accept: 'application/vnd.api+json',
				'Content-Type': 'application/vnd.api+json',
			},
		},
		properties: [
			// Authentication method selector
			{
				displayName: 'Authentication',
				name: 'authentication',
				type: 'options',
				options: [
					{
						name: 'OAuth2',
						value: 'oAuth2',
						description: 'Use OAuth2 with Client Credentials (recommended)',
					},
					{
						name: 'API Key',
						value: 'apiKey',
						description: 'Use User API Key from Kajabi Dashboard',
					},
				],
				default: 'oAuth2',
			},
			// Resource selector
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Blog Post', value: 'blogPost', description: 'View blog posts' },
					{ name: 'Contact', value: 'contact', description: 'Manage contacts (leads)' },
					{
						name: 'Contact Note',
						value: 'contactNote',
						description: 'CRUD on contact notes',
					},
					{ name: 'Contact Tag', value: 'contactTag', description: 'View contact tags' },
					{ name: 'Course', value: 'course', description: 'View courses' },
					{
						name: 'Custom Field',
						value: 'customField',
						description: 'View custom field schema',
					},
					{
						name: 'Customer',
						value: 'customer',
						description: 'Manage customers and their offer access',
					},
					{ name: 'Form', value: 'form', description: 'Forms and submit endpoint' },
					{
						name: 'Form Submission',
						value: 'formSubmission',
						description: 'View form submissions',
					},
					{ name: 'Landing Page', value: 'landingPage', description: 'View landing pages' },
					{ name: 'Offer', value: 'offer', description: 'View offers and their products' },
					{
						name: 'Order',
						value: 'order',
						description: 'View commerce orders',
					},
					{
						name: 'Order Item',
						value: 'orderItem',
						description: 'View order line items',
					},
					{ name: 'Payout', value: 'payout', description: 'View Kajabi Payments payouts' },
					{ name: 'Product', value: 'product', description: 'View products' },
					{
						name: 'Purchase',
						value: 'purchase',
						description: 'Manage purchases (cancel, deactivate, reactivate)',
					},
					{ name: 'Site', value: 'site', description: 'View sites' },
					{
						name: 'Transaction',
						value: 'transaction',
						description: 'View payment transactions',
					},
					{
						name: 'User',
						value: 'user',
						description: 'Get current user profile and API version',
					},
					{
						name: 'Webhook',
						value: 'webhook',
						description:
							'Manage Kajabi webhook subscriptions (Create, Read, Delete on /v1/hooks; the API has no Update endpoint)',
					},
				],
				default: 'contact',
			},
			// Operations and fields for each resource
			...contactOperations,
			...contactFields,
			...customerOperations,
			...customerFields,
			...offerOperations,
			...offerFields,
			...courseOperations,
			...courseFields,
			...formOperations,
			...formFields,
			...formSubmissionOperations,
			...formSubmissionFields,
			...blogPostOperations,
			...blogPostFields,
			...landingPageOperations,
			...landingPageFields,
			...payoutOperations,
			...payoutFields,
			...contactTagOperations,
			...contactTagFields,
			...contactNoteOperations,
			...contactNoteFields,
			...userOperations,
			...userFields,
			...siteOperations,
			...siteFields,
			...productOperations,
			...productFields,
			...purchaseOperations,
			...purchaseFields,
			...orderOperations,
			...orderFields,
			...orderItemOperations,
			...orderItemFields,
			...transactionOperations,
			...transactionFields,
			...webhookOperations,
			...webhookFields,
			...customFieldOperations,
			...customFieldFields,
		],
	};
}
