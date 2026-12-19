# Round 2: What, Where, When

Status: approved (18 December 2026)

## Answers

- **Crab waves:** <3 ft best, 3–5 OK, >5 no, as wave height near the beach **before breaking**. Say so in the details and documentation, with the difference from surf height. Official warnings still override.
- **Crab wind:** 0–8 kn good, 8–12 OK, over 12 poor, over 15 not worth it. With waves of 3–5 ft, good wind counts only as OK.
- **Crab tide:** 1.5 hours before to 1.5 hours after high tide. Either high works; the higher one is probably better.
- **Crab in the dark:** daylight first; dark windows shown with a moon icon and ranked lower.
- **Crab places:** about 15–20 beaches and public piers, Salmon Creek to Half Moon Bay, marked "not checked by you".
- **Tabs:** Home, Highlights, Tides, Sea, Rules.
- **Sorting:** most good things first.
- **Beyond the forecast:** "Good tide" in its own color, with the date the weather forecast starts.
- **2 to 7 days ahead:** "Good so far", with an "early forecast" label. This settles Q13.
- **Distance:** straight line, plus a Directions link.
- **GitHub:** labels `user-what`, `user-where`, `user-when`, `user-warning`, `user-general` approved, but Claude's token may not create them (403). The user has to.
- **feedback.md** stays public.
- **Overnight:** work on `round2`, push as it goes, no merging.

Source: `feedback.md` and the chat of 18 December. Branch `round2`, built on `round1`. Nothing is merged.

## The idea

Every trip has three variables: **What**, **Where**, **When**. Usually two are known and the app helps find the third.

- **Select:** tap a variable to choose its value.
- **Evaluate:** drag a variable to the center to see which of its values are good for the other two. Each result has a "Select" button that sets it on the home page.

## Build order

1. **Crab from shore, all locations, by date.** The example asked for first: a list and a grid of places against days.
2. **Data sheets** behind it: one small file per activity (limits, tide window, season, gear, sources) and per place. A first draft, not a standard.
3. **New home page:** the circle, the three current values, the answer for that combination, then general information (warnings, seasons, sun and moon, your location).
4. **Six variable pages.**
5. **Bottom tabs**, reworked.
6. **Shared warnings**, with icons that open and link to the source.
7. **Fixes to the current pages.**
8. **Suggest a change** links to GitHub issues.

## Pages

| | Select | Evaluate |
|---|---|---|
| **What** | List of activities with season and key facts; open one for its full data sheet and a "suggest a change" link | Only what stands out for this place and these dates. A short or empty list is fine |
| **Where** | Line map (land, water, dots) or list, north to south, by county, counties fold | Ranked list first, map second. Icons for tide, surf, wind, rules, warnings; tap to dig down |
| **When** | Quick buttons (1 day, 3 days, week, 2 weeks), shift, grow, shrink; or a calendar with start and end, or length and start | Day, week, month and list. Months scroll without a break. Hold and swipe to select a range. Days past the forecast look different |

Dragging is hard to discover and impossible for some people, so tapping the center also works: "Find the best: What, Where, When".

## No rating system

Places and days are sorted by plain rules, in this order, and the reasons are always shown:

1. Not allowed or dangerous: at the bottom, with the reason.
2. Daylight before dark.
3. How many things are good, then how many are OK (tide, surf, wind).
4. How many usable hours.
5. Distance, if known.

There is no score to explain, and nothing is hidden behind a number.

## Suitability, safety and certainty are separate

Today one word mixes all three. Round 2 splits them:

- **Suitability:** Good, OK, Poor. From the activity's data sheet.
- **Safety:** warning icons. A serious one (high surf, gale, closure) still overrides a Good.
- **Certainty:** how far the forecast reaches. Three stages, shown on every day: **official forecast** (about 2 days for surf), **early forecast** (about a week), **tide only** (beyond). A good tide far ahead says "Good tide", with the date when the weather forecast starts.

## Warnings: one shared kind of thing

| Type | Examples | Source |
|---|---|---|
| Danger | High surf, small craft, gale, tsunami, coastal flood | National Weather Service |
| Water hazard | Long swell with sudden sets, outgoing tide at a bar, strong current | Worked out by the app |
| Closure or health | Shellfish quarantine, domoic acid, season closed, protected area | CDFW, CDPH |
| Information gap | Source not reachable, old forecast, rules not checked lately | The app |

Each has an icon, a short name, where and when it applies, one line of explanation and a link to the source. Same look everywhere: icon, tap to open, tap again for the source.

## Bottom tabs

What, Where and When live on the home page, so the tabs show data *around* your choice instead of repeating it:

- **Home**
- **Highlights:** what stands out, good and bad, over your dates, for all places and activities. Plain sentences, such as "Lowest daylight tide this month: Bodega, Tuesday".
- **Tides:** your place and dates marked, with the weeks around them and other places to compare.
- **Sea:** surf, offshore waves, wind and current for all places over your dates. The boat check is here.
- **Rules:** seasons, gear, health notices, with the date checked.

## Fixes to current pages

- Boat icon: a skiff with an outboard, one color like the others.
- Caution and notes at the top can be folded. Tapping a warning opens its source.
- Crab from the beach: surf above tide.
- Boat page: no health rules.
- From an activity, a button for the calendar.

## Distance from you

The phone's location or a tap on the line map, kept only on the phone. Straight-line miles, and a "Directions" link that opens the phone's map app for real driving time. Free driving-distance services exist, but the one tried did not answer, is a demo without guarantees, and would receive the user's location.

## Suggesting changes

Links open a new GitHub issue, already filled in with the page and item. People need a GitHub account. Labels are added automatically only once issue forms are on `main`, so that part waits for a merge.

## Decisions made along the way

- Daylight counts when at least one hour of the 3-hour crab window is light.
- "Official" means within two days and, on a beach, covered by the official surf forecast. Later days are "early".
- Comparing places looks at up to 31 days, Highlights at 14.
- Crab from a harbor pier: waves are shown as "Sheltered" and not judged.
- Several serious warnings (high surf, beach hazard, gale, any "Warning") turn a day into "Danger". Others are shown but do not.
- Tomales Bay always carries a warning that the mouth is not included.
- The round 1 home screens are gone from this branch; they are still in the `round1` preview.
- Cold start with live data: comparing the 18 crab places took 20 s once and 4 s with data already loaded. Rows appear as they arrive.

## Left for later

- A full data standard for species and methods.
- Driving distance inside the app.
- User accounts. All personal data stays on the phone.
