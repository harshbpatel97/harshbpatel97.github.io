import { cache } from 'react';
import { loadContent } from './content/load';

/** The content, read and checked once per page. */
export const getContent = cache(() => loadContent());
