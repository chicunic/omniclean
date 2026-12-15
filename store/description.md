# OmniClean for the Chrome Web Store

## Store listing

| Field          | Value                                                      |
| -------------- | ---------------------------------------------------------- |
| Name           | OmniClean                                                  |
| Language       | English (United States)                                    |
| Category       | Privacy & Security                                         |
| Homepage       | https://github.com/chicunic/omniclean                      |
| Support        | https://github.com/chicunic/omniclean/issues               |
| Privacy policy | https://github.com/chicunic/omniclean/blob/main/PRIVACY.md |

### Summary from manifest.json

Remove Google searches from Chrome history instantly, on a schedule, or on demand. Keep the pages you visit.

### Detailed description

Want to keep an article you found without keeping the search that led you there? OmniClean removes Google search results pages from Chrome history and leaves the pages you opened from those results alone. This can reduce suggestions based on previous searches in the address bar.

Choose when to clean up

- Turn on instant cleanup to remove new searches as you go.
- Schedule scans every 1, 5, 15, 30, or 60 minutes to catch missed or synced searches.
- Review the number of matching search URLs before clearing past searches.
- See how many URLs OmniClean removed today and in total.

Automatic cleanup is off by default. Open OmniClean from the Chrome toolbar to see your cleanup statistics on Overview. Switch to Settings to enable automatic cleanup, change preferences or clear past searches.

Hide search suggestions

An optional switch turns off online address bar predictions for your default search engine and hides the Google Search dropdown on www.google.com, www.google.co.jp and www.google.co.kr. This includes ordinary completions. It works independently of history cleanup and only affects the desktop profile where you turn it on.

What happens to your history

OmniClean uses Chrome’s history permission to check visited URLs on your device and delete matching Google search results. It leaves bookmarks, passwords, cookies, and other sites alone. The extension saves preferences and cleanup statistics locally. It sends no browsing data to the developer and includes no ads or analytics.

Chrome deletes all visits to each matching URL. Deletion cannot be undone. With history sync enabled, Chrome can also remove these visits on other devices. At least one computer running desktop Chrome with OmniClean enabled is needed for automatic cleanup. Sync can take time.

OmniClean does not delete activity saved separately in your Google Account. Suggestions from open tabs, bookmarks, or your search engine may still appear.

Open source under the MIT License. No OmniClean account required.

## Privacy practices

### Single purpose

Keep past searches from resurfacing by removing Google search result URLs from Chrome history and optionally hiding search suggestions on desktop.

### Permission justifications

| Permission                            | Justification                                                                                                                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `history`                             | Read visited URLs and visit details locally to identify Google search results, preview the number of matches, delete matching URLs, and verify that Chrome removed them.       |
| `alarms`                              | Schedule recurring history scans at the interval the user selects to catch searches missed by instant cleanup or synced from other devices.                                    |
| `storage`                             | Save preferences, activation time, cleanup counts, the last cleanup time, and error status in local extension storage. No search terms or URLs are persisted by the extension. |
| `privacy` (optional)                  | Disable online address bar predictions while the user opts in, then release the setting.                                                                                       |
| `scripting`                           | Apply and remove the dropdown style on supported Google search pages, including open tabs.                                                                                     |
| `declarativeNetRequestWithHostAccess` | Block autocomplete requests to `/complete/search` from supported Google sites while suggestion hiding is enabled.                                                              |
| Optional site access                  | Apply the style on www.google.com, www.google.co.jp and www.google.co.kr and block autocomplete requests to those sites, clients1.google.com and suggestqueries.google.com.    |

### Remote code

No. All executable code, styles, and icons are included in the extension package.

### Web history disclosure

OmniClean processes web history locally, including URLs that may contain search terms, record IDs, and visit times. It uses that information solely to identify, preview, remove, and verify matching history entries. The extension does not transmit this data to the developer or third parties. Chrome can sync history and deletions according to the user’s settings.

## Reviewer instructions

Use a fresh Chrome profile with history sync off. No login is required. Use only test data because deletions are permanent.

1. With automatic cleanup off, visit `https://www.google.com/search?q=omniclean+test+one` and a regular page such as `https://example.com/`. Close both tabs.
2. Open OmniClean, switch from **Overview** to **Settings** and click **Clear past searches**. Cancel the preview. Check that both entries remain in Chrome history.
3. Repeat the scan and confirm deletion. Verify that the search results URL is gone and the regular page remains.
4. Enable **Automatic cleanup** and **Instant cleanup**. Run a new Google search, close the results tab, and check Chrome history and the popup count.
5. Turn off **Instant cleanup** while leaving automatic cleanup on. Set **Scan interval** to **1 minute**. Run another search and wait for the scheduled scan.
6. Turn off **Automatic cleanup** and enable **Hide search suggestions**. Approve the prompt. Check Chrome’s online prediction setting and the dropdown on www.google.com, then switch suggestion hiding off and verify that both return to their previous behavior.

## Submission checklist

- Check the public publisher name, verified contact email, and linked GitHub profile and commit metadata for personal details. Declare trader status according to the [Chrome Web Store guidance](https://developer.chrome.com/docs/webstore/program-policies/trader-verification-faq).
- Publish [the privacy policy](../PRIVACY.md) to the public main branch. Verify the policy and support links while signed out.
- Upload the release ZIP with `manifest.json` at its root. Keep this listing and its images outside the ZIP.
- Use the [128 × 128 icon](../extension/icons/128.png) and the [440 × 280 promotional tile](promo/small.png).
- Upload the 1280 × 800 screenshots starting with [instant cleanup](screenshots/01-instant.png), followed by [scheduled cleanup](screenshots/02-schedule.png) and [manual confirmation](screenshots/03-confirm.png).
- Review the privacy disclosures against the submitted build. Confirm the distribution settings and certifications in the developer dashboard before submitting.
