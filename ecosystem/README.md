# Ecosystem link destinations

`projects.json` owns the related-project links in managed READMEs and the optional metadata used by the profile. The profile directory follows the [published portfolio sync](../docs/profile-sync.md#projects). Its generated snapshot, `portfolio-projects.json`, supplies membership and order. The landing and related-project commands continue to use only the authored manifest.

Set `profile_link` to `website` when the profile should open a project's product or reading site. The generated table keeps a separate GitHub link for source code. The default remains the repository.

A relation can declare an optional `url` for a specific reading destination, including a section fragment. Use HTTPS without credentials, whitespace or Markdown delimiters. Without `url`, the relation keeps its GitHub destination, or its preview URL for a project marked `soon`.

The ccboard learning relation opens the Guide's session observability section. Its search, measurement and provider-routing relations keep their repository links.

```sh
node --test
node scripts/ecosystem.mjs validate
node scripts/ecosystem.mjs profile --file README.md --write
node scripts/ecosystem.mjs readme --project ccboard --file /path/to/ccboard/README.md --write
```

Omit `--write` to check that a generated section is current. Verify public destinations and fragment IDs before publishing a new relation URL.
