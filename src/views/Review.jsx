import React, { useState } from 'react';
import { IN_PLACE } from '../api.js';
import { formatCount, partitionBytes, sectorsToBytes } from '../format.js';
import Icon from '../components/Icon.jsx';
import StorageMap from '../components/StorageMap.jsx';

/** Sizes used by the map and by the result screen, from either kind of report. */
export function layoutOf(report) {
  const partition = report.source?.user_partition ?? report.user_partition;
  const user = partitionBytes(partition);
  const gained = report.expanded_user ? sectorsToBytes(report.expanded_user.gained_sectors) : 0;
  const system = sectorsToBytes(partition.first_lba);
  // An expanded USER reaches the end; what is left is only the backup GPT.
  const free = report.expanded_user ? 0 : report.plan.target.byte_len - system - user;
  return { system, user, gained, free };
}

function Details({ report, format, intl, t }) {
  const { source, user_fat32: fat, fat32_expansion: expansion, plan } = report;
  const partition = source?.user_partition ?? report.user_partition;
  const count = (value) => formatCount(value, intl);
  const keysValid = !source || report.keyset_validated_against_user_fat32;
  const rows = [
    ['device', `${plan.target.model} · ${plan.target.path} · ${format(plan.target.byte_len)}`],
    source && ['format', source.format === 'full_nand' ? 'FULL NAND' : 'RAWNAND'],
    source && ['image', format(source.image_byte_len)],
    source && ['parts', count(source.source_part_count)],
    source && ['partitions', count(source.partitions.length)],
    source && ['gpt', `LBA ${source.backup_gpt_lba}`],
    source && ['boot', `${t(`detail.bootSource.${source.boot0_source}`)} / ${t(`detail.bootSource.${source.boot1_source}`)}`],
    ['user', `LBA ${partition.first_lba}–${partition.last_lba}`],
    ['keys', t(keysValid ? 'detail.keysValid' : 'detail.keysNotChecked')],
    fat && ['clusters', t('detail.clustersValue', { allocated: count(fat.allocated_clusters), free: count(fat.free_clusters), bad: count(fat.bad_clusters) })],
    fat && ['chains', count(fat.chain_count)],
    expansion && ['fat', t('detail.fatValue', { from: count(expansion.current_sectors_per_fat), to: count(expansion.target_sectors_per_fat) })],
    expansion && ['shift', t('detail.sectors', { count: count(expansion.data_start_shift_sectors) })],
    report.relocation_count !== undefined && ['moved', count(report.relocation_count)],
  ].filter(Boolean);
  return (
    <details className="details">
      <summary>{t('review.details')}</summary>
      <dl>{rows.map(([key, value]) => <div key={key}><dt>{t(`detail.${key}`)}</dt><dd>{value}</dd></div>)}</dl>
    </details>
  );
}

export default function Review({ mode, report, onBack, onStart, starting, error, format, describeError, intl, t }) {
  const [typed, setTyped] = useState('');
  const inPlace = mode === IN_PLACE;
  const target = report.plan.target;
  const layout = layoutOf(report);
  const resumed = report.resumed_relocations;
  const resuming = resumed !== undefined && resumed !== null;
  const wording = resuming ? 'resume' : mode;
  const [before, after] = t('review.confirm').split('{path}');

  return (
    <form className="view" onSubmit={(event) => { event.preventDefault(); if (typed === target.path) onStart(typed); }}>
      <div className="content narrow"><fieldset disabled={starting}>
        <h1 tabIndex={-1}>{t(`review.title.${wording}`)}</h1>
        <p className="lead">
          {layout.gained
            ? t('review.userGrows', { from: format(layout.user), to: format(layout.user + layout.gained) })
            : t('review.userStays', { size: format(layout.user) })}
        </p>
        <StorageMap segments={Object.entries(layout).map(([kind, bytes]) => ({ kind, bytes }))} format={format} t={t} />

        <ul className="notices">
          {resuming && <li className="info"><Icon name="info" />{t('review.resume', { done: formatCount(resumed, intl), total: formatCount(report.relocation_count, intl) })}</li>}
          {inPlace
            ? <li className="info"><Icon name="info" />{t('review.keepBackup')}</li>
            : <li className="danger"><Icon name="warning" /><strong>{t('review.overwrite', { device: `${target.model} (${format(target.byte_len)})` })}</strong></li>}
          {!inPlace && <li className="info"><Icon name="info" />{t('review.boot')}</li>}
        </ul>

        <label className="confirm">
          <span>{before}<code>{target.path}</code>{after}</span>
          <input value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck="false" />
        </label>
        <Details report={report} format={format} intl={intl} t={t} />
      </fieldset></div>

      <div className="actions">
        <button type="button" className="secondary" onClick={onBack} disabled={starting}>{t('review.back')}</button>
        <p className={error ? 'actions-error' : undefined} role={error ? 'alert' : undefined}>{error && describeError(error)}</p>
        <button type="submit" className={inPlace ? 'primary' : 'primary destructive'} disabled={starting || typed !== target.path}>{starting ? t('review.starting') : t(`review.start.${wording}`)}</button>
      </div>
    </form>
  );
}
