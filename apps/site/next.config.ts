import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  // Each page is a folder with an index.html, which any host can serve.
  trailingSlash: true,
  // Until offtab.dev points at GitHub Pages, the site is in a folder: offtab-dev.github.io/offtab.
  basePath: process.env.SITE_BASE_PATH ?? '',
  poweredByHeader: false,
};

export default config;
