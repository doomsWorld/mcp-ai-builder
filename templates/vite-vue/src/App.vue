<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
</script>

<template>
  <div class="app">
    <div class="card">
      <h1>🚀 Vite + Vue</h1>
      <p class="subtitle">Built with MCP AI Builder</p>
      
      <div class="counter">
        <button @click="count++">
          Count is {{ count }}
        </button>
      </div>

      <p class="hint">
        Edit <code>src/App.vue</code> and save to test hot reload
      </p>
    </div>
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #42b883 0%, #35495e 100%);
  font-family: system-ui, -apple-system, sans-serif;
}

.card {
  background: white;
  padding: 3rem;
  border-radius: 1rem;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  text-align: center;
  max-width: 500px;
}

h1 {
  font-size: 3rem;
  margin-bottom: 0.5rem;
  color: #333;
}

.subtitle {
  font-size: 1.25rem;
  color: #666;
  margin-bottom: 2rem;
}

.counter {
  margin: 2rem 0;
}

button {
  background: #42b883;
  color: white;
  border: none;
  padding: 1rem 2rem;
  font-size: 1.125rem;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all 0.2s;
}

button:hover {
  background: #35495e;
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
}

.hint {
  color: #999;
  font-size: 0.875rem;
  margin-top: 2rem;
}

code {
  background: #f0f0f0;
  padding: 0.2rem 0.4rem;
  border-radius: 0.25rem;
  font-family: 'Monaco', monospace;
}
</style>
