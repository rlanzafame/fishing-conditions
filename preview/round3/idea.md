# Fishing Conditions app

browser based app written in javascript and published on github pages

## What is it?

the idea is to get information from a variety of sources to determine when good days for fishing may be based on things like: tide levels, tide timing, safe ocean conditions (in a boat or at the beach), time of year for certain species based on habit and fishing regulations, domoic acid/red tide sitautions (general timeing and emergency orders).

## Who is it for, and when would they use it?

myself, my family and friends. for people interested in checking conditions on their phones when doing fun outdoor activities

## What should the first version do?

get data from open sources and present it in a user friendly way. easy to find the info you need for the site you are interested and the time frame you are interested in. we need to work out the format of the information and how to display it. we will have to go through a number of design iterations, so using github pages for drafts and comparisons will be key.

i want the first version to be able to answer the following:
- i want to go fishing for crab on ocean beach. i wonder what the tide is like that day
- i want to dig for horseneck clams in bodega, i need a tide below 0.0 ft, what days would be suitable? it needs to be during sunlight hours. especially for this one we can work on a visual tool for viewing times, etc.
- to collect mussels the tide needs to be below X feet (I'll get that info later). evaluate suitable days (with sunlight). 
- i want to go fishing somewhere in a boat. are the conditions (weather and waves) acceptable?

for all coastal type trips, if available, check if the surf forecast is dangerous. perhaps at a later time we can take into consideration whether the orientation of the beach relative to the surf may make a location more favorable



## What information or data does it need?

- sunrise, sunset, civil, nautical, astronomical twilight hours
- tide level
- tide timing
- current direction and magnitude (and timing, related to tide)
- weather predictions, especially noaa marine forecasts which include weather and wave conditions
- a bit of information about past weather and future weather (local, regional); not too involved, just general stuff that is easy to access
- reliable and trustworthy assessments of the conditions that are based on assessing all of the available info above together

locations to start with:
- bodega inner harbor
- ocean beach 
- rodeo beach
- muir beach
- stinson beach
- that spot ne of the entrance to tomales bay
- ability to easily add sites

## Examples I like (or don't)



## Limits (devices, cost, privacy, time)

designed primarily for mobile view (iphone). can use on a desktop but not priority. when we review things can you make sure it is easy for me to evaluate the mobile version on my laptop browser?

## Not now

## Questions and things I'm unsure about

eventually we will want to have a robust way to not only evaluate the conditions for a specific activity, but perhaps also determine an ideal activity based on the conditions. let's wait on that part though. For now here are some thoughts to illustrate the complexity of what i am talking about.

There are a variety of different activities that may happen at different sites, i'm thinking we will want to track that a bit too 

fishing from shore:
- surf perch
- dungeness crab
- poke poling
- mussels
- clams (several species with different methods)
- other

fishing methods from boat:
- pole
- poke pole

fishing methods from boat:
- pole (anchored)
- cast net
- pots
- troll

etc etc