import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Analytics } from '@/components/Analytics';
import { analyticsTag, getContent } from '@/lib/site';
import { themeScript } from '@/lib/theme';
import '@/styles/tokens.css';
import '@/styles/site.css';

export default async function Layout({ children }: { children: ReactNode }) {
  const { site } = await getContent(),
    { colors, labels, analytics } = site,
    tag = analyticsTag(site);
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
        {analytics && tag && (
          <>
            <nav className="fine wrap" aria-label={analytics.privacy.link}>
              <Link href="/privacy">{analytics.privacy.link}</Link>
            </nav>
            <Analytics tag={tag} ask={analytics.ask} />
          </>
        )}
      </body>
    </html>
  );
}
