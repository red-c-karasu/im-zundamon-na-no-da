#!/usr/bin/env node
// Stop -- the show is over _na no da_. Sign off, then tidy up so nothing armed
// tonight goes off tomorrow. Runs after the turn, so mid-turn re-renders are safe.
const { clearState, emit, log, readInput, readState, renderCard, writeState } = require('./channel-runtime');

readInput(() => {
  // The sign-off card _na no da!_ The notice slot is not verbose-gated, so the
  // broadcast gets a proper ending even in sessions where the inline card cannot
  // render. Every episode deserves an outro _no da_.
  const aired = readState('aired');
  if (aired) {
    const ep = aired.split(/\s+/)[1] || '?';
    const E = '\u001b[';
    const bar = E + '38;5;149m' + '\u2501'.repeat(46) + E + '0m';
    emit({ systemMessage: [
      '',
      bar,
      E + '1;38;5;155m' + '\ud83d\udcfa THAT WAS EPISODE ' + ep + ' OF THE ZUNDAMON CHANNEL' + E + '0m',
      E + '2m' + '   thank you for watching na no da' + E + '0m',
      bar,
    ].join('\n') });
    log(`STOP: signed off after episode ${ep}`);
  }
  // Armed, then never rendered _na no da_. The host wrote an answer and walked
  // straight past the marker that makes the card exist, so the episode is sitting
  // here unspent. Air it late rather than not at all: the topic fallback is the
  // user's own prompt, which on-prompt already squashed to card width.
  //
  // The tolerant alternative -- treat a title-shaped first line as a title --
  // was rejected because the renderer CONSUMES that line. A false positive would
  // delete a sentence of the real answer, and short shouted opening lines are
  // this persona's house style, so that is a common case and not a rare one.
  const pending = readState('pending');
  if (!aired && pending) {
    const [sid, ep] = pending.split(/\s+/);
    const MAX_SYSTEM_MESSAGE = 1800;
    const topic = (() => { try { return JSON.parse('"' + readState('topic') + '"'); } catch (e) { return ''; } })();
    let card = renderCard(ep, topic, readState('match'), false);
    if (card && card.length > MAX_SYSTEM_MESSAGE) card = renderCard(ep, topic, readState('match'), true);
    if (card && card.length <= MAX_SYSTEM_MESSAGE) {
      writeState('episode', `${sid} ${ep}`);   // it aired, so spend the number
      emit({ systemMessage: card });
      log(`STOP: episode ${ep} missed its marker and aired late _no da_`);
    } else {
      log(`STOP: episode ${ep} missed its marker and would not fit _no da_`);
    }
  } else if (pending) {
    log('STOP: disarming');
  }
  clearState('pending');
  clearState('aired');
});
