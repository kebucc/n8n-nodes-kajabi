import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class KajabiApi implements ICredentialType {
	name = 'kajabiApi';
	displayName = 'Kajabi API';
	documentationUrl = 'httpsDevelopersKajabiComDocsAuthentication';
	icon = 'file:../nodes/Kajabi/kajabi.svg' as const;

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
			description: 'Your Kajabi Site ID. Required for multi-site accounts.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
				Accept: 'application/vnd.api+json',
				'Content-Type': 'application/vnd.api+json',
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
