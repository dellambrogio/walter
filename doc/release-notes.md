# Release notes

What's new in Walter for the people using it, newest first. The version is `web/package.json`'s, shown in
About; a new version that changes what this browser keeps also brings a store migration
(`web/src/storage/migrations/`).

## Unreleased

- **No more trains home before you've finished:** **Plan** could take a slow connection there and a way back that left while you were still hiking. It now takes the connection that gets you there first, and a way back after the hike.

## 1.9.0 (2 Jan 2027)

- **One button to the next step:** a hike, ride or ski trail says **Choose a day**, or **Plan for Sun 3 Jan** once you've picked one, and then goes straight to the trains.
- **Your hike in Weather:** the one you've selected shows there with its weather that day, and a button on to its plan.
- **Your hike in Where:** in **Plan**, **Where** has the hike you've selected first, over the suggestions.

## 1.8.0 (1 Jan 2027)

- **One selected hike:** the hike, ride or ski trail you tap is the one in **Plan**, in every tab. Until now Plan kept the one before, until **Plan this hike**. Closing its card deselects it.
- **Your trains are remembered:** go back to a hike you looked at before, on the same day, and the connections you picked are there again.
- **Weather starts with the day:** without one picked, **The next days** stays until you tap a day, and then the map is yours.
- **The day you picked is kept** when you reload or come back, also before you've chosen a hike.

## 1.7.0 (1 Jan 2027)

- **A clearer name in Cross-country skiing:** the routes' switch in **More layers**, **Activity details** is **Cross-country skiing trails** (Ski trails until now).
- **Closures at hand:** **Closures & detours** in Hiking and **Closures** in Cycling are on the first page of **Layers**.
- **A clearer name in Winter hiking:** in **More layers**, **Activity details**, the routes' switch is **Winter hiking and snowshoe trails** (Winter trails until now), beside **Snowshoe routes** and **Ski routes**.
- **Slopes over 30°** is now in **More layers** in Winter hiking too, as in Hiking.
- **Warnings and restrictions** is the new name of Closures and restrictions in **More layers**: steep slopes, wildlife areas and guardian dogs.
- **Fewer layers that don't help:** Swiss Parks are only in Hiking now, and wildlife areas only in Hiking and Winter hiking.
- **Winter hiking starts without the hiking trails:** most of them aren't cleared in winter. **Trails** in **Layers** shows them. If you've used Winter hiking before, your layers stay as they were.
- **Rental and sharing:** a new group in **Layers**, **More layers**, in place of Getting around, with car sharing, bike rental in Cycling and ski rental in Cross-country skiing.
- **Fewer switches in More layers:** the groups **On the way** and **Where to stay** take the place of Food and rest and Places to sleep. **Huts** has the Swiss Alpine Club's and the others, **Hotels and guest houses** and **Picnic and shelters** are one switch each. On the map each place keeps its sign.
- **Huts in Cycling:** in **Layers**, **More layers**, **Where to stay**.

## 1.6.0 (1 Jan 2027)

- **Snowshoe routes and Ski routes in Winter hiking:** swisstopo's and the Swiss Alpine Club's tours in the mountains, in **Layers**, **More layers**, **Activity details**.
- **Closures and restrictions:** the new name of **Safety and rules** in **Layers**, **More layers**. Its first layers are **Closures & detours** in Hiking, and **Closures** in Cycling, for the cycling and the mountain bike routes, which you can now switch off.
- **Hide the routes on the map:** **Layers**, **More layers**, **Activity details**, the first group, has a switch for the activity's own routes: **Hiking routes**, **Winter trails**, **Cycling routes** or **Ski trails**. They stay in the list, and the one you pick is still drawn.
- **Share the day on a computer** copies the day in words with the link: the hike, its figures, when you leave and are back, and any warning. On a phone it's still a picture with the link.

## 1.5.0 (1 Jan 2027)

- **Explore:** the first tab on a phone, **Map** until now, has a new name.
- **The same order on a computer as on a phone:** the tabs are now **Weather**, **Hikes** and **Plan**.
- **More room for the map in Weather:** the hike you picked stays marked on the map there, without its details over it. They're in **Explore**, on a computer in **Hikes**.
- **The map's layers in Weather too, on a computer:** the **Layers** button is now at the top right of the map there as well, for the base maps, public transport, webcams and the rest.
- **The first visit starts on your region:** after the welcome, the map goes into 3D round your start station, without opening a hike for you. There's always at least one hike, ride or ski trail in view: with none close by, the map shows a wider area. Without a station it shows all of Switzerland.
- **2D or 3D on a hike's card:** once its 3D picture is there, a button in the map's corner changes it to the flat map and back.
- **From the list straight to the plan:** tap a hike in **Hikes** (a ride, a ski trail) and its plan opens at once. Its details are on the **Explore** tab.
- **Plan starts with where to go:** its steps are now **Where**, **Day**, **Travel** and **Go?**. **Go?** has three parts: **Day plan**, the day by the hour with each ride's ticket beside it, to share; **Check**, what speaks for and against the day; and **Weather**, hour by hour while you're out: temperature, rain or snow, sunshine and gusts, with a link to the place's forecast at MeteoSwiss. **Back** and **Next** are always in view (in the last step, **Share the day** in place of Next), and a hike picked in **Where** takes you on to **Day**. **Where** suggests your favourites, then hikes near your start station with the best views; the weather comes with the day, and no day is picked for you (**Usual day** is gone from the settings). A day you tap in **Weather** is the plan's too (tap it again, or **×** beside the days, to deselect it). With no day selected, **Weather** shows the next days at a glance, each with a small weather map of Switzerland. The connections you pick are still there after a reload.
- **Plan takes the hike you have open:** tap a hike in **Explore**, look at the days in **Weather**, and **Plan** opens with that hike and day. A hike already in your plan stays there until you tap **Plan this hike** on another.
- **Your planned hike is always in sight:** it's outlined on the map in every tab, and marked **In your plan** in the list. Changing the activity takes it out of the plan; the day stays.
- **Your hike in the plan's overview:** a picture of it in 3D, or flat with a tap on **2D**, with the day and its weather, in every step, in a third of the screen at most. The bar of the day has the weather's colour: yellow for sun, grey for clouds, blue for rain.
- **Base maps that fit the activity:** **Layers** has three: Light, the National map and Satellite. In Winter hiking and Cross-country skiing the National map has its winter colours. Their pictures all show Lungern and its lake, so you see how each map looks.
- **The 3D pictures on the winter hikes' and ski trails' cards** are on the Light map, as the map itself is at first.
- **Layers starts with what you need most:** Public transport, Webcams, Viewpoints and Lifts come first in every activity, then its own: the slopes over 30° in Winter hiking, bike rental in Cycling, the centres and ski rental in Cross-country skiing. The hiking trails are only in Hiking and Winter hiking now. 3D buildings are in **More layers**, which has new groups, **Safety and rules** first, and only what goes with the activity: no mountain huts in Cycling, car sharing in winter too.
- **How Walter looks, on two pages:** the menu's **Developer** has **User interface**, every card, sheet and button to try, and **Cartography**, every symbol, line and area of the map.
- **Fly along it is closer at hand:** it's the first button on a hike's, a ride's or a ski trail's card, also on a phone's short one, and its plane takes off when the card opens. On a phone, **Add to favourites** is now under **Details**.
- **Weather shows more at first:** the sun, the clouds and the fog are on with the weather's symbols. What you picked there before stays as you left it.

## 1.4.0 (1 Jan 2027)

- **Weather has its own tab:** the map with the weather, sun, fog, snow and wind, in place of the **Conditions** button. The day and the hour are always in view, and the **Layers** button there has the weather's own layers. The other tabs keep the map clear.

## 1.3.4 (1 Jan 2027)

- **Links to Walter show what it is:** a picture, a title and a description when you share the site in a chat, and in search results.

## 1.3.3 (1 Jan 2027)

- **Shadows stop at the map's border:** no more shaded mountains drawn on the empty page around the map.

## 1.3.2 (31 Dec 2026)

- **The sky meets the land in 3D:** no more gap between them at the map's border, and no band of sky at the top when you zoom out.
- **The welcome fits a phone on its side:** its title stays in view, and no message covers its buttons.

## 1.3.1 (31 Dec 2026)

- **On a phone, a tap on the map above an open hike** brings its details back to the short card, instead of closing the hike.
- **The map's border is clean in 3D** when you zoom out: no more vertical stripes under it, nor a white strip along it.
- **Turn off** and **Legend** in Conditions are easier to tap.

## 1.3.0 (31 Dec 2026)

- **The weather stays on the map** when you close **Conditions**: a label at the bottom says what you see and for when. Tap it to open the panel again, or × to turn it off.
- **3D and Conditions have swapped places** at the top right of the map.
- **Escape closes Conditions first**, then the hike behind it.

## 1.2.1 (31 Dec 2026)

- **Searching the rides works again:** in Cycling, the words you type narrow the list.
- **Show on the map** in Plan goes back to the hike or ride every time, also when you have moved the map away.
- **Escape goes back one step** in More layers, the Legend and the menu's pages, instead of closing everything.
- **Clouds end softly** where the forecast does, no longer in a straight line.

## 1.2.0 (31 Dec 2026)

- **One look for everything you share:** a hike, a ride, a ski trail, one of My Hikes or your planned day all send the same kind of picture, with the map, the figures and now the elevation profile.
- **A better first look:** new visitors start on a real hike in 3D, near their station or at one of the country's famous places, instead of all of Switzerland covered in circles.
- **Walter opens near you:** with a start station set, the map starts around it, and the list of hikes with the nearest first.

## 1.1.0 (31 Dec 2026)

- **More at a glance in the lists:** every hike, ride and ski trail shows its time, length, climb, descent, difficulty and about how long the journey from your start station takes.
- **Suggested hikes in Plan look like those in Hikes:** a list or cards with a map, with the day's weather, lowest and highest temperature and snow.
- **Cards with a picture in 3D:** the lists start as cards, and the map on each is replaced by a view of the hike in the mountains, where your device is quick enough for it.
- **On a computer the list stays when you open a hike:** its details slide in below it, and you can drag the bar between them to give either more room.
- **New visitors start in 3D:** the map tilts and the mountains rise once the welcome is closed. **3D** at the top right makes it flat again.
- **Trail closures are easier to read on a phone:** bigger text.
- **Huts, restaurants, hotels and other places** open in a card like the webcams', with their photos, opening hours and links.
- **Old links with weather filters** now say that these filters are no longer there, instead of ignoring them silently.

## 1.0.0 (31 Dec 2026)

- **A new Walter:** made for the phone first, with three tabs: **Map**, **Hikes** and **Plan**. On a computer the list and the plan are in a column beside the map. Your hikes, favourites, start station and settings are still there.
- **Plan your day in four steps:** pick a day and a hike, a ride or a ski trail, then **Travel**, **Check** and **Ready**: the trains there and back, what to watch out for that day, and the whole day at a glance, to share as a picture.
- **Conditions:** weather, sun, clouds, fog, snow, avalanches and shadow on the map, with a day and a time, to find where to go by them.
- **Hikes as a list or as cards:** by canton, your favourites and **My Hikes**, with **New hike** to draw your own.
- **Simpler layers:** the few you need most as tiles, the others behind **More layers**, and a **Legend** for the lines, colours and signs.
- **Not in the new version for now:** activities of your own, and the layers for tree types and vegetation height.

Older versions (0.24.1 and before) are in [release-notes-archive.md](release-notes-archive.md).
