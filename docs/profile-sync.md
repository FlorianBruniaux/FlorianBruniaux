# Updating the GitHub profile

[Sync portfolio profile](https://github.com/FlorianBruniaux/FlorianBruniaux/actions/workflows/sync-profile.yml) runs daily at 06:23 UTC. Choose **Run workflow** on main for an immediate refresh after a portfolio deployment.

- Publish appearances, dates and recordings in the portfolio’s `src/data/media.ts`. Set `upcoming` to false once the appearance is confirmed. Supply the replay in `url`, or use `profileUrl` for a dedicated recording or poster. A profile override takes precedence until removed. Set `language` to `en` for English sessions.
- The [public feed](https://www.florian.bruniaux.com/github-profile.json) selects five recent articles and five recent guides or reports, preferring published English translations. It also supplies the English series in reading order. Edit series focus copy in `scripts/sync-profile.mjs`.
- Counts come from the public GitHub repositories. The guide rounds down to the nearest 100 stars and 10 forks. RTK rounds down to the nearest 1,000 stars. Changing numbers below these thresholds do not trigger commits.
- Keep hand-edited copy outside the paired `BEGIN PORTFOLIO` and `END PORTFOLIO` comments in README.md. The project table and diagram between the `GENERATED OPEN SOURCE GALAXY` markers are also automated.

## Projects

**What I Build** follows the English titles, descriptions and order of the [homepage projects](https://www.florian.bruniaux.com/#open-source). Edit the portfolio’s `src/data/home-projects.ts` to change both. The feed exposes this selection as `featuredProjects`. The profile always places the Claude Code Ultimate Guide once at the end, even when it also appears on the homepage. Removing a card leaves the project in the full directory as long as it remains published.

The public feed supplies the English project names, descriptions, status, destinations and order from the [directory](https://www.florian.bruniaux.com/projects/). New projects without a category appear under **Other work**. Upcoming projects link only to their public portfolio page. Remove a project from the portfolio to remove it from this directory. The separately published Agent Router core snapshot remains until it has its own entry.

The workflow updates only README.md and `ecosystem/portfolio-projects.json`. This public snapshot lets the profile generator run offline. The authored `ecosystem/projects.json` still supplies badges, formats, selected links and cross-repository relationships. No other repository gets updated by this job.

If the number of published projects falls by more than 25%, the sync stops before writing. Check the feed and confirm the removals. For an intentional large change, update the reviewed snapshot and regenerate the directory together.

## Check changes locally

Run from the repository root with Node.js 24.

```sh
node --test
node scripts/sync-profile.mjs --write
node scripts/ecosystem.mjs profile --file README.md
git diff -- README.md ecosystem/portfolio-projects.json
```

Without `--write` the script checks for changes without editing the file. The workflow uses the repository token for GitHub only. It stops on fetch failures, malformed data or inconsistent markers. If another push wins the race, rerun from the latest main. Never force-push a generated profile.

GitHub may disable [scheduled workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) after 60 days of repository inactivity. Use **Enable workflow** in Actions to resume the schedule.
