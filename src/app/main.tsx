import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { registerSW } from '../notes/registerSW'
import { initLife } from './life'
import { initCfg } from './llm'
import '../index.css'
import './app.css'

registerSW()
Promise.all([initLife(), initCfg()]).then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
})