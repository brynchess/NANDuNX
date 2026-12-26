import React, { useRef, useState } from 'react';
import { isDesktop, pickDesktopFile, uploadFiles } from '../api.js';
import Icon from './Icon.jsx';

export default function FileRow({ kind, label, hint, artifact, onChange, onBusy, optional, format, describeError, t }) {
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const input = useRef(null);

  async function run(task) {
    setError(null);
    onBusy(kind, true);
    try {
      const receipt = await task();
      if (receipt) onChange(receipt);
    } catch (failure) {
      setError(failure);
    } finally {
      setProgress(null);
      onBusy(kind, false);
    }
  }

  function choose() {
    if (isDesktop) run(() => pickDesktopFile(kind));
    else input.current.click();
  }

  function upload(event) {
    const files = [...event.target.files];
    event.target.value = '';
    if (files.length) run(() => uploadFiles(kind, files, setProgress));
  }

  let description = hint;
  if (progress) {
    description = t('setup.uploading', { received: format(progress.received), total: format(progress.total) });
    if (progress.parts > 1) description += ` · ${t('setup.uploadingPart', progress)}`;
  } else if (artifact) {
    // On the desktop only the first part of a split backup is known here.
    description = [artifact.name, artifact.parts > 1 && t('setup.parts', { count: artifact.parts }), format(artifact.byte_len)].filter(Boolean).join(' · ');
  }

  return (
    <div className={artifact ? 'file ready' : 'file'}>
      <span className="file-mark" aria-hidden="true">{artifact && <Icon name="check" />}</span>
      <div className="file-text">
        <strong>{label}</strong>
        <span>{description}</span>
        {progress && <progress value={progress.received} max={progress.total || 1} aria-label={label} />}
        {error && <span className="field-error" role="alert">{describeError(error)}</span>}
      </div>
      {!isDesktop && <input ref={input} type="file" hidden multiple={kind === 'backup'} data-kind={kind} onChange={upload} />}
      {artifact && optional && !progress && (
        <button type="button" className="quiet icon-only" aria-label={t('setup.remove', { name: label })} title={t('setup.remove', { name: label })} onClick={() => onChange(null)}><Icon name="close" /></button>
      )}
      <button type="button" className="secondary" disabled={Boolean(progress)} aria-label={`${artifact ? t('setup.change') : t('setup.choose')}: ${label}`} onClick={choose}>{artifact ? t('setup.change') : t('setup.choose')}</button>
    </div>
  );
}
