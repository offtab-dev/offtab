import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  { ignores: ['**/node_modules/', '**/out/', '**/dist/', '**/coverage/', 'plans/'] },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      'no-console': 'error',
      // Arrow functions only. Class methods are the one exception.
      'func-style': ['error', 'expression'],
      'prefer-arrow-callback': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: ':not(MethodDefinition) > FunctionExpression',
          message: 'Use an arrow function.',
        },
      ],
      // Arrow functions aren't hoisted: catch calls that run before the definition.
      '@typescript-eslint/no-use-before-define': [
        'error',
        { functions: false, classes: true, variables: false, ignoreTypeReferences: true },
      ],
    },
  },
  prettier,
);
