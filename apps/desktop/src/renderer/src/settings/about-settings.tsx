import { Button, SettingsCard, SettingsRow, SettingsSection } from '@offtab/app-sdk';
import { releasePageOf } from '../../../shared/release-page';
import { describeUpdate } from '../updates/describe-update';
import type { UpdateDescription } from '../updates/describe-update';
import { useUpdatesStore } from '../updates/updates-store';

const UpdateText = ({ text, newVersion }: UpdateDescription) => (
  <>
    <span role="status">{text}</span>
    {newVersion !== undefined && (
      <>
        {' '}
        <a
          href={releasePageOf(newVersion)}
          target="_blank"
          rel="noreferrer"
          className="text-accent-text hover:underline"
        >
          What&apos;s new
        </a>
      </>
    )}
  </>
);

const UpdateButton = ({ button, action }: UpdateDescription) => {
  const updates = useUpdatesStore();
  if (action === undefined) return <Button disabled>{button}</Button>;
  return (
    <Button
      variant={action === 'check' ? 'secondary' : 'primary'}
      onClick={() => void updates[action]()}
    >
      {button}
    </Button>
  );
};

/** The version, and whether there's a newer one. */
export const AboutSettings = ({ title }: { readonly title: string }) => {
  const update = describeUpdate(useUpdatesStore(({ status }) => status));
  return (
    <SettingsSection title="About">
      <SettingsCard>
        <SettingsRow label={title} description={update && <UpdateText {...update} />}>
          {update && <UpdateButton {...update} />}
        </SettingsRow>
      </SettingsCard>
    </SettingsSection>
  );
};
