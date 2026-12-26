import React from 'react';

/**
 * The device drawn to scale. `segments` are { kind, bytes } in on-disk order;
 * kinds are system, user, gained and free.
 */
export default function StorageMap({ segments, format, t }) {
  const visible = segments.filter(({ bytes }) => bytes > 0);
  return (
    <figure className="map">
      <div className="map-bar" aria-hidden="true">
        {visible.map(({ kind, bytes }) => <span key={kind} className={kind} style={{ flexGrow: bytes }} />)}
      </div>
      <ul className="map-legend">
        {visible.map(({ kind, bytes }) => (
          <li key={kind}><i className={kind} aria-hidden="true" />{t(`map.${kind}`)} <b>{format(bytes)}</b></li>
        ))}
      </ul>
    </figure>
  );
}
