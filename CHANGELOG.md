# Build history

Each build of the dashboard is dated and lettered — `2026-10-26h` is the eighth
build on 26 October. Up to `2026-10-28a` every build has its own commit, because
every build left a dated snapshot behind. The snapshots stopped after that, so
the builds below were published without one and are recorded here instead.

## 2026-12-29d

An injury period opened and never closed is an entry nobody went back to, not
evidence that a player missed every game after it. one player's wrist was
logged on 22 September and left open, and the sheets were reading seven missed
games out of it. A game row is now labelled out injured only for a period with
both ends recorded. The summary line that counted those games is gone with it.

## 2026-12-29c

A sheet that had nothing on it carried a sentence accounting for why. Removed,
along with the field that held it. The site presents the numbers it has; it is
not the place to explain a player's season on his behalf.

## 2026-12-29b

**More on the printable sheets.**

- Games a boy missed injured now say so in his row, instead of leaving a blank
  that reads as a quiet game. Taken from the dated injury periods on the roster.
- A **His season** section: where he finished on the team, his best single game,
  a game where he caught everything thrown at him, his kicking, and the lines
  already written about him in the game records. Built so that every boy who
  appeared gets at least one, because a section that is full for some and empty
  for others says something about the charting and would be read the other way.
- The PDF button names the file after him, so it saves as
  *one player — the team 2026 season.pdf* rather than the page title.

**Five more places the jersey-22 misattribution had survived**, all in the
an early-season game record: a highlight, a notable, a scoring description, a 25-yard catch
and an interception return in the yardage table, plus a tackle. All were one player's.

## 2026-12-29a

**My stats — a printable one-page season sheet for each player.**

A fifth tab. A boy picks his name, gets his season line and a row per game, and
prints it or saves it as a PDF from the browser. Stats only: coach feedback stays
in its own section, on the principle that a sheet showing praise also shows its
absence, and only a fraction of what coaches say is ever overheard.

- `seasonFor()` derives the line from the same play-by-play the board uses, so a
  boy's sheet can never disagree with what the coaches see.
- `gameNumOf()` prints the number on his back, not the one the dashboard files
  him under. It matches on name first: matching on the dashboard number alone
  sent another player's sheet out under #22, which is one player's game jersey.
- `kickingFor()` counts extra points, which never appear in the play-by-play as
  anyone's touch. Without it the kicker's sheet was empty; with it, 51 of 64.

## 2026-11-09a

**The a third away game game, won 54–8.** Charted by hand in poor visibility with
nobody else taking statistics. The scoreboard readings caught a touchdown that
went by unrecorded — 6 to 22 is two scores, and only one was narrated — so it is
marked as a gap rather than invented.

a player's injury period closed at 6 November, the day before he played and
scored. The date he was cleared is not recorded, and the file says so.

## 2026-11-03b

**Takeaways reconciled against the coaching staff's export.** An interception
against an early-season game had been filed under jersey 22 and credited to another player in
the turnover summary. It was one player's, who finishes with two against
an early-season game, one returned for a touchdown.

## 2026-11-03a

**The a second away game game, lost 44–0** — missing from the site entirely. Added from
the coaching staff's GameFlow export: 73 plays with exact down and distance, and
eight tagged defensive credits. The season record becomes 7–3, matching the team
report.

**Six plays moved from jersey 22 to one player.** Those lines went in without
being translated out of game numbering. The dashboard files players under their
practice number, where 22 is another player and that player is 6 — so that player's plays were
landing on a boy who was not on the field. Two catches and 25 yards moved.

## 2026-10-31b

**Three touchdowns removed that never happened.** The parser scored a touchdown
on any mention of the end zone, even when the rest of the sentence took it
away — *"throws long to 22 in the end zone, but the pass does not land"*. One
receiving touchdown each came off one player, a third player and another player.
Team scores were never affected; only the individual columns.

## 2026-10-31a

**The an away game game, lost 52–0.** Typed by hand from the sideline
because the visitors' stand was too small and too loud to record from.

**A starred line could still reach the statistics.** Several shorthand kinds — a
snap call, a tally, a tackle, a matchup — return before the usual check for
the analyst's asterisks, so a line she had flagged as missing or unreliable was being
counted anyway. Fixed at the source, and verified against every prior game and
practice: no existing figure moved.
