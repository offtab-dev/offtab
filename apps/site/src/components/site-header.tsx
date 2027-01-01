import Link from 'next/link';
import { DOCS, EXAMPLES, GITHUB } from '../lib/links';
import { Logo } from './logo';

const LINK = 'font-medium text-muted hover:text-text';

export const SiteHeader = () => (
  <header className="wrap flex h-16 items-center gap-4.5 md:h-18 md:gap-7">
    <Link href="/" className="mr-auto flex items-center gap-2.5 text-xl font-bold">
      <Logo />
      Offtab
    </Link>
    <nav aria-label="Main" className="flex gap-4.5 text-sm md:gap-7 md:text-base">
      <a href={DOCS} className={LINK}>
        Docs
      </a>
      <a href={EXAMPLES} className={LINK}>
        Examples
      </a>
      <a href={GITHUB} className={LINK}>
        GitHub
      </a>
      <Link href="/#download" className={`max-md:hidden ${LINK}`}>
        Download
      </Link>
    </nav>
  </header>
);
