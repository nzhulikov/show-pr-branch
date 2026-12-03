# Privacy Policy — Show PR branch

Last updated: 2026-12-03

Show PR branch is a browser extension that shows the base ← head branch names on each pull request in the GitHub pull requests list (`https://github.com/<org>/<repo>/pulls`).

## What the extension does with data

- **Page content:** it reads the pull request links on the GitHub pages you open, to find each pull request's number and hovercard URL.
- **Requests to GitHub:** it requests each pull request's hovercard from `github.com`, using your existing GitHub browser session, to read the base and head branch names. These requests go only to `github.com`.
- **Local cache:** it stores branch names, keyed by `organization/repository/pull-request-number` with a timestamp, in your browser's local extension storage (`chrome.storage.local`). Entries expire after 7 days and are then deleted.

## What the extension does not do

- It does not collect, transmit, sell or share any personal data or browsing activity.
- It does not send any data to the extension's developers or to any third party.
- It does not read, store or transmit your GitHub credentials, cookies or tokens. Your session is used only by the browser to authenticate requests to `github.com`.
- It does not use analytics, tracking or advertising.
- It does not run on any site other than `github.com`.

## Permissions

- `storage`: to keep the 7-day branch-name cache described above.
- Access to `https://github.com/*`: to display branch names on pull request lists and to request the hovercard data from GitHub.

## Your control

You can remove all cached data at any time by uninstalling the extension or clearing the extension's data in Chrome.

## Changes

If this policy changes, the updated version will be published at the same location with a new "Last updated" date.

## Contact

Questions about this extension: <YOUR CONTACT EMAIL>
