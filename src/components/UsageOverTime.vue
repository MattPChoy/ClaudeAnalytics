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

// ── URL state helpers ────────────────────────────────────────────────────────
function getParam(key, fallback) {
  return new URLSearchParams(window.location.search).get(key) || fallback
}

function setParams(updates) {
  const params = new URLSearchParams(window.location.search)
  for (const [k, v] of Object.entries(updates)) params.set(k, v)
  const newUrl = `${window.location.pathname}?${params.toString()}`
  window.history.replaceState(null, '', newUrl)
}

// ── State ────────────────────────────────────────────────────────────────────
const timespan = ref(getParam('timespan', '24h'))
const resolution = ref(getParam('resolution', '1h'))
const refreshInterval = ref(Number(getParam('refresh', '0')))

const timespanOptions = [
  { value: '3h', label: '3 hours' },
  { value: '24h', label: '1 day' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '1y', label: '1 year' },
]

const resolutionOptions = [
  { value: '1h', label: 'Hourly' },
  { value: '1d', label: 'Daily' },
  { value: '1w', label: 'Weekly' },
]

const refreshOptions = [
  { value: 0, label: 'Off' },
  { value: 30, label: '30s' },
  { value: 60, label: '1m' },
  { value: 300, label: '5m' },
  { value: 600, label: '10m' },
]

const chartData = ref(null)
const loading = ref(true)
let refreshTimer = null

const COLORS = {
  input: '#6366f1',
  output: '#10b981',
  cache_read: '#f59e0b',
  cache_creation: '#8b5cf6',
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
          label: 'Input Tokens',
          data: buckets.map((b) => b.input_tokens),
          borderColor: COLORS.input,
          backgroundColor: COLORS.input + '22',
          fill: true,
          tension: 0.3,
          pointRadius: 2,
        },
        {
          label: 'Output Tokens',
          data: buckets.map((b) => b.output_tokens),
          borderColor: COLORS.output,
          backgroundColor: COLORS.output + '22',
          fill: true,
          tension: 0.3,
          pointRadius: 2,
        },
        {
          label: 'Cache Read',
          data: buckets.map((b) => b.cache_read_input_tokens),
          borderColor: COLORS.cache_read,
          backgroundColor: COLORS.cache_read + '22',
          fill: true,
          tension: 0.3,
          pointRadius: 2,
        },
        {
          label: 'Cache Creation',
          data: buckets.map((b) => b.cache_creation_input_tokens),
          borderColor: COLORS.cache_creation,
          backgroundColor: COLORS.cache_creation + '22',
          fill: true,
          tension: 0.3,
          pointRadius: 2,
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
      labels: { color: '#8892a4', boxWidth: 12, padding: 16 },
    },
    tooltip: {
      backgroundColor: '#1a1d27',
      borderColor: '#2e3450',
      borderWidth: 1,
      titleColor: '#e2e8f0',
      bodyColor: '#8892a4',
      callbacks: {
        label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y.toLocaleString()}`,
      },
    },
  },
  scales: {
    x: {
      ticks: { color: '#8892a4', maxTicksLimit: 12 },
      grid: { color: '#2e3450' },
    },
    y: {
      ticks: {
        color: '#8892a4',
        callback: (v) => (v >= 1000 ? (v / 1000).toFixed(0) + 'K' : v),
      },
      grid: { color: '#2e3450' },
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
      <div class="control-group">
        <span class="control-label">Timespan</span>
        <div class="btn-group">
          <button
            v-for="opt in timespanOptions"
            :key="opt.value"
            class="btn"
            :class="{ active: timespan === opt.value }"
            @click="timespan = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>
      <div class="control-group">
        <span class="control-label">Resolution</span>
        <div class="btn-group">
          <button
            v-for="opt in resolutionOptions"
            :key="opt.value"
            class="btn"
            :class="{ active: resolution === opt.value }"
            @click="resolution = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>
      <div class="control-group refresh-group">
        <span class="control-label">Auto-refresh</span>
        <div class="btn-group">
          <button
            v-for="opt in refreshOptions"
            :key="opt.value"
            class="btn"
            :class="{ active: refreshInterval === opt.value }"
            @click="refreshInterval = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>
    </div>
    <div class="chart-wrap">
      <div
        v-if="loading"
        class="loading"
      >
        Loading…
      </div>
      <Line
        v-else-if="chartData"
        :data="chartData"
        :options="chartOptions"
      />
    </div>
  </div>
</template>

<style scoped>
.controls {
  display: flex;
  gap: 20px;
  margin-bottom: 16px;
  flex-wrap: wrap;
  align-items: center;
}

.control-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.refresh-group {
  margin-left: auto;
}

.control-label {
  color: var(--text-muted);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  white-space: nowrap;
}

.btn-group {
  display: flex;
  gap: 4px;
}

.btn {
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text-muted);
  border-radius: 6px;
  padding: 4px 12px;
  font-size: 12px;
  cursor: pointer;
  transition:
    background 0.15s,
    color 0.15s,
    border-color 0.15s;
  white-space: nowrap;
}

.btn:hover {
  border-color: var(--accent);
  color: var(--text);
}

.btn.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.chart-wrap {
  position: relative;
  min-height: 180px;
}

.loading {
  text-align: center;
  color: var(--text-muted);
  padding: 40px 0;
}
</style>
