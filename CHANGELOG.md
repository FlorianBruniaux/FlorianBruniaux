# Changelog

## [Unreleased]

### Added

- Daily project directory and map updates from the public portfolio, including project status and links to the individual project pages.
- [Daily portfolio sync](docs/profile-sync.md) for appearances, articles, guides, series and GitHub milestones. The profile workflow only publishes changed README sections.
- Agent Router core in the build route of the profile catalog and the
  20-project Mermaid map: the public Rust source snapshot published on
  2026-10-22, marked as not synchronized with the Agent Router repository.
- Worktree Sweep in `What I Build`, the Observe & Improve catalog and
  the 19-project Mermaid map. The coming-soon entry links to its public profile
  preview while the repository remains private, and states the read-only MVP's
  backup, restore and removal limits.
- Profile README: The Real Cost of AI series (9 parts) in Blog & Guides and Writing, links to the AI FinOps and token-saving tools pages, an Agent Router entry, star counts read on 2026-09-30, and an RTK description that attributes the 60-90% figure to the project and points to whole-task studies.
- Agent Router in the build route of the profile catalog and landing menu, source-available under FSL-1.1-ALv2, with a note that no measured cost gain is claimed yet.
- Optional `status: "soon"` with a required HTTPS `preview_url` in the project manifest: the profile tables, the Mermaid map and related READMEs show the project as soon and link the preview, and the landing data carries the status. Agent Router uses it while its repository is private.
- Paper Insights in the research route of the profile catalog and accessible map, with an experimental-status note.
- Reciprocal Paper Insights and YT Insights relations in the canonical project manifest.

### Changed

- Move recent appearances above the blog and keep older sessions in a collapsible archive. Add the November replays, Cyber Power Night, both Tech Ready recordings and a speaker enquiry link. Refresh the latest articles, guides and GitHub counts (2026-12-28).
- Link CTX Harness to its verified product site on the profile (2026-11-19), with GitHub retained as a secondary link. Keep the website preference in the canonical manifest so regeneration preserves it.
- Link Agent Router to its public repository, made public on 2026-10-28;
  remove its coming-soon status while keeping the experimental, no-measured-gain
  and FSL-1.1-ALv2 source-available notes.
- Talks & Appearances synced with the portfolio media page on 2026-10-28: five upcoming appearances, three past ones (AI-Driven Dev, KubeAuto Day Paris, Generative AI Paris) and month-level dates taken from the portfolio data.
- Link Worktree Sweep to its public repository and documentation site; remove
  its coming-soon status while retaining the read-only macOS MVP limits.
- Project validation and map descriptions support a growing catalog instead of a fixed total of 16 projects.
- Existing renderer checks now match the badge markup and four featured-project flags already present in the manifest.
