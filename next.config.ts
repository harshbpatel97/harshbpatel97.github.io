import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  // The PDF reader finds its own files at run time, so it must not be bundled.
  serverExternalPackages: ['pdfjs-dist'],
  images: { unoptimized: true },
  // The content tests set this so their builds never touch ./out.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
};
export default config;
