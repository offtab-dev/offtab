import '@fontsource-variable/archivo';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteFooter } from '../components/site-footer';
import { SiteHeader } from '../components/site-header';
import { SITE } from '../lib/links';
import './globals.css';

const TITLE = 'Offtab: your own web apps, in one window';
const DESCRIPTION =
  'Offtab runs your own web apps in one desktop window, with backends and notifications.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: TITLE, template: '%s - Offtab' },
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, siteName: 'Offtab', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

/** Around every page. The `dark` class picks the app's dark colours. */
const RootLayout = ({ children }: { readonly children: ReactNode }) => (
  <html lang="en-GB" className="dark">
    <body className="bg-bg font-sans text-base text-text">
      <a className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-6" href="#main">
        Skip to the page
      </a>
      <SiteHeader />
      <main id="main" className="wrap">
        {children}
      </main>
      <SiteFooter />
    </body>
  </html>
);

export default RootLayout;
