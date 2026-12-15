import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import 'dayjs/locale/fr'
import 'react-big-schedule/dist/css/style.css'
import './styles/styles.css'
import App from './App.jsx'
createRoot(document.getElementById('root')).render(<App />)
