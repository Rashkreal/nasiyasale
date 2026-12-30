// Oddiy sirpanuvchi o'rtacha (SMA), yopilish narxi bo'yicha
export function movingAverage(candles, period) {
  const out = [];
  let sum = 0;
  for (let i = 0; i < candles.length; i++) {
    sum += candles[i].close;
    if (i >= period) sum -= candles[i - period].close;
    if (i >= period - 1) out.push({ time: candles[i].time, value: sum / period });
  }
  return out;
}

// Bill Williams fraktali (5 sham): o'rtadagi sham high'i ikkala tomondagi
// ikkitadan baland bo'lsa - yuqori fraktal; low'i past bo'lsa - quyi fraktal.
// Oxirgi 2 sham yopilmaguncha fraktal chiqmaydi.
export function fractals(candles) {
  const out = [];
  for (let i = 2; i < candles.length - 2; i++) {
    const c = candles[i];
    const around = [candles[i - 2], candles[i - 1], candles[i + 1], candles[i + 2]];
    // oxirgi sham hali o'zgarayotgan bo'lishi mumkin
    if (i + 2 === candles.length - 1) break;
    if (around.every((o) => c.high > o.high)) {
      out.push({ time: c.time, position: 'aboveBar', shape: 'arrowUp', color: '#26a69a', size: 0.8 });
    }
    if (around.every((o) => c.low < o.low)) {
      out.push({ time: c.time, position: 'belowBar', shape: 'arrowDown', color: '#ef5350', size: 0.8 });
    }
  }
  return out;
}
