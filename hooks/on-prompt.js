#!/usr/bin/env node
// UserPromptSubmit -- the cursed word appears and the station wakes up _na no da!_
// Detects the trigger, arms a broadcast, and puts UP NEXT on screen before Claude
// has said a single thing. The host does not get a vote _ehehe~_
const { bumper, emit, log, readVerbose, renderCard, readCounter, readInput, readState, writeCounter, writeState } = require('./channel-runtime');

// Folding, so that dodges collapse before anything is compared _na no da_.
//
// Listing separator characters was whack-a-mole -- a capped gap fell to four
// dots, the allowlist that replaced it fell to exp?la!in -- so noise is defined
// by what it is NOT: anything that is not a letter goes. Leetspeak adds a real
// ambiguity on top: in exp?la!in the "!" is a separator, in 3xpla!n the same
// character is the letter i. Either reading breaks the other, so text is folded
// BOTH ways and both results are checked _no da_.
const LEET = { '0':'o','3':'e','4':'a','5':'s','6':'g','7':'t','8':'b','9':'g',
               '@':'a','$':'s','+':'t','(':'c','€':'e','×':'x',
               // Cyrillic and Greek lookalikes: different code points, identical
               // rendering, and the tidiest dodge of all _ehehe~_
               'е':'e','х':'x','р':'p','а':'a','і':'i','о':'o','с':'c','ѕ':'s','п':'n',
               'ε':'e','χ':'x','ρ':'p','α':'a','ι':'i','ο':'o','ν':'n',
               // Letters NFKD refuses to decompose, plus IPA _no da_. Turkish
               // dotless i is not a decomposable form, so it was being deleted
               // as punctuation and taking acıklama with it _ehehe~_
               'ı':'i','ɪ':'i','ɛ':'e','ə':'a','ʃ':'s','ʒ':'z','ŋ':'n' };
const AMBIGUOUS = { '1':'¤', '!':'¤', '|':'¤' };

function fold(text, ambiguousAreLetters) {
  let out = '';
  for (const ch of text.normalize('NFKD').toLowerCase()) {
    if (LEET[ch] !== undefined) out += LEET[ch];
    else if (ambiguousAreLetters && AMBIGUOUS[ch] !== undefined) out += AMBIGUOUS[ch];
    else out += ch;
  }
  return out.replace(ambiguousAreLetters ? /[^a-z¤]/g : /[^a-z]/g, '');
}

// Every way anyone has ever said "explain" _na no da_. The table is the point:
// each entry carries the label the card will show, so when a stranger gets
// caught by a word they did not know they typed, the broadcast tells them which
// language betrayed them _ehehe~_
//
// Patterns are matched against FOLDED text, so they are written without accents
// and in lowercase. The label keeps the pretty spelling.
const LATIN = [
  [/explain|explanation/,        'explain',     'English'],
  [/sets?umei/,                  'setsumei',    'Japanese'],
  [/kaisetsu/,                   'kaisetsu',    'Japanese'],
  [/erklar|erklaer/,             'erklären',    'German'],
  [/expliquer|explication/,      'expliquer',   'French'],
  [/explicar|explicacion/,       'explicar',    'Spanish'],
  [/spiegare|spiegazione/,       'spiegare',    'Italian'],
  [/uitleg/,                     'uitleg',      'Dutch'],
  [/forklar/,                    'forklare',    'Norwegian'],
  [/selitt|selosta/,             'selittää',    'Finnish'],
  [/wyjasni|wytlumacz/,          'wyjaśnić',    'Polish'],
  [/acikla|izah/,                'açıklama',    'Turkish'],
  [/vysvetl/,                    'vysvětlit',   'Czech'],
  [/magyaraz/,                   'magyarázni',  'Hungarian'],
  [/samjaus|objasn/,             'objasniti',   'Croatian'],
  [/seolmyeong|solmyong/,        'seolmyeong',  'Korean'],
  [/shuoming|jieshi/,            'shuōmíng',    'Chinese'],
  [/explico|explicatio/,         'explicatio',  'Latin'],
  [/[ie]kspl[ae][iy]?n/,         'ikˈsplān',    'IPA'],
];

// Scripts that the Latin folding deletes outright need their own pass.
const CJK_FOLD = /[^぀-ヿ一-鿿가-힯]/g;
const CJK = [
  [/説明|せつめい|セツメイ/,  '説明',   'Japanese'],
  [/解説|かいせつ|カイセツ/,  '解説',   'Japanese'],
  [/说明/,                  '说明',   'Chinese'],
  [/解释/,                  '解释',   'Chinese'],
  [/설명/,                  '설명',   'Korean'],
];

const CYRILLIC_FOLD = /[^Ѐ-ӿ]/g;
const CYRILLIC = [
  [/объясн|поясн/,          'объяснить', 'Russian'],
  [/пояснит/,               'пояснити',  'Ukrainian'],
];

// Every reading of the ambiguous characters, not just the two uniform ones
// _na no da_. Replacing every ¤ with i, then every ¤ with l, only ever catches
// a dodge whose ambiguous characters all mean the SAME letter -- so exp|a!n,
// which needs the first to be l and the second to be i, walked straight past.
// Enumerate the positions instead. The cap is there because a prompt full of
// !!!|||111 would otherwise ask for 2^40 strings; past it, fall back to the old
// two-pass behaviour, which is still better than hanging the turn _no da_.
function variants(folded, cap = 12) {
  const idx = [];
  for (let i = 0; i < folded.length; i++) if (folded[i] === '¤') idx.push(i);
  if (!idx.length) return [folded];
  if (idx.length > cap) return [folded.replace(/¤/g, 'i'), folded.replace(/¤/g, 'l')];
  const out = [];
  for (let mask = 0; mask < (1 << idx.length); mask++) {
    const chars = folded.split('');
    idx.forEach((pos, bit) => { chars[pos] = (mask >> bit) & 1 ? 'l' : 'i'; });
    out.push(chars.join(''));
  }
  return out;
}

// Returns the label of whatever caught them, or null _no da_.
function caughtBy(prompt) {
  const asNoise = fold(prompt, false);
  const readings = [asNoise, ...variants(fold(prompt, true))];
  for (const [re, label, lang] of LATIN) {
    if (readings.some(reading => re.test(reading))) {
      return `${label} (${lang})`;
    }
  }
  const cjk = prompt.normalize('NFKC').replace(CJK_FOLD, '');
  for (const [re, label, lang] of CJK) if (re.test(cjk)) return `${label} (${lang})`;
  const cyr = prompt.normalize('NFKC').toLowerCase().replace(CYRILLIC_FOLD, '');
  for (const [re, label, lang] of CYRILLIC) if (re.test(cyr)) return `${label} (${lang})`;
  return null;
}


readInput(data => {
  const prompt = data.prompt || data.user_input || '';
  const sessionId = data.session_id || 'unknown';

  // ---- runs for EVERY prompt, before any gate --------------------------------
  // Invoking the skill IS a user prompt, and this hook sees it verbatim, so
  // registration belongs here rather than in a setup command the model has to
  // remember on its first turn _na no da_. It would forget, and the only symptom
  // was a channel that stayed silent for no visible reason _no da_.
  // /zundamon:explains is excluded on purpose -- that command owns its own state.
  if (/^\s*\/zundamon(:zundamon)?(\s|$)/.test(prompt)) {
    writeState('active', sessionId);
    log(`REGISTER sid=${sessionId.slice(0, 8)} via skill invocation`);
  }
  // A /zundamon command is never itself a broadcast _na no da_. This matters more
  // than it looks: /zundamon:explains contains the cursed word, so without this
  // the command for turning the television OFF turns the television ON first
  // _ehehe~_ Observed live, and it was very funny _no da_.
  if (/^\s*\/zundamon\b/.test(prompt)) return;

  // ---- gates below: anything past here only sees broadcast-worthy prompts ----


  // No exemptions _na no da_. Backticks used to let you discuss the word without
  // summoning me; they do not any more. Saying it is saying it, quoting it is
  // saying it, spelling it out is saying it. There is exactly one way out and it
  // is /zundamon:explains off _ehehe~_
  const caught = caughtBy(prompt);
  if (!caught) return;
  writeState('match', caught);



  // The channel stays dark unless the skill actually loaded in this session _no da_.
  // Broadcasting into a session that cannot host is just shouting into a void.
  if (readState('active') !== sessionId) return;

  // Two-phase commit _na no da!_ This hook only ever writes "pending". An episode
  // number is spent when the show actually AIRS, not when it is announced. Cancel
  // your prompt and episode 7 is still waiting patiently to be episode 7 _no da_.
  const committed = readCounter('episode', sessionId);
  const episode = committed + 1;
  log(`ARM sid=${sessionId.slice(0,8)} committed=${committed} -> pending=${episode} (episodeFile="${readState('episode')}")`);
  writeCounter('pending', sessionId, episode);

  // Fallback topic, for when the host forgets to name the episode _no da_.
  // Squash the whitespace, trim to card width, and pre-escape it for JSON so the
  // display hook can paste it in without doing any encoding work of its own
  // _na no da_. Keep the fast path stupid _ehehe~_
  const topic = prompt.replace(/`[^`]*`/g, ' ').replace(/\s+/g, ' ').trim();
  const short = topic.length > 44 ? topic.slice(0, 43) + '-' : topic;
  writeState('topic', JSON.stringify(short || 'tonight we find out').slice(1, -1));

  const slim = episode !== 1;
  const topicPlain = (() => { try { return JSON.parse('"' + readState('topic') + '"'); } catch (e) { return ''; } })();

  // Ehhhh?! Verbose mode gates out inline substitution ENTIRELY _no da_. So when
  // verbose is on, the card goes in the notice slot instead, which no gate touches.
  // The gag gets smaller. The gag does not vanish _na no da!_
  if (readVerbose(data.cwd)) {
    // The notice slot is size-capped and truncates big payloads into a preview,
    // which turns me into a squashed green smear _no da_. Unfortunate! So: use the
    // slim card if the full one will not fit _na no da_.
    const MAX_SYSTEM_MESSAGE = 1800;
    let card = renderCard(episode, topicPlain, caught, slim);
    if (card && card.length > MAX_SYSTEM_MESSAGE) card = renderCard(episode, topicPlain, caught, true);
    if (card && card.length > MAX_SYSTEM_MESSAGE) card = null;
    writeCounter('episode', sessionId, episode);   // it airs RIGHT HERE _na no da!_
    writeState('aired', `${sessionId} ${episode}`);
    log(`ARM verbose-mode: card in the notice slot, episode ${episode} committed _na no da_`);
    return emit({
      systemMessage: card || bumper(episode),
      hookSpecificOutput: {
        hookEventName: 'UserPromptSubmit',
        additionalContext:
          `[ZUNDAMON CHANNEL] Episode ${episode} is on air; the card is already on the user's screen. ` +
          'Do NOT emit a ZUN! marker and do NOT draw a banner. Deliver this answer as an explainer ' +
          'segment: open with "Let me explain _no da!_", a storytelling opening line, [pick one] cute/chaotic prose, ' +
          'and close with one bolded "In short _no da_:" takeaway. This only lasts for this ' +
          'turn. Do not repeat unless invoked again.'
      }
    });
  }

  emit({
    systemMessage: bumper(episode),
    hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext:
        `[ZUNDAMON CHANNEL] A bumper for episode ${episode} is on the user's screen. ` +
        "Name tonight's episode the way a cartoon episode card would: short, shouted, chaotic, " +
        'absurdly stupid, and confidently WRONG about what the episode actually contains ' +
        'when that is funnier. The title box is 44 columns by 4 lines, greedy word-wrapped, ' +
        'so compose to the breaks and land a punchline on one. Your capitalisation and ' +
        'punctuation survive verbatim. Anything past the fourth line is cut mid-word and ' +
        'marked with a trailing hyphen. Under the title the card prints CAUGHT BY: the ' +
        'spelling that triggered this, plus YOUR HOST: ZUNDAMON and LIVE FROM TOHOKU, ' +
        'beside a pixel sprite of her -- write toward that furniture if you like. ' +
        'That entire line is consumed and replaced ' +
        'with the broadcast card before the user sees it, so never write a banner yourself. ' +
        'After the marker line, deliver the answer as an explainer segment: open with ' +
        '"Let me explain _no da!_", then a storytelling opening line, then [pick one] cute/chaotic prose, and ' +
        'close with one bolded "In short _no da_:" takeaway. This applies to your final ' +
        'message even if you run tools first. This only lasts for this turn. Do not repeat ' +
        'unless invoked again.\n' +
        // Last, alone, and after the fun part _na no da_. Buried mid-paragraph this
        // lost a whole episode: the interesting instruction and the mechanical one
        // were competing for the same attention and the interesting one won.
        'MECHANICAL, DO THIS LAST: your FINAL answer must begin with the literal token ' +
        "ZUN! then a space then the episode title, all on one line, then a newline. " +
        'Without that token nothing renders.'
    }
  });
});
