import { useLang } from '../hooks/useLang';
import { lm } from '../i18nLM';
import { swapMinOut } from '../utils/swapMinOut';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ethers } from 'ethers';
import { createChart, ColorType, CandlestickSeries, LineSeries, createSeriesMarkers, CrosshairMode } from 'lightweight-charts';
import toast from 'react-hot-toast';
import { useWeb3 } from '../hooks/useWeb3';
import { TOKEN_ADDRESSES, TOKEN_DECIMALS, ERC20_ABI } from '../abi/contract';
import ChartWheel from '../components/ChartWheel';
import { movingAverage, fractals } from '../utils/indicators';
import { saveLocalTxHistory } from '../utils/localTxHistory';
import { RefreshCw, ArrowRightLeft, ChevronDown, ChevronUp, Pencil, Maximize2, Minimize2, Menu, CandlestickChart, ArrowUpDown, History, Activity, MoveVertical, MoveHorizontal, TrendingUp, Eraser } from 'lucide-react';

// ══════════════════════════════════════════════════════════════════════
//  BTC/USDC grafigi + ochiq pozitsiyalarni boshqarish (MetaTrader'ga
//  o'xshash tajriba) — narxni ko'rgan holda, o'sha yerning o'zida svop
//  amallarini bajarish.
//
//  MUHIM FARQ MetaTrader'dan: ListingMarket — P2P kredit bozori, "bozor
//  buyurtmasi" (darhol bajariladigan savdo) tushunchasi yo'q. Shuning
//  uchun bu yerda "darhol sotib olish/sotish" emas, balki ALLAQACHON
//  OCHIQ pozitsiyalarning SVOP amallari (garovni WBTC/WETH/USDC oralig'ida
//  aylantirish, yagona swapCollateral orqali) joylashtirilgan — bular
//  ListingMarket - Pozitsiyalarim sahifasidagi bilan bir xil, faqat endi
//  narx grafigi bilan birga ko'rinadi.
//
//  Narx grafigi manbai (Binance) va kontraktning garov/svop
//  hisoblashlari (Chainlink) — ikki MUSTAQIL manba, ataylab shunday: biri
//  umumiy bozor tendensiyasini, ikkinchisi esa haqiqiy svop natijasini
//  ko'rsatadi.
// ══════════════════════════════════════════════════════════════════════

const DEX_ADDRESS = '0x554b8dCF5Eb73fa7d0811e803296223DfACEDa91';

const TOKEN_WBTC = 0;
const TOKEN_WETH = 1;
const TOKEN_USDC = 2;

function tokenSymbolFor(tokenId) {
  if (tokenId === TOKEN_WBTC) return 'WBTC';
  if (tokenId === TOKEN_WETH) return 'WETH';
  return 'USDC';
}
function tokenDecimalsFor(tokenId) {
  if (tokenId === TOKEN_WBTC) return TOKEN_DECIMALS.WBTC;
  if (tokenId === TOKEN_WETH) return TOKEN_DECIMALS.WETH;
  return TOKEN_DECIMALS.USDC;
}

const DEX_ABI = [
  'function positions(uint256) external view returns (address buyer, address seller, uint256 priceUSDC, uint256 dueDate, uint8 collateralTokenId, uint256 collateralAmount, uint16 bufferBps, uint8 status)',
  'function currentValue(uint256 positionId) external view returns (uint256)',
  'function isLiquidatable(uint256 positionId) external view returns (bool)',
  'function totalPositionsByBuyer(address buyer) external view returns (uint256)',
  'function getPositionsByBuyer(address buyer, uint256 offset, uint256 limit) external view returns (tuple(address buyer, address seller, uint256 priceUSDC, uint256 dueDate, uint8 collateralTokenId, uint256 collateralAmount, uint16 bufferBps, uint8 status)[] result, uint256[] ids)',
  'function PROTOCOL_FEE_BPS() external view returns (uint16)',
  'function requiredFloor(uint256 positionId) external view returns (uint256)',
  'function liquidationThreshold(uint256 positionId) external view returns (uint256)',
  'function liquidationPrice(uint256 positionId) external view returns (uint256)',
  'function totalPositionsBySeller(address seller) external view returns (uint256)',
  'function getPositionsBySeller(address seller, uint256 offset, uint256 limit) external view returns (tuple(address buyer, address seller, uint256 priceUSDC, uint256 dueDate, uint8 collateralTokenId, uint256 collateralAmount, uint16 bufferBps, uint8 status)[] result, uint256[] ids)',
  'event Repaid(uint256 indexed positionId, address indexed buyer, uint256 amountPaid, uint8 collateralTokenId, uint256 collateralReturned)',
  'event Liquidated(uint256 indexed positionId, address indexed liquidator, bool deadlineTriggered, uint256 botReward, uint256 paidToSeller, uint256 returnedToBuyer)',
  'function swapCollateral(uint256 positionId, uint8 targetTokenId, uint256 minAmountOut) external',
  // Kontraktning maxsus xatolari
  'error TooLittleReceived(uint256 minOut, uint256 actualOut)',
  'error BadChainlinkPrice()',
  'error BadTokenId()',
  'error NoPriceAvailable()',
  'error NotBuyer()',
  'error PositionNotOpen()',
  'error BadBuffer()',
  'error CollateralBelowDebt(uint256 usdcAvailable, uint256 owed)',
  'error NotEnoughGas()',
  'error PositionWouldBeLiquidatable()',
  'error SameToken()',
  'error SequencerDown()',
  'error SequencerFeedDead()',
  'error SequencerGracePeriod()',
  'error StaleChainlinkPrice()',
  'error StaleChainlinkRound()',
  'error SwapWouldLeaveLiquidatable()',
  'error TooLittleReceived(uint256 minOut, uint256 actualOut)',
  'error ZeroAmount()',
];

const ERROR_MESSAGES = {
  TooLittleReceived: "Narx juda o'zgarib ketdi (1% dan ko'p) — svop bekor qilindi, birozdan keyin qayta urinib ko'ring",
  PositionWouldBeLiquidatable: "Narx o'zgargani sababli bu pozitsiya ochilgan zahoti likvidatsiya chegarasida bo'lar edi — birozdan keyin qayta urinib ko'ring",
  SameToken: "Garov allaqachon shu tokenda",
  BadTokenId: "Noto'g'ri token tanlandi",
  NoPriceAvailable: "Hech qanday narx manbai topilmadi",
  NotBuyer: "Bu amalni faqat pozitsiya xaridori bajara oladi",
  PositionNotOpen: "Bu pozitsiya endi ochiq emas",
  BadBuffer: "Garov zaxirasi 4% dan 20% gacha bo'lishi kerak",
  CollateralBelowDebt: "Garov qarzni to'liq qoplamaydi — hamyondagi USDC bilan to'lang",
  NotEnoughGas: "Gaz limiti yetarli emas — qayta urinib ko'ring",
  SequencerDown: "Arbitrum sequencer vaqtincha ishlamayapti — birozdan keyin urinib ko'ring",
  SequencerGracePeriod: "Sequencer yaqinda tiklandi — bir necha daqiqa kutish kerak",
  SequencerFeedDead: "Sequencer holatini tekshirib bo'lmadi",
  BadChainlinkPrice: "Narx manbasidan noto'g'ri ma'lumot keldi",
  StaleChainlinkPrice: "Narx manbasi eskirgan — birozdan keyin qayta urinib ko'ring",
  StaleChainlinkRound: "Narx manbasi to'liq yangilanmagan",
  SwapWouldLeaveLiquidatable: "Bu svop pozitsiyani darhol likvidatsiyaga tashlab yuboradi — avval garov qo'shing",
  TooLittleReceived: "Svop natijasi kutilgandan kam — slippage juda yuqori",
  ZeroAmount: "Miqdor 0 bo'lishi mumkin emas",
};

const DEX_INTERFACE = new ethers.Interface(DEX_ABI);

function translateContractError(e) {
  const rawMsg = (e?.reason || e?.shortMessage || e?.message || '').toLowerCase();
  if (rawMsg.includes('rejected') || rawMsg.includes('denied') || rawMsg.includes('user denied')) {
    return lm("Rad etildi");
  }
  const candidates = [e?.data, e?.error?.data, e?.info?.error?.data, e?.error?.error?.data];
  for (const data of candidates) {
    if (!data || typeof data !== 'string') continue;
    try {
      const parsed = DEX_INTERFACE.parseError(data);
      if (parsed?.name) return ERROR_MESSAGES[parsed.name] ? lm(ERROR_MESSAGES[parsed.name]) : lm("Kontrakt xatosi: {0}", parsed.name);
    } catch { /* keyingisini sinaymiz */ }
  }
  for (const [name, msg] of Object.entries(ERROR_MESSAGES)) {
    if (rawMsg.includes(name.toLowerCase())) return lm(msg);
  }
  return e?.reason || e?.shortMessage || lm("Noma'lum xatolik yuz berdi — birozdan keyin qayta urinib ko'ring");
}

const RPC        = 'https://rpc.ankr.com/arbitrum/e531710028d0852baae1e1de9993017d4025b2d30d21d0ac5f812150724416b5';
const RPC_BACKUP = 'https://arb1.arbitrum.io/rpc';

async function getReadProvider() {
  try {
    const p = new ethers.JsonRpcProvider(RPC, undefined, { batchMaxCount: 1 });
    await p.getBlockNumber();
    return p;
  } catch {
    return new ethers.JsonRpcProvider(RPC_BACKUP, undefined, { batchMaxCount: 1 });
  }
}

function withWalletTimeout(promise, ms, message) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(message || lm("Wallet javob bermadi"))), ms)),
  ]);
}
function withProgressToast(promise, toastId, stages) {
  const timers = stages.map(([ms, msg]) => setTimeout(() => toast.loading(lm(msg), { id: toastId }), ms));
  return promise.finally(() => timers.forEach(clearTimeout));
}
const WALLET_STAGES = [
  [8000, "MetaMask'da tasdiqlashni kuting..."],
  [20000, "Sekin tarmoq — MetaMask'ni oching va tasdiqlang"],
  [45000, "Hali kutilmoqda. MetaMask ilovasini qayta oching."],
];
const CHAIN_STAGES = [
  [10000, "Blockchain'da tasdiqlanmoqda..."],
  [40000, "Hali kutilmoqda — Arbitrum tarmog'i band bo'lishi mumkin"],
];

function fmt(raw, decimals, sigFigs = 4) {
  if (raw === null || raw === undefined) return '—';
  const num = parseFloat(ethers.formatUnits(raw, decimals));
  if (!isFinite(num)) return '—';
  if (num === 0) return '0';
  const abs = Math.abs(num);
  let str;
  if (abs >= 1) {
    str = num.toPrecision(sigFigs);
    if (str.includes('e')) str = num.toFixed(0);
  } else {
    const places = Math.min(Math.ceil(-Math.log10(abs)) + sigFigs, 18);
    str = num.toFixed(places);
  }
  // nollar faqat kasr qismidan olib tashlanadi (1000 → "1" bo'lib qolmasin)
  return str.includes('.') ? str.replace(/0+$/, '').replace(/\.$/, '') : str;
}

// MT5'dagi kabi to'liq vaqt oraliqlari to'plami. Binance API'ning
// standart belgilashlari bilan bir xil (m=daqiqa, h=soat, d=kun,
// w=hafta, M=oy).
const INTERVALS = [
  { value: '1m',  label: 'M1'  },
  { value: '5m',  label: 'M5'  },
  { value: '15m', label: 'M15' },
  { value: '30m', label: 'M30' },
  { value: '1h',  label: 'H1'  },
  { value: '4h',  label: 'H4'  },
  { value: '1d',  label: 'D1'  },
  { value: '1w',  label: 'W1'  },
  { value: '1M',  label: 'MN'  },
];

// Yopilish sanasi va tranzaksiya faqat voqealarda saqlanadi. RPC katta blok
// oralig'ini rad etgani uchun Blockscout indeksidan o'qiymiz; ishlamasa,
// tarix sanasiz ko'rsatiladi.
const LOGS_URL = `https://arbitrum.blockscout.com/api?module=logs&action=getLogs&address=${DEX_ADDRESS}&fromBlock=0&toBlock=latest`;

async function loadCloseEvents() {
  const out = {};
  try {
    const res = await fetch(LOGS_URL);
    const json = await res.json();
    for (const log of json.result || []) {
      let parsed = null;
      try { parsed = DEX_INTERFACE.parseLog({ topics: log.topics.filter(Boolean), data: log.data }); } catch { /* boshqa voqea */ }
      if (!parsed) continue;
      out[parsed.args.positionId.toString()] = { time: Number(log.timeStamp), txHash: log.transactionHash, args: parsed.args };
    }
  } catch (e) {
    console.error('load close events error:', e);
  }
  return out;
}

// Shamlar tarixi. Ba'zi tarmoqlarda api.binance.com ochilmaydi, shuning uchun
// avval Binance'ning faqat ochiq bozor ma'lumoti beradigan rasmiy manzili,
// keyin asosiy manzil. Sekin internet uchun: kamroq sham, uzunroq kutish va
// ikkinchi urinish.
const KLINE_HOSTS = ['https://data-api.binance.vision', 'https://api.binance.com'];

// Grafikda ko'rsatiladigan juftliklar: garov WBTC yoki WETH bo'lishi mumkin
const CHART_SYMBOLS = {
  BTC: { pair: 'BTCUSDC', token: TOKEN_WBTC, coll: 'WBTC', name: 'Bitcoin' },
  ETH: { pair: 'ETHUSDC', token: TOKEN_WETH, coll: 'WETH', name: 'Ethereum' },
};
const savedSymbol = () => {
  try { return localStorage.getItem('ns_chart_symbol') === 'ETH' ? 'ETH' : 'BTC'; } catch { return 'BTC'; }
};

async function fetchKlines(pair, interval) {
  let lastError;
  for (const host of [...KLINE_HOSTS, ...KLINE_HOSTS]) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(`${host}/api/v3/klines?symbol=${pair}&interval=${interval}&limit=500`, { signal: controller.signal });
      if (!res.ok) throw new Error(lm("Binance API xato: {0}", res.status));
      return await res.json();
    } catch (e) {
      lastError = e;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

// Grafikdagi vaqt — telefonning mahalliy vaqti bo'yicha (standart holatda UTC)
const two = (n) => String(n).padStart(2, '0');
function tickLabel(time, type) {
  const d = new Date(time * 1000);
  if (type === 0) return String(d.getFullYear());
  if (type === 1) return `${two(d.getMonth() + 1)}.${d.getFullYear()}`;
  if (type === 2) return `${two(d.getDate())}.${two(d.getMonth() + 1)}`;
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
}

function fmtTime(unixSeconds) {
  const d = new Date(Number(unixSeconds) * 1000);
  return `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}
const usd = (raw) => Number(ethers.formatUnits(raw, TOKEN_DECIMALS.USDC)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 }).replace(/,/g, ' ');

// MT5'dagi "Balans ........ 100.00" ko'rinishidagi qator
function AccountRow({ label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, padding: '3px 0', fontSize: 13 }}>
      <span style={{ fontWeight: 600 }}>{label}:</span>
      <span style={{ flex: 1, borderBottom: '1px dotted var(--text-muted)', opacity: 0.4 }} />
      <span className="mono" style={{ fontWeight: 700 }}>{value}</span>
    </div>
  );
}

export default function ListingMarketChart() {
  useLang(); // til almashganda qayta chizish
  const { account, signer, ensureCorrectChain, openWalletForRequest, refreshBalances } = useWeb3();

  const chartContainerRef = useRef(null);
  const fullscreenWrapperRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const candlesRef = useRef([]);
  const loadSeqRef = useRef(0); // eskirgan javoblarni tashlab yuborish uchun
  const maSeriesRef = useRef(null);
  const markersRef = useRef(null);
  // Har bir vaqt oralig'i (M1, H1, D1...) uchun ALOHIDA kattalashtirish
  // holatini saqlaydi — shunda bir taymfreymdan boshqasiga o'tib,
  // qaytib kelganda, oldin qanday kattalashtirgan bo'lsangiz, xuddi
  // o'sha holatda qoladi.
  const zoomStateByInterval = useRef({});
  const [isFullscreen, setIsFullscreen] = useState(false);

  // ── Chizish vositalari (vertikal, diagonal, gorizontal chiziqlar) ───
  // lightweight-charts'da bular tayyor holda yo'q, shuning uchun
  // grafik ustiga alohida <canvas> qatlami qo'yib, sichqoncha
  // koordinatalarini vaqt/narxga o'zimiz aylantiramiz.
  const overlayCanvasRef = useRef(null);
  const redrawOverlayRef = useRef(null);
  const [activeDrawTool, setActiveDrawTool] = useState(null); // null | 'vertical' | 'diagonal' | 'horizontal'
  const [drawings, setDrawings] = useState([]); // {id, type, time?, price?, time1?, price1?, time2?, price2?}
  const diagonalStartRef = useRef(null); // diagonal chizish paytida birinchi bosilgan nuqta
  const [awaitingSecondPoint, setAwaitingSecondPoint] = useState(false); // faqat ko'rsatkich matni uchun

  const [interval, setInterval_] = useState('1h');
  const [symbol, setSymbol] = useState(savedSymbol);
  const symbolRef = useRef(symbol); // loadChart eski qiymatni ushlab qolmasin
  const shownSymbolRef = useRef(symbol); // hozir ekrandagi shamlar qaysi juftlikniki
  const chartSymbol = CHART_SYMBOLS[symbol];
  const [chartLoading, setChartLoading] = useState(true);
  const [lastPrice, setLastPrice] = useState(null);
  const countdownRef = useRef(null);
  const [priceChange, setPriceChange] = useState(null);
  // WebSocket orqali real vaqtda kelayotgan narxlar uchun — foiz
  // o'zgarishini hisoblash bazasi (yuklangan ma'lumotlarning birinchi
  // shamining ochilish narxi) shu yerda saqlanadi, chunki har bir
  // "tick" da qayta hisoblash kerak, lekin bazaning o'zi o'zgarmaydi.
  const referenceOpenRef = useRef(null);
  const wsRef = useRef(null);

  const [positions, setPositions] = useState([]);
  const [positionsLoading, setPositionsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState('chart'); // 'chart' | 'trade' | 'history'
  const [showDrawTools, setShowDrawTools] = useState(false);
  const [showIntervals, setShowIntervals] = useState(false);
  const [showIndicators, setShowIndicators] = useState(false);
  const [indicators, setIndicators] = useState(() => {
    const defaults = { ma: true, period: 14, fractal: true, liqLine: true, liqText: true, tradeBar: true, timer: true };
    try { return { ...defaults, ...JSON.parse(localStorage.getItem('ns_chart_ind')) }; } catch { return defaults; }
  });
  const indicatorsRef = useRef(indicators);
  const [showWheel, setShowWheel] = useState(false);

  // ── Grafikni bir marta yaratish ─────────────────────────────────────
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#9ca3af',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(128,128,128,0.35)', style: 2 },
        horzLines: { color: 'rgba(128,128,128,0.35)', style: 2 },
      },
      // MT5 uslubidagi nishon chizig'i (crosshair) — sichqoncha turgan
      // joyda aniq narx va vaqtni ko'rsatadi, erkin harakatlanadi.
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { width: 1, color: 'rgba(255,255,255,0.4)', style: 3, labelBackgroundColor: '#4b5563' },
        horzLine: { width: 1, color: 'rgba(255,255,255,0.4)', style: 3, labelBackgroundColor: '#4b5563' },
      },
      localization: { timeFormatter: (time) => fmtTime(time) },
      timeScale: {
        tickMarkFormatter: tickLabel,
        borderColor: 'rgba(255,255,255,0.1)',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 2,       // o'ng tomonda bo'sh joy — yangi shamlar uchun
        barSpacing: 10,
        fixLeftEdge: false,   // chapga cheksiz surish mumkin
        lockVisibleTimeRangeOnResize: true,
      },
      rightPriceScale: {
        borderColor: 'rgba(255,255,255,0.1)',
        scaleMargins: { top: 0.08, bottom: 0.08 },
      },
      // MT5 kabi to'liq interaktivlik: sichqoncha g'ildiragi bilan zum,
      // ushlab surish (drag) bilan harakatlanish, ikki barmoq bilan
      // masshtablash (sensorli ekranlarda).
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: false, // MT5 kabi: barmoq bilan faqat chapga-o'ngga
      },
      handleScale: {
        mouseWheel: true,
        pinch: true,
        axisPressedMouseMove: { time: true, price: true },
        axisDoubleClickReset: { time: true, price: true }, // ikki marta bosish — asl holatga qaytarish
      },
      width: chartContainerRef.current.clientWidth,
      height: chartContainerRef.current.clientHeight,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderVisible: false,
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
    });

    chartRef.current = chart;
    // Grafikka bir marta bosish - aylana menyu (narx o'qiga bosilganda emas)
    chart.subscribeClick((param) => { if (param.point) setShowWheel(true); });
    maSeriesRef.current = chart.addSeries(LineSeries, {
      color: '#ff0000', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false,
    });
    markersRef.current = createSeriesMarkers(series, []);
    seriesRef.current = series;

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
        });
        // setTimeout bilan — chart o'z ichki o'lchamini yangilab
        // bo'lgach chizish, aks holda eski koordinatalar bo'yicha
        // chizilib qolishi mumkin.
        setTimeout(() => redrawOverlayRef.current?.(), 0);
      }
    };
    window.addEventListener('resize', handleResize);
    // Bo'lim almashganda (Grafik yashirin -> ko'rinadi) o'lchamni yangilash
    const observer = new ResizeObserver(() => {
      if (chartContainerRef.current?.clientWidth) handleResize();
    });
    observer.observe(chartContainerRef.current);
    // To'liq ekranga o'tish/chiqish ham o'lchamni o'zgartiradi, lekin
    // ba'zi brauzerlar buni oddiy "resize" hodisasi sifatida
    // yubormaydi — shuning uchun alohida tinglaymiz.
    document.addEventListener('fullscreenchange', handleResize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('fullscreenchange', handleResize);
      chart.remove();
    };
  }, []);

  // Chizilgan barcha elementlarni canvas'ga qayta chizadi — vaqt/narx
  // koordinatalarini HOZIRGI piksel koordinatalariga aylantirib
  // (grafik surilganda/kattalashtirilganda chiziqlar to'g'ri joyda
  // qolishi uchun har safar qayta hisoblanadi).
  const redrawOverlay = useCallback(() => {
    const canvas = overlayCanvasRef.current;
    const chart = chartRef.current;
    const series = seriesRef.current;
    if (!canvas || !chart || !series) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const timeScale = chart.timeScale();

    for (const d of drawings.filter((x) => x.symbol === symbol)) {
      ctx.strokeStyle = 'rgba(96,165,250,0.9)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash(d.type === 'diagonal' ? [] : [4, 4]);

      if (d.type === 'horizontal') {
        const y = series.priceToCoordinate(d.price);
        if (y === null) continue;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(96,165,250,0.9)';
        ctx.font = '11px sans-serif';
        ctx.fillText(d.price.toLocaleString(undefined, { maximumFractionDigits: 2 }), 4, y - 4);
      } else if (d.type === 'vertical') {
        const x = timeScale.timeToCoordinate(d.time);
        if (x === null) continue;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      } else if (d.type === 'diagonal') {
        const x1 = timeScale.timeToCoordinate(d.time1);
        const y1 = series.priceToCoordinate(d.price1);
        const x2 = timeScale.timeToCoordinate(d.time2);
        const y2 = series.priceToCoordinate(d.price2);
        if (x1 === null || y1 === null || x2 === null || y2 === null) continue;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
  }, [drawings, symbol]);

  useEffect(() => {
    redrawOverlayRef.current = redrawOverlay;
    redrawOverlay();
  }, [redrawOverlay]);

  // Grafik surilganda/kattalashtirilganda chiziqlarni qayta chizish
  // uchun obuna bo'lamiz — chart yaratilgandan keyin, bir marta.
  useEffect(() => {
    if (!chartRef.current) return;
    const chart = chartRef.current;
    const unsubscribe = () => {
      try { chart.timeScale().unsubscribeVisibleLogicalRangeChange(redrawOverlay); } catch { /* chart allaqachon yo'q qilingan bo'lishi mumkin */ }
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(redrawOverlay);
    return unsubscribe;
  }, [redrawOverlay, chartLoading]);

  // Canvas koordinatasini (piksel) vaqt/narxga aylantiradi.
  function pixelToTimePrice(clientX, clientY) {
    const canvas = overlayCanvasRef.current;
    const chart = chartRef.current;
    const series = seriesRef.current;
    if (!canvas || !chart || !series) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const time = chart.timeScale().coordinateToTime(x);
    const price = series.coordinateToPrice(y);
    if (time === null || price === null) return null;
    return { time, price };
  }

  function handleOverlayClick(e) {
    if (!activeDrawTool) return;
    const tp = pixelToTimePrice(e.clientX, e.clientY);
    if (!tp) return;

    if (activeDrawTool === 'horizontal') {
      setDrawings((prev) => [...prev, { id: Date.now(), type: 'horizontal', symbol, price: tp.price }]);
      setActiveDrawTool(null);
    } else if (activeDrawTool === 'vertical') {
      setDrawings((prev) => [...prev, { id: Date.now(), type: 'vertical', symbol, time: tp.time }]);
      setActiveDrawTool(null);
    } else if (activeDrawTool === 'diagonal') {
      if (!diagonalStartRef.current) {
        diagonalStartRef.current = tp;
        setAwaitingSecondPoint(true);
        toast.loading(lm("Tugash nuqtasini bosing..."), { id: 'diagonal-hint', duration: 4000 });
      } else {
        setDrawings((prev) => [...prev, {
          id: Date.now(),
          type: 'diagonal',
          symbol,
          time1: diagonalStartRef.current.time,
          price1: diagonalStartRef.current.price,
          time2: tp.time,
          price2: tp.price,
        }]);
        diagonalStartRef.current = null;
        setAwaitingSecondPoint(false);
        setActiveDrawTool(null);
        toast.dismiss('diagonal-hint');
      }
    }
  }

  function selectDrawTool(tool) {
    diagonalStartRef.current = null;
    setAwaitingSecondPoint(false);
    setActiveDrawTool((prev) => (prev === tool ? null : tool));
  }

  function clearDrawings() {
    setDrawings([]);
    diagonalStartRef.current = null;
    setAwaitingSecondPoint(false);
    setActiveDrawTool(null);
  }


  // Indikatorlarni joriy shamlardan qayta hisoblaydi
  const drawIndicators = useCallback(() => {
    const { ma, period, fractal } = indicatorsRef.current;
    maSeriesRef.current?.setData(ma ? movingAverage(candlesRef.current, period) : []);
    markersRef.current?.setMarkers(fractal ? fractals(candlesRef.current) : []);
  }, []);

  useEffect(() => {
    indicatorsRef.current = indicators;
    try { localStorage.setItem('ns_chart_ind', JSON.stringify(indicators)); } catch { /* xotira yopiq */ }
    drawIndicators();
  }, [indicators, drawIndicators]);

  const loadChart = useCallback(async (targetInterval) => {
    const iv = targetInterval || interval;
    const sym = symbolRef.current;
    const symbolSwitch = shownSymbolRef.current !== sym;
    shownSymbolRef.current = sym;
    const zoomKey = `${sym}-${iv}`;
    const isIntervalSwitch = symbolSwitch || (targetInterval !== undefined && targetInterval !== interval);

    // MUHIM: har bir yangilanishda (30 soniyalik avtomatik yangilanish
    // HAM shu yerga kiradi), foydalanuvchi HOZIR ko'rib turgan ko'rinish
    // oralig'ini saqlab qolamiz — faqat oraliq (M1/M5/...) almashtirilganda
    // emas. Aks holda, hatto shunchaki kutib turgan payt ham 30 soniyada
    // bir "asl holatga" qaytib ketaverardi.
    const rangeBeforeReload = chartRef.current?.timeScale().getVisibleLogicalRange();
    if (rangeBeforeReload && !isIntervalSwitch) {
      zoomStateByInterval.current[zoomKey] = rangeBeforeReload;
    }

    const seq = ++loadSeqRef.current;
    // Boshqa taymfreymga o'tilganda eski shamlar yangi nom ostida qolmasin
    if (isIntervalSwitch) {
      candlesRef.current = [];
      seriesRef.current?.setData([]);
      drawIndicators();
    }
    setChartLoading(true);
    try {
      const raw = await fetchKlines(CHART_SYMBOLS[sym].pair, iv);
      if (seq !== loadSeqRef.current) return; // bu orada yangi so'rov ketgan

      const candles = raw.map((k) => ({
        time: Math.floor(k[0] / 1000),
        open: parseFloat(k[1]),
        high: parseFloat(k[2]),
        low: parseFloat(k[3]),
        close: parseFloat(k[4]),
      }));

      if (seriesRef.current) seriesRef.current.setData(candles);
      candlesRef.current = candles;
      drawIndicators();

      // Shu ANIQ oraliq uchun saqlangan ko'rinish bormi (yoki hozirgina
      // yuqorida saqlangan bo'lsa) — tiklaymiz; bo'lmasa (birinchi marta
      // ko'rilyapti), butun ma'lumotga moslashtiramiz.
      const savedRange = zoomStateByInterval.current[zoomKey];
      if (savedRange) {
        chartRef.current?.timeScale().setVisibleLogicalRange(savedRange);
      } else {
        // MT5 kabi: yirik shamlar, ekran kengligiga qarab
        const shown = Math.max(30, Math.round((chartContainerRef.current?.clientWidth || 360) / 11));
        chartRef.current?.timeScale().setVisibleLogicalRange({ from: candles.length - shown, to: candles.length + 2 });
      }

      if (candles.length >= 2) {
        const last = candles[candles.length - 1];
        const prev = candles[0];
        setLastPrice(last.close);
        setPriceChange(((last.close - prev.open) / prev.open) * 100);
        referenceOpenRef.current = prev.open; // WebSocket tick'lari uchun baza
      }
    } catch (e) {
      console.error('chart data load error:', e);
      if (seq !== loadSeqRef.current) return;
      const reason = e.name === 'AbortError' ? lm("internet sekin") : e.message;
      toast.error(`${lm("Grafik ma'lumotini yuklashda xato")} (${reason})`, { id: 'chart-load' });
    } finally {
      if (seq === loadSeqRef.current) setChartLoading(false);
    }
  }, [interval]);

  const loadChartRef = useRef(loadChart);
  loadChartRef.current = loadChart;

  // Vaqt oralig'ini almashtirish: AVVAL joriy oraliqning kattalashtirish
  // holatini saqlab qolamiz, keyin yangi oraliqqa o'tamiz.
  const handleIntervalChange = useCallback((newInterval) => {
    if (chartRef.current) {
      const currentRange = chartRef.current.timeScale().getVisibleLogicalRange();
      if (currentRange) {
        zoomStateByInterval.current[`${symbolRef.current}-${interval}`] = currentRange;
      }
    }
    setInterval_(newInterval);
    loadChart(newInterval);
  }, [interval, loadChart]);

  const handleSymbolChange = (next) => {
    if (next === symbolRef.current) return;
    const range = chartRef.current?.timeScale().getVisibleLogicalRange();
    if (range) zoomStateByInterval.current[`${symbolRef.current}-${interval}`] = range;
    symbolRef.current = next;
    setSymbol(next);
    try { localStorage.setItem('ns_chart_symbol', next); } catch { /* xotira yopiq */ }
    setLastPrice(null);
    setPriceChange(null);
    referenceOpenRef.current = null;
    diagonalStartRef.current = null;
    setAwaitingSecondPoint(false);
    // Narx shkalasi qo'lda o'zgartirilgan bo'lsa, yangi juftlik ko'rinmay qoladi
    chartRef.current?.priceScale('right').applyOptions({ autoScale: true });
    loadChart(interval);
  };

  // Tarixiy ma'lumotni FAQAT bir marta, komponent birinchi ochilganda
  // (REST orqali) yuklaymiz — shundan keyin WebSocket o'zi davom
  // ettiradi. Bo'sh bog'liqlik ro'yxati ataylab — aks holda, oraliq
  // almashtirilganda (handleIntervalChange O'ZI alohida chaqirgani
  // uchun) ma'lumot ikki marta so'ralib qolardi.

  useEffect(() => {
    loadChart();
  }, []);

  // WebSocket ulanishi — har bir "tick"da (narx o'zgarganda) darhol
  // yangilaydi, so'rov yuborib turishni kutish shart emas. Vaqt oralig'i
  // (M1, H1...) o'zgarganda, eski ulanishni yopib, yangisini ochamiz.
  useEffect(() => {
    let reconnectTimer = null;
    let stopped = false;
    let lastMessageAt = 0;
    let polling = false;
    let attempt = 0;
    // Ayrim tarmoqlarda :9443 porti to'silgan, shuning uchun navbatma-navbat sinaymiz
    const streams = ['wss://data-stream.binance.vision', 'wss://stream.binance.com:9443'];

    const applyCandle = (candle) => {
      const list = candlesRef.current;
      const lastTime = list.length ? list[list.length - 1].time : 0;
      if (!list.length || candle.time < lastTime) return; // tarix hali yuklanmagan yoki eski sham
      seriesRef.current?.update(candle);
      if (candle.time === lastTime) list[list.length - 1] = candle; else list.push(candle);
      drawIndicators();
      setLastPrice(candle.close);
      if (referenceOpenRef.current) {
        setPriceChange(((candle.close - referenceOpenRef.current) / referenceOpenRef.current) * 100);
      }
    };
    const toCandle = (t, o, h, l, c) => ({
      time: Math.floor(t / 1000), open: parseFloat(o), high: parseFloat(h), low: parseFloat(l), close: parseFloat(c),
    });

    function connect() {
      const ws = new WebSocket(`${streams[attempt++ % streams.length]}/ws/${CHART_SYMBOLS[symbol].pair.toLowerCase()}@kline_${interval}`);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        if (wsRef.current !== ws) return;
        try {
          const k = JSON.parse(event.data).k;
          if (!k) return;
          lastMessageAt = Date.now();
          applyCandle(toCandle(k.t, k.o, k.h, k.l, k.c));
        } catch (e) {
          console.error('websocket message parse error:', e);
        }
      };

      ws.onerror = (e) => {
        console.error('websocket error:', e);
      };

      // Ulanish uzilib qolsa, 3 soniyadan keyin avtomatik qayta ulanadi.
      ws.onclose = () => {
        if (wsRef.current === ws) {
          reconnectTimer = setTimeout(connect, 3000);
        }
      };
    }

    connect();

    // Zaxira yo'l: jonli ulanishdan 5 soniya xabar kelmasa, narxni so'rab olamiz
    const pollTimer = window.setInterval(async () => {
      if (polling || document.hidden || Date.now() - lastMessageAt < 5000 || !candlesRef.current.length) return;
      polling = true;
      try {
        const res = await fetch(`${KLINE_HOSTS[0]}/api/v3/klines?symbol=${CHART_SYMBOLS[symbol].pair}&interval=${interval}&limit=10`);
        if (!res.ok) return;
        const rows = (await res.json()).map((k) => toCandle(k[0], k[1], k[2], k[3], k[4]));
        const list = candlesRef.current;
        if (stopped || !rows.length || !list.length) return;
        const lastTime = list[list.length - 1].time;
        if (rows[0].time > lastTime) loadChartRef.current?.(); // uzoq uzilish - hammasini qayta yuklaymiz
        else rows.forEach(applyCandle);
      } catch (e) {
        console.error('price poll error:', e);
      } finally {
        polling = false;
      }
    }, 2000);

    return () => {
      stopped = true;
      window.clearInterval(pollTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        const ws = wsRef.current;
        wsRef.current = null; // onclose'ning qayta ulanishiga to'sqinlik qilish uchun
        ws.close();
      }
    };
  }, [interval, symbol]);

  // ── Pozitsiyalarni yuklash ───────────────────────────────────────────
  const loadPositions = useCallback(async () => {
    if (!account) { setPositions([]); setHistory([]); setPositionsLoading(false); return; }
    setPositionsLoading(true);
    try {
      const provider = await getReadProvider();
      const dex = new ethers.Contract(DEX_ADDRESS, DEX_ABI, provider);

      const fetchSide = async (role, totalFn, listFn) => {
        const total = await dex[totalFn](account);
        if (total === 0n) return [];
        const [rows, ids] = await dex[listFn](account, 0, total);
        return rows.map((p, i) => ({
          role,
          id: ids[i],
          priceUSDC: p.priceUSDC,
          dueDate: p.dueDate,
          collateralTokenId: Number(p.collateralTokenId),
          collateralAmount: p.collateralAmount,
          status: Number(p.status),
        }));
      };
      const [bought, sold] = await Promise.all([
        fetchSide('buyer', 'totalPositionsByBuyer', 'getPositionsByBuyer'),
        fetchSide('seller', 'totalPositionsBySeller', 'getPositionsBySeller'),
      ]);
      const newestFirst = (a, b) => Number(b.id - a.id);

      const open = await Promise.all(
        bought.filter((p) => p.status === 0).map(async (p) => {
          const safe = async (fn) => { try { return await dex[fn](p.id); } catch { return null; } };
          const [value, floor, liqPrice, threshold] = await Promise.all([safe('currentValue'), safe('requiredFloor'), safe('liquidationPrice'), safe('liquidationThreshold')]);
          return { ...p, value, floor, liqPrice, threshold };
        })
      );
      setPositions(open.sort(newestFirst));

      const closed = [...bought, ...sold].filter((p) => p.status !== 0).sort(newestFirst);
      const events = closed.length ? await loadCloseEvents() : {};
      setHistory(closed.map((p) => ({ ...p, event: events[p.id.toString()] })));
    } catch (e) {
      console.error('load positions error:', e);
    } finally {
      setPositionsLoading(false);
    }
  }, [account]);

  useEffect(() => {
    loadPositions();
    const id = setInterval(loadPositions, 30000);
    return () => clearInterval(id);
  }, [loadPositions]);

  // To'liq ekran holatini brauzerning o'zi bilan sinxronlab turadi
  // (masalan foydalanuvchi Esc bosib chiqib ketsa ham, tugma holati
  // to'g'ri yangilanadi).
  // MT5 kabi: narx yorlig'i ostida joriy sham yopilishiga qolgan vaqt
  useEffect(() => {
    const seconds = { '1m': 60, '5m': 300, '15m': 900, '30m': 1800, '1h': 3600, '4h': 14400, '1d': 86400, '1w': 604800 }[interval];
    const tick = () => {
      const el = countdownRef.current;
      const last = candlesRef.current[candlesRef.current.length - 1];
      const y = last ? seriesRef.current?.priceToCoordinate(last.close) : null;
      if (!el) return;
      const left = last && seconds ? last.time + seconds - Math.floor(Date.now() / 1000) : -1;
      if (indicatorsRef.current.timer === false || y === null || y === undefined || left < 0 || left >= 86400) { el.style.display = 'none'; return; }
      const two = (n) => String(n).padStart(2, '0');
      const h = Math.floor(left / 3600);
      el.textContent = (h ? `${h}:` : '') + `${two(Math.floor((left % 3600) / 60))}:${two(left % 60)}`;
      el.style.width = `${chartRef.current?.priceScale('right').width() || 60}px`;
      el.style.top = `${y + 10}px`;
      el.style.display = 'block';
    };
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [interval]);

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    const series = seriesRef.current;
    if (!series) return undefined;
    const lines = positions
      .filter((p) => indicators.liqLine && p.collateralTokenId === chartSymbol.token && p.liqPrice)
      .map((p) => series.createPriceLine({
        price: Number(ethers.formatUnits(p.liqPrice, TOKEN_DECIMALS.USDC)),
        color: '#f59e0b',
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: `#${p.id.toString()} LIQ`,
      }));
    return () => lines.forEach((line) => { try { series.removePriceLine(line); } catch { /* grafik yopilgan */ } });
  }, [positions, indicators.liqLine, chartSymbol]);

  const toggleFullscreen = useCallback(() => {
    if (!fullscreenWrapperRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      fullscreenWrapperRef.current.requestFullscreen().catch((e) => {
        console.error('fullscreen error:', e);
        toast.error(lm("To'liq ekran rejimi qo'llab-quvvatlanmaydi"));
      });
    }
  }, []);

  function reportTxError(e, tid) {
    console.error('chart swap action error:', e);
    toast.error(translateContractError(e), { id: tid });
  }

  // swapCollateral endi yagona funksiya — WBTC/WETH/USDC oralig'idagi
  // barcha yo'nalishlar (shu jumladan USDC'ga qaytarish) shu orqali,
  // targetTokenId bilan.
  const handleSwapCollateral = async (position, targetTokenId) => {
    setActionLoading(position.id.toString() + '-swapcoll');
    const tid = toast.loading(lm("Garov svop qilinmoqda..."));
    try {
      await ensureCorrectChain();
      const dex = new ethers.Contract(DEX_ADDRESS, DEX_ABI, signer);
      const minOut = await swapMinOut(DEX_ADDRESS, signer, position.id, targetTokenId);
      openWalletForRequest();
      const tx = await withProgressToast(
        withWalletTimeout(dex.swapCollateral(position.id, targetTokenId, minOut), 90000, lm("MetaMask ochilmadi yoki wallet javob bermadi")),
        tid, WALLET_STAGES
      );
      await withProgressToast(withWalletTimeout(tx.wait(), 180000, lm("Tranzaksiya juda uzoq tasdiqlanmoqda")), tid, CHAIN_STAGES);

      toast.success(lm("Garov {0}'ga aylantirildi!", tokenSymbolFor(targetTokenId)), { id: tid });
      saveLocalTxHistory({
        type: 'listingMarketSwapCollateral',
        label: lm("ListingMarket: Garov {0}'ga aylantirildi", tokenSymbolFor(targetTokenId)),
        listingId: position.id.toString(),
        txHash: tx.hash,
        status: 'success',
        account,
      });
      loadPositions();
    } catch (e) {
      reportTxError(e, tid);
    } finally {
      setActionLoading(null);
    }
  };

  // MT5'dagi "Savdo" bo'limidagi hisob qatorlari — faqat ochiq xarid pozitsiyalaridan
  const valued = positions.every((p) => p.value !== null && p.floor !== null);
  const equity = positions.reduce((sum, p) => sum + (p.value ?? 0n), 0n);
  const debt = positions.reduce((sum, p) => sum + p.priceUSDC, 0n);
  const free = positions.reduce((sum, p) => sum + (p.value !== null && p.floor !== null && p.value > p.floor ? p.value - p.floor : 0n), 0n);
  const level = debt > 0n ? Number((equity * 10000n) / debt) / 100 : null;

  // SELL: garovdagi WBTC'ni USDC'ga, BUY: USDC'ni WBTC'ga almashtirish joyini ochadi.
  // Svop o'zi bajarilmaydi - foydalanuvchi tugmani bosib, hamyonda tasdiqlaydi.
  const openSwap = (fromToken) => {
    if (!account) { toast.error(lm("Avval hamyonni ulang")); return; }
    setTab('trade');
    const match = positions.find((p) => p.collateralTokenId === fromToken);
    if (match) { setExpandedId(match.id.toString()); return; }
    if (!positionsLoading) {
      toast(fromToken !== TOKEN_USDC
        ? lm("{0} garovli ochiq pozitsiya yo'q", chartSymbol.coll)
        : lm("USDC garovli ochiq pozitsiya yo'q. Avval SELL orqali garovni USDC'ga aylantiring."), { duration: 6000 });
    }
  };

  const toolBtn = (active) => `btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`;
  const compact = { padding: '4px 8px', minWidth: 0 };
  const muted = { fontSize: 12, color: 'var(--text-muted)' };
  const emptyBox = { textAlign: 'center', padding: 24, ...muted };
  const rowStyle = { padding: '10px 2px', borderBottom: '1px solid rgba(128,128,128,0.2)' };

  return (
    <div className="mt5-page">
      <div
        ref={fullscreenWrapperRef}
        style={{ display: tab === 'chart' ? 'flex' : 'none', flex: 1, minHeight: 0, flexDirection: 'column', background: isFullscreen ? 'var(--bg-primary, #0a0a0f)' : undefined, padding: isFullscreen ? 8 : 0 }}
      >
        <div className="mt5-bar">
          <button className="mt5-icon mobile-only" onClick={() => window.dispatchEvent(new Event('ns-open-menu'))} title="Menu"><Menu size={22} /></button>
          {Object.keys(CHART_SYMBOLS).map((key) => (
            <button key={key} className={`btn btn-sm ${symbol === key ? 'btn-primary' : 'btn-outline'}`} style={{ padding: '4px 10px', minWidth: 0, marginRight: 4 }} onClick={() => handleSymbolChange(key)}>
              {key}
            </button>
          ))}
          <div style={{ flex: 1 }} />
          <button className="mt5-icon" style={showDrawTools ? { color: 'var(--accent-bright)' } : undefined} onClick={() => { setShowDrawTools((v) => !v); setActiveDrawTool(null); }} title={lm("Chizish:")}><Pencil size={20} /></button>
          <button className="mt5-icon" style={showIndicators ? { color: 'var(--accent-bright)' } : undefined} onClick={() => setShowIndicators((v) => !v)} title={lm("Indikatorlar")}><Activity size={20} /></button>
          <button className="mt5-icon" style={{ fontWeight: 700, fontSize: 16 }} onClick={() => setShowIntervals((v) => !v)}>
            {INTERVALS.find((iv) => iv.value === interval)?.label}
          </button>
          <button className="mt5-icon" onClick={() => chartRef.current?.timeScale().scrollToRealTime()} title={lm("Ko'rinishni asl holatga qaytarish")}><MoveHorizontal size={20} /></button>
          <button className="mt5-icon desktop-only" onClick={toggleFullscreen} title={isFullscreen ? lm("To'liq ekrandan chiqish") : lm("To'liq ekran")}>
            {isFullscreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
          </button>
          <button className="mt5-icon" onClick={() => { loadChart(); loadPositions(); }} disabled={chartLoading} title={lm("Yangilash")}><RefreshCw size={20} className={chartLoading ? 'spin' : ''} /></button>
        </div>

        {showIntervals && (
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 4px 8px', overflowX: 'auto' }}>
            {INTERVALS.map((iv) => (
              <button
                key={iv.value}
                onClick={() => { handleIntervalChange(iv.value); setShowIntervals(false); }}
                style={{ background: interval === iv.value ? 'var(--accent)' : 'transparent', color: interval === iv.value ? '#fff' : 'var(--text-muted)', border: 0, borderRadius: 4, padding: '5px 7px', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
              >
                {iv.label}
              </button>
            ))}
          </div>
        )}

        {showIndicators && (
          <div style={{ display: 'flex', gap: 6, padding: '2px 8px 8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button className={toolBtn(indicators.ma)} onClick={() => setIndicators((v) => ({ ...v, ma: !v.ma }))}>Moving Average</button>
            {indicators.ma && [10, 14, 20, 50].map((n) => (
              <button key={n} style={compact} className={toolBtn(indicators.period === n)} onClick={() => setIndicators((v) => ({ ...v, period: n }))}>{n}</button>
            ))}
            <button className={toolBtn(indicators.fractal)} onClick={() => setIndicators((v) => ({ ...v, fractal: !v.fractal }))}>{lm("Fraktal")}</button>
            <div style={{ width: '100%', fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{lm("Grafikdagi belgilar")}</div>
            {[['liqLine', lm("LIQ chizig'i")], ['liqText', lm("LIQ yozuvi")], ['tradeBar', 'SELL / BUY'], ['timer', lm("Sham taymeri")]].map(([key, label]) => (
              <button key={key} className={toolBtn(indicators[key])} onClick={() => setIndicators((v) => ({ ...v, [key]: !v[key] }))}>{label}</button>
            ))}
          </div>
        )}

        {showDrawTools && (
          <div style={{ display: 'flex', gap: 4, marginBottom: 4, alignItems: 'center', flexWrap: 'wrap' }}>
            <button className={toolBtn(activeDrawTool === 'vertical')} onClick={() => selectDrawTool('vertical')} title={lm("Vertikal chiziq")}><MoveVertical size={14} /></button>
            <button className={toolBtn(activeDrawTool === 'diagonal')} onClick={() => selectDrawTool('diagonal')} title={lm("Diagonal (trend) chiziq")}><TrendingUp size={14} /></button>
            <button className={toolBtn(activeDrawTool === 'horizontal')} onClick={() => selectDrawTool('horizontal')} title={lm("Gorizontal chiziq (narx darajasi)")}><MoveHorizontal size={14} /></button>
            {drawings.length > 0 && (
              <button className="btn btn-outline btn-sm" onClick={clearDrawings} title={lm("Barcha chiziqlarni tozalash")}><Eraser size={14} /></button>
            )}
            {activeDrawTool && (
              <span style={muted}>
                {activeDrawTool === 'diagonal' && awaitingSecondPoint ? lm("Ikkinchi (tugash) nuqtani bosing") : lm("Chiziq chizish uchun grafikda bosing")}
              </span>
            )}
          </div>
        )}

        {indicators.tradeBar && (
        <div className="mt5-trade">
          <button className="mt5-sell" onClick={() => openSwap(chartSymbol.token)}>
            <small>SELL</small>{lastPrice ? lastPrice.toFixed(2) : '—'}
          </button>
          <span>{chartSymbol.coll}</span>
          <button className="mt5-buy" onClick={() => openSwap(TOKEN_USDC)}>
            <small>BUY</small>{lastPrice ? lastPrice.toFixed(2) : '—'}
          </button>
        </div>
        )}

        <div style={{ position: 'relative', width: '100%', flex: 1, minHeight: 0, touchAction: 'none', overscrollBehavior: 'none' }}>
          <div ref={chartContainerRef} style={{ width: '100%', height: '100%' }} />
          <div style={{ position: 'absolute', top: 6, left: 8, zIndex: 3, pointerEvents: 'none', fontSize: 14, color: 'var(--text-primary)' }}>
            <b style={{ color: '#3b82f6' }}>{chartSymbol.pair}</b> {INTERVALS.find((iv) => iv.value === interval)?.label}
            <div style={{ fontSize: 13 }}>{chartSymbol.name} vs USD Coin</div>
            {indicators.liqText && positions.filter((q) => q.collateralTokenId === chartSymbol.token && q.liqPrice).map((q) => (
              <div key={q.id.toString()} style={{ fontSize: 12, color: '#f59e0b' }}>
                #{q.id.toString()} LIQ {Number(ethers.formatUnits(q.liqPrice, TOKEN_DECIMALS.USDC)).toFixed(2)}
              </div>
            ))}
          </div>
          <div ref={countdownRef} className="mt5-countdown" />
          {showWheel && (
            <ChartWheel
              onClose={() => setShowWheel(false)}
              items={[
                // M1 chap-tepadan boshlab soat yo'nalishida, MT5'dagi kabi
                ...INTERVALS.map((iv, i) => ({
                  key: iv.value, label: iv.label, angle: -52 + i * 26, active: interval === iv.value,
                  onClick: () => { handleIntervalChange(iv.value); setShowWheel(false); },
                })),
                { key: 'ind', icon: Activity, title: lm("Indikatorlar"), angle: 191, onClick: () => { setShowIndicators(true); setShowWheel(false); } },
                { key: 'draw', icon: Pencil, title: lm("Chizish:"), angle: 222, onClick: () => { setShowDrawTools(true); setShowWheel(false); } },
                { key: 'now', icon: MoveHorizontal, title: lm("Ko'rinishni asl holatga qaytarish"), angle: 253, onClick: () => { chartRef.current?.timeScale().scrollToRealTime(); setShowWheel(false); } },
                { key: 'reload', icon: RefreshCw, title: lm("Yangilash"), angle: 282, onClick: () => { loadChart(); loadPositions(); setShowWheel(false); } },
              ]}
            />
          )}
          <canvas
            ref={overlayCanvasRef}
            onClick={handleOverlayClick}
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', cursor: activeDrawTool ? 'crosshair' : 'default', pointerEvents: activeDrawTool ? 'auto' : 'none' }}
          />
        </div>
      </div>

      {tab !== 'chart' && (
        <div style={{ flex: 1, minHeight: 0, overflow: 'auto', overscrollBehavior: 'contain', padding: '10px 14px' }}>
      {!account && (
        <div style={emptyBox}>
          {lm("Pozitsiyalaringizni ko'rish uchun hamyonni ulang")}
          <div style={{ marginTop: 12 }}>
            <button className="btn btn-primary" onClick={() => window.dispatchEvent(new Event('ns-open-wallet'))}>{lm("Hamyonni ulash")}</button>
          </div>
        </div>
      )}

      {account && tab === 'trade' && (
        <>
          <AccountRow label={lm("Mablag'")} value={valued ? usd(equity) : '—'} />
          <AccountRow label={lm("Qarz")} value={usd(debt)} />
          <AccountRow label={lm("Farq")} value={valued ? `${equity < debt ? '-' : ''}${usd(equity < debt ? debt - equity : equity - debt)}` : '—'} />
          <AccountRow label={lm("Ortiqcha garov")} value={valued ? usd(free) : '—'} />
          <AccountRow label={lm("Garov darajasi")} value={valued && level !== null ? `${level.toFixed(2)}%` : '—'} />

          {positionsLoading && positions.length === 0 && <div style={emptyBox}>{lm("Yuklanmoqda...")}</div>}
          {!positionsLoading && positions.length === 0 && <div style={emptyBox}>{lm("Ochiq pozitsiyalaringiz yo'q.")}</div>}

          {positions.map((p) => {
            const idStr = p.id.toString();
            const isExpanded = expandedId === idStr;
            const collSymbol = tokenSymbolFor(p.collateralTokenId);
            const busy = actionLoading === idStr + '-swapcoll';
            const diff = p.value === null ? null : p.value - p.priceUSDC;
            return (
              <div key={idStr} style={rowStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', gap: 8 }} onClick={() => setExpandedId(isExpanded ? null : idStr)}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>#{idStr} <span style={{ color: 'var(--accent-bright)' }}>{fmt(p.collateralAmount, tokenDecimalsFor(p.collateralTokenId))} {collSymbol}</span></div>
                    <div style={muted}>{lm("Qarz:")} {usd(p.priceUSDC)} → {p.value === null ? '—' : usd(p.value)}</div>
                    {p.collateralTokenId !== TOKEN_USDC && p.threshold !== null && (
                      <div style={{ fontSize: 12, color: '#f59e0b', fontWeight: 600 }}>
                        {lm("Likvidatsiya: mablag' {0} bo'lganda", usd(p.threshold))}
                        {p.liqPrice ? ` (${p.collateralTokenId === TOKEN_WETH ? 'ETH' : 'BTC'} ≈ ${usd(p.liqPrice)})` : ''}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {diff !== null && (
                      <span className="mono" style={{ fontWeight: 700, color: diff >= 0n ? 'var(--success)' : 'var(--danger)' }}>
                        {diff >= 0n ? '' : '-'}{usd(diff >= 0n ? diff : -diff)}
                      </span>
                    )}
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </div>

                {isExpanded && (
                  <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={muted}>
                      {lm("Muddat:")} {fmtTime(p.dueDate)}
                      {p.liqPrice ? <> · {lm("Likvidatsiya narxi:")} {usd(p.liqPrice)}</> : null}
                    </div>
                    {p.collateralTokenId === TOKEN_USDC ? (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-outline btn-sm" style={{ flex: 1, color: 'var(--text-primary)' }} disabled={busy} onClick={() => handleSwapCollateral(p, TOKEN_WBTC)}>USDC → WBTC</button>
                        <button className="btn btn-outline btn-sm" style={{ flex: 1, color: 'var(--text-primary)' }} disabled={busy} onClick={() => handleSwapCollateral(p, TOKEN_WETH)}>USDC → WETH</button>
                      </div>
                    ) : (
                      <button className="btn btn-outline btn-sm" style={{ color: 'var(--text-primary)' }} disabled={busy} onClick={() => handleSwapCollateral(p, TOKEN_USDC)}>
                        <ArrowRightLeft size={14} /> {collSymbol} → USDC
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <p style={{ ...muted, marginTop: 10 }}>
            {lm("Garov qo'shish, olib qo'yish, to'lash yoki likvidatsiya — \"ListingMarket - Pozitsiyalarim\" sahifasida. Bu yerda faqat svop amallari mavjud.")}
          </p>
        </>
      )}

      {account && tab === 'history' && (
        <>
          {positionsLoading && history.length === 0 && <div style={emptyBox}>{lm("Yuklanmoqda...")}</div>}
          {!positionsLoading && history.length === 0 && <div style={emptyBox}>{lm("Yopilgan bitimlar yo'q.")}</div>}
          {history.map((h) => {
            const liquidated = h.status === 2;
            const args = h.event?.args;
            const got = liquidated && args ? (h.role === 'buyer' ? args.returnedToBuyer : args.paidToSeller) : null;
            return (
              <div key={`${h.role}-${h.id.toString()}`} style={{ ...rowStyle, display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    #{h.id.toString()} <span style={{ color: 'var(--accent-bright)' }}>{h.role === 'buyer' ? lm("Xarid") : lm("Sotuv")}</span>
                  </div>
                  <div style={muted}>
                    {h.event ? (
                      <a href={`https://arbiscan.io/tx/${h.event.txHash}`} target="_blank" rel="noreferrer" style={{ color: 'inherit' }}>{fmtTime(h.event.time)} ↗</a>
                    ) : `${lm("Muddat:")} ${fmtTime(h.dueDate)}`}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, color: liquidated ? 'var(--danger)' : 'var(--success)' }}>{liquidated ? lm("Likvidatsiya") : lm("To'langan")}</div>
                  <div className="mono" style={muted}>
                    {lm("Qarz:")} {usd(h.priceUSDC)}
                    {got !== null && <><br />{lm("Sizga:")} {fmt(got, tokenDecimalsFor(h.collateralTokenId))} {tokenSymbolFor(h.collateralTokenId)}</>}
                  </div>
                </div>
              </div>
            );
          })}
        </>
      )}
        </div>
      )}

      <div className="mt5-tabs">
        {[
          ['chart', lm("Grafik"), CandlestickChart],
          ['trade', account && positions.length && valued ? `${equity < debt ? '-' : ''}${usd(equity < debt ? debt - equity : equity - debt)}` : lm("Savdo"), ArrowUpDown],
          ['history', lm("Tarix"), History],
        ].map(([key, label, Icon]) => (
          <button key={key} onClick={() => setTab(key)} style={{ color: tab === key ? '#3b82f6' : 'var(--text-secondary)' }}>
            <Icon size={22} />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
