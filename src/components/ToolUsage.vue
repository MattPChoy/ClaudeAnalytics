<script setup>
import { ref, computed, onMounted } from 'vue'
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const tools = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    const res = await fetch('/api/tools')
    tools.value = await res.json()
  } finally {
    loading.value = false
  }
})

const top = computed(() => tools.value.slice(0, 20))

const chartData = computed(() => ({
  labels: top.value.map((t) => (t.name.length > 10 ? t.name.slice(0, 10) + '…' : t.name)),
  datasets: [
    {
      label: 'Uses',
      data: top.value.map((t) => t.count),
      backgroundColor: '#7a9a6e44',
      borderColor: '#7a9a6e',
      borderWidth: 1,
      borderRadius: 1,
      borderSkipped: false,
    },
  ],
}))

const chartOptions = computed(() => ({
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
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
        title: (items) => {
          return top.value[items[0].dataIndex].name
        },
        label: (ctx) => ` ${ctx.parsed.x.toLocaleString()} calls`,
      },
    },
  },
  scales: {
    x: {
      ticks: {
        color: '#6b6357',
        font: { family: "'JetBrains Mono', monospace", size: 10 },
        callback: (v) => v.toLocaleString(),
      },
      grid: { color: '#1c1a15' },
      border: { display: false },
    },
    y: {
      ticks: {
        color: '#a89f8d',
        font: { family: "'JetBrains Mono', monospace", size: 11 },
      },
      grid: { display: false },
      border: { display: false },
    },
  },
}))

const chartHeight = computed(() => Math.max(200, top.value.length * 34))
</script>

<template>
  <div v-if="loading" class="loading">...</div>
  <div v-else-if="!tools.length" class="empty">No tool use data found.</div>
  <div v-else class="chart-wrap" :style="{ height: chartHeight + 'px' }">
    <Bar :data="chartData" :options="chartOptions" />
  </div>
</template>

<style scoped>
.chart-wrap {
  position: relative;
  width: 100%;
}

.loading,
.empty {
  text-align: center;
  color: var(--text-dim);
  padding: 24px 0;
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 4px;
}
</style>
