# State Machine

## Forward

```mermaid
%%{init: {"themeCSS": ".edgePaths path:nth-child(n+6), .edgeLabels .edgeLabel:nth-child(n+6) {visibility: hidden}"}}%%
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
  S1 <-.->|"T6: × hike"| S3
  S2 <-.->|"T7: × hike"| S4
  S2 <-.->|"T8: × hike"| S5
  S1 <-.->|"T9: × day"| S2
  S3 <-.->|"T10: × day"| S4
  S3 <-.->|"T11: × day"| S5
  S4 <-.->|"T12: another hike or day"| S5
  linkStyle 0,1,2,3,4 stroke:#2563eb,stroke-width:2px
  linkStyle 5,6,7,8,9,10,11 opacity:0,stroke:transparent,color:transparent

```

## Forward and backward

```mermaid
%%{init: {"themeCSS": ".edgePaths path:nth-child(n+6) {marker-end: none !important}"}}%%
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
  S1 <-.->|"T6: × hike"| S3
  S2 <-.->|"T7: × hike"| S4
  S2 <-.->|"T8: × hike"| S5
  S1 <-.->|"T9: × day"| S2
  S3 <-.->|"T10: × day"| S4
  S3 <-.->|"T11: × day"| S5
  S4 <-.->|"T12: another hike or day"| S5
  linkStyle 0,1,2,3,4 stroke:#2563eb,stroke-width:2px
  linkStyle 5,6,7,8,9,10,11 stroke:#ea580c,stroke-width:2px

```

Blue, solid arrows go forward; orange, dotted ones back.

To keep the states in the same place, both diagrams have the same arrows: the first hides the backward ones (T6 to T12). A change to
one goes in both. The backward ones are written from left to right (`S1 <-.-> S3`), with the head at their right taken off: written the other way
round, they'd put the states in another order.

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

### T6, T7, T8: deselect the hike (S3 → S1, S4 → S2, S5 → S2)

The day stays.

- **T6.explore, T7.explore, T8.explore**: the user closes the hike's card, with ×, its handle, Escape or Back.
- **T6.hikes, T7.hikes, T8.hikes**: the same, in a wide window, where the card is under the list.
- **T6.plan, T7.plan, T8.plan**: the user taps × beside the hike's name.
- Another activity deselects the hike too, in any tab.
- Not in Weather: the hike has no card there.

### T9, T10, T11: deselect the day (S2 → S1, S4 → S3, S5 → S3)

The hike stays.

- **T9.weather, T10.weather, T11.weather**: the user taps the selected day again, or × left of the days.
- **T9.plan, T10.plan, T11.plan**: the user taps the selected day again in the step Day.
- Walter opened again once the day has gone by has no day either.

### T12: another hike or another day (S5 → S4)

The travel is for one hike on one day, so it's asked again, and T5 follows by itself.

- **T12.weather, T12.explore, T12.hikes, T12.plan**: the user picks another hike (as in T3), or in Weather and Plan another
  day (as in T4).
- The travel picked is remembered: back to the same hike and day, it's there again.
