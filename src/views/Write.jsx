import React, { useEffect, useRef, useState } from 'react';
import { IN_PLACE, RESTORE } from '../api.js';
import { sectorsToBytes } from '../format.js';
import Icon from '../components/Icon.jsx';
import StorageMap from '../components/StorageMap.jsx';
import { layoutOf } from './Review.jsx';

const COPY = ['copying_payload'];
const VERIFY = ['verifying_payload'];
const PRIMARY = ['committing_primary_metadata', 'verifying_primary_metadata'];
const MOVE = ['relocating_user'];
const LAYOUT = ['writing_fat_mirrors', 'committing_backup_gpt', 'committing_primary_gpt', 'committing_backup_boot_sector', 'committing_primary_boot_sector'];
const CHECK = ['verifying_expanded_user'];

// The engine reports eleven phases. People follow three to five steps.
function stepsFor(mode) {
  if (mode === RESTORE) return [['copy', COPY], ['verify', VERIFY], ['finishPlain', PRIMARY]];
  const expand = [['move', MOVE], ['finish', LAYOUT], ['check', CHECK]];
  return mode === IN_PLACE ? expand : [['copy', COPY], ['verify', [...VERIFY, ...PRIMARY]], ...expand];
}

const MEASURE_MS = 10_000;

/** Seconds left in the current phase, once there is enough to measure. */
function useRemaining({ phase, processed_bytes: done, total_bytes: total }) {
  const origin = useRef(null);
  const now = Date.now();
  // A resumed phase starts above zero, so speed is measured from the first value seen.
  if (origin.current?.phase !== phase || done < origin.current.done || !origin.current.done) origin.current = { phase, done, at: now };
  const elapsed = now - origin.current.at;
  const progress = done - origin.current.done;
  if (elapsed < MEASURE_MS || progress <= 0 || !total) return null;
  return ((total - done) * elapsed) / progress / 1000;
}

function Running({ mode, operation, onCancel, connectionLost, format, t }) {
  const [asking, setAsking] = useState(false);
  const { progress } = operation.status;
  const { phase, processed_bytes: done, total_bytes: total } = progress;
  const remaining = useRemaining(progress);
  const steps = stepsFor(mode);
  const current = Math.max(0, steps.findIndex(([, phases]) => phases.includes(phase)));
  const percent = total ? Math.min(100, Math.floor((done / total) * 100)) : 0;
  // Metadata phases take moments and count single writes, not useful bytes.
  const measurable = [...COPY, ...VERIFY, ...MOVE].includes(phase) && total > 0;

  return (
    <div className="view">
      <div className="content narrow">
        <div className="run-head">
          <h1 tabIndex={-1}>{t(`run.step.${steps[current][0]}`)}</h1>
          {measurable && <span className="percent">{percent}%</span>}
        </div>
        <progress className="run-bar" aria-label={t(`run.step.${steps[current][0]}`)} {...(measurable ? { value: done, max: total } : {})} />
        <p className="run-amount">
          <span>{measurable && t('run.amount', { done: format(done), total: format(total) })}</span>
          <span>{measurable && remaining !== null && (remaining < 60 ? t('run.seconds') : t('run.minutes', { count: Math.ceil(remaining / 60) }))}</span>
        </p>
        <ol className="run-steps">
          {steps.map(([name], index) => (
            <li key={name} className={index < current ? 'past' : index === current ? 'now' : undefined} aria-current={index === current ? 'step' : undefined}>
              <span className="file-mark" aria-hidden="true">{index < current && <Icon name="check" />}</span>{t(`run.step.${name}`)}
            </li>
          ))}
        </ol>
      </div>
      <div className="actions">
        {asking && !operation.cancel_requested ? (
          <>
            <p role="alert"><strong>{t('run.stopTitle')}</strong> {t(mode === IN_PLACE ? 'run.stopInPlace' : 'run.stopRestore')}</p>
            <button type="button" className="secondary" autoFocus onClick={() => setAsking(false)}>{t('run.stopDismiss')}</button>
            <button type="button" className="primary destructive" onClick={onCancel}>{t('run.stopConfirm')}</button>
          </>
        ) : (
          <>
            <p className={connectionLost ? 'actions-error' : undefined} role={connectionLost ? 'alert' : undefined}>{t(connectionLost ? 'run.reconnecting' : 'run.keepConnected')}</p>
            <button type="button" className="secondary" onClick={() => setAsking(true)} disabled={operation.cancel_requested}>{t(operation.cancel_requested ? 'run.stopping' : 'run.cancel')}</button>
          </>
        )}
      </div>
    </div>
  );
}

function Result({ mode, report, operation, onAgain, onNew, format, describeError, t }) {
  const { status } = operation;
  const inPlace = mode === IN_PLACE;
  const completed = status.state === 'finished' && status.report.status === 'completed';
  const outcome = completed ? 'completed' : status.state === 'failed' ? 'failed' : 'cancelled';
  const layout = layoutOf(report);
  const userBytes = status.report?.target_user_sectors ? sectorsToBytes(status.report.target_user_sectors) : layout.user + layout.gained;

  return (
    <div className="view">
      <div className="content narrow">
        <div className={`outcome ${outcome}`} aria-hidden="true"><Icon name={completed ? 'check' : 'warning'} /></div>
        <h1 tabIndex={-1}>{completed ? t(`done.title.${mode}`) : t(`done.${outcome}`)}</h1>
        {completed ? (
          <>
            <p className="lead">
              {mode !== RESTORE && t('done.size', { size: format(userBytes) })}{' '}
              {status.report.verified_bytes > 0 && t('done.verified', { size: format(status.report.verified_bytes) })}
            </p>
            <StorageMap segments={[{ kind: 'system', bytes: layout.system }, { kind: 'user', bytes: userBytes }, { kind: 'free', bytes: layout.free }]} format={format} t={t} />
            <ul className="notices">
              {!inPlace && <li className="info"><Icon name="info" />{t('done.bootNext')}</li>}
              <li className="info"><Icon name="info" />{t('done.keepBackup')}</li>
            </ul>
          </>
        ) : (
          <>
            {outcome === 'failed' && <p className="lead" role="alert">{describeError(status)}</p>}
            <ul className="notices"><li className="danger"><Icon name="warning" /><strong>{t(inPlace ? 'done.againInPlace' : 'done.againRestore')}</strong></li></ul>
          </>
        )}
      </div>
      <div className="actions">
        <p />
        <button type="button" className={completed ? 'primary' : 'secondary'} onClick={onNew}>{t('done.fresh')}</button>
        {!completed && <button type="button" className="primary" onClick={onAgain}>{t('done.again')}</button>}
      </div>
    </div>
  );
}

export default function Write(props) {
  return props.operation.status.state === 'running' ? <Running {...props} /> : <Result {...props} />;
}
