import { cache } from 'react';
import type { Tag } from './analytics';
import { loadContent } from './content/load';
import type { Site } from './content/types';

/** The content, read and checked once per page. */
export const getContent = cache(() => loadContent());

export const analyticsTag = ({ url, analytics }: Site): Tag | undefined =>
  analytics && { id: analytics.id, host: new URL(url).host };
