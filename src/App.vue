<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import StatCards from './components/StatCards.vue'
import UsageOverTime from './components/UsageOverTime.vue'
import TokenBreakdown from './components/TokenBreakdown.vue'
import ModelBreakdown from './components/ModelBreakdown.vue'
import CostByProject from './components/CostByProject.vue'
import ToolUsage from './components/ToolUsage.vue'

// ── URL state ────────────────────────────────────────────────────────────────
function getParam(key, fallback) {
  return new URLSearchParams(window.location.search).get(key) || fallback
}
function setParams(updates) {
  const params = new URLSearchParams(window.location.search)
  for (const [k, v] of Object.entries(updates)) params.set(k, v)
  window.history.replaceState(null, '', `${window.location.pathname}?${params}`)
}

// ── Filter state ─────────────────────────────────────────────────────────────
const timespan = ref(getParam('timespan', '24h'))
const resolution = ref(getParam('resolution', '1h'))
const refreshInterval = ref(Number(getParam('refresh', '0')))

const timespanOptions = [
  { value: '3h', label: '3H' },
  { value: '24h', label: '1D' },
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
  { value: '1y', label: '1Y' },
]
const resolutionOptions = [
  { value: '1h', label: 'Hour' },
  { value: '1d', label: 'Day' },
  { value: '1w', label: 'Week' },
]
const refreshOptions = [
  { value: 0, label: 'Off' },
  { value: 30, label: '30s' },
  { value: 60, label: '1m' },
  { value: 300, label: '5m' },
]

// ── Data ─────────────────────────────────────────────────────────────────────
const summary = ref(null)
const projects = ref([])
const tools = ref([])
const loading = ref(true)
const error = ref(null)

async function loadAll() {
  const ts = timespan.value
  const [sumRes, projRes, toolRes] = await Promise.all([
    fetch(`/api/summary?timespan=${ts}`),
    fetch(`/api/projects?timespan=${ts}`),
    fetch(`/api/tools?timespan=${ts}`),
  ])
  summary.value = await sumRes.json()
  projects.value = await projRes.json()
  tools.value = await toolRes.json()
}

// ── Auto-refresh ─────────────────────────────────────────────────────────────
let refreshTimer = null
function scheduleRefresh() {
  if (refreshTimer) clearInterval(refreshTimer)
  if (refreshInterval.value > 0) {
    refreshTimer = setInterval(loadAll, refreshInterval.value * 1000)
  }
}

// ── Watchers ─────────────────────────────────────────────────────────────────
watch(timespan, (v) => {
  setParams({ timespan: v })
  loadAll()
})
watch(resolution, (v) => {
  setParams({ resolution: v })
})
watch(refreshInterval, (v) => {
  setParams({ refresh: v })
  scheduleRefresh()
})

onMounted(async () => {
  try {
    await loadAll()
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
  scheduleRefresh()
})

onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
})
</script>

<template>
  <div class="app">
    <header class="header">
      <div class="header-inner">
        <div class="header-top">
          <div class="brand">
            <h1 class="brand-name">
              Claude Analytics
            </h1>
            <span class="brand-sub">Token usage &amp; cost dashboard</span>
          </div>
          <div class="filters">
            <div class="filter-section">
              <span class="filter-label">Range</span>
              <div class="pill-group">
                <button
                  v-for="opt in timespanOptions"
                  :key="opt.value"
                  class="pill"
                  :class="{ active: timespan === opt.value }"
                  @click="timespan = opt.value"
                >
                  {{ opt.label }}
                </button>
              </div>
            </div>
            <div class="filter-section">
              <span class="filter-label">Interval</span>
              <div class="pill-group">
                <button
                  v-for="opt in resolutionOptions"
                  :key="opt.value"
                  class="pill"
                  :class="{ active: resolution === opt.value }"
                  @click="resolution = opt.value"
                >
                  {{ opt.label }}
                </button>
              </div>
            </div>
            <div class="filter-section">
              <span class="filter-label">Live</span>
              <div class="pill-group">
                <button
                  v-for="opt in refreshOptions"
                  :key="opt.value"
                  class="pill pill-sm"
                  :class="{ active: refreshInterval === opt.value }"
                  @click="refreshInterval = opt.value"
                >
                  {{ opt.label }}
                </button>
              </div>
            </div>
          </div>
        </div>
        <div class="header-rule" />
      </div>
    </header>

    <main class="main">
      <div
        v-if="loading"
        class="state-msg"
      >
        <span class="state-dots">...</span> Loading data
      </div>
      <div
        v-else-if="error"
        class="state-msg state-error"
      >
        {{ error }}
      </div>
      <template v-else>
        <StatCards :summary="summary" />

        <section class="panel panel-hero">
          <div class="panel-header">
            <h2 class="panel-title">
              Usage Over Time
            </h2>
          </div>
          <UsageOverTime
            :timespan="timespan"
            :resolution="resolution"
          />
        </section>

        <div class="grid-2">
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">
                Token Breakdown
              </h2>
            </div>
            <TokenBreakdown :summary="summary" />
          </section>
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">
                Model Breakdown
              </h2>
            </div>
            <ModelBreakdown :summary="summary" />
          </section>
        </div>

        <div class="grid-2">
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">
                Cost by Project
              </h2>
            </div>
            <CostByProject :projects="projects" />
          </section>
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">
                Tool Usage
              </h2>
            </div>
            <ToolUsage :tools="tools" />
          </section>
        </div>
      </template>
    </main>

    <footer class="footer">
      <span class="footer-text">~/.claude</span>
    </footer>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.header {
  padding: 24px 40px 0;
  animation: fadeIn 0.6s ease-out;
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--bg);
}

.header-inner {
  max-width: 1440px;
  margin: 0 auto;
  width: 100%;
}

.header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  gap: 24px;
}

.brand {
  flex-shrink: 0;
}

.brand-name {
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 400;
  color: var(--cream);
  letter-spacing: -0.2px;
  line-height: 1.2;
}

.brand-sub {
  font-family: var(--font-body);
  font-size: 12px;
  color: var(--text-dim);
  font-weight: 300;
  letter-spacing: 0.3px;
}

.filters {
  display: flex;
  gap: 20px;
  align-items: center;
  flex-wrap: wrap;
}

.filter-section {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-label {
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: var(--text-dim);
  white-space: nowrap;
}

.pill-group {
  display: flex;
  gap: 2px;
  background: var(--surface-2);
  padding: 2px;
  border: 1px solid var(--border);
}

.pill {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 400;
  padding: 4px 12px;
  background: transparent;
  color: var(--text-dim);
  border: none;
  cursor: pointer;
  transition: all 0.15s ease;
  letter-spacing: 0.5px;
}

.pill-sm {
  padding: 4px 10px;
}

.pill:hover {
  color: var(--text-secondary);
}

.pill.active {
  background: var(--surface-3);
  color: var(--gold);
  border: 1px solid var(--gold-dim);
  margin: -1px;
}

.header-rule {
  height: 1px;
  background: linear-gradient(
    90deg,
    var(--gold-dim) 0%,
    var(--border) 40%,
    transparent 100%
  );
}

.main {
  padding: 28px 40px 48px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 1440px;
  margin: 0 auto;
  width: 100%;
}

.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  padding: 24px 28px;
  animation: fadeUp 0.5s ease-out both;
}

.panel:nth-child(2) {
  animation-delay: 0.05s;
}
.panel:nth-child(3) {
  animation-delay: 0.1s;
}
.panel:nth-child(4) {
  animation-delay: 0.15s;
}

.panel-hero {
  border-left: 2px solid var(--gold-dim);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}

.panel-title {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 400;
  color: var(--cream);
  letter-spacing: 0.2px;
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.state-msg {
  text-align: center;
  color: var(--text-dim);
  padding: 80px 0;
  font-family: var(--font-mono);
  font-size: 13px;
  letter-spacing: 1px;
}

.state-dots {
  animation: fadeIn 1s ease-in-out infinite alternate;
}

.state-error {
  color: var(--rose);
}

.footer {
  margin-top: auto;
  padding: 24px 40px;
  text-align: center;
}

.footer-text {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 1px;
}

@media (max-width: 900px) {
  .grid-2 {
    grid-template-columns: 1fr;
  }

  .header,
  .main {
    padding-left: 20px;
    padding-right: 20px;
  }

  .header-top {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
