<script setup>
import { ref, watch, onMounted, onUnmounted, computed } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

function getParam(key, fallback) {
  return new URLSearchParams(window.location.search).get(key) || fallback
}

function setParams(updates) {
  const params = new URLSearchParams(window.location.search)
  for (const [k, v] of Object.entries(updates)) params.set(k, v)
  const newUrl = `${window.location.pathname}?${params.toString()}`
  window.history.replaceState(null, '', newUrl)
}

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

const chartData = ref(null)
const loading = ref(true)
let refreshTimer = null

const COLORS = {
  input: '#c9a84c',
  output: '#7a9a6e',
  cache_read: '#6e8294',
  cache_creation: '#c47a4a',
}

function formatLabel(ts, res) {
  const d = new Date(ts)
  if (res === '1w' || res === '1d') {
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  }
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

async function loadData() {
  loading.value = true
  try {
    const res = await fetch(
      `/api/stats?timespan=${timespan.value}&resolution=${resolution.value}`
    )
    const buckets = await res.json()
    const labels = buckets.map((b) => formatLabel(b.time, resolution.value))
    chartData.value = {
      labels,
      datasets: [
        {
          label: 'Input',
          data: buckets.map((b) => b.input_tokens),
          borderColor: COLORS.input,
          backgroundColor: COLORS.input + '18',
          fill: true,
          tension: 0.35,
          pointRadius: 0,
          pointHoverRadius: 4,
          borderWidth: 1.5,
        },
        {
          label: 'Output',
          data: buckets.map((b) => b.output_tokens),
          borderColor: COLORS.output,
          backgroundColor: COLORS.output + '18',
          fill: true,
          tension: 0.35,
          pointRadius: 0,
          pointHoverRadius: 4,
          borderWidth: 1.5,
        },
        {
          label: 'Cache Read',
          data: buckets.map((b) => b.cache_read_input_tokens),
          borderColor: COLORS.cache_read,
          backgroundColor: COLORS.cache_read + '18',
          fill: true,
          tension: 0.35,
          pointRadius: 0,
          pointHoverRadius: 4,
          borderWidth: 1.5,
        },
        {
          label: 'Cache Write',
          data: buckets.map((b) => b.cache_creation_input_tokens),
          borderColor: COLORS.cache_creation,
          backgroundColor: COLORS.cache_creation + '18',
          fill: true,
          tension: 0.35,
          pointRadius: 0,
          pointHoverRadius: 4,
          borderWidth: 1.5,
        },
      ],
    }
  } finally {
    loading.value = false
  }
}

function scheduleRefresh() {
  if (refreshTimer) clearInterval(refreshTimer)
  if (refreshInterval.value > 0) {
    refreshTimer = setInterval(loadData, refreshInterval.value * 1000)
  }
}

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: true,
  aspectRatio: 3,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: {
      labels: {
        color: '#6b6357',
        boxWidth: 10,
        boxHeight: 2,
        padding: 20,
        font: { family: "'Outfit', sans-serif", size: 11 },
      },
    },
    tooltip: {
      backgroundColor: '#14130f',
      borderColor: '#2a2720',
      borderWidth: 1,
      titleColor: '#f0e6d0',
      bodyColor: '#a89f8d',
      titleFont: { family: "'Outfit', sans-serif", weight: '500' },
      bodyFont: { family: "'JetBrains Mono', monospace", size: 11 },
      padding: 12,
      cornerRadius: 2,
      callbacks: {
        label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y.toLocaleString()}`,
      },
    },
  },
  scales: {
    x: {
      ticks: {
        color: '#6b6357',
        maxTicksLimit: 12,
        font: { family: "'JetBrains Mono', monospace", size: 10 },
      },
      grid: { color: '#1c1a15', lineWidth: 1 },
      border: { color: '#2a2720' },
    },
    y: {
      ticks: {
        color: '#6b6357',
        font: { family: "'JetBrains Mono', monospace", size: 10 },
        callback: (v) => (v >= 1000 ? (v / 1000).toFixed(0) + 'K' : v),
      },
      grid: { color: '#1c1a15', lineWidth: 1 },
      border: { display: false },
    },
  },
}))

watch(timespan, (v) => {
  setParams({ timespan: v })
  loadData()
})
watch(resolution, (v) => {
  setParams({ resolution: v })
  loadData()
})
watch(refreshInterval, (v) => {
  setParams({ refresh: v })
  scheduleRefresh()
})

onMounted(() => {
  loadData()
  scheduleRefresh()
})

onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
})
</script>

<template>
  <div>
    <div class="controls">
      <div class="control-section">
        <span class="control-label">Range</span>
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
      <div class="control-section">
        <span class="control-label">Interval</span>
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
      <div class="control-section push-right">
        <span class="control-label">Live</span>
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
    <div class="chart-area">
      <div v-if="loading" class="loading">...</div>
      <Line v-else-if="chartData" :data="chartData" :options="chartOptions" />
    </div>
  </div>
</template>

<style scoped>
.controls {
  display: flex;
  gap: 24px;
  margin-bottom: 20px;
  flex-wrap: wrap;
  align-items: center;
}

.control-section {
  display: flex;
  align-items: center;
  gap: 10px;
}

.push-right {
  margin-left: auto;
}

.control-label {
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
  padding: 4px 14px;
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

.chart-area {
  position: relative;
  min-height: 180px;
}

.loading {
  text-align: center;
  color: var(--text-dim);
  padding: 60px 0;
  font-family: var(--font-mono);
  letter-spacing: 4px;
  animation: fadeIn 1s ease-in-out infinite alternate;
}
</style>
