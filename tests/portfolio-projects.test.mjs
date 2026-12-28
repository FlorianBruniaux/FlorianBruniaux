import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadManifest, syncProjects } from '../scripts/ecosystem.mjs'

const source = [
  'Keep this', '<!-- BEGIN GENERATED OPEN SOURCE GALAXY -->', 'old',
  '<!-- END GENERATED OPEN SOURCE GALAXY -->', 'Keep that',
].join('\n')
const project = {
  id: 'tool', name: 'Tool', description: 'Project | overview', status: 'active', stack: ['Rust'],
  route: 'other-projects', github: null, demo: 'https://example.com/',
}

test('published projects drive the table and map without modifying the companion manifest', () => {
  const local = loadManifest()
  const before = structuredClone(local)
  const first = syncProjects(source, [project], local)
  assert.deepEqual(local, before)
  assert.match(first, /other_projects_projects\["Tool"\]/)
  assert.match(first, /Tool\]\(https:\/\/example.com\/\)/)
  assert.match(first, /Project \\\| overview/)
  assert.match(first, /Agent Router core/)
  assert.doesNotMatch(first, /Project spotlight|Worktree Sweep/)
  assert.ok(first.startsWith('Keep this') && first.endsWith('Keep that'))
  const renamed = { ...project, name: 'Renamed', description: 'New text', status: 'archived' }
  const second = syncProjects(first, [renamed])
  assert.match(second, /Renamed.*New text.*Archived/)
  const third = syncProjects(second, [{ ...project, id: 'another-tool' }])
  assert.doesNotMatch(third, /Renamed|\/projects\/tool\//)
  assert.equal(syncProjects(third, [{ ...project, id: 'another-tool' }]), third)
})

test('a coming-soon project links only to its public page, then switches to the released repository', () => {
  const soon = { ...project, id: 'ctxharness', status: 'coming soon', demo: null }
  const first = syncProjects(source, [soon])
  assert.match(first, /Tool\]\(https:\/\/www.florian.bruniaux.com\/projects\/ctxharness\/\).*Coming soon/)
  assert.doesNotMatch(first, /ctxharness.bruniaux.com|github.com\/FlorianBruniaux\/ctxharness/)
  const released = { ...soon, status: 'maintained', demo: 'https://ctxharness.bruniaux.com/', github: 'https://github.com/FlorianBruniaux/ctxharness' }
  const after = syncProjects(first, [released])
  assert.match(after, /Tool\]\(https:\/\/ctxharness.bruniaux.com\/\).*GitHub.*Maintained/)
  assert.doesNotMatch(after, /Coming soon/)
})

test('repository identity deduplicates published snapshots and preserves profile aliases', () => {
  const core = { ...project, id: 'core', github: 'https://github.com/FlorianBruniaux/agent-router-core' }
  const search = { ...project, id: 'gsc-mcp', github: 'https://github.com/FlorianBruniaux/google-search-console-mcp' }
  const result = syncProjects(source, [core, search])
  assert.equal(result.split('agent-router-core').length - 1, 1)
  assert.match(result, /<kbd>SEO<\/kbd>/)
})

test('bad project feeds and unsafe or overlapping markers fail closed', () => {
  for (const bad of [
    { name: 'bad"]' }, { demo: 'http://example.org/' }, { demo: 'https://example.org/)' },
    { github: 'https://example.org/org/repo' }, { status: 'coming soon' },
    { status: 'unknown' }, { route: 'unknown' }, { description: 'a\nb' }, { body: 'private' },
  ]) assert.throws(() => syncProjects(source, [{ ...project, ...bad }]))
  assert.throws(() => syncProjects(source, [project, project]))
  assert.throws(() => syncProjects(source.replace('old', '<!-- nested -->'), [project]))
  assert.throws(() => syncProjects(source + source, [project]))
})
