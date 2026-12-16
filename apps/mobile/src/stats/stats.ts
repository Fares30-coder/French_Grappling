import { z } from 'zod';

// Anonymous usage statistics, sent without consent under the CNIL's audience measurement exemption
// (https://www.cnil.fr/fr/cookies-solutions-pour-les-outils-de-mesure-daudience). So: no
// user or install ID, no exact time, as few properties as possible, and a switch to refuse. PostHog
// still knows when each request arrives, so this is not a proof that events can never be linked.

/** The only return we measure. Once it is past, the next opening erases the first-open date. */
const RETURN_DAY = 7;
/** Offline for long: the oldest events are dropped. */
const MAX_QUEUE = 200;
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

const eventSchema = z.object({
  event: z.string(),
  /** Random and different for every event: PostHog requires one, and it identifies nobody. */
  distinct_id: z.string(),
  uuid: z.string(),
  timestamp: z.string(),
  properties: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
});
export type StatEvent = z.infer<typeof eventSchema>;

const savedSchema = z.object({
  enabled: z.boolean(),
  /** Local days, "2026-12-16". Never sent. */
  firstDay: z.string().nullable(),
  lastDay: z.string().nullable(),
  queue: z.array(eventSchema),
});
type Saved = z.infer<typeof savedSchema>;

const FRESH: Saved = { enabled: true, firstDay: null, lastDay: null, queue: [] };
const REFUSED: Saved = { ...FRESH, enabled: false };

export type StatsDeps = {
  read: () => string | null;
  write: (text: string) => void;
  /** 'retry': no network or server trouble. 'done': received, or refused for good. */
  send: (batch: StatEvent[]) => Promise<'done' | 'retry'>;
  now: () => Date;
  uuid: () => string;
  /** Added to every event. */
  common: Record<string, string | boolean>;
};

const localDay = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-');
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

/** `deps` is null without a key: nothing is stored or sent, and there is nothing to refuse. */
export function createStats(deps: StatsDeps | null) {
  let saved = deps ? load(deps) : REFUSED;
  let sending = false;
  const listeners = new Set<() => void>();

  function save(next: Saved) {
    saved = next;
    try {
      deps?.write(JSON.stringify(next));
    } catch {
      // Full disk: the statistics are never worth an error.
    }
  }

  function add(event: string, properties: StatEvent['properties']) {
    if (!deps || !saved.enabled) return;
    const item: StatEvent = {
      event,
      distinct_id: deps.uuid(),
      uuid: deps.uuid(),
      timestamp: new Date(Math.floor(deps.now().getTime() / HOUR_MS) * HOUR_MS).toISOString(),
      properties: {
        ...properties,
        ...deps.common,
        $process_person_profile: false,
        $geoip_disable: true,
      },
    };
    save({ ...saved, queue: [...saved.queue, item].slice(-MAX_QUEUE) });
  }

  async function flush() {
    if (!deps || sending || !saved.enabled || saved.queue.length === 0) return;
    sending = true;
    const batch = saved.queue;
    const result = await deps.send(batch).catch(() => 'retry' as const);
    sending = false;
    if (result === 'retry') return;
    // Events may have been added, or everything refused, in the meantime.
    const sent = new Set(batch.map((e) => e.uuid));
    save({ ...saved, queue: saved.queue.filter((e) => !sent.has(e.uuid)) });
    await flush();
  }

  function track(event: string, properties: StatEvent['properties']) {
    add(event, properties);
    void flush();
  }

  return {
    available: deps !== null,
    enabled: () => saved.enabled,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** Refusing also erases the dates and what was waiting to be sent. */
    setEnabled: (enabled: boolean) => {
      if (!deps || enabled === saved.enabled) return;
      save(enabled ? FRESH : REFUSED);
      for (const listener of listeners) listener();
    },
    /** At launch and each time the app comes back: counted once a day. */
    opened: () => {
      if (!deps) return;
      if (!saved.enabled) {
        // Again, in case the refusal could not be written (full disk).
        save(saved);
        return;
      }
      const today = localDay(deps.now());
      if (saved.lastDay !== today) {
        const isNew = saved.lastDay === null;
        const firstDay = isNew ? today : saved.firstDay;
        const day = firstDay === null ? null : daysBetween(firstDay, today);
        // Also out of range when the phone's clock was moved back.
        const inCohort = day !== null && day >= 0 && day <= RETURN_DAY;
        const properties: StatEvent['properties'] = {};
        // Not the days in between: with few users, they would draw one person's habits.
        if (day === 0 || day === RETURN_DAY) properties.day = day;
        save({ ...saved, firstDay: inCohort ? firstDay : null, lastDay: today });
        add('app_opened', properties);
      }
      void flush();
    },
    techniqueViewed: (slug: string) => track('technique_viewed', { technique: slug }),
    animationCompleted: (slug: string) => track('animation_completed', { technique: slug }),
  };
}

function load(deps: StatsDeps): Saved {
  try {
    const text = deps.read();
    return text === null ? FRESH : savedSchema.parse(JSON.parse(text));
  } catch {
    // Unreadable: it may have held a refusal, so nothing is counted.
    return REFUSED;
  }
}
