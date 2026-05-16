import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import CustomCursor from './components/CustomCursor.tsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <CustomCursor />
    <App />
  </React.StrictMode>,
)
