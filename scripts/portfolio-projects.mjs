import assert from 'node:assert/strict'

const statuses = new Set(['active', 'maintained', 'experimental', 'archived', 'coming soon'])
const other = { id: 'other-projects', title: 'Other work', description: 'Additional projects from my portfolio.' }
const fields = ['demo', 'description', 'github', 'id', 'name', 'route', 'stack', 'status']

function safeText(value) {
  assert(typeof value === 'string' && value.trim() && value.length < 800 && !/[\p{Cc}\u2028\u2029]/u.test(value), 'Invalid project text')
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replace(/[\\*\x60_[\]|~]/g, '\\$&')
}

function checkLink(value, github = false) {
  if (value === null) return
  assert(typeof value === 'string' && value.startsWith('https://') && !/[\s\\<>()"|\p{Cc}]/u.test(value), 'Invalid project URL')
  const url = new URL(value)
  assert(!url.username && !url.password, 'Invalid project URL')
  if (github) assert(/^https:\/\/github\.com\/[\w-]+\/[\w.-]+\/?$/.test(value), 'Invalid repository URL')
}

// Data from the published directory drives membership. The companion manifest
// supplies local editorial choices, never a fallback for removed repositories.
export function projectCatalog(manifest, entries) {
  assert(Array.isArray(entries) && entries.length > 0 && entries.length <= 500, 'Missing or invalid projects')
  const ids = new Set()
  const repos = new Set()
  const routes = [...manifest.routes, other]
  const projects = entries.map(entry => {
    assert.deepEqual(Object.keys(entry).sort(), fields, 'Unexpected project fields')
    const { id, name, route, description, status, stack, github, demo } = entry
    assert(typeof id === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(id) && !ids.has(id), 'Invalid or duplicate project id')
    ids.add(id)
    assert(routes.some(r => r.id === route) && statuses.has(status), 'Invalid project route or status')
    // Names also appear in quoted Mermaid labels.
    assert(typeof name === 'string' && /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .+/&():_-]{0,99}$/u.test(name), 'Invalid project name')
    assert(Array.isArray(stack) && stack.length <= 3, 'Invalid project stack')
    const tags = stack.map(safeText)
    checkLink(github, true)
    checkLink(demo)
    const soon = status === 'coming soon'
    assert(!soon || (!github && !demo), 'Unreleased project must link only to its portfolio page')
    const repo = github?.toLowerCase().replace(/\/$/, '')
    if (repo) {
      assert(!repos.has(repo), 'Duplicate project repository')
      repos.add(repo)
    }
    const local = manifest.projects.find(p => p.id === id || (repo && p.github?.toLowerCase() === repo))
    const page = 'https://www.florian.bruniaux.com/projects/' + id + '/'
    // Keep profile-only package links and RTK's official homepage.
    const extra = ['rtk', 'yt-insights', 'dep-scope'].includes(local?.id) ? local.website : null
    const website = soon ? null : demo ?? extra
    return {
      id, name, route, github, website, page, lifecycle: status,
      description: safeText(description),
      profile_link: local?.profile_link === 'website' && website ? 'website' : 'repository',
      tags: local?.tags ?? tags, format: local?.format,
      ...(soon ? { status: 'soon', preview_url: page } : {}),
    }
  })

  // This separately published snapshot has no portfolio entry.
  const snapshot = manifest.projects.find(p => p.id === 'agent-router-core')
  if (snapshot && !ids.has(snapshot.id) && !repos.has(snapshot.github.toLowerCase())) {
    projects.push({ ...snapshot, lifecycle: 'snapshot', description: snapshot.use_when })
  }
  return { ...manifest, routes: routes.filter(r => projects.some(p => p.route === r.id)), projects, portfolio: true }
}
