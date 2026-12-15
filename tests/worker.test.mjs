import test from 'node:test';
import assert from 'node:assert/strict';

function event() {
  let listener;
  return {
    addListener(callback) {
      listener = callback;
    },
    emit(...args) {
      return listener(...args);
    },
  };
}

test('worker handles synced visits, alarm settings, pause, preview and concurrent counts', async t => {
  const stored = {};
  const alarms = new Map();
  const items = new Map();
  let i = 0;
  const url = id => 'https://www.google.co.jp/search?q=sample-' + id;
  const add = (id, time = Date.now()) => {
    const row = { url: url(id), id: String(++i), lastVisitTime: time };
    items.set(row.url, row);
    return row;
  };
  const browser = {
    permissions: { onRemoved: event() },
    storage: {
      local: {
        async get(key) {
          return { [key]: stored[key] };
        },
        async set(values) {
          Object.assign(stored, structuredClone(values));
        },
      },
    },
    runtime: {
      onStartup: event(),
      onInstalled: event(),
      onMessage: event(),
      getURL: path => 'chrome-extension://test/' + path,
    },
    alarms: {
      onAlarm: event(),
      async create(name, options) {
        alarms.set(name, options);
      },
      async clear(name) {
        alarms.delete(name);
      },
      async get(name) {
        return alarms.get(name);
      },
    },
    history: {
      onVisited: event(),
      async search({ startTime, endTime }) {
        return [...items.values()].filter(
          row => row.lastVisitTime >= startTime && row.lastVisitTime < endTime,
        );
      },
      async getVisits({ url }) {
        return items.has(url) ? [{ isLocal: false }] : [];
      },
      async deleteUrl({ url }) {
        items.delete(url);
      },
    },
  };
  globalThis.chrome = browser;
  t.after(() => {
    delete globalThis.chrome;
  });
  await import('../extension/background.js');
  const send = (type, data = {}) =>
    new Promise(resolve => {
      const sender = { url: browser.runtime.getURL('popup.html') };
      browser.runtime.onMessage.emit({ type, ...data }, sender, resolve);
    });
  const flush = () => new Promise(resolve => setImmediate(resolve));
  const config = { enabled: true, realtime: false, minutes: 15 };
  assert.equal((await send('state')).settings.enabled, false);
  assert.equal(alarms.size, 0);
  add('old', 1);
  await send('configure', config);
  assert.equal(alarms.get('clean-google-searches').periodInMinutes, 15);
  add('other-device');
  browser.alarms.onAlarm.emit({ name: 'clean-google-searches' });
  await flush();
  assert.equal(items.has(url('other-device')), false);
  assert.equal(items.has(url('old')), true);
  assert.equal(stored.stats.total, 1);
  add('on-startup');
  browser.runtime.onStartup.emit();
  await flush();
  assert.equal(stored.stats.total, 2);

  t.mock.timers.enable({ apis: ['setTimeout'] });
  await send('configure', { ...config, realtime: true });
  for (const n of [1, 2, 3]) browser.history.onVisited.emit(add(n));
  await flush();
  assert.equal(stored.stats.total, 5);
  add(1);
  t.mock.timers.tick(2000);
  await flush();
  assert.equal(stored.stats.total, 6);
  await send('configure', { ...config, enabled: false });
  add(1);
  t.mock.timers.tick(3000);
  await flush();
  assert.equal(items.has(url(1)), true);
  assert.equal(alarms.size, 0);

  const preview = await send('preview');
  assert.equal(preview.count, 2);
  assert.ok((await send('confirm', { token: 'invalid' })).expired);
  add('later');
  assert.equal((await send('confirm', preview)).deleted, 2);
  assert.ok((await send('confirm', preview)).expired);
  assert.deepEqual([...items.keys()], [url('later')]);
  assert.equal(stored.stats.total, 8);
  assert.doesNotMatch(JSON.stringify(stored), /sample-|https:/);
});
