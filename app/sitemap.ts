import type { MetadataRoute } from 'next';
import { pagePaths } from '@/lib/content/paths';
import { getContent } from '@/lib/site';

export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const content = await getContent();
  return pagePaths(content).map((path) => ({ url: [content.site.url, ...path].join('/') }));
}
