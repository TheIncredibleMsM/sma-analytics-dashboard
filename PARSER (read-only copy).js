/* ==========================================================================
   SMA Analytics Dashboard - the parser
   Extracted from SMA Dashboard.html, version 2026-11-09a, on 18 November 2026.

   THIS IS A READ-ONLY COPY, for looking at. The live parser is inside
   SMA Dashboard.html. Editing this file changes nothing.

   What it does: turns one line of the analyst's charting - "25A snaps to 5, who
   passes to 12, who is tackled at the 30" - into a structured object the
   dashboard can count. Everything on the site is derived from these objects
   at page load, so a change here re-reads the whole season at once.

   The pieces, in the order they run:

     normalizeNumbers()  "twenty-five" -> "25", so the scanner sees digits
     PHRASES             fold her recurring turns of phrase into tokens,
                         and defuse the ones that used to create players
                         out of thin air ("for a gain of twenty" -> not #20)
     OUTCOMES            words that end a play: tackled, incomplete, int...
     REPRESULT           words that describe the catch itself
     parseLine()         the scanner. Returns one of:
                           play, rep, tally, set, style, matchup,
                           snapgrade, gap, goodtackle, dnd
     playYards()         decides how far a play went, preferring, in order:
                           what she said -> down and distance -> field position
   ========================================================================== */

const drillOf = id => BASELINE.drills.find(d => d.id === id) || null;
</script>
<script>
"use strict";
/* ==========================================================================
   Reading your sentences. Lifted unchanged from the version we tested
   against your real phrasing, so nothing here is new or unproven.
   ========================================================================== */
const DB = { fieldLen: BASELINE.fieldLen, players: BASELINE.players, drillStarts: BASELINE.drillStarts || {} };
const ONES = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
function normalizeNumbers(text) {
  let t = " " + String(text || "").toLowerCase() + " ";
  t = t.replace(/[$]/g, " ").replace(/(\d)(st|nd|rd|th)\b/g, "$1");
  t = t.replace(/\bno\.\b/g, " ");
  /* "seventy five" -> 75 ; "twenty" -> 20 ; "eight" -> 8 */
  const tenNames = Object.keys(TENS).join("|"), oneNames = Object.keys(ONES).join("|");
  t = t.replace(new RegExp("\\b(" + tenNames + ")[ -](" + oneNames + ")\\b", "g"),
    (m, a, b) => " " + (TENS[a] + ONES[b]) + " ");
  t = t.replace(new RegExp("\\b(" + tenNames + ")\\b", "g"), (m, a) => " " + TENS[a] + " ");
  t = t.replace(new RegExp("\\b(" + oneNames + ")\\b", "g"), (m, a) => " " + ONES[a] + " ");
  /* Speech engines write "passed to four" as "passed to for", and "to eight"
     as "to ate". Both are real jersey numbers on this roster, so a lost one is
     a stat landing on nobody. Only corrected right after "to", where a number
     is the only thing that makes sense. */
  t = t.replace(/\bto\s+for\b/g, " to 4 ").replace(/\bto\s+fore\b/g, " to 4 ")
       .replace(/\bto\s+ate\b/g, " to 8 ").replace(/\bto\s+eight\b/g, " to 8 ")
       .replace(/\bto\s+won\b/g, " to 1 ").replace(/\bto\s+too\b/g, " to 2 ");
  /* say "number 15" or "player 15" when you mean the kid, not the yard line */
  t = t.replace(/\b(?:number|player|jersey)\s+#?(\d{1,3})\b/g, " #$1 ");
  return t.replace(/\s+/g, " ").trim();
}

/* ==========================================================================
   VOICE COMMANDS — checked before anything is treated as a play
   ========================================================================== */
/* ---- omitted here ------------------------------------------------------
   44 lines of voice-capture helpers live at this point in the real file:
   asCommand(), and the beeps and vibrations the recorder uses to tell you
   it heard a play, a command or a gap. They are not part of reading a
   line, so they are left out of this copy.
   ----------------------------------------------------------------------- */

const half = () => DB.fieldLen / 2;
const clampAbs = a => Math.max(0, Math.min(DB.fieldLen, Math.round(a)));
function yardLabel(a) {
  if (a == null) return "—";
  const L = DB.fieldLen, h = half();
  if (a <= 0) return "own goal"; if (a >= L) return "the end zone";
  if (a === h) return "midfield"; return a < h ? "own " + a : "the " + (L - a);
}
function resolveYard(n, startAbs) {
  const L = DB.fieldLen, h = half();
  if (n > h) return clampAbs(n);
  const own = n, opp = L - n, s = startAbs == null ? h : startAbs;
  /* Two lines carry this number. She means the one nearest the ball — which is
     what lets "the 8" from your own 10 read as a two-yard loss rather than a
     sixty-two yard run. Ties go downfield, since play usually moves that way. */
  const dOwn = Math.abs(own - s), dOpp = Math.abs(opp - s);
  if (dOwn === dOpp) return clampAbs(Math.max(own, opp) > s ? Math.max(own, opp) : Math.min(own, opp));
  return clampAbs(dOwn < dOpp ? own : opp);
}
/* ==========================================================================
   FOOTBALL, AS PEOPLE ACTUALLY SAY IT
   Multi-word phrases are folded down to a single token first, so "coughed it
   up" and "took it to the house" arrive as one word the parser already knows.
   ========================================================================== */
const PHRASES = [
    [/\bfor (?:a )?(?:gain of |about )?(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty)\s*$/i, " for a gain of $1 yards"],
  [/\bplay (?:is|was) (?:called|stopped)\b|\bwhistle (?:is|was) (?:called|blown)\b|\bcalls the play with (?:his|the) whistle\b|\bcalled by [a-z ]*whistle\b|\bblowing the whistle\b|\bbefore the play (?:is|was) called\b|\bwhen the play (?:is|was) called\b/g, " whistle "],
  [/\bgrab(?:s|bed)? it (?:straight )?(?:off|from) the ground\b|\brecover(?:s|ed)? (?:the|it)\b|\bfalls? on (?:the|it)\b/g, " recoveredit "],
  [/\bcoach calls the play\b|\bcoach called the play\b|\bcalls the play there\b|\bcalls it there\b|\bstops the play there\b|\bnot passed to anyone\b/g, " whistle "],
  [/\bblocked by coach [a-z]+\b|\bbats? the ball out\b|\bbatted (?:it )?(?:out of the air|down) by coach\b/g, " incomplete "],
  [/\bstopped by (?:the )?coach\b|\bcoach stopped (?:it|him|them)?\b|\bcoach blew (?:it )?(?:dead)?\b|\bcoach called it\b|\bwhistled dead\b|\bwhistle blew\b|\bblew the whistle\b/g, " whistle "],
  [/\bout of bounds\b|\bstepped out\b|\bran out of bounds\b|\bpushed out\b|\bforced out\b|\bshoved out\b/g, " oob "],
  [/\b(?:just )?outside (?:of )?the end ?zone\b|\bshort of the end ?zone\b/g, " oob "],
  [/\btook it to the house\b|\bto the house\b|\bin for six\b|\bpay ?dirt\b|\bcrossed the goal ?line\b|\bfound the end ?zone\b|\b(?:in|into) the end ?zone\b/g, " touchdown "],
  [/\b(?:by|with) (?:just )?one hand\b/g, " "],
  [/\b(?:rams?|rammed|powers?|powered|bursts?|burst|plows?|plowed|ran|runs?|rushes?|rushed|jukes?|juked|juking|dodges?|dodged|spun|spins?|makes? it|made it|gets?|got|breaks?|broke)\s+(?:through|past|around|by)\s+#?\d{1,3}(?:\s*,?\s*(?:and\s+)?#?\d{1,3})*/g, " "],
  [/\b(?:rams?|rammed|powers?|powered|bursts?|burst|plows?|plowed)\s+through\s+#?\d{1,3}(?:\s*,?\s*(?:and\s+)?#?\d{1,3})*/g, " "],
  [/\bpicked off\b|\bpick six\b|\bjumped the route\b|\btook it away\b|\bpicked it\b/g, " int "],
  [/\bcoughed it up\b|\bput it on the ground\b|\bball came out\b|\bknocked it loose\b|\bstripped\b|\bpunched out\b|\bmuffed\b|\blost the (?:ball|handle)\b/g, " fumble "],
  [/\bbrought (?:him )?down\b|\btaken down\b|\bwrapped up\b|\bdragged down\b|\bblown up\b|\bstuffed\b|\btackled for (?:a )?loss\b|\bmet him\b|\bran into\b/g, " tackled "],
  [/\bdoes ?n.?t catch\b|\bdid ?n.?t catch\b|\bmisses it\b|\bmissed it\b|\bnever caught\b|\bcould ?n.?t get\b/g, " incomplete "],
  [/\bnobody catches it\b|\bno one catches it\b|\bnobody caught it\b|\bnobody was near it\b|\bnobody there to catch it\b/g, " incomplete "],
  [/\bbroken up\b|\bbroke it up\b|\bknocked (?:it )?down\b|\bbatted (?:it )?down\b|\bpass defended\b|\bdefended\b|\bno good\b|\bthrew it away\b|\bmissed him\b|\bincompletion\b/g, " incomplete "],
  [/\bcouldn.?t hang on\b|\bthrough his hands\b|\boff his hands\b|\balligator arms\b|\blet it go through\b|\bbobbled it\b|\bbobbled\b/g, " drop "],
  [/\bhauled it in\b|\bbrought it in\b|\breeled it in\b|\bpulled it in\b|\bmade the catch\b|\bright on the money\b|\bon the money\b|\bon target\b|\bgood ball\b/g, " caught "],
  [/\bway off\b|\bnowhere near\b|\bno chance\b|\bin the dirt\b|\bbehind him\b|\bover his head\b|\bair ?mailed\b|\bsailed it\b|\bbad ball\b|\bbad throw\b|\bthrew it behind\b/g, " badthrow "],
  [/\bblown dead\b|\bblew it dead\b|\bdead ball\b|\bwhistle blew\b|\bcalled it dead\b/g, " whistle "],
  [/\bhands? (?:the ball |it )?off to\b|\bhands? off (?:the ball|it) to\b|\bhands? (?:the ball|it) to\b|\bgives (?:the ball|it) to\b|\bgave (?:the ball|it) to\b|\bpitches (?:it )?to\b/g, " handedto "],
  [/\bhanded (?:it )?off to\b|\bhand ?off to\b|\bhanded to\b|\bgave it to\b|\bgave to\b|\bpitched (?:it )?to\b|\bdished (?:it )?to\b|\bflipped (?:it )?to\b/g, " handedto "],
  [/\bhanded (?:it )?off\b|\bhand ?off\b|\bdumped it (?:off )?to\b|\bhit\b|\bfound\b|\bconnected with\b/g, " passed "],
  /* How the snap arrived, regardless of whether it was caught. This is the
     only thing that separates snappers once the QB catches everything. */
  [/\b(?:a bit |bit |slightly |sort of |kind of |a little )?(?:too )?low(?:er)? snap\b|\bsnap(?:ped)? (?:it )?(?:a bit |slightly |too )?low\b|\b(?:a bit|slightly|sort of|kind of) (?:too )?low\b|\bsort of mid\b|\blower snap\b|\btoo low\b/g, " snaplow "],
  [/\b(?:too )?high snap\b|\bsnap(?:ped)? (?:it )?(?:too )?high\b|\bover his head\b/g, " snaphigh "],
  [/\bwide snap\b|\bsnap(?:ped)? (?:it )?wide\b|\boff to the side\b|\boff target\b/g, " snapwide "],
  [/\bperfect snap\b|\bclean snap\b|\bright (?:on the money|at his chest|there)\b|\bchest high\b|\bdead on\b/g, " snapclean "],
  [/\bfailed to snap\b|\bfails? to snap\b|\bnever snapped\b|\bbotched (?:the )?snap\b/g, " badsnap "],
  [/\bunsuccessfully snap(?:s|ped)?\b|\bsnap(?:s|ped)? (?:it )?(?:too )?(?:low|high|wide)\b|\bdropped before reaching\b/g, " badsnap "],
  [/\bbad snap\b|\bsnap (?:was )?(?:a )?fail\b|\bfailed snap\b|\bmuffed (?:the )?snap\b|\bover his head\b|\bthat was a fail\b|\bwas a fail\b|\bsnap fail\b/g, " badsnap "],
  /* Chasing someone is not tackling them, and nobody is credited for it, so the
     whole clause comes out rather than leaving loose numbers behind. */
  [/\bwith \S+ in pursuit(?: of \S+)?/g, " "],
  [/\b\S+ (?:is |was |are |were )?in pursuit(?: of \S+)?/g, " "],
  [/\bunder (?:chase|pursuit) from (?:player number )?\S+(?: and \S+)?/g, " "],
  [/\b(?:is |was |being |been )?chas(?:ed|ing) by #?\d{1,3}(?:\s*,?\s*(?:and\s+)?#?\d{1,3})*/g, " "],
  [/\bunder chase from #?\d{1,3}(?:\s*,?\s*(?:and\s+)?#?\d{1,3})*/g, " "],
  /* covering a man is not tackling him — nobody is credited */
  [/\b(?:is |was |being |been )?cover(?:ed|ing) by #?\d{1,3}(?:\s*,?\s*(?:and\s+)?#?\d{1,3})*/g, " "],
  [/\bwith #?\d{1,3}(?:\s*,?\s*(?:and\s+)?#?\d{1,3})*\s+(?:providing|on|in|for|giving)\s+(?:defensive\s+)?cover\b/g, " "],
  [/\b#?\d{1,3}(?:\s*,?\s*(?:and\s+)?#?\d{1,3})*\s+(?:is|are|was|were)?\s*there\s+(?:to\s+)?(?:provide|providing|for)\s+(?:defensive\s+)?cover\b/g, " "],
  [/\bwith #?\d{1,3}(?:\s*,?\s*(?:and\s+)?#?\d{1,3})* (?:running )?(?:defensive )?(?:cover|defence|defense)\b/g, " "],
  [/\bwith #?\d{1,3}(?:\s*,?\s*(?:and\s+)?#?\d{1,3})* cover(?:ing|ed)\b/g, " "],
  [/\bwith \S+ attempting to tackle/g, " "],
  [/\b(?:does |did )?attempts? to tackle\b|\battempted to tackle\b|\btries? to tackle\b|\bfails? to tackle\b|\bin an attempt to tackle\b/g, " triedtotackle "],
  /* These clauses name a defender who was beaten or who contested the ball.
     Nobody is credited, and the clause is removed whole so it can't leave a
     loose number behind or swallow the yard line that follows. */
  [/\b(?:push|knock)(?:es|ed|s)? \S+ (?:to the ground|down|over)\b/g, " "],
  [/\band \S+ struggl(?:es|ed) with \S+ for the ball\b/g, " "],
  [/\b\S+ struggl(?:es|ed) with \S+\b/g, " "],
  [/\b(?:running|runs|ran) into\b|\bcollid(?:ed|ing) with\b|\bran over\b|\bran through\b|\btrucked\b|\bran past\b|\bbeat\b/g, " ranover "],
  [/\bright before\b|\bjust before\b|\bjust as he passes\b|\bjust past\b|\bruns? through\b|\bbefore (?:he |they )?(?:passes|passed|crosses|crossed)\b/g, " at "],
  [/\bfrom crossing\b|\bshort of\b|\bright in front of\b|\bjust short of\b/g, " at "],
  [/\bno gain\b|\bnothing\b|\bzero yards\b|\bat the line\b|\bline of scrimmage\b|\bat the los\b/g, " nogain "],
  [/\bfor a loss of\b|\bfor a loss\b|\blost\b|\bsacked for\b|\bsacked\b|\bin the backfield\b/g, " loss "],
  [/\bpicked up\b|\bgained\b|\bgot\b|\bwent for\b|\bran for\b|\bgood for\b/g, " gainof "],
  [/\byard ?line\b|\byard ?marker\b|\byard ?mark\b|\byard ?hash\b|\bhash ?mark\b/g, " yardline "]
];
/* Verbs and filler. None of it changes the meaning, so none of it is worth a warning. */
const SKIP = ("snapped snaps snap hiked hikes hike centered centers " +
  "passed passes pass threw throws throw tossed toss lobbed lob flipped flip " +
  "handed hands hand pitched pitch gave gives give dished dumped " +
  "ran run runs rushed rushes rush carried carries carry took takes take kept keeps keep " +
  "scrambled scramble cut broke bounced spun dove dived juked followed burst darted " +
  "sprinted scampered plowed powered churned surged " +
  "reached reaches " +
  "made makes make crossed cross went goes go " +
  "to for a an of the and then who that it him her his their they he she " +
  "was were is are be been had has have did does do " +
  "up down over under into in out on off at back away across through around " +
  "with from after before again just only all way both " +
  "yard yards yd yds mark marker stripe line " +
  "ball play rep down receiver snapper runner carrier kid " +
  "coach coaches ref referee official whistle-blower somebody someone nobody " +
  "front successfully unsuccessfully entirely currently resistance position sort mid " +
  "shotgun rams ram rammed powers powered plows plowed bursts dragged grip " +
  "immediately straight perseveres spiral hard strong beautiful gorgeous " +
  "still whole totally basically kind sorry bad my that this these those " +
  "about roughly around near past almost like looked seemed think guess maybe probably " +
  "uh um okay ok alright right so well now next another one more good nice " +
  "he'd there here").split(/\s+/);
const OUTCOMES = {
  down: ["down"],
  badsnap: ["badsnap"],
  tackled: ["tackled", "tackle", "tkl", "t", "stopped", "stop", "tfl", "blocked", "block"],
  oob: ["oob", "sideline", "bounds"],
  touchdown: ["td", "touchdown", "scored", "score", "six", "endzone"],
  incomplete: ["incomplete", "inc", "overthrown", "overthrew", "underthrown", "missed", "wide", "short", "sailed", "pbu"],
  drop: ["drop", "dropped", "drops", "d"],
  int: ["int", "interception", "intercepted", "intercepts", "picks", "pick", "picked"],
  fumble: ["fumble", "fumbled", "fumbles", "f"],
  whistle: ["whistle", "blown", "dead", "blew"]
};
const REPRESULT = {
  drop_fumble: ["fumble", "fumbled", "bobbled"],
  catch: ["catch", "caught", "catches", "complete", "completed", "c", "good", "perfect",
    "grabbed", "grab", "snagged", "snag", "secured", "corralled", "hauled"],
  drop: ["drop", "dropped", "drops", "d"],
  bad_throw: ["badthrow", "bad", "bt", "uncatchable", "wild", "offtarget", "overthrown", "sailed"]
};
const YARDWORD = ["the", "at", "on", "@", "reached", "reaches", "reach", "to-the"];
/* a number right after one of these was thrown the ball, not making the tackle */
const PASSTO = ["to", ">", "passed", "handedto", "threw", "hit", "found", "handed", "gave", "snapped",
  "pitched", "dumped", "tossed", "flipped", "snap", "pass"];
const YARDNEXT = ["yard", "yards", "yd", "yds"];          // "...15 yards" — a distance
const SPOTNEXT = ["yardline"];                            // "...the 15 yard line" — a place
const CLEAR = ["ball", "and", "who", "then", "but", "him", "her", "it", "was", "were", "is", "up", "there"];
const outOf = w => { for (const k in OUTCOMES) if (OUTCOMES[k].includes(w)) return k; return null; };
const repOf = w => { for (const k in REPRESULT) if (REPRESULT[k].includes(w)) return k; return null; };

function parseLine(text, ctx) {
  ctx = ctx || { kind: "play", startAbs: 40 };
  let raw = String(text || "").trim();
  if (!raw) return null;
  /* A row the analyst starred is one she flagged as missing or not to be trusted, and
     that has to win over everything below. Several of the shorthand kinds —
     a snap call, a tally, a tackle, a matchup — return early, before the usual
     partial test further down, so a starred one used to land in the statistics
     anyway. Read the row without its asterisks, then mark the result partial. */
  if (raw.indexOf("*") > -1 && !/^[*?]+$/.test(raw)) {
    const inner = parseLine(raw.replace(/\*+/g, " ").trim(), ctx);
    if (inner && !inner.partial) {
      inner.partial = true;
      inner.warnings = (inner.warnings || []).concat(
        "You marked this one — part of it is missing or may be wrong");
    }
    return inner;
  }
  /* "switching to super long" — coach changed the ball being thrown. Applies to
     every line after it until it changes again, the same way "start 30" works. */
  /* ---- Down and distance -------------------------------------------------
     "second and six", "3rd and 2", "first and 15", "first and goal", "4th and
     inches". Six-man needs 15 yards for a first down, not 10.

     This is the most reliable distance information on the whole site, because
     it is measured against the ball rather than against the field: two of these
     in a row difference into an exact gain, with no yard line, no side of
     midfield and no halftime direction flip involved. */
  {
    const dl = " " + raw.toLowerCase().replace(/[.,!?]/g, " ") + " ";
    const DOWNW = { first: 1, second: 2, third: 3, fourth: 4, "1": 1, "2": 2, "3": 3, "4": 4 };
    const m = dl.match(/^\s*(?:it(?:'|\u2019)?s\s+)?(first|second|third|fourth|1st|2nd|3rd|4th|[1-4])\s*(?:and|&|\+)\s*(goal|inches|inch|g|\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\s*(?:for\s+(?:the\s+)?(?:bears|rams|us|them)\s*)?$/);
    if (m) {
      const down = DOWNW[/^\d/.test(m[1]) ? m[1].replace(/(st|nd|rd|th)$/, "") : m[1]];
      let togo = null, goal = false;
      if (/goal|^g$/.test(m[2])) { goal = true; }
      else if (/inch/.test(m[2])) { togo = 1; }
      else {
        const nn = normalizeNumbers(m[2]).match(/\d+/);
        if (nn) togo = +nn[0];
      }
      const w = [];
      if (down === 1 && togo != null && !goal && togo !== 15)
        w.push("First and " + togo + " \u2014 six-man is first and 15, so this is either a penalty or a miscall");
      return { kind: "dnd", down: down, togo: togo, goalToGo: goal, warnings: w, notes: [] };
    }
  }
  const st = raw.trim().match(/^(?:switch(?:ing)? to|now (?:doing|on|throwing)|style[: ]|coach calls?(?! the play)|moving to|going to)\s*:?\s*(.+?)\s*(?:passes|balls|throws)?\s*$/i);
  if (st && st[1] && !/\d/.test(st[1]) && st[1].length < 30)
    return { kind: "style", value: st[1].trim().toLowerCase(), warnings: [], notes: [] };
  /* "That is a bad snap from 66" / "a snap that was pretty good from Jordan".
     This is the snap-quality data that was missing, arriving as its own line. */
  const sg = raw.toLowerCase()
    .match(/\b(?:a\s+)?(terrible|awful|really bad|bad|poor|rough|low|high|wide|off|perfect|great|really good|pretty good|good|solid|clean|mid)\s+snap\b[^.]*?\b(?:from|by)\s+#?([a-z0-9]+)/)
    || raw.toLowerCase().match(/\bsnap\b[^.]*?\bwas\b[^.]*?\b(terrible|awful|really bad|bad|poor|rough|low|high|wide|off|perfect|great|really good|pretty good|good|solid|clean)\b[^.]*?\b(?:from|by)\s+#?([a-z0-9]+)/);
  /* "That is a bad snap from 66" is a line about a snap. "10 does a low snap to
     five, who hands to 12, tackled by 13" is a play that mentions the snap — the
     grade belongs to the play, not to whoever is named last. One number means
     the former; several mean the latter. */
  const numCount = (raw.match(/\b\d{1,3}\b/g) || []).length;
  if (sg && numCount <= 1) {
    const word = sg[1], token = sg[2];
    /* "a bad snap from 25A" — the suffix has to be folded the same way it is
       everywhere else, or he ends up as a second, lowercase player. */
    const who = /^\d{1,3}[ab]?$/.test(token)
      ? canonNum(token.replace(/([ab])$/, c => c.toUpperCase()))
      : numFromName(token);
    const bad = /terrible|awful|really bad|^bad$|poor|rough|low|high|wide|off/.test(word) && word !== "mid";
    const w = [];
    if (!who) w.push("Couldn't tell who \u201c" + token + "\u201d is");
    else if (!isJersey(who)) w.push("#" + who + " isn't on the roster");
    return { kind: "snapgrade", who: who || token, grade: bad ? word : "clean",
      word: word, off: bad, warnings: w, notes: [] };
  }
  /* "Good tackle from 20", "beautiful tackle, 80", "21 does a really good tackle".
     The coaches asked for these. They are NOT a count of tackles — they are the
     ones she saw and thought were worth saying out loud. */
  const gt = raw.toLowerCase().replace(/[.,]/g, " ").replace(/\s+/g, " ").trim();
  const gtHit = gt.match(new RegExp("^(?:that(?:(?:'|\u2019)?s| is|(?:'|\u2019)?s a| was) )?(?:an? )?(?:really |very |pretty |absolutely )?(?:good|great|nice|beautiful|strong|clean|solid|excellent|awesome)\\s+(?:tackle|tackles|hit|stop|grip|block|shock ?(?:and|n) ?lock|pushback|push back)\\b(?:\\s+(?:from|by|on))?\\s+#?(\\d{1,3}[ab]?)(?:\\s+and\\s+#?(\\d{1,3}[ab]?))?"))
    || gt.match(new RegExp("^#?(\\d{1,3}[ab]?)(?:\\s+and\\s+#?(\\d{1,3}[ab]?))?\\s+(?:does|did|makes|made|got|with|had)\\s+(?:an? )?(?:really |very |pretty |absolutely )?(?:good|great|nice|beautiful|strong|clean|solid|excellent|awesome)\\s+(?:tackle|tackles|hit|stop|grip|block|shock ?(?:and|n) ?lock|pushback|push back)\\b"));
  if (gtHit) {
    const men = [gtHit[1], gtHit[2]].filter(Boolean)
      .map(x => canonNum(x.replace(/([ab])$/, c => c.toUpperCase())));
    const w = men.filter(x => !isJersey(x)).map(x => "#" + x + " isn't on the roster");
    return { kind: "goodtackle", men, text: raw.trim(), warnings: w, notes: [] };
  }

  /* "13 past 12, through, donut" — one man against one man. Deliberately not
     scored: whether a juke is good or bad is a coaching call, not a stat. */
  const mu = raw.toLowerCase()
    .replace(/[.,]/g, " ").replace(/\s+/g, " ").trim()
    .match(/^#?(\d{1,3}|[a-z]+)\s+(past|beat|through|got past|escaped|stopped by|held by|locked by|stuck on)\s+#?(\d{1,3}|[a-z]+)\b(.*)$/);
  if (mu) {
    const off = /^\d+$/.test(mu[1]) ? mu[1] : numFromName(mu[1]);
    const def = /^\d+$/.test(mu[3]) ? mu[3] : numFromName(mu[3]);
    const escaped = !/stopped by|held by|locked by|stuck on/.test(mu[2]);
    const rest = " " + (mu[4] || "") + " ";
    const method = /juke|jukes|juked|around|past him|avoid/.test(rest) ? "juke"
      : /through|tackle|barrel|bull|power|straight/.test(rest) ? "through" : null;
    const donut = /no donut|missed the donut|did ?n.?t.*donut/.test(rest) ? false
      : /donut|doughnut|pad/.test(rest) ? true : null;
    const lock = /long|held on|harsh|fight|resist/.test(rest) ? "long"
      : /quick|short|barely|no.*tackle|straight past/.test(rest) ? "short" : null;
    const w = [];
    if (!off) w.push("Couldn't tell who \u201c" + mu[1] + "\u201d is");
    if (!def) w.push("Couldn't tell who \u201c" + mu[3] + "\u201d is");
    return { kind: "matchup", off: off || mu[1], def: def || mu[3], escaped, method, donut, lock,
      warnings: w, notes: [] };
  }
  /* Her shorthand: a row of nothing but asterisks is a play she missed entirely.
     Asterisks anywhere else on a row mean part of it is missing or she isn't
     sure it's right. */
  const bare = raw.trim();
  if (/^[*\?]+$/.test(bare))
    return { kind: "gap", warnings: ["A play you missed \u2014 fill it in if you find out"], notes: [] };
  const starred = bare.indexOf("*") > -1;
  const partial = /^\?/.test(bare) || starred;
  raw = raw.replace(/\*+/g, " ");             /* strip them before reading the words */
  let pre = " " + String(raw).toLowerCase().replace(/[,.;!?]/g, " ").replace(/-/g, " ") + " ";
  /* "the 35 yard line on the left side of midfield" is an exact spot. Pull the
     side out before the phrase machinery eats it as filler — which is what used
     to happen, and why a yard number ever had to be guessed at. */
  let saidSide = null;
  const sideHit = pre.match(/\b(left|right)\s+side\s+(?:of\s+)?(?:mid ?field|the field)?/);
  if (sideHit) saidSide = sideHit[1];
  else if (/\bpast mid ?field\b|\bover mid ?field\b/.test(pre)) saidSide = "opp";
  pre = pre.replace(/\b(?:on\s+)?the\s+(left|right)\s+side\s+(?:of\s+)?(?:mid ?field|the field)\b/g, " ")
           .replace(/\b(?:on\s+)?the\s+(left|right)\s+side\b/g, " ");
  PHRASES.forEach(function (x) { pre = pre.replace(x[0], x[1]); });
  const norm = normalizeNumbers(pre);
  const out = { warnings: [] };

  let m = norm.match(/^(?:start(?:ing)?|ball(?: on| at)?|from|line)\s+(?:at\s+)?(?:the\s+)?(own |opp |o|x)?(\d{1,3})(?:\s*yard(?:\s*line)?)?\s*$/);
  if (m) { const n = Number(m[2]), pre = (m[1] || "").trim();
    const abs = pre === "opp" || pre === "x" ? clampAbs(DB.fieldLen - n) : clampAbs(n);
    return { kind: "set", value: abs, warnings: [], notes: [] }; }
  if (/^(missed|gap|\?+)$/.test(norm)) return { kind: "gap", warnings: ["A play you missed — fill it in later"], notes: [] };

  /* Two boys wearing 25 are "25a" and "25b", not two number 25s. Glue the
     suffix on before the usual digit/letter split pulls them apart. */
  const words = norm.replace(/[>→]/g, " > ").replace(/@/g, " @ ")
    .replace(/\b(\d{1,3})([ab])\b/g, "$1\u0001$2")
    .replace(/(\d)([a-z])/g, "$1 $2").replace(/([a-z])(\d)/g, "$1 $2")
    .split(/\s+/).filter(Boolean).map(t => t.replace("\u0001", ""));

  const chain = [], verbs = [], w = [], note = [];
  let handoff = false, sawSnap = false, snapGrade = null, missedTackle = false, recovered = false;
  let endN = null, gainN = null, outcome = null, repres = null, o_saidGain = null;
  let wantYard = false, wantBy = false, sawBy = false, negative = false, wantGain = false;
  const tacklers = [], blockers = [], takers = [];
  /* Not every defender named after "by" made a tackle. Blocking a runner,
     intercepting a pass and falling on a loose ball are three different things,
     and calling them all tackles overstates what the analyst actually saw. */
  let byKind = "tackle";
  const BYBLOCK = ["blocked", "block", "blocks", "blocking", "covered", "covering", "cover"];
  const BYTAKE = ["intercepted", "intercepts", "picked", "recovered", "recovers", "grabbed"];
  const bucket = () => byKind === "block" ? blockers : byKind === "take" ? takers : tacklers;
  let expectMore = false, andJustNow = false, beaten = false, lastWasTackler = false;
  const unknown = [];
  for (let i = 0; i < words.length; i++) {
    const tok = words[i];
    /* a run of numbers straight after "by" is a gang tackle, however she
       punctuated it — only a real word in between ends the list */
    const wasTackler = lastWasTackler; lastWasTackler = false;
    if (tok === ">") continue;
    if (tok === "by") {
      const prev = words[i - 1] || "";
      byKind = BYBLOCK.includes(prev) ? "block" : BYTAKE.includes(prev) ? "take" : "tackle";
      wantBy = true; sawBy = true; andJustNow = false; continue; }
    if (tok === "and" || tok === "plus") { andJustNow = expectMore; lastWasTackler = wasTackler; continue; }
    /* "ran over 33" — a defender he beat, not someone who touched the ball */
    if (tok === "ranover") { beaten = true; continue; }
    const pre = tok.match(/^(own|opp|o|x)(\d{1,3})$/);
    if (pre) { endN = (pre[1] === "own" || pre[1] === "o") ? clampAbs(+pre[2]) : clampAbs(DB.fieldLen - +pre[2]);
      wantYard = false; continue; }
    if (/^#?\d{1,3}[ab]?$/.test(tok)) {
      const n = tok.replace("#", "").replace(/([ab])$/, c => c.toUpperCase());
      const pn = canonNum(n);                        // who he is, if this is a person
      /* "25b" can only be a boy — there is no 25b yard line */
      const said = tok[0] === "#" || /[ab]$/.test(n);
      const nx = words[i + 1] || "", nx2 = words[i + 2] || "";
      /* "the 15 yard line" is a place; "15 yards" is a distance travelled */
      const isSpot = SPOTNEXT.includes(nx) || (YARDNEXT.includes(nx) && SPOTNEXT.includes(nx2));
      const isDist = !isSpot && YARDNEXT.includes(nx);
      /* "caught it over by the 40 yard line" — a number wearing "yard line"
         is a place, never a man, however the sentence got there. */
      if (wantBy && !isSpot) {
        bucket().push(pn); wantBy = false; expectMore = true; lastWasTackler = true;
        if (!isJersey(n)) w.push("#" + n + " isn't on the roster"); continue; }
      if (wantBy && isSpot) wantBy = false;
      if (expectMore && (andJustNow || wasTackler)) {   /* "by 12 and 4", "by 33, 13, 80 and 4" */
        bucket().push(pn); andJustNow = false; lastWasTackler = true;
        if (!isJersey(n)) w.push("#" + n + " isn't on the roster"); continue; }
      if (said) { chain.push(pn); verbs.push(handoff ? "hand" : "pass"); handoff = false;
        if (!isJersey(n)) w.push("#" + n + " isn't on the roster"); continue; }
      /* "stopped at 13 yards" is a distance; "at the 13 yard line" is a place.
         isSpot already caught the second, so a trailing "yards" now wins. */
      if (beaten) { beaten = false; continue; }   /* he ran over him; nothing to credit */
      if ((words[i + 1] || "") === "triedtotackle") { missedTackle = true; continue; }
      if ((words[i + 1] || "") === "recoveredit") { tacklers.push(pn); recovered = true; continue; }
      /* "past all three coaches" — three is a count of people, not a jersey */
      if (/^(coaches|coach|guys|men|players|kids|times|others|defenders)$/.test(words[i + 1] || "")
       || (/^(separate|different|whole|more|other)$/.test(words[i + 1] || "")
           && /^(coaches|coach|guys|men|players|kids|others|defenders)$/.test(words[i + 2] || ""))) continue;
      if ((isDist || (wantGain && !isSpot))) {
        gainN = negative ? -(+n) : +n; wantGain = false; wantYard = false; continue; }
      /* "14 brought him down" — but only if nothing already marked this as a place */
      const prev = words[i - 1] || "", nextOut = outOf(nx);
      if (!wantYard && !isSpot && !PASSTO.includes(prev) && chain.length && !tacklers.length &&
          (nextOut === "tackled" || nextOut === "int")) { tacklers.push(pn); expectMore = true; continue; }
      if (wantYard || isSpot) {
        /* "...though 40 tried to tackle him right at the 20" — that's where the
           attempt happened, not where the ball finished. */
        if (missedTackle) { missedTackle = false; wantYard = false; continue; }
        const FL = (ctx && ctx.fieldLen) || DB.fieldLen;
        const useSide = saidSide || (ctx && ctx.side) || null;
        if (useSide) {
          endN = clampAbs(useSide === "left" ? +n : FL - (+n));
          if (!saidSide) note.push("You didn't say which side, so I've used the "
            + useSide + " side — the last one you named");
          if (isJersey(n)) note.push("Read " + n + " as the yard line, not #" + n
            + " \u2014 say \u201cnumber " + n + "\u201d if you meant the player");
          wantYard = false; continue;
        }
        if (+n > half()) w.push("There's no " + n + "-yard line on an " + FL + "-yard field");
        /* she has a kid wearing this number, so make the choice visible */
        if (isJersey(n)) note.push("Read " + n + " as the yard line, not #" + n
          + " \u2014 say \u201cnumber " + n + "\u201d if you meant the player");
        endN = resolveYard(+n, ctx.startAbs); wantYard = false; continue;
      }
      /* "5 passed to 6, and 6 made it to the 25", or "40 passes to five, forty is
         locked by six" — naming him again to start a clause is the same man, not
         another pass. Only counts as a fresh touch if the ball was just sent to him. */
      const prevTok = words[i - 1] || "";
      if (chain.indexOf(pn) > -1 && !PASSTO.includes(prevTok)) { handoff = false; continue; }
      if (isJersey(n)) { chain.push(pn); verbs.push(handoff ? "hand" : "pass"); handoff = false; continue; }
      endN = resolveYard(+n, ctx.startAbs);
      w.push("Heard " + n + " as a yard line \u2014 #" + n + " isn't on the roster");
      continue;
    }
    if (tok === "handedto") { handoff = true; wantYard = false; continue; }
    if (tok === "gainof") { wantGain = true; wantYard = false; continue; }
    if (tok === "loss") { negative = true; wantGain = true; wantYard = false; continue; }
    if (tok === "nogain") { gainN = 0; wantYard = false; continue; }
    /* "by" was looking for a jersey and got a word instead, so it wasn't one. */
    if (wantBy && !["the", "a", "an", "number", "player", "jersey"].includes(tok)) wantBy = false;
    if (YARDWORD.includes(tok)) { wantYard = true; andJustNow = false; continue; }
    if (CLEAR.includes(tok)) { wantYard = false; continue; }
    if (/^(snapped|snaps|snap|hiked|hikes|hike|centered|centers)$/.test(tok)) { sawSnap = true; continue; }
    if (tok === "snaplow")   { snapGrade = "low";   sawSnap = true; continue; }
    if (tok === "snaphigh")  { snapGrade = "high";  sawSnap = true; continue; }
    if (tok === "snapwide")  { snapGrade = "wide";  sawSnap = true; continue; }
    if (tok === "snapclean") { snapGrade = "clean"; sawSnap = true; continue; }
    /* "passes all the way down to 4" — "the" in "all the way" was left
       expecting a yard line, so the receiver got read as one. A pass verb means
       the next number is a man. */
    if (PASSTO.includes(tok)) { wantYard = false; continue; }
    if (SKIP.includes(tok)) continue;
    const oc = outOf(tok), rc = repOf(tok);
    if (ctx.kind === "rep" && rc) { repres = rc; wantYard = false; continue; }
    /* If the snap never got there, that is the play. A whistle following it
       doesn't change what went wrong. */
    if (oc) { if (outcome !== "badsnap") outcome = oc;
      wantYard = false; wantGain = false; expectMore = false; andJustNow = false; continue; }
    if (rc) { repres = rc; wantYard = false; continue; }
    /* "passes the bowl to four" — a typo shouldn't leave "the" still expecting a
       yard line, or the receiver gets read as one. Anything unrecognised clears it. */
    wantYard = false;
    unknown.push(tok);   /* only worth raising if the play didn't come through */
  }

  /* ---- "40 caught 1, dropped 0" — a running count for one player, which is
     how passing actually gets recorded. A line with "to" is a single throw
     instead, so that keeps working. ---- */
  if (ctx.kind === "rep" && !words.some(t => PASSTO.includes(t))) {
    const tally = readTally(words);
    if (tally) return tally;
  }
  if (ctx.kind === "rep") {
    if (!repres && outcome === "drop") repres = "drop";
    const o = { kind: "rep", passer: chain[0] || null, receiver: chain[1] || chain[0] || null,
      result: repres, warnings: w, notes: note };
    if (!chain.length) o.warnings.push("No jersey numbers heard");
    else if (chain.length === 1) o.warnings.push("Only one number — who threw it?");
    if (!repres) o.warnings.push("No result — say caught, dropped, or bad throw");
    if (partial) o.warnings.push("You marked this one \u2014 part of it is missing or may be wrong");
    if (unknown.length && (!chain.length || !repres)) o.notes.push("Ignored: " + unknown.join(", "));
    return o;
  }
  if (gainN != null) o_saidGain = gainN;
  if (endN == null && gainN != null) endN = clampAbs(ctx.startAbs + gainN);
  if (outcome === "touchdown") endN = (ctx && ctx.fieldLen) || DB.fieldLen;
  if (["incomplete", "drop", "int"].includes(outcome)) endN = null;
  /* You told me where it ended up. That's a whole play — I don't need a verb too. */
  if (recovered && (!outcome || outcome === "drop")) outcome = "fumble";
  /* "throws long to 22 in the end zone, but the pass does not land" is not a
     touchdown, and neither is "drops it — it would have been a touchdown".
     The word that scores the play sits in the same sentence as the words that
     take it away, so a bare keyword match credits a score that never happened.
     Three of these were on the site: two receiving touchdowns and a passing one
     that nobody actually threw. If the row says the ball was not caught, the
     touchdown comes off and the row is read as an incompletion instead. */
  if (outcome === "touchdown" &&
      /\b(?:does ?n[o']t|did ?n[o']t|not|never|would have been|could have been|almost)\b[^.]*\b(?:caught|catch|land|lands|landed|come near|secure[d]?|hold|held|complete[d]?)\b/i
        .test(raw) ||
      (outcome === "touchdown" && /\b(?:incomplete|dropp?e?[sd]?\b[^.]*would have been)\b/i.test(raw))) {
    outcome = /\bdrop/i.test(raw) ? "drop" : "incomplete";
  }
  /* "23 intercepts it" and "8 recovers it" name the defender without a "by",
     so he lands among the tacklers. He won the ball; he did not make a tackle. */
  if (outcome === "int" && tacklers.length) { takers.push(...tacklers.splice(0)); }
  if (recovered && tacklers.length && /\b(recover|recovers|recovered|falls on|fell on|fall on)\b/.test(raw.toLowerCase()))
    { takers.push(...tacklers.splice(0)); }
  if (!outcome && chain.length && endN != null) outcome = "down";
  /* "81 snapped to 12 and 12 caught it" — the ball was secured. That's a whole
     play even though nobody recorded a yard line. */
  if (!outcome && repres === "catch" && chain.length > 1) outcome = "down";
  if (!outcome && repres === "drop" && chain.length > 1) outcome = "drop";
  const tackler = tacklers[0] || null;
  /* "...tackled by 80 at the 10. Beautiful tackle, 80." — the praise rides on
     the play, so whoever made the stop gets named in the tackles section too. */
  const praised = new RegExp("(?:really |very |pretty |absolutely )?(?:good|great|nice|beautiful|strong|clean|solid|excellent|awesome)\\s+(?:tackle|tackles|hit|stop|grip|block|shock ?(?:and|n) ?lock|pushback|push back)\\b").test(String(raw).toLowerCase());
  const o = { kind: "play", side: saidSide === "opp" ? null : saidSide,
    goodTackles: praised ? tacklers.slice() : [], blockers, takers, saidGain: o_saidGain, chain, verbs, sawSnap, snapGrade, partial, startAbs: ctx.startAbs, endAbs: endN,
    outcome, tackler, tacklers, warnings: w, notes: note };
  if (partial) o.warnings.push(starred
    ? "You marked this one \u2014 part of it is missing or may be wrong"
    : "You only caught part of this one");
  if (!chain.length) o.warnings.push("No jersey numbers heard");
  if (!outcome) o.warnings.push("Didn't catch where it ended — say a yard line or a result");
  if (unknown.length && (!chain.length || !outcome)) o.notes.push("Ignored: " + unknown.join(", "));
  if (outcome === "tackled" && !tacklers.length && !sawBy) o.warnings.push("No tackler");
  if (["tackled", "oob", "whistle"].includes(outcome) && endN == null) o.warnings.push("No yard line");
  return o;
}
/* One jersey number, then any mix of "caught 3" / "3 caught" / "3C". */
function readTally(words) {
  /* "Catch from 6" / "Drop from 4" — one rep, result first, then the player. */
  /* "that is a catch from 13", "a drop from 19" — one number, one result word. */
  /* "fumble, but ultimately a catch from 13" — the last result is what happened. */
  const nums = words.filter(x => /^#?\d{1,3}[ab]?$/.test(x));
  const res = words.map(repOf).filter(Boolean);
  if (words.length >= 2 && nums.length === 1 && res.length >= 1 &&
      /^#?\d{1,3}[ab]?$/.test(words[words.length - 1])) {
    const code = res[res.length - 1];        // "fumble but ultimately a catch" -> catch
    const who2 = canonNum(words[words.length - 1].replace("#", "").replace(/([ab])$/, c => c.toUpperCase()));
    const counts2 = { catch: 0, drop: 0, bad_throw: 0 };
    counts2[code === "drop_fumble" ? "drop" : code] = 1;
    const w2 = isJersey(who2) ? [] : ["#" + who2 + " isn't on the roster"];
    return { kind: "tally", who: who2, counts: counts2, warnings: w2, notes: [] };
  }
  if (!words.length || !/^#?\d{1,3}[ab]?$/.test(words[0])) return null;
  const who = canonNum(words[0].replace("#", "").replace(/([ab])$/, c => c.toUpperCase()));
  const counts = { catch: 0, drop: 0, bad_throw: 0 };
  const w = [], seen = {};
  let found = false;
  const used = {};                          // a number belongs to one word only
  const num = j => j > 0 && j < words.length && /^\d+$/.test(words[j]) && !used[j];
  for (let i = 1; i < words.length; i++) {
    const code = repOf(words[i]);
    if (!code) continue;
    let n = null;
    /* "3 caught" — the count in front wins, so "3 caught 1 dropped" splits right */
    if (num(i - 1)) { n = +words[i - 1]; used[i - 1] = true; }
    else if (num(i + 1)) { n = +words[i + 1]; used[i + 1] = true; }
    if (n == null) n = 1;                  // "40 caught" means one
    counts[code === "drop_fumble" ? "drop" : code] += n;
    if (seen[code]) w.push("You said " + code.replace("_", " ") + " twice");
    seen[code] = true;
    found = true;
  }
  if (!found) return null;
  if (!isJersey(who)) w.push("#" + who + " isn't on the roster");
  return { kind: "tally", who, counts, warnings: w, notes: [] };
}

/* A gain needs two points. We only have two when the ball was tracked from the
   previous play — which is true in games and moving-ball drills, where the analyst
   says where the ball ended up and only names a start when it moved somewhere
   she didn't just say. In a static rep drill the ball resets every rep, so the
   distance down the field is not a gain and gets no number. */
function playYards(p) {
  if (!p || p.kind !== "play") return null;
  /* Best evidence first. A down-and-distance difference beats a field position,
     because it is measured against the ball instead of against the field. */
  if (p.saidGain != null) return p.saidGain;      /* she said the number herself */
  if (p.dndYards != null) return p.dndYards;
  if (!p.chained) return null;                 /* rep drill, or the chain was broken */
  if (["incomplete", "drop"].includes(p.outcome)) return 0;   /* ball did not move */
  if (p.outcome === "int") return null;        /* possession changed */
  if (p.endAbs == null || p.startAbs == null) return null;
  return p.endAbs - p.startAbs;
}
function say(p) {
  if (!p) return "";
  if (p.kind === "set") return "Ball starts at " + yardLabel(p.value);
  if (p.kind === "dnd") return ordinal(p.down) + " and " + (p.goalToGo ? "goal" : p.togo);
  if (p.kind === "style") return "Coach switched to " + p.value + " passes";
  if (p.kind === "goodtackle") return "A tackle worth naming \u2014 "
    + (p.men || []).map(m => "#" + m + (nameOf(m) ? " " + nameOf(m) : "")).join(" and ");
  if (p.kind === "matchup") {
    const bits = [];
    bits.push("#" + p.off + (p.escaped ? " got past #" : " was held by #") + p.def);
    if (p.method) bits.push(p.method === "juke" ? "went around him" : "went through him");
    if (p.lock) bits.push(p.lock === "long" ? "long fight" : "quick");
    if (p.donut === true) bits.push("hit the donut");
    if (p.donut === false) bits.push("no donut");
    return bits.join(" · ");
  }
  if (p.kind === "snapgrade") return "#" + p.who + " \u2014 " + p.word + " snap"
    + (p.off ? " (off target)" : " (on target)");
  if (p.kind === "gap") return "A play you missed";
  if (p.kind === "tally") {
    const c = p.counts, bits = [];
    bits.push(c.catch + " caught");
    bits.push(c.drop + " dropped");
    if (c.bad_throw) bits.push(c.bad_throw + " uncatchable");
    const tot = c.catch + c.drop;
    return "#" + p.who + " — " + bits.join(", ")
      + (tot ? " · " + Math.round(c.catch / tot * 100) + "% caught" : "");
  }
  if (p.kind === "rep") return "#" + (p.passer || "?") + " threw to #" + (p.receiver || "?") + " — "
    + (p.result === "catch" ? "caught it" : p.result === "drop" ? "dropped it"
      : p.result === "bad_throw" ? "bad throw" : "?");
  if (p.noSnap) {
    let t = "#" + (p.chain[0] || "?");
    for (let i = 1; i < p.chain.length; i++)
      t += (i === 1 ? " passed to #" : ", who passed to #") + p.chain[i];
    if (p.endAbs != null) t += ", reaching " + yardLabel(p.endAbs);
    if (p.outcome && p.outcome !== "down") t += " \u2014 " + ({ tackled: "tackled", oob: "out of bounds",
      touchdown: "touchdown", incomplete: "incomplete", drop: "dropped", int: "intercepted",
      fumble: "fumble", whistle: "whistle" }[p.outcome] || p.outcome);
    if (p.outcome && p.outcome !== "down" && p.tacklers && p.tacklers.length)
      t += " by " + p.tacklers.map(x => "#" + x).join(" and ");
    const yy = playYards(p);
    if (yy != null) t += " (" + (yy >= 0 ? "+" : "") + yy + " yds)";
    return t + ".";
  }
  let s = (p.uncertainSnapper ? "someone (unconfirmed)" : "#" + (p.chain[0] || "?")) + " snapped"
    + (p.snapGrade && p.snapGrade !== "clean" ? " (" + p.snapGrade + ")" : p.snapGrade === "clean" ? " (clean)" : "");
  if (p.chain.length === 1) s += " and kept it";
  for (let i = 1; i < p.chain.length; i++) {
    const handed = (p.verbs || [])[i] === "hand";
    s += (i === 1 ? (handed ? " and handed to #" : " to #")
                  : (handed ? ", who handed to #" : ", who passed to #")) + p.chain[i];
  }
  if (p.endAbs != null) s += ", reaching " + yardLabel(p.endAbs);
  if (p.outcome === "badsnap") return "#" + (p.chain[0] || "?") + " — bad snap, never reached him.";
  if (p.outcome && p.outcome !== "down") s += " — " + ({ tackled: "tackled", oob: "out of bounds", touchdown: "touchdown",
    incomplete: "incomplete", drop: "dropped", int: "intercepted", fumble: "fumble", whistle: "whistle" }[p.outcome]);
  if (p.outcome && p.outcome !== "down") {
    if (p.tacklers && p.tacklers.length) s += " by " + p.tacklers.map(x => "#" + x).join(" and ");
    else if (p.tackler) s += " by #" + p.tackler;
  }
  const y = playYards(p);
  if (y != null) s += " (" + (y >= 0 ? "+" : "") + y + " yds)";
  return s + ".";
}
/* which line the ball is spotted on for a drill of this name */
function ordinal(n) { return ["", "1st", "2nd", "3rd", "4th"][n] || String(n); }
function startFor(d) {
  if (!d) return 40;
  const byName = (BASELINE.drillStarts || {})[d.name];
  return byName == null ? 40 : byName;
}
/* Read a whole drill, replaying any "start 30" forward through it. */
