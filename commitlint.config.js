/** Conventional Commits, with the types and scopes in CONTRIBUTING.md. */
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      ['feat', 'fix', 'docs', 'refactor', 'test', 'chore', 'ci', 'build', 'perf'],
    ],
    'scope-enum': [
      2,
      'always',
      ['desktop', 'sdk', 'client-node', 'client-py', 'manifest', 'examples', 'site', 'docs'],
    ],
  },
};
