import { describe, expect, it, vi } from 'vitest';
import { createStats, type StatEvent, type StatsDeps } from './stats';

function phone(saved: string | null = null) {
  let file = saved;
  let time = new Date(2026, 11, 16, 14, 37, 12);
  let ids = 0;
  const sent: StatEvent[] = [];
  const send = vi.fn<StatsDeps['send']>(async (batch) => {
    sent.push(...batch);
    return 'done';
  });
  const deps: StatsDeps = {
    read: () => file,
    write: (text) => {
      file = text;
    },
    send,
    now: () => time,
    uuid: () => `id-${ids++}`,
    common: { platform: 'ios' },
  };
  return {
    deps,
    send,
    sent,
    file: () => JSON.parse(file ?? 'null'),
    setDay: (day: number) => {
      time = new Date(2026, 11, 16 + day, 9);
    },
    /** A new launch, on the same phone. */
    launch: () => createStats(deps),
  };
}
const settled = () => new Promise((resolve) => setTimeout(resolve));

describe('opening the app', () => {
  it('is counted once a day, and says only whether it is day 0 or day 7', async () => {
    const p = phone();
    for (const day of [0, 0, 3, 7, 8, 14]) {
      p.setDay(day);
      const stats = p.launch();
      stats.opened();
      stats.opened();
      await settled();
    }
    expect(p.sent.map((e) => e.event)).toEqual(Array(5).fill('app_opened'));
    expect(p.sent.map((e) => e.properties.day)).toEqual([0, undefined, 7, undefined, undefined]);
  });

  it('erases the first day once day 7 is past, for good', async () => {
    const p = phone();
    for (const day of [0, 7]) {
      p.setDay(day);
      p.launch().opened();
      await settled();
    }
    expect(p.file().firstDay).toBe('2026-12-16');
    for (const day of [8, 9]) {
      p.setDay(day);
      p.launch().opened();
      await settled();
      expect(p.file().firstDay).toBeNull();
    }
  });

  it('gives no day when the clock was moved back', async () => {
    const p = phone();
    p.launch().opened();
    await settled();
    p.setDay(-5);
    p.launch().opened();
    await settled();
    expect(p.sent[1]?.properties).not.toHaveProperty('day');
  });
});

describe('what is sent', () => {
  it('carries no shared ID, exact time or extra property', async () => {
    const p = phone();
    const stats = p.launch();
    stats.opened();
    stats.techniqueViewed('ciseau');
    stats.animationCompleted('ciseau');
    await settled();
    expect(new Set(p.sent.flatMap((e) => [e.distinct_id, e.uuid])).size).toBe(6);
    // Rounded to the hour.
    for (const { timestamp } of p.sent) expect(timestamp).toMatch(/:00:00\.000Z$/);
    expect(p.sent[1]).toMatchObject({ event: 'technique_viewed' });
    expect(p.sent[1]?.properties).toEqual({
      technique: 'ciseau',
      platform: 'ios',
      $process_person_profile: false,
      $geoip_disable: true,
    });
  });
});

describe('without network', () => {
  it('keeps the events for the next launch, then sends each one once', async () => {
    const p = phone();
    p.send.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce('retry');
    const stats = p.launch();
    stats.opened();
    await settled();
    stats.techniqueViewed('ciseau');
    await settled();
    expect(p.sent).toHaveLength(0);
    p.launch().opened();
    await settled();
    expect(p.sent.map((e) => e.event)).toEqual(['app_opened', 'technique_viewed']);
    expect(p.file().queue).toEqual([]);
  });

  it('drops the oldest events beyond 200', async () => {
    const p = phone();
    p.send.mockResolvedValue('retry');
    const stats = p.launch();
    for (let i = 0; i < 205; i++) stats.techniqueViewed(`t${i}`);
    await settled();
    expect(p.file().queue).toHaveLength(200);
    expect(p.file().queue[0].properties.technique).toBe('t5');
  });
});

describe('refusing', () => {
  it('erases everything, sends nothing more and is remembered', async () => {
    const p = phone();
    p.send.mockResolvedValueOnce('retry');
    const stats = p.launch();
    stats.opened();
    await settled();
    const changed = vi.fn();
    stats.subscribe(changed);
    stats.setEnabled(false);
    expect(changed).toHaveBeenCalledOnce();
    expect(p.file()).toEqual({ enabled: false, firstDay: null, lastDay: null, queue: [] });
    const next = p.launch();
    next.opened();
    next.techniqueViewed('ciseau');
    await settled();
    expect(next.enabled()).toBe(false);
    expect(p.send).toHaveBeenCalledOnce();
  });

  it('holds when it happens during a send', async () => {
    const p = phone();
    const stats = p.launch();
    stats.opened();
    stats.setEnabled(false);
    await settled();
    expect(p.file()).toMatchObject({ enabled: false, queue: [] });
  });

  it('is written again when the disk was full', () => {
    const p = phone();
    let full = true;
    const stats = createStats({
      ...p.deps,
      write: (text) => {
        if (full) throw new Error('disk full');
        p.deps.write(text);
      },
    });
    stats.setEnabled(false);
    full = false;
    stats.opened();
    expect(p.launch().enabled()).toBe(false);
  });

  it('is assumed when the saved choice cannot be read', async () => {
    const p = phone('{oops');
    const stats = p.launch();
    stats.opened();
    await settled();
    expect(stats.enabled()).toBe(false);
    expect(p.send).not.toHaveBeenCalled();
  });
});

describe('when it cannot work', () => {
  it('does nothing without a key', () => {
    const stats = createStats(null);
    stats.opened();
    stats.techniqueViewed('ciseau');
    stats.setEnabled(true);
    expect(stats).toMatchObject({ available: false });
    expect(stats.enabled()).toBe(false);
  });

  it('never throws when nothing can be written', async () => {
    const p = phone();
    const stats = createStats({
      ...p.deps,
      write: () => {
        throw new Error('disk full');
      },
    });
    stats.opened();
    await settled();
    expect(p.sent).toHaveLength(1);
  });
});
