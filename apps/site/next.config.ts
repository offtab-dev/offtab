import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  // Each page is a folder with an index.html, which any host can serve.
  trailingSlash: true,
  // Until offtab.dev points at GitHub Pages, the site is in a folder: offtab-dev.github.io/offtab.
  basePath: process.env.SITE_BASE_PATH ?? '',
  poweredByHeader: false,
  // Next.js would add its own AGENTS.md. The repo already has one.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
