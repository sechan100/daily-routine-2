# Daily Routine

![Image|300](https://github.com/user-attachments/assets/8546d688-2d98-4196-b8cc-92b6c1027cc8)

**Daily Routine** is a habit tracker plugin for Obsidian — track recurring tasks, build daily habits, and keep your streaks going. Define your routines once — weekly, monthly, or on a custom interval — and the plugin generates a daily checklist note for you, every day, automatically.

## Key Features

- **Routines** — recurring tasks scheduled by weekday, day of month, or every N days, weeks, months, or years
- **Several times a day** — give a routine a daily target (e.g. 8 glasses of water) and count up with each tap
- **Skip and pause** — skip a routine for a day without breaking its streak, or pause it until you are ready to resume
- **Todos** — one-time tasks for a specific date; bring the ones you left unfinished to today in one step
- **Groups** — organize routines into collapsible groups
- **Tags** — attach tags to a routine; they are appended to its task line in the daily note, so they work with tag queries, Dataview, and other task plugins
- **Calendar** — see scheduled tasks at a glance, month by month, with completed tasks struck through
- **Achievement** — monthly completion rate, perfect days, per-routine streaks, and an overview grid of every routine's recent history
- **Commands** — add todos, start routines, and move between days from the command palette (assign your own hotkeys)
- **Mobile support** — works on phones and tablets, including drag-and-drop reordering
- **Languages** — English and Korean (follows Obsidian's language); dates and numbers follow your Obsidian language as well

## How It Works

### Routine Note

Every day, Daily Routine creates a plain Markdown note containing that day's tasks — similar to Obsidian's Daily Notes. Your data is never locked in: notes stay readable and editable even without the plugin.

> Notes are stored in the `{your-routine-folder}/notes` directory.

You can check tasks directly in the note, too — the routine view picks up the change right away. Anything you write under a task (sub-items, comments) is kept when the plugin updates the note.

The header shows how much of the day is done, and each routine shows its current streak. To keep the list short, turn on **Hide completed** in the note's menu; a link at the bottom of the list brings the completed tasks back.

### Routine

![Image|300](https://github.com/user-attachments/assets/189d640e-2fec-47c0-8163-abcb2937744a)

A routine is a recurring task. Three schedule types are supported:

- **Week** — pick the weekdays it repeats on (e.g. every Mon/Wed/Fri)
- **Month** — pick days of the month (e.g. the 1st and the 15th; `Last day` is supported)
- **Interval** — repeat every N days, weeks, months, or years from a start date (e.g. every 3 days, every 3 months, or every March 1st)

Each routine is stored as a Markdown file with its schedule in the frontmatter, so you can inspect or edit it by hand. Routines can also carry **tags**, which are appended to the generated task line (`- [ ] [[Workout]] #health`) for use with other plugins and queries.

**Several times a day** — raise **Times per day** when you create or edit a routine to do it more than once a day. Each tap adds one (`3/8`), and the task is completed when it reaches the target. Use **Undo one** in the task menu to take a tap back, or **Mark as done** to finish it at once. If you sync several devices, update the plugin on all of them: older versions don't know about counts and drop them when they save the note.

**Skipping a day** — choose **Skip this time** from a routine's menu on days it doesn't apply (sick, traveling, gym closed). A skipped task is saved as `- [-]`, is left out of your completion rate, and neither breaks nor extends the streak.

**Pausing a routine** — choose **Pause routine** to stop it from appearing in new notes. Its history stays, and you can resume it at any time.

**All routines** — open **All routines** from the note's menu or the command palette to see every routine with its schedule and next due date, including paused ones and those not due today. Edit, pause, resume, or delete them from there.

### Todo

Todos are ordinary one-time tasks tied to a date. Reschedule them to tomorrow or any other day from the task menu (right-click a task on desktop) when plans change.

Left something unchecked? **Bring unfinished todos to today** (in the note's menu and the command palette) moves unchecked todos from the last 30 days into today's note, along with the indented lines under them. Turn on the setting below to do this automatically each day. If you sync several devices, let the sync finish before opening the note, or a todo you already finished elsewhere may be moved again.

### Calendar

![Image|300](https://github.com/user-attachments/assets/2a59f917-f82b-4802-bdd2-173066362868)

The calendar shows tasks that have **Show on calendar** enabled, so you can see your schedule month by month. Both routines and todos can appear here.

### Achievement

![Image|300](https://github.com/user-attachments/assets/ef1a8cb7-97ec-4a18-b7d2-c02f6483aa19)

Track your overall completion rate and per-routine consistency over time. Each month shows how many tasks you completed and how many perfect days you had; pick a routine to see its current and best streak. **Overview** shows every routine's recent weeks side by side as a grid, one square per day.

## Installation

1. Open **Settings → Community plugins** in Obsidian
2. Search for **"Daily Routine"**
3. Install and enable the plugin
4. The routine view opens in the sidebar automatically — or run the `Open routine view` command

## Settings

- **Daily routine folder path** — where routine files and daily notes are stored
- **Start of week** — Monday-, Sunday-, or Saturday-first weeks, independent of your Obsidian language
- **Do confirmation when unchecking task** — ask before unchecking a completed task
- **Bring unfinished todos to today automatically** — move todos you left unchecked in the last 30 days when you first open today's note (off by default)
- **Show new routines on calendar** — the **Show on calendar** value a new routine starts with
- **Show new todos on calendar** — the **Show on calendar** value a new todo starts with

## Feedback

Found a bug or have an idea? Please [open an issue](https://github.com/sechan100/daily-routine-2/issues) — feedback is always welcome.
