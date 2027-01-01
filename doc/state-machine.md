# State Machine

```mermaid

flowchart LR
  S1["S1<br>Where?<br>When?<br>How?"]
  S3["S3<br>Where✓<br>When?<br>How?"]
  S2["S2<br>Where?<br>When✓<br>How?"]
  S4["S4<br>Where✓<br>When✓<br>How?"]
  S5["S5<br>Where✓<br>When✓<br>How✓"]
  S1 -->|"T2<br>- Weather<br>- Explore<br>- Hikes<br>- Plan"| S3
  S1 -->|"T1<br>- Weather<br>- Plan"| S2
  S3 -->|"T4<br>- Weather<br>- Plan"| S4
  S2 -->|"T3<br>- Weather<br>- Explore<br>- Hikes<br>- Plan"| S4
  S4 -->|"T5<br>- Plan"| S5

```

**Where✓ means that a hike is selected**: there is only one, the same in every tab, and tapping another one replaces it.

## Transitions

What the user does in each tab. "Hike" is also a ride or a ski trail, by the activity.

### T1: pick a day (S1 → S2)

- **T1.weather**: the user opens Weather, which shows The next days, and taps a day.
- **T1.plan**: the user opens Plan, taps the step Day (or Next) without picking a hike, and taps a day, or one in the
  calendar under Another day.

### T2: pick a hike (S1 → S3)

- **T2.weather**: the user opens Weather, closes The next days without picking a day, and taps a hike on the map, which
  then shows today's weather.
- **T2.explore**: the user taps a hike on the map.
- **T2.hikes**: the user taps a hike in the list.
- **T2.plan**: the user taps one of the suggested hikes in the step Where.

### T3: pick a hike, with a day already selected (S2 → S4)

- **T3.weather**: the user taps a hike on the map, under the weather of the selected day.
- **T3.explore**: as T2.explore.
- **T3.hikes**: as T2.hikes.
- **T3.plan**: as T2.plan.

### T4: pick a day, with a hike already selected (S3 → S4)

- **T4.weather**: as T1.weather. The hike stays marked on the map.
- **T4.plan**: the user taps a day in the step Day, each with the weather at the hike, or one in the calendar under
  Another day.

### T5: set the travel (S4 → S5)

- **T5.plan**: nothing to do: Walter takes a connection there and back by itself. In the step Travel the user can tap
  another one, or go without public transport. Without a start station, the user sets one first, or goes without public
  transport.
