# Updating the GitHub profile

[Sync portfolio profile](https://github.com/FlorianBruniaux/FlorianBruniaux/actions/workflows/sync-profile.yml) runs daily at 06:23 UTC. Choose **Run workflow** on main for an immediate refresh after a portfolio deployment.

- Publish appearances, dates and recordings in the portfolio’s `src/data/media.ts`. Set `upcoming` to false once the appearance is confirmed. Supply the replay in `url`, or use `profileUrl` for a dedicated recording or poster. A profile override takes precedence until removed. Set `language` to `en` for English sessions.
- The [public feed](https://www.florian.bruniaux.com/github-profile.json) selects five recent articles and five recent guides or reports, preferring published English translations. It also supplies the English series in reading order. Edit series focus copy in `scripts/sync-profile.mjs`.
- Counts come from the public GitHub repositories. The guide rounds down to the nearest 100 stars and 10 forks. RTK rounds down to the nearest 1,000 stars. Changing numbers below these thresholds do not trigger commits.
- Keep hand-edited copy outside the paired `BEGIN PORTFOLIO` and `END PORTFOLIO` comments in README.md. The project catalog has its own generator in `scripts/ecosystem.mjs`.

## Check changes locally

Run from the repository root with Node.js 24.

```sh
node --test
node scripts/sync-profile.mjs --write
node scripts/ecosystem.mjs profile --file README.md
git diff -- README.md
```

Without `--write` the script checks for changes without editing the file. The workflow uses the repository token for GitHub only. It stops on fetch failures, malformed data or inconsistent markers. If another push wins the race, rerun from the latest main. Never force-push a generated profile.

GitHub may disable [scheduled workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) after 60 days of repository inactivity. Use **Enable workflow** in Actions to resume the schedule.
