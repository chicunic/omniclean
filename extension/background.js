import { candidates, createCleaner, defaults, intervals, localDay } from './cleaner.js';
import { isGoogleSearch } from './rules.js';
import { setSuggestionsHidden } from './suggestions.js';

const alarmName = 'clean-google-searches';
const storage = chrome.storage.local;
let settings;
let preview;
let scanning = false;
let manual = false;

// Serialize counters and preferences, while allowing a pause during a long scan.
let queue = Promise.resolve();
function serialize(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

const cleaner = createCleaner(chrome.history, count =>
  serialize(async () => {
    const { stats = {} } = await storage.get('stats');
    const day = localDay();
    await storage.set({
      stats: {
        day,
        today: (stats.day === day ? stats.today : 0) + count,
        total: (stats.total || 0) + count,
        last: Date.now(),
      },
    });
  }),
);

async function reconcileAlarm() {
  const alarm = await chrome.alarms.get(alarmName);
  if (!settings.enabled) {
    if (alarm) await chrome.alarms.clear(alarmName);
  } else if (alarm?.periodInMinutes !== settings.minutes) {
    await chrome.alarms.create(alarmName, { periodInMinutes: settings.minutes });
  }
}

const ready = serialize(async () => {
  const saved = await storage.get('settings');
  settings = { ...defaults, ...saved.settings };
  await reconcileAlarm();
});

async function configure(change) {
  return serialize(async () => {
    const next = { ...settings, ...change };
    if (
      typeof next.enabled !== 'boolean' ||
      typeof next.realtime !== 'boolean' ||
      !intervals.includes(next.minutes)
    )
      throw new Error('Invalid configuration');
    // A pause protects that period, including after a browser restart.
    next.since = next.enabled ? (settings.enabled ? settings.since : Date.now()) : 0;
    await storage.set({ settings: next });
    settings = next;
    await reconcileAlarm();
    return settings;
  });
}

async function hideSuggestions(enabled) {
  if (typeof enabled !== 'boolean') throw new Error('Invalid suggestion setting');
  await setSuggestionsHidden(chrome, enabled);
  const next = { ...settings, hideSuggestions: enabled };
  try {
    await storage.set({ settings: next });
    settings = next;
  } catch (error) {
    await setSuggestionsHidden(chrome, settings.hideSuggestions);
    throw error;
  }
  return settings;
}

function restoreSuggestions() {
  return serialize(async () => {
    if (!settings.hideSuggestions) return;
    try {
      await setSuggestionsHidden(chrome, true);
    } catch {
      await hideSuggestions(false);
    }
  });
}

async function autoSweep() {
  await ready;
  if (scanning || !settings.enabled) return;
  scanning = true;
  const since = settings.since;
  try {
    const result = await cleaner.sweep(since, () => settings.enabled && settings.since === since);
    await storage.set({ problem: result.failed > 0 });
  } finally {
    scanning = false;
  }
}

// No URLs or search terms in storage, diagnostics, or messages to the popup.
function reportFailure() {
  return storage.set({ problem: true }).catch(() => {});
}

chrome.history.onVisited.addListener(item => {
  if (!isGoogleSearch(item.url)) return;
  ready
    .then(() => {
      const since = settings.since;
      const active = () => settings.enabled && settings.realtime && settings.since === since;
      if (!active() || item.lastVisitTime < since) return;
      const check = () => {
        if (active()) cleaner.visit(item.url, active).catch(reportFailure);
      };
      check();
      setTimeout(check, 2000);
      setTimeout(check, 5000);
    })
    .catch(reportFailure);
});

chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === alarmName) autoSweep().catch(reportFailure);
});
function startup() {
  autoSweep().catch(reportFailure);
  restoreSuggestions().catch(reportSuggestionFailure);
}

function reportSuggestionFailure() {
  console.warn('OmniClean could not restore search suggestion settings.');
}

chrome.runtime.onStartup.addListener(startup);
chrome.runtime.onInstalled.addListener(startup);
chrome.permissions.onRemoved.addListener(() => restoreSuggestions().catch(reportSuggestionFailure));
ready.catch(reportFailure);

async function handle(message) {
  await ready;
  switch (message.type) {
    case 'state':
      return { settings, manual };
    case 'suggestions':
      return serialize(() => hideSuggestions(message.hidden));
    case 'configure': {
      const { enabled, realtime, minutes } = message;
      return configure({ enabled, realtime, minutes });
    }
    case 'preview': {
      const entries = new Map();
      for await (const item of candidates(chrome.history, 0)) {
        entries.set(item.id, item.lastVisitTime);
      }
      const token = crypto.randomUUID();
      preview = { token, entries, expires: Date.now() + 60000 };
      return { count: entries.size, token };
    }
    case 'confirm': {
      const current = preview;
      if (!current || message.token !== current.token || Date.now() >= current.expires || manual) {
        return { expired: true };
      }
      preview = undefined;
      manual = true;
      try {
        const result = await cleaner.sweep(0, () => true, current.entries);
        await storage.set({ problem: result.failed > 0 });
        return result;
      } finally {
        manual = false;
      }
    }
    default:
      throw new Error('Unknown request');
  }
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.url !== chrome.runtime.getURL('popup.html')) return false;
  handle(message).then(respond, () => respond({ error: true }));
  return true;
});
