<p align="center">
  <a href="https://synergym-tracker-log.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/readme/banner-dark.png">
      <img alt="Synergym: a lifting log for phone and desktop" src="docs/readme/banner-light.png" width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://synergym-tracker-log.vercel.app"><img alt="Open the app" src="https://img.shields.io/badge/Open_the_app-E8261A?style=for-the-badge"></a>
  <a href="RELEASE_NOTES.md"><img alt="Version 0.11.1 beta" src="https://img.shields.io/badge/version-0.11.1_beta-0E0E0F?style=for-the-badge"></a>
  <a href="https://github.com/CoolPersona420/Synergym-Tracker/actions/workflows/test.yml"><img alt="Tests" src="https://img.shields.io/github/actions/workflow/status/CoolPersona420/Synergym-Tracker/test.yml?branch=main&style=for-the-badge&label=tests"></a>
</p>

<p align="center">
  <b>Log sets as you train, follow a split, and let the coach set your next targets.</b><br>
  Installs on your phone, works offline, and comes in 19 themes.
</p>

<p align="center">
  <a href="https://synergym-tracker-log.vercel.app">Open the app</a> ·
  <a href="RELEASE_NOTES.md">What's new</a> ·
  <a href="ROADMAP.md">Roadmap</a> ·
  <a href="https://github.com/CoolPersona420/Synergym-Tracker/issues">Report a problem</a>
</p>

<p align="center">
  <img alt="Synergym on four phones: Home with its widgets and the tier badge, Consistency with the emblem of Tier VI, a live session and the Coach" src="docs/readme/hero.webp" width="100%">
</p>

> **Version 0.11.1, beta.** Everything here works and is tested, but features may still change and you may meet
> the odd bug. Please report problems in [Issues](https://github.com/CoolPersona420/Synergym-Tracker/issues). The version lives in `package.json` (`0.11.1-beta`)
> and shows in Settings › About with the build it came from.

## Highlights

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="docs/readme/f-log.webp" alt="A live session: the open exercise with a bar for each set racing last time's, and the panel at the thumb with the rest and how many reps were left" width="100%">
      <h3>Log fast</h3>
      The next set waits at your thumb, filled in. Slide a number, tap Log. Each set is a bar racing last time's.
    </td>
    <td width="33%" valign="top">
      <img src="docs/readme/f-today.webp" alt="Home: the greeting, the tier badge, and widgets for the week, the coach, intensity and the month" width="100%">
      <h3>Your Home</h3>
      Widgets, arranged as on a phone's home screen: hold one, drag it, pull its corner to size it. Your week, the coach's
      call, records and more.
    </td>
    <td width="33%" valign="top">
      <img src="docs/readme/f-coach.webp" alt="The Coach: today's call in a sentence, with goals, resting muscles and the next lighter week as cards" width="100%">
      <h3>A coach that reads your log</h3>
      Weight, reps and sets for every exercise, today's call (train, go easy or rest), deloads when you choose, and
      lift goals with a realistic date. All of it in one sentence and a few cards.
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <img src="docs/readme/f-logbook.webp" alt="The Logbook: this week with a bar for each day, and its sessions with their sets as small bars" width="100%">
      <h3>The Logbook</h3>
      Every session week by week or on a calendar, with search and filters. Edit any of them, or log a day you missed.
    </td>
    <td width="33%" valign="top">
      <img src="docs/readme/f-split.webp" alt="A split: its days as tabs, and one day's exercises, sets and reps" width="100%">
      <h3>Splits</h3>
      Plan your week and swipe between its days, start any of them, put it in your phone's calendar, and share it.
    </td>
    <td width="33%" valign="top">
      <img src="docs/readme/f-exercise.webp" alt="An exercise page: the estimated 1RM, its line over time with each record marked, and next time's target" width="100%">
      <h3>Records and your max</h3>
      Weight and rep PRs for every lift, and an estimated max that updates itself. Slide along its line to read any session.
    </td>
  </tr>
</table>

## Session intensity, as a meter

<p align="center">
  <img src="docs/readme/meter.gif" alt="Opening a session from the Logbook: its intensity counts up and the meter fills to 97" width="380">
</p>

Every session gets a score for how hard it was against your best. Open one from the Logbook and the meter beside it
fills up to the score, in ink. While you train, the score sits on the line under the session's name, so your sets come first.

## Liquid Glass

<img src="docs/readme/glass.webp" alt="The glass in four themes: the rest timer's dial, a session's menu on frosted glass, and the Exercises and Logbook tabs held down, the glass under each opened into its menu" width="100%">

The page is one plain colour, and what lies on it is glass with nothing painted on it: no shine, no gloss. A card is
a clear pane with a thin edge and a soft shadow, and so is a button. The rest timer is a ring of 48
marks that go out one by one, with the time left in the middle.

What floats is clear. The small session player, the bar of a session you edit and messages are clear glass: on Android and
computers (Chromium) it bends what lies behind it at the rim, like the edge of a thick lens. Each piece has a fine rim
of light that turns with the page as you scroll and leans toward your finger, with a trace of colour at its edge, as cut
glass has. And it answers to what is really there: the rim takes its colours from the page as it's drawn beside it, on it
and under it, so the red +, a ticked set or a chart's bar sliding past lights the edge it passes (`src/ui/glass.js`).
The dock has one small capsule of it, under the tab you're on. On its way to another tab, or under your finger, it lifts
into a lens: the icons it passes fill in, grow in the middle and bend in at the rim, then it sets down (`src/ui/docklens.js`).
Hold the tab and the capsule opens into its menu. A switch with words is the same glass over them. An on/off switch is
plain and solid until you touch it: held or slid, its knob clears and bends its track, and it's plain again when you let go
(`src/ui/lens.js`). They are all drawn by the app itself, so they bend on iPhone as well. What opens over the page for a moment is
frosted, the page a soft blur behind it: a menu, the read-out as you slide along a chart, the hint as you pull a session away.
Only these small pieces blur, never the whole screen, so it stays smooth.
A sheet, or a menu from a coloured button, is the colour of the button that opened
it: the red + opens a red Start, the black + a black Add exercise, with its text in the button's text colour and
everything on it remade from those two so it stays readable. A see-through button, or a card the colour of the page,
opens plain paper, or a frosted menu. A sheet whose list scrolls under a header or a Save row (the
exercise picker, Muscle groups, Tags) reads as one piece: the header is clear until the list runs under it, then the
list fades away beneath it in the panel's colour. Every tint comes from the theme. On iPhone the clear glass is frosted
too, with the same rim of light but without the bending, which Safari can't do. Low-end devices, and anyone who turns on Reduce Transparency, get solid surfaces.

## 19 themes

<img src="docs/readme/themes.webp" alt="Home's greeting in eighteen of the themes, each with the name in its own colour and the consistency badge top right" width="100%">

Auto follows your device. Then Mono, eight classics, six from Sanzo Wada's *Dictionary of Color Combinations* and two
from Hokusai's *Great Wave*. Titles take each theme's own colour. **Settings › Theme** opens them full screen, each as a
small preview of the app in its own colours, and a pick colours the whole app at once, background included.

## And more

- **Install it.** On a phone it runs like an app and works offline; the login page shows how on each device. On
  Android you can also install an APK from the [latest release](https://github.com/CoolPersona420/Synergym-Tracker/releases/latest),
  including **Synergym Offline**: no account and no internet, just a username, and everything stays in the app.
- **Cardio, bodyweight and plates.** Runs, rides and rows with pace worked out, a bodyweight log, and a plate
  calculator.
- **Your data.** Export JSON or CSV at any time, and import a backup.

<details>
<summary><b>Everything it does, in detail</b></summary>

- **Log sessions:** one exercise is open with a bar for each of its sets, the others are a line each, and the panel at
  the thumb (beside the list on a computer) holds the set in hand, filled in with last time's numbers or the split's.
  **Log** takes it as it stands and brings up the next. To change a number, slide it (right for more, a click for every
  2.5 kg, 5 lb or rep; no top, so weight stops only at 0), use − and +, or type it; the sets after it follow
  (`src/ui/dial.js`). A set's bar is a race with last time: grey as far as that set got, filled as far as today, and
  what beat it carries on in the theme's colour, with the difference in words (+1 rep, +2.5 kg, Record). The panel says
  how the numbers compare before the set is done.
  **Slides:** a set right to log it (or take it back), left to delete it; an exercise's line right to log all its sets
  as planned, left to take it out, each with Undo; hold an exercise and drag it to reorder; pull the panel down to one
  line and up again (`src/ui/live.js`). Every slide has a button or a menu too: hold a set (or right-click it) for its
  menu, tap one to edit it. Once a set is logged the panel shows the **rest**: a ring that empties, −15 s and +15 s
  (hold to keep going), **Cancel** to stop it, a tap on the ring for another length, a three-clack countdown and bowls at
  the end; Start ends it early too, and it survives closing the app. With the timer off, a button beside Log starts one. Also drop sets, and linked sets that are
  named automatically (superset, giant set, drop set, rest-pause, pyramid). **⋯ › Replace exercise** swaps an
  exercise for another in the same place (the same
  muscle's listed first), keeping its sets; with sets already logged it asks whether to keep them and swap the
  rest, or move them all. **⋯ › Warm-up sets** adds warm-ups that build to the working weight (never counted
  toward records, intensity or volume), and **⋯ › Plates** shows what to load; an
  exercise in a session can carry **tags** (the machine, the grip, a belt, paused) for finding sessions again; they
  never change the numbers, carry over to the next session, filter an exercise's recent sets on its page (with that
  tag's sessions, best set and last time), filter and search the Logbook, and can be renamed everywhere or removed
  from an exercise in **Edit tags**. Each exercise also keeps a free-text setup note
  (seat, grip). **Finish** shows a summary: a check draws itself, the intensity counts up as its gauge fills, then
  volume, sets, time and records, each lift's top set against last time (↑ 5 kg, ↑ 2 reps, with **PR** beside a
  record) and what's next (the next split day, and the targets for this day next time, marked as deload targets
  when the coach has lightened them), with **Undo finish**. **Done** glides it
  away and the session settles into its finished look: small ticks, no footers or bar, a card on how it went against
  last time and each lift's top set under its name.
  While you rest, an optional **Reps left in you?** (0–4+, reps in reserve) is answered on one bar from all out to easy,
  with last time's answer marked; it's saved with the set, stands on its bar, and gives a word on the next set (ease
  off, keep the weight, or add a step).
  The exercise picker's search stays pinned while the list scrolls, lists names that start with what's typed first
  (matched letters marked), searches every muscle, and the keyboard's Search/Enter key adds the top match.
  A number far beyond the usual (30+ reps and over three times the exercise's typical, or a weight over 2.5 times its
  heaviest) asks **Keep** or **Make it …** before it counts, and is left out of records, estimated maxes, volume and the
  coach until then; past ones are listed on the exercise's page with **Fix it**.
- **Records (PRs):** each exercise knows its records. A weight PR is heavier than ever, a rep PR is more
  reps than ever at that weight or heavier, and beating both is marked as both. Sets are judged live as you
  change them, and each exercise page shows its heaviest set, most reps and best reps by weight.
- **Logbook filters:** in the List, filter by date (presets or any range), split (deleted ones too), exercise, muscle
  group, tag and PR kind, combined with search (which matches tags too).
- **A session in the background:** on a phone, every tab shows a small player over the dock with the next set and
  the rest left. Tap it or swipe it up to go back in; pulling the session down from the top puts it away.
- **Coach:** reads your log and says what to do next (see [Coach](#coach)):
  - **targets** for every exercise (weight, reps and sets) that climb through your split's rep ranges,
    filled in when you start a split day and shown in the session;
  - **today's call:** train, go easy or rest, with the reasons;
  - **which muscles are still resting**, and when each is ready again;
  - **when to deload or take a week off**, and **whether to keep or change your split**;
  - **lift goals**, for example squat 150 kg: a realistic date and range, milestones, and 4-week training
    blocks that set that lift's targets.
- **Plate calculator:** the plates for each side of the bar for any weight, with your bar remembered.
- **Intensity and records:** every set and session gets an intensity score against your best; each
  exercise has a 1RM: the higher of one you set by hand and your best set's
  estimate, so it updates itself when a set beats it (and follows a corrected set back down); the line under the
  name shows the change in one piece (est. 1RM 131.5 → 134 kg ↑). Under a finished session's score, **Set by set** draws each
  set's intensity grouped by exercise. The 1RM's line on the exercise's page marks each record, and sliding along it
  reads any session (`src/ui/scrub.js`).
- **Splits:** weekly plans with days, exercises, sets and reps and linked groups (an exercise's **⋯ › Replace
  exercise** swaps it for another in the same place, keeping its sets, reps and link); start from a template,
  reorder days, and share by @username (an invitation, with an optional message, that the other person accepts,
  saving a copy to their splits, or declines; the sender sees each answer) or by link. On a phone its days sit a swipe apart, with a tab
  for each. The Splits page shows the split you're on as a card a day, the next one in black, with **Make next** on the others
  and the whole split's sets for each muscle under them. **Switch to this split** makes another one yours: Home, the + and
  the Coach follow it until you switch again. The + offers the next day first, or pick another.
  **Calendar** adds a split's training days to the phone's own calendar as weekly events (an .ics file made on the
  device): pick the weekdays, a time and a reminder; each event's link (/go/…) opens that day's workout, started.
  A day can be marked "same day as" the one before for training twice a day (Day 1 · 2nd session).
  Up to six splits; deleting one keeps its sessions and their split name in the Logbook.
- **Done for today:** after a finished session Home's greeting says what you did, and the Coach names tomorrow's;
  starting again that day asks first, unless the split plans a second session. Two sessions a day at most.
- **Rest days:** mark today as a rest day under the +, on the Coach page or by holding Home on the dock; the start button turns into a moon and stars, and no
  session can be started until the rest day is undone.
- **Catch-up:** open the app after a day with nothing logged and Home asks about it: the greeting names the gap
  ("Friday's blank", "3 days blank") and under it are the last seven days as the Logbook calendar draws
  them, each blank day outlined with a red dot. **Rest day** marks the picked day as rest (with Undo), **Log Friday**
  opens Log a session for that day, a tap picks another day, and **All rest** marks them all. It looks back six days,
  never before the first session or during a live one; ✕ hides it until tomorrow, and **Settings › Training › Ask
  about days I didn't log** turns it off. It stores nothing new: rest days are the profile's existing `rest_days`,
  and the switch and ✕ are kept on the device.
- **Home:** a greeting with your name, which comes in a different way each time Home opens (a brush stroke, neon, a katana cut or a decode, in a shuffled order), and a second line that pushes you on, made from your own numbers: last time's set to beat on today's first lift, your place in the week, your streak, a tier close at hand, your goal and experience (after training it names a new PR, a finished week or what's next); your consistency badge, top right; and your widgets, each in three sizes: this week as a row of days, the coach's call with your next lifts and targets, this month against last
  (how much stronger by each lift's best estimated 1RM, with sessions and volume against the same days; in a month's
  first five days it looks back at the month just gone),
  bodyweight trend, intensity, consistency (a year of it on a phone in two rows of half a year), volume, muscle focus, records, top lifts and your week's plan.
  Each grows out of its card to fill the screen, with more detail, and shrinks back into the card when you go back.
  Hold one (or tap **Edit widgets**) to arrange them as on a phone's home screen: drag to move, pull the corner to size, the minus to
  take one off, the shelf to add. There's always at least one (`src/ui/homeedit.js`, drawn by `src/ui/widgets.js`).
- **Consistency badge:** six tiers from I to VI, from your consistency score (your weekly target met over your last 8 full
  weeks). Every emblem is the logo's wolf, unchanged; the lower the tier, the simpler. Bare lines at I, the wolf in ink at
  II with its eyes open, a black crest with red eyes at III, a ring, a ruby and red fangs at IV, more of each at V, and a gold
  crest with diamonds, a crown and light behind it at VI, which floats. II comes at a score of 40, III at 60 over 3 weeks, IV at 75
  over 6, V at 85 over 8, and VI for holding V 26 weeks. Tap the badge and Consistency opens with your tier first: the emblem comes together, with
  where you stand and what the next takes, and all six to look at, an arrow over yours. **The app opens with it** on a phone: two eyes open, the wolf forms round them, the emblem comes together, leaps up
  and lands as the badge, and the dock comes up after it. The higher the tier, the more there is to it; VI's starts in
  the dark, torn open by three claws. It always follows the tier you have. When the tier changes, Home shows the old emblem giving way
  to the new one; a drop is quiet, and the best tier stays on record. With Reduce Motion everything stays still. Worked
  out from your sessions and target, so the account stores nothing new; each device remembers the last tier it showed
  (`src/lib/tier.js`, `src/ui/badge.js`, `src/ui/opening.js`).
- **Logbook:** one tab for every session, in History's old place on the dock and in the sidebar (and on the **L**
  key on a computer). A **Calendar | List** switch flips between a month calendar and the list of every session, and it
  opens on the one used last. Open a past session from either and Edit it (save as today's or update it); in
  **Calendar**, hold a day (right-click on a computer) to log a session you missed or mark a rest day; on a day that has
  one, **Relog** replaces it on Save, or adds a second. The **List** opens on this week, a bright card with a bar for each
  day filled to what the same workout lifted last week (`src/lib/week.js`), and every row shows its sets as small bars,
  records in red. On a computer each day of the Calendar
  shows what was trained and its volume, with the day you picked and the month summed up beside it, and a click on any
  day of the Consistency map opens it. A session logged for a past day counts everywhere: the week, the Consistency
  map, records, estimates and the coach. Rows also edit straight from the List (swipe one, or the pencil beside it on
  a computer). Every finished session has **Edit** wherever it's opened (Home, an exercise's page), at the top and the
  bottom.
- **Bodyweight log**, the **Logbook's List** with search, and an **exercise library** of your own with editable
  muscle groups.
- **Exercises on a figure:** front and back, each muscle as dark as the sets it got in the last seven days. Tap one for its
  sets, its last eight weeks, its best gain and its lifts. Every lift shows its trend and what it gained in 30 days.
- **Cardio:** add a run, ride, row, swim (or any cardio of your own) to any session. Time is always logged;
  choose what else to track: distance with pace or speed worked out, heart rate, calories, effort 1–10.
  Records for longest, farthest and fastest pace; a page per cardio exercise; cardio days in a split with the
  minutes planned. Cardio counts toward the weekly target and streak (`src/lib/cardio.js`).
- **Go to month:** tap the Logbook Calendar's month name to jump to any month (a dot marks the months you trained in);
  the List's **Date** filter shows one month; and **Ending** on the opened Consistency map looks back
  at the weeks up to any month, counted for that stretch.
- **Editing or deleting a session:** swipe its row left in the Logbook (List or a day in the Calendar) for Edit and Delete (both beside
  the row on hover on a computer). Delete is also in any session's ⋯ menu, which opens at the ⋯; a live session has **Discard session** under its notes. It always
  asks first, right at the ⋯.
- **Themes:** Auto (follows the device), ten named palettes, six from Sanzo Wada's *Dictionary of Color Combinations*
  and two from Hokusai's *Great Wave* (Great Wave and Lotus). The floating controls are Liquid Glass tinted with the
  theme's own colours.
- **Liquid motion:** calm and subtle: everything settles once and nothing bounces. Buttons give a little under your
  finger and ease back once. A panel comes out of the button you tap on a smooth spring that never goes past where it
  lands (it starts exactly on the button, leads slightly along its long side, and what's in it softens into focus as
  it comes; every frame is worked out by the app, so it moves the same in every browser), and it keeps the button's
  colour while it is open (**morph fade**: a 320 ms spring that settles without wobbling; a see-through button's tint
  fades into a paper panel): Start a session grows out of the red + as a red panel, Add exercise opens where its button is, the rest's lengths and the theme picker
  grow out of theirs. Pages change with the same fade and a small rise, and a tab comes in from its own side of the dock. The dock and the session's panel
  are no part of that change, so their glass stays on the whole way. Every panel opens at its button: it drops down
  from one near the top of the screen and rises from one near the bottom, and a question it asks opens in the same
  place. Menus and questions are compact, beside the button. Put away, it goes back into the button the same way,
  and follows it if the page has moved. A card on Home becomes its page: the
  card itself grows to fill the screen (a shared-element view transition), and shrinks back into it. Sections ease
  open and shut, a switch's bead slides across on one spring, and toasts rise in
  above the dock (`src/ui/liquid.js`). With Reduce motion or on a slow device there's no motion: panels just appear. A phone that saves power
  (Low Power Mode) draws every app at half speed; the app notices and lightens what it moves, so pages, panels and scrolling stay smooth, and the glass stays (`src/lib/pace.js`). Every iPhone counts as fast: Safari never says how fast a phone is, so the app no longer guesses from what
  it does say. The motion and the glass are checked in Chrome, in Safari's engine (WebKit) and in Firefox.
- **Round buttons:** one of each kind. The floating buttons (Start a session's +, and Add exercise's in a session being edited)
  are one size with the same glass rim and give; every panel is put away with the same ✕ at its top right; back, more and expand are the same 40 px glass circles. A panel that opens
  at its button has no handle, and slides along just enough to stay usable where the button leaves too little room.
- **Feel:** on/off switches drag across as well as tap, and + and − steppers repeat while held.
  **Sounds** (**Settings › Feel**, on by default, kept on the device) are real things being touched, in the app's
  own materials: a key bottoming out under each tap, a camera lens's aperture ring for each step of the weight and
  reps dial (deeper every 5 kg, lighter when spun fast), a watch crown's detent for each step of a slide, a latch for a switch, an iron plate seated on the bar when a set is ticked (and lifted off when unticked),
  hyoshigi clappers counting down a rest and temple bowls ending it, a taiko drum to start a session, bowls ringing
  out to finish one, a brush across paper to discard one and a drop of water and a ring of glass for a new theme.
  They're made on the fly from how struck things ring, with no sound files, all tuned to one scale so any two fit
  together, with soft edges and the shrill part held back for a phone's speaker, and no two presses sound quite the same;
  on iPhone they mix with your music and follow the silent switch. **Haptics** (same place) feel the same on every
  phone: one crisp tick for each tap, once, the one tick an iPhone can play. On iPhone (iOS 18 or later) Safari's own
  switch tap gives it, as the web can't vibrate there, riding on your tap itself; Android vibrates the same tick, and
  waits for the sound to reach your ear so the two land together. Nothing else is felt, on any phone: no buzz at a
  rest's end and no tick per step of a slide, as an iPhone can't play them (the rest's end is heard instead).
- **Android apps:** each [release](https://github.com/CoolPersona420/Synergym-Tracker/releases/latest) has three APKs.
  **Synergym-<version>.apk** wraps the live site full screen (a Trusted Web Activity): no address bar, and it updates
  with the website; Synergym links (a shared split, a calendar event's workout) open in it. **Synergym-Local-<version>.apk**
  has the app's files inside (Capacitor), so it doesn't need Chrome; files you export go through Android's share sheet,
  and when a new version is out it asks you to download the next APK. Both sign in to the same account.
  **Synergym-Offline-<version>.apk** is the same bundled app with no account at all: you pick a username and everything
  stays in the app. It has no internet permission, so it never syncs, shares or checks for updates, and Android
  doesn't back its data up to the cloud; **Settings › On this phone › Back up now** saves a full backup instead.
- **Week start:** weeks start on Monday, Sunday or Saturday (**Settings › Training**), for the weekly
  target, streaks and charts.
- **Phone app:** install it to the Home Screen (the login page's **Install the app** shows how on each device, or opens the browser's own install prompt). It opens without a connection and never zooms. A floating dock
  holds the five tabs (Home, Splits, Exercises, Logbook, Settings), with the + session button beside it. It has no bar:
  the icons float over a band where the page fades into its colour, and a small glass capsule lies under the tab you're on,
  whose icon is drawn solid. Tap a tab and the capsule springs to it, a lens over the icons on its way. Press one and its name rises out of the icon. Slide along them and
  the capsule goes with your finger; rest on a tab and the page turns to it while your finger is still down, and Back takes
  you to where the slide began. Hold one and the glass under it opens into a menu of what you most likely want: rest today, your splits, the last lifts and
  sessions, or a backup; slide up onto a line to pick it, or along the dock for the next tab's. Settings' menu tries a theme on while your finger is over it (`src/ui/holdmenu.js`). Taps count however quickly they come, even while a page is still changing. The dock stays put while you
  scroll, and so does a live session's panel; tapping the tab you're on glides back to the top. Every switch in the app (Units, Week starts on, the Logbook's
  Calendar | List and more) slides the same way. On Settings the + steps aside and the tabs spread
  into its place, all of it moving by transform so it stays smooth while the phone is busy. Changing tab is a morph
  fade: the page you leave fades out in a blink and the new one fades up into place (down, going back), so the two are
  never seen at once. There is no blur, so it stays light on a low-end phone (on a computer the sidebar holds still and only
  the page beside it moves). Everything opened on top (a widget,
  the Coach, an exercise) rises in instead, its sections one after another. It opens with your tier's emblem (`src/ui/opening.js`): in full once a day, a short one after that, never with Reduce Motion, and a tap skips it. The page stretches and springs back at the top and bottom like
  iOS (native on iPhone, recreated on Android). Pages reached from another one have a back arrow at the top.
  - **Offline mode:** use it without an account, or take an account offline; going online merges and
    uploads (see below).
  - **Instant start:** an online account opens from a copy kept on the device (its own small IndexedDB
    database, per account, deleted on sign-out), then refreshes from the server in the background; if the server
    can't be reached, the copy stays on screen with a note instead of an error page. The page is drawn again only
    when the server's data differs from the copy.
  - **Updates:** when a new version is published, a popup in the middle of the screen asks to update (with the
    version and what's new, from `version.json`, which the build writes from RELEASE_NOTES.md) and the app waits
    behind it; it never interrupts a live session or an edit, and waits for a connection before reloading.
- **Accounts:** email and password; a six-step setup (account, name, body and units, goal and days, a
  starter split, a theme) followed by a short tour. One device is signed in per account at a time.
- **Your data:** export everything as JSON or every set as CSV; import replaces all data after a warning.
- **Help:** a user guide for phone and desktop (Settings › User guide) and "How the numbers work".

What changed in each release is in [RELEASE_NOTES.md](RELEASE_NOTES.md). What's planned is in [ROADMAP.md](ROADMAP.md), in phases. Phase 1 covers coaching
progression, more set types, warm-ups, muscle balance and more.

</details>

## Built with

<p>
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-0E0E0F?style=for-the-badge&logo=javascript&logoColor=F7DF1E">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-0E0E0F?style=for-the-badge&logo=vite&logoColor=A78BFA">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-0E0E0F?style=for-the-badge&logo=supabase&logoColor=3ECF8E">
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-0E0E0F?style=for-the-badge&logo=vercel&logoColor=white">
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-0E0E0F?style=for-the-badge&logo=playwright&logoColor=2EAD33">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-0E0E0F?style=for-the-badge&logo=pwa&logoColor=5A0FC8">
</p>

- **Frontend:** plain JavaScript and Vite, deployed on Vercel.
- **Backend:** Supabase (Postgres, email and password auth).
- **Security:** Row Level Security on every table. Each account can only read and write its own rows.
  Splits are shared only through checked database functions. Strict security headers (CSP, HSTS, no
  framing) come from `vercel.json`.
- **Look:** spacing, type sizes and two-column splits follow the golden ratio (φ = 1.618); the scale and
  theme tokens are at the top of `src/style.css`, and the glass at the end: Liquid Glass for what floats (its `--lg-*` tokens; the
  rim-bending maps are drawn in `src/ui/glass.js`), then Glass for the page, cards, buttons and switches (`--pane*`, `--g-*`).
  The wolf mascot is the logo, the face of every tier's emblem and the app icon
  (`public/icon.svg` and the PNG icons). The wordmark is Teko Bold, slanted 12°. Everything
  else is one family, **Mona Sans**, in three cuts made for the app: **Synergym Text** to read, **Synergym Title** (heavier
  and wider) for titles and your name on Home, and **Synergym Figures** (narrow) for big numbers and set lists. They are files
  of the app (`public/fonts/`, 87 KB in all, under the SIL Open Font License in `OFL.txt`), so it asks nothing of a font
  service and looks the same offline. On Home the name comes in as the page opens, a different way each time from a shuffled deck
  (`src/lib/titlefx.js`): a dry-brush stroke, a neon flicker, a katana cut or a decode, never on a refresh and not with
  Reduce Motion.

## Run your own copy

### Deploy (about 10 minutes)

#### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com) (the free tier is fine).
2. **SQL Editor → New query**: paste all of `supabase/schema.sql` and click **Run**. (Re-running it later is safe; it only adds what is missing.)
3. **Project Settings → API**: copy the **Project URL** and the **publishable / anon key**.
   (Never use the `service_role` / secret key in the frontend.)
4. **Authentication → Sign In / Providers → Email**: keep **Confirm email** on and set the
   minimum password length to 8.
5. **Authentication → Emails → SMTP Settings**: add a custom SMTP sender (for example
   Resend, Postmark or Amazon SES). **This is required for public sign-ups.** Supabase's
   built-in mailer only sends to your own team's addresses and is heavily rate limited, so
   strangers would never receive their confirmation or password-reset emails.

#### 2. Vercel

1. Push this folder to a GitHub repository.
2. In Vercel: **Add New → Project →** import the repository. The framework is detected as Vite.
3. Under **Environment Variables** add:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_KEY` = your publishable / anon key
4. Click **Deploy** and note the URL (for example `https://plate-log.vercel.app`).

Prefer the command line? Run `npm i -g vercel`, then `vercel` and `vercel --prod` in this folder,
and add the two variables with `vercel env add`.

#### 3. Point Supabase back at the site

**Authentication → URL Configuration**:
- **Site URL**: your Vercel URL.
- **Redirect URLs**: add `https://YOUR-DOMAIN/**`.

The links in confirmation and password-reset emails will now land on your site.

### Local development

```bash
cp .env.example .env.local   # fill in the two values
npm install
npm run dev
```

### Tests

```bash
npm run lint   # undefined names, duplicate keys, unreachable code
npm test       # unit tests for the pure logic in src/lib (Node's built-in test runner)
npm run e2e    # browser tests on phone and desktop sizes, with Supabase faked in the browser
```

### Android

The APKs are built by GitHub Actions (`.github/workflows/android.yml`), which has the Android SDK. They are signed
with the release key in the repo's Actions secrets: `ANDROID_KEYSTORE_B64` (the keystore, base64) and
`ANDROID_KEYSTORE_PASSWORD`. Keep a copy of that keystore somewhere safe: an APK signed with another key can't update
the installed app, and the wrapped app's full-screen mode depends on the key's fingerprint in
`public/.well-known/assetlinks.json`. Without the secrets the workflow still builds and tests the APKs, but releases
nothing. To build one yourself (needs the Android SDK and Java 21):

```bash
npx vite build && npx cap sync android && node android/offline.mjs
(cd android/bundled && ./gradlew assembleLocalRelease assembleOfflineRelease)
(cd android/twa && ./gradlew assembleRelease)
```

`npm run build` runs lint and the unit tests before building, and Vercel deploys with `npm run build`,
so a change that breaks them never goes live. GitHub Actions (`.github/workflows/test.yml`) also runs
the browser tests on every push. They need no secrets: `tests/e2e/fake-supabase.js` answers the app's
auth and database calls in memory.
`tests/e2e/smoke.spec.js` opens every screen and runs the common actions on both sizes, failing on any script
or console error.

**Speed.** Derived numbers (records, intensity, the sessions in order, exercise lookups) are cached and worked out
again only when data changes: every edit goes through `queue()`, which bumps an edit counter. Records use a small
frontier per exercise rather than scanning every weight. The Logbook's List renders 60 sessions at a time. To profile, build
without minifying (`npx vite build --minify false && npx vite preview`) and record a CPU profile on a large account.

## For developers

### Releasing

Every release is tested on **Dev** before it goes live.

1. Work goes to the `dev` branch. Vercel deploys it to the Dev site,
   https://synergym-tracker-log-git-dev-synergym.vercel.app (behind Vercel login). Dev uses the live Supabase project,
   so test with a test account.
2. Lint, the unit tests and the full browser suite pass.
3. The release is tried on Dev, on a phone and a computer.
4. Only then is `main` fast-forwarded to `dev`, and Vercel deploys the live site.

### Code layout

| Path | What's in it |
|---|---|
| `src/main.js` | app state, screens, actions, saving and sync |
| `src/lib/` | logic with no UI: the coach, progress suggestions, plates, bodyweight and weekly summary, data cleaning, export and import, profile mapping, offline storage and sync, error reports and stats |
| `public/sw.js` | the service worker: the offline app shell |
| `src/ui/` | brand and icons, themes, the login splash (`splash.js`), the tier emblems (`badge.js`) and the opening they play (`opening.js`), the figure on Exercises (`bodymap.js`), Home's widgets (`widgets.js`) and their editing (`homeedit.js`), the user guide, and the gestures: the dock's press, slide and hold (`dockdrag.js`) and the menu it opens (`holdmenu.js`), haptics (`haptics.js`) and sounds (`sound.js`), sliding along switches (`segdrag.js`) and dragging on/off ones across (`switchdrag.js`), dialling weight and reps (`dial.js`), holding a stepper (`hold.js`), a live session's slides (`live.js`), swiping rows (`swiperow.js`) and an edited session's sets, and pulling a session down (`setswipe.js`), sliding along a trend (`scrub.js`) and the rubber-band page (`rubber.js`); and Liquid Glass's refraction maps and its rim of light (`glass.js`), and its lenses, on switches (`lens.js`) and on the dock (`docklens.js`) |
| `src/data/` | starter split templates, and the figure's outlines (`figure.js`, from react-native-body-highlighter, MIT) |
| `android/twa/` | the Android app that wraps the live site (Trusted Web Activity); `public/.well-known/assetlinks.json` vouches for its signing key |
| `android/bundled/` | the Android apps with the web app inside (Capacitor, `capacitor.config.json`), in two flavors: `local` (Synergym Local) and `offline` (Synergym Offline: its own package, name and manifest with no INTERNET permission, in `app/src/offline/`); `src/lib/native.js` adapts the page to them |
| `android/offline.mjs` | Synergym Offline's front page at build time: `index.html` with `window.SYNERGYM_OFFLINE` set and a check that it loads nothing from another host |
| `android/icons.sh`, `android/smoke.sh` | the apps' icons from `public/`, and the emulator check (it also checks that Synergym Offline has no INTERNET permission) |
| `.github/workflows/android.yml` | builds the three APKs on every push to `dev` and `main`, opens them on an Android emulator, and on `main` publishes a release for a new version |

### Offline mode (phone app)

In the app installed on a phone's Home Screen, people can use Synergym without an account
(**Use offline without an account** on the login screen) or switch an existing account to offline
(**Settings › Use offline**). Everything is then kept in IndexedDB on the phone (`src/lib/localdb.js`) and
nothing is sent to the server. **Settings › Go online** logs in or creates an account and merges the
phone's data into it (`src/lib/sync.js`: exercises are matched by name, and only what changed offline is
uploaded). The phone's copy is cleared only after every upload has succeeded; a dropped connection, a
rejected record or a closed app leaves it in place and the next attempt picks up again. Offline is limited
to the installed phone app because browsers may clear a website's storage, but not a Home Screen app's.

The service worker (`public/sw.js`) caches the app so it opens without a connection, for everyone.

**Synergym Offline** is this mode with no way online. Its `index.html` sets `window.SYNERGYM_OFFLINE` (`offlineApp()` in
`src/lib/native.js`), and the app then makes no Supabase client and never checks for updates or loads analytics. It
opens straight on a username (3 to 20 letters, numbers or underscores, kept as the profile's `username` and `name`),
and Settings has **On this phone** (username, Back up now and when it last ran) instead of Account. There is nothing
to go online to, share or install. The data is the same as offline mode's, so a backup imports anywhere; importing
one keeps the phone's username. `tests/e2e/offline-app.spec.js` runs it with every outside request blocked.

### User guide

New users get a short tour after setup; the full guide is at **Settings › User guide** (`/guide`), with
phone and desktop versions of each step. The text lives in `src/ui/guide.js`.

### Errors and usage stats

Errors in a signed-in user's browser are saved to `client_errors` (at most 30 an hour per user, kept 30
days, not readable through the API). Read them in the Supabase SQL editor:

```sql
select at, message, path, build from client_errors order by at desc limit 50;
```

Page views go to Vercel Web Analytics (no cookies; ids in addresses are replaced with `:id`). Turn it on
once in the Vercel dashboard: project → Analytics → Enable.

### Coach

<details>
<summary>How the coach decides</summary>

The coach is a set of plain rules over your own log (`src/lib/coach.js`, pure functions with unit tests).
It runs in your browser, needs no extra data, and is worked out again only when finished sessions,
exercises, splits, goals or the date change, so the app stays as quick as before (three years of
four sessions a week takes a few milliseconds). Open it from its card on Home, or the
sidebar on a computer: one sentence says what to do (train, go easy or rest, the main reason, and what to go for),
over a tile for each goal, for the muscles still resting and for the next lighter week. A tile opens the rest in a
popup, and one about your split joins them only when there's something to change. **See the targets** has the day's
weights, reps and sets, with what goes up; on a computer they're on the page. It also shows up where you
train: the targets in a session and a note when they're lighter, next time's target on each exercise page,
and its view of a split on the split's page. It's guidance, not medical advice.

**Settings › Coach** switches it off: the Home card hides (and comes back where it was when switched on),
every coach hint goes, sessions show plain next-set suggestions, and goals are kept (`profiles.coach_on`).

- **Targets.** Strength from a set is estimated with Epley (load × (1 + reps ÷ 30)), using sets of 12 reps
  or fewer. With a rep range in the split (say 8–12) it's double progression: keep the weight and add reps
  until every set reaches the top, then add about 2.5% (at least one plate step) and go back to the bottom;
  under the range twice at a weight drops 5%. Without a range it's the earlier next-set rule.
- **Today: train, go easy or rest.** Rest after more training days in a row than your split plans (2–4
  without a split, by experience) or when the split has a rest day next. Go easy (about 10% lighter, a set
  fewer) when this week's sets are 50% above your usual week (acute:chronic load), when two main lifts are 5%
  under their recent best two sessions running, when yesterday already gave today's muscles 6+ sets, or after
  two weeks away.
- **Resting muscles.** A muscle is ready again the day after a few sets, two days after 6 or more, three after 10 or
  more (`muscleRest`), counted per day over all its lifts. A rule of thumb, not a measurement: it words the page and
  doesn't change the call.
- **Deloads and weeks off.** A lighter week about every 10, 6 or 5 weeks of hard training (beginner,
  intermediate, advanced), counted from the last break of 6+ days or the last lighter week, and straight
  away when half the main lifts stall or two keep falling. A full week off after 16 weeks without a break,
  or when lifts stay stuck after a recent deload. A deload is the lifter's call, one session at a time: when one is due the coach asks
  in a live session (**Deload this session** or **Dismiss**) and nothing changes until they say so. **Make it a deload** in a session's ⋯ menu makes that session a deload (`sessions.deload`), marked **Deload** in the Logbook
  list and calendar, on the session and in an exercise's recent sets. In a deload session every target is about 10% lighter with half the sets. After a lighter week,
  stalls are ignored for two weeks while lifts bounce back. A week off that's due leads today's call (**Week
  off**, a rest day).
- **The split.** Give a split 6–8 weeks. Time to change when, at the rate you actually train, a 4+ day split
  hits major muscles less than once a week, or when half the main lifts have stalled after 8+ weeks outside a
  deload; worth a tweak after 16 weeks with fewer than half still climbing, or if it skips a major muscle.
- **Goals.** A target one-rep max per lift, with an optional deadline. Your current max is the best estimate
  from your last three sessions (or a one-rep max saved in the last 6 weeks), eased off after 3+ weeks away.
  The pace blends your own 12-week trend (a median of pairwise slopes, so one odd day doesn't swing it)
  with typical gains for your level (about 1%, 0.5% or 0.2% a week), capped at twice the typical rate and
  slowing as the months go on. You get a likely date with a fast-to-slow range, milestones every 4 weeks,
  whether the deadline is realistic, and a plan in 4-week blocks (three building weeks, one deload): Build
  (4×6 at 72.5–77.5% of your current max) while the goal is over 10% away, Strength (5×3–4 at 80–85%)
  within 10%, Peak (heavy doubles and singles, then a test) within 3%. That lift's session targets follow
  the block. Goals are stored on the profile (`lift_goals`), so they sync, export and import.

</details>

### Export and import

**Settings › Export JSON** saves a full backup (`src/lib/exporter.js`): a summary (sessions, sets, exercises, splits,
the date range), your profile and settings, the exercise library (with setup notes and a 1RM set by hand), every
session (split and day, deload, notes, warm-ups, sets with reps in reserve, links, tags, cardio) and every split.
Fields that only describe one device are left out, and your login never is in it. **Import JSON** replaces all of the
account's data with a file: it shows what will be deleted and offers to export first, then swaps everything in one
database transaction (`import_replace`), so a failed import changes nothing. Records, estimated maxes and intensity
aren't stored; they're worked out again from the sets. `tests/unit/export.test.js` exports a full account and
imports it back, so a backup can't fall behind the app.

**Export CSV** saves every set as a spreadsheet row, oldest first, with these columns: `date`, `session`, `split`,
`day`, `deload`, `session_min`, `exercise`, `muscle`, `set_type` (warm-up, working or cardio), `set` (W1, W2… for
warm-ups), `weight`, `reps`, `rir` (reps in reserve, 4+ for four or more), `e1rm`, `intensity`, `pr`, `group`
(superset, drop set…), `time_min`, `distance`, `avg_hr`, `kcal`, `effort`, `tags` and `notes` (on a session's first
row). Weight and distance columns carry their units (`weight_kg`, `distance_km`, or lb and mi).

### Data model

<details>
<summary>Tables and columns</summary>

| Table | Holds | Who can see it |
|---|---|---|
| `profiles` | username, name, units, rest timer, bodyweight, experience, goal, theme, muscle groups, home widgets, bodyweight log, active device (one signed-in device per account), deleted splits that sessions still point at (`split_archive`), lift goals (`lift_goals`), whether the coach is on (`coach_on`), the day weeks start on (`week_start`) | owner |
| `exercises` | each user's own exercise list (seeded from `default_exercises`) | owner |
| `sessions` | one row per workout; sets are stored as JSON inside it | owner |
| `splits` | training plans: days, session types, exercises with sets × reps; at most 6 per account (`splits_limit` trigger) | owner |
| `split_shares` | which user a split was shared with | sender and recipient |
| `client_errors` | errors reported by the app | nobody through the API (SQL editor only) |

The functions `share_split`, `unshare_split`, `split_recipients`, `shared_with_me`,
`get_public_split`, `restore_default_exercises`, `delete_account`, `import_replace` and `report_error` handle the
cross-user actions safely.

</details>
