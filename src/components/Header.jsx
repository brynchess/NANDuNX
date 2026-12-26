import React from 'react';
import { controlWindow } from '../api.js';
import { locales } from '../i18n.js';
import Icon from './Icon.jsx';

const STEPS = ['setup', 'review', 'write'];

function WindowControls({ locked, t }) {
  // The system keeps its own window menu, so a failed click needs no message.
  const control = (action) => () => { controlWindow(action).catch(() => {}); };
  return (
    <div className="window-controls">
      <button type="button" aria-label={t('window.minimize')} onClick={control('minimize')}><Icon name="minimize" /></button>
      <button type="button" aria-label={t('window.maximize')} onClick={control('toggleMaximize')}><Icon name="maximize" /></button>
      <button type="button" className="close" aria-label={t('window.close')} title={locked ? t('window.locked') : undefined} onClick={control('close')} disabled={locked}><Icon name="close" /></button>
    </div>
  );
}

/** On Windows the header is also the title bar: it drags and closes the window. */
export default function Header({ step, locale, onLocale, onLog, customWindow, locked, t }) {
  const drag = customWindow ? { 'data-tauri-drag-region': true } : {};
  const current = STEPS.indexOf(step);
  return (
    <header className="header" {...drag}>
      <div className="brand" {...drag}>
        <img src="/nandunx-icon.png" alt="" {...drag} />
        <span {...drag}>NANDuNX</span>
      </div>
      <ol className="steps" aria-label={t('steps.label')} {...drag}>
        {STEPS.map((name, index) => (
          <li key={name} aria-current={index === current ? 'step' : undefined} className={index < current ? 'past' : undefined} {...drag}>{t(`steps.${name}`)}</li>
        ))}
      </ol>
      <div className="header-tools">
        <button type="button" className="quiet" onClick={onLog}><Icon name="log" /><span>{t('log.title')}</span></button>
        <div className="languages" role="group" aria-label={t('language')}>
          {Object.entries(locales).map(([code, { label, short }]) => (
            <button key={code} type="button" lang={code} title={label} aria-label={label} aria-pressed={code === locale} onClick={() => onLocale(code)}>{short}</button>
          ))}
        </div>
      </div>
      {customWindow && <WindowControls locked={locked} t={t} />}
    </header>
  );
}
