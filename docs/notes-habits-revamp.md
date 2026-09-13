The notes and habits revamp is implemented and checked in a real browser, all on a new branch, feat/notes-habits-revamp. Nothing is committed yet.

Checks: type-checks pass in every package. Tests: 61 in the new shared package, 21 in the API, 30 in the web app, all passing. Production builds succeed for the API and web app. Lint shows no errors in any changed file.

One test suite fails, and it was already failing before this work. app.controller.spec.ts can't load because Jest can't parse the better-auth package it imports. I didn't touch that file.

Habits

One shared set of rules. Scheduling, streaks and completion rates are computed in one place, and every screen uses it. A Mon/Wed/Fri habit that used to show streaks of 1, 1 and 9 on three screens now shows 9 everywhere.
Timezones: your browser's timezone is saved to your profile, so "today", reminders, the morning briefing and the weekly digest all follow your local clock.
Security: editing a habit could reassign it to another user; that's now rejected. A password-change function was writing the account's password hash to the logs; removed.
Reminders never fired in production, for three separate reasons, all fixed:
Vercel ran the job daily, not hourly.
The cron path was missing the /api prefix. The email-sync cron had the same broken path.
The login check blocked the cron calls before their secret was checked. The email-sync cron had the same bug.
Reminders now only nudge habits that are still open today. A "Mark done" button works straight from the notification.
New UI: one page with Today / Week / Insights tabs.
A create/edit sheet with starter habits.
Drag to reorder, archive, and delete with a confirmation.
A number stepper that can go past the goal.
Un-checking now removes the entry instead of recording a failure.
A detail page with a month calendar you can backfill.
Per-habit reminders and an AI weekly summary.
Notes and the editor ("feels buggy")

One autosave for title, tags and body. Your unsaved draft is only discarded once the server confirms the save. Pending changes are saved when you leave the page, and a conflict banner appears if two tabs edit the same note.
Fixed:
Title edits reverting while the body saved.
"✓ Saved" showing when the save had failed.
The editor stealing focus from the title on open.
Overlapping lines.
Maths rewriting any line containing =.
Find/replace selecting one character off.
Link and Underline being registered twice.
Editor:
/ block menu, a formatting menu on selected text, a slimmer toolbar.
[[ links that search by title and can create a new note.
Opt-in calculation blocks, where results are displayed but never written into your text.
Proper find & replace, Markdown import/export, version history.
Organisation: folders, pin, archive, a trash emptied after 30 days, daily notes and templates.
Search now covers the body text, not just titles and tags.
Graph: rebuilt, with visible links, pan/zoom and no freezing on large note sets.
Bugs found by driving the app, now fixed

Opening a note marked it "Unsaved" and triggered a save.
The first letter typed after Enter in the title landed in the title.
Link search ranked notes that merely mention a title above the note with that title.
The Insights tab overflowed sideways on phones.
Double-clicking at the end of a line could select across into the next block, so typing merged the two (it merged a calc block into the paragraph above). Selections made with the mouse are now trimmed to what was actually highlighted.
Decisions for you before deploying

Both migrations erase existing habit and note data. That was the pre-launch choice, but don't run them against a database whose data you need.
Hourly Vercel crons need the Pro plan. I also couldn't confirm that Vercel builds the new shared packages/core before the API.
The dashboard's activity chart has been blank since June. Two copies of the charting library are installed, which stops that chart from rendering. I worked around it in Habits, but fixing the root cause means changing shared dependencies, so I left it for you.
I kept the old habit URLs as redirects so bookmarks still work.
Test data: I created the local omnia-os database, which didn't exist yet, as a separate database on your running Postgres. It has a throwaway test user, habit-smoke@example.com, with sample habits and notes. The test servers I started are stopped.

I can split this into a few commits (foundations / habits / notes) and open a PR whenever you're ready.
