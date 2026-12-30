import React from 'react';

// MT5'dagi kabi aylana menyu: taymfreymlar va asboblar halqa bo'ylab joylashadi.
// items: [{ key, label | icon, angle (0 = tepada, soat yo'nalishida), active, onClick }]
export default function ChartWheel({ items, onClose }) {
  const size = 300;
  const radius = 118; // halqa o'rtasi
  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, zIndex: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} style={{ position: 'absolute', inset: 0 }}>
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#2b2c2e" strokeWidth="62" opacity="0.97" />
        </svg>
        {items.map((it) => {
          const rad = (it.angle * Math.PI) / 180;
          const Icon = it.icon;
          return (
            <button
              key={it.key}
              title={it.title}
              onClick={(e) => { e.stopPropagation(); it.onClick(); }}
              style={{
                position: 'absolute',
                left: size / 2 + radius * Math.sin(rad) - 22,
                top: size / 2 - radius * Math.cos(rad) - 22,
                width: 44, height: 44, padding: 0, border: 0, background: 'transparent', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: it.active ? '#3b82f6' : '#fff', fontSize: 15, fontWeight: 800,
                transform: Icon ? undefined : `rotate(${it.angle > 180 ? it.angle - 360 : it.angle}deg)`,
              }}
            >
              {Icon ? <Icon size={24} /> : it.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
