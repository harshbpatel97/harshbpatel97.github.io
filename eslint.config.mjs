import next from 'eslint-config-next/core-web-vitals';
import typescript from 'eslint-config-next/typescript';

const config = [
  { ignores: ['.next', 'out', '.content-builds', '.superpowers', 'docs', 'next-env.d.ts', 'test-results', 'playwright-report'] },
  ...next,
  ...typescript,
  // Images are already sized and a static export cannot optimize them.
  { rules: { '@next/next/no-img-element': 'off' } },
];
export default config;
