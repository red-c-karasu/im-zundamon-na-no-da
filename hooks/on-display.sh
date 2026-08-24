#!/bin/bash
# MessageDisplay -- this is where I actually appear on screen _na no da!_
#
# It runs synchronously on EVERY flush of EVERY message, so it has to be cheap.
# No jq. No JSON parsing. The delta already arrives JSON-escaped and the marker
# is plain ASCII, so the whole job is string surgery on the encoded payload
# _no da_. This is shell and not node because node costs 46ms to boot and this
# costs 2ms, and 23x is 23x _ehehe~_
S="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/zundamon"
[ -f "$S/pending" ] || exit 0

IFS= read -r -d '' input || true
case "$input" in *'ZUN!'*) ;; *) exit 0 ;; esac

# One broadcast per turn _na no da!_ Once the card has aired, later deltas stop
# looking. This is what stops an answer that merely TALKS about the marker from
# detonating a card per mention -- that happened, it was extremely funny, and it
# was completely unusable _no da_.
[ -f "$S/aired" ] && exit 0

# "delta" is the last key in the payload, so peel it off the tail _no da_.
t="${input##*\"delta\":\"}"
t="${t%\"*}"

# The marker must START A LINE _na no da_. Not the whole message -- the host
# often writes a little run-up first -- but not mid-sentence either, or prose
# about the marker sets it off.
probe="$t"
while :; do
  case "$probe" in
    '\n'*) probe="${probe#'\n'}" ;;
    ' '*)  probe="${probe# }" ;;
    *) break ;;
  esac
done

# PRE / after: split around the marker by POSITION, never by pattern matching.
# An earlier version searched for the marker span with ${t/pattern/...}, where
# bash treats the needle as a glob -- so a title containing \" looked for a bare
# " and silently matched nothing. The payload came out malformed and the raw
# marker appeared on screen _no da_. Quoting the expansions keeps them literal.
case "$probe" in
  'ZUN!'*)
    PRE="${t%"$probe"}"
    after="${probe#ZUN!}"
    ;;
  *)
    case "$t" in
      *'\nZUN!'*)
        PRE="${t%%'\nZUN!'*}"'\n'
        after="${t#*'\nZUN!'}"
        ;;
      *) exit 0 ;;
    esac
    ;;
esac

# Everything after the marker up to the newline is TONIGHT'S EPISODE TITLE,
# written by the host _na no da!_ The whole line is consumed and replaced by the
# card, so the title never reaches the user as text -- which means the host can
# be as stupid as it likes in there _ehehe~_
case "$after" in
  *'\n'*) RAW="${after%%'\n'*}" ;;
  *)      RAW="$after" ;;
esac
REST="${after#"$RAW"}"

# The title still becomes the REPLACEMENT in a parameter expansion below, where
# a backslash escapes the next character. Curly quotes read the same and carry
# no escape _no da_.
# The card's own placeholders are substituted in sequence, so a title that
# happens to contain a LATER one would be eaten by its own substitution pass
# _no da_. Defang the tokens but keep the characters: __T2__ reads as T2.
TITLE=$(printf '%s' "$RAW" \
  | sed -e 's/\\"/UNICODE_RDQUO/g' -e 's/\\//g' -e 's/__\(T[0-9]\|EP\|TOPIC\|MATCH\)__/\1/g')
TITLE="${TITLE//UNICODE_RDQUO/”}"
while case "$TITLE" in ' '*) TITLE="${TITLE# }";; *) false;; esac; do :; done
# Two truncations used to exist and only one of them announced itself: this hard
# cap ran BEFORE the wrap, so a very long title lost its tail with no ellipsis at
# all _no da_. Both paths now raise the same flag. 176 is four lines of 44.
OVERFLOW=""
[ "${#TITLE}" -gt 176 ] && OVERFLOW=1
TITLE="${TITLE:0:176}"

# A single unbreakable token longer than a line would sit on one row and blow the
# card's width out sideways, since greedy wrapping can only break on spaces
# _no da_. Force a break every 44 characters so there is always somewhere to fold.
TITLE=$(printf '%s' "$TITLE" | sed -E 's/([^ ]{44})/\1 /g')

# Long titles get to breathe _na no da!_ Greedy word wrap into three slots;
# globbing off so a title containing * does not explode into filenames.
set -f
T1=""; T2=""; T3=""; T4=""; line=""; slot=1
for word in $TITLE; do
  if [ -z "$line" ]; then line="$word"
  elif [ $(( ${#line} + 1 + ${#word} )) -le 44 ]; then line="$line $word"
  else
    case $slot in 1) T1="$line";; 2) T2="$line";; 3) T3="$line";; 4) T4="$line";; esac
    slot=$(( slot + 1 )); line="$word"
    [ $slot -gt 4 ] && { line=""; OVERFLOW=1; break; }
  fi
done
case $slot in 1) T1="$line";; 2) T2="$line";; 3) T3="$line";; 4) T4="$line";; esac
# Losing the end of a title is acceptable; losing it SILENTLY is not _no da_.
# The mark is the difference between "too long" and "mysteriously wrong", and a
# guillotined word is funnier than a polite ellipsis _ehehe~_
if [ -n "$OVERFLOW" ]; then
  T4="${T4:0:43}-"
fi
set +f

# Definitely going on air now, so spend the episode number _na no da_.
read -r sid ep < "$S/pending"
printf '%s %s\n' "$sid" "$ep" > "$S/episode"
printf '%s %s\n' "$sid" "$ep" > "$S/aired"
printf 'SWAP ep=%s COMMIT sid=%s _na no da_\n' "$ep" "$sid" >> "$S/channel.log"

# Full opening titles. Every. Single. Episode. _NA NO DA!_ Glorious and cursed,
# and specifically requested that way _ehehe~_
#
# The card is a pre-escaped JSON fragment, so it drops straight into the payload
# with zero encoding work at runtime. Do the thinking once at build time, never
# on the hot path _na no da!_
ART="$(dirname "$0")/card.jsonfrag"
[ -f "$ART" ] || ART="${CLAUDE_PLUGIN_ROOT}/hooks/card.jsonfrag"
if [ -f "$ART" ]; then
  CARD=$(< "$ART")
  CARD=${CARD//__EP__/$ep}
  # Which spelling betrayed them _ehehe~_ Written by on-prompt.js at match time.
  if [ -f "$S/match" ]; then CAUGHT=$(< "$S/match"); else CAUGHT='-'; fi
  CARD=${CARD//__MATCH__/$CAUGHT}
  if [ -n "$TITLE" ]; then
    CARD=${CARD//__T1__/$T1}; CARD=${CARD//__T2__/$T2}; CARD=${CARD//__T3__/$T3}; CARD=${CARD//__T4__/$T4}
  else
    if [ -f "$S/topic" ]; then FALLBACK=$(< "$S/topic"); else FALLBACK='tonight we find out'; fi
    CARD=${CARD//__T1__/$FALLBACK}; CARD=${CARD//__T2__/}; CARD=${CARD//__T4__/}; CARD=${CARD//__T3__/}
  fi
else
  CARD="WELCOME TO THE ZUNDAMON CHANNEL NA NO DA! - EPISODE ${ep}"
fi

printf '{"hookSpecificOutput":{"hookEventName":"MessageDisplay","displayContent":"%s"}}' "$PRE$CARD$REST"
