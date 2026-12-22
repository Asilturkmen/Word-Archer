import React, { useState } from 'react'
import { sanitizeName } from '../lib/storage.js'
import { LANGS } from '../i18n.js'
import { sfx } from '../lib/audio.js'
import { useApp, Button, Panel, Segmented, Slider, Toggle, Word } from '../components/ui.jsx'

export function SettingsPanel({ onClose }) {
  const { t, settings: s, updateSettings, profile, setName, resetAll, osReduced, isTouch } = useApp()
  const [draft, setDraft] = useState(profile.name)
  const [bad, setBad] = useState(false)
  const [ask, setAsk] = useState(false)
  const saveName = () => {
    const clean = sanitizeName(draft)
    setBad(!clean)
    if (clean) { setName(clean); setDraft(clean) }
  }
  // Geçersiz bir ad yazılıp kapatılırsa eski ad korunur
  const close = () => { if (draft !== profile.name) saveName(); onClose() }

  return (
    <Panel side="left" className="settings" title={t('go_settings')} onClose={close}>
      <section>
        <div className="field wrap">
          <label htmlFor="nick">{t('nickname')}<small className={bad ? 'bad' : ''} role={bad ? 'alert' : undefined}>{t(bad ? 'nameBad' : 'nameHint')}</small></label>
          <input id="nick" type="text" value={draft} maxLength={16} autoComplete="off" spellCheck="false" aria-invalid={bad}
            onChange={(e) => { setDraft(e.target.value); setBad(false) }} onBlur={() => draft !== profile.name && saveName()} onKeyDown={(e) => e.key === 'Enter' && saveName()} />
        </div>
        <div className="field wrap"><span className="lab">{t('language')}</span>
          <Segmented label={t('language')} value={s.lang} onChange={(lang) => updateSettings({ lang })} options={LANGS.map(([value, label]) => ({ value, label }))} /></div>
      </section>
      <section>
        <h3>{t('s_sound')}</h3>
        <Slider label={t('sfxVol')} value={s.volume} onChange={(volume) => updateSettings({ volume, muted: false })} onDone={() => sfx.loose(2)} />
        <Slider label={t('musicVol')} value={s.music} onChange={(music) => updateSettings({ music, muted: false })} />
        <Toggle label={t('muteAll')} checked={s.muted} onChange={(muted) => updateSettings({ muted })} />
      </section>
      <section>
        <h3>{t('s_screen')}</h3>
        <div className="field wrap"><span className="lab">{t('quality')}</span>
          <Segmented label={t('quality')} value={s.quality} onChange={(quality) => updateSettings({ quality, autoLevel: null })} options={['auto', 'high', 'medium', 'low'].map((q) => ({ value: q, label: t(`q_${q}`) }))} /></div>
        <Toggle label={t('shake')} checked={s.shake} onChange={(shake) => updateSettings({ shake })} />
        <Toggle label={t('reduceMotion')} hint={s.reduceMotion == null && osReduced ? t('fromOs') : t('reduceMotionHint')} checked={s.reduceMotion ?? osReduced} onChange={(reduceMotion) => updateSettings({ reduceMotion })} />
        <Toggle label={t('bigLabels')} checked={s.bigLabels} onChange={(bigLabels) => updateSettings({ bigLabels })} />
      </section>
      <section>
        <h3>{t('s_typing')}</h3>
        <Toggle label={t('liveWpm')} checked={s.liveWpm} onChange={(liveWpm) => updateSettings({ liveWpm })} />
        {s.lang === 'tr' && <Toggle label={t('loose')} hint={t('looseHint')} checked={s.loose} onChange={(loose) => updateSettings({ loose })} />}
      </section>
      <section>
        <h3>{t('s_data')}</h3>
        {ask ? (
          <div className="ask" role="alert"><p>{t('resetAsk')}</p>
            <div><Button kind="danger" onClick={() => { resetAll(); setAsk(false) }}>{t('resetYes')}</Button><Button onClick={() => setAsk(false)} autoFocus={!isTouch}>{t('cancel')}</Button></div></div>
        ) : <Button kind="quiet-danger" onClick={() => setAsk(true)}>{t('reset')}</Button>}
      </section>
    </Panel>
  )
}

const FOES = ['koncolos', 'cin', 'hortlak', 'gulyabani', 'tepegoz']

// Yardım, oyundaki gerçek arayüz parçalarıyla anlatır
export function HelpPanel({ onClose }) {
  const { t } = useApp()
  const w = t('helpWord')
  return (
    <Panel side="left" className="help" title={t('go_help')} onClose={onClose}>
      <ol className="steps">
        <li><span className="demo"><Word n={2} size="l">{w}</Word></span><div><h3>{t('help1')}</h3><p>{t('help1d')}</p></div></li>
        <li><span className="demo tiers">{[1, 2, 3, 4].map((m) => <b key={m} className={`c${m}`}>x{m}</b>)}</span><div><h3>{t('help2')}</h3><p>{t('help2d')}</p></div></li>
        <li><span className="demo crack"><Word n={3} size="l">{w}</Word></span><div><h3>{t('help3')}</h3><p>{t('help3d')}</p></div></li>
        <li><span className="demo"><kbd className="big">Enter</kbd></span><div><h3>{t('help4')}</h3><p>{t('help4d')}</p></div></li>
      </ol>
      <dl className="shortcuts">
        <div><dt><kbd>Esc</kbd></dt><dd>{t('keys_esc')}</dd></div>
        <div><dt><kbd>{t('backspace')}</kbd></dt><dd>{t('keys_back')}</dd></div>
        <div><dt><kbd>↑</kbd><kbd>↓</kbd></dt><dd>{t('keys_arrows')}</dd></div>
      </dl>
      <section>
        <h3>{t('foes')}</h3>
        <ul className="foes">
          {FOES.map((f) => <li key={f}><img src={`${import.meta.env.BASE_URL}portraits/${f}.webp`} alt="" width="96" height="96" loading="lazy" /><span><strong>{t(`f_${f}`)}</strong>{t(`f_${f}_d`)}</span></li>)}
        </ul>
      </section>
    </Panel>
  )
}
