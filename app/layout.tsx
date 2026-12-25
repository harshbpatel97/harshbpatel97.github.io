import type { CSSProperties, ReactNode } from 'react';
import { getContent } from '@/lib/site';
import { themeScript } from '@/lib/theme';
import '@/styles/tokens.css';
import '@/styles/site.css';

export default async function Layout({ children }: { children: ReactNode }) {
  const { colors, labels } = (await getContent()).site;
  const palette = {
    '--event': colors.event,
    '--link-light': colors.link.light,
    '--link-dark': colors.link.dark,
  } as CSSProperties;
  return (
    <html lang="en" data-theme="dark" data-scroll-behavior="smooth" style={palette} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip" href="#main">
          {labels.skip}
        </a>
        {children}
      </body>
    </html>
  );
}
