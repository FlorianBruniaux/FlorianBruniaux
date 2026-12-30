import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { prepareSync, sync } from '../scripts/sync-profile.mjs'

const source = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
const date = '2026-10-10'
const stats = { stargazers_count: 7890, forks_count: 999 }
const run = (feed, readme = source) => sync(readme, feed, stats, { stargazers_count: 91400 })
const five = fn => Array.from({ length: 5 }, (_, i) => fn(i))
const reading = (path, i) => ({ title: 'Title ' + i, lang: 'en', date, report: false, url: '/' + path + '/' + i + '/' })
function fixture() {
  const media = five(i => ({ title: 'Session ' + i, host: 'Pod', date, format: 'podcast', lang: 'fr',
    url: 'https://example.org/' + i, upcoming: false, links: [] }))
  return {
    version: 1, media,
    featuredProjects: [
      { id: 'rtk', title: 'RTK', description: 'CLI proxy.' },
      { id: 'ctxharness', title: 'CTX Harness', description: 'Check instructions.' },
    ],
    projects: [
      ['rtk', 'rtk-ai/rtk'], ['ctxharness', 'FlorianBruniaux/ctxharness'],
      ['agent-router', 'FlorianBruniaux/agent-router'], ['claude-code-guide', 'FlorianBruniaux/claude-code-ultimate-guide'],
      ['another-project', 'example/another-project'],
    ].map(([id, repo]) => ({ id, name: id, route: 'build-run', description: 'Project description.',
      github: 'https://github.com/' + repo, demo: null, status: 'active', stack: [] })),
    articles: five(i => reading('blog/articles', i)), guides: five(i => reading('guides', i)),
    series: [{ title: 'Review', url: '/blog/series/review/', parts: [
      { title: 'Second', part: 2, url: '/guides/second/' }, { title: 'First', part: 1, url: '/blog/articles/first/' },
    ] }],
  }
}

test('sync is stable, orders parts, rounds counts and preserves every unmanaged byte', () => {
  const feed = fixture()
  feed.guides[0].report = true
  feed.articles[0].lang = 'fr'
  const out = run(feed)
  assert.equal(run(feed, out), out)
  const manual = s => s
    .replace(/<!-- BEGIN GENERATED OPEN SOURCE GALAXY -->[\s\S]*?<!-- END GENERATED OPEN SOURCE GALAXY -->/g, '')
    .replace(/<!-- BEGIN PORTFOLIO (\w+) -->[\s\S]*?<!-- END PORTFOLIO \1 -->/g, '')
  assert.equal(manual(out), manual(source))
  assert.match(out, /7,800\+ stars/)
  assert.match(out, /990\+ forks/)
  assert.match(out, /91,000\+ stars/)
  assert.match(out, /1\/2 · \[First\][\s\S]*2\/2 · \[Second\]/)
  assert.match(out, /articles\/0\/\) \(FR\)/)
  assert.match(out, /guides\/0\/\) · Report/)
})

test('an undated session can become a replay and move into the archive', () => {
  const feed = fixture()
  const session = { title: 'Pending', host: 'Event', format: 'live', lang: 'en', upcoming: true, links: [] }
  feed.media.push(session)
  const before = run(feed)
  assert.match(before, /### Upcoming[\s\S]*Pending/)
  Object.assign(session, { upcoming: false, date: '2026-01-02', url: 'https://example.org/replay' })
  const after = run(feed, before)
  assert.doesNotMatch(after, /### Upcoming/)
  assert.match(after, /Earlier talks[\s\S]*\[Pending\]\(https:\/\/example.org\/replay\)/)
})

test('invalid input or ambiguous markers cannot yield a replacement', () => {
  for (const change of [
    f => { delete f.projects }, f => { f.projects = [] }, f => { f.version = 2 }, f => { f.guides.pop() }, f => { f.media = [] }, f => { f.series = [] },
    f => { f.media[0].url = 'javascript:void(0)' }, f => { f.articles[0].title = 'line\nbreak' },
    f => { f.articles[0].url = 'https://example.org/blog/articles/post/' },
    f => { f.series[0].parts[0].part = 3 }, f => { f.media[2].date = '2026-02-31' },
  ]) {
    const feed = fixture()
    change(feed)
    assert.throws(() => run(feed))
  }
  assert.throws(() => run(fixture(), source.replace('BEGIN PORTFOLIO MEDIA', 'missing')))
  assert.throws(() => run(fixture(), source + '<!-- END PORTFOLIO ARTICLES -->'))
  assert.throws(() => sync(source, fixture(), stats, {}))
})

test('titles stay text inside a table', () => {
  const feed = fixture()
  feed.media[0].title = 'A | B [link](url) <!-- END PORTFOLIO MEDIA -->'
  const out = run(feed)
  assert.ok(out.includes('A \\| B \\[link\\](url) &lt;!-- END PORTFOLIO MEDIA --&gt;'))
  assert.equal(run(feed, out), out)
})

test('a substantial catalog drop stops the entire update, smaller removals are reproducible', () => {
  const feed = fixture()
  const previous = JSON.stringify(feed.projects)
  const before = run(feed)
  feed.projects.pop()
  const { after, snapshot } = prepareSync(before, previous, feed, stats, { stargazers_count: 91400 })
  assert.notEqual(after, before)
  assert.deepEqual(JSON.parse(snapshot), feed.projects)
  feed.projects = feed.projects.slice(0, 1)
  assert.throws(() => prepareSync(after, snapshot, feed, stats, stats), /unexpected project removal/)
})

const buildSection = readme => readme.split('<!-- BEGIN PORTFOLIO WHAT_I_BUILD -->')[1].split('<!-- END PORTFOLIO WHAT_I_BUILD -->')[0]
const titles = readme => [...buildSection(readme).matchAll(/^### \[([^\]]+)\]/gm)].map(match => match[1])

test('What I Build follows the home selection and pins the guide once at the end', () => {
  const feed = fixture()
  const guide = 'Claude Code Ultimate Guide'
  const first = run(feed)
  assert.deepEqual(titles(first), ['RTK', 'CTX Harness', guide])
  feed.featuredProjects.reverse()
  feed.featuredProjects.unshift({ id: 'claude-code-guide', title: guide, description: 'Guide.' })
  const second = run(feed, first)
  assert.deepEqual(titles(second), ['CTX Harness', 'RTK', guide])
  assert.equal(run(feed, second), second)
  feed.featuredProjects = [{ id: 'agent-router', title: 'Agent Router', description: 'Explain each choice.' }]
  feed.projects = feed.projects.filter(p => p.id !== 'claude-code-guide')
  const last = run(feed, second)
  assert.deepEqual(titles(last), ['Agent Router', guide])
  assert.match(buildSection(last), /Explain each choice\./)
  assert.match(buildSection(last), /FlorianBruniaux\/claude-code-ultimate-guide\)/)
  assert.doesNotMatch(buildSection(last), /91,000/)
})

test('the guide stays unique when the portfolio changes its slug', () => {
  const feed = fixture()
  feed.projects.find(p => p.id === 'claude-code-guide').id = 'new-guide-slug'
  feed.featuredProjects.unshift({ id: 'new-guide-slug', title: 'Guide', description: 'Guide.' })
  assert.deepEqual(titles(run(feed)), ['RTK', 'CTX Harness', 'Claude Code Ultimate Guide'])
})

test('incomplete or inconsistent home selections cannot overwrite the profile', () => {
  for (const change of [
    f => { delete f.featuredProjects }, f => { f.featuredProjects = [] },
    f => { f.featuredProjects.push(f.featuredProjects[0]) },
    f => { f.featuredProjects[0].id = 'unknown' },
    f => { f.featuredProjects[0].description = 'bad\nline' },
    f => { f.projects.find(p => p.id === 'rtk').status = 'coming soon' },
  ]) {
    const feed = fixture()
    change(feed)
    assert.throws(() => run(feed))
  }
  assert.throws(() => run(fixture(), source.replace('BEGIN PORTFOLIO WHAT_I_BUILD', 'missing')))
})
