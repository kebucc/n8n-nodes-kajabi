module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: ['./tsconfig.json'],
    sourceType: 'module',
    extraFileExtensions: ['.json'],
  },
  ignorePatterns: [
    '.eslintrc.js',
    '**/*.js',
    '**/node_modules/**',
    '**/dist/**',
    'package.json',
  ],
  plugins: [
    '@typescript-eslint',
    'n8n-nodes-base',
  ],
  extends: [
    'plugin:@typescript-eslint/recommended',
    'plugin:n8n-nodes-base/nodes',
    'plugin:n8n-nodes-base/credentials',
  ],
  rules: {
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    'n8n-nodes-base/node-param-description-missing-final-period': 'off',
    'n8n-nodes-base/node-param-description-weak': 'off',
    'n8n-nodes-base/cred-class-field-documentation-url-not-http-url': 'off',
  },
};
