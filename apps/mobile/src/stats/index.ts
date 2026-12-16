import { File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { expo } from '../../app.json';
import { createStats, type StatEvent, type StatsDeps } from './stats';

// PostHog's HTTP API, not its SDK: the SDK gives each phone an ID and adds data about the device.
const URL = 'https://eu.i.posthog.com/batch/';
const TIMEOUT_MS = 15_000;

// Written in full: Metro replaces this name by its value at build time. Public by design (write only).
const key = process.env.EXPO_PUBLIC_POSTHOG_KEY?.trim();

async function send(batch: StatEvent[]): Promise<'done' | 'retry'> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const { ok, status } = await fetch(URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: key, batch }),
      signal: abort.signal,
    });
    if (__DEV__) console.log(`Statistics: ${batch.length} event(s), HTTP ${status}`);
    return ok || (status >= 400 && status < 500 && status !== 408 && status !== 429)
      ? 'done'
      : 'retry';
  } finally {
    clearTimeout(timer);
  }
}

/** Only has to be unique, not secret. */
const uuid = () =>
  'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replaceAll('x', () =>
    Math.floor(Math.random() * 16).toString(16),
  );

function deps(apiKey: string | undefined): StatsDeps | null {
  if (!apiKey) return null;
  const file = new File(Paths.document, 'stats.json');
  return {
    read: () => (file.exists ? file.textSync() : null),
    write: (text) => {
      if (!file.exists) file.create();
      file.write(text);
    },
    send,
    now: () => new Date(),
    uuid,
    // Development builds share the project: `dev` keeps them out of the figures.
    common: { app_version: expo.version, platform: Platform.OS, dev: __DEV__ },
  };
}

export const stats = createStats(deps(key));
export const useStatsEnabled = () => useSyncExternalStore(stats.subscribe, stats.enabled);
