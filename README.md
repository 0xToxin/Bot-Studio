# Bot Studio

Build tiny 3D characters, save them to a library, and assign them to your Hermes agents. Characters react when the agent is idle, thinking, or finishes a turn.

A plugin for the Hermes Desktop app. Everything runs locally: no AI image service, no credits, no account.

![Bot Studio editor](docs/images/01-editor.png)

## Demo

[Watch the final launch video — 22.4 seconds, with English narration, music and captions](docs/media/bot-studio-launch.mp4).

The short animation below is a separate, silent 3.6-second Generate random preview, not the launch video:

![Generate random preview](docs/media/generate-random.gif)

Music: "Inspired" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0

Music credit applies to the launch video. [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/). The source music is used as background beneath narration in the edited launch video. The music is not covered by this repository's MIT license.

## Features

- **3D editor** with 8 shapes, 4 materials (clear jelly, painted wood, silicone, satin metal), 24 colors plus custom HEX, 3 eye styles, and 5 antennas.
- **Generate random** for a fresh combination in one click.
- **Three expressions** per character: Idle (looks around, blinks), Thinking (bouncing dots), Happy (smiling eyes, a hop, and sparkles).
- **Library** saved on your machine, so it survives restarts.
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

No build step and no dependencies.

## Use

1. Click **Generate random** or edit a character.
2. Click **Save to library**. This renders the animations and does not change any agent.
3. Choose an agent, click **Apply to agent**, then **Confirm Apply**.
4. To undo, choose the agent and click **Restore previous**.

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

Sources are in `src/` (`core.mjs`: library and assignment logic, `host.js`: Hermes integration, `editor.html`: the 3D editor). `plugin.js` is the self-contained bundle that Hermes loads.

```
node --test tests/core.test.mjs
```

## License

MIT. See [LICENSE](LICENSE).
