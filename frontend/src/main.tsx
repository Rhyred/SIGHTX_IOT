import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/atkinson-hyperlegible/latin-400.css'
import '@fontsource/atkinson-hyperlegible/latin-700.css'
import { App } from './app/App'
import { DashboardProvider } from './app/DashboardProvider'
import './styles/foundation.css'
import './styles/shell.css'
import './styles/dashboard.css'
import './styles/responsive.css'

createRoot(document.getElementById('root')!).render(
  <BrowserRouter basename="/dashboard">
    <DashboardProvider><App /></DashboardProvider>
  </BrowserRouter>,
)
