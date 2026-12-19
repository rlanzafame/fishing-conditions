# Round 3: go live, Kraken, preferences

Status: approved (19 December 2026); step 1 built. Source: `feedback.md`, "Round 2" (in git history, commit 77f979f).

## Answers

- **Go live:** merge to `main` after step 1 and all checks, without asking again.
- **Ranking:** good, then OK, then poor; daylight before dark; then nearest, from you or the Golden Gate.
- **Ignoring something in preferences:** official warnings stay visible but do not count.

## Step 1: live site

The app already runs on live data in the browser, without a server. Going live means merging to `main` and making the app the front page.

1. The site root opens the app. The project page with the build notes moves to its own address, linked as "About".
2. Default place: Baker Beach.
3. Best Where: the day in front of the time, thin lines between the week and the day, new sort order, a button to the bottom of the list.
4. Home: the circle within reach of the thumb, just above the bottom tabs. Space above it for key information, preferences and documentation (placeholder).
5. Tide chart: easier to slide with a thumb.
6. Issue forms with labels (they only work from `main`).

Known limits, shown in the app: places checked on paper only, rules checked by hand (the app says when that was over 7 days ago), limits are personal, and no server watches the data sources.

## Step 2: look and drill-downs

- Kraken in the center instead of "Evaluate": an original drawing, small, tentacles around the three icons, a poke pole and a bottle. Text: "Drag item to kraken to evaluate options." and "Selections here are used on other pages."
- Favicon and iPhone home screen icon from the same drawing.
- Switch between the high tides of a day. The same control wherever a "best" has alternatives (tide, day or night).
- Sunrise, sunset and moon phase in the open item, as icons; a small pop-up with sun, twilight and moon times wherever they are tapped.
- Tapping the tide opens the Tides tab with a clear "Back to Best Where" button.

## Step 3: preferences

Moderate work. Every "best" page gets its answers from one function, so changed limits update all of them by themselves. Most of the work is the page and making changes visible.

1. Sliders for wind, wave and tide limits per activity, and a switch to ignore one. Changed values are marked, with the original next to them.
2. A gear on every page that uses limits, opening the right part.
3. Ready-made profiles ("I don't care about surf"), and "Reset preferences".
4. "Share preferences": opens a filled-in GitHub issue. Possible, because issue forms can be filled in through the link. It is public and needs a GitHub account. Saving on the phone happens by itself.
5. A wizard, last, because it only asks for settings that must exist first.

Ignoring something is always visible: an answer that leaves out waves says so.

## Later

- Parking cost, crowds and carrying distance per place.
- User-defined ranking rules.
