import { DOCS, EXAMPLES, GITHUB } from '../lib/links';

const LINK = 'hover:text-text';

export const SiteFooter = () => (
  <footer className="wrap mt-28 flex flex-wrap gap-x-7 gap-y-3 border-t border-line pt-7 pb-12 text-sm text-muted">
    <a href={DOCS} className={LINK}>
      Docs
    </a>
    <a href={EXAMPLES} className={LINK}>
      Examples
    </a>
    <a href={GITHUB} className={LINK}>
      GitHub
    </a>
    <span className="w-full md:ml-auto md:w-auto">Open source, under the MIT licence</span>
  </footer>
);
