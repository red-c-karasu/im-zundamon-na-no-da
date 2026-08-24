#!/usr/bin/env node
// UserPromptSubmit -- how long you were gone _na no da_.
//
// Its own hook rather than another branch in on-prompt.js: that file is a maze
// of gates about whether the television is on, and this note has nothing to do
// with the television. Both hooks run on the same event and their context is
// merged, so neither has to know the other exists _no da_.
const { emit, readInput, readState, writeState } = require('./channel-runtime');

// Below this it is just a conversation, and a note on every message is rent
// paid in tokens forever _no da_. Silence is the common case on purpose.
const MIN_GAP_MS = 5 * 60 * 1000;

// 44m / 1h44m / 2d2h44m _na no da_. One letter per unit and zero components
// dropped, so the shape never changes meaning between sizes. Small enough to
// ignore, which is the point -- it is a prop, not an instruction.
function compact(ms) {
  const total = Math.round(ms / 60000);
  const d = Math.floor(total / 1440), h = Math.floor((total % 1440) / 60), m = total % 60;
  return (d ? `${d}d` : '') + (h ? `${h}h` : '') + (m || !(d || h) ? `${m}m` : '');
}

// Said once per session, the first time the note actually fires. Any more than
// that and the explanation costs more than the thing it explains _ehehe~_
const PRIMER = "\nTime since your last message _no da_. Don't mention casually! " +
  'A prop for gags _na no da!_';

if (process.argv[2] === 'selftest') {
  const assert = require('assert');
  const M = 60000;
  assert.strictEqual(compact(44 * M), '44m');
  assert.strictEqual(compact(104 * M), '1h44m');
  assert.strictEqual(compact(3044 * M), '2d2h44m');
  assert.strictEqual(compact(60 * M), '1h');
  assert.strictEqual(compact(1440 * M), '1d');
  assert.strictEqual(compact(6 * M), '6m');
  console.log('ok');
  process.exit(0);
}

// One file per conversation _na no da!_ A single shared slot meant two sessions
// running at once each saw the other's write, so both went silent forever. The
// files are thirty bytes and nothing sweeps them: Stop fires after every turn,
// so anything that tidied up here would delete the timestamp the next message
// needs _no da_.
readInput(data => {
  const sid = data.session_id || 'unknown';
  const key = 'seen-' + sid.replace(/[^A-Za-z0-9-]/g, '_');
  const now = Date.now();
  const [prevAt, noted] = (readState(key) || '').split(/\s+/);
  const first = noted !== 'n';
  writeState(key, `${now} ${first ? '' : 'n'}`);
  const gap = now - parseInt(prevAt, 10);
  if (!(gap >= MIN_GAP_MS)) return;            // also catches the first message _na no da_

  if (first) writeState(key, `${now} n`);
  emit({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit',
    additionalContext: `[${compact(gap)}]` + (first ? PRIMER : '') } });
});
