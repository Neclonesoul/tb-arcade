# Game design and tuning

## 01 VOID DROP

The player holds a side to apply acceleration while gates rise past a fixed fall line. Gate centres can shift only within a bounded distance from the prior gap, and the minimum opening remains 26% of logical width. Speed, density and moving gates ramp smoothly.

## 02 REACTOR

An instrument needle bounces through a safe arc. Correct taps tighten the arc and increase irregular drift. A second independently moving instrument is introduced after seven stabilisations; the touched vertical section selects the instrument.

## 03 SIGNAL

Four pads combine symbol and position, so colour and audio are not required. Playback accelerates gently with sequence length. Every fifth sufficiently long transmission is played in reverse and clearly labelled. A response timer supplies the non-input fail condition.

## 04 STACK//01

Only overlap survives placement. Missed excess becomes a lightweight falling fragment. Perfect alignment restores four logical pixels of width and builds a streak. Camera tracking keeps the current placement zone visible.

## 05 LANE/90

Three lanes use discrete tap movement. Each generated hazard row blocks one or two lanes—never all three—so an escape path always exists. Traffic and velocity increase with distance. Road references are restrained visual flavour, not simulation.

## 06 ORBIT

The satellite continually loses radial energy; each tap applies outward thrust. Leaving the safe band causes decay or signal loss. From orbit three, deterministic debris occupies varying radii and moves counter to the player. The model is intentionally readable, not physically literal.

All games use Pointer Events, synth feedback after user input, optional vibration, fixed personal-best storage and the shared pause/retry shell.
