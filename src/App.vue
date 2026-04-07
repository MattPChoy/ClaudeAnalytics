<script setup>
import { ref, onMounted } from 'vue'
import StatCards from './components/StatCards.vue'
import UsageOverTime from './components/UsageOverTime.vue'
import TokenBreakdown from './components/TokenBreakdown.vue'
import ModelBreakdown from './components/ModelBreakdown.vue'
import CostByProject from './components/CostByProject.vue'
import ToolUsage from './components/ToolUsage.vue'

const summary = ref(null)
const projects = ref([])
const loading = ref(true)
const error = ref(null)

async function loadSummary() {
  const [sumRes, projRes] = await Promise.all([
    fetch('/api/summary'),
    fetch('/api/projects'),
  ])
  summary.value = await sumRes.json()
  projects.value = await projRes.json()
}

onMounted(async () => {
  try {
    await loadSummary()
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="app">
    <header class="header">
      <div class="header-left">
        <div class="logo">
          <span class="logo-icon">◈</span>
          <span class="logo-text">Claude Analytics</span>
        </div>
      </div>
    </header>

    <main class="main">
      <div v-if="loading" class="state-msg">Loading data from ~/.claude…</div>
      <div v-else-if="error" class="state-msg error">Error: {{ error }}</div>
      <template v-else>
        <StatCards :summary="summary" />

        <section class="card full-width">
          <h2 class="card-title">Usage Over Time</h2>
          <UsageOverTime />
        </section>

        <div class="two-col">
          <section class="card">
            <h2 class="card-title">Token Breakdown</h2>
            <TokenBreakdown :summary="summary" />
          </section>
          <section class="card">
            <h2 class="card-title">Model Breakdown</h2>
            <ModelBreakdown :summary="summary" />
          </section>
        </div>

        <div class="two-col">
          <section class="card">
            <h2 class="card-title">Cost by Project</h2>
            <CostByProject :projects="projects" />
          </section>
          <section class="card">
            <h2 class="card-title">Tool Usage</h2>
            <ToolUsage />
          </section>
        </div>
      </template>
    </main>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 10;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
}

.logo-icon {
  font-size: 20px;
  color: var(--accent);
}

.logo-text {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.3px;
  color: var(--text);
}


.main {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
}

.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 20px 24px;
  box-shadow: var(--shadow);
}

.card-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 16px;
}

.full-width {
  width: 100%;
}

.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.state-msg {
  text-align: center;
  color: var(--text-muted);
  padding: 60px 0;
  font-size: 16px;
}

.state-msg.error {
  color: var(--danger);
}

@media (max-width: 768px) {
  .two-col {
    grid-template-columns: 1fr;
  }

  .header {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }
}
</style>
