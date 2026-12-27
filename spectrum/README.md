# Spectrum

Open `/spectrum/` for the ring puzzles, `/spectrum/objective-reality/` for the team management game, `/spectrum/#arena` for autonomous combat or `/spectrum/classic.html` for the original p5.js key ecology. From the repository root, serve with `python3 -m http.server 8080`. Run `node --test spectrum/*.test.mjs spectrum/objective-reality/*.test.mjs` and `node simulation.test.js`.

## Objective Reality

Manage nine players through seven matches against scripted rival teams. Five victories earn the cup. Each match has three situations and you need two successes. The Polish and English versions share one local save. Changing seasons rotates the order of the situations, alternates between two rival plans and starts a fresh player progression.

1. Infer the rival's approach from a quote and the immediate need from evidence. Use Se once to reveal both for one position. Pick three different starters. Ne beats Ni, Ni beats Si and Si beats Ne. A counter earns 4, a draw 1 and a loss −1.
2. At halftime, keep the full lineup, substitute once or go All in. The starter owns the read. The player on the field after halftime owns the action. Ti and Fi score 5 on a matching need and −2 on a miss. Each Te or Fe adds 1 to all three positions and 2 locally for a match. All in adds 2 locally on a match or costs 2 on a miss. The next position around the ring gains 1 if it needs the action used, otherwise it loses 1.
3. Each participant earns 1 XP. At 2 and 4 XP, spend a point before a match to improve reads on counters and draws or actions on matching needs. Results use the training available at kickoff. A friendly lets you change the last lineup while the official score, training and XP stay intact.

The design uses pattern recognition, increasing challenge and safe experimentation from the supplied *A Theory of Fun* slides. A useful playtest is to ask a player to explain a rival's quote, predict who will be hurt by All in, then try a different lineup in a friendly. The league tests enumerate 504 ordered starting trios and six schedule variants. A fixed formation with no substitutions falls short of five wins even with optimal All in choices and a favorable upper bound on training. These are game rules for this mode, separate from the movement model in Arena.

## Play

Clear the ring before running out of moves. A blue Ti or pink Fi strike uses the pilot's stored power on a single void. It pushes one unit of the opposite color clockwise. This can settle a second void, open a new one or amplify a problem. The wrong strike grows its target by one. De always removes one from up to three consecutive positions. Empty centers are legal. Every other pilot action restores two charges, up to four.

This mode compresses the arena into a turn-based spatial puzzle. The ring replaces movement, a directed transfer replaces proximity, and the player chooses the target. Arena and Close-up retain their own rules. Local storage holds personal bests for the eight missions. Hints search the current position. Free play verifies a solution within six moves before offering a layout.

### Design notes

The supplied *A Theory of Fun* slides informed three changes.

- Slides 7–18 describe how patterns get lost in noise or become too familiar. Start with one visible interaction, preview its consequences, and give the player free undo.
- Slides 26–31 describe how a reliable shortcut can exhaust a game. Charge, adjacency and spillover change the value of the same move. The opening mission accepts several optimal starts.
- Slides 34–36 and 49 suggest finding multiple answers within a stable set of rules. The solver checks the player's actual board. It never requires a scripted move sequence.

For a playtest, watch someone try the first three puzzles without coaching. Can they predict where a new void will appear, find the empty-center pulse, and explain why they changed their opening? Track where they stop experimenting or ask for help. Solvability alone cannot establish enjoyment.

## Close-up

Open [Close-up](./#close-up) to compare decisions in a group of three. Switching views preserves the state of both experiments. Everyone stays in reach and only the chosen person acts. One turn is four beats, with no background work, travel or scheduled waves. Undo replays the same choices up to the previous turn.

- Compare **Broken car** with **Leaking pipe**. Both start with 48 HP of practical Thinking work. Max specializes in car repair. Try going all in on both, then repeat with a flexible approach.
- In **Feeling alone**, Max can dismiss Ada's feelings by trying to explain them away. Follow the added work to Ada and Kai. Undo, then listen.
- In **Stranded & upset**, select Ada or the car to direct Max. Ada processes her own frustration before attempting repairs. Kai reaches everyone with four smaller pulses. Either the car or the frustration can be resolved first.

## Arena experiments

- Choose **All-in Ti · Double Observers** and replay. Orange brackets mean an agent is committed to one decider. Red rings move with the people affected. Select one ship and click **Try flexible**, or change the total on the **All in** slider. The starting mix has 8 all-in agents out of 32. Commitment varies independently of personality coins.
- Select **Thinking overload**, replay from zero, and step six beats. The initial field (seed 42) develops Feeling voids. Move the slider back toward Feeling during the run, or replay with a different mix to compare prevention with cleanup.
- Select a ship. Thicker paths have more completed trips. Green paths have yielded damage. Switch Oi/Oe to change its next junction decision without erasing its private history. Switch Single/Double to vary how often it tries the other operation.
- Switch to Di to see the ship's own priority. Switch to De to see the peer vote. The dashed white line shows the committed leg. A new priority can appear before the ship reaches the next junction.
- Replay preserves starting positions and current coin assignments. It does not reenact earlier slider changes. Shuffle changes the seed. The first visit opens ten simulated seconds into a run. The download contains the current arena, private route records and the latest 256 events.

## Model choices

These are playable interpretations of OPS language. Damage, travel rules and timing are adjustable hypotheses. The model makes no claims about real people.

Each free ship contributes two units per beat at its nearest T/F site and nearest S/N site. A site nets both sides together before applying work. Equal work cancels locally. At 36 units of excess the missing letter opens with the entire surplus as HP. Further excess can feed the same void. Once open, it takes actual hits to settle the debt. Every 14 seconds it stuns nearby ships for one beat, becomes visible at any distance, and lets flexible Di respond with its less preferred side. Agents can also address their own needs before a wave.

Each agent rates visible problems by remaining HP, waves, distance and its own function match. Di uses this ranking. De polls its neighbors' independent first choices, excluding itself. The winning destination guides travel when paths tie. De's broad attack still covers every void in range even without a consensus. Di can bank two charges before committing to a letter, then needs four total for a narrow strike. For flexible agents the maximums are 24 HP per strike and 2 HP per pulse per void, halved for the less preferred letter. A change of committed letter forfeits the stack.

### Specialization and personal needs

Both views use the same attack and spillover rules. The arena cycles through four S and four N topics for each missing decider. Each agent has one skill in its preferred domain. A seeded skill index and the exact topic ID decide matches. Oi/Oe only affect movement. No random critical hit roll is involved.

| Response to T/F | Exact specialty | Same letter, other topic | Opposite letter |
| --- | ---: | ---: | ---: |
| All-in Di | −48 | −8 | +8 |
| Flexible Di | −24 | −24 | −12 |
| All-in De | −2 | −2 | +1 |
| Flexible De | −2 | −2 | −1 |

A positive change adds work. A harmful response receives no damage or route credit. The snapshot separates direct additions, spillover and work removed. The original S/N combat rules still apply.

An ST job stays in place. The nearest contributing F agent on the opening beat becomes its requester and gets 24 HP of frustration. Fi prioritizes its own personal need. This pairing is a scenario assumption. Close-up also offers the same repair without frustration.

A backfire adds one quarter of its cost, rounded up, to the nearest bystander inside the wave radius. This excludes the actor and the affected person. One moving F void per person collects additional strain until settled. Its first cause stays attached and later contributions appear in the event stream. A void opened by spillover cannot propagate another hop.

### Movement

All ships move at the same speed. Junctions connect in both directions. Each ship observes only its own damage on each completed trip. Reuse ranks by mean damage per trip, favoring a known route on a tie. Search ranks by fewest trips. The current goal breaks remaining ties. For each five legs, Single Observers favor their preferred operation four times and Double Observers three. This schedule imposes the bias. Whether repeating or searching pays off depends on local activity, other agents and timing. Changing preferences keeps the current leg and all learned routes. The model does not simulate full function or Animal stacks.
