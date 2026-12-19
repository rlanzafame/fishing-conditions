# Fishing Conditions: research

Done 18 December 2026. **Tested** = fetched and checked that day. **Read** = taken from a page or search result and not checked further. "Browser OK" means the source lets a web page read it directly (CORS).

## Main findings

1. **The idea works as a static web page.** Tides, weather, waves, surf, alerts and currents can all be read directly from a phone browser, free and without keys.
2. **The real water level has run above the predicted tide all year**, by about 0.5 to 0.8 ft recently. This matters for "below 0.0 ft" trips (section 2).
3. **Rules and health warnings change too often to write into the app by hand.** CDFW changed the crab trap rules on the day of this research.
4. **The Weather Service's small craft advisory is too lenient to use alone for a 15 ft open skiff.** The app needs its own lower limits.

## 1. The first version's four questions

| Question | Can it be answered? | With what |
|---|---|---|
| Tide at Ocean Beach on a day | Yes, years ahead | NOAA tide station 9414275 |
| Daylight lows below 0.0 ft at Bodega | Yes, years ahead | Station 9415625 plus calculated sunrise and sunset |
| The same for mussels with another limit | Yes | Same, adjustable limit |
| Boat conditions | About 5 to 7 days ahead | NWS marine forecast, alerts, currents |
| Dangerous surf | About 2 days as surf height, 5 to 7 as offshore waves | NWS surf zone forecast, alerts |

### Daylight low tides in 2027 (tested)

Number of low tides between sunrise and sunset, by month:

| Station | Limit (predicted) | J | F | M | A | M | J | J | A | S | O | N | D | Year |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Bodega Harbor entrance | below 0.0 ft | 9 | 12 | 8 | 11 | 12 | 11 | 8 | 3 | 1 | 4 | 5 | 7 | 91 |
| | below −0.5 ft | 4 | 4 | 1 | 5 | 8 | 8 | 4 | 2 | 0 | 1 | 3 | 5 | 45 |
| | below −1.0 ft | 3 | 2 | 0 | 0 | 4 | 4 | 3 | 1 | 0 | 0 | 0 | 0 | 17 |
| Tomales Bay entrance | below 0.0 ft | 7 | 10 | 12 | 15 | 15 | 13 | 11 | 4 | 1 | 2 | 4 | 6 | 100 |
| | below −0.5 ft | 3 | 4 | 2 | 8 | 11 | 10 | 5 | 3 | 0 | 0 | 2 | 4 | 52 |
| | below −1.0 ft | 2 | 2 | 0 | 0 | 4 | 5 | 4 | 2 | 0 | 0 | 0 | 0 | 19 |

August to October is poor, so the finder must be able to look months ahead.

## 2. Predicted tide and real water level (tested)

Measured minus predicted water level, in feet:

| Period | San Francisco, median (5–95%) | Point Reyes, median (5–95%) |
|---|---|---|
| Dec 2025 | 0.20 (−0.11 to 1.13) | 0.24 (−0.03 to 1.13) |
| Jan 2026 | 0.33 (0.00 to 0.91) | 0.30 (−0.15 to 0.96) |
| Apr 2026 | 0.49 (0.22 to 0.90) | 0.55 (0.27 to 1.04) |
| Jun 2026 | 0.50 (0.31 to 0.72) | 0.55 (0.32 to 0.81) |
| Sep 2026 | 0.58 (0.35 to 0.76) | 0.61 (0.42 to 0.77) |
| 15–18 Dec 2026 | 0.81 (0.64 to 0.95) | 0.73 (0.59 to 0.92) |

- CDFW describes a marine heatwave and an extremely strong El Niño this season, which fits raised water levels. That cause is an inference.
- The NWS coastal flood message of 17 December expects San Francisco **high** tides 2.0 to 2.8 ft above normal on 22–25 December.
- Example: Bodega's predicted low on 22 December is −1.3 ft. With today's offset it would be about −0.5 ft, and higher if the storm surge arrives.
- Half a foot halves the number of qualifying days (91 → 45 at Bodega).
- Caution: a limit learned from tide tables ("I need below 0.0") is already a *predicted* number. The app should show both values and not silently swap one for the other.
- **Adding the recent difference works** (tested on 15 months of hourly data, September 2025 to November 2026, at both gauges). Method: the last 30 days' average difference, plus the last day's departure from it, fading over about 4 days.

| Days ahead | Typical error, tide table alone | Typical error, adjusted | 90% of errors within |
|---|---|---|---|
| 1 | 0.6 ft | 0.2 ft | 0.3 ft |
| 7 | 0.6 ft | 0.3 ft | 0.45 ft |
| 30 | 0.6 ft | 0.3 ft | 0.55 ft |
| 60 | 0.65 ft | 0.4 ft | 0.7 ft |
| 120 | not recorded | 0.4 ft | 0.7 ft |
| 180 | not recorded | 0.45 ft | 0.75 ft |
| 240 | not recorded | 0.5 ft | 0.9 ft |

- So months ahead, a low that only just clears the limit can't be called likely. Example: at Lawson's Landing in May 2027 the best predicted low is −1.3 ft, or about −0.4 ft with today's offset, so no day is "likely" below 0.0 and 11 are "possible".
- That period had unusually high water, so the gain may be smaller in a normal year.
- There are no water level gauges at Bodega or Tomales Bay. Point Reyes is nearest (38 km and 27 km).

## 3. Places

| Place | Tide station | Distance | Notes |
|---|---|---|---|
| Bodega inner harbor | 9415625 Bodega Harbor entrance | 2.8 km | Lows inside the harbor may be later than at the entrance; no inner station |
| Lawson's Landing | 9415469 Tomales Bay entrance | 1.0 km | |
| Stinson Beach | 9414958 Bolinas Lagoon | 3.1 km | **Don't use it:** it is inside the lagoon, with a much smaller tide. Use 9414275 |
| Muir Beach | 9414275 Ocean Beach, outer coast | 10.9 km | Point Bonita (9414906, 6.2 km) is closer, inside the Gate approach |
| Rodeo Beach | 9414275 Ocean Beach, outer coast | 6.6 km | Point Bonita is 1.7 km |
| Ocean Beach | 9414275 Ocean Beach, outer coast | 1.7 km | |

- All are subordinate stations (except Bolinas): NOAA gives only highs and lows. Filling the curve with a cosine matched NOAA's 6-minute curve at San Francisco to 0.05 ft typical, 0.17 ft worst (tested, January 2027).
- **NOAA has no current predictions for Bodega or Tomales Bay.** Near the Golden Gate there are many. At the Tomales mouth the app can only say "ebb" or "flood" from the tide.
- **Protected areas nearby** (CDFW map service, tested, browser OK): Bodega Head SMR and SMCA, Estero Americano, Estero de San Antonio, Duxbury Reef SMCA, several at Point Reyes. Mussel places must be checked against these.

## 4. Data sources

| Source | Gives | Browser OK | Reach |
|---|---|---|---|
| NOAA CO-OPS tides | Highs and lows; a whole year in one 70 KB request | Yes, tested | Years |
| NOAA CO-OPS water level | Measured level, for the offset | Yes, tested | Now |
| NOAA CO-OPS currents | Golden Gate and bar | Yes, tested | Years |
| NWS grid forecast (api.weather.gov) | Wind, gusts, wave height and period, swell, fog, hazards | Yes, tested | 5–7 days; visibility 1 day |
| NWS marine text (CWF) | Forecaster's words, per zone | Yes, tested | 5 days |
| NWS surf zone text (SRF) | Surf height by beach direction, for Sonoma/Marin and SF/San Mateo | Yes, tested | 2 days |
| NWS alerts | High surf, small craft, gale, beach hazards | Yes, tested | Current |
| Open-Meteo weather and marine | Backup forecast, past weather | Yes, tested | 10 days. Free for non-commercial use, with credit |
| NDBC buoys 46013, 46026, 46214, 46237 | Measured waves and wind | **No** | Now |
| CDFW rules and health pages | Crab and other notices | **No** | |
| CDPH shellfish map | Advisory status by county | Not checked; readable by script | |

Traps found:
- NWS grid wave values read **0** inside Tomales Bay. That means "not modelled", not "flat".
- NWS points on a beach can fall in a marine zone or a land zone. Store the grid point for each place by hand.
- The **CDPH map lists every county in every layer.** The real status is in the map's own layer visibility and filter. Reading the layers directly would show a warning everywhere.
- The CDFW regional map page still shows **2022** rockfish dates. An official page is not always a current one.

Buoys and health notices need a small scheduled job on GitHub that saves a copy with the site. The `tides` project already does this for another source. GitHub's schedule is often late, so the app must show the age of every copy.

## 5. Rules and health, as of 18 December 2026

**A snapshot for design only. Check the official pages before fishing.**

- **Dungeness crab, our area (Fishing Zone 3):** open 7 November 2026 to 30 June 2027. Limit 10, minimum 5¾ in. None may be taken in San Francisco or San Pablo bays. [CDFW summary, 29 Oct](https://nrm.dfg.ca.gov/FileHandler.ashx?DocumentID=195690)
- **Crab traps:** not allowed until 2 January 2027, 8:01 am. Hoop nets and crab snares are allowed now. [CDFW, 18 Dec](https://wildlife.ca.gov/News/Archive/recreational-crab-trap-restrictions-lifting-jan-2-commercial-dungeness-crab-fishery-to-open-jan-5-in-a-portion-of-central-california)
- **Domoic acid in crab:** the recreational closure is on the Humboldt coast, not here. Testing is still going on for the commercial season in Zone 3. [CDFW health page](https://wildlife.ca.gov/Fishing/Ocean/Health-Advisories)
- **Clams:** may only be dug from half an hour before sunrise to half an hour after sunset, by hand tools. So the daylight rule is also the law. [CDFW rules, 29.20](https://wildlife.ca.gov/Fishing/Ocean/Regulations/Sport-Fishing/Invertebrate-Fishing-Regs)
- **Horseneck (gaper) clams:** 10, and the first ones dug must be kept whatever their size or condition. Read in search results only; text dated 2024–25. [Section 29.25](https://regulations.justia.com/states/california/title-14/division-1/subdivision-1/chapter-4/article-1/invertebrates/section-29-25)
- **Mussels:** the yearly statewide quarantine runs from 1 May to 31 October. The bag limit was **not confirmed**.
- **Shellfish warnings:** Marin was lifted on 21 May and Sonoma on 11 June 2026. No active warning was found for Marin, Sonoma or San Francisco. [CDPH](https://www.cdph.ca.gov/Programs/OPA/Pages/Shellfish-Advisories.aspx), phone line (800) 553-4133

### Second check: where each rule applies (19 December 2026, read)

Rules are now in `data/rules.json` with the area they cover. What was found, and what is still open:

- **Crab traps go by fishing zone.** The [declaration of 18 December](https://nrm.dfg.ca.gov/FileHandler.ashx?DocumentID=249589&inline) lifts the ban in zones 1 to 5 (Oregon border to Point Conception) on 2 January 2027 at 08:01. The next review is expected in mid-January and can change one zone only. Zones ([CDFW](https://wildlife.ca.gov/Conservation/Marine/Whale-Safe-Fisheries)): 1 to Cape Mendocino 40°10′; 2 to the Sonoma/Mendocino line 38°46.125′; **3 to Pigeon Point 37°11′, with all 22 places in the app**; 4 to Lopez Point 36°; 5 to Point Conception 34°27′; 6 south of it.
- **Crab season:** to 30 June south of the Sonoma/Mendocino line, to 30 July north of it. Dungeness may not be taken in San Francisco and San Pablo bays at all. The domoic acid closure is only in Humboldt.
- **Bag limits confirmed:** mussels 10 pounds in the shell, both species together ([29.55](https://www.law.cornell.edu/regulations/california/14-CCR-29.55)); gaper clams 10, all dug ones kept until the limit, with other limits in Humboldt Bay and Elkhorn Slough ([29.25](https://www.law.cornell.edu/regulations/california/14-CCR-29.25)). Read in Cornell Law School's copy of the state regulations; the mussel limit also on CDFW's region page.
- **Shellfish warnings go by county** ([CDPH](https://www.cdph.ca.gov/Programs/OPA/Pages/Shellfish-Advisories.aspx)): lifted in Marin 21 May, San Mateo 26 May, Sonoma 11 June 2026; nothing listed for San Francisco.
- **Protected areas** ([section 632](https://www.law.cornell.edu/regulations/california/14-CCR-632)): nothing may be taken in the Bodega Head, Point Reyes, Estero de Limantour and Montara reserves. Drakes Beach is inside the Point Reyes reserve. In the Bodega Head, Point Reyes and Pillar Point conservation areas Dungeness crab is allowed **by trap**; snares and hoop nets are not in the list. Duxbury Reef: no crab, clams or mussels.
- **Night closures** ([Golden Gate compendium, 30 December 2025](https://www.nps.gov/goga/learn/management/superintendents-compendium.htm)): Muir, Stinson and China Beach and Fort Funston are closed to everyone from 1 hour after sunset to 06:00. At Baker Beach and the north end of Ocean Beach only the parking lots close. The state beaches (Montara, Half Moon Bay 08:00 to sunset; Pacifica "closes at sundown") and Doran (07:00 to sunset) post hours without saying whether the beach itself closes, so the app only warns there.
- **Pacifica Pier:** its end collapsed on 25 November 2026; streets and parking near Sharp Park Beach were closed afterwards. No news about reopening was found ([city page](https://www.cityofpacifica.org/departments/public-works/field-services/pacifica-pier)).
- **Not found:** hours at Salmon Creek, Dillon Beach, the Point Reyes beaches (only parking lots, closed 00:00 to 06:00) and the Pillar Point pier; a rule on crab or mussels at Muir Beach; whether the Drakes Beach seal closure is active now.

## 6. Tide limits for activities (read)

- **Horseneck clams:** guides agree on minus tides, arriving about 2 hours before the low.
- **Mussels:** one [Santa Cruz guide](https://lookout.co/mussels-guide-to-foraging-for-mussels-santa-cruz-county/) says up to about +0.5 ft is enough. Used as the starting value until the user gives theirs. Surf matters more than tide for safety on rocks.

## 7. Boat safety

- [NWS Monterey criteria](https://www.weather.gov/media/mtr/pdf/Product_Criteria_NWS_Monterey_Nov_2014.pdf) (2014, read): a small craft advisory needs wind of 21–33 kt, or seas of 15 ft, or waves whose period in seconds is no more than their height in feet (over 5 ft). The San Francisco Bar has its own warning at 10 ft. A day can be far too rough for a 15 ft open skiff with no advisory.
- **Tomales Bay mouth:** the bar has caused many deaths, including boats from Lawson's Landing. Swell meeting an outgoing tide breaks on the bar. [State boating guide](https://demo2.parks.ca.gov/pages/28702/files/TomalesBay.pdf), [NPS](https://www.nps.gov/pore/learn/news/newsreleases_20050531_vierradrowning.htm)
- **No official green/yellow/red chart for a 15 ft open boat was found.** Published numbers that come closest (manuals read directly):

| Source | Extra caution | Cancel |
|---|---|---|
| [Cal Poly boating manual](https://content-calpoly-edu.s3.amazonaws.com/marine/1/images/Marine_Ops/Pier_Guidelines/CCMS_boating_manual.pdf) | Wind over 15 kt | Wind over 15 kt and wind chop over 2 ft |
| [UC Santa Barbara manual, 2024](https://www.marineops.ucsb.edu/sites/default/files/2024-12/UCSB%20EEMB%20Small%20Boating%20Safety%20Manual_0.pdf) (boats up to 40 ft) | Wind over 15 kt | Wind over 20 kt and wind chop over 3 ft |

- These are for trained crews, often in larger boats. The skiff limits take the stricter one and use either wind or chop alone as red, not both together.
- The green-amber-red idea itself is used by NOAA's small boat program, as a scoring method without wind or wave numbers.

## 8. Existing apps (read from store listings only)

Fishing Points, TidesPro, Nautide, Tides Planner and others show tides, weather and fishing ratings. None of the listings described searching for daylight lows under a chosen limit, combining that with closures, or a check for a particular boat. That combination is the reason to build this. The apps were not tried.

## 9. What can be reused

| From | What |
|---|---|
| `tides` | NOAA fetching with caching and retries, tide series, Pacific time handling, moon phase, scheduled data copy, all with tests |
| `current` | NOAA current handling, station lists, landing page habit, browser checks at true phone size |
| Skills | `new-pages-repo` (branch previews), `marine-data-probe`, `dataviz`, phone checks from `map-dashboard-ui` |

## Added while building: waves at the beach

Tested 18 December 2026 on the saved storm.

- The NWS grid cell at Ocean Beach gave 7 to 8 ft of waves while the official surf forecast said 15 to 20 ft. Cells at the shore are not usable for surf.
- A deep-water cell (MTR/76,106) with the Komar and Gaughan (1973) breaking-wave formula gave about 17 ft for both days; official: 15 to 20 ft and 12 to 16 ft.
- This is one storm and two days. The formula ignores beach direction, shelter and sandbars.

## Surf forecast sources

Checked 18 December 2026.

| Source | What it gives | Can the app read it? | Decision |
|---|---|---|---|
| [CDIP MOP model](https://cdip.ucsd.edu/m/documents/models.html), UC San Diego | Wave height, period and direction at points 10 to 15 m deep, about every 100 m of coast, every 3 hours, about a week ahead. Two versions (European and NOAA input), plus a version fed by buoys, hourly | Yes, from a browser. Files say "may be redistributed and used without restriction" | **Used** |
| [NWS surf zone forecast](https://forecast.weather.gov/product.php?site=MTR&issuedby=MTR&product=SRF) | Official surf range by the way beaches face, about two days | Yes | **Used** |
| NWS coastal marine forecast | Offshore seas, period, wind waves, warnings, forecaster's text | Yes | **Used**, shown for shore and boat |
| [Open-Meteo marine](https://open-meteo.com/en/docs/marine-weather-api) | Offshore waves from several global models. Their page: "Accuracy at coastal areas is limited" | Yes, with credit | Spare: adds little to the above |
| [NWS NWPS model](https://nomads.ncep.noaa.gov/pub/data/nccf/com/nwps/prod/) | Near-shore waves; files named for rip current chance and wave run-up exist for this office | Not from a browser; large files. Contents not opened | Later, with a scheduled job |
| [Surfline](https://www.surfline.com/) | Spot forecasts | No: it refuses automated reading (403). Terms could not be read | Not used |
| [surf-forecast.com](https://www.surf-forecast.com/) | Spot forecasts, 16 days | Not from a browser. [Terms](https://www.surf-forecast.com/pages/terms) bar framing and allow links to the home page only | Not used |

**Test of the beach model.** The buoy-fed version, turned into breaking height (undo the growth up to the model depth, then Komar and Gaughan), against the first official daytime forecast of each day, April 2025 to December 2026. "Match" means the daytime median was inside the official range, give or take 1 ft.

| Beach (point tested) | Official number | Days | Match | Model ÷ middle of official range |
|---|---|---|---|---|
| Ocean Beach (SF029) | west or northwest | 625 | 96% | 1.02 |
| Rodeo (MA049) | west or northwest | 625 | 85% | 0.87 |
| Muir (MA082) | south or southwest | 282 | 89% | 1.08 |
| Stinson (MA122) | south or southwest | 282 | 89% | 1.07 |

On days the model stayed at 4 ft or less, the official forecast never went over 7 ft, but it often went over 4.

Limits of this test:
- The official number is itself a forecast, not a measurement at the beach.
- It tests the buoy-fed version. How good the model is several days ahead was not tested.
- The app uses neighbouring points for Rodeo, Muir and Stinson (MA048, MA078, MA123), closer to the beach. The points at Bodega Harbor (SN032) and the Tomales mouth (MA537) were not tested.
- The model leaves out local wind waves, and nothing on its page covers the currents at the Golden Gate or the bars.

### Keeping forecasts to measure them (from 19 December 2026)

`.github/workflows/wave-log.yml` keeps the beach model's forecast every day for 90 days, once it is on `main`. `scripts/wave-log.mjs check` compares them with the buoy-fed model. First try, with the forecasts of 18 and 19 December and only their first day: typical error 9% (European model) and 15% (NOAA model), both too low. That is one storm, 76 hours over 19 beaches; it says nothing yet about 3 to 7 days ahead. Look again in mid-January 2027.

## Loading speed (tested 19 December 2026)

Comparing all 18 crab places, all sources live, from a computer: 3.5 s and 1.8 s before, 1.9 s after. The slowest source in the first run was the tide table (1.4 s on average), which now comes with the app (`data/tides.json`, to the end of 2028, equal to NOAA's answers). The 20 s seen once did not come back, so its cause is not known. One hanging request could hold a page for 78 s (three tries of 25 s); now a second request starts after 6 s and everything ends after 25 s. A scheduled copy of the forecasts is not needed for now.

## Round 2: crab from shore (18 December 2026)

**Read in official pages**

- CDFW, [San Francisco region](https://wildlife.ca.gov/Fishing/Ocean/Regulations/Fishing-Map/san-francisco) (updated December 18, 2026): Dungeness crab open November 7, 2026 to June 30, 2027. Limit 10, at least 5¾ inches. No crab traps until 8:01 am on January 2, 2027; hoop nets and snares allowed.
- CDFW, San Francisco Bay page: Dungeness crab may not be taken in San Francisco Bay, east of the Golden Gate Bridge. So Fort Baker, Torpedo Wharf and Fort Point are left out.
- Protected areas ([14 CCR 632](https://www.law.cornell.edu/regulations/california/14-CCR-632), unofficial copy): nothing may be taken in state marine reserves. Drakes Beach touches the Point Reyes reserve and is shown as not allowed. Limantour and Montara are about 0.3 km from a reserve.

**Not confirmed:** Pacifica Pier closure (crabbingzone.com and Wikipedia, not the city), the Pillar Point protected area rules, access, parking and fees at every place.

**Which wave height?** The limits (under 3 ft good, 3 to 5 OK, over 5 no) are heights before breaking, in 10 to 15 m of water. Share of days from November to June, by the calmest daytime hour:

| Beach | under 3 ft | 3–5 ft | over 5 ft |
|---|---|---|---|
| Ocean Beach | 12% | 47% | 41% |
| Rodeo | 30% | 49% | 21% |
| Muir | 68% | 25% | 7% |
| Stinson | 68% | 26% | 6% |
| Bodega, south side | 54% | 37% | 9% |

As breaking height, Ocean Beach would never be under 3 ft in the season and over 5 ft on 87% of days.

**Line map:** US Census 2023 county outlines and CDFW protected areas (ds582), simplified to 34 KB. Not for navigation.
