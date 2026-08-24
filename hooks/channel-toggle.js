#!/usr/bin/env node
// The switch behind /zundamon:explains _na no da!_
//
// The channel and the persona are two different wants. Before this existed you
// could only have both or neither, because the same file meant "she is here"
// and "the television is on" _no da_. Now they come apart.
const { clearState, readCounter, readState, writeState } = require('./channel-runtime');

const sid = process.env.CLAUDE_CODE_SESSION_ID || 'unknown';

switch ((process.argv[2] || 'status').toLowerCase()) {
  case 'on': case 'start':
    writeState('active', sid);
    console.log('ON AIR _na no da!_ The Zundamon Channel will interrupt this session.');
    break;
  case 'off': case 'stop':
    // Only clears the broadcast state. The persona is untouched -- she is still
    // here, the television is simply off _no da_.
    ['active', 'pending', 'aired'].forEach(clearState);
    console.log('Off the air _no da_. The persona stays; only the broadcasts stop.');
    break;
  default:
    // readCounter checks whose episodes those are before reporting them, or a
    // fresh session inherits last night's tally _no da_.
    console.log(readState('active') === sid
      ? `ON AIR _na no da!_ Episodes aired this session: ${readCounter('episode', sid)}`
      : 'Off the air _no da_. Turn it on with /zundamon:explains on');
}
