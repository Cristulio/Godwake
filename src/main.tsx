import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-20'
import '@fontsource/alegreya-sans/400.css'
import '@fontsource/alegreya-sans/500.css'
import '@fontsource/alegreya-sans/700.css'
import '@fontsource/alegreya/400.css'
import '@fontsource/alegreya/400-italic.css'
import '@fontsource/alegreya/700.css'
import './index.css'
import App from './App.tsx'
import { IN_WINDOW } from './desktop'
import { TRIAL } from './trial'
import { initAudio } from './stores/audioStore'
import { watchPixelRatio } from './components/ui/pixels'
import { behaveLikeAGame } from './gameFeel'
import { ErrorBoundary } from './components/system/ErrorBoundary'

const Trial = IN_WINDOW || import.meta.env.DEV ? lazy(() => import('./components/fight/Trial').then((m) => ({ default: m.Trial }))) : App;

initAudio();
watchPixelRatio();
behaveLikeAGame();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {TRIAL ? <Suspense><Trial /></Suspense> : <App />}
    </ErrorBoundary>
  </StrictMode>,
)
