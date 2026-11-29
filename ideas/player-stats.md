---
tags: [design-principle]
status: accepted
review: ai          # ai | wip | done (set by the user: how far you have reviewed it)
related: [skill-feedback.md, character-stats.md, luck.md, skill-scoring.md, disc-loss-and-economy.md]
---
# Player stats

User's notes:
- to show progressions and provide some way to analyze how the player is doing there should be a stats page
- There are 3 views
  - The game should have a main menu where you can select a character you're playing with, and upon selecting a character there should be a landing page that has a brief summary of the stats or progression
  - clicking on that summary should reveal the full stats page with all the details defaulting to showing all time stats
  - there is a way to drill in to stats that are time series (which the majority of stats will be time series, including player level and various skill levels)
- the game should record stats about the players performance, skill and progression including (in priority order for what matters most to the game)
  1. normal sport stats: c2 putt ratio, c1 putt ratio, fairway hits, career earnings etc...
  2. number of birdies eagles bogies pars...
  3. disc (and gear?) accounting discs won, discs lost... and number of times a disc has been successfully retrieved
  4. number of times a shot has been decided by luck vs skill (some special graphic for this since it's a core mechanic)
  - number of water skips or special ground play that is unlocked by skills (this is a general thing that every time a skill is determined to have affected a shot it is counted)
  - basically count anything that builds up a skill (and using a skill improves that skill) so shot types

To reduce storage requirements timeseries data should be condensed over time. Anything over 7 days is condensed to a calendar date and holds no time information
