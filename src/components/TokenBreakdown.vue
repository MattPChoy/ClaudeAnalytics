<script setup>
import { computed } from 'vue'
import { Pie } from 'vue-chartjs'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'

ChartJS.register(ArcElement, Tooltip, Legend)

const props = defineProps({
  summary: { type: Object, required: true },
})

const chartData = computed(() => {
  const t = props.summary?.totals || {}
  return {
    labels: ['Input', 'Output', 'Cache Read', 'Cache Creation'],
    datasets: [
      {
        data: [
          t.input_tokens || 0,
          t.output_tokens || 0,
          t.cache_read_input_tokens || 0,
          t.cache_creation_input_tokens || 0,
        ],
        backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#8b5cf6'],
        borderColor: '#1a1d27',
        borderWidth: 2,
      },
    ],
  }
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: true,
  plugins: {
    legend: {
      position: 'bottom',
      labels: { color: '#8892a4', padding: 16, boxWidth: 12 },
    },
    tooltip: {
      backgroundColor: '#1a1d27',
      borderColor: '#2e3450',
      borderWidth: 1,
      titleColor: '#e2e8f0',
      bodyColor: '#8892a4',
      callbacks: {
        label: (ctx) => {
          const total = ctx.dataset.data.reduce((a, b) => a + b, 0)
          const pct = total ? ((ctx.parsed / total) * 100).toFixed(1) : '0'
          return ` ${ctx.label}: ${ctx.parsed.toLocaleString()} (${pct}%)`
        },
      },
    },
  },
}
</script>

<template>
  <div class="chart-wrap">
    <Pie :data="chartData" :options="chartOptions" />
  </div>
</template>

<style scoped>
.chart-wrap {
  max-width: 340px;
  margin: 0 auto;
}
</style>
