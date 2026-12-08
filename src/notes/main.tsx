import React from 'react'
import ReactDOM from 'react-dom/client'
import NotesApp from './NotesApp'
import { registerSW } from './registerSW'
import { initLife } from '../app/life'
import { initCfg } from '../app/llm'
import '../index.css'
import '../app/app.css'
import './notes.css'

registerSW()
Promise.all([initLife(), initCfg()]).then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <NotesApp />
    </React.StrictMode>,
  )
})
