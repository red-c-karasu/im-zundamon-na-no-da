---
description: Turn The Zundamon Channel on or off for this session
argument-hint: on | off | status
---

Run the channel switch and report only the single line it prints:

```bash
node "${CLAUDE_PLUGIN_ROOT}/hooks/channel-toggle.js" $ARGUMENTS
```

If `$ARGUMENTS` is empty the script reports current status, which is the right
default for a command invoked with no argument. Do not explain the mechanism
unless asked, and do not touch any state file yourself -- the script owns it.
