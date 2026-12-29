# Pushing to GitHub

GitHub is at `d46720d` (28 October). There is **1 commit** waiting, carrying
everything since: three games, the corrections, and the new per-player sheets.

I can't reach GitHub from here, so the commit travels in a file: `sma-dec.bundle`.

## The commands

Open Terminal and paste these **one at a time**.

```
cd ~/"SMA Analytics Dashboard"
```

```
rm -f .git/index.lock .git/HEAD.lock
```

```
git fetch sma-dec.bundle main:refs/remotes/bundle/main
```

```
git diff --stat refs/remotes/bundle/main
```

That last one should print **nothing**. It's comparing your folder against the
commit — I've checked all seven tracked files match, and this is you confirming
it rather than taking my word for it. If it prints anything, stop and tell me.

```
git reset --hard refs/remotes/bundle/main
```

```
git push origin main
```

## Why `reset --hard` is safe here

It normally means "throw away my uncommitted work", so it deserves the
suspicion. It's safe in this case only because the commit contains exactly the
bytes already on your disk — which is what the `git diff --stat` above proves.
In any other situation it's the wrong command.

## If something goes wrong

**"fatal: not a git repository"** — wrong folder. `pwd` should end in
`SMA Analytics Dashboard`.

**It asks for a username and password** — username `TheIncredibleMsM`, password
is your personal access token, not your Google password. I can't create or
handle that token; it has to be you.

**Stuck in a screen you can't escape** — press `q`.

## After it works

<https://github.com/TheIncredibleMsM/sma-analytics-dashboard> should show the
new commit at the top, and the README should read 4,548 plays across 27
recorded practices and eleven games, season 8–3.

`sma-dec.bundle` has then done its job and can be deleted.

## One thing for next time

Builds up to 28 October each got their own commit, because each one left a
dated snapshot file behind. The five builds after that didn't, so they can't be
reconstructed as separate commits — they're recorded in `CHANGELOG.md` instead
and folded into this one.

If you'd like the per-build history to resume, say so and I'll write a dated
snapshot on every build again, the way it used to work.
