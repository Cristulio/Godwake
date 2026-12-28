import { useRef, useState } from 'react';
import { useAudioStore } from '../../stores/audioStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useGameStore, getSlotMetadata, SAVE_SLOT_IDS, type SaveSlotId } from '../../stores/gameStore';
import { Button } from './Button';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { Tabs } from './Tabs';
import { maxUnlockedSpeed } from '../../content/upgrades';
import { useT } from '../../i18n/useT';
import { saveLine } from '../title/saveLine';
import { LOCALES } from '../../i18n';
import { IN_WINDOW } from '../../desktop';

type Section = 'audio' | 'gameplay' | 'language' | 'save';

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const [section, setSection] = useState<Section>('audio');
  return (
    <Modal title={t('ui.settings.title')} icon="settings" onClose={onClose}>
      <Tabs
        value={section}
        onChange={setSection}
        tabs={[
          { id: 'audio', label: t('ui.settings.tabAudio'), icon: 'sound' },
          { id: 'gameplay', label: t('ui.settings.tabGameplay'), icon: 'time' },
          { id: 'language', label: t('ui.settings.tabLanguage'), icon: 'glossary' },
          { id: 'save', label: t('ui.settings.tabSave'), icon: 'ledger' },
        ]}
      />
      <div className="set-body">
        {section === 'audio' && <AudioSection />}
        {section === 'gameplay' && <GameplaySection />}
        {section === 'language' && <LanguageSection />}
        {section === 'save' && <SaveSection />}
      </div>
      <p className="set-version">Godwake {import.meta.env.VITE_APP_VERSION}</p>
    </Modal>
  );
}

interface SliderProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  shown?: string;
}

function Slider({ label, value, onChange, min = 0, max = 1, step = 0.05, shown }: SliderProps) {
  return (
    <label className="set-row">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} />
      <output>{shown ?? Math.round(value * 100)}</output>
    </label>
  );
}

function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  const { t } = useT();
  return (
    <div className="set-row" role="group" aria-label={label}>
      <span>{label}</span>
      {[false, true].map((v) => (
        <Button key={String(v)} className="set-choice" variant={on === v ? 'primary' : 'secondary'} aria-pressed={on === v} onClick={() => onChange(v)}>
          {t(v ? 'ui.settings.on' : 'ui.settings.off')}
        </Button>
      ))}
    </div>
  );
}

function AudioSection() {
  const { t } = useT();
  const { muted, masterVolume, sfxVolume, musicVolume, toggleMuted, setMasterVolume, setSfxVolume, setMusicVolume } = useAudioStore();
  return (
    <div>
      <div className="set-row">
        <span>{t('ui.settings.soundOutput')}</span>
        <Button icon={muted ? 'muted' : 'sound'} variant={muted ? 'danger' : 'secondary'} onClick={toggleMuted} aria-pressed={muted}>
          {muted ? t('ui.settings.muted') : t('ui.settings.soundOn')}
        </Button>
      </div>
      <Slider label={t('ui.settings.master')} value={masterVolume} onChange={setMasterVolume} />
      <Slider label={t('ui.settings.music')} value={musicVolume} onChange={setMusicVolume} />
      <Slider label={t('ui.settings.sfx')} value={sfxVolume} onChange={setSfxVolume} />
    </div>
  );
}

function GameplaySection() {
  const { t } = useT();
  const { speedMultiplier, setSpeed, autoEndTurnDelayMs, setAutoEndTurnDelay, stripes, setStripes, fullScreen, setFullScreen } = useSettingsStore();
  const ceiling = maxUnlockedSpeed(useGameStore((s) => s.unlockedUpgrades) ?? {});
  return (
    <div className="flex flex-col gap-3">
      <div className="set-row">
        <span>{t('ui.settings.combatSpeed')}</span>
        {([1, 2, 4] as const).map((n) => (
          <Button
            key={n}
            className="set-choice"
            variant={Math.min(speedMultiplier, ceiling) === n ? 'primary' : 'secondary'}
            aria-pressed={Math.min(speedMultiplier, ceiling) === n}
            disabled={n > ceiling}
            onClick={() => setSpeed(n)}
          >
            {t('ui.settings.speedSuffix', { n })}
          </Button>
        ))}
      </div>
      {ceiling < 4 && <p className="card-note">{t('ui.settings.speedLockedHint')}</p>}
      <div>
        <p>{t('ui.settings.turnEnd')}</p>
        <label className="set-row">
          <input
            type="range"
            aria-label={t('ui.settings.turnEnd')}
            style={{ flex: 1 }}
            min={300}
            max={2200}
            step={100}
            value={autoEndTurnDelayMs}
            onChange={(e) => setAutoEndTurnDelay(parseFloat(e.target.value))}
          />
          <output>{t('ui.settings.seconds', { n: (autoEndTurnDelayMs / 1000).toFixed(1) })}</output>
        </label>
      </div>
      {IN_WINDOW && <Switch label={t('ui.settings.fullScreen')} on={fullScreen} onChange={setFullScreen} />}
      <Switch label={t('ui.settings.stripes')} on={stripes} onChange={setStripes} />
    </div>
  );
}

function LanguageSection() {
  const { t, locale } = useT();
  const setLocale = useSettingsStore((s) => s.setLocale);
  return (
    <div className="flex flex-wrap gap-3">
      {LOCALES.map((l) => (
        <Button key={l} size="lg" variant={locale === l ? 'primary' : 'secondary'} aria-pressed={locale === l} onClick={() => setLocale(l)}>
          {t(l === 'en' ? 'ui.settings.langEnglish' : 'ui.settings.langSpanish')}
        </Button>
      ))}
    </div>
  );
}

type Translate = ReturnType<typeof useT>['t'];

function timeAgo(iso: string, t: Translate): string {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (Number.isNaN(minutes)) return iso;
  if (minutes < 1) return t('ui.settings.justNow');
  if (minutes < 60) return t('ui.settings.minutesAgo', { n: minutes });
  if (minutes < 60 * 24) return t('ui.settings.hoursAgo', { n: Math.round(minutes / 60) });
  return t('ui.settings.daysAgo', { n: Math.round(minutes / (60 * 24)) });
}

interface Question {
  text: string;
  yes: string;
  run: () => void;
}

function SaveSection() {
  const { t } = useT();
  const { saveToSlot, loadFromSlot, deleteSlot, exportSlot, importToSlot, loadFromFile: loadGame } = useGameStore();
  const hasHero = useGameStore((s) => s.character !== null);
  const [said, setSaid] = useState<string | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [pasteInto, setPasteInto] = useState<1 | 2 | null>(null);
  const [pasted, setPasted] = useState('');
  const [refused, setRefused] = useState(false);
  const filePicker = useRef<HTMLInputElement>(null);

  async function copyOut(slot: SaveSlotId) {
    const json = exportSlot(slot);
    if (!json) return setSaid(t('ui.settings.slotEmpty'));
    try {
      await navigator.clipboard.writeText(json);
      setSaid(t('ui.settings.saveCopied'));
    } catch {
      setSaid(t('ui.settings.clipboardBlocked'));
    }
  }

  function save(slot: 1 | 2) {
    setSaid(saveToSlot(slot).ok ? t('ui.settings.savedToSlot', { n: slot }) : t('ui.settings.saveFailed'));
  }

  function load(slot: SaveSlotId) {
    setSaid(loadFromSlot(slot).ok ? t('ui.settings.loadedSlot') : t('ui.settings.loadFailed'));
  }

  function pasteIn() {
    if (pasteInto === null) return;
    if (!importToSlot(pasteInto, pasted).ok) return setRefused(true);
    setSaid(t('ui.settings.importedInto', { n: pasteInto }));
    closePaste();
  }

  function saveToFile() {
    const json = exportSlot(0);
    if (!json) return setSaid(t('ui.settings.slotEmpty'));
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    link.download = `godwake-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    setSaid(t('ui.settings.savedToFile', { name: link.download }));
  }

  async function loadFromFile(file: File | undefined) {
    if (!file) return;
    const json = await file.text();
    const run = () => {
      const { ok, reason } = loadGame(json);
      setSaid(t(ok ? 'ui.settings.loadedSlot' : reason === 'newer' ? 'ui.settings.fileNewer' : 'ui.settings.importFailed'));
    };
    if (getSlotMetadata(0)) setQuestion({ text: t('ui.settings.fileConfirm'), yes: t('ui.common.load'), run });
    else run();
  }

  function closePaste() {
    setPasteInto(null);
    setPasted('');
    setRefused(false);
  }

  return (
    <>
      {said && (
        <p role="status" className="text-[var(--color-accent-amber)] font-bold">
          {said}
        </p>
      )}
      {SAVE_SLOT_IDS.map((id) => {
        const meta = getSlotMetadata(id);
        const own = id === 0;
        return (
          <section key={id} className="card flex-col">
            <div>
              <h3 className="card-title">{own ? t('ui.settings.autosaveTag') : t('ui.settings.slot', { n: id })}</h3>
              <p className="card-text">
                {meta ? saveLine(meta, t) : t('ui.settings.empty')}
                {meta && meta.chapterCleared > 0 && `. ${t('ui.settings.chapterCleared', { n: meta.chapterCleared })}`}
              </p>
              <p className="card-note">
                {[meta && timeAgo(meta.savedAt, t), own && t('ui.settings.autosaveNote')].filter(Boolean).join('. ')}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {id !== 0 && (
                <Button
                  size="sm"
                  variant="primary"
                  disabled={!hasHero}
                  onClick={() =>
                    meta ? setQuestion({ text: t('ui.settings.overwriteConfirm'), yes: t('ui.settings.saveHere'), run: () => save(id) }) : save(id)
                  }
                >
                  {t('ui.settings.saveHere')}
                </Button>
              )}
              {own && meta && hasHero && (
                <Button size="sm" variant="primary" onClick={saveToFile}>
                  {t('ui.settings.toFile')}
                </Button>
              )}
              {own && (
                <Button size="sm" onClick={() => filePicker.current?.click()}>
                  {t('ui.settings.fromFile')}
                </Button>
              )}
              {id !== 0 && meta && (
                <Button
                  size="sm"
                  onClick={() =>
                    hasHero ? setQuestion({ text: t('ui.settings.loadConfirm'), yes: t('ui.common.load'), run: () => load(id) }) : load(id)
                  }
                >
                  {t('ui.common.load')}
                </Button>
              )}
              {meta && (
                <Button size="sm" onClick={() => copyOut(id)}>
                  {t('ui.settings.copyOut')}
                </Button>
              )}
              {id !== 0 && (
                <Button size="sm" onClick={() => setPasteInto(id)}>
                  {t('ui.settings.pasteIn')}
                </Button>
              )}
              {meta && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() =>
                    setQuestion({
                      text: own ? t('ui.settings.deleteCurrentConfirm') : t('ui.settings.deleteConfirm'),
                      yes: t('ui.common.delete'),
                      run: () => {
                        deleteSlot(id);
                        setSaid(t('ui.settings.slotCleared'));
                      },
                    })
                  }
                >
                  {t('ui.common.delete')}
                </Button>
              )}
            </div>
          </section>
        );
      })}

      <input
        ref={filePicker}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label={t('ui.settings.fromFile')}
        onChange={(e) => {
          void loadFromFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {question && (
        <Modal
          title={question.yes}
          size="sm"
          tone="blood"
          onClose={() => setQuestion(null)}
          footer={
            <>
              <Button onClick={() => setQuestion(null)}>{t('ui.common.cancel')}</Button>
              <Button
                variant="danger"
                onClick={() => {
                  setQuestion(null);
                  question.run();
                }}
              >
                {question.yes}
              </Button>
            </>
          }
        >
          <p>{question.text}</p>
        </Modal>
      )}

      {pasteInto !== null && (
        <Modal
          title={t('ui.settings.importInto', { n: pasteInto })}
          onClose={closePaste}
          footer={
            <>
              <Button onClick={closePaste}>{t('ui.common.cancel')}</Button>
              <Button variant="primary" onClick={pasteIn} disabled={!pasted.trim()}>
                {t('ui.settings.saveHere')}
              </Button>
            </>
          }
        >
          <textarea className="field" rows={6} autoFocus value={pasted} onChange={(e) => { setPasted(e.target.value); setRefused(false); }} placeholder={t('ui.settings.importPlaceholder')} />
          {refused && <p role="alert" className="text-[#ff9c86] font-bold">{t('ui.settings.importFailed')}</p>}
          {getSlotMetadata(pasteInto) && (
            <p className="card-note flex items-center gap-2">
              <Icon name="death" />
              {t('ui.settings.pasteOver')}
            </p>
          )}
        </Modal>
      )}
    </>
  );
}
