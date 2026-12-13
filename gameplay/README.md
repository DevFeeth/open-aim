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
