---
tags: [perception, overarching-mechanic]
status: accepted
review: ai          # ai | wip | done (set by the user: how far you have reviewed it)
related: [ground-surfaces.md, gear-chalk-bag.md, course-generation.md, terrain-height.md, skill-feedback.md, freeze-map.md, gear-rain-gear.md, gear-sunglasses.md]
---
# Weather

Wind, rain, and snow influence skill rolls.

Weather effects aren't fully visible to the player until they've leveled up perception.
With lowest perception no information about weather is provided to the player however it still fully affects the game and flight of the disc.
With low perception feedback to the user will just be vague and textual in the game logs at the start of a hole or round even, e.g. "it is windy" how windy? don't know, which way is the wind blowing? don't know
As you level up perception rain and wind or snow or ice on the ground or whatever the effects are become more visible.
At the highest level of perception wind is fully observable with animated lines. Longer faster lines = stronger wind. Enough to be useful, not so much that it is obnoxious.

Rain and snow are affected by wind to help visually portray the effect.

There needs to be an engine that crudely simulates wind. This will use contours of the terrain, and any grouping of objects larger than a certain size can also cause a still zone behind it. So a single tree doesn't shelter from the wind, but a long row of trees can.
There will be a prevailing wind direction, and then adjustments to the wind based on objects and terrain. The top of hills will have stronger wind. Wind can bend around hills and objects. 
Wind is not constant it can start and stop.
The condition sets the min and max wind. There should be a minimum gust time so it's not too erratic.

Lightning can strike trees and discs. If luck is low this will destroy the disc. If luck is high then a tree may fall, hit a disc in mid flight (as long as it is in range) and deflect the disc toward or into the basket.


*(suggestions)*
- **Wind**: direction and strength. Headwind makes discs turn over, tailwind makes them fade more. Gusts add variance.
- **Rain**: grip penalty, less roll, and ground becomes softer (more tombstones).
- **Snow**: discs vanish on landing (find-disc roll), hardly any roll, cold reduces Arm.
- **Heat**: stamina drain.
- **Fog**: Read penalty, targets are harder to see.
