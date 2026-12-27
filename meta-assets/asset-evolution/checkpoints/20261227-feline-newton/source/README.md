# Astra Worlds 2026 · FELINE NAVIDAD

**You are the Christmas tree. Newton the cat wants your ornaments.** Dodge him, shake him off, lure him away with a flashlight. Lose all three glass baubles and the tree goes down. Plays in the browser, on desktop and on a phone.

<p align="center">
  <a href="https://danyiimp.github.io/astra-worlds-2026-feline-navidad/"><b>▶ PLAY IN YOUR BROWSER</b></a>
</p>

<p align="center">
  <a href="demo/feline-navidad-walkthrough.mp4"><img src="docs/preview.gif" alt="FELINE NAVIDAD: preview" width="320"></a>
  <br><sub>Preview. <a href="demo/feline-navidad-walkthrough.mp4">Full walkthrough (MP4, vertical, about a minute)</a></sub>
</p>

> Made for the OpenAI **GPT-6.3 Astra Worlds** challenge («You can just build worlds»). Directed by [@danyiimp](https://github.com/danyiimp); written, modelled, animated, scored and tested by **GPT-6.3 Astra** running in Codex (persistent mode) over four review rounds. No downloaded models, textures or audio: everything is generated code.

Sibling project: [Kowloon Walled City 1989](https://github.com/danyiimp/astra-worlds-2026-kowloon-1989) ([play](https://danyiimp.github.io/astra-worlds-2026-kowloon-1989/r3/)).

## How to play

Survive Newton's 18 attacks over three nights and keep at least one of the three glass ornaments. Lose the last one and you get **Game over**. Try again with the button, Enter or R. It is meant to be hard to clear on the first try.

**Dodge.** Move the tree away from Newton while he is in the air. The tree answers at any moment, not only when an arrow appears. Hints are shown on the first two attacks only. Start too early and he re-aims. What counts is where the branch is when he arrives.

**Shake him off.** When he grabs on, change direction fast along one axis: up, down, up. It takes 3 quick moves in the first wave, 4 in the second and 5 in the third, plus one more if he grabs again right after you shook him off. Single taps, repeating one direction and holding a key do nothing. A failed shake costs an ornament, and so can thrashing the tree around at random.

**Distract.** Hold the flashlight while he is crouching to jump. It needs time to recharge. On the last jump you can still lure him into the red box.

| | Desktop | Mobile |
|---|---|---|
| Dodge | drag the mouse, ← → or A D | swipe sideways anywhere |
| Shake him off | drag up and down, or alternate ↑ ↓ (W S) | swipe up and down, fast |
| Flashlight | F, or hold and drag the spot | hold and drag, or tap the flashlight button |
| Restart | Enter or R | Try again button |

No Spacebar anywhere. On a phone there is an optional **Pause → Shake phone** switch (off by default) that lets you shake the device itself. It needs a secure page and may ask for sensor permission. Swipes work without it. A gamepad works too.

Three endings: **Silent Night** (the tree makes it to midnight), **Boxing Day** (the cat prefers the box) and **Game over**. Sound may need one click or tap to start.

## Screenshots

<table>
<tr>
<td width="33%"><img src="docs/screens/01-game-over.jpg"><br><sub>Game over</sub></td>
<td width="33%"><img src="docs/screens/02-free-dodge.jpg"><br><sub>Dodge, no arrow needed</sub></td>
<td width="33%"><img src="docs/screens/03-five-strokes.jpg"><br><sub>Five strokes off the wardrobe jump</sub></td>
</tr>
<tr>
<td><img src="docs/screens/04-shaken-off.jpg"><br><sub>Newton flies off</sub></td>
<td><img src="docs/screens/05-mobile-six-strokes.jpg" height="300"><br><sub>Six strokes on a phone</sub></td>
<td><img src="docs/screens/06-mobile-silent-night.jpg" height="300"><br><sub>Silent Night</sub></td>
</tr>
</table>

## How it was built

- **Engine:** [Three.js](https://threejs.org) 0.187, TypeScript for the game rules ([`src/rules.ts`](src/rules.ts)), Vite 8. All artwork, geometry and sound are generated at runtime.
- **A tree made of springs.** Six spring-driven sections; branches, lights, the star and the hooks follow the bend and twist, so a dodge, a landing and a shake-off move the same body.
- **Glass.** Ornaments use clearcoat with a room environment captured by a Three.js `CubeCamera` and filtered through `PMREMGenerator`, baked at startup and again after a graphics-context restore.
- **All sound is synthesized in code.** Live Web Audio in [`src/sound.js`](src/sound.js): oscillators, filtered noise, the beat of the three nights. The walkthrough audio is the game's own sound, rendered and muxed with ffmpeg. (The sibling project also uses macOS `say` for its street voices.)
- **Mobile first.** Swipes, a flashlight and no keyboard.
- Round notes: [docs/PROGRESS.md](docs/PROGRESS.md).

## How it was tested

- 85 scripted playthroughs at a fixed 1/120 s step: all 15 exact solutions won, all 70 wrong, late or idle ones lost. These are scenarios, not measured player odds.
- Chrome (Playwright) at four screen sizes, including touch-only runs in portrait and landscape.
- iPhone 17 Simulator (iOS 26.5, WKWebView): free dodge, three alternating gestures, defeat and a second game.
- The walkthrough was recorded with the game's studio mode (controlled time step, close-ups, some slow motion, edit cuts between attacks).

## Run it locally

```bash
npm ci
npm run dev        # http://127.0.0.1:5187
# or
npm run build && npm run preview   # http://127.0.0.1:4187
```

Needs a browser with WebGL 2.

## License

[MIT](LICENSE) © 2026 Daniil Malai. Fonts: Fraunces and Nunito Sans under the SIL Open Font License (see `public/licenses`).
