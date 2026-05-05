import type { INodeProperties } from 'n8n-workflow';

export const userOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['user'],
			},
		},
		options: [
			{
				name: 'Get Current',
				value: 'getCurrent',
				description: 'Get the current authenticated user profile',
				action: 'Get current user',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/me',
					},
					output: {
						postReceive: [
							{ type: 'rootProperty', properties: { property: 'data' } },
						],
					},
				},
			},
			{
				name: 'Get API Version',
				value: 'getVersion',
				description: 'Get the Kajabi API version metadata (health check)',
				action: 'Get API version',
				routing: {
					request: {
						method: 'GET',
						url: '/v1/version',
					},
				},
			},
		],
		default: 'getCurrent',
	},
];

export const userFields: INodeProperties[] = [];
