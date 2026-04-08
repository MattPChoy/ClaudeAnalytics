<script setup>
import { computed } from 'vue'
import { Doughnut } from 'vue-chartjs'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'

ChartJS.register(ArcElement, Tooltip, Legend)

const props = defineProps({
  summary: { type: Object, required: true },
})

const PALETTE = [
  '#c9a84c',
  '#7a9a6e',
  '#6e8294',
  '#c47a4a',
  '#b86b6b',
  '#8a7ec8',
  '#5a9a8a',
  '#c4944a',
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
