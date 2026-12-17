#!/usr/bin/env node
// UserPromptSubmit -- what time it is on the user's wall clock _na no da_.
//
// Its own hook rather than another branch in on-prompt.js: that file is a maze
// of gates about whether the television is on, and this note has nothing to do
// with the television. Both hooks run on the same event and their context is
// merged, so neither has to know the other exists _no da_.
const { emit, readInput, readState, writeState } = require('./channel-runtime');

// 12:20 PM _na no da_. Local time from the machine's own zone. Newer ICU puts a
// narrow no-break space before AM/PM; a plain space is friendlier to read.
function stamp(date) {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    .replace(/[\u202f\u00a0]/g, ' ');
}

// Said once per session so the stamp has a known source without paying for the
// label on every single message _no da_.
const LABEL = ' This is from the Zundamon hook.';

if (process.argv[2] === 'selftest') {
  const assert = require('assert');
  assert.strictEqual(stamp(new Date(2026, 0, 1, 12, 20)), '12:20 PM');
  assert.strictEqual(stamp(new Date(2026, 0, 1, 0, 5)), '12:05 AM');
  assert.strictEqual(stamp(new Date(2026, 0, 1, 9, 7)), '9:07 AM');
  console.log('ok');
  process.exit(0);
}

// One file per conversation, just a marker that the label was already said.
readInput(data => {
  const sid = data.session_id || 'unknown';
  const key = 'clock-' + sid.replace(/[^A-Za-z0-9-]/g, '_');
  const first = readState(key) !== 'n';
  if (first) writeState(key, 'n');
  emit({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit',
    additionalContext: `[${stamp(new Date())}]` + (first ? LABEL : '') } });
});
