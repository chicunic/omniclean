import { intervals, localDay } from './cleaner.js';

const $ = selector => document.querySelector(selector);
const fields = $('fieldset');
const enabled = $('#enabled');
const realtime = $('#realtime');
const minutes = $('#minutes');
const scan = $('#scan');
const dialog = $('dialog');
const message = $('#message');
const caution =
  'Chrome deletes every visit to each matching URL. This can affect synced devices and can’t be undone.';
const locale = 'en-US';
const number = new Intl.NumberFormat(locale);
const dateTime = new Intl.DateTimeFormat(locale, {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});
let settings;
let pending;

for (const n of intervals) minutes.add(new Option(n === 1 ? '1 minute' : n + ' minutes', n));

function searchCount(n) {
  return number.format(n) + (n === 1 ? ' search URL' : ' search URLs');
}

async function request(type, data) {
  const reply = await chrome.runtime.sendMessage({ type, ...data });
  if (!reply || reply.error) throw new Error('Action failed');
  return reply;
}

function render() {
  enabled.checked = settings.enabled;
  realtime.checked = settings.realtime;
  minutes.value = settings.minutes;
  $('#status').textContent = !settings.enabled
    ? 'Off'
    : settings.realtime
      ? 'Active'
      : 'Scheduled only';
  $('#status').classList.toggle('active', settings.enabled);
}

async function statistics() {
  const { stats = {}, problem } = await chrome.storage.local.get(['stats', 'problem']);
  $('#today').textContent = number.format(stats.day === localDay() ? stats.today : 0);
  $('#total').textContent = number.format(stats.total || 0);
  $('#last').textContent = stats.last
    ? 'Last cleanup · ' + dateTime.format(stats.last)
    : 'No searches deleted yet';
  $('#warning').hidden = !problem;
}

async function run(task) {
  fields.disabled = scan.disabled = true;
  try {
    await task();
  } catch {
    message.textContent = 'Something went wrong. Reopen OmniClean and try again.';
    if (settings) render();
  } finally {
    fields.disabled = scan.disabled = !settings;
  }
}

function ask(title, text, action, callback, danger = false) {
  $('#title').textContent = title;
  $('#details').textContent = text;
  $('#confirm').textContent = action;
  $('#confirm').classList.toggle('danger', danger);
  pending = callback;
  dialog.showModal();
}

$('#cancel').onclick = () => dialog.close();
$('#confirm').onclick = () => {
  dialog.close();
  run(pending);
};

fields.onchange = () => {
  const next = {
    enabled: enabled.checked,
    realtime: realtime.checked,
    minutes: Number(minutes.value),
  };
  async function save() {
    settings = await request('configure', next);
    render();
    message.textContent = settings.enabled
      ? 'Settings saved.'
      : 'Automatic cleanup is off. You can still clear searches manually.';
  }
  if (next.enabled && !settings.enabled) {
    render();
    ask(
      'Turn on automatic cleanup?',
      'OmniClean will remove new Google searches, including those synced from other devices. ' +
        caution,
      'Turn on',
      save,
    );
  } else {
    run(save);
  }
};

scan.onclick = () =>
  run(async () => {
    message.textContent = 'Scanning Chrome history…';
    const { count, token } = await request('preview');
    if (!count) {
      message.textContent = 'No Google searches found.';
      return;
    }
    message.textContent = 'Found ' + searchCount(count) + '.';
    ask(
      'Delete ' + searchCount(count) + '?',
      'This includes all matching Google searches in Chrome history, even those from before you installed OmniClean. ' +
        caution,
      'Delete',
      async () => {
        message.textContent = 'Deleting searches…';
        const result = await request('confirm', { token });
        message.textContent = result.expired
          ? 'Preview expired. Scan again to continue.'
          : 'Deleted ' +
            searchCount(result.deleted) +
            '.' +
            (result.failed ? ' Failed to delete ' + number.format(result.failed) + '.' : '');
      },
      true,
    );
  });

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes.stats || changes.problem)) statistics();
});
run(async () => {
  const state = await request('state');
  settings = state.settings;
  render();
  if (state.manual) message.textContent = 'Clearing past searches in the background…';
  await statistics();
});
