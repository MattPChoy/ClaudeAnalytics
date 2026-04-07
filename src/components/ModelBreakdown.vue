<script setup>
import { computed } from 'vue'
import { Doughnut } from 'vue-chartjs'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'

ChartJS.register(ArcElement, Tooltip, Legend)

const props = defineProps({
  summary: { type: Object, required: true },
})

const PALETTE = [
  '#6366f1',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
  '#06b6d4',
  '#ec4899',
  '#84cc16',
]

function shortModelName(name) {
  return name.replace('claude-', '').replace(/-\d{8}$/, '')
}

const chartData = computed(() => {
  const models = props.summary?.models || []
  return {
    labels: models.map((m) => shortModelName(m.model)),
    datasets: [
      {
        data: models.map(
          (m) =>
            (m.input_tokens || 0) +
            (m.output_tokens || 0) +
            (m.cache_creation_input_tokens || 0) +
            (m.cache_read_input_tokens || 0)
        ),
        backgroundColor: models.map((_, i) => PALETTE[i % PALETTE.length]),
        borderColor: '#1a1d27',
        borderWidth: 2,
      },
    ],
  }
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: true,
  cutout: '60%',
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
          const tokens = ctx.parsed
          const display =
            tokens >= 1_000_000
              ? (tokens / 1_000_000).toFixed(1) + 'M'
              : tokens >= 1_000
                ? (tokens / 1_000).toFixed(1) + 'K'
                : tokens
          return ` ${ctx.label}: ${display} tokens (${pct}%)`
        },
      },
    },
  },
}
</script>

<template>
  <div class="chart-wrap">
    <Doughnut :data="chartData" :options="chartOptions" />
  </div>
</template>

<style scoped>
.chart-wrap {
  max-width: 340px;
  margin: 0 auto;
}
</style>
