import express from 'express'
import path from 'path'
import fs from 'fs'
import os from 'os'
import readline from 'readline'
import { fileURLToPath } from 'url'
import fg from 'fast-glob'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const app = express()
const PORT = process.env.PORT || 3001
const isDev = process.env.NODE_ENV !== 'production'

// Serve built frontend in production
if (!isDev) {
  app.use(express.static(path.join(__dirname, 'dist')))
}

// ── Pricing per model (USD per million tokens) ──────────────────────────────
const PRICING = {
  'claude-opus-4-6': { input: 15, output: 75, cache_write: 18.75, cache_read: 1.5 },
  'claude-opus-4-5': { input: 15, output: 75, cache_write: 18.75, cache_read: 1.5 },
  'claude-sonnet-4-6': { input: 3, output: 15, cache_write: 3.75, cache_read: 0.3 },
  'claude-sonnet-4-5': { input: 3, output: 15, cache_write: 3.75, cache_read: 0.3 },
  'claude-haiku-4-5': { input: 0.8, output: 4, cache_write: 1, cache_read: 0.08 },
  'claude-haiku-4-5-20251001': {
    input: 0.8,
    output: 4,
    cache_write: 1,
    cache_read: 0.08,
  },
}
const DEFAULT_PRICING = PRICING['claude-sonnet-4-6']

function getPricing(model) {
  if (!model) return DEFAULT_PRICING
  if (PRICING[model]) return PRICING[model]
  for (const key of Object.keys(PRICING)) {
    if (model.startsWith(key)) return PRICING[key]
  }
  return DEFAULT_PRICING
}

function calcCost(usage, model) {
  const p = getPricing(model)
  return (
    ((usage.input_tokens || 0) * p.input +
      (usage.output_tokens || 0) * p.output +
      (usage.cache_creation_input_tokens || 0) * p.cache_write +
      (usage.cache_read_input_tokens || 0) * p.cache_read) /
    1_000_000
  )
}

// ── JSONL parsing ────────────────────────────────────────────────────────────
async function parseJSONLFile(filePath) {
  const entries = []
  try {
    const rl = readline.createInterface({
      input: fs.createReadStream(filePath),
      crlfDelay: Infinity,
    })
    for await (const line of rl) {
      const trimmed = line.trim()
      if (!trimmed) continue
      try {
        const obj = JSON.parse(trimmed)
        if (obj.type === 'assistant' && obj.message?.usage) {
          entries.push(obj)
        }
      } catch {
        // skip malformed lines
      }
    }
  } catch {
    // skip unreadable files
  }
  return entries
}

// ── Project name extraction ──────────────────────────────────────────────────
function projectNameFromEntry(entry, filePath) {
  if (entry.cwd) {
    const name = path.basename(entry.cwd)
    if (name && name !== '.') return name
  }
  const claudeProjects = path.join(os.homedir(), '.claude', 'projects')
  const rel = path.relative(claudeProjects, filePath)
  const topDir = rel.split(path.sep)[0]
  if (topDir) {
    const parts = topDir.replace(/^-/, '').split('-')
    return parts[parts.length - 1] || topDir
  }
  return 'Unknown'
}

// ── Load all data (cached) ───────────────────────────────────────────────────
let cachedEntries = null
let cacheTime = 0
const CACHE_TTL = 30_000

async function getAllEntries() {
  const now = Date.now()
  if (cachedEntries && now - cacheTime < CACHE_TTL) return cachedEntries

  const claudeDir = path.join(os.homedir(), '.claude', 'projects')
  let files = []
  try {
    files = await fg('**/*.jsonl', { cwd: claudeDir, absolute: true })
  } catch {
    files = []
  }

  const all = []
  for (const file of files) {
    const entries = await parseJSONLFile(file)
    for (const entry of entries) {
      entry._project = projectNameFromEntry(entry, file)
      entry._cost = calcCost(entry.message.usage, entry.message.model)
      entry._ts = new Date(entry.timestamp).getTime()
    }
    all.push(...entries)
  }

  cachedEntries = all
  cacheTime = now
  return all
}

// ── Timespan helpers ─────────────────────────────────────────────────────────
const TIMESPAN_MS = {
  '3h': 3 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  '1y': 365 * 24 * 60 * 60 * 1000,
}
const RESOLUTION_MS = {
  '1h': 60 * 60 * 1000,
  '1d': 24 * 60 * 60 * 1000,
  '1w': 7 * 24 * 60 * 60 * 1000,
}

// ── API: usage over time ─────────────────────────────────────────────────────
app.get('/api/stats', async (req, res) => {
  try {
    const timespan = req.query.timespan || '24h'
    const resolution = req.query.resolution || '1h'
    const spanMs = TIMESPAN_MS[timespan] ?? TIMESPAN_MS['24h']
    const bucketMs = RESOLUTION_MS[resolution] ?? RESOLUTION_MS['1h']
    const cutoff = Date.now() - spanMs

    const entries = await getAllEntries()
    const buckets = {}

    for (const e of entries) {
      if (e._ts < cutoff) continue
      const bucketKey = Math.floor(e._ts / bucketMs) * bucketMs
      if (!buckets[bucketKey]) {
        buckets[bucketKey] = {
          time: bucketKey,
          input_tokens: 0,
          output_tokens: 0,
          cache_creation_input_tokens: 0,
          cache_read_input_tokens: 0,
          cost: 0,
        }
      }
      const b = buckets[bucketKey]
      const u = e.message.usage
      b.input_tokens += u.input_tokens || 0
      b.output_tokens += u.output_tokens || 0
      b.cache_creation_input_tokens += u.cache_creation_input_tokens || 0
      b.cache_read_input_tokens += u.cache_read_input_tokens || 0
      b.cost += e._cost
    }

    // Fill empty buckets across the full timespan
    const startBucket = Math.floor(cutoff / bucketMs) * bucketMs
    const endBucket = Math.floor(Date.now() / bucketMs) * bucketMs
    for (let t = startBucket; t <= endBucket; t += bucketMs) {
      if (!buckets[t]) {
        buckets[t] = {
          time: t,
          input_tokens: 0,
          output_tokens: 0,
          cache_creation_input_tokens: 0,
          cache_read_input_tokens: 0,
          cost: 0,
        }
      }
    }

    const result = Object.values(buckets).sort((a, b) => a.time - b.time)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Shared time filter ───────────────────────────────────────────────────────
function filterByTimespan(entries, timespan) {
  const spanMs = TIMESPAN_MS[timespan]
  if (!spanMs) return entries
  const cutoff = Date.now() - spanMs
  return entries.filter((e) => e._ts >= cutoff)
}

// ── API: summary totals + model breakdown ────────────────────────────────────
app.get('/api/summary', async (req, res) => {
  try {
    const all = await getAllEntries()
    const entries = req.query.timespan
      ? filterByTimespan(all, req.query.timespan)
      : all
    const totals = {
      input_tokens: 0,
      output_tokens: 0,
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 0,
      total_cost: 0,
    }
    const models = {}

    for (const e of entries) {
      const u = e.message.usage
      const model = e.message.model || 'unknown'
      totals.input_tokens += u.input_tokens || 0
      totals.output_tokens += u.output_tokens || 0
      totals.cache_creation_input_tokens += u.cache_creation_input_tokens || 0
      totals.cache_read_input_tokens += u.cache_read_input_tokens || 0
      totals.total_cost += e._cost

      if (!models[model]) {
        models[model] = {
          model,
          input_tokens: 0,
          output_tokens: 0,
          cache_creation_input_tokens: 0,
          cache_read_input_tokens: 0,
          cost: 0,
        }
      }
      models[model].input_tokens += u.input_tokens || 0
      models[model].output_tokens += u.output_tokens || 0
      models[model].cache_creation_input_tokens += u.cache_creation_input_tokens || 0
      models[model].cache_read_input_tokens += u.cache_read_input_tokens || 0
      models[model].cost += e._cost
    }

    res.json({
      totals,
      models: Object.values(models).sort((a, b) => b.cost - a.cost),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── API: cost per project ────────────────────────────────────────────────────
app.get('/api/projects', async (req, res) => {
  try {
    const all = await getAllEntries()
    const entries = req.query.timespan
      ? filterByTimespan(all, req.query.timespan)
      : all
    const projects = {}

    for (const e of entries) {
      const name = e._project
      const u = e.message.usage
      if (!projects[name]) {
        projects[name] = {
          project: name,
          path: e.cwd || null,
          input_tokens: 0,
          output_tokens: 0,
          cache_creation_input_tokens: 0,
          cache_read_input_tokens: 0,
          cost: 0,
        }
      }
      projects[name].input_tokens += u.input_tokens || 0
      projects[name].output_tokens += u.output_tokens || 0
      projects[name].cache_creation_input_tokens += u.cache_creation_input_tokens || 0
      projects[name].cache_read_input_tokens += u.cache_read_input_tokens || 0
      projects[name].cost += e._cost
    }

    const result = Object.values(projects).sort((a, b) => b.cost - a.cost)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── API: tool use counts ─────────────────────────────────────────────────────
app.get('/api/tools', async (req, res) => {
  try {
    const all = await getAllEntries()
    const entries = req.query.timespan
      ? filterByTimespan(all, req.query.timespan)
      : all
    const tools = {}

    for (const e of entries) {
      const content = e.message?.content
      if (!Array.isArray(content)) continue
      for (const block of content) {
        if (block.type === 'tool_use' && block.name) {
          tools[block.name] = (tools[block.name] || 0) + 1
        }
      }
    }

    const result = Object.entries(tools)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// In production serve Vue app for all non-API routes
if (!isDev) {
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`Claude Analytics API running on http://localhost:${PORT}`)
  if (!isDev) {
    console.log(`Open http://localhost:${PORT} in your browser`)
  }
})
