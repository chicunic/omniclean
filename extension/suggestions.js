const scriptId = 'omniclean-suggestions';
const ruleId = 1;

export function suggestionPermissions(manifest) {
  return { permissions: ['privacy'], origins: manifest.optional_host_permissions };
}

function searchPages(origins) {
  const paths = ['', '?*', 'webhp', 'webhp?*', 'search', 'search?*', 'search/', 'search/?*'];
  return origins
    .filter(origin => origin.startsWith('https://www.google.'))
    .flatMap(origin => paths.map(path => origin.slice(0, -1) + path));
}

function completionRule(origins) {
  const hosts = origins.map(origin => new URL(origin).hostname);
  return {
    id: ruleId,
    action: { type: 'block' },
    condition: {
      initiatorDomains: hosts.filter(host => host.startsWith('www.google.')),
      regexFilter:
        '^https://(' + hosts.join('|').replaceAll('.', '\\.') + ')/complete/search([?]|$)',
      resourceTypes: ['xmlhttprequest'],
    },
  };
}

async function refreshPages(browser, matches, enabled) {
  const tabs = await browser.tabs.query({ url: matches });
  const injection = enabled
    ? { files: ['google.js'] }
    : { func: () => document.querySelector('style#omniclean-suggestions')?.remove() };
  // A tab can close or navigate between the query and injection.
  await Promise.allSettled(
    tabs.map(tab => browser.scripting.executeScript({ target: { tabId: tab.id }, ...injection })),
  );
}

export async function setSuggestionsHidden(browser, enabled) {
  const permissions = suggestionPermissions(browser.runtime.getManifest());
  const matches = searchPages(permissions.origins);
  const setting = browser.privacy?.services?.searchSuggestEnabled;
  const scripts = browser.scripting;
  const network = browser.declarativeNetRequest;
  const filter = { ids: [scriptId] };

  async function disable() {
    const results = await Promise.allSettled([
      scripts.getRegisteredContentScripts(filter).then(registered => {
        if (registered.length) return scripts.unregisterContentScripts(filter);
      }),
      network.updateDynamicRules({ removeRuleIds: [ruleId] }),
      setting?.clear({}),
    ]);
    await refreshPages(browser, matches, false);
    const failure = results.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
  }

  if (!enabled) return disable();
  if (!setting || !(await browser.permissions.contains(permissions)))
    throw new Error('Permission missing');
  const { levelOfControl, value } = await setting.get({});
  const controllable = ['controllable_by_this_extension', 'controlled_by_this_extension'].includes(
    levelOfControl,
  );
  if (!controllable && value) throw new Error('Search suggestions are controlled elsewhere');

  try {
    if (controllable) {
      await setting.set({ value: false });
      if ((await setting.get({})).value) throw new Error('Unable to disable predictions');
    }
    await network.updateDynamicRules({
      removeRuleIds: [ruleId],
      addRules: [completionRule(permissions.origins)],
    });
    const script = { id: scriptId, matches, js: ['google.js'], runAt: 'document_end' };
    if ((await scripts.getRegisteredContentScripts(filter)).length)
      await scripts.updateContentScripts([script]);
    else await scripts.registerContentScripts([script]);
    await refreshPages(browser, matches, true);
  } catch (error) {
    await disable();
    throw error;
  }
}
