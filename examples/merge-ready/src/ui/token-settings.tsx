import {
  Button,
  SettingsCard,
  SettingsRow,
  SettingsSecret,
  SettingsSection,
} from '@offtab/app-sdk';
import type { useResults } from './use-results.ts';

/** Fills in the token's name and permission. */
const NEW_TOKEN_URL =
  'https://github.com/settings/personal-access-tokens/new?name=Merge+Ready&pull_requests=read';

const Instructions = () => (
  <>
    <a
      href={NEW_TOKEN_URL}
      target="_blank"
      rel="noreferrer"
      className="font-medium text-accent-text"
    >
      Create a token on GitHub
    </a>
    <ol className="mt-1 list-decimal pl-4">
      <li>Resource owner: you, or the organisation with the repositories.</li>
      <li>Repository access: select the ones to watch, or all. Not Public repositories.</li>
      <li>Permissions: check that Pull requests is there, read-only.</li>
    </ol>
  </>
);

type Connection = ReturnType<typeof useResults>;

const describe = ({ results, problem, isChecking }: Connection): string | undefined => {
  if (isChecking) return 'Testing…';
  if (problem !== undefined) return problem;
  return results?.login ? `Connected as ${results.login}` : undefined;
};

/** The token, and whether GitHub accepts it. */
export const TokenSettings = (connection: Connection) => {
  const { results, problem, isChecking, check } = connection;
  const colour = problem === undefined ? 'text-ok' : 'text-danger';
  return (
    <SettingsSection title="GitHub">
      <SettingsCard>
        <SettingsSecret
          label="Token"
          description={<Instructions />}
          secretKey="github-token"
          onChange={() => void check()}
        />
        {results?.hasToken && (
          <SettingsRow
            label="Connection"
            description={
              <span role="status" className={isChecking ? '' : colour}>
                {describe(connection)}
              </span>
            }
          >
            <Button disabled={isChecking} onClick={() => void check()}>
              Test connection
            </Button>
          </SettingsRow>
        )}
      </SettingsCard>
    </SettingsSection>
  );
};
