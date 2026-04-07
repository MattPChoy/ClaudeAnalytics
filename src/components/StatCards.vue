<script setup>
import { computed } from 'vue'

const props = defineProps({
  summary: { type: Object, required: true },
})

function fmtTokens(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M'
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K'
  return n.toString()
}

function fmtCost(n) {
  if (n >= 1000) return '$' + n.toFixed(0)
  if (n >= 1) return '$' + n.toFixed(2)
  return '$' + n.toFixed(4)
}

const totalTokens = computed(() => {
  const t = props.summary?.totals
  if (!t) return 0
  return (
    (t.input_tokens || 0) +
    (t.output_tokens || 0) +
    (t.cache_creation_input_tokens || 0) +
    (t.cache_read_input_tokens || 0)
  )
})

const topModel = computed(() => {
  const models = props.summary?.models
  if (!models?.length) return '—'
  const name = models[0].model
  // Shorten model name for display
  return name.replace('claude-', '').replace(/-\d{8}$/, '')
})

const cards = computed(() => [
  {
    label: 'Total Tokens',
    value: fmtTokens(totalTokens.value),
    sub: 'all time',
    color: '#6366f1',
  },
  {
    label: 'Total Cost',
    value: fmtCost(props.summary?.totals?.total_cost || 0),
    sub: 'estimated USD',
    color: '#10b981',
  },
  {
    label: 'Output Tokens',
    value: fmtTokens(props.summary?.totals?.output_tokens || 0),
    sub: 'generated',
    color: '#f59e0b',
  },
  {
    label: 'Top Model',
    value: topModel.value,
    sub: 'by cost',
    color: '#8b5cf6',
  },
])
</script>

<template>
  <div class="stat-cards">
    <div v-for="card in cards" :key="card.label" class="stat-card">
      <div class="stat-accent" :style="{ background: card.color }" />
      <div class="stat-body">
        <div class="stat-label">
          {{ card.label }}
        </div>
        <div class="stat-value">
          {{ card.value }}
        </div>
        <div class="stat-sub">
          {{ card.sub }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stat-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.stat-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  display: flex;
  overflow: hidden;
  box-shadow: var(--shadow);
}

.stat-accent {
  width: 4px;
  flex-shrink: 0;
}

.stat-body {
  padding: 16px 20px;
}

.stat-label {
  font-size: 12px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 6px;
}

.stat-value {
  font-size: 26px;
  font-weight: 700;
  color: var(--text);
  line-height: 1.1;
  margin-bottom: 4px;
}

.stat-sub {
  font-size: 12px;
  color: var(--text-muted);
}

@media (max-width: 900px) {
  .stat-cards {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 480px) {
  .stat-cards {
    grid-template-columns: 1fr;
  }
}
</style>
