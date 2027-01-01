'use client';

import { useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import type { Downloads } from '../lib/find-downloads';
import { guessSystem } from '../lib/guess-system';
import type { System } from '../lib/guess-system';
import { GITHUB, OPEN_ON_MAC, OPEN_ON_WINDOWS, RELEASES } from '../lib/links';
import { LinkButton } from './link-button';

const LINK = 'underline underline-offset-4';

interface ChoiceProps {
  /** The buttons. */
  readonly children: ReactNode;
  readonly note: ReactNode;
}

const Choice = ({ children, note }: ChoiceProps) => (
  <>
    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
      {children}
      <a href={GITHUB} className={LINK}>
        View on GitHub
      </a>
    </div>
    <p className="mt-4 text-sm text-muted">{note}</p>
  </>
);

interface DownloadsProps {
  readonly downloads: Downloads;
}

const ForLinux = ({ downloads }: DownloadsProps) => (
  <Choice note="A .deb for Ubuntu and Debian. Fedora and others are below.">
    <LinkButton href={downloads.deb}>Download for Linux</LinkButton>
  </Choice>
);

/** A browser can't tell which processor a Mac has. */
const ForMac = ({ downloads }: DownloadsProps) => (
  <Choice
    note={
      <>
        macOS blocks Offtab the first time, as it isn&apos;t signed yet.{' '}
        <a href={OPEN_ON_MAC} className={LINK}>
          How to open it
        </a>
      </>
    }
  >
    <LinkButton href={downloads.macArm}>Download for Apple silicon</LinkButton>
    <LinkButton href={downloads.macIntel} variant="secondary">
      Download for Intel
    </LinkButton>
  </Choice>
);

const ForWindows = ({ downloads }: DownloadsProps) => (
  <Choice
    note={
      <>
        Windows may show a warning, as Offtab isn&apos;t signed yet.{' '}
        <a href={OPEN_ON_WINDOWS} className={LINK}>
          How to open it
        </a>
      </>
    }
  >
    <LinkButton href={downloads.windows}>Download for Windows</LinkButton>
  </Choice>
);

const ForOthers = () => (
  <Choice note="For Linux, macOS and Windows.">
    <LinkButton href={RELEASES}>Download</LinkButton>
  </Choice>
);

/** The system never changes, so there's nothing to listen to. */
const subscribe = () => () => undefined;
const readSystem = (): System => guessSystem(navigator.userAgent);
const beforeItLoads = (): System => 'other';

/** The installer for the visitor's system, or a link to them all without JavaScript. */
export const DownloadButton = ({ downloads }: DownloadsProps) => {
  const system = useSyncExternalStore(subscribe, readSystem, beforeItLoads);
  if (system === 'linux') return <ForLinux downloads={downloads} />;
  if (system === 'mac') return <ForMac downloads={downloads} />;
  if (system === 'windows') return <ForWindows downloads={downloads} />;
  return <ForOthers />;
};
