import type { z } from 'zod';
import type { schemas } from './schema';

export const STOPS = ['screen', 'api', 'queue', 'service', 'database', 'monitoring'] as const;
export type StopId = (typeof STOPS)[number];
export type Tech = { id: string; name: string; icon: string };

/** The same shape as the file, with every `tech`, `tools` and `stack` list of names looked up. */
type Resolve<T> = T extends (infer U)[]
  ? Resolve<U>[]
  : T extends object
    ? {
        [K in keyof T]: K extends 'tech' | 'tools'
          ? Tech[]
          : K extends 'stack'
            ? Record<StopId, Tech[]>
            : Resolve<T[K]>;
      }
    : T;
type File<K extends keyof typeof schemas> = Resolve<z.output<(typeof schemas)[K]>>;

type SiteFile = File<'site'>;
export type Site = Omit<SiteFile, 'analytics'> & {
  /** Present only when visits are counted. The ID comes from the environment. */
  analytics?: NonNullable<SiteFile['analytics']> & { id: string };
  /** The Google Drive link. Comes from the environment. */
  resume?: string;
  /** The contact email address. Comes from the environment. */
  email?: string;
};
export type Labels = Site['labels'];
export type Home = Omit<File<'home'>, 'work' | 'projects'>;
export type SectionId = Home['sections'][number];
export type Work = File<'work'> & { slug: string };
export type Project = File<'project'> & { slug: string };
export type Page = NonNullable<Work['page']>;
export type Video = NonNullable<Project['video']>;
export type Contact = File<'contact'>;

export type Content = {
  site: Site;
  home: Home;
  work: Work[];
  projects: { featured: Project; others: Project[] };
  skills: File<'skills'>;
  education: File<'education'>;
  contact: Contact;
  technologies: Tech[];
};
export type Problem = { file: string; field: string; message: string };
