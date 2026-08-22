# Challenges

Daily boundaries are midnight-to-midnight UTC. The six games rotate by day index from 21 August 2026, so every six-day block contains each game exactly once. Mode, seed, rules version and game version are stable values. Seeds use the project’s deterministic hash; ranked game code never calls `Math.random()`.

Players may practise without limit. The best valid result submitted during the active challenge is ranked. Server time decides validity; device time is display and offline-generation input only.

Arcade Six runs Monday-to-Monday UTC. A player sets one best result in every advanced mode. Each game is capped at 1,000 normalised points against versioned targets, producing a maximum of 6,000. Raw incomparable scores are never simply summed.

The stable daily share route is `/challenge/YYYY-MM-DD/`. The Worker rewrites it to the cached static challenge shell; the shell reads the date and launches the matching seeded game.
