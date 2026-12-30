// The only file that knows about Google Analytics.
export type Tag = { id: string; host: string };
export type Counting = 'off' | 'ask' | 'on';
export type Choice = 'allow' | 'stop';
export const EVENTS = [
  'resume_open',
  'contact_click',
  'email_click',
  'link_open',
  'video_play',
  'button_press',
  'section_view',
] as const;
export type EventName = (typeof EVENTS)[number];

// Places covered by European rules whose time zone does not start with "Europe/".
const ALSO_EUROPE = new Set([
  'Atlantic/Azores',
  'Atlantic/Canary',
  'Atlantic/Faeroe',
  'Atlantic/Faroe',
  'Atlantic/Madeira',
  'Atlantic/Reykjavik',
  'Arctic/Longyearbyen',
  'Asia/Famagusta',
  'Asia/Nicosia',
  'America/Cayenne',
  'America/Guadeloupe',
  'America/Marigot',
  'America/Martinique',
  'Indian/Mayotte',
  'Indian/Reunion',
]);
// The same places as country codes, for Google's own check.
const EUROPE = (
  'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE ' +
  'IS LI NO GB CH GF GP MF MQ RE YT'
).split(' ');

const mustAsk = (timeZone = '') =>
  /^(Europe|Etc)\//.test(timeZone) || !timeZone.includes('/') || ALSO_EUROPE.has(timeZone);

/** Whether to count this visit. Only the live address counts, so previews and copies never do. */
export function decide({
  host,
  siteHost,
  timeZone,
  choice,
}: {
  host: string;
  siteHost: string;
  timeZone?: string;
  choice?: Choice;
}): Counting {
  if (host !== siteHost) return 'off';
  if (choice) return choice === 'allow' ? 'on' : 'off';
  return mustAsk(timeZone) ? 'ask' : 'on';
}

const KEY = 'counting';
const listeners = new Set<() => void>();
let unsaved: Choice | undefined; // Used when the browser blocks storage

function getChoice(): Choice | undefined {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'allow' || saved === 'stop') return saved;
  } catch {
    // Some private modes block storage. The choice then lasts until the page closes.
  }
  return unsaved;
}

export const getCounting = (tag: Tag): Counting =>
  decide({
    host: location.host,
    siteHost: tag.host,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    choice: getChoice(),
  });

export function choose(choice: Choice) {
  unsaved = choice;
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // Kept in `unsaved` above.
  }
  listeners.forEach((listen) => listen());
}

export function onCounting(listen: () => void) {
  listeners.add(listen);
  addEventListener('storage', listen); // The choice changed in another tab
  return () => {
    listeners.delete(listen);
    removeEventListener('storage', listen);
  };
}

type Google = { dataLayer?: unknown[] } & Record<`ga-disable-${string}`, boolean>;
const google = () => window as unknown as Google;
let running = false,
  prepared = false,
  loaded = false;

// Google reads the `arguments` object itself. It ignores a plain array.
const gtag: (...command: unknown[]) => void = function () {
  // eslint-disable-next-line prefer-rest-params
  (google().dataLayer ??= []).push(arguments);
};

export function start(tag: Tag) {
  running = true;
  google()[`ga-disable-${tag.id}`] = false;
  if (!prepared) {
    prepared = true;
    const ads = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
    gtag('consent', 'default', { ...ads, analytics_storage: 'granted' });
    gtag('consent', 'default', { ...ads, analytics_storage: 'denied', region: EUROPE });
    gtag('js', new Date());
    gtag('config', tag.id, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
  }
  if (getChoice() === 'allow') gtag('consent', 'update', { analytics_storage: 'granted' });
  if (document.readyState === 'complete') whenIdle(() => load(tag));
  else addEventListener('load', () => whenIdle(() => load(tag)), { once: true });
}

const whenIdle = (run: () => void) =>
  // Safari has no requestIdleCallback.
  window.requestIdleCallback ? window.requestIdleCallback(run, { timeout: 2000 }) : setTimeout(run, 200);

function load(tag: Tag) {
  if (loaded || !running) return;
  loaded = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${tag.id}`;
  document.head.append(script);
}

export function stop(tag: Tag) {
  running = false;
  google()[`ga-disable-${tag.id}`] = true;
  for (const [name] of document.cookie.split('; ').map((c) => c.split('=')))
    if (name === '_ga' || name?.startsWith('_ga_'))
      for (const domain of ['', `; domain=${location.hostname}`])
        document.cookie = `${name}=; path=/; max-age=0${domain}`;
}

/** Google keeps the first page's address and title unless it is told about each move. */
export function openPage(previous?: string) {
  if (!running) return;
  const page = {
    page_location: location.href.replace(/#.*/, ''),
    page_title: document.title,
    ...(previous && { page_referrer: previous }),
  };
  gtag('set', page);
  gtag('event', 'page_view', page);
}

export function record(event: EventName, item?: string) {
  if (running) gtag('event', event, item ? { item } : {});
}
