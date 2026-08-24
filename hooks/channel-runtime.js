// The bits every hook needs to share _na no da_! Where state lives, how to
// shout at the user, and how to read stdin without hanging the whole session.
// (That last one sounds boring but it is the difference between a gag and a
// frozen terminal _no da_.)
const fs = require('fs');
const os = require('os');
const path = require('path');

// CLAUDE_CONFIG_DIR beats ~/.claude, same as Claude Code itself does it _no da_.
function claudeDir() {
  return process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
}

// Deliberately NOT CLAUDE_PLUGIN_DATA: that variable is set for plugin hooks
// but not for ordinary tool calls, so the skill and the hooks would resolve to
// different directories and the session gate would never open.
function stateDir() {
  return path.join(claudeDir(), 'zundamon');
}

function statePath(name) {
  return path.join(stateDir(), name);
}

function readState(name) {
  try { return fs.readFileSync(statePath(name), 'utf8').trim() || null; }
  catch (e) { return null; }
}

function writeState(name, value) {
  fs.mkdirSync(stateDir(), { recursive: true });
  fs.writeFileSync(statePath(name), String(value));
}

function clearState(name) {
  try { fs.unlinkSync(statePath(name)); } catch (e) {}
}

// Every state file carries "<sessionId> <episode>" so last night's episode
// number cannot wander into tonight's broadcast _na no da_. Ehhhh?! Episode 40
// on a fresh session would be very embarrassing.
function readCounter(name, sessionId) {
  const raw = readState(name);
  if (!raw) return 0;
  const [sid, n] = raw.split(/\s+/);
  if (sid !== sessionId) return 0;
  return parseInt(n, 10) || 0;
}

function writeCounter(name, sessionId, n) {
  writeState(name, `${sessionId} ${n}`);
}

function bumper(episode) {
  return `\n📺 UP NEXT: THE ZUNDAMON CHANNEL — EPISODE ${episode}`;
}

// Read stdin, but NEVER hang _na no da!_ Some wrappers never fire 'end', and a
// hook that waits forever freezes the whole session. A short unref'd timer means
// the worst case is a missed gag instead of a dead terminal _no da_.
function readInput(handler) {
  let buf = '';
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    let data = {};
    try { data = JSON.parse(buf.replace(/^﻿/, '')); } catch (e) { data = {}; }
    try { handler(data); } catch (e) { /* never break the turn */ }
    process.exit(0);
  };
  process.stdin.on('data', c => { buf += c; });
  process.stdin.on('end', finish);
  process.stdin.on('error', finish);
  setTimeout(finish, 1000).unref();
}

// Breadcrumbs _na no da_! Only called once a broadcast is armed, so the boring
// 99% of invocations cost nothing.
function log(line) {
  try {
    fs.mkdirSync(stateDir(), { recursive: true });
    fs.appendFileSync(path.join(stateDir(), 'channel.log'),
      `[${new Date().toISOString().slice(11, 23)}] ${line}\n`);
  } catch (e) { /* diagnostics must never break a turn */ }
}

// Settings precedence, strongest first: project-local, project, then user _no da_.
// $CWD/.claude/settings.json counts as PROJECT scope and OUTRANKS the user file
// in CLAUDE_CONFIG_DIR. I had this backwards once and spent a while very confused,
// so it is written down now _na no da_.
function readVerbose(cwd) {
  const candidates = [];
  if (cwd) {
    candidates.push(path.join(cwd, '.claude', 'settings.local.json'));
    candidates.push(path.join(cwd, '.claude', 'settings.json'));
  }
  candidates.push(path.join(claudeDir(), 'settings.json'));
  for (const f of candidates) {
    try {
      const v = JSON.parse(fs.readFileSync(f, 'utf8')).verbose;
      if (v !== undefined) return Boolean(v);
    } catch (e) { /* absent or unparseable: fall through */ }
  }
  return false;
}

// The card ships pre-escaped so the shell hook can paste it in without thinking.
// Node has to undo that first _no da_.
function renderCard(episode, title, caught, slim) {
  const f = path.join(__dirname, slim ? 'card-slim.jsonfrag' : 'card.jsonfrag');
  let card;
  try { card = JSON.parse('"' + fs.readFileSync(f, 'utf8') + '"'); }
  catch (e) { return null; }

  // Same greedy wrap the shell hook does, because the card has four title slots
  // and this path has to fill all of them _no da_. An earlier version still
  // substituted a single __TOPIC__ that the card stopped having, which showed
  // raw placeholders in verbose mode and nowhere else _ehehe~_
  const words = String(title || 'tonight we find out').split(/\s+/).filter(Boolean);
  const slots = ['', '', '', ''];
  let slot = 0;
  for (const word of words) {
    if (slot > 3) break;
    if (!slots[slot]) slots[slot] = word;
    else if (slots[slot].length + 1 + word.length <= 44) slots[slot] += ' ' + word;
    else { slot += 1; if (slot > 3) break; slots[slot] = word; }
  }

  return card
    .split('__EP__').join(String(episode))
    .split('__T1__').join(slots[0])
    .split('__T2__').join(slots[1])
    .split('__T3__').join(slots[2])
    .split('__T4__').join(slots[3])
    .split('__MATCH__').join(caught || '-');
}


function emit(obj) {
  process.stdout.write(JSON.stringify(obj));
}

module.exports = { log, readVerbose, renderCard, bumper, clearState, emit, readCounter, readInput, readState, stateDir, statePath, writeCounter, writeState };
