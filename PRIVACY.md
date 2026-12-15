# OmniClean Privacy Policy

Last updated December 15, 2026

OmniClean is an extension for desktop Chrome that removes Google search results pages from your browsing history. It processes history on your device. The developer does not receive your search terms or browsing history.

## How OmniClean uses browsing history

Chrome grants the extension access to browsing history so it can recognize Google search results, remove matching URLs, and verify that Chrome removed them locally.

- Chrome sends the extension a history entry when you visit a URL. The extension checks the URL against its [matching rules](extension/rules.js). This check can occur even when automatic cleanup is off.
- When you enable automatic cleanup, OmniClean checks for matching visits from that point forward, including visits synced from other devices. It can run after a visit, on a schedule, and when Chrome starts.
- When you choose **Clear past searches**, OmniClean checks available history from all dates and shows a count. Manual deletion requires confirmation. It temporarily keeps matching record IDs and visit times in memory to check that the preview is still current. Confirmation expires after one minute or sooner if the background worker restarts.

URLs can contain search terms. OmniClean examines URLs and visit information in memory. It does not keep a separate history database, log searches, or save copies of URLs or search terms in extension storage.

## Optional suggestion controls

**Hide search suggestions** is off by default. If you enable it and grant access, OmniClean asks Chrome to disable online address bar predictions for the current profile’s default search engine. Chrome applies a local rule to block matching autocomplete requests to `/complete/search` on `www.google.com`, `www.google.co.jp`, `www.google.co.kr`, `clients1.google.com` and `suggestqueries.google.com` from the supported Google sites.

OmniClean finds open Google search tabs and applies a style to hide the search dropdown on the first three sites. It also applies the style when you open a new search page there. The script does not read what you type or collect suggestions. Turning the switch off releases the Chrome setting and removes the rule and page customization.

## What stays on your device

OmniClean uses Chrome’s local extension storage to remember your cleanup settings, when you enabled cleanup, daily and total deletion counts, the date of the daily count, the last successful cleanup time, and whether a cleanup error occurred. It uses these values to run scans and display status in the popup.

You can change settings or turn off automatic cleanup at any time. Chrome clears the extension’s local storage when you uninstall OmniClean. Turning cleanup off or uninstalling the extension cannot restore deleted history.

## Deletion and Chrome sync

**Deletion is permanent.** Chrome removes every visit to an exact matching URL, including earlier visits to the same URL. If you sync Chrome history, Chrome may also remove those visits on other devices. Chrome controls sync timing and may sync a search before cleanup runs.

OmniClean does not change your sync preferences or delete search activity saved separately in your Google Account. You can manage these separately in [Chrome history](https://support.google.com/chrome/answer/95589?hl=en) and [Google My Activity](https://myactivity.google.com/).

## Data sharing and limited use

OmniClean makes no network requests of its own and includes no analytics, advertising, or tracking services. Clicking **Manage Google Search history** opens Google My Activity in a new tab without attaching your search terms or browsing history to the link. The developer does not sell, share, or use your history for advertising, profiling, or credit decisions. Chrome’s own sync service operates according to your browser and account settings.

OmniClean uses information received from Google APIs solely to provide the history cleanup features described above. This use complies with the Chrome Web Store User Data Policy, including the [Limited Use requirements](https://developer.chrome.com/docs/webstore/program-policies/limited-use).

## Contact

For privacy questions, contact the developer through [OmniClean’s GitHub issues](https://github.com/chicunic/omniclean/issues). Issues are public. Please leave out your search terms, browsing history, and any other personal information.
