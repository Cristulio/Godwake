import { Component, useState, type ReactNode, type ErrorInfo } from 'react';
import { t } from '../../i18n';
import { useGameStore } from '../../stores/gameStore';
import { Button } from '../ui/Button';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
  componentStack: string | null;
  /** True when this error is a recoverable chunk failure we're auto-reloading for. */
  reloading: boolean;
}

/**
 * Session guard shared with engine/delve/loadDelveFactory: a single auto-reload
 * across BOTH render-time chunk failures (caught here) and imperative dynamic
 * imports (loadDelveFactory). Set just before a reload, cleared on a confirmed
 * healthy load — so we self-heal a stale deploy without ever looping.
 */
const RELOAD_FLAG = 'godwake-chunk-reload';
/** A clean render lasting this long counts as a successful load → re-arm the guard. */
const HEALTHY_LOAD_MS = 5000;

/**
 * A code-split chunk that 404s after a redeploy (the player sat on an old tab)
 * surfaces as one of these. They are RECOVERABLE — a reload fetches the current
 * build — so we never want to dump the player on the manual error screen for them.
 */
function isChunkLoadError(error: Error | null): boolean {
  if (!error) return false;
  const haystack = `${error.name} ${error.message}`.toLowerCase();
  return (
    haystack.includes('mime type') || // "'text/html' is not a valid JavaScript MIME type"
    haystack.includes('loading chunk') ||
    haystack.includes('chunkloaderror') ||
    haystack.includes('failed to fetch dynamically imported module') ||
    haystack.includes('error loading dynamically imported module') ||
    haystack.includes('importing a module script failed') // Safari's phrasing
  );
}

function readReloadFlag(): boolean {
  try {
    return sessionStorage.getItem(RELOAD_FLAG) != null;
  } catch {
    return false;
  }
}
function writeReloadFlag(): void {
  try {
    sessionStorage.setItem(RELOAD_FLAG, '1');
  } catch {
    // ignore — best-effort guard; a single reload still beats a hard crash
  }
}
function clearReloadFlag(): void {
  try {
    sessionStorage.removeItem(RELOAD_FLAG);
  } catch {
    // ignore
  }
}

/**
 * Top-level error boundary. A render-time throw anywhere below this lands here
 * instead of taking down the whole tree.
 *
 * Two recovery paths:
 *  - A stale-chunk / dynamic-import failure (a deploy landed while the tab was
 *    open) is recoverable: auto-reload ONCE to fetch the current build. Guarded
 *    by a sessionStorage flag so it can never loop — a second failure after the
 *    reload falls through to the manual screen.
 *  - Anything else gets the crash screen: reload, copy the details and the save,
 *    or, after a warning, leave the run (it is saved mid-room, so what broke
 *    can break again on reload) or delete the game in progress.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, componentStack: null, reloading: false };
  private healthyTimer: ReturnType<typeof setTimeout> | null = null;

  static getDerivedStateFromError(error: Error): Partial<State> {
    // Decide the recovery path up front (before componentDidCatch) so the first
    // render after the throw never flashes the scary manual screen during an
    // auto-reload. First chunk failure this session → we will reload.
    const reloading = isChunkLoadError(error) && !readReloadFlag();
    return { error, componentStack: null, reloading };
  }

  componentDidMount() {
    // A render that survives this long is a successful load — clear the guard so
    // a LATER deploy can auto-reload again. If a chunk throws first, we'll have
    // reloaded (page gone) or shown the manual screen; either way no loop.
    this.healthyTimer = setTimeout(clearReloadFlag, HEALTHY_LOAD_MS);
  }

  componentWillUnmount() {
    if (this.healthyTimer) clearTimeout(this.healthyTimer);
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary] Render failed:', error, info);
    this.setState({ componentStack: info.componentStack ?? null });
    if (isChunkLoadError(error) && !readReloadFlag()) {
      writeReloadFlag();
      window.location.reload();
    }
  }

  render() {
    const { error, reloading, componentStack } = this.state;
    if (!error) return this.props.children;
    // The page is about to refresh itself: say so instead of raising the alarm.
    if (reloading) {
      return (
        <div className="crash">
          <h1 className="crash-title animate-pulse">{t('ui.crash.updating')}</h1>
        </div>
      );
    }
    return <CrashScreen error={error} componentStack={componentStack} />;
  }
}

/** The game in progress. The copies the player made by hand are never touched. */
const CURRENT_GAME_KEYS = ['godwake-save', 'godwake-save-slot-0'];

function CrashScreen({ error, componentStack }: { error: Error; componentStack: string | null }) {
  const [copied, setCopied] = useState(false);
  const [asking, setAsking] = useState<'leave' | 'delete' | null>(null);
  const ways = useGameStore.getState().delve ? (['leave', 'delete'] as const) : (['delete'] as const);
  const details = [`${error.name}: ${error.message}`, ...(componentStack ?? '').split('\n').slice(0, 8)].join('\n').trim();

  async function copyAll() {
    try {
      const save = localStorage.getItem('godwake-save-slot-0') ?? localStorage.getItem('godwake-save') ?? '';
      await navigator.clipboard.writeText(`${details}\n\n${save}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function giveUp(what: 'leave' | 'delete') {
    try {
      if (what === 'leave') useGameStore.getState().abandonDelve();
      else CURRENT_GAME_KEYS.forEach((key) => localStorage.removeItem(key));
    } catch {
      // The reload below still gives them another try.
    }
    window.location.reload();
  }

  return (
    <div className="crash">
      <h1 className="crash-title">{t('ui.crash.title')}</h1>
      <p>{t('ui.crash.text')}</p>
      <pre className="crash-details">{details}</pre>
      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="primary" size="lg" clickSound={false} onClick={() => window.location.reload()}>
          {t('ui.crash.reload')}
        </Button>
        <Button size="lg" clickSound={false} onClick={copyAll}>
          {t(copied ? 'ui.crash.copied' : 'ui.crash.copy')}
        </Button>
      </div>
      {asking ? (
        <div className="flex flex-col items-center gap-3">
          <p>{t(`ui.crash.${asking}Ask`)}</p>
          <div className="flex gap-3">
            <Button clickSound={false} onClick={() => setAsking(null)}>
              {t('ui.common.cancel')}
            </Button>
            <Button variant="danger" clickSound={false} onClick={() => giveUp(asking)}>
              {t(`ui.crash.${asking}`)}
            </Button>
          </div>
        </div>
      ) : (
        ways.map((way) => (
          <button key={way} type="button" className="crash-last" onClick={() => setAsking(way)}>
            {t(`ui.crash.${way}Offer`)}
          </button>
        ))
      )}
    </div>
  );
}
