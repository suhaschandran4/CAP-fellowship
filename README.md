# CAP Fellowship Hub

Website for the post-doctoral fellowship in child and adolescent psychiatry, Child and Adolescent Psychiatry Unit, Department of Psychiatry, St. John's Medical College, Bengaluru (Rajiv Gandhi University of Health Sciences).

## What is on this site

**Programme page (public).** This week, the calendar, the reading library, the year plan and the curriculum. Anyone with the link can open it. Search engines are asked not to list it.

**Hub preview.** Every workflow of the hub (logbook, assessments, competency passport, supervision, feedback, attendance and reports) with fictional fellows and faculty. Whatever is typed in the preview stays in that one browser on that one device. It is a preview, not a record.

## Never put on this site

This site is public. Do not enter patient names, hospital or file numbers, phone numbers, addresses, schools, photos, or anything else that could identify a child or family. Do not enter real assessments, feedback or attendance of fellows. Those belong on the institutional server once IT has set it up.

## Publish it (once)

1. On GitHub, create a new repository (for example `cap-fellowship`), set it to Public and create it.
2. Choose **Add file**, then **Upload files**. Drag in every file from this folder: `index.html`, `style.css`, `programme.js`, `workflow.js`, `tools.js`, `qrcode.js`, `ui.js`, `mode.js`, `logo.png`, `favicon.png`, `calendar.ics` and this `README.md`. Press **Commit changes**.
3. Open **Settings**, then **Pages**. Under Build and deployment choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and save.
4. After a minute or two GitHub shows the address on the same page, for example `https://your-username.github.io/cap-fellowship/`.

## Update the calendar, reading list or year plan

1. Open the site and press **Open the hub**. In **Try as**, choose **Programme director (demo)**.
2. Make the changes: sessions in **Calendar**, papers and links in **Reading** (Calendar, Reading tab), quarters, milestones, targets and links in **Programme**, **Year plan**.
3. **Programme**, **Publish** lists what has changed. Press **Download both as a zip** and unzip it.
4. On GitHub choose **Add file**, **Upload files**, drop in `programme.js` and `calendar.ics` (they replace the old ones) and press **Commit changes**.
5. The site shows the change within about ten minutes. Subscribed calendars pick it up on their next refresh: Outlook within a few hours, Google Calendar sometimes only after a day.

Do the editing in one browser on one computer: changes wait there until they are published. Keep a copy of the last `programme.js` you uploaded, in case you need to go back.

## Calendar subscription

Fellows and faculty can subscribe once and get every change automatically. The **Subscribe to the calendar** button on the programme page shows the address (it ends in `/calendar.ics`) and the steps for Outlook, Google Calendar and iPhone.

## The institutional version

The same files run on a St. John's server with Microsoft sign-in and a shared database, so that real records can be kept. The package for IT is separate. Until it is running, real records stay in the logbook and forms already in use.
