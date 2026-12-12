# FOLLOW TRACKER X

A mobile-friendly, privacy-first Instagram followers/following analyzer.

## Features
- Followers and following totals
- Mutual followers
- Accounts you follow that do not follow you back
- Followers you do not follow back
- Search usernames and open Instagram profiles
- Export each report tab to CSV
- Save a local snapshot and compare a later export to find newly unfollowed accounts
- Responsive premium dark / blue interface

## Run it
1. Download and extract the ZIP.
2. Open `index.html` in a modern browser, or upload the folder to a static host such as GitHub Pages.
3. Choose your Instagram export JSON files:
   - `followers_1.json` (also select `followers_2.json`, etc. if present)
   - `following.json`
4. The report appears after both types of files are selected.

## Get the files from Instagram
In Instagram, open **Accounts Center → Your information and permissions → Download your information**. Request **Some of your information → Connections → Followers and following**, select **JSON**, and download the export. Instagram's menu labels may vary slightly by app version.

## Privacy
- No Instagram login, password, OTP, or API key is requested.
- Files are read locally in your browser using JavaScript.
- No follower data is sent to a server by this project.
- Snapshots are stored in this browser's local storage. Clearing browser site data will remove the saved snapshot.

## Important limitations
- Instagram does not provide a legitimate way for this static website to fetch a private account's full follower/following lists from only a username. Use your own downloaded account export.
- A single export cannot reveal who unfollowed you in the past. The "Newly unfollowed" tab compares the current followers list with a snapshot saved earlier in this browser.
- The report reflects the export date, not live Instagram changes.
- Use only data from accounts you own or are authorized to analyze.

## Files
- `index.html` — page structure
- `style.css` — responsive premium dark-blue design
- `app.js` — JSON import, analysis, search, CSV export and snapshots
- `manifest.webmanifest` — installable web app metadata
- `assets/icon.svg` — app icon
