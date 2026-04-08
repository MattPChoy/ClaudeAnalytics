<script setup>
import { ref, watch, onMounted, computed } from 'vue'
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

const props = defineProps({
  timespan: { type: String, required: true },
  resolution: { type: String, required: true },
})

const chartData = ref(null)
const loading = ref(true)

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
  const isFirstLoad = !chartData.value
  if (isFirstLoad) loading.value = true
  try {
    const res = await fetch(
      `/api/stats?timespan=${props.timespan}&resolution=${props.resolution}`
    )
    const buckets = await res.json()
    const labels = buckets.map((b) => formatLabel(b.time, props.resolution))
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
    if (isFirstLoad) loading.value = false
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
        label: (ctx) =>
          ` ${ctx.dataset.label}: ${ctx.parsed.y.toLocaleString()}`,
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

watch([() => props.timespan, () => props.resolution], loadData)
onMounted(loadData)
</script>

<template>
  <div class="chart-area">
    <div
      v-if="loading"
      class="loading"
    >
      ...
    </div>
    <Line
      v-else-if="chartData"
      :data="chartData"
      :options="chartOptions"
    />
  </div>
</template>

<style scoped>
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
