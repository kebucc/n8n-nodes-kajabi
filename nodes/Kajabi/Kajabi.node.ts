import type { INodeType, INodeTypeDescription } from 'n8n-workflow';

import { contactOperations, contactFields } from './descriptions/ContactDescription';
import { customerOperations, customerFields } from './descriptions/CustomerDescription';
import { offerOperations, offerFields } from './descriptions/OfferDescription';
import { courseOperations, courseFields } from './descriptions/CourseDescription';
import { formOperations, formFields } from './descriptions/FormDescription';
import { formSubmissionOperations, formSubmissionFields } from './descriptions/FormSubmissionDescription';
import { blogPostOperations, blogPostFields } from './descriptions/BlogPostDescription';
import { landingPageOperations, landingPageFields } from './descriptions/LandingPageDescription';
import { payoutOperations, payoutFields } from './descriptions/PayoutDescription';
import { contactTagOperations, contactTagFields } from './descriptions/ContactTagDescription';
import { contactNoteOperations, contactNoteFields } from './descriptions/ContactNoteDescription';
import { userOperations, userFields } from './descriptions/UserDescription';

export class Kajabi implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Kajabi',
		name: 'kajabi',
		// eslint-disable-next-line n8n-nodes-base/node-class-description-icon-not-svg
		icon: 'file:kajabi.png',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Interact with Kajabi API to manage contacts, customers, offers, courses, and more',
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
					{
						name: 'Blog Post',
						value: 'blogPost',
						description: 'Manage blog posts',
					},
					{
						name: 'Contact',
						value: 'contact',
						description: 'Manage contacts (leads)',
					},
					{
						name: 'Contact Note',
						value: 'contactNote',
						description: 'View contact notes',
					},
					{
						name: 'Contact Tag',
						value: 'contactTag',
						description: 'View contact tags',
					},
					{
						name: 'Course',
						value: 'course',
						description: 'View courses (products)',
					},
					{
						name: 'Customer',
						value: 'customer',
						description: 'Manage customers (contacts with purchases)',
					},
					{
						name: 'Form',
						value: 'form',
						description: 'Manage forms and submissions',
					},
					{
						name: 'Form Submission',
						value: 'formSubmission',
						description: 'View form submissions',
					},
					{
						name: 'Landing Page',
						value: 'landingPage',
						description: 'View landing pages',
					},
					{
						name: 'Offer',
						value: 'offer',
						description: 'View offers (pricing options)',
					},
					{
						name: 'Payout',
						value: 'payout',
						description: 'View payment payouts',
					},
					{
						name: 'User',
						value: 'user',
						description: 'Get current user profile',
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
		],
	};
}
