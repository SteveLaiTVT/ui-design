import { createRoot } from 'react-dom/client'
import { App } from './app'
import { Preview } from './preview'
import './main.css'
import './panels.css'
import './responsive.css'
import './capture.css'
import './preview.css'

const root = document.documentElement
for (const [name, key] of [
  ['--avatars', 'portraits'],
  ['--express', 'express'],
])
  root.style.setProperty(name, 'url("' + window.__ART__[key] + '")')
createRoot(document.getElementById('root')!).render(
  !window.__INSIDE__ && new URL(location.href).searchParams.has('preview') ? <Preview /> : <App />,
)
