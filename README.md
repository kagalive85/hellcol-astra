# The Ninth Rail

**Circle I · Limbo** is a short, single-player first-person action horror game built for the browser. Your stolen steam train has stopped at Mercy Halt. Find the missing fuse, restore the signal, confront the Stationmaster and keep the dead off the train as you leave.

![The player on the platform beside the train at Mercy Halt](docs/platform.webp)

[Read the design brief](docs/design-brief.md) for the nine-circle campaign proposal and the decisions this prototype tests. This build ends after the escape from Limbo. The [illustrated PDF](docs/The-Ninth-Rail-Design-Brief.pdf) includes a station map, a walkthrough and a field guide.

## Play locally

Use Node.js 22.13+ on the 22.x line or Node 24+, npm and a browser with WebGL 2.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite and choose **Begin Descent**. Hardware acceleration is recommended. If performance is uneven, choose **Settings → Resolution → Low**. For a gentler first trip, choose **Story** difficulty. This game contains sudden sounds, gunfire, screen flashes and skeletal enemies. Reduce motion softens camera movement and muzzle flashes.

### Controls

| Action | Keyboard and mouse |
| --- | --- |
| Move / sprint | W A S D / hold Shift |
| Look | Mouse or arrow keys |
| Fire / aim | Left click or Enter / right click or Z |
| Ring the bell | F |
| Interact with a nearby object | E |
| Reload | R |
| Dodge | Space, with a direction if desired |
| Pause / resume | Escape, or P to pause |

Touch controls appear automatically on touch devices. Turn the device sideways, move with the left stick, swipe to look and tap the right-side buttons. If the browser blocks mouse capture, right-drag to look. The game pauses when the tab loses focus.

### Survive Mercy Halt

- **Ring first, then fire.** The blue spirits are immune until the bell binds them. The porters with glowing orange eyes are always vulnerable.
- **Watch the floor.** The Stationmaster can mark your position. Leave the red seal before the countdown ends. The warning clears when you're safe.
- **Find the locker.** The supply cabinet opposite the carriage exit restores health and shells. Three lost tickets hold short stories you can revisit in the pause menu.
- **Choose a relic.** The silver bell and iron shot each change the closing fight. Keep facing the passenger coach when the train pulls out.

Progress checkpoints last until you end the journey or close the page. Preferences are saved in local storage.

## One-file offline build

Run `npm run offline` after installing the dependencies. Open `offline/The-Ninth-Rail.html` directly in a current browser, or move that one file to another computer. It includes all art, fonts, sound and required license notices.

## Build and verify

```sh
npm run check
npm test
npm run build
npm run preview
```

The build in `dist/` can be served from any static HTTP host, including a subdirectory. The game loads its graphics, fonts and sound from the same origin. No API keys, accounts or backend services are required.

For production-browser tests, install Playwright's Chromium if a compatible system Chromium is unavailable, then run the suite.

```sh
npx playwright install chromium
npm run test:browser
```

The test runner uses `/usr/bin/chromium` when present. Set `CHROMIUM_PATH` to choose a different executable. Tests include a full journey using keyboard and mouse events and a controlled animation clock, as well as touch and pause flows.

## Project map

| Path | Purpose |
| --- | --- |
| `src/game.ts`, `src/layout.ts` | Combat, mission state, movement, collision, routes and checkpoints |
| `src/renderer.ts`, `src/meshes.ts`, `src/model.ts`, `src/texture.ts` | Three.js rendering, lighting, material and model helpers |
| `src/train.ts`, `src/station.ts`, `src/passengers.ts`, `src/outside.ts` | Train, station and landscape |
| `src/monsters.ts`, `src/weapon.ts` | Animated enemies, the shotgun and the player's hands |
| `src/main.ts`, `src/input.ts`, `src/menu.ts`, `src/hud.ts`, `src/audio.ts` | Game loop, controls, menus, feedback and sound |
| `tests/` | Simulation and Chromium coverage |

## Credits

The title illustration and skyline were generated for this project with OpenAI ImageGen. The original score, bell, shotgun, whistle, rolling train and apparition recordings were generated with OpenAI Sound and edited for in-game playback. Web Audio supplies additional mechanical and impact effects. Game geometry and surface patterns are built in code.

[Three.js](public/licenses/three.txt) is distributed under the MIT License. [Cinzel](public/licenses/cinzel.txt), [Barlow Condensed](public/licenses/barlow-condensed.txt) and [IM Fell English](public/licenses/im-fell-english.txt) are bundled under the SIL Open Font License.
