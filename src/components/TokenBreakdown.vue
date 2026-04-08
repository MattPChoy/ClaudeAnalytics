<script setup>
import { computed } from 'vue'
import { Doughnut } from 'vue-chartjs'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'

ChartJS.register(ArcElement, Tooltip, Legend)

const props = defineProps({
  summary: { type: Object, required: true },
})

const chartData = computed(() => {
  const t = props.summary?.totals || {}
  return {
    labels: ['Input', 'Output', 'Cache Read', 'Cache Write'],
    datasets: [
      {
        data: [
          t.input_tokens || 0,
          t.output_tokens || 0,
          t.cache_read_input_tokens || 0,
          t.cache_creation_input_tokens || 0,
        ],
        backgroundColor: ['#c9a84c', '#7a9a6e', '#6e8294', '#c47a4a'],
        borderColor: '#14130f',
        borderWidth: 3,
        hoverBorderColor: '#14130f',
      },
    ],
  }
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: true,
  cutout: '55%',
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        color: '#6b6357',
        padding: 16,
        boxWidth: 10,
        boxHeight: 10,
        font: { family: "'Outfit', sans-serif", size: 12 },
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
    <Doughnut
      :data="chartData"
      :options="chartOptions"
    />
  </div>
</template>

<style scoped>
.chart-wrap {
  max-width: 320px;
  margin: 0 auto;
}
</style>
