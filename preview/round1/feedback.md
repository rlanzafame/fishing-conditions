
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
- when, evaluate: this is about identifying days with suitable conditions. we'll need a way to indicate where forecast data is no longer available. views in day, week, month. list view wouldbe handy too because more data could be shown. if small areas, just colors and small icons. clicking gives more info; this is what distinguishes it from the more simple select mode for when. can allow "select" in this mode with a simple button in day mode and hold then swipe over a range in week and month mode. make sure the months scroll up/down so it's continuous.

for the other pages with icons at bottom, the thing that distinguishes them is that they can consider more than the single value of the other two varialbes selected on the home page. so it would show highlights of good or bad things (species, weather, etc). im not really sure, so think on this and make a proposal. i'm wondering if we need to invent a rating system for things, but i really don't want to do that.

in general, someone can request something be added to the website with an issue, tagged with "user xxxx" for different types, depending on the page from which it came

identify any warnings with icons. icons expand or open a window when clicked. clicking that new window/expansion would lead to the source data, just like other places in the app

i've identified some things like warnings that could be generalized across the app, and we may need to discuss specific things to include in this class. let me know what you think.

here is a solid example that i would like to see sooner rather than later. i want to be able to use the app to evaluate all locations for crab fishing from shore based on dates. mock it up!

crab fishing data: best 1.5 hours before and after the high tide. either high tide is ok, but high high probably better. <3 ft optimal, 3-5 ft ok; >5 not worth it. wind: 0-8 kn, 8-12, >15. reduce with high surf. 

this example illustrates that we need data sheets for species, fishing method, etc....we will have to define a data standard for this at some point, but not now.