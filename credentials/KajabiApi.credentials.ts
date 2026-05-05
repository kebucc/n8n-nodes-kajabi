import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class KajabiApi implements ICredentialType {
	name = 'kajabiApi';
	displayName = 'Kajabi API';
	// eslint-disable-next-line n8n-nodes-base/cred-class-field-documentation-url-miscased
	documentationUrl = 'https://developers.kajabi.com/docs/authentication';
	icon = 'file:../nodes/Kajabi/kajabi.png' as const;

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: {
				password: true,
			},
			default: '',
			required: true,
			description: 'Your Kajabi User API Key. Create one in Kajabi Dashboard under Settings > Public API.',
		},
		{
			displayName: 'Site ID',
			name: 'siteId',
			type: 'string',
			default: '',
			description:
				'Your Kajabi Site ID. Required for multi-site accounts and for auto-registering webhooks.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
				Accept: 'application/vnd.api+json',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.kajabi.com',
			url: '/v1/me',
			headers: {
				Accept: 'application/vnd.api+json',
			},
		},
	};
}
