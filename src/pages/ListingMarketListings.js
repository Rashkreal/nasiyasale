import { useLang } from '../hooks/useLang';
import { lm } from '../i18nLM';
import BufferSelect from '../components/BufferSelect';
import React, { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import toast from 'react-hot-toast';
import { useWeb3 } from '../hooks/useWeb3';
import { TOKEN_ADDRESSES, TOKEN_DECIMALS, ERC20_ABI } from '../abi/contract';
import { saveLocalTxHistory } from '../utils/localTxHistory';
import { loadApproveMultiplier } from './Settings';
import { Tag, ShoppingCart, RefreshCw, X } from 'lucide-react';
import LiqInfo from '../components/LiqInfo';

// ══════════════════════════════════════════════════════════════════════
//  E'lonlarni ko'rish + tasdiqlash — ListingMarket.js (e'lon joylash)
//  bilan bir xil sahifa oilasi. Har bir sahifa o'zining manzil/ABI/
//  yordamchi funksiyalarini o'zida saqlaydi.
//
//  Checkpoint oracle yo'q — WBTC narxi Chainlink orqali doim, darhol
//  mavjud, shuning uchun bu sahifada "narxni yangilash" degan tugma yoki
//  oracle holatini kutish umuman yo'q (avvalgi DUR-asosli versiyadan
//  farqli o'laroq).
//
//  GAROV ENDI WBTC'DA: previewGarov() va BuyOffer.garov endi WBTC
//  miqdorini qaytaradi (avval USDC edi). Pozitsiya ochish komissiyasi
//  (0.3%) ham endi WBTC'da — approveListing (xaridor to'laydi) va
//  fulfillBuyOffer (bajaruvchi sotuvchi to'laydi) ikkalasi ham narxning
//  USD qiymatidan hisoblanib, joriy Chainlink narxi orqali WBTC'ga
//  aylantiriladi (_chargeOpenFee). Shu sababli bu sahifadagi barcha
//  garov/komissiya hisob-kitoblari WBTC'da.
// ══════════════════════════════════════════════════════════════════════

const DEX_ADDRESS = '0x554b8dCF5Eb73fa7d0811e803296223DfACEDa91';

const DEX_ABI = [
  'function getPendingListings(uint256 offset, uint256 limit) external view returns (tuple(address seller, uint256 wbtcAmount, uint256 priceUSDC, uint256 wbtcAmountRemaining, uint256 paymentPeriodDays, uint8 status)[] result, uint256[] ids)',
  'function getPendingBuyOffers(uint256 offset, uint256 limit) external view returns (tuple(address buyer, uint256 wbtcAmount, uint256 priceUSDC, uint256 paymentPeriodDays, uint256 garov, uint256 wbtcAmountRemaining, uint8 status, uint16 bufferBps)[] result, uint256[] ids)',
  'function totalPendingListings() external view returns (uint256)',
  'function totalPendingBuyOffers() external view returns (uint256)',
  'function previewGarov(uint256 listingId, uint256 wbtcAmountToTake, uint16 bufferBps) external view returns (uint256)',
  'function approveListing(uint256 listingId, uint256 wbtcAmountToTake, uint16 bufferBps) external returns (uint256 positionId)',
  'function fulfillBuyOffer(uint256 offerId, uint256 wbtcAmountToFulfill) external returns (uint256 positionId)',
  'function cancelListing(uint256 listingId) external',
  'function cancelBuyOffer(uint256 offerId) external',
  'function PROTOCOL_FEE_BPS() external view returns (uint16)',
  'function MIN_PARTIAL_FILL_USDC() external view returns (uint256)',
  'function getTokenPriceUSDC(uint8 tokenId) external view returns (uint256)',
  // Kontraktning BARCHA maxsus xatolari
  'error BadChainlinkPrice()',
  'error BadListingParams()',
  'error BadPeriod()',
  'error BadTokenId()',
  'error BelowMinimumFill(uint256 fillValue, uint256 minimumRequired)',
  'error BelowRequiredFloor(uint256 remainingValue, uint256 requiredValue)',
  'error CannotApproveOwnListing()',
  'error ChainlinkPriceUnderflow()',
  'error ExceedsRemainingAmount(uint256 requested, uint256 remaining)',
  'error InsufficientCollateral()',
  'error ListingNotPending()',
  'error NoPriceAvailable()',
  'error NotBuyer()',
  'error NotLiquidatable()',
  'error NotSeller()',
  'error PositionNotFound()',
  'error PositionNotOpen()',
  'error BadBuffer()',
  'error CollateralBelowDebt(uint256 usdcAvailable, uint256 owed)',
  'error NotEnoughGas()',
  'error PositionWouldBeLiquidatable()',
  'error PriceTooHigh(uint256 narx, uint256 maxAllowed)',
  'error ReentrancyGuardReentrantCall()',
  'error SafeERC20FailedOperation(address token)',
  'error SameToken()',
  'error SequencerDown()',
  'error SequencerFeedDead()',
  'error SequencerGracePeriod()',
  'error StaleChainlinkPrice()',
  'error StaleChainlinkRound()',
  'error SwapWouldLeaveLiquidatable()',
  'error TooLittleReceived(uint256 minOut, uint256 actualOut)',
  'error ZeroAmount()',
  'error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)',
  'error ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed)',
];

const ERROR_MESSAGES = {
  CannotApproveOwnListing: "O'zingiz joylagan e'lon/taklifni o'zingiz bajara olmaysiz — buni faqat boshqa hamyon amalga oshirishi mumkin",
  BelowMinimumFill: "Bu miqdor juda kichik — qisman olishda minimal chegaradan yuqori bo'lishi kerak (yoki qolganning hammasini oling)",
  ExceedsRemainingAmount: "So'ralgan miqdor mavjud qoldiqdan ko'p",
  ListingNotPending: "Bu e'lon/taklif allaqachon tasdiqlangan yoki bekor qilingan",
  PriceTooHigh: "Narx tannarxdan +10%dan oshib ketgan",
  BadListingParams: "Miqdor yoki narx noto'g'ri kiritilgan",
  BadPeriod: "To'lov muddati 1-30 kun oralig'ida bo'lishi kerak",
  InsufficientCollateral: "Garov yetarli emas",
  BelowRequiredFloor: "Bu miqdorni olib qo'yish pozitsiyani xavfli holatga tashlaydi",
  SwapWouldLeaveLiquidatable: "Bu svop pozitsiyani darhol likvidatsiyaga tashlab yuboradi — avval garov qo'shing",
  PositionWouldBeLiquidatable: "Narx o'zgargani sababli bu pozitsiya ochilgan zahoti likvidatsiya chegarasida bo'lar edi — birozdan keyin qayta urinib ko'ring",
  SameToken: "Garov allaqachon shu tokenda",
  PositionNotFound: "Bunday pozitsiya topilmadi",
  PositionNotOpen: "Bu pozitsiya endi ochiq emas",
  BadBuffer: "Garov zaxirasi 4% dan 20% gacha bo'lishi kerak",
  CollateralBelowDebt: "Garov qarzni to'liq qoplamaydi — hamyondagi USDC bilan to'lang",
  NotEnoughGas: "Gaz limiti yetarli emas — qayta urinib ko'ring",
  NotBuyer: "Bu amalni faqat pozitsiya xaridori bajara oladi",
  NotSeller: "Bu amalni faqat e'lon egasi bajara oladi",
  NotLiquidatable: "Bu pozitsiya hali likvidatsiya qilinishi mumkin emas",
  ZeroAmount: "Miqdor 0 bo'lishi mumkin emas",
  BadTokenId: "Noto'g'ri token tanlandi",
  SequencerDown: "Arbitrum sequencer vaqtincha ishlamayapti — birozdan keyin urinib ko'ring",
  SequencerGracePeriod: "Sequencer yaqinda tiklandi — bir necha daqiqa kutish kerak",
  SequencerFeedDead: "Sequencer holatini tekshirib bo'lmadi",
  BadChainlinkPrice: "Narx manbasidan noto'g'ri ma'lumot keldi",
  StaleChainlinkPrice: "Narx manbasi eskirgan — birozdan keyin qayta urinib ko'ring",
  StaleChainlinkRound: "Narx manbasi to'liq yangilanmagan",
  ChainlinkPriceUnderflow: "Narx hisoblashda xato",
  NoPriceAvailable: "Hech qanday narx manbai topilmadi",
  NotPoolManager: "Ruxsatsiz chaqiruv",
  TooLittleReceived: "Svop natijasi kutilgandan kam — slippage juda yuqori",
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
      // WBTC/USDC kontraktlari xatoni oddiy matn bilan qaytaradi
      if (parsed?.name === 'Error') {
        const reason = String(parsed.args[0]);
        if (reason.includes('exceeds balance')) return lm("Hamyonda token yetarli emas");
        if (reason.includes('allowance')) return lm("Ruxsat yetarli emas — qayta urinib ko'ring (approve avtomatik so'raladi)");
        return lm("Kontrakt xatosi: {0}", reason);
      }
      if (parsed?.name === 'ERC20InsufficientBalance') {
        const balance = ethers.formatUnits(parsed.args.balance, TOKEN_DECIMALS.WBTC);
        const needed = ethers.formatUnits(parsed.args.needed, TOKEN_DECIMALS.WBTC);
        return lm("WBTC yetarli emas — sizda {0}, kerak {1}", balance, needed);
      }
      if (parsed?.name === 'ERC20InsufficientAllowance') {
        return lm("Ruxsat yetarli emas — qayta urinib ko'ring (approve avtomatik so'raladi)");
      }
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

async function ensureDexApproval(tokenKey, signer, account, amountRaw, openWalletForRequest) {
  const token = new ethers.Contract(TOKEN_ADDRESSES[tokenKey], ERC20_ABI, signer);
  const allowance = await token.allowance(account, DEX_ADDRESS);
  if (allowance >= amountRaw) return true;

  const tid = toast.loading(lm("{0} uchun ruxsat so'ralmoqda...", tokenKey));
  try {
    const mult = loadApproveMultiplier();
    const approveAmount = mult === 'max' ? ethers.MaxUint256 : amountRaw * BigInt(mult);
    openWalletForRequest();
    const tx = await withWalletTimeout(
      token.approve(DEX_ADDRESS, approveAmount),
      90000,
      lm("{0} approval oynasi chiqmadi yoki wallet javob bermadi", tokenKey)
    );
    await withWalletTimeout(tx.wait(), 90000, lm("{0} approval tasdiqlanmadi", tokenKey));
    for (let i = 0; i < 5; i++) {
      if ((await token.allowance(account, DEX_ADDRESS).catch(() => 0n)) >= amountRaw) break;
      await new Promise((r) => setTimeout(r, 1000));
    }
    toast.success(lm("{0} ruxsat berildi! Davom etilmoqda, hamyonda tasdiqlang.", tokenKey), { id: tid });
    return true;
  } catch (e) {
    console.error('approval error:', e);
    toast.error(translateContractError(e), { id: tid });
    throw e;
  }
}

function shortAddr(a) {
  if (!a) return '';
  return a.slice(0, 6) + '...' + a.slice(-4);
}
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

const PAGE_SIZE = 20;

export default function ListingMarketListings() {
  useLang(); // til almashganda qayta chizish
  const { account, signer, isCorrectNetwork, ensureCorrectChain, openWalletForRequest, refreshBalances } = useWeb3();

  const [tab, setTab] = useState('listings'); // 'listings' | 'offers'
  const [listings, setListings] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [minFillUsdc, setMinFillUsdc] = useState(null);
  const [wbtcPrice, setWbtcPrice] = useState(null);
  const [feeBps, setFeeBps] = useState(30);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const provider = await getReadProvider();
      const dex = new ethers.Contract(DEX_ADDRESS, DEX_ABI, provider);

      dex.MIN_PARTIAL_FILL_USDC().then(setMinFillUsdc).catch(() => {});
      dex.PROTOCOL_FEE_BPS().then((f) => setFeeBps(Number(f))).catch(() => {});
      dex.getTokenPriceUSDC(0).then(setWbtcPrice).catch(() => setWbtcPrice(null));

      const [listingsRes, offersRes] = await Promise.all([
        dex.getPendingListings(0, PAGE_SIZE),
        dex.getPendingBuyOffers(0, PAGE_SIZE),
      ]);

      const [result, ids] = listingsRes;
      setListings(
        result
          .map((l, i) => ({
            id: ids[i],
            seller: l.seller,
            wbtcAmount: l.wbtcAmount,
            priceUSDC: l.priceUSDC,
            wbtcAmountRemaining: l.wbtcAmountRemaining,
            paymentPeriodDays: l.paymentPeriodDays,
          }))
          .reverse()
      );

      const [oResult, oIds] = offersRes;
      setOffers(
        oResult
          .map((o, i) => ({
            id: oIds[i],
            buyer: o.buyer,
            wbtcAmount: o.wbtcAmount,
            priceUSDC: o.priceUSDC,
            paymentPeriodDays: o.paymentPeriodDays,
            garov: o.garov,
            wbtcAmountRemaining: o.wbtcAmountRemaining,
          }))
          .reverse()
      );
    } catch (e) {
      console.error('load pending error:', e);
      toast.error(lm("E'lonlarni yuklashda xato"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [load]);

  const handleApproveListing = async (listing, amountRaw, bufferBps) => {
    if (!account) { toast.error(lm("Avval hamyonni ulang")); return; }
    setActionLoading(listing.id.toString());
    const tid = toast.loading(lm("E'lon tasdiqlanmoqda..."));
    try {
      await ensureCorrectChain();
      const dex = new ethers.Contract(DEX_ADDRESS, DEX_ABI, signer);
      // previewGarov endi WBTC miqdorini qaytaradi. Ochilish komissiyasi
      // ham WBTC'da — narxning USD qiymatidan hisoblanib, joriy WBTC
      // narxi orqali aylantiriladi (_chargeOpenFee bilan bir xil formula).
      const garovRaw = await dex.previewGarov(listing.id, amountRaw, bufferBps);
      const partialPriceUSDC = (listing.priceUSDC * amountRaw) / listing.wbtcAmount;
      const feeUsd = (partialPriceUSDC * BigInt(feeBps)) / 10000n;
      const feeRaw = wbtcPrice && wbtcPrice > 0n ? (feeUsd * (10n ** 8n)) / wbtcPrice : 0n;

      const approved = await ensureDexApproval('WBTC', signer, account, garovRaw + feeRaw, openWalletForRequest);
      if (!approved) { toast.dismiss(tid); return; }

      openWalletForRequest();
      const tx = await withProgressToast(
        withWalletTimeout(dex.approveListing(listing.id, amountRaw, bufferBps), 90000, lm("MetaMask ochilmadi yoki wallet javob bermadi")),
        tid, WALLET_STAGES
      );
      await withProgressToast(
        withWalletTimeout(tx.wait(), 180000, lm("Tranzaksiya blockchain'da juda uzoq tasdiqlanmoqda")),
        tid, CHAIN_STAGES
      );

      toast.success(lm("E'lon tasdiqlandi! Pozitsiya ochildi."), { id: tid });
      saveLocalTxHistory({
        type: 'listingMarketApproveListing',
        label: lm("ListingMarket: E'lon tasdiqlandi"),
        listingId: listing.id.toString(),
        txHash: tx.hash,
        status: 'success',
        account,
        extra: `${fmt(amountRaw, TOKEN_DECIMALS.WBTC)} WBTC`,
      });
      refreshBalances();
      load();
    } catch (e) {
      reportTxError(e, tid);
    } finally {
      setActionLoading(null);
    }
  };

  const handleFulfillOffer = async (offer, amountRaw) => {
    if (!account) { toast.error(lm("Avval hamyonni ulang")); return; }
    setActionLoading('offer-' + offer.id.toString());
    const tid = toast.loading(lm("Tekshirilmoqda..."));
    try {
      await ensureCorrectChain();

      // Komissiya (0.3%) taklifning narx(USD)idan hisoblanib, joriy WBTC
      // narxi orqali aylantiriladi — xuddi _chargeOpenFee'dagidek — shu
      // sababli oddiy wbtcAmountToFulfill * feeBps emas.
      const partialPriceUSDC = (offer.priceUSDC * amountRaw) / offer.wbtcAmount;
      const feeUsd = (partialPriceUSDC * BigInt(feeBps)) / 10000n;
      const feeRaw = wbtcPrice && wbtcPrice > 0n ? (feeUsd * (10n ** 8n)) / wbtcPrice : 0n;
      const totalNeeded = amountRaw + feeRaw;

      // Tranzaksiya yuborishdan OLDIN balansni tekshiramiz.
      const wbtcToken = new ethers.Contract(TOKEN_ADDRESSES.WBTC, ERC20_ABI, signer);
      const balance = await wbtcToken.balanceOf(account);
      if (balance < totalNeeded) {
        const have = ethers.formatUnits(balance, TOKEN_DECIMALS.WBTC);
        const need = ethers.formatUnits(totalNeeded, TOKEN_DECIMALS.WBTC);
        toast.error(lm("WBTC yetarli emas — sizda {0}, kerak {1} (komissiya bilan)", have, need), { id: tid });
        return;
      }

      toast.loading(lm("Taklif bajarilmoqda..."), { id: tid });
      const approved = await ensureDexApproval('WBTC', signer, account, totalNeeded, openWalletForRequest);
      if (!approved) { toast.dismiss(tid); return; }

      const dex = new ethers.Contract(DEX_ADDRESS, DEX_ABI, signer);
      openWalletForRequest();
      const tx = await withProgressToast(
        withWalletTimeout(dex.fulfillBuyOffer(offer.id, amountRaw), 90000, lm("MetaMask ochilmadi yoki wallet javob bermadi")),
        tid, WALLET_STAGES
      );
      await withProgressToast(
        withWalletTimeout(tx.wait(), 180000, lm("Tranzaksiya blockchain'da juda uzoq tasdiqlanmoqda")),
        tid, CHAIN_STAGES
      );

      toast.success(lm("Taklif bajarildi! Pozitsiya ochildi."), { id: tid });
      saveLocalTxHistory({
        type: 'listingMarketFulfillBuyOffer',
        label: lm("ListingMarket: Taklif bajarildi"),
        listingId: offer.id.toString(),
        txHash: tx.hash,
        status: 'success',
        account,
        extra: `${fmt(amountRaw, TOKEN_DECIMALS.WBTC)} WBTC`,
      });
      refreshBalances();
      load();
    } catch (e) {
      reportTxError(e, tid);
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async (kind, id) => {
    setActionLoading((kind === 'listing' ? '' : 'offer-') + id.toString());
    const tid = toast.loading(lm("Bekor qilinmoqda..."));
    try {
      await ensureCorrectChain();
      const dex = new ethers.Contract(DEX_ADDRESS, DEX_ABI, signer);
      openWalletForRequest();
      const tx = await withWalletTimeout(
        kind === 'listing' ? dex.cancelListing(id) : dex.cancelBuyOffer(id),
        90000, lm("MetaMask ochilmadi yoki wallet javob bermadi")
      );
      await withWalletTimeout(tx.wait(), 90000, lm("Bekor qilish tasdiqlanmadi"));
      toast.success(lm("Bekor qilindi"), { id: tid });
      saveLocalTxHistory({
        type: kind === 'listing' ? 'listingMarketCancelListing' : 'listingMarketCancelBuyOffer',
        label: kind === 'listing' ? lm("ListingMarket: E'lon bekor qilindi") : lm("ListingMarket: Taklif bekor qilindi"),
        listingId: id.toString(),
        txHash: tx.hash,
        status: 'success',
        account,
      });
      refreshBalances();
      load();
    } catch (e) {
      reportTxError(e, tid);
    } finally {
      setActionLoading(null);
    }
  };

  function reportTxError(e, tid) {
    console.error('listing market action error:', e);
    toast.error(translateContractError(e), { id: tid });
  }

  const items = tab === 'listings' ? listings : offers;
  const isMine = (item) => account && (tab === 'listings' ? item.seller : item.buyer)?.toLowerCase() === account.toLowerCase();

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '20px 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <h2 style={{ margin: 0 }}>{lm("P2P Market — e'lonlar")}</h2>
        <button className="btn btn-outline btn-sm" onClick={load} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
        </button>
      </div>
      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 20 }}>
        {lm("Kutilayotgan e'lonlar va takliflarni ko'ring, tasdiqlang yoki bekor qiling.")}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
        <button
          className={`card ${tab === 'listings' ? 'card-selected' : ''}`}
          onClick={() => setTab('listings')}
          style={{ textAlign: 'left', cursor: 'pointer', color: 'var(--text-primary)', border: tab === 'listings' ? '1px solid var(--accent)' : undefined }}
        >
          <Tag size={20} color="var(--accent-bright)" />
          <div style={{ fontWeight: 600, marginTop: 8 }}>{lm("Sotuv e'lonlari")}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{lm("{0} ta kutilmoqda", listings.length)}</div>
        </button>
        <button
          className={`card ${tab === 'offers' ? 'card-selected' : ''}`}
          onClick={() => setTab('offers')}
          style={{ textAlign: 'left', cursor: 'pointer', color: 'var(--text-primary)', border: tab === 'offers' ? '1px solid var(--accent)' : undefined }}
        >
          <ShoppingCart size={20} color="var(--accent-bright)" />
          <div style={{ fontWeight: 600, marginTop: 8 }}>{lm("Xarid takliflari")}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{lm("{0} ta kutilmoqda", offers.length)}</div>
        </button>
      </div>

      {loading && items.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
          {lm("Yuklanmoqda...")}
        </div>
      )}

      {!loading && items.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
          {tab === 'listings' ? lm("Hozircha kutilayotgan e'lon yo'q") : lm("Hozircha kutilayotgan taklif yo'q")}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {items.map((item) => {
          const idKey = (tab === 'listings' ? '' : 'offer-') + item.id.toString();
          const mine = isMine(item);
          const remaining = item.wbtcAmountRemaining;
          const isPartiallyTaken = remaining < item.wbtcAmount;

          // Listing: garov jonli Chainlink narxidan hisoblanadi, har
          // safar kontraktdan so'raladi. Offer: garov joylashda
          // qat'iylashtirilgan pot, faqat proportsional bo'linadi —
          // kontrakt chaqiruvi shart emas.
          const previewFn = tab === 'listings'
            ? async (amountRaw, bufferBps) => {
                const provider = await getReadProvider();
                const dex = new ethers.Contract(DEX_ADDRESS, DEX_ABI, provider);
                return dex.previewGarov(item.id, amountRaw, bufferBps);
              }
            : async (amountRaw) => (item.garov * amountRaw) / item.wbtcAmount;

          return (
            <div key={idKey} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1, minWidth: 200 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="mono" style={{ color: 'var(--accent-bright)', fontWeight: 700 }}>#{item.id.toString()}</span>
                    <span className="address mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {shortAddr(tab === 'listings' ? item.seller : item.buyer)}
                    </span>
                    {mine && (
                      <span className="badge" style={{ fontSize: 11, background: 'rgba(99,102,241,0.1)', color: 'var(--accent-bright)', border: '1px solid var(--accent)' }}>
                        {lm("Sizniki")}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 14 }}>
                    <b>{fmt(remaining, TOKEN_DECIMALS.WBTC)} WBTC</b>
                    {isPartiallyTaken && (
                      <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                        {' '}{lm("(jami {0} dan qoldi)", fmt(item.wbtcAmount, TOKEN_DECIMALS.WBTC))}
                      </span>
                    )}
                    {'-'}<b>{fmt(item.priceUSDC, TOKEN_DECIMALS.USDC)} USDC</b>
                    {tab === 'listings' ? lm(" (ga sotiladi)") : lm(" (ga sotib olinmoqchi)")}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {lm("Muddat: {0} kun", item.paymentPeriodDays.toString())}
                    {tab !== 'listings' && ` · ${lm("Garov zaxirasi")}: ${Number(item.bufferBps) / 100}%`}
                  </div>
                </div>

                {mine && (
                  <button
                    className="btn btn-outline btn-sm"
                    disabled={actionLoading === idKey}
                    onClick={() => handleCancel(tab === 'listings' ? 'listing' : 'offer', item.id)}
                  >
                    <X size={14} />{' '}{lm("Bekor qilish")}
                  </button>
                )}
              </div>

              {!mine && (
                <FillRow
                  item={item}
                  remaining={remaining}
                  minFillUsdc={minFillUsdc}
                  wbtcPrice={wbtcPrice}
                  feeBps={feeBps}
                  tab={tab}
                  previewFn={previewFn}
                  disabled={actionLoading === idKey}
                  actionLabel={tab === 'listings' ? lm("WBTC sotib olish") : lm("WBTC sotish")}
                  actionIcon={tab === 'listings' ? <ShoppingCart size={14} /> : <Tag size={14} />}
                  onSubmit={(amountRaw, bufferBps) => (tab === 'listings' ? handleApproveListing(item, amountRaw, bufferBps) : handleFulfillOffer(item, amountRaw))}
                />
              )}
            </div>
          );
        })}
      </div>

      {!account && (
        <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', marginTop: 16 }}>
          {lm("Tasdiqlash yoki bekor qilish uchun hamyonni ulang")}
        </div>
      )}
    </div>
  );
}

// Miqdor tanlash + garov (va komissiya) ko'rish + tasdiqlash tugmasi.
// Garov (garovPreview) va komissiya (feeRaw) endi ikkalasi ham WBTC'da.
function FillRow({ item, remaining, minFillUsdc, wbtcPrice, feeBps, tab, previewFn, disabled, actionLabel, actionIcon, onSubmit }) {
  useLang(); // til almashganda qayta chizish
  const [amountStr, setAmountStr] = useState(() => ethers.formatUnits(remaining, TOKEN_DECIMALS.WBTC));
  const [garovPreview, setGarovPreview] = useState(null);
  const [bufferBps, setBufferBps] = useState(400);
  const [previewLoading, setPreviewLoading] = useState(false);
  const { account, walletBalances, refreshBalances } = useWeb3();

  useEffect(() => {
    if (account) refreshBalances();
  }, [account, refreshBalances]);

  let amountRaw = null;
  try { amountRaw = ethers.parseUnits(amountStr || '0', TOKEN_DECIMALS.WBTC); } catch { /* hali yozib tugatmagan */ }

  const isFull = amountRaw !== null && amountRaw === remaining;
  const minFillWbtc = (!isFull && minFillUsdc !== null && wbtcPrice !== null && wbtcPrice > 0n)
    ? (minFillUsdc * (10n ** 8n)) / wbtcPrice
    : null;
  const belowMin = !isFull && minFillWbtc !== null && amountRaw !== null && amountRaw > 0n && amountRaw < minFillWbtc;
  const valid = amountRaw !== null && amountRaw > 0n && amountRaw <= remaining && !belowMin;

  // Komissiya narx(USD)dan hisoblanadi, WBTC'ga aylantiriladi — xuddi
  // _chargeOpenFee'dagidek, oddiy amountRaw * feeBps emas.
  const partialPriceUSDC = amountRaw !== null && amountRaw > 0n && item.wbtcAmount > 0n
    ? (item.priceUSDC * amountRaw) / item.wbtcAmount
    : null;
  const feeRaw = partialPriceUSDC !== null && wbtcPrice && wbtcPrice > 0n
    ? ((partialPriceUSDC * BigInt(feeBps)) / 10000n) * (10n ** 8n) / wbtcPrice
    : null;

  useEffect(() => {
    if (!valid) { setGarovPreview(null); return; }
    let cancelled = false;
    setPreviewLoading(true);
    const t = setTimeout(async () => {
      try {
        const g = await previewFn(amountRaw, bufferBps);
        if (!cancelled) setGarovPreview(g);
      } catch {
        if (!cancelled) setGarovPreview(null);
      } finally {
        if (!cancelled) setPreviewLoading(false);
      }
    }, 400);
    return () => { cancelled = true; clearTimeout(t); };
  }, [amountStr, valid, bufferBps]);

  // Hamyondan olinadigan jami WBTC: sotib olishda garov + komissiya,
  // sotishda sotiladigan miqdor + komissiya
  const neededRaw = valid && garovPreview !== null
    ? (tab === 'listings' ? garovPreview : amountRaw) + (feeRaw || 0n)
    : null;
  const wbtcBalance = walletBalances.WBTC || '0';
  const notEnough = neededRaw !== null && ethers.parseUnits(wbtcBalance, TOKEN_DECIMALS.WBTC) < neededRaw;

  return (
    <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--bg-secondary)' }}>
      {tab === 'listings' && (
        <div style={{ marginBottom: 10 }}>
          <BufferSelect value={bufferBps} onChange={(v) => { setGarovPreview(null); setBufferBps(v); }} />
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 120 }}>
          <label className="input-label" style={{ fontSize: 12 }}>{lm("Miqdor (WBTC)")}</label>
          <input
            className="input"
            type="number"
            min="0"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setAmountStr(ethers.formatUnits(remaining, TOKEN_DECIMALS.WBTC))}
        >
          {lm("Hammasi")}
        </button>
        <button
          className="btn btn-primary btn-sm"
          disabled={disabled || !valid}
          onClick={() => onSubmit(amountRaw, bufferBps)}
        >
          {actionIcon} {actionLabel}
        </button>
      </div>
      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
        {previewLoading && lm("Hisoblanmoqda...")}
        {!previewLoading && garovPreview !== null && (
          tab === 'listings'
            ? lm("Garov: {0} WBTC · sizdan: {1} WBTC (komissiya bilan)", fmt(garovPreview, TOKEN_DECIMALS.WBTC), fmt(garovPreview + (feeRaw || 0n), TOKEN_DECIMALS.WBTC))
            : lm("Garov (sizga tegishli emas): {0} WBTC · sizdan: {1} WBTC (komissiya bilan)", fmt(garovPreview, TOKEN_DECIMALS.WBTC), fmt(amountRaw + (feeRaw || 0n), TOKEN_DECIMALS.WBTC))
        )}
        {!previewLoading && garovPreview === null && belowMin && minFillWbtc !== null &&
          lm("Qisman olishda kamida ~{0} WBTC kerak (yoki hammasini oling)", fmt(minFillWbtc, TOKEN_DECIMALS.WBTC))}
      </div>
      {account && (
        <div style={{ fontSize: 12, marginTop: 4, color: neededRaw === null ? 'var(--text-muted)' : notEnough ? 'var(--danger)' : 'var(--success)' }}>
          {neededRaw === null ? '' : notEnough ? '\u2717 ' : '\u2713 '}{lm("Hamyoningizda: {0} WBTC", wbtcBalance)}
          {notEnough && <span> — {lm("yetarli emas")}</span>}
        </div>
      )}
      {valid && !previewLoading && garovPreview !== null && (
        <LiqInfo
          priceUSDC={partialPriceUSDC}
          collateralWbtc={amountRaw + garovPreview}
          wbtcPrice={wbtcPrice}
        />
      )}
    </div>
  );
}
