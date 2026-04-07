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

// Show top 20 tools
const top = computed(() => tools.value.slice(0, 20))

const chartData = computed(() => ({
  labels: top.value.map((t) =>
    t.name.length > 10 ? t.name.slice(0, 10) + '…' : t.name
  ),
  datasets: [
    {
      label: 'Uses',
      data: top.value.map((t) => t.count),
      backgroundColor: '#10b981cc',
      borderColor: '#10b981',
      borderWidth: 1,
      borderRadius: 6,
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
      backgroundColor: '#1a1d27',
      borderColor: '#2e3450',
      borderWidth: 1,
      titleColor: '#e2e8f0',
      bodyColor: '#8892a4',
      callbacks: {
        label: (ctx) => ` ${ctx.parsed.x.toLocaleString()} uses`,
      },
    },
  },
  scales: {
    x: {
      ticks: {
        color: '#8892a4',
        callback: (v) => v.toLocaleString(),
      },
      grid: { color: '#2e3450' },
    },
    y: {
      ticks: { color: '#e2e8f0' },
      grid: { display: false },
    },
  },
}))

const chartHeight = computed(() => Math.max(200, top.value.length * 36))
</script>

<template>
  <div
    v-if="loading"
    class="loading"
  >
    Loading…
  </div>
  <div
    v-else-if="!tools.length"
    class="empty"
  >
    No tool use data found.
  </div>
  <div
    v-else
    class="chart-wrap"
    :style="{ height: chartHeight + 'px' }"
  >
    <Bar
      :data="chartData"
      :options="chartOptions"
    />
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
  color: var(--text-muted);
  padding: 24px 0;
}
</style>
