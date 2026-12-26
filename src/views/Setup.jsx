import React, { useState } from 'react';
import { IN_PLACE, RESTORE, RESTORE_AND_EXPAND, isDesktop } from '../api.js';
import DeviceList from '../components/DeviceList.jsx';
import FileRow from '../components/FileRow.jsx';

const MODES = [RESTORE_AND_EXPAND, RESTORE, IN_PLACE];

export default function Setup({ job, onJob, devices, onCheck, checking, error, format, describeError, t }) {
  const [bootOpen, setBootOpen] = useState(Boolean(job.boot0 || job.boot1));
  const [uploads, setUploads] = useState({});
  const inPlace = job.mode === IN_PLACE;
  const uploading = Object.values(uploads).some(Boolean);

  const missing = [
    !inPlace && !job.backup && 'missingBackup',
    job.mode !== RESTORE && !job.keyset && 'missingKeyset',
    !inPlace && Boolean(job.boot0) !== Boolean(job.boot1) && 'missingBoot',
    !job.targetPath && 'missingDevice',
  ].filter(Boolean).map((key) => t(`setup.${key}`));

  const file = (kind, props) => (
    <FileRow
      kind={kind}
      artifact={job[kind]}
      onChange={(artifact) => onJob({ [kind]: artifact })}
      onBusy={(name, busy) => setUploads((current) => ({ ...current, [name]: busy }))}
      format={format}
      describeError={describeError}
      t={t}
      {...props}
    />
  );

  return (
    <form className="view" onSubmit={(event) => { event.preventDefault(); onCheck(); }}>
      <div className="content"><fieldset disabled={checking}>
        <h1 id="mode-title" tabIndex={-1}>{t('setup.title')}</h1>
        <div className="modes" role="radiogroup" aria-labelledby="mode-title">
          {MODES.map((mode) => (
            <label key={mode} className="mode">
              <input type="radio" name="mode" value={mode} checked={job.mode === mode} disabled={uploading} onChange={() => onJob({ mode })} />
              <span className={`glyph ${mode}`} aria-hidden="true"><i /><i /><i /></span>
              <strong>{t(`mode.${mode}`)}</strong>
              <span>{t(`mode.${mode}Hint`)}</span>
            </label>
          ))}
        </div>

        <div className="columns">
          <section className="panel" aria-labelledby="files-title">
            <div className="panel-head"><h2 id="files-title">{t('setup.files')}</h2></div>
            {!inPlace && file('backup', { label: t('setup.backup'), hint: t(isDesktop ? 'setup.backupHintDesktop' : 'setup.backupHintWeb') })}
            {file('keyset', { label: t('setup.keyset'), hint: t(job.mode === RESTORE ? 'setup.keysetHintOptional' : 'setup.keysetHint'), optional: job.mode === RESTORE })}
            {!inPlace && (
              <details className="boot" open={bootOpen} onToggle={(event) => setBootOpen(event.currentTarget.open)}>
                <summary>{t('setup.bootToggle')}</summary>
                {file('boot0', { label: 'BOOT0', hint: '4 MiB', optional: true })}
                {file('boot1', { label: 'BOOT1', hint: '4 MiB', optional: true })}
                <p className="note">{t('setup.bootHint')}</p>
              </details>
            )}
            {!isDesktop && <p className="note">{t('setup.privacy')}</p>}
          </section>
          <DeviceList
            {...devices}
            selected={job.targetPath}
            onSelect={(targetPath) => onJob({ targetPath })}
            format={format}
            describeError={describeError}
            t={t}
          />
        </div>
      </fieldset></div>

      <div className="actions">
        <p className={error ? 'actions-error' : undefined} role={error ? 'alert' : undefined}>
          {error ? describeError(error) : uploading ? t('setup.waitUpload') : missing.length ? t('setup.missing', { items: missing.join(', ') }) : t('setup.readOnlyNote')}
        </p>
        <button type="submit" className="primary" disabled={checking || uploading || missing.length > 0}>{checking ? t('setup.checking') : t('setup.check')}</button>
      </div>
    </form>
  );
}
