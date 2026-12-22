# Offline Kit

Make an emergency kit for your own home: what to do in a power cut, flood or fire, where to meet, who to ring, first aid, a stock check and a local map. It all works on your phone with no signal and no internet. UK only.

There is no account and nothing to install on a computer.

## Make a kit

1. Open the web address you were sent and choose **Make your kit**. A laptop is easiest. Allow about 20 minutes.
2. Answer what you can. Anything you skip becomes a blank you can fill in later.
3. Press **Draw my map**.
4. On the **Ask Claude** page, copy the question, paste it into your own [Claude](https://claude.ai), and paste the answer back. This finds your hospitals, radio stations, flood spots and local numbers.
5. Download your kit file and open it in the app on each phone. The last page shows you how.

Want to look first? Choose **Look at a made-up family's kit**.

## What happens to your answers

- They stay in your browser, and in the kit file you download. This site has no server to send them to.
- To draw the map, your browser asks these services about the places you list: postcodes.io, OpenFreeMap, OSRM and, in England, the Environment Agency. They get postcodes, place names and map positions. They don't get names, phone numbers or health details.
- The question for Claude has your town and the first part of your postcode in it, and nothing else about you except whether you have a pet.
- **The kit file isn't locked.** It has your address, numbers and health details in it. Never put it on GitHub, a public link or a group chat.

## Your own copy (optional)

You don't need GitHub to make a kit. If you'd like a copy that nobody else can change:

1. Sign in to GitHub, open this project's page and press **Fork**, then **Create fork**.
2. In your new copy, open **Settings**, then **Pages**. Under **Branch** choose `main` and `/ (root)`, then **Save**.
3. After a few minutes the page shows your own web address. Use that one.

## Please read

This is a household planning aid, not official advice. First aid follows Resuscitation Council UK 2025, NHS and PDSA guidance, checked in November and December 2026, and is a reminder for people who have had some training. Facts found by Claude can be wrong: check the important numbers yourself. In an emergency, call 999.

## For anyone changing the code

Edit the files in `src/`, or `index.html` for the app itself, then run `python3 build.py`. That rebuilds `make.html` and `sw.js`. `sample.html` is a finished kit, so it only changes if you replace it.

## Credits

Maps © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, via [OpenFreeMap](https://openfreemap.org) and © [OpenMapTiles](https://www.openmaptiles.org/). Flood zones © Environment Agency, Open Government Licence. Postcodes: [postcodes.io](https://postcodes.io), containing OS, Royal Mail and ONS data. Routes: [OSRM](https://project-osrm.org). Towns: [GeoNames](https://www.geonames.org), CC BY 4.0. Coastline: Natural Earth. Typeface: Atkinson Hyperlegible Next, SIL Open Font License. Plant photos are from Wikimedia Commons, and each is credited on the Foraging page.
