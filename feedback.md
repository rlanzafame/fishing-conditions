# Feedback

Dump feedback here. Claude will process it. Anyone can commit it. Periodically it will be cleared out.


## Round 2

i don't need to see the feedback in this file once you ingest it. you can commit it once it is processed and i'll keep adding more as we go. you can always retrieve it in the git history if needed.


in parallel we updated gh permissions for the repo token. the idea of issue forms is great, these can be tied to the specific page or context from which the user is sent when giving feedback. you can continue with your plan create the five labels and prepare the issue forms, but adapt the plan based on the feedback in this file.

best days looks great; i love the other tabs. no feedback now.

for best where:
- when opening an item, the daily summary is mixed with teh best day data below it. use thin lines and add the day to clarify. i.e., instead of "7:27 am – 10:27 am, high tide 8:57 am" it should be "Wed, Dec 23 7:27 am – 10:27 am, high tide 8:57 am". if you need to save space use military time and icons for tides. in expanded view, good to add sunrise, sunset, moon phase for reference. use icons. clicking brings up more data
- for this crab view i want to be able to switch between the other high tide of the day. keep an eye out for general things like this: if some of the options for the "best" has alternatives like tides, day/night, etc, we will want user to be able to easily evaluate them 
- clicking the tide data in the expanded mode should jump to the tides page from the app (but be sure to have a back button that is obvious that it goes back to the select place where user was at)
- Ranked view, need to have an arrow, side slider or other way to easily and obviously jump to the bottom of the list


- develop a simple pop up view for astronomical data whenever a sun moon etc is clicked in a drill down case
- comment on how challenging this would be to implement. consider adding a 'user-defined' drill down. sliders to adjust the limits for certain activities (e.g., wind, wave limits). if it auto updates all "best" pages and rating tools, lets put it higher on the priority list. there might also be toggles to ignore this criteria. this could be set in a user preferences page in general (perhaps at start of use) but then any page in the app also provides a way to easily get to modify, depending on what we are looking at. preferences feature should be something where we have buttons to select common profiles to ignore things. for example: "i don't care about surf" would mean ignoring a number of noaa wave and surf predictions. when user modifies preferences from an app defined set, the preferences page makes it visually clear. theree can be a "reset preferences" button but also a "save preferences" button that takes user to a github issue page where the template is autofilled by the app based on preferences data (is that possible?). there could also be a "preferences wizard" that guides user through selecting a bunch of preferences easily.

new home page:
- make default baker beach
- i like the data boxes and love the drill down. e.g., species.
- replace the evaluate circle with some cool icon inspired by the kraken rum kraken. make it a bit ridiculous, with its tentacles moving around the three variables. put a poke pole and a bottle of booze in a couple tentacles. Try to keep it small though, i like the cleanliness of the page. then the text at the bottom reads "Drag item to kraken to evaluate options." to fit on one line. line below says "Selections here are used on other pages."

Create a favicon based on the Kraken too. this would be the icone that is used when saving the app as a home screen web app on an iphone too.

on iphone:
- you didn't put the circle where i asked for it. it's too high to use with my thumb when holding the phone. move it down so that by default when the page is at the top it starts above the bottom page panel. the space between the top of the circle and the top of screen can be reserved for some overview or key info, icon to link to preferences. link to documentation page (put placeholder for that page for now).
- when sliding  slider with thumb on the tide panel is sticky - maybe the window where my finger is observed is too small?

Answers to "What I need from you"
Please create these labels, because my access doesn't allow it: user-what, user-where, user-when, user-warning, user-general. Until then, "Suggest a change" links open an issue without a label.
- Done.
Does the order of crab places look right to you?
- i don't know. for now you can sort by distance from golden gate or user defined location, if available. this would make baker beach the best if conditions didn't play a role elsewhere. if conditions suck at baker, then obviously i would want to see other alternatives. ask me about criteria or ranking if you need to set this up. these criteria would be user-definable on the preferences page.
Which of the crab places do you know, and is anything wrong about them?
- Fine for now. users can use the gh issues to provide this feedback.
Should a crab trip count as daylight if only one of its three hours is light? I assumed yes; a stricter rule would move many early-morning trips down the list.
- yes, that is ok. just needs to be easily understandable what the conditions are when drilling down, which i think it is
- later we will want to provide info about a site like parking cost and ease (times of day play a role due to crowds), if carrying gear to the site is required, etc.

## Round 1

on iphone, mock app, live data:
- icons are ok.
- make boat tab colorless like others. use an icon of a skiff with outbopard instead of sailoat
- caution and related notes at top shouldbe toggle able to collapse. clicking on the warning should take user to the data source
- crab from beach: surf forecast at top, above tide
- boat: no need to have ealth rules for this page, just marine conditions
- when clicking an activity on what do you want to do page, should have option to view calendar

For review page:

i think all of the home pages could be useful. none of them are an ideal home page though. i want you to mock up a new home page. it should have a very easy way to select the what, where and when options (use those for names, not your longer phrases) by clicking on the button and then selecting from a series of boxes with your icons. clicking on the icon goes to each of your pages, respectively. based on the selection of these three things, the other tabs pre-populate with data corresponding to those choices. below the 3 selector area, important general information should be collected, such as coastal warning, surf warnings, status of fishing regulations/seasons, sun and moon. somewhere the user can enter their data (using gps data from phone? also manually selected on the simple line map) so that locations can populate distance from you, across the app. ideally distance driving, but not if it is complicated/expensive to implement.

oh i think i just hit the jackpot idea! most of the time we know two things and want to determine an optimal combination of the third thing. to do this, set up these three icons on a circular pattern. when you click on an icon, it acts as described above. when you drag an icon into the center, where there is a small icon saying "evaluate," this enters an evaluation mode for that variable. it is essentially data visualization to see what is good or bad for the other two variables. each of these pages provides a button or easy way to "select" the condition for that variable that will then be updated on the home screen. this provides an elegant way to evaluate and select and iterate on your fishing activities. let's call these three things "variables" and the two different "modes" the "evaluation" and "select" modes.

based on the above two paragraphs, here are some suggestions for the pages for each variable

- location, select mode: provide a map view to select from. can do a line drawing with simple color shading of land, water, etc, so data loads very quickly. add a toggle to use list view, sorted north to south, grouped by county, collapsable county groups. 
- location, evaluate: again toggle map and list, but by default start with a list that is a ranking of the best sites based on conditions. we'll worry about how to set this up later. each item in the list has icons or number or letters or some combo that easily identifies what is good or bad. nested clicking digs down to the data as described elsewhere. on map view, can start with icons as colored dots. maybe clicking on the dot/site brings up same data seen in list form
- what, select: list of activities/species. each item in list highlights key info like season. clicking it opens smmary of all data for it (with link to provide edits via gh issues).
- what, evaluate: identify if there is any activity with something particularly awesome. for example, locations with great daylight tides for clams, in places identified as good for clams. this will require a fair amount of user-defined info. model is that user defined is to highlight the good things and its ok if there isn't much in the highlight list
- when, select: this needs to be a very easy and intuitive way to select a range of days. provide buttons for easy choices like next 1 day, week, etc. then abiltiy to shift it or grow/shrink. also a calendar select where a specific range can be entered (start, end). or enter period (e.g., 2 weeks) then pick start date
- when, evaluate: this is about identifying days with suitable conditions. we'll need a way to indicate where forecast data is no longer available. views in day, week, month. list view wouldbe handy too because more data could be shown. if small areas, just colors and small icons. clicking gives more info; this is what distinguishes it from the more simple select mode for when. can allow "select" in this mode with a simple button in day mode and hold then swipe over a range in week and month mode. 