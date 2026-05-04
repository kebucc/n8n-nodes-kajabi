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
							{
								type: 'rootProperty',
								properties: {
									property: 'data',
								},
							},
						],
					},
				},
			},
		],
		default: 'getCurrent',
	},
];

export const userFields: INodeProperties[] = [
	// No additional fields needed for user operations
	// The /v1/me endpoint returns the current authenticated user
];
