# Scores

How Walter picks Plan's **suggested hikes**, and works out the score **Panorama**, behind them and the sort **Best views** in Hikes. How the lists look and
behave is in the user-experience skill (`.claude/skills/user-experience/finding.md`).

## Suggested in Plan

What Plan's first step, Where, suggests (`web/src/ui/suggest/whereTo.ts`), three at most, whatever the day: weather, snow and closures come with the day, in Plan's Day and
Check. Only outings of 1 to 6 hours, never a connecting path or what's planned already, in this order:

1. The favourites.
2. Up to 50 km from the start station, in a straight line, the best views first (Panorama, below); then the others, the nearest first. Without a start station the best
   views of all. A ride or a ski trail has no views: the nearest first.
3. Those likely under snow at this time of the year: with their highest point over 1200 m from November to April, over 2000 m in May and June. Winter trails, snowshoe and
   ski trails always are in season. A favourite goes here too.

No two of one route, and 25 km apart as long as there are enough.

## Panorama, 0 to 100

How good the views along a hike are, whatever the day: the sort Best views, and `views` above. Worked out beforehand by
`just panorama` (`data/viewpoint/panorama.py`) into the bundle's `panorama.json`.

The view is rated from 0 to 1 about every 500 m along the way: how far one sees (40%), the peaks in sight (30%), and how high the spot
stands over the ground around (30%; `view_part` in `data/viewpoint/score.py`). Then:

```
panorama = 50 × average of all the points + 50 × average of the best fifth of them
```

So a long walk through a valley to a great spot scores in between. The ground is taken as bare: woods and houses in the
way aren't known. The viewpoints' own score is in [data/viewpoint/README.md](../data/viewpoint/README.md).
