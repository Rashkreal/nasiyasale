import React from 'react';
import { lm } from '../i18nLM';

// Xaridor tanlaydigan garov zaxirasi (bps). Kontrakt chegarasi: 4% - 20%.
export const BUFFER_OPTIONS = [400, 600, 1000, 1500, 2000];

export default function BufferSelect({ value, onChange }) {
  return (
    <div>
      <label className="input-label" style={{ fontSize: 12 }}>{lm("Garov zaxirasi")}</label>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {BUFFER_OPTIONS.map((bps) => (
          <button
            key={bps}
            type="button"
            className={`btn btn-sm ${value === bps ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => onChange(bps)}
          >
            {bps / 100}%
          </button>
        ))}
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
        {lm("Zaxira qancha katta bo'lsa, likvidatsiya xavfi shuncha past.")}
      </div>
    </div>
  );
}
