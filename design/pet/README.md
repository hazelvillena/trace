# Rascal's look (design/pet)

Rascal's body, face, moods and motion, defined once in [rascal.json](rascal.json) and drawn by one renderer for both the browser preview and the board (ADR 0008).

```
rascal.json        the form: shapes, palette, glow, eyes, expressions, looks per state, mood, motion
src/render.ts      soft body (smooth-union shapes, blurred edges, gradient, jelly highlight), eye sprites
src/motion.ts      deliberate actions: look, crouch, go, land, press the wall, rest; eyes follow its attention
src/form.ts        types, palette colours, mood → look
preview/           the browser preview (npm run pet)
scripts/assets.ts  renders frames and sprites for the firmware (npm run pet:assets)
```

```bash
npm run pet          # http://localhost:5180: hold to talk, try states, faces and moods
npm run pet:assets   # regenerate the board's images after changing rascal.json
```

## Principles

- **Soft, not a robot.** No hard edges: shapes melt together and fade out, light through jelly.
- **Just eyes.** No nose or mouth: crisp, outlined eyes carry every expression.
- **Colour lives in the palette.** The eyes name palette entries, so one palette change recolours Rascal. Later the palette (and more of the form) will come from Rascal's traits, procedurally.
- **Cheap on the board.** Everything costly is pre-rendered; the board only swaps frames, tints, fades, and moves small sprites.
