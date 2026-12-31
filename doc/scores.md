# Scores

How Walter works out its two scores: **Best for this day**, which picks Plan's suggested hikes, and **Panorama**, behind the sort **Best views** in Hikes. How the lists look and
behave is in the user-experience skill (`.claude/skills/user-experience/finding.md`).

## Best for this day

How well a hike suits the day picked in Plan, before a hike is chosen (in Cycling and Cross-country skiing a ride or a ski trail, with their own limits in
`web/src/ui/suggest/outing.ts`). Hikes has no sort by the day. The code is
`web/src/ui/search/bestForDay.ts`: `dayFit` gives the warning and the score, `compareFit` the order.

### The order

The score only decides between hikes that are equal in all that comes before it:

1. The connecting paths go last.
2. By warning: none, then Take care, then Not advised.
3. Hikes with something that couldn't be checked go after those without.
4. The highest score first.

| Warning from | Take care | Not advised |
|---|---|---|
| Snow on the way (not for winter trails) | from 10 cm | from 30 cm |
| Closures | a detour, or closed with a detour; any closure for a winter trail | trail closed |
| Avalanche danger | level 3 | level 4 or 5 |
| End of the hike | less than 60 min before sunset | after sunset |

The limits are those of Plan's Check (`web/src/ui/route/dayCheck.ts`, `avalancheOnWay.ts`).

The end is a rough one, as the timetable can't be asked for a thousand hikes: departure + 30 min + the straight line at
50 km/h + hiking time + lunch. Without a start station the hike starts at 9:00.

### The score, 0 to 100

```
score = 40 × weather + 25 × views × weather + 20 × near + 15 × long
```

Each part goes from 0 to 1:

| Part | How |
|---|---|
| `weather` | 0 when wet or snowing; else 0.3 dry, 0.55 partly sunny, 0.8 sunny, plus up to 0.2 for the sunshine (all of it from 10 h). In fog or under low cloud at most 0.2. No forecast: 0.5 |
| `views` | the panorama score / 70, at most 1. Not known: 0.5 |
| `near` | from 1 at 0 km down to 0 at 150 km, in a straight line from the start station. Distance not known: 0 |
| `long` | hiking time / 1 h, at most 1: only walks under an hour lose points |

The views are multiplied by the weather, as they count only as far as one can see them: the weather bears on 65 of the
100 points.

**Example**: sunny with 5 h of sunshine, a panorama score of 56, 30 km away, 4 h long.

- `weather` = 0.8 + 0.2 × 5/10 = 0.9
- `views` = 56/70 = 0.8
- `near` = 1 − 30/150 = 0.8
- `long` = 1
- score = 40 × 0.9 + 25 × 0.8 × 0.9 + 20 × 0.8 + 15 × 1 = 36 + 18 + 16 + 15 = **85**

### Which ones are suggested

Three at most (`web/src/ui/suggest/pickHikes.ts`), in the order above:

- Only outings of 1 to 6 hours, never a connecting path or a trail reported closed; those reported open first.
- Only good ones: no warning, and not wet, snowing or in fog. Without any, two of the others, under a warning.
- No two of one route, and 25 km apart as long as there are enough.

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
