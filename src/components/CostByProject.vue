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

const top = computed(() => props.projects.slice(0, 15))

const chartData = computed(() => ({
  labels: top.value.map((p) => p.project),
  datasets: [
    {
      label: 'Cost (USD)',
      data: top.value.map((p) => +p.cost.toFixed(2)),
      backgroundColor: '#c9a84c44',
      borderColor: '#c9a84c',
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
        color: '#6b6357',
        font: { family: "'JetBrains Mono', monospace", size: 10 },
        callback: (v) => '$' + Number(v).toFixed(0),
      },
      grid: { color: '#1c1a15' },
      border: { display: false },
    },
    y: {
      ticks: {
        color: '#a89f8d',
        font: { family: "'Outfit', sans-serif", size: 12 },
      },
      grid: { display: false },
      border: { display: false },
    },
  },
}))

const chartHeight = computed(() => Math.max(200, top.value.length * 34))
</script>

<template>
  <div
    v-if="!projects.length"
    class="empty"
  >
    No project data found.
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

.empty {
  text-align: center;
  color: var(--text-dim);
  padding: 24px 0;
  font-family: var(--font-mono);
  font-size: 12px;
}
</style>
