# Pushing to GitHub

You're on SSH now, so pushing your own commits is just:

```
git push origin main
```

No token, no password, nothing to expire.

## This time: one commit prepared for you

There's a commit waiting in `sma-clean.bundle` that removes the real season from
the public repository and publishes a sample build instead.

```
cd ~/"SMA Analytics Dashboard"
```

```
git fetch sma-clean.bundle main:refs/remotes/clean/main
```

```
git merge --ff-only refs/remotes/clean/main
```

```
git push origin main
```

### What the merge will do to your folder

It **deletes** five things from the folder, because they stop being tracked:

- `SMA Dashboard.html`
- `CONTINUE HERE.md`
- `transcripts/`
- both `SMA_Bears_2026_*.pdf`

**That is safe.** Every one of them has already been copied into `private/`, which
git ignores and will not touch. Your master dashboard is now `private/SMA
Dashboard.html`, and `build.py` already looks for it there.

If you'd rather see that for yourself before merging:

```
ls private
```

You should see the dashboard, the brief, both PDFs and a `transcripts` folder.

### Why `merge --ff-only` this time, not `reset --hard`

`--ff-only` refuses to do anything that isn't a clean fast-forward, so it cannot
lose work. It's the safer of the two and it's the right tool whenever your folder
is already clean, which it is.

## If it says "Not possible to fast-forward"

Stop and tell me. It means your `main` has moved somewhere mine doesn't know about,
and forcing it would be the wrong answer.

## After it works

The repository should show ten files and no real names. Check:
<https://github.com/TheIncredibleMsM/sma-analytics-dashboard>

Then delete `sma-clean.bundle` and `sma-dec.bundle` whenever you like — they've
done their job.

## A note for next time

A commit that *adds* files shows them as deletions in
`git diff --stat <commit>` before you merge, because they aren't tracked yet at
your current commit. That's expected and not a warning sign. What matters is
whether a file you already have appears in that list — that would mean its
contents differ.
