---
tags: [content-pipeline]
status: accepted
review: ai          # ai | wip | done (set by the user: how far you have reviewed it)
related: [terrain-height.md, ground-surfaces.md, tournaments.md, weather.md, freeze-map.md, stances.md]
---
# Course Design and Generation

Note: manually edited, needs review and discussion

The game must have a concept of whether a part of the fairway is considered good or bad.
E.g. You don't want to be blocked by trees or a hill.
To support the game's ability to quickly make decisions, there needs to be some predetermination for what a good outcome is. E.g. a disc deflecting off a tree or threading a tree, when luck is involved, what is a fortunate outcome?
The game should trace paths from the basket to the tee pad and understand the directions that a disc could travel in to get to the basket. That direction is not necessarily straight toward the basket.
E.g. flat C shaped fairway, middle of the C is a pit. You don't want to land in the pit even though from the tee pad the center of the pit is closer to the basket than half of the fairway, because uphill shots play further than flat shots


User's notes:
- Be able to **design** courses and also **generate** them.
- Full generation is a nice-to-have. The immediate goal is to build courses manually.

*(suggestions)*
- Generated courses use the same format as hand-built ones, so they can be opened and tweaked in the editor. (ACCEPTED)
- Course themes driven by conditions: wooded, open field, mountain, lakeside, winter ice bowl. (ACCEPTED)


To begin with, basic map content would include
Buildings and roads/car parks
Asphalt roads or walkways
Gravel roads or walkways (the surface affects groundplay and disc durability)
rivers ponds and lakes/sea
sand
grass
mud
dirt
leafy forest floor
bush
trees

Later and maybe from weather:
ice
snow

## User decisions (session 2)
- Ground serves three purposes: ground play when a disc lands, which throw types are possible (assessed at the start of a turn), and desirability (closeness to the pin plus a clear line relative to adjacent positions, which may be a hyzer line, not only a direct one).
- Whether analysis is stored in the course file or computed on the fly depends on computation cost and accuracy. It is not one size fits all. Path tracing of disc flights will probably be needed. Shot-availability analysis runs at the start of a turn.
- Desirability is used by luck rolls on kicks, by bots, and by the aim UI.
- Update (session 3): when something is calculated is not a requirement. The requirement is that it is calculated at some point and applied correctly in the game. Where and when is an implementation choice.
- Update (session 3): the editor shows the designer the analysis. Desirability is one player-neutral value per position, from distance (uphill counts longer) and the best clear line (straight, hyzer or anhyzer). Shadows behind obstacles come from the line check. Rollaways are rated by comparing value at landing and at rest, once the roll follows the slope.
- Update (session 3): bushes are a separate obstacle that catches, deflects, or lets a disc thread through. Generated courses propose aim regions from connected high-desirability areas. Stances (run-up, step-in, standstill, and later wide stance and kneeling) are in `stances.md`.
