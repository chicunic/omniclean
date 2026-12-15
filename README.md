# OmniClean

OmniClean removes Google search results pages from your Chrome history and keeps the pages you open from those results. It can clean up searches immediately, on a schedule, or when you choose. If you sync Chrome history, deletions can also reach your other devices.

<img src="docs/popup.png" width="300" alt="Overview with deletion counts, last cleanup time and current settings"> <img src="docs/popup-dark.png" width="300" alt="Settings with automatic cleanup, suggestion controls and manual cleanup">

## Install

OmniClean runs on desktop Chrome 120 or later. It uses Manifest V3 and plain JavaScript. No package installation or build step is required.

1. Open `chrome://extensions/` and turn on **Developer mode**.
2. Click **Load unpacked** and select the [extension](extension) folder. If you downloaded a release ZIP, extract it first and select the folder that contains `manifest.json`.
3. Open Chrome’s **Extensions** menu, pin OmniClean, and click its toolbar icon.
4. Open **Settings**, choose a **Scan interval** and decide whether to use **Instant cleanup**. **Automatic cleanup** is off by default. Turn it on and confirm when you’re ready.

After updating the files, click **Reload** on the OmniClean card at `chrome://extensions/`.

**You can’t undo a deletion.** Chrome removes every visit to the exact URL, including earlier visits. If you revisit a search URL after turning on automatic cleanup, Chrome can remove visits from before you turned it on.

## Use OmniClean

The popup always opens on **Overview**, which shows deletion counts, the last cleanup time and current settings. Switch to **Settings** for all controls, manual cleanup and the Google Search history link.

| Goal                           | What to do                                                                                                                                                   |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Clear new searches immediately | Turn on **Automatic cleanup** and **Instant cleanup**. OmniClean checks each URL again after 2 and 5 seconds.                                                |
| Clean up on a schedule only    | Leave **Automatic cleanup** on and turn **Instant cleanup** off. Choose a scan interval of 1, 5, 15, 30, or 60 minutes.                                      |
| Pause automatic cleanup        | Turn off **Automatic cleanup**. OmniClean remembers your preferences. When you turn it back on, it checks URLs visited from that point forward.              |
| Clear existing searches        | Click **Clear past searches**, review the number of matching URLs, and click **Delete** or **Cancel**. This works even when automatic cleanup is off.        |
| Manage Google Account searches | Click **Manage Google Search history** to open [Google My Activity](https://myactivity.google.com/product/search) in a new tab. Choose what to delete there. |

With automatic cleanup on, OmniClean scans for missed and synced searches every minute by default and when Chrome starts. Sleep and browser scheduling can delay scans.

Manual cleanup covers all available Chrome history, including searches from before installation and while cleanup was off. OmniClean skips new entries and URLs whose last visit changed after the preview. If the preview expires or the background worker restarts, scan again.

**Deleted today** and **Total deleted** count URLs that OmniClean verified were removed from this device. If you revisit a URL and OmniClean deletes it again, the count increases again. The daily count resets at local midnight.

### Hide search suggestions on desktop

Turn on **Hide search suggestions**, click **Continue**, and approve Chrome’s privacy and site access prompt. This switch is off by default and works independently of history cleanup. It doesn’t delete any history.

- In the address bar, OmniClean disables [online predictions](https://developer.chrome.com/docs/extensions/reference/api/privacy#property-services-searchSuggestEnabled) for the profile’s default search engine, including engines other than Google. Chrome can still suggest local history, bookmarks and open tabs.
- On the Google homepage and search results pages at `www.google.com`, `www.google.co.jp` and `www.google.co.kr`, OmniClean hides the search dropdown and blocks matching autocomplete requests. This also hides ordinary completions. Google can change its page layout and endpoints.

Turn the switch off to release the Chrome setting, remove the request rule and restore the dropdowns. Reload any open search page that hasn’t updated. This switch cannot change iPhone settings or clear suggestions stored on your phone.

## What gets removed

OmniClean checks the URL against its [matching rules](extension/rules.js). A URL must meet all three conditions.

- It uses HTTP or HTTPS on the default port.
- Its host is a supported Google domain, with or without `www.`.
- Its path is `/search` or `/search/`, and its `q` parameter contains a search term.

For example, `www.google.com/search?q=coffee` and `www.google.co.jp/search?q=Tokyo` both match. Image searches also match when they use this URL format. The domain list is based on [Chromium’s Google domain list](https://github.com/chromium/chromium/blob/main/components/google/core/common/google_tld_list.h).

OmniClean leaves Gmail, Google Maps, Drive, YouTube, other search engines, Google redirect pages, and unrelated browsing history alone. It never deletes a page just because its title or URL contains a search term. Bookmarks, passwords, and cookies stay intact.

## Privacy and permissions

Read the [OmniClean Privacy Policy](PRIVACY.md) for details about history access, local storage, and Chrome sync.

All matching happens on your device. OmniClean makes no network requests of its own, stores no URLs or search terms on disk, and leaves your Google Account settings unchanged.

| Chrome permission                     | How OmniClean uses it                                                                                                                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `history`                             | Find and remove matching URLs and verify that Chrome removed them locally.                                                                       |
| `alarms`                              | Schedule recurring scans.                                                                                                                        |
| `storage`                             | Save preferences, the activation time, cleanup counts, the last cleanup time, and error status in `chrome.storage.local`.                        |
| `privacy` (optional)                  | Turn off online address bar predictions while suggestion hiding is on.                                                                           |
| `scripting`                           | Apply and remove a style on supported Google search pages, including open tabs.                                                                  |
| `declarativeNetRequestWithHostAccess` | Block autocomplete requests to `/complete/search` from supported Google hosts.                                                                   |
| Google site access (optional)         | Allow the page style on the three search sites above and request blocking on those hosts, `clients1.google.com` and `suggestqueries.google.com`. |

## Sync across devices

**Keep Chrome running on at least one computer with OmniClean enabled.** Sign in to Chrome with the same Google Account on your computer and phone and sync your history. Your phone doesn’t need the extension. If desktop Chrome is closed, cleanup can resume after you reopen it and history syncs.

Chrome controls sync timing. A search may reach another device before OmniClean deletes it. OmniClean can’t remove search activity saved separately in your Google Account. Open tabs, bookmarks, and suggestions from your search engine may still appear in the address bar.

### Check sync on iOS or Android

Use a test account and a different, harmless search term for each step. Close the search results tab before checking suggestions so Chrome won’t offer to switch to that tab.

1. On your computer, enable automatic and instant cleanup. Search for the first term. Check Chrome history and click the empty address bar on a new tab. Repeat those checks on your phone.
2. Search for the second term on your phone. Allow time for Chrome to sync and OmniClean to scan. Check the OmniClean count on your computer and look for the results page in **History** on both devices. Check address bar suggestions separately.
3. Leave automatic cleanup on, quit desktop Chrome, and search for the third term on your phone. Reopen desktop Chrome, wait for sync and a scheduled scan, then check both devices again.
4. If the results page remains in your phone’s history, check history sync on both devices. OmniClean can only verify deletions on the computer where it runs.

### A search still appears in the iPhone address bar

OmniClean can remove synced search URLs from Chrome history, but it can’t directly clear the suggestions on your iPhone.

- Close the results tab if it’s still open. Swipe left on the suggestion and tap **Delete** if available.
- To check whether the search engine supplies the suggestion, temporarily turn off **Settings → Google services → Improve search suggestions** and try again in a new tab. [Chrome can still show local suggestions](https://support.google.com/chrome/answer/13730681?co=GENIE.Platform%3DiOS&hl=en).
- To keep Google from using past searches for predictions, review [Search personalization](https://support.google.com/websearch/answer/106230?co=GENIE.Platform%3DiOS&hl=en). You can also remove a single saved search in [My Activity](https://myactivity.google.com/).

## Development and testing

The popup adapts the [shadcn/ui Luma preset](https://ui.shadcn.com/create?preset=b1VlIttI) to native HTML controls. [Component styles](extension/shadcn.css) define the light and dark themes, and [popup styles](extension/popup.css) handle the layout. The popup uses the system font and bundled Lucide icons. It works offline.

Use Node.js 24 or later and run `npm ci` from the repository root to install the development tools.

- `npm run check` runs ESLint and checks formatting with Prettier without changing files.
- `npm run format` runs Prettier, then applies automatic ESLint fixes. It reports any remaining issues and exits with a nonzero status.
- `npm test` runs the tests with mock browser APIs and in-memory history. The tests never read your personal history.

Separate browser tests used simulated pages in an isolated Chrome for Testing 151 profile. They covered instant and scheduled cleanup, pausing, startup scans, manual previews and confirmations, counters, and address bar suggestions. The test term appeared both when the address bar was empty and when typing a prefix. It disappeared from both sets of suggestions after cleanup. Sync was disabled in this test profile.

## References

- [Chrome Web Store listing, screenshots, and submission checklist](store/description.md)

- [Chrome History API](https://developer.chrome.com/docs/extensions/reference/api/history) and [Alarms API](https://developer.chrome.com/docs/extensions/reference/api/alarms)
- [Check or delete your Chrome browsing history](https://support.google.com/chrome/answer/95589?hl=en)
- [How Chrome generates address bar suggestions](https://support.google.com/chrome/answer/13730681?hl=en)

## License

[MIT](LICENSE) · [Third-party notices for shadcn/ui, Lucide, and Chromium](extension/assets/NOTICES.txt)
