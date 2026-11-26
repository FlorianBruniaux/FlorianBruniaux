import assert from 'node:assert/strict'
import test from 'node:test'

import { loadManifest, renderReadme, validateManifest } from '../scripts/ecosystem.mjs'

test('README learning links use an explicit destination without moving code links', () => {
  const manifest = loadManifest()
  const project = manifest.projects.find(({ id }) => id === 'ccboard')
  project.relations.find(({ project }) => project === 'claude-code-guide').url =
    'https://cc.bruniaux.com/guide/observability/#why-monitor-sessions'

  validateManifest(manifest)
  const output = renderReadme(manifest, 'ccboard')
  assert.ok(output.includes('[Claude Code Ultimate Guide](https://cc.bruniaux.com/guide/observability/#why-monitor-sessions)'))
  assert.ok(output.includes('[CC-Sessions](https://github.com/FlorianBruniaux/cc-sessions)'))
  assert.ok(renderReadme(manifest, 'flow-lean').includes('[Claude Code Ultimate Guide](https://github.com/FlorianBruniaux/claude-code-ultimate-guide)'))
})

test('relation URLs reject unsafe or malformed Markdown destinations', () => {
  for (const url of [null, 42, '', '/guide/observability/', 'http://example.com/',
    'javascript:alert(1)', 'https:example.com', 'https://user:password@example.com/',
    'https://example.com/bad link', 'https://example.com/bad)link', 'https://example.com/\\bad']) {
    const manifest = loadManifest()
    manifest.projects.find(({ id }) => id === 'ccboard').relations[0].url = url
    assert.throws(() => validateManifest(manifest), /relation.*HTTPS URL/, String(url))
  }
})
