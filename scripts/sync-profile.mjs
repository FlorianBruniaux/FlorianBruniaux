import { portfolioPath, syncProjects } from './ecosystem.mjs'
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const site = 'https://www.florian.bruniaux.com'
const monthFormat = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' })
const dateFormat = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
const focus = new Map([
  ['Engineering the Review Loop', 'Local checks, independent review, bounded corrections and merge evidence.'],
  ['The Real Cost of AI', 'Task costs, ROI claims, productivity evidence, FinOps and provider dependence.'],
  ['Context Engineering', 'Context drift, instruction systems, tool choices and portability.'],
  ['Designing Agent Output', 'Flow Lean skills, output styles and checks for their actual behavior.'],
])

function text(value) {
  assert(typeof value === 'string' && value.trim() && value.length < 500 && !/[\p{Cc}\u2028\u2029]/u.test(value), 'Invalid text')
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replace(/[\\*\x60_[\]|~]/g, '\\$&')
}

function link(label, url, route) {
  assert(typeof url === 'string' && /^(https:\/\/|\/(?!\/))/.test(url) && !/[\s\\<>"|\p{Cc}]/u.test(url), 'Invalid link')
  const target = new URL(url, site)
  assert(target.protocol === 'https:' && !target.username && !target.password)
  if (route) assert(target.origin === site && route.test(target.pathname) && !target.search && !target.hash, 'Invalid portfolio route')
  return '[' + text(label) + '](' + target.href.replaceAll('(', '%28').replaceAll(')', '%29') + ')'
}

function date(iso) {
  assert(typeof iso === 'string' && /^\d{4}-\d\d-\d\d$/.test(iso) && new Date(iso).toISOString().startsWith(iso), 'Invalid date')
  return dateFormat.format(new Date(iso))
}

function list(items, min = 1) {
  assert(Array.isArray(items) && items.length >= min && items.length <= 500, 'Missing or invalid list')
  return items
}

function unique(items, key) {
  assert.equal(new Set(items.map(key)).size, items.length, 'Duplicate entry')
}

function recent(items, guide) {
  assert.equal(list(items).length, 5)
  unique(items, item => item.url)
  const rows = items.map(item => {
    assert(['en', 'fr'].includes(item.lang) && typeof item.report === 'boolean')
    const title = link(item.title, item.url, guide ? /^\/guides\/[\w-]+\/$/ : /^\/blog\/articles\/[\w-]+\/$/)
    return '| ' + date(item.date) + ' | ' + title + (item.lang === 'fr' ? ' (FR)' : '') + (item.report ? ' · Report' : '') + ' |'
  })
  return ['| Published | ' + (guide ? 'Guide or report' : 'Article') + ' |', '|---|---|', ...rows].join('\n')
}

// Handwritten context complements the public links without changing their destinations.
const notes = new Map([
  ['Cyber Power Night/2026-12-15', ['I played the AI lead in a mock trial about a customer service agent that could issue refunds on its own.']],
  ['Insitoo Group/2026-11-05', ['Hosted by Damien Cavaillès']],
  ['GenAI Days Nantes/2026-11-17', ['PR #4518, from the first check to merge']],
])

function speaking(items) {
  const past = [], upcoming = []
  unique(list(items), item => JSON.stringify([item.date, item.host, item.title]))
  for (const item of items) {
    assert(typeof item.upcoming === 'boolean' && ['en', 'fr'].includes(item.lang))
    assert(['talk', 'roundtable', 'live', 'podcast'].includes(item.format))
    const host = (item.lang === 'fr' ? '🇫🇷 ' : '🇬🇧 ') + text(item.host)
    const poster = /\.(png|webp|jpe?g)$/i.test(item.url)
    const title = item.url === undefined && item.upcoming ? text(item.title)
      : poster ? text(item.title) + ' · ' + link('Event poster', item.url) : link(item.title, item.url)
    const company = item.with === undefined || item.title.includes(item.with) ? '' : ' with ' + text(item.with)
    const links = list(item.links, 0).map(l => link(l.label, l.url))
    const subject = item.upcoming && !item.url && item.title === 'Upcoming event with ' + item.host && item.with
      ? text(item.with) : title + company
    const details = notes.get(item.host + '/' + item.date) ?? []
    const topic = [subject, ...details, ...links].join(' · ')
    const when = item.upcoming && !item.date ? 'Date to be announced' : date(item.date)
    const row = { iso: item.date ?? '9999', when, host, topic, format: item.format }
    if (item.upcoming) upcoming.push(row)
    else past.push(row)
  }
  list(past, 5)
  past.sort((a, b) => b.iso.localeCompare(a.iso))
  upcoming.sort((a, b) => a.iso.localeCompare(b.iso))
  const bullet = r => {
    // Older entries use the first of the month when the exact day is unknown.
    const when = r.iso.endsWith('-01') ? monthFormat.format(new Date(r.iso)) : r.when
    return '- ' + when + ' ' + r.host + ' · ' + r.format + ' · ' + r.topic
  }
  const lines = ['| Date | Event | Topic & resources |', '|---|---|---|',
    ...past.slice(0, 5).map(r => '| ' + r.when + ' | ' + r.host + ' | ' + r.topic + ' |')]
  if (past.length > 5) lines.push('', '<details>', '<summary><strong>Earlier talks, podcasts and live sessions</strong></summary>', '',
    ...past.slice(5).map(bullet), '', '</details>')
  if (upcoming.length) lines.push('', '### Upcoming', '', ...upcoming.map(bullet))
  return lines.join('\n')
}

function seriesBlocks(series) {
  unique(list(series), s => s.url)
  const rows = [], sections = []
  let total = 0
  for (const entry of series) {
    const overview = link(entry.title, entry.url, /^\/blog\/series\/[\w-]+\/$/)
    const parts = list(entry.parts).slice().sort((a, b) => a.part - b.part)
    unique(parts, part => part.url)
    total += parts.length
    rows.push('| **' + overview + '** | ' + parts.length + ' | ' + (focus.get(entry.title) ?? text(parts[0].title)) + ' |')
    const lines = parts.map(({ part, title, url }, i) => {
      assert.equal(part, i + 1, 'Missing or duplicate series part')
      return '- ' + part + '/' + parts.length + ' · ' + link(title, url, /^\/(guides|blog\/articles)\/[\w-]+\/$/)
    })
    sections.push(['<details>', '<summary><strong>' + text(entry.title) + '</strong> · ' + parts.length + ' parts</summary>', '',
      link('Series overview', entry.url), '', ...lines, '', '</details>'].join('\n'))
  }
  return {
    SERIES: [total + ' articles and guides across ' + series.length + ' series.', '', '| Series | Parts | Focus |', '|---|---:|---|', ...rows].join('\n'),
    WRITING: sections.join('\n\n'),
  }
}

function count(n, unit) {
  assert(Number.isSafeInteger(n) && n > 0, 'Invalid GitHub count')
  return (Math.floor(n / unit) * unit).toLocaleString('en-US') + '+'
}

function whatIBuild(feed, guide, rtk) {
  const guideRepo = 'https://github.com/FlorianBruniaux/claude-code-ultimate-guide'
  const projects = new Map(list(feed.projects).map(project => [project.id, project]))
  const guideProject = feed.projects.find(p => p.github?.toLowerCase().replace(/\/$/, '') === guideRepo.toLowerCase())
    ?? projects.get('claude-code-guide')
  const featured = list(feed.featuredProjects)
  unique(featured, item => item.id)
  const sections = featured.filter(item => item.id !== 'claude-code-guide' && item.id !== guideProject?.id).map(({ id, title, description }) => {
    const project = projects.get(id)
    assert(project && project.status !== 'coming soon', 'Unpublished featured project')
    const destination = project.github ?? project.demo ?? '/projects/' + id + '/'
    const links = []
    if (project.status === 'experimental') links.push('**Experimental**')
    if (project.github && project.demo) links.push(link(new URL(project.demo).hostname, project.demo))
    if (id === 'deterministic-playbook-runner') {
      links.push(link('French walkthrough', 'https://github.com/FlorianBruniaux/deterministic-playbook-runner/blob/main/docs/write-a-playbook.fr.md'))
    }
    if (id === 'rtk') {
      links.push(link('rtk-ai.app', 'https://www.rtk-ai.app/'), '**' + count(rtk.stargazers_count, 1000) + ' stars**')
    }
    return ['### ' + link(title, destination), text(description), links.join(' · ')].filter(Boolean).join('\n\n')
  })

  // Keep the guide available even if it leaves both the homepage and directory.
  const description = guideProject?.description ?? 'Workflows, templates and exercises for using Claude Code in a codebase.'
  sections.push([
    '### ' + link('Claude Code Ultimate Guide', guideRepo),
    text(description),
    link('cc.bruniaux.com', 'https://cc.bruniaux.com/') + ' · **' + count(guide.stargazers_count, 100) + ' stars** · **' + count(guide.forks_count, 10) + ' forks**',
  ].join('\n\n'))
  return sections.join('\n\n')
}

export function sync(source, feed, guide, rtk) {
  assert.equal(feed.version, 1)
  const blocks = {
    MEDIA: speaking(feed.media),
    ARTICLES: recent(feed.articles, false),
    GUIDES: recent(feed.guides, true),
    ...seriesBlocks(feed.series),
    WHAT_I_BUILD: whatIBuild(feed, guide, rtk),
  }
  let output = source
  for (const [name, content] of Object.entries(blocks)) {
    const begin = '<!-- BEGIN PORTFOLIO ' + name + ' -->'
    const end = '<!-- END PORTFOLIO ' + name + ' -->'
    assert(source.split(begin).length === 2 && source.split(end).length === 2, 'Missing or duplicate marker ' + name)
    const start = output.indexOf(begin) + begin.length
    const stop = output.indexOf(end)
    assert(stop >= start && !output.slice(start, stop).includes('<!--'), 'Overlapping markers ' + name)
    const pad = '\n\n'
    output = output.slice(0, start) + pad + content + pad + output.slice(stop)
  }
  return syncProjects(output, feed.projects)
}

export function prepareSync(before, previous, feed, guide, rtk) {
  assert(list(feed.projects).length >= JSON.parse(previous).length * 0.75, 'Check unexpected project removal before syncing')
  const after = sync(before, feed, guide, rtk)
  const snapshot = JSON.stringify(feed.projects, null, 2) + '\n'
  return { after, snapshot }
}

async function json(url) {
  const headers = {}
  if (new URL(url).origin === 'https://api.github.com' && process.env.GH_TOKEN) {
    headers.Authorization = 'Bearer ' + process.env.GH_TOKEN
  }
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(20000), redirect: 'error' })
  assert(response.ok && response.headers.get('content-type')?.includes('application/json'), 'Invalid response ' + response.status + ' from ' + url)
  const raw = await response.text()
  assert(raw.length < 1000000, 'Unexpected response size')
  return JSON.parse(raw)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = new URL('../README.md', import.meta.url)
  const [before, previous, feed, guide, rtk] = await Promise.all([
    readFile(file, 'utf8'), readFile(portfolioPath, 'utf8'), json(site + '/github-profile.json'),
    json('https://api.github.com/repos/FlorianBruniaux/claude-code-ultimate-guide'),
    json('https://api.github.com/repos/rtk-ai/rtk'),
  ])
  const { after, snapshot } = prepareSync(before, previous, feed, guide, rtk)
  if (before === after && previous === snapshot) console.log('Profile already up to date')
  else if (process.argv.includes('--write')) {
    assert.equal(await readFile(file, 'utf8'), before, 'README changed during sync')
    assert.equal(await readFile(portfolioPath, 'utf8'), previous, 'Project snapshot changed during sync')
    if (previous !== snapshot) await writeFile(portfolioPath, snapshot)
    if (before !== after) await writeFile(file, after)
    console.log('Updated profile from published portfolio')
  } else console.log('Changes available. Run with --write to update README.md.')
}
