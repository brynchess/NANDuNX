import React, { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';

export default function LogDialog({ open, onClose, entries, runtime, describeError, intl, t }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal();
    if (!open && dialog.current.open) dialog.current.close();
  }, [open]);

  return (
    <dialog ref={dialog} className="log" aria-labelledby="log-title" onClose={onClose} onClick={(event) => event.target === dialog.current && onClose()}>
      <div className="log-body">
        <div className="panel-head">
          <h2 id="log-title">{t('log.title')}</h2>
          <button type="button" className="quiet icon-only" aria-label={t('log.close')} onClick={onClose}><Icon name="close" /></button>
        </div>
        {entries.length ? (
          <ol>
            {entries.map((entry) => (
              <li key={entry.id} className={entry.tone}>
                <time>{entry.time.toLocaleTimeString(intl)}</time>
                <span>{t(entry.key)}{entry.error && <small>{describeError(entry.error)}</small>}</span>
              </li>
            ))}
          </ol>
        ) : <p className="empty">{t('log.empty')}</p>}
        {runtime && <p className="version">NANDuNX {runtime.app_version} · {t(`editions.${runtime.edition}`)} · {t('log.engine', { version: runtime.engine_version })}</p>}
      </div>
    </dialog>
  );
}
