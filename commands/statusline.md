---
description: Set up the Zundamon statusline in Claude Code settings
---

The statusline shows what Zundamon is currently doing: the `description` of the
last tool call, in green, with a pea. The plugin's own `PostToolUse` hook keeps
that text current, so this command only has to add the one thing a plugin cannot
declare for itself.

`statusLine` is a `settings.json` key with exactly one slot. Never write it
without asking.

**1. Read** `${CLAUDE_CONFIG_DIR:-$HOME/.claude}/settings.json`, creating it as
`{}` if absent.

**2. If `statusLine` is already set**, show the user theirs and ask whether to
replace it. Setting this discards it. If they decline, stop -- do not merge, do
not wrap their command in this one.

**3. Show the user this, then ask before writing:**

```json
"statusLine": {
  "type": "command",
  "command": "printf '\\033[38;5;149m\ud83e\udedb %s\\033[0m\\n' \"$(head -1 \"${CLAUDE_CONFIG_DIR:-$HOME/.claude}/zundamon/mood\" 2>/dev/null)\""
}
```


Report what changed in one line. Do not explain the mechanism unless asked.
