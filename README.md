# SMA Football Analytics Dashboard

Season-long analytics for a six-man high-school football team, built and maintained
by the team's student analyst.

Someone stands on the sideline and narrates the game into Apple Voice Memos. That
recording becomes a wall of run-on text — every "um", every self-correction, every
name Apple mangled. A parser turns it into structured plays, and a single
self-contained HTML page turns those into a dashboard the coaching staff opens
behind a school Google sign-in.

**This is not a concept.** It is the dashboard the San Marcos Baptist Academy Bears
used through the 2026 season, under head coach Carson Tinker — starting long snapper
on Alabama's 2011 and 2012 national championship teams, ten seasons in the NFL, and
a Super Bowl ring with the Rams.

### ▶ [Open the dashboard](https://theincrediblemsm.github.io/sma-analytics-dashboard/)

The whole season, running in your browser. All five tabs, filter by week, pick a
player and print his sheet. Sample data — every person named is invented — but the
parser, the views and the 4,548 charted plays are the real ones.

And the two reports written for the coaching staff:

- 📄 **[Season — complete game statistics](report-season-statistics-SAMPLE.pdf)** — results, team comparison, offense and defense by game, individual tables
- 📄 **[Defensive & charting supplement](report-defensive-supplement-SAMPLE.pdf)** — the defensive record the staff's own export was missing

## The season this was built for

|  |  |
|---|---|
| **4,548** | plays charted, one line at a time |
| **27** | practices recorded |
| **11** | games, every one charted play by play |
| **193** | tackle credits — the coaching staff's own export has defensive detail for four games; this has it for all eleven |
| **8–3** | final record, reconciled game for game against the staff's figures |

One file. No dependencies. Built and maintained across a full season by one
student analyst, alongside school.

## The five tabs

Each was built for a different person, and the split is the reason the page
survived a season of use rather than being abandoned after a month.

### The Board — for the players

The tab the boys asked for. Every category they actually cared about —
touchdowns, catches, stops, snaps, kicks, takeaways — ranked, with medals for the
top three. Their words for it were *"just like fantasy football"*. Ranked by
counts rather than percentages, because a percentage rewards the boy who was
thrown at twice.

![The board](preview-board.png)

### For Coaches — the whole season, practices included

Not just games. How each boy is doing in passing drills, the tackles worth
naming, and a section that reminds coaches what they themselves said to the boys
during practice. There's also a button that writes the week's note to the coaching
staff in plain, fair language, ready to send.

Every number here carries its caveat next to it rather than in a footnote —
the tackles list opens by saying it is *not* a count of tackles.

![The coaches' view — every player, what each actually did](preview-coaches.png)

And the section that reminds coaches what they said, with praise marked and the
caveat at the top: this is only what carried far enough to be heard from the
sideline.

![What the coaches said](preview-coach-notes.png)

### Every Play — for the analyst

The charted record itself. This one is behind the scenes: it exists so the
analyst can find what needs reviewing, with flagged and uncertain lines marked
as such rather than quietly counted.

*(No screenshot — this one is a long scroll of charted lines, and it reads better in the live dashboard than in a picture.)*

### Games — the score, and what it turned on

Each game with its scoring, who made it, what worked and what didn't.

This is the tab that changed things. The coaching staff said the game summaries
were accurate, and a finding that came out of them — that kick coverage was
failing repeatedly across several games — was raised in staff meetings and fed
into how practice drills were set up afterwards.

![Games](preview-games.png)

### My Stats — for each boy individually

The last one added. A player picks his name and gets his whole season on one
page: his totals, what he did in every game, and the things he did best. One
button prints it or saves it as a PDF, so he can keep it or show someone.

![A player's season sheet](preview-player.png)

*Sample data throughout. Every player, coach, opponent and quotation in the
published files is invented — see [Privacy](#privacy).*

## How it works

**The input is a person talking quickly, not a form.** No tapping on a phone while
twenty boys run drills. The charting format is one event per line, close to how the
sentence was actually said:

```
25A snaps to 5, who passes to 12, who is tackled at the 30.
1st and 15
Good tackle from 13.
*******I missed that one.
```

**`parseLine()` reads each line into a structured play.** It folds recurring phrases
into tokens, normalises "twenty-five" to `25`, then scans for the chain of players
the ball moved through, the outcome, and where it ended. It returns one of ten kinds
— `play`, `rep`, `tally`, `set`, `style`, `matchup`, `snapgrade`, `gap`,
`goodtackle`, `dnd`. A read-only extract is in `PARSER (read-only copy).js`.

**Nothing computed is ever stored.** Every statistic on the site is derived from the
charted lines when the page loads. That means a fix to the parser corrects the whole
season at once — which has mattered: three touchdowns were once being scored from
sentences that went on to say the ball was not caught.

**Uncertainty is preserved rather than resolved.** A line the analyst flagged with
asterisks is excluded from every total. A jersey number nobody could put a name to
tallies nowhere. Tackles are labelled as moments that were seen, not as a count,
because one person watching a live game cannot catch them all.

**Six-man football is not eleven-man.** A first down needs 15 yards, not 10, and the
field is 80 yards. Down-and-distance calls are the most reliable distance information
available, because two in a row difference into an exact gain without needing a yard
line at all.

**Google Apps Script hosts it, with two constraints that shaped the build.** It will
not save a file approaching a megabyte, and it silently strips HTML comments out of
HTML files. `Code.gs` therefore reassembles the page from several smaller files at
request time, and anchors the data to the `<head>` tag rather than to a comment
marker — a comment marker disappears, and the page serves empty with no error.

**Corrections are an overlay, never a rewrite.** The charted data is frozen in the
file. Fixes made in the browser live separately in local storage and are applied on
read, so the record and the corrections to it never get confused with each other.

## What's in here

| File | What it is |
|---|---|
| `Dashboard-sample.html` | The whole dashboard, runnable, with invented data. Open it in any browser |
| `index.html` | A one-line redirect, so GitHub Pages serves the dashboard at the repository's root URL |
| `report-*-SAMPLE.pdf` | The two reports written for the coaching staff, regenerated with invented names |
| `Code.gs` | The Apps Script web app: reassembles the page, logs visits, decides who is the owner |
| `PARSER (read-only copy).js` | The parser on its own, for reading |
| `build.py` | One build: bumps the version, writes a dated snapshot, regenerates the files to paste |
| `SETUP.md` | First-time Apps Script setup |
| `PUBLISH-SPLIT.md` | Publishing a new build |
| `CHANGELOG.md` | What changed in each build |

## Running the sample

Download `Dashboard-sample.html` and open it. No server, no build step, no
dependencies — the data, the parser and every view are inlined in the one file.

Five tabs: the board, the coaches' view, every play, games, and a printable
per-player season sheet.

## What it cost to get here

The page was rebuilt many times across the season, mostly because of this: the
recurring problem has been resisting the temptation to publish numbers that look
complete rather than numbers that are true.

- **Yardage was removed from the site entirely.** Gains had been computed from a
  starting spot fixed per drill rather than carried forward, which inflated totals
  roughly tenfold in places. Chaining each play from the previous one's end fixed
  the model, but the remaining error rate was still too high — the estimate produced
  a *backwards* result on 26% of plays where the ball moved, against about 10% in
  real football. A number a coach can disprove from memory costs more than an absent
  one, so the section was cut rather than caveated.

- **Down and distance replaced field position.** Two consecutive calls difference
  into an exact gain with no field position involved, which sidesteps the fact that
  "left side of midfield" means opposite ends of the field before and after
  half-time. Six-man needs 15 yards for a first down, not 10.

- **Blocks, interceptions and fumble recoveries are not tackles.** 18 of 126 tackle
  credits across the season turned out not to be tackles.

- **Observations are labelled as observations.** Tackles recorded are the ones the
  analyst happened to see, not a count. Snap-quality judgements were removed on the
  analyst's own insistence that she does not reliably catch bad snaps.

- **A player disputed his own number, and he was right.** The resulting audit found
  a drive charted twice, and 205 line IDs shared between different rows —
  corrections are keyed by ID, so a correction on one play would silently have
  rewritten another. Three games were then re-read from the original recordings:
  28 plays became 111, 15 became 117, 29 became 148.

- **The whole layout was rebuilt after the players said it was unreadable.** The
  weekly breakdown was merged into season totals, coach feedback was moved into one
  place instead of sitting beside player names, and praise marks were removed —
  a boy without one was not a worse player, only one the analyst had not happened to
  overhear being praised. The rendered page went from 86,585 characters to 51,213.

## What it changed

**Boys got nominated for All-District and All-State awards on the strength of
these numbers.** The head coach came to say so directly.

That is the whole point of the thing, and it is worth being precise about why it
mattered. Before this, recognition at the school went to touchdowns, because
touchdowns were what anybody counted. A defender could have the season of his
life and there would be no record of it to put forward.

One of those nominations went to a player put up for his tackle count — a number
that, in any previous season, simply would not have existed. Nobody was writing
down who made the stops. This dashboard recorded 193 tackle credits across
eleven games, the coaching staff's own export had detailed defensive sheets for
four, and the gap between those two numbers is the gap between a boy being seen
and not being seen.

Every player on the roster now has something that can be put forward, not just
the ones who score.

**The game summaries changed how practice was run.** The coaching staff said the
summaries were accurate, and a finding that came out of them — kick coverage
failing repeatedly across several games — was raised in staff meetings and fed
into how drills were set up afterwards.

**The numbers survived being checked against someone else's.** Late in the season
the staff produced a statistical report from their own game exports, covering ten
games. Reconciled against this dashboard, the scores agreed game for game and the
season record matched exactly. Where the two differed it was explicable: their
export classifies a pitch behind the line as a run, this charts it as a pass, so
the split differs while the touchdown totals agree.

The reconciliation ran both ways, which is the part worth trusting. Checking
against their report found three touchdowns this dashboard had been crediting
that never happened — the parser was scoring any mention of the end zone,
including sentences that went on to say the ball was not caught — and a set of
plays filed under the wrong jersey. Both were fixed at the source, which
corrected the whole season at once.

Built by someone with no prior experience of football analytics, over one season,
alongside school.

## Privacy

**No real player is named anywhere in this repository.** The team are minors, and
the published sample uses invented names, invented coaches and invented quotations
throughout. The real season data, the practice transcripts and the reports written
for the coaching staff are kept out of version control entirely.

The live dashboard is restricted to the school's Google accounts.

---

Built by Maddie, Head of Analytics, over the 2026 season.
