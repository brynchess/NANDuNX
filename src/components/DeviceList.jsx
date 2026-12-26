import React from 'react';
import Icon from './Icon.jsx';

export default function DeviceList({ devices, loading, error, selected, onSelect, onRefresh, format, describeError, t }) {
  // Card readers usually report removable storage, so it goes first.
  const sorted = [...devices].sort((left, right) => Number(right.is_removable) - Number(left.is_removable));
  return (
    <section className="panel" aria-labelledby="device-title">
      <div className="panel-head">
        <h2 id="device-title">{t('setup.device')}</h2>
        <button type="button" className="quiet" onClick={onRefresh} disabled={loading}><Icon name="refresh" /><span>{t('setup.refresh')}</span></button>
      </div>
      {error && <p className="field-error" role="alert">{describeError(error)}</p>}
      {!sorted.length && !error && <p className="empty">{loading ? t('setup.loading') : t('setup.noDevices')}</p>}
      <div className="devices" role="radiogroup" aria-labelledby="device-title">
        {sorted.map((device) => {
          const tags = [device.is_removable && t('setup.removable'), device.is_read_only && t('setup.readOnly')].filter(Boolean);
          return (
            <label key={device.path} className="device">
              <input type="radio" name="device" value={device.path} checked={selected === device.path} disabled={device.is_read_only} onChange={() => onSelect(device.path)} />
              <span className="device-text">
                <strong>{device.model || device.path}</strong>
                <span><code>{device.path}</code>{tags.length > 0 && ` · ${tags.join(' · ')}`}</span>
              </span>
              <b>{format(device.byte_len)}</b>
            </label>
          );
        })}
      </div>
    </section>
  );
}
