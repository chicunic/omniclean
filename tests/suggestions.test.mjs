import assert from 'node:assert/strict';
import { test } from 'node:test';
import manifest from '../extension/manifest.json' with { type: 'json' };
import { setSuggestionsHidden, suggestionPermissions } from '../extension/suggestions.js';

function mock(original = true) {
  const state = { value: original, script: null, rules: [], injections: [] };
  const setting = {
    async get() {
      return { value: state.value, levelOfControl: 'controllable_by_this_extension' };
    },
    async set({ value }) {
      state.value = value;
    },
    async clear() {
      state.value = original;
    },
  };
  const browser = {
    runtime: { getManifest: () => manifest },
    privacy: { services: { searchSuggestEnabled: setting } },
    permissions: {
      async contains(request) {
        assert.deepEqual(request, suggestionPermissions(manifest));
        return true;
      },
    },
    tabs: {
      async query({ url }) {
        assert.ok(url.includes('https://www.google.com/search?*'));
        return [{ id: 42 }];
      },
    },
    scripting: {
      async getRegisteredContentScripts() {
        return state.script ? [state.script] : [];
      },
      async registerContentScripts([script]) {
        assert.equal(state.script, null);
        state.script = script;
      },
      async updateContentScripts([script]) {
        assert.equal(state.script.id, script.id);
        state.script = script;
      },
      async unregisterContentScripts({ ids }) {
        assert.deepEqual(ids, [state.script.id]);
        state.script = null;
      },
      async executeScript({ target, files, func }) {
        assert.equal(target.tabId, 42);
        state.injections.push(files ? files[0] : typeof func);
      },
    },
    declarativeNetRequest: {
      async updateDynamicRules({ removeRuleIds, addRules = [] }) {
        state.rules = state.rules.filter(rule => !removeRuleIds.includes(rule.id)).concat(addRules);
      },
    },
  };
  return { browser, setting, state, toggle: enabled => setSuggestionsHidden(browser, enabled) };
}

test('suppression scopes Google dropdowns and completion requests separately from normal searches', async () => {
  const { toggle, state } = mock();
  await toggle(true);
  assert.equal(state.value, false);
  assert.deepEqual(state.script.js, ['google.js']);
  assert.ok(state.script.matches.includes('https://www.google.co.jp/search?*'));
  assert.ok(state.script.matches.includes('https://www.google.co.kr/'));
  assert.ok(
    !state.script.matches.some(match => match.endsWith('/*') || match.includes('clients1')),
  );
  assert.equal(state.rules.length, 1);
  const { action, condition } = state.rules[0];
  assert.equal(action.type, 'block');
  assert.deepEqual(condition.resourceTypes, ['xmlhttprequest']);
  assert.deepEqual(condition.initiatorDomains, [
    'www.google.com',
    'www.google.co.jp',
    'www.google.co.kr',
  ]);
  const filter = new RegExp(condition.regexFilter);
  for (const url of [
    'https://www.google.co.jp/complete/search?client=gws-wiz',
    'https://clients1.google.com/complete/search',
    'https://suggestqueries.google.com/complete/search?q=test',
  ])
    assert.match(url, filter);
  for (const url of [
    'https://www.google.com/search?q=test',
    'https://www.google.com/maps/search',
    'https://www.google.com/complete/searching',
    'https://www.google.com.example.org/complete/search',
    'https://wwwXgoogleXcom/complete/search',
    'https://other.test/?url=https://www.google.com/complete/search',
  ])
    assert.doesNotMatch(url, filter);
  await toggle(false);
  assert.deepEqual(state, {
    value: true,
    script: null,
    rules: [],
    injections: ['google.js', 'function'],
  });
});

test('reapplying suppression is idempotent and clearing it preserves a user-disabled preference', async () => {
  const { toggle, state } = mock(false);
  await toggle(true);
  await toggle(true);
  assert.equal(state.rules.length, 1);
  await toggle(false);
  assert.equal(state.value, false);
  assert.equal(state.script, null);
  assert.deepEqual(state.rules, []);
});

test('missing permissions and managed predictions leave all mechanisms untouched', async () => {
  const { toggle, browser, state, setting } = mock();
  browser.permissions.contains = async () => false;
  await assert.rejects(toggle(true), /Permission/);
  browser.permissions.contains = async () => true;
  setting.get = async () => ({ value: true, levelOfControl: 'controlled_by_other_extensions' });
  await assert.rejects(toggle(true), /controlled/);
  assert.deepEqual(state, { value: true, script: null, rules: [], injections: [] });
});

test('an injection registration failure rolls back privacy and network changes', async () => {
  const { toggle, browser, state } = mock();
  browser.scripting.registerContentScripts = async () => {
    throw new Error('registration failed');
  };
  await assert.rejects(toggle(true), /registration failed/);
  assert.equal(state.value, true);
  assert.deepEqual(state.rules, []);
  assert.equal(state.script, null);
});

test('failure removing a script still releases Chrome settings and network rules', async () => {
  const { toggle, browser, state } = mock();
  await toggle(true);
  browser.scripting.unregisterContentScripts = async () => {
    throw new Error('removal failed');
  };
  await assert.rejects(toggle(false), /removal failed/);
  assert.equal(state.value, true);
  assert.deepEqual(state.rules, []);
});
