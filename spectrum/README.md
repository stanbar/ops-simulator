# Spectrum

Open `/spectrum/` for void combat or `/spectrum/classic.html` for the original p5.js key ecology. Both are static pages. From the repository root, serve with `python3 -m http.server 8080`. Run combat tests with `node --test spectrum/combat.test.mjs` and Classic tests with `node simulation.test.js`.

## Experiments

- Select **Thinking overload**, replay from zero, and step six beats. The initial field (seed 42) develops Feeling voids. Move the slider back toward Feeling during the run, or replay with a different mix to compare prevention with cleanup.
- Select a ship. Thicker paths have more completed trips. Green paths have yielded damage. Switch Oi/Oe to change its next junction decision without erasing its private history. Switch Single/Double to vary how often it tries the other operation.
- Switch to Di to see the ship's own priority. Switch to De to see the peer vote. The dashed white line shows the committed leg. A new priority can appear before the ship reaches the next junction.
- Replay preserves starting positions and current coin assignments. It does not reenact earlier slider changes. Shuffle changes the seed. The first visit opens ten simulated seconds into a run. The download contains the current arena, private route records and the latest 256 events.

## Model choices

These are playable interpretations of OPS language. Damage, travel rules and timing are adjustable hypotheses. The model makes no claims about real people.

Each free ship contributes two units per beat at its nearest T/F site and nearest S/N site. A site nets both sides together before applying work. Equal work cancels locally. At 36 units of excess the missing letter opens with the entire surplus as HP. Further excess can feed the same void. Once open, it takes actual hits to settle the debt. Every 14 seconds it stuns nearby ships for one beat, becomes visible at any distance, and lets Di respond with its less preferred side.

Each agent rates visible problems by remaining HP, waves, distance and its own function match. Di uses this ranking. De polls its neighbors' independent first choices, excluding itself. The winning destination guides travel when paths tie. De's broad attack still covers every void in range even without a consensus. Di can bank two charges before committing to a letter, then needs four total for a narrow strike. The maximums are 24 HP per strike and 2 HP per pulse per void, halved for the less preferred letter. A change of committed letter forfeits the stack.

All ships move at the same speed. Junctions connect in both directions. Each ship observes only its own damage on each completed trip. Reuse ranks by mean damage per trip, favoring a known route on a tie. Search ranks by fewest trips. The current goal breaks remaining ties. For each five legs, Single Observers favor their preferred operation four times and Double Observers three. This schedule imposes the bias. Whether repeating or searching pays off depends on local activity, other agents and timing. Changing preferences keeps the current leg and all learned routes. The model does not simulate full function or Animal stacks.
