import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

console.log('Main.tsx starting...')
console.log('Root element:', document.getElementById('root'))

try {
  const root = ReactDOM.createRoot(document.getElementById('root')!)
  console.log('Root created successfully')
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
  console.log('Render called successfully')
} catch (error) {
  console.error('Error mounting React:', error)
}
