#!/usr/bin/env node
// PostToolUse -- keep the statusline's mood file current _na no da!_
//
// Node rather than shell so it runs on Windows and needs no jq. This fires
// once per tool call, not once per stream flush, so node's startup is cheap
// enough here in a way it is not in on-display _no da_.
const { readInput, writeState } = require('./channel-runtime');

readInput(data => {
  const what = (data.tool_input && data.tool_input.description) || data.tool_name;
  if (!what) return;
  writeState('mood', process.argv[2] === 'fail'
    ? `Ehhhh?! ${what} — it failed na no da...`
    : String(what));
});
