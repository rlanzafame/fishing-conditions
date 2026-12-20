# Fishing Conditions: notes for Claude

Find good days for shore and small-boat fishing on the Bodega to San Francisco coast, from tides, daylight, weather, waves and closures. Mockups for discussion; not for navigation. Public repo `rlanzafame/fishing-conditions`, site at https://rlanzafame.github.io/fishing-conditions/.

## Where things are
- `index.html`: the app, the front page of the live site (same as `mockups/app.html`, which the review page uses). `about.html`: project page. Its "Latest build" card is updated on every push; stale cards and links to removed pages are deleted.
- `.github/ISSUE_TEMPLATE/`: forms behind the "Suggest a change" links; they only work from `main`. Field ids `about` and `page` are filled in by `suggest()` in `kit.js`.
- `.github/workflows/pages.yml`: publishes the site (see below). `.github/workflows/test.yml`: runs `npm test`.
- `mockups/review.html`: phone frames side by side. `mockups/app.html`: the app; `?data=live|real|mixed|calm&state=loading|offline|old&trip=what,where,from,to` (a fixed trip that is not remembered; for the review page), screens after `#/`.
- `icons/`: drawn from `src/ui/kraken.js` by `scripts/make-icons.mjs`.
- `src/`: calculations without page code (`verdict.js` decides Good/Caution/No/Not known yet; `tide.js` adds the measured water level; `waves.js` reads the CDIP beach model and compares it with the NWS; `data.js` loads live or sample data; `evaluate.js` gives one answer per place, activity and day, in one shape, and sorts them; `prefs.js` holds which limits users can change or ignore, and puts theirs into an activity: in pages use `tuned(a)` or `evalDay`, never the raw limits). `src/ui/`: `prefs.js` (preferences page), `kit.js` shared parts (trip, warnings, labels, frame), `home.js`, `kraken.js` (the moving drawing on the home page; its tricks are in `kraken-acts.js`), `pick.js` (select), `best.js` (evaluate), `day.js` (day, boat), `tabs.js`, `map.js` (line map from `data/coast.json`), `cal.js`.
- Going back restores a page as it was left (`route()` in `app.js`): scroll for every page; a page with more to remember sets `S.save` and gets it back as `p.kept`.
- `data/`: places, activities and limits, handwritten rules (with the date checked), saved sample forecasts (`scripts/fetch-samples.mjs` refreshes them), tide predictions to the end of 2028 (`tides.json`; `scripts/fetch-tides.mjs`, run once a year).
- Rules by place: `data/rules.json` is the only home of rule texts; each names an `area` (none = all of California). `src/rules.js` puts areas into rules (`prepare`) and filters them (`rulesFor`, `applies`). Rules of one place (`closed`, `hours`, `caution`) are in `places.json`. Never show a rule without its area; crab trap dates go by CDFW fishing zone (the app's places are all in zone 3), shellfish warnings by county.
- `.github/workflows/wave-log.yml` keeps each day's wave forecast as a build artifact (90 days); `scripts/wave-log.mjs check` measures them.
- `research/`: RESEARCH.md (sources, tests), PLAN.md, ROUND2.md and ROUND3.md (decisions), INBOX.md (open questions; managed by `/go`).

## Rules the verdicts must keep
- Missing, old or out-of-range data is never Good. The worst factor decides. A known danger beats missing data. A warning on the better high tide makes the whole day "Danger", even if the other tide is clear (the user's choice).
- Waves in NWS cells at the shore read far too low: use `seaGrid` (deeper water). An estimated surf height never says plain Good ("Good so far" for an early forecast). Crab wave limits are heights BEFORE breaking; mussels and the official surf forecast use breaking height. When the official surf forecast and the beach model differ, the worse one decides.

- Posted hours with `firm` (the beach itself is closed at night) make a trip "Not allowed" unless at least an hour is open; other posted hours only warn. An open tide is preferred over a closed one.
- Something the user ignores keeps its value and gets the grade `skip`; a Good or OK label then names it ("Good, surf ignored"). Official warnings about it are shown but do not count. Closures, storm, flood and tsunami warnings always count; boat limits can be changed but not ignored.
- Suitability (good, OK, poor), safety (warnings) and certainty (official, early, tide only) stay separate. No scores: sort by plain rules and show the reasons.

## Running things (conda env `fishing-conditions-dev`; use the literal paths, they avoid approval prompts)
- Node: `C:/code/miniforge/envs/fishing-conditions-dev/node.exe`
- Manual viewing: `C:/code/miniforge/envs/fishing-conditions-dev/node.exe scripts/serve.mjs`, then http://localhost:8765/
- Unit tests: `C:/code/miniforge/envs/fishing-conditions-dev/node.exe --test`
- Browser checks: `C:/code/miniforge/envs/fishing-conditions-dev/node.exe scripts/smoke.mjs <screenshot folder in the scratchpad>` (a few minutes; look at the screenshots too; `--only=regex` and `--no-live` limit it)
- Keep approval prompts rare: change files with the edit tools, never with `sed -i`, heredocs or scripts written in the shell. Run one plain command per call, starting with the literal path: no variables, no `cd`, no environment settings in front.

## Branches and publishing
- GitHub Pages publishes `main` at the site root and every other branch at `/preview/<branch>/` (slashes in branch names become dashes); `/preview/` lists them with build date and last commit subject. Deleting a branch removes its preview.
- One branch per round of work (`round1`, `round2`, …), stacked when a round builds on the last one. Commit subjects show up in the preview list, so write them plainly.
- Pages must be set to `gh-pages`, `/ (root)`. After changing that setting, an older build can finish last and replace the site (previews give 404); the next push publishes it again.
- Links inside the site must be relative (no leading `/`), or previews will point at the released site.
- Merge to main (fast-forward) only when the user asks. After pushing main, wait until `gh run list --workflow pages.yml` shows main's run completed, then delete merged branches (the workflow repairs a cancelled main run on its next run, but waiting avoids a stale root in between). Never force-push, `reset --hard` or `branch -D`.
- Commit or push only when the user asks or the round's plan says so; run the checks first. Every push updates the "Latest build" card in `about.html`.

## Versions and releases
- `package.json` holds the version (the only place); `CHANGELOG.md` explains major, minor and patch for this app. The Help page shows the version.
- While working, add plain lines under `[Unreleased]` in `CHANGELOG.md`. Just before a merge to main that should be a release: pick the next number, move those lines to `## [x.y.z] - date`, update the links at the end, and change `package.json`.
- `.github/workflows/release.yml` then makes the tag and the GitHub release from that section. Never make or move version tags by hand.

## Working with the user
- Answers are often dictated: interpret homophones.
- `feedback.md` is the user's scratch space. Don't open, act on, or ask about new text in it until the user says to process it; leave it out of commits until then.
- Plain, short UI text; explain specialist terms the first time they appear.
- Personal files never go in the repo: everything in it is published.
