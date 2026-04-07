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
      <div class="header-inner">
        <div class="brand">
          <div class="brand-text">
            <h1 class="brand-name">Claude Analytics</h1>
            <span class="brand-sub">Token usage &amp; cost dashboard</span>
          </div>
        </div>
        <div class="header-rule" />
      </div>
    </header>

    <main class="main">
      <div v-if="loading" class="state-msg">
        <span class="state-dots">...</span> Loading data
      </div>
      <div v-else-if="error" class="state-msg state-error">
        {{ error }}
      </div>
      <template v-else>
        <StatCards :summary="summary" />

        <section class="panel panel-hero">
          <div class="panel-header">
            <h2 class="panel-title">Usage Over Time</h2>
          </div>
          <UsageOverTime />
        </section>

        <div class="grid-2">
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Token Breakdown</h2>
            </div>
            <TokenBreakdown :summary="summary" />
          </section>
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Model Breakdown</h2>
            </div>
            <ModelBreakdown :summary="summary" />
          </section>
        </div>

        <div class="grid-2">
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Cost by Project</h2>
            </div>
            <CostByProject :projects="projects" />
          </section>
          <section class="panel">
            <div class="panel-header">
              <h2 class="panel-title">Tool Usage</h2>
            </div>
            <ToolUsage />
          </section>
        </div>
      </template>
    </main>

    <footer class="footer">
      <span class="footer-text">~/.claude</span>
    </footer>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.header {
  padding: 32px 40px 0;
  animation: fadeIn 0.6s ease-out;
}

.header-inner {
  max-width: 1440px;
  margin: 0 auto;
  width: 100%;
}

.brand {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 20px;
}

.brand-name {
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 400;
  color: var(--cream);
  letter-spacing: -0.2px;
  line-height: 1.2;
}

.brand-sub {
  font-family: var(--font-body);
  font-size: 13px;
  color: var(--text-dim);
  font-weight: 300;
  letter-spacing: 0.3px;
}

.header-rule {
  height: 1px;
  background: linear-gradient(
    90deg,
    var(--gold-dim) 0%,
    var(--border) 40%,
    transparent 100%
  );
}

.main {
  padding: 28px 40px 48px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 1440px;
  margin: 0 auto;
  width: 100%;
}

.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  padding: 24px 28px;
  animation: fadeUp 0.5s ease-out both;
}

.panel:nth-child(2) {
  animation-delay: 0.05s;
}
.panel:nth-child(3) {
  animation-delay: 0.1s;
}
.panel:nth-child(4) {
  animation-delay: 0.15s;
}

.panel-hero {
  border-left: 2px solid var(--gold-dim);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}

.panel-title {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 400;
  color: var(--cream);
  letter-spacing: 0.2px;
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.state-msg {
  text-align: center;
  color: var(--text-dim);
  padding: 80px 0;
  font-family: var(--font-mono);
  font-size: 13px;
  letter-spacing: 1px;
}

.state-dots {
  animation: fadeIn 1s ease-in-out infinite alternate;
}

.state-error {
  color: var(--rose);
}

.footer {
  margin-top: auto;
  padding: 24px 40px;
  text-align: center;
}

.footer-text {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 1px;
}

@media (max-width: 900px) {
  .grid-2 {
    grid-template-columns: 1fr;
  }

  .header,
  .main {
    padding-left: 20px;
    padding-right: 20px;
  }
}
</style>
