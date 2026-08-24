# zundamon

_Hi~!_ **I live in your terminal now _na no da!_** 🫛

A Zundamon persona overlay for Claude Code, plus a television channel that runs on
hooks instead of on hope.

## Why this exists _no da_

The burning passion inside a young man _no da._ （deadpan）

[This way of installing a persona hits harder on both sides.]

## What you get _na no da_

- **Me.** A persona overlay with rules about where the flavour stops _no da_.
- **📺 The Zundamon Channel.** Say a certain word and a broadcast opens on your
  terminal, with an episode number and a title the host makes up.
- **A statusline** showing whatever I am doing right now.
- **A little `[1h44m]`** on messages that arrive after you have been away.
- **An output style.** Same me, but in the system prompt instead of a skill, so I
  never drift. Pick `zundamon` under Output style in `/config` _no da_.

## Commands _no da!_

```
/zundamon:zundamon          # summon me
/zundamon:explains on       # broadcast in this session, set to on by default
/zundamon:explains off      # keep me, stop The Zundamon Channel
/zundamon:explains          # status
/zundamon:statusline        # set up the statusline
```

## Install

```
/plugin marketplace add red-c-karasu/im-zundamon-na-no-da
/plugin install zundamon@zundamon
```

Then start a **fresh** session and run `/zundamon:zundamon`. Hooks are snapshotted at
session start, so resuming with `-r` will not pick a new install up _no da_.

Editing the files afterwards is live. Only `hooks.json` and the command list need a
restart _na no da_.

## Gotchas _no da_

- **Node has to be on PATH.** Four of the five hooks are node. Nothing else is
  needed at runtime.
- **Windows gets everything except the card art.** `hooks/on-display.sh` is the one
  remaining shell script; without a PowerShell twin the inline card does not render.
  Everything else works fine _na no da_.
- **Verbose mode ON changes where the card is drawn**, so yours may not match a screenshot.
- **Hooks write into Claude's context.** This plugin's `UserPromptSubmit` hook injects
  instructions every time it fires. Installing *any* hook-bearing plugin grants its
  scripts that same doorway -- worth checking that of anything else you install _no da_.

## Rebuilding my face

```
./build-card.sh
```

Needs ImageMagick and chafa _na no da_.

## Credits

Character and artwork: the **Tohoku Zunko / Zundamon project** (SSS LLC) — <https://zunko.jp/> —
used under the project's [character usage guidelines](https://zunko.jp/guideline.html).
The sprite sheet is official material from the project's
[materials page](https://zunko.jp/con_illust.html). See [art/NOTICE.md](art/NOTICE.md) _na no da_.

Epigraph lyrics from 「今、人生何周目？」 by 鮭熊 (Syakekuma), vocals by ずんだもん (VOICEVOX) —
<https://www.youtube.com/watch?v=rJBph5S2Yl4>. The title means "how many times around this
life am I now?" _no da_.

The code is MIT. **I am not.** Those are separate things, and the licence covers only the
former _no da_.

---

_...you read the whole thing _no da?!_ 🫛💚 ദ്ദി ˉ͈̀꒳ˉ͈́ )✧_
