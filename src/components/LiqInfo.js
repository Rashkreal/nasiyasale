import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { lm } from '../i18nLM';

// Pozitsiya ochilishidan oldin likvidatsiya narxini ko'rsatadi.
// Kontrakt formulasi: chegara = narx × (100% + 4% bufer − 2% yostiq).
// priceUSDC: 6 xonali, collateralWbtc: 8 xonali, wbtcPrice: 1 BTC uchun USDC.
export default function LiqInfo({ priceUSDC, collateralWbtc, wbtcPrice }) {
  if (!priceUSDC || !collateralWbtc || !wbtcPrice) return null;
  const liq = (priceUSDC * 10200n * 10n ** 8n) / (10000n * collateralWbtc);
  const dropBps = ((wbtcPrice - liq) * 10000n) / wbtcPrice;
  const usd = (v) => (Number(v) / 1e6).toLocaleString('en-US', { maximumFractionDigits: 0 });

  return (
    <div style={{
      display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, marginTop: 8,
      padding: '8px 10px', borderRadius: 8,
      border: '1px solid #f59e0b', background: 'rgba(245,158,11,0.1)',
    }}>
      <AlertTriangle size={16} style={{ color: '#f59e0b', flexShrink: 0, marginTop: 2 }} />
      <div>
        {dropBps > 0n ? (
          <>
            <b>{lm("Likvidatsiya narxi: 1 BTC ≈ {0} $", usd(liq))}</b>
            <div>{lm("Hozirgi narxdan {0}% past. To'lov muddati o'tsa ham pozitsiya yopiladi.", (Number(dropBps) / 100).toFixed(2))}</div>
          </>
        ) : (
          <b>{lm("Hozirgi narxda pozitsiya darhol likvidatsiyaga tushadi — tranzaksiya rad etiladi.")}</b>
        )}
      </div>
    </div>
  );
}
