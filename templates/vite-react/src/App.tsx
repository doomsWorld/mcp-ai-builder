import { useState } from 'react'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <div className="app">
      <div className="card">
        <h1>🚀 Vite + React</h1>
        <p className="subtitle">Built with MCP AI Builder</p>
        
        <div className="counter">
          <button onClick={() => setCount((count) => count + 1)}>
            Count is {count}
          </button>
        </div>

        <p className="hint">
          Edit <code>src/App.tsx</code> and save to test hot reload
        </p>
      </div>
    </div>
  )
}

export default App
