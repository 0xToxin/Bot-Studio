# Bot Studio

Build tiny 3D robot characters and 2D human characters, save them to a library, and assign them to your Hermes agents. Characters react when the agent is idle, thinking, finishes a turn, or hits a failed turn.

A plugin for the Hermes Desktop app. Everything runs locally: no AI image service, no credits, no account.

![Bot Studio editor](docs/images/01-editor.png)

## Demo

[Watch the 1.1.0 launch video -- 24.8 seconds, with English narration, music and captions](docs/media/bot-studio-1-1-demo.mp4).

The short animations below are silent previews of the new 1.1.0 animations:

| Robot Frustrated flop (Idle, Thinking, Frustrated, Idle) | Humans across Anime, Superhero Comics, and Pixel Art |
|---|---|
| ![Frustrated state preview](docs/media/frustrated.gif) | ![Humans four states preview](docs/media/humans-states.gif) |

Earlier v1.0.0 media: [Watch the v1.0.0 launch video (22.4 seconds)](docs/media/bot-studio-launch.mp4) and [Generate random preview](docs/media/generate-random.gif).

Music: "Inspired" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0

Music credit applies to both launch videos (1.1.0 and 1.0.0). [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/). The source music is used as background beneath narration in both edited launch videos. The music is not covered by this repository's MIT license.

## What's new in 1.1.0

- **Frustrated state for robots**: A 4th state plays a single ~1.5 s flop when an agent turn fails or errors, then returns to Idle (a new turn interrupts straight into Thinking). Under `prefers-reduced-motion`, it holds an eyes-only squeezed expression for 1.2 s without body motion.
- **Humans section (`Bots | Humans`)**: A new **Humans** tab sits beside **Bots** in the header with three characters (**Eli**, **Maya**, **Victor**), three 2D styles (**Anime**, **Superhero Comics**, **Pixel Art**), six editable presets (**Hacker**, **Professor**, **Executive**, **Artist**, **Detective**, **Scientist**), seven outfits, six base expressions, custom colors, and accessories (glasses with three frame colors, facial hair, earrings, and over-ear headphones). Each human character has all four states (**Idle**, **Thinking**, **Happy**, **Frustrated**). Anime and Superhero Comics bake to 64 px WebP sprite atlases at 60 fps; Pixel Art renders on a native 64x64 grid and exports as lossless PNG at 12 fps by design.
- **Editor header placement**: The plugin shell reserves top space so the Bot Studio header and `Bots | Humans` tabs sit below the Hermes Desktop title bar.

![Frustrated state in the Bots editor](docs/images/05-frustrated.png)

![Humans editor](docs/images/06-humans-editor.png)

![Humans styles comparison](docs/images/07-humans-styles.png)

![Humans gallery](docs/images/08-humans-gallery.png)

![Four states across Bots and Humans](docs/images/09-four-states.png)

## Features

- **Bots (3D editor)** with 8 shapes, 4 materials (clear jelly, painted wood, silicone, satin metal), 24 colors plus custom HEX, 3 eye styles, and 5 antennas.
- **Humans (2D editor)** with 3 characters (Eli, Maya, Victor), 3 styles (Anime, Superhero Comics, Pixel Art), 6 editable presets, 7 outfits, 6 base expressions, custom colors, and accessories (glasses, facial hair, earrings, headphones).
- **Generate random / Randomize** for a fresh combination in one click (in Humans, Randomize keeps your selected style).
- **Four expressions** per character: Idle (looks around, blinks), Thinking (bouncing dots), Happy (smiling eyes, a hop, and sparkles), and Frustrated (a ~1.5 s flop on failed turns before returning to Idle).
- **Library** saved on your machine (up to 40 bots and humans together), so it survives restarts.
- **Manual assignment**: pick a saved character, pick an agent, confirm. Nothing is ever applied automatically.
- **Restore previous** brings back the avatar the agent had before.

| Thinking | Happy |
|---|---|
| ![Thinking](docs/images/02-thinking.png) | ![Happy](docs/images/03-happy.png) |

![Apply to agent](docs/images/04-apply-to-agent.png)

## Install

Requires the native Hermes Desktop app (`hermes desktop`).

1. Copy this folder to `$HERMES_HOME/desktop-plugins/bot-studio/` (usually `~/.hermes/desktop-plugins/bot-studio/`). The folder must contain `plugin.js`.
2. In Hermes, press `Cmd+K` and run **Reload desktop plugins** (the app also picks up new plugins within a few seconds).
3. Open **Bot Studio** from the sidebar, or press `Cmd+K` and run **Open Bot Studio**.

Upgrading from 1.0.0: replace the plugin folder contents with 1.1.0 and run **Reload desktop plugins**. Existing 1.0.0 libraries and assigned agent avatars keep working; older 3-state robot avatars fall back to Idle on failed turns until re-saved.

No build step and no dependencies.

## Use

1. Pick **Bots** or **Humans** in the header, then click **Generate random** / **Randomize** or edit a character.
2. Click **Save to library**. This renders the animations and does not change any agent.
3. Choose an agent, click **Apply to agent**, then **Confirm Apply**.
4. To undo, choose the agent, click **Restore previous**, then **Confirm Restore**.

## Safety

- Installing, opening, generating, and saving never change an avatar.
- Every assignment needs your explicit confirmation and targets one exact connection and profile.
- The editor runs in a sandboxed iframe with no access to files, the gateway, or the Hermes SDK. It talks to the plugin through a validated message channel.
- Library data lives in the plugin's private data folder, and every write is read back before it is reported as saved.
- Assignments are local to this installation. They are not uploaded to a gateway or synced to other computers.
- Original gateway avatar assets are never overwritten.

## Known limits

- Live animation shows in the sidebar avatars. Other places where the app shows an agent avatar display a static picture.
- Built and tested against Hermes Desktop on macOS. Other platforms are untested.
- The animated sidebar avatars are drawn by the plugin on top of the native avatar, and removed again on Restore or when the plugin is disabled.

## Development

Sources are in `src/`:

- `src/core.mjs`: library, schema validation, and assignment logic
- `src/mood.mjs`: four-state mood tracker and sprite frame resolver
- `src/host.js`: Hermes Desktop integration
- `src/editor.html`: the 3D Bots and 2D Humans editor
- `src/humans/`: Human character modules (`data.mjs`, `anim.mjs`, `svg-renderer.mjs`, `pixel-renderer.mjs`, `bake.mjs`)

`plugin.js` is the self-contained bundle that Hermes loads. Rebuild it from `src/` with:

```
node scripts/build.mjs
```

Run the test suite with:

```
node --test tests/
```

## License

MIT. See [LICENSE](LICENSE).
