import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  // The content tests set this so their builds never touch ./out.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
};
export default config;
