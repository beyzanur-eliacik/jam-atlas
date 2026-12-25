import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettierConfig from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/coverage/**',
      '**/prisma/generated/**',
      'eslint.config.mjs',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      boundaries,
    },
    settings: {
      'boundaries/elements': [
        { type: 'shared', pattern: 'packages/shared/src/**' },
        { type: 'api-entry', pattern: 'apps/api/src/{app,index}.ts', mode: 'full' },
        { type: 'api-config', pattern: 'apps/api/src/config/**' },
        { type: 'api-lib', pattern: 'apps/api/src/lib/**' },
        { type: 'api-middleware', pattern: 'apps/api/src/middlewares/**' },
        { type: 'api-policy', pattern: 'apps/api/src/policies/**' },
        { type: 'api-adapter', pattern: 'apps/api/src/adapters/**' },
        { type: 'api-route', pattern: 'apps/api/src/routes/**' },
        { type: 'api-controller', pattern: 'apps/api/src/controllers/**' },
        { type: 'api-service', pattern: 'apps/api/src/services/**' },
        { type: 'api-repository', pattern: 'apps/api/src/repositories/**' },
        { type: 'worker', pattern: 'apps/worker/src/**' },
        { type: 'web', pattern: 'apps/web/src/**' },
      ],
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      'boundaries/element-types': [
        'error',
        {
          default: 'disallow',
          rules: [
            { from: ['shared'], allow: ['shared'] },
            {
              from: ['api-entry'],
              allow: ['api-config', 'api-lib', 'api-middleware', 'api-route', 'shared'],
            },
            { from: ['api-config'], allow: ['shared'] },
            { from: ['api-lib'], allow: ['api-config', 'shared'] },
            { from: ['api-middleware'], allow: ['api-config', 'api-lib', 'api-service', 'shared'] },
            { from: ['api-policy'], allow: ['api-lib', 'shared'] },
            { from: ['api-adapter'], allow: ['api-config', 'api-lib', 'shared'] },
            {
              from: ['api-route'],
              allow: ['api-controller', 'api-middleware', 'api-service', 'api-lib', 'shared'],
            },
            {
              from: ['api-controller'],
              allow: ['api-service', 'api-lib', 'shared'],
            },
            {
              from: ['api-service'],
              allow: [
                'api-repository',
                'api-policy',
                'api-adapter',
                'api-lib',
                'api-config',
                'shared',
              ],
            },
            {
              from: ['api-repository'],
              allow: ['api-lib', 'shared'],
            },
            { from: ['worker'], allow: ['worker', 'shared'] },
            { from: ['web'], allow: ['web', 'shared'] },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/src/routes/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/repositories/**', '../repositories/*', '../../repositories/*'],
              message:
                'Route katmani dogrudan repository katmanini import edemez (route -> service -> repository).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/src/controllers/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/repositories/**', '../repositories/*', '../../repositories/*'],
              message: 'Controller katmani dogrudan repository katmanini import edemez.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/src/services/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/routes/**', '**/controllers/**'],
              message: 'Service katmani route veya controller katmanini import edemez.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/src/repositories/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/routes/**', '**/controllers/**', '**/services/**'],
              message:
                'Repository katmani yalnizca veri erisimi yapar; ust katmanlari import edemez.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/apps/api/**', '**/apps/worker/**', '@jam-atlas/api', '@jam-atlas/worker'],
              message:
                'UI (apps/web) API service veya repository katmanini dogrudan import edemez.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.test.ts', '**/*.test.tsx', '**/tests/**/*.ts'],
    rules: {
      'boundaries/element-types': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
    },
  },
  {
    files: ['**/*.mjs'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      ...tseslint.configs.disableTypeChecked.languageOptions,
      parserOptions: {
        projectService: false,
        program: null,
      },
      globals: {
        process: 'readonly',
        console: 'readonly',
      },
    },
  },
  prettierConfig,
);
