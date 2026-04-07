<script setup>
import { computed } from 'vue'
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

const props = defineProps({
  projects: { type: Array, required: true },
})

// Show top 15 projects by cost
const top = computed(() => props.projects.slice(0, 15))

const chartData = computed(() => ({
  labels: top.value.map((p) => p.project),
  datasets: [
    {
      label: 'Cost (USD)',
      data: top.value.map((p) => +p.cost.toFixed(2)),
      backgroundColor: '#6366f1cc',
      borderColor: '#6366f1',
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
        title: (items) => {
          const proj = top.value[items[0].dataIndex]
          return proj.path ? [proj.project, proj.path] : proj.project
        },
        label: (ctx) => {
          const proj = top.value[ctx.dataIndex]
          return [
            ` Cost: $${proj.cost.toFixed(2)}`,
            ` Input: ${(proj.input_tokens || 0).toLocaleString()}`,
            ` Output: ${(proj.output_tokens || 0).toLocaleString()}`,
            ` Cache Read: ${(proj.cache_read_input_tokens || 0).toLocaleString()}`,
          ]
        },
      },
    },
  },
  scales: {
    x: {
      ticks: {
        color: '#8892a4',
        callback: (v) => '$' + Number(v).toFixed(2),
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
  <div v-if="!projects.length" class="empty">No project data found.</div>
  <div v-else class="chart-wrap" :style="{ height: chartHeight + 'px' }">
    <Bar :data="chartData" :options="chartOptions" />
  </div>
</template>

<style scoped>
.chart-wrap {
  position: relative;
  width: 100%;
}

.empty {
  text-align: center;
  color: var(--text-muted);
  padding: 24px 0;
}
</style>
