import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import promise from 'eslint-plugin-promise';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const LOGIC_IN_TERNARY = "ConditionalExpression > LogicalExpression[operator!='??']";
const MIXED_LOGIC =
  "LogicalExpression[operator='||'] > LogicalExpression[operator='&&'], " +
  "LogicalExpression[operator='&&'] > LogicalExpression[operator='||']";

const ALLOWED_SHORT_NAMES = ['i', 'j', 'e', '_', 'x', 'y'];

export default defineConfig(
  {
    ignores: [
      '**/node_modules/',
      '**/out/',
      '**/dist/',
      '**/coverage/',
      '**/test-results/',
      '**/.next/',
      '**/next-env.d.ts',
      'plans/',
      'examples/hello-react/ui/',
      'examples/matchday/ui/',
      'examples/merge-ready/ui/',
      'examples/umbrella/ui/',
      'examples/sports-news/ui/',
      'examples/sports-news/backend/',
      'examples/corkboard/ui/',
      'templates/starter/ui/',
      'templates/starter/backend/',
    ],
  },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { promise },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      'no-console': 'error',

      // Arrow functions only. Class methods are the one exception.
      'func-style': ['error', 'expression'],
      'no-restricted-syntax': [
        'error',
        // `func-style` misses `const save = function () {}`, callbacks and object methods.
        {
          selector: ':not(MethodDefinition) > FunctionExpression',
          message: 'Use an arrow function.',
        },
        // Readability. No built-in rule covers these.
        {
          selector: LOGIC_IN_TERNARY,
          message: "Don't put && or || in a ternary. Use if statements, or name the condition.",
        },
        {
          selector: MIXED_LOGIC,
          message: "Don't mix && and ||. Use if statements, or name one part.",
        },
      ],
      // Arrow functions aren't hoisted: catch calls that run before the definition.
      '@typescript-eslint/no-use-before-define': [
        'error',
        { functions: false, classes: true, variables: false, ignoreTypeReferences: true },
      ],

      // Readability: errors.
      'max-depth': ['error', 3],
      'no-nested-ternary': 'error',
      'no-else-return': ['error', { allowElseIf: false }],
      'promise/prefer-await-to-then': 'error',

      // Readability: warnings. They don't block merging; don't add new ones without a reason.
      'max-lines-per-function': ['warn', { max: 40, skipBlankLines: true, skipComments: true }],
      'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }],
      complexity: ['warn', 10],
      '@typescript-eslint/no-magic-numbers': [
        'warn',
        {
          ignore: [0, 1, -1],
          ignoreArrayIndexes: true,
          ignoreDefaultValues: true,
          ignoreEnums: true,
          ignoreReadonlyClassProperties: true,
          ignoreTypeIndexes: true,
        },
      ],
      'id-length': ['warn', { min: 2, exceptions: ALLOWED_SHORT_NAMES }],
    },
  },
  {
    files: ['**/*.tsx'],
    ...jsxA11y.flatConfigs.recommended,
  },
  {
    // Constants are named at the top of a file; tests, config and copied-in UI components are exempt.
    files: ['**/*.test.{js,ts}', '**/e2e/**', '**/*.config.{js,ts}', '**/components/ui/**'],
    rules: {
      'max-lines-per-function': 'off',
      'max-lines': 'off',
      '@typescript-eslint/no-magic-numbers': 'off',
    },
  },
  {
    // Untyped code: config files load untyped plugins, and some apps are plain JavaScript.
    files: ['**/*.config.{js,ts}', '**/e2e/apps/**/*.{js,cjs}', 'examples/**/*.js'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    files: ['**/*.cjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    files: ['**/e2e/apps/**/*.js', 'examples/**/*.js'],
    languageOptions: { globals: { document: 'readonly' } },
  },
  prettier,
);
