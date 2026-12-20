# Cartography: animations

## Why animate

- Ask why the data need to be animated: does the animation convey something that would be difficult or impossible
  in static form? Many animated maps seem made only because "they look cool" (Harrower 2003).

## Disappearance

From Harrower 2003:

- Animated maps change, so readers can miss information ("blink and you miss it"): estimating symbol sizes,
  matching colours to a legend, comparing symbols and reading labels all get harder. Because of the perceptual power
  of motion, readers notice differences in the non-dynamic visual variables less (MacEachren 1995).
- So keep each frame relatively simple, the base map as well as the data: small details are unlikely to be noticed.
- Let the reader watch again (looping), stop and go frame by frame, and change the speed.
- Use "decay" images: important features linger. An event too short to see at the animation's time scale is
  exaggerated in time (the symbol fades slowly), as road widths are exaggerated on static maps.

## Attention

From Harrower 2003:

- Readers new to animated maps don't know where to look. The less intrusive the interface, the more time they spend
  on the content.
- Showing the information in a logical, predefined sequence makes it more likely that readers notice the important
  events.
- Flashing or moving symbols at critical moments rise in the visual hierarchy. Overused, they are annoying and
  impossible to ignore.

## Complexity

From Harrower 2003:

- Effective animated maps are often highly generalized: filter the data, smooth it (for example a running average),
  or aggregate it into two or three classes.
- Many frames with small changes between them, and smoothed data, make change easy to follow.
- Let readers turn data on and off, and change the tempo: slow down for complex change, speed up to blur out noise.
  Changing the tempo is to the temporal scale what zooming is to the spatial scale.
- Animated maps suit patterns and their change better than exact rates. Give exact values on demand, or in linked
  views (charts, tables).

## Confidence and control

From Harrower 2003:

- Readers are less confident of what they learn from animation than from static graphics. A short guided
  introduction (under 30 seconds) to the interface helps.
- Readers become frustrated by, and do poorly with, maps they cannot control. Standard VCR-style controls (play,
  stop) are widely understood. Don't hide important controls: most people won't look for them.
- The time it takes to learn the map should be less than the time it takes to play it (effort-to-reward ratio).
- Test with members of the target audience.

## Transitions

From Battersby and Goldsberry 2010:

- Showing change between scenes needs a transition: a tween, a morph, a fade, a wipe or an abrupt change. The
  transition itself implies something about the nature of the change.
- Congruence: the transition should match the change of the phenomenon. Temporally continuous processes call for
  smooth transitions, which add interpolated values between the known ones.
- Smooth transitions are questionable in many situations, and principles of static map symbolization don't always
  carry over to dynamic maps. Abrupt transitions in unclassed dynamic choropleth maps were wrongly seen as smooth
  (Harrower 2007).
- Smooth transitions may be more effective at cueing readers to notice change (Fabrikant et al. 2008).

## Dynamic variables

- Duration, rate of change and order (DiBiase et al. 1992), extended with display date and frequency (MacEachren
  1995).

## Sources

- Harrower, *Tips for Designing Effective Animated Maps*, Cartographic Perspectives 44, 2003:
  https://cartographicperspectives.org/index.php/journal/article/download/cp44-harrower/pdf/2665.
- Battersby, Goldsberry, *Considerations in Design of Transition Behaviors for Dynamic Thematic Maps*, Cartographic
  Perspectives 65, 2010:
  https://cartographicperspectives.org/index.php/journal/article/download/cp65-battersby-goldsberry/pdf/940.
- The dynamic variables, as summarized in Penn State, GEOG 486, *Animated Maps*:
  https://courses.ems.psu.edu/geog486/node/916.
