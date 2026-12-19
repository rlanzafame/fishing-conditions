# Fishing Conditions: plan

Status: approved (18 December 2026)

Background and sources: [RESEARCH.md](RESEARCH.md).

## Proposal

A phone-first web page with two jobs:

1. **Find a day:** "When is the tide low enough, in daylight, at this place?" Works months ahead.
2. **Check a day:** "Is this trip OK?" Works about 5 to 7 days ahead, for shore or boat.

Every answer is **Good**, **Caution**, **No** or **Not known yet**, always with the reasons and the numbers behind it.

- The worst factor decides. A good tide never hides dangerous surf.
- Missing or old data is never shown as Good.
- Beyond the forecast, the app says "tide works, weather not known yet".

**Not in the first version:** suggesting the best activity, how a beach faces the surf, species beyond crab, clams and mussels, accounts, notifications, offline use.

## Starting activities and limits

All limits can be changed in the app.

| Activity | Places | Starting limits |
|---|---|---|
| Crab from shore | Ocean Beach | No tide limit; surf decides. Season and gear status shown |
| Horseneck clams | Bodega inner harbor, Lawson's Landing | Low below 0.0 ft, legal daylight hours |
| Mussels | To be chosen, outside protected areas | Low below +0.5 ft until the user gives a number, daylight, surf decides, quarantine 1 May–31 Oct |
| Boat, 15 ft open aluminum skiff | Ocean off Bodega, Tomales Bay, ocean off SF/Marin | Below |

**Skiff limits.** Wind and chop follow published university boating rules (RESEARCH.md, section 7). Rows marked * are Claude's judgement, for the user to correct.

| | Green | Yellow | Red |
|---|---|---|---|
| Wind | up to 10 kt * | 10–15 kt | over 15 kt |
| Gusts * | up to 15 kt | 15–20 kt | over 20 kt |
| Wind chop | up to 1 ft * | 1–2 ft | over 2 ft |
| Ocean seas * | up to 4 ft | 4–6 ft | over 6 ft |
| Wave period (s) ÷ height (ft) * | 2.5 or more | 1.5–2.5 | under 1.5 |
| Visibility * | over 3 nm | 1–3 nm | under 1 nm |
| NWS marine warning or advisory | | | any |
| Tomales mouth * | | always at least yellow | seas over 4 ft, or over 2 ft on the outgoing tide |

## Setup

- **Repo:** `rlanzafame/fishing-conditions`, already connected, public, empty.
- **Stack:** plain HTML and JavaScript modules, no framework, no build step, like `tides` and `current`.
- **Hosting:** GitHub Pages; main at the root, each branch as its own preview (`new-pages-repo`).
- **Data in the mockups:** real tides live from NOAA. Forecasts from a saved real sample (18 December, a stormy week) plus made-up calm and mixed days, labelled as samples.
- **Later, not in this round:** the scheduled job for buoys and health notices.

### Command-line tools

| Tool | Status | Where |
|---|---|---|
| git, gh, conda, Edge | Installed | System |
| Node.js | Not set up for this project | New conda env `fishing-conditions-dev` |

Nothing is installed globally.

## Mockups, in order

| # | Mockup | Question it answers |
|---|---|---|
| 1 | **Review page:** phone-sized frames side by side on a laptop, with a choice of iPhone sizes and links to open each page alone | Can the user compare designs easily? |
| 2 | **Three home screens:** A, start with the activity; B, start with the place; C, start with a calendar | Which way in feels natural? |
| 3 | **Low tide finder:** limit slider, place, month calendar and list; each day drawn as a strip with daylight, tide and the usable window | Does the picture make good days obvious? |
| 4 | **Day at a place:** tide curve, twilight, weather, surf, rules and health status | Is everything found in a few seconds? |
| 5 | **Boat check:** conditions by the hour against the skiff limits, mouth and bar warnings, the forecaster's own words | Is the verdict believable and clear? |
| 6 | **Add a place:** pick a point, the app suggests the tide station | Is adding a place simple enough? |

Each includes loading, no data, old data and bad-weather states.

## Risks

- **Safety:** people may trust "Good" too much. Reasons, limits and data age are always visible, with links to the official forecast.
- **Water level differs from the prediction:** show both values.
- **Rules go out of date:** show the date checked and an official link; after a set age, show "check this".
- **Inner Bodega Harbor timing:** may lag the entrance station. The user's own experience can give a correction.
- **GitHub's schedule is unreliable:** affects only buoys and notices.

## Open questions

- The mussel tide limit, and which mussel places.
- How much later low tide is inside Bodega Harbor.
- Mussel bag limit (official text still to be confirmed).

## Working alone

**Claude will:** set up the project, build the mockups on branch `round1`, test them at phone size, commit each one, push the branch so the preview updates, and record choices here.

**Claude will stop for:** merging, costs, accounts or keys, anything not agreed below, or a finding that breaks the plan.

## Answers

18 December 2026:

- **Plan approved**, all six mockups.
- **Skiff limits:** use published guidance for green, yellow and red (see the table above).
- **Tide limits:** use observed water levels whenever possible and include them in the predicted level, as in the `tides` project, for clams and mussels.
- **Rules:** short status with the date checked and the official link. It does not change the verdict.
- **Home screen:** mock up all three.
- **GitHub:** push the setup to main once, turn on Pages, push `round1`. No merging.
- **Public:** `idea.md` and `research/` may both be published.
- **Setup:** plain HTML and JavaScript, conda env `fishing-conditions-dev`, tests on every push.

## Decisions made along the way

Round 1, 18 December 2026. All can be changed.

- **Surf beyond the official forecast is estimated** from deep-water waves and period (Komar and Gaughan formula). It can say Caution or No, never Good. So crab and mussels show at best Caution until about two days before.
- **Wave steepness** is ignored once the height alone is over the yellow limit.
- **Today** counts only the hours that are left. A boat trip needs 3 hours of daylight.
- **Tomales Bay** says "Good inside the bay"; the mouth has its own answer, never better than Caution.
- **A low tide is "likely"** only if it clears the limit by more than the typical error for that many days ahead. Otherwise "possible".
- **Muir Beach is an example place for mussels.** Whether taking them there is allowed has not been checked.
- **Stinson Beach, Muir Beach and Rodeo Beach** are set up for crab from the beach, like Ocean Beach.
- **Surf now has two sources:** the official surf forecast (about two days) and the CDIP beach model (about a week). The worse one decides. This replaces most of the estimate above, which stays as the fallback.
- **The beach model alone never says Good.** Its past readings match the official forecast well, but its forecasts several days ahead have not been tested.
- **The model is raised, never lowered,** when wave buoys showed more than it forecast in the last day.
- **Muir and Stinson** use the official number for south and southwest facing beaches, Ocean Beach and Rodeo the highest one.
- **Boat verdicts still come from the NOAA marine forecast.** Waves near the harbor entrance are shown beside it. The Tomales mouth uses the higher of the two.
- **Surfline and surf-forecast.com are not used** (reasons in RESEARCH.md).
