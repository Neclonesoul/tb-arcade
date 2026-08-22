# Games and modes

Classic v1 behaviour remains the regression baseline. Advanced behaviour is selected by a typed injected mode; it does not fork storage, input, Canvas or lifecycle systems.

- **VOID DROP / DAILY DESCENT:** same fair gate generator, fixed seed, 60 seconds, denser openings and a modest speed multiplier.
- **REACTOR / MELTDOWN:** one readable gauge starts under a short protection window. Seeded pressure smoothly increases speed, drift and health drain while narrowing tolerance; second and third gauges activate only after both survival time and successful stabilisations. Rules version `reactor/3` uses a fixed 120 Hz simulation step for ranked reproducibility.
- **SIGNAL / BURST:** rapid short visual transmissions during a fixed 90-second session; score combines completion and remaining response time.
- **STACK//01 / PRECISION:** exactly 25 blocks; deterministic score combines placed blocks, remaining width and perfect placements.
- **LANE/90 / TIME TRIAL:** deterministic traffic and hazards, a 120 km target and higher-is-better time-derived score. Generated rows always leave an escape lane.
- **ORBIT / RENDEZVOUS:** one-thumb thrust remains; the player intersects three seeded target positions inside the safe orbital band.

Every engine receives `GameHost` values for logical dimensions, elapsed simulation time, reduced effects and mode. Effects and persistence remain outside the game object.
