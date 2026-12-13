import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { LumaProvider, ToastProvider, useLuma } from './lib'
import { Gallery } from './site/Gallery'
import { SiteHeader, SearchDialog, DownloadDialog, Footer } from './site/Navigation'
import { useRoute, usePreferences } from './site/utils'
import type { ThemeControl } from './site/utils'
import { Inspector } from './site/Inspector'
import { ThemeStudio } from './site/ThemeStudio'
import { Foundations, Guide, Scenes } from './site/Pages'
import './lib/defaults.generated.css'
import './lib/01-base.css'
import './lib/02-actions.css'
import './lib/03-input.css'
import './lib/04-navigation.css'
import './lib/05-display.css'
import './lib/06-overlays.css'
import './lib/07-media.css'
import './lib/08-patterns.css'
import './lib/99-accessibility.css'
import './site/site.css'
import './site/gallery.css'
import './site/tools.css'
import './site/pages.css'
import './site/artwork.css'

function App() {
  const [prefs, patch] = usePreferences()
  return (
    <LumaProvider {...prefs} className="app">
      <ToastProvider>
        <Site prefs={prefs} patch={patch} />
      </ToastProvider>
    </LumaProvider>
  )
}
function Site({ prefs, patch }: ThemeControl) {
  const { page, component } = useRoute()
  const theme = useLuma()
  const [popup, show] = useState<'theme' | 'search' | 'download' | null>(null)
  const openTheme = () => show('theme')
  const openDownload = () => show('download')
  const close = () => show(null)
  useEffect(() => {
    document.body.style.backgroundColor = theme.colors.page
    document.documentElement.style.colorScheme = theme.mode
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.colors.page)
  }, [theme])
  useEffect(() => {
    window.scrollTo(0, 0)
    show(null)
  }, [page])
  useEffect(() => {
    function search() {
      show('search')
    }
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented || e.isComposing) return
      const mod = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'
      const quick =
        e.key === '/' && !(e.target as HTMLElement).closest('input,textarea,[contenteditable]')
      if ((quick || mod) && !document.querySelector('[role="dialog"]')) {
        e.preventDefault()
        search()
      }
    }
    window.addEventListener('keydown', key)
    window.addEventListener('luma:search', search)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('luma:search', search)
    }
  }, [])
  return (
    <>
      <a
        href="#content"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault()
          const main = document.querySelector('main')
          if (main) {
            main.tabIndex = -1
            main.focus()
          }
        }}
      >
        跳至主要内容
      </a>
      <SiteHeader
        page={page}
        prefs={prefs}
        patch={patch}
        search={() => show('search')}
        theme={openTheme}
        download={openDownload}
      />
      {page === 'components' && <Gallery prefs={prefs} patch={patch} onTheme={openTheme} />}
      {page === 'foundations' && <Foundations prefs={prefs} patch={patch} onTheme={openTheme} />}
      {page === 'scenes' && <Scenes prefs={prefs} patch={patch} onTheme={openTheme} />}
      {page === 'guide' && <Guide download={openDownload} />}
      <Footer />
      {component && <Inspector key={component.id} entry={component} />}
      {popup === 'theme' && <ThemeStudio prefs={prefs} patch={patch} close={close} />}
      {popup === 'search' && <SearchDialog close={close} />}
      {popup === 'download' && <DownloadDialog close={close} />}
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
