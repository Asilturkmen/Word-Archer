import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/kufam'
import '@fontsource-variable/atkinson-hyperlegible-next'
import './styles.css'
import './world/plaques.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
