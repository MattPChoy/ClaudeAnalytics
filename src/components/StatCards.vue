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
  return name.replace('claude-', '').replace(/-\d{8}$/, '')
})

const cards = computed(() => [
  {
    label: 'Total Tokens',
    value: fmtTokens(totalTokens.value),
    sub: 'all time',
    tag: 'SUM',
  },
  {
    label: 'Total Cost',
    value: fmtCost(props.summary?.totals?.total_cost || 0),
    sub: 'estimated',
    tag: 'USD',
  },
  {
    label: 'Output Tokens',
    value: fmtTokens(props.summary?.totals?.output_tokens || 0),
    sub: 'generated',
    tag: 'OUT',
  },
  {
    label: 'Top Model',
    value: topModel.value,
    sub: 'by cost',
    tag: 'MDL',
  },
])
</script>

<template>
  <div class="stat-row">
    <div
      v-for="(card, i) in cards"
      :key="card.label"
      class="stat"
      :style="{ animationDelay: i * 80 + 'ms' }"
    >
      <div class="stat-top">
        <span class="stat-tag">{{ card.tag }}</span>
        <span class="stat-label">{{ card.label }}</span>
      </div>
      <div class="stat-value">
        {{ card.value }}
      </div>
      <div class="stat-sub">
        {{ card.sub }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.stat-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1px;
  background: var(--border);
  border: 1px solid var(--border);
}

.stat {
  background: var(--surface);
  padding: 20px 24px;
  animation: slideInNum 0.4s ease-out both;
}

.stat-top {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.stat-tag {
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 1.5px;
  color: var(--gold);
  background: var(--surface-2);
  padding: 2px 6px;
  border: 1px solid var(--gold-dim);
  line-height: 1.4;
}

.stat-label {
  font-family: var(--font-body);
  font-size: 12px;
  color: var(--text-dim);
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.8px;
}

.stat-value {
  font-family: var(--font-mono);
  font-size: 32px;
  font-weight: 300;
  color: var(--cream);
  line-height: 1;
  margin-bottom: 6px;
  letter-spacing: -1px;
  font-variant-numeric: tabular-nums;
}

.stat-sub {
  font-family: var(--font-body);
  font-size: 12px;
  color: var(--text-dim);
  font-weight: 300;
}

@media (max-width: 900px) {
  .stat-row {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 480px) {
  .stat-row {
    grid-template-columns: 1fr;
  }
}
</style>
