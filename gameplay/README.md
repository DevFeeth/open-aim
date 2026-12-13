# Gameplay data

The game's gameplay tables, as readable JSON. The game still reads them from its own bundle
(`BiMsX6Xn.js`): after editing a file here, write it into both copies of the bundle with

```
node tools/sync-gameplay-data.cjs
```

`npm test` fails if a file here and the bundle disagree, or if a file has a shape the game does not expect.
After an upstream update, `node tools/sync-gameplay-data.cjs --extract` reads the new values back into these files.

| File | What it holds |
| --- | --- |
| `damage.json` | Damage per weapon: distance bands (`startMeters`–`endMeters`) with head/body/legs damage. Past the last band the last one applies. `null` = melee (handled elsewhere) |
| `armor.json` | Player armor: `points`, share of damage it takes (`absorb`), regen shield reserve (`pool`) |
| `recoil.json` | Recoil and spread without a scope, every weapon: `rate`/`adsRate` (shots per second), `error` (spread), `pitch`/`yaw` (recoil), `recovery`, `yawDir` (side switch), `cam` (share of recoil the camera follows) |
| `scoped-recoil.json` | The same, when zoomed with a scope (Operator, Marshal, Outlaw, Tour de Force) |
| `movement-accuracy.json` | Inaccuracy while moving: `move` = one curve per stance, `land` (after a jump), `decay` |
| `movement.json` | Player movement: `base` (acceleration, friction, braking in m/s², top speed 6.75 m/s with the knife; each weapon scales it by its run speed), `state` = multipliers of those per stance (0 walk, 1 run, 2 air, 3 crouch, 4 rope), `jump`, `tag` (slowdown when hit) |
| `run-speed.json` | Run speed per weapon held, in m/s. Only this field of the bundle's weapon table is rewritten: the rest of that table also holds code |

Jump: `launch` (m/s) and `gravity` (m/s²) come from a jump height h = 1.15 m and a jump time t = 0.675 s:
`launch = 4h/t`, `gravity = 8h/t²`. To change the jump, recompute both from a new h and t.

Curves are Unreal curve points `[x, value, interpolation, arriveTangent, leaveTangent]`. In `recoil.json`, x is the
bullet count; in `movement-accuracy.json`, x is the speed as a fraction of the weapon's run speed. `state` lists 7
multipliers, one per stance (index 3 is crouched).
