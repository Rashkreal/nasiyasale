import React from 'react';
import { useLang } from '../hooks/useLang';
import { lm } from '../i18nLM';
import { FileText, Lock, Coins, Shield, Map, AlertTriangle, ExternalLink, BarChart3 } from 'lucide-react';

// ─── Ma'lumotlar (Arbitrum One, zanjirdan tasdiqlangan) ──────────────────────
const DUR_ADDRESS     = "0x92E1EbD0Cfac092047AB4a69B6E6a8ECA0687e26";
const CREDITSALE_ADDR = "0x61a011ca9a21Ec4073fA7E20448cbec86958B182";
const VAULT_ADDR      = "0x334ABa8643C7B7C97d5CeF5b73991e2af7D43462";

// Likvidlik strategiyasi — diapazonlar (1–5 rejalashtirilgan, 6–10 proyeksiya).
// Har bir diapazon narxni 2x oshiradi, ~7,000 USDC, DUR har safar ~yarmiga kamayadi.
const liquidityRanges = [
  { n: 1,  range: "$0.01 → $0.02",  dur: "448,100", usdc: "7,400", kind: "seeding" },
  { n: 2,  range: "$0.02 → $0.04",  dur: "249,500", usdc: "7,000", kind: "planned" },
  { n: 3,  range: "$0.04 → $0.08",  dur: "125,000", usdc: "7,000", kind: "planned" },
  { n: 4,  range: "$0.08 → $0.16",  dur: "62,700",  usdc: "7,000", kind: "planned" },
  { n: 5,  range: "$0.16 → $0.32",  dur: "31,100",  usdc: "7,000", kind: "planned" },
  { n: 6,  range: "$0.32 → $0.64",  dur: "15,550",  usdc: "7,000", kind: "projected" },
  { n: 7,  range: "$0.64 → $1.28",  dur: "7,775",   usdc: "7,000", kind: "projected" },
  { n: 8,  range: "$1.28 → $2.56",  dur: "3,888",   usdc: "7,000", kind: "projected" },
  { n: 9,  range: "$2.56 → $5.12",  dur: "1,944",   usdc: "7,000", kind: "projected" },
  { n: 10, range: "$5.12 → $10.24", dur: "972",     usdc: "7,000", kind: "projected" },
];

const short  = (a) => a.slice(0, 8) + "…" + a.slice(-6);
const addrUrl = (a) => "https://arbiscan.io/address/" + a;

const wpStyles = `
.wp-wrap { max-width: 880px; margin: 0 auto; font-family: var(--font-sans, "DM Sans", sans-serif); line-height: 1.7; }
.wp-hero { text-align: center; padding: 32px 0 24px; border-bottom: 1px solid var(--border, #2a3040); margin-bottom: 32px; }
.wp-hero h1 { font-size: 34px; font-weight: 800; letter-spacing: -0.5px; margin: 12px 0 6px; }
.wp-hero .wp-sub { color: var(--text-secondary, #8892a8); font-size: 14px; }
.wp-section { margin-bottom: 36px; }
.wp-section h2 {
  font-size: 20px; font-weight: 700; margin-bottom: 14px;
  display: flex; align-items: center; gap: 10px;
}
.wp-section h3 { font-size: 15px; font-weight: 700; margin: 18px 0 8px; color: var(--text-primary, #e8edf5); }
.wp-section p { color: var(--text-secondary, #8892a8); margin-bottom: 12px; }
.wp-note {
  background: rgba(245,158,11,0.08); border: 1px solid rgba(245,158,11,0.25);
  border-radius: 10px; padding: 14px 16px; margin: 14px 0;
  font-size: 13px; color: var(--text-secondary, #8892a8);
}
.wp-note strong { color: var(--warning, #f59e0b); }
.wp-table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; }
.wp-table th, .wp-table td {
  text-align: left; padding: 9px 12px; border-bottom: 1px solid var(--border, #2a3040);
}
.wp-table th { color: var(--text-muted, #4a5568); font-weight: 600; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; }
.wp-table td { color: var(--text-secondary, #8892a8); }
.wp-table td.mono { font-family: 'JetBrains Mono', monospace; font-size: 12px; }
.wp-addr {
  display: inline-flex; align-items: center; gap: 6px;
  font-family: 'JetBrains Mono', monospace; font-size: 12px;
  color: var(--accent, #00d4aa); text-decoration: none;
}
.wp-addr:hover { text-decoration: underline; }
.wp-list { color: var(--text-secondary, #8892a8); padding-left: 20px; margin-bottom: 12px; }
.wp-list li { margin-bottom: 6px; }
.wp-pending {
  display: inline-block; font-size: 11px; font-weight: 600;
  color: var(--warning, #f59e0b); background: rgba(245,158,11,0.1);
  border: 1px solid rgba(245,158,11,0.25); border-radius: 999px; padding: 2px 8px;
}
.wp-disclaimer {
  background: var(--bg-card, #1a1f2e); border: 1px solid var(--border, #2a3040);
  border-radius: 12px; padding: 18px 20px; font-size: 13px; color: var(--text-secondary, #8892a8);
}
.wp-disclaimer li { margin-bottom: 8px; }
.wp-icon { color: var(--accent, #00d4aa); flex-shrink: 0; }
`;

export default function Whitepaper() {
  useLang(); // til almashganda qayta chizish
  return (
    <>
      <style>{wpStyles}</style>
      <div className="wp-wrap">

        <div className="wp-hero">
          <FileText size={40} className="wp-icon" style={{ margin: "0 auto" }} />
          <h1>NasiyaSale Whitepaper</h1>
          <div className="wp-sub">{lm("Versiya 1.0")} · 2026 · Arbitrum One</div>
        </div>

        {/* 1. Introduction */}
        <div className="wp-section">
          <h2><FileText size={20} className="wp-icon" /> 1. {lm("Kirish")}</h2>
          <p>
            {lm("NasiyaSale — Arbitrum One'dagi uchta smart-kontraktdan iborat markazlashmagan platforma: CreditSale (DUR tokenini nasiyaga savdo qilish), ListingMarket (WBTC'ni garov bilan nasiyaga savdo qilish) va Vault (loyiha egasining shaxsiy vaqtli seyfi). Savdo bitimlarida foydalanuvchi mablag'ini boshqaradigan vositachi yoki administrator yo'q; Vault'ni esa faqat egasi boshqaradi.")}
          </p>
          <p>
            {lm("Loyiha foizsiz (ribosiz) savdo tamoyilidan ilhomlangan. NasiyaSale pulni foizga qarz berish o'rniga odamlarga nasiya savdo orqali bitim qilish imkonini beradi — bu an'anaviy tijorat va islom moliyasi tamoyillariga asoslangan tuzilma. Maqsad ikkita: O'zbekiston va mintaqada keng tarqalgan bo'lib to'lash savdosini shaffof blokcheynga olib chiqish va kriptovalyutadan foizsiz tijorat tamoyillariga mos tarzda foydalanish mumkinligini ko'rsatish.")}
          </p>
          <div className="wp-note">
            <strong>{lm("Muvofiqlik haqida eslatma:")}</strong> {lm("NasiyaSale foizsiz savdo tamoyillariga mos bo'lishi uchun ishlab chiqilgan. U hali islom moliyasi olimi yoki Shariat kengashining rasmiy sertifikatini olmagan. Bunday sertifikat rejalashtirilgan (Yo'l xaritasiga qarang). Ungacha rasmiy Shariatga muvofiqlik da'vo qilinmaydi.")}
          </div>
        </div>

        {/* 2. The Problem */}
        <div className="wp-section">
          <h2><AlertTriangle size={20} className="wp-icon" /> 2. {lm("Muammo")}</h2>
          <p>
            {lm("Odatiy kreditlash foizga (ribo) tayanadi, dunyoning katta qismi, xususan musulmonlar jamoasi buni joiz emas deb hisoblaydi. Foizdan qochmoqchi bo'lganlarda, ayniqsa blokcheynda, nasiya savdo uchun imkoniyat kam.")}
          </p>
          <p>
            {lm("Shu bilan birga O'zbekiston kabi mintaqalarda an'anaviy bo'lib to'lash savdosi norasmiy, shaxsiy ishonchga asoslanib olib boriladi: shaffof yozuv yo'q va bir tomon to'lamasa himoya yo'q.")}
          </p>
          <p>
            {lm("NasiyaSale ikkala muammoni hal qiladi: nasiyaga savdo qilishning shaffof, qoidaga asoslangan, foizsiz yo'lini beradi, shartlarni esa vositachi emas, kod ta'minlaydi.")}
          </p>
        </div>

        {/* 3. How it works */}
        <div className="wp-section">
          <h2><Coins size={20} className="wp-icon" /> 3. {lm("CreditSale qanday ishlaydi")}</h2>
          <p>
            {lm("CreditSale DUR tokenini nasiyaga sotishni ta'minlaydi. Sotuvchi DUR taklif qiladi; xaridor uni hozir olib, keyin to'lashga rozi bo'ladi, shartlarni smart-kontrakt ta'minlaydi. CreditSale'da faqat DUR savdo qilinadi; boshqa tokenlar garov yoki to'lov sifatida ishlatiladi.")}
          </p>

          <h3>{lm("3.1 E'lon turlari")}</h3>
          <table className="wp-table">
            <thead><tr><th>{lm("Turi")}</th><th>{lm("Kim joylaydi")}</th><th>{lm("Garov")}</th></tr></thead>
            <tbody>
              <tr><td>{lm("Sotuvchi – garovli")}</td><td>{lm("Sotuvchi (DUR beradi)")}</td><td>{lm("Xaridor beradi")}</td></tr>
              <tr><td>{lm("Xaridor – garovli")}</td><td>{lm("Xaridor (garov beradi)")}</td><td>{lm("E'lon joylaganda")}</td></tr>
              <tr><td>{lm("Sotuvchi – garovsiz")}</td><td>{lm("Sotuvchi (DUR beradi)")}</td><td>{lm("Yo'q (BL kerak)")}</td></tr>
              <tr><td>{lm("Xaridor – garovsiz")}</td><td>{lm("Xaridor")}</td><td>{lm("Yo'q (BL kerak)")}</td></tr>
            </tbody>
          </table>

          <h3>{lm("3.2 Business Level (BL) — ishonch tizimi")}</h3>
          <p>
            {lm("Garovsiz bitimlarda xavf kattaroq, shuning uchun kontrakt har bir manzil uchun Business Level (BL) hisoblaydi — bu bitimlarni halol yakunlash orqali blokcheynda to'planadigan obro':")}
          </p>
          <ul className="wp-list">
            <li>{lm("Garovli bitim to'liq to'lansa: BL (DUR miqdori ÷ 10) ga oshadi")}</li>
            <li>{lm("Garovsiz bitim to'liq to'lansa: BL DUR miqdorining to'liq hajmiga oshadi")}</li>
            <li>{lm("Bitim to'lanmay qolsa: o'sha sotuvchidagi BL 0 ga tushadi")}</li>
            <li>{lm("Garovsiz e'lon joylash uchun: BL e'londagi DUR miqdoridan kamida 10 barobar katta bo'lishi kerak")}</li>
          </ul>
          <p>{lm("Ishonch blokcheynda asta-sekin to'planadi va majburiyat bajarilmasa darhol yo'qoladi.")}</p>

          <h3>{lm("3.3 Garov tizimi")}</h3>
          <ul className="wp-list">
            <li>{lm("Qabul qilinadigan garov: WBTC va WETH")}</li>
            <li>{lm("Garov narxlari Chainlink'dan olinadi va flash-loan manipulyatsiyasidan himoya uchun e'lon joylangan paytda qayd etiladi")}</li>
            <li>{lm("To'lov USDC'da to'g'ridan-to'g'ri sotuvchiga o'tadi — kontrakt to'lovni hech qachon o'zida saqlamaydi")}</li>
          </ul>

          <h3>{lm("3.4 Avtonomlik")}</h3>
          <p>
            {lm("CreditSale kontrakti avtonom. Unda joylangandan keyin mablag'ni olib qo'yadigan, balanslarni o'zgartiradigan yoki qoidalarni almashtiradigan admin yoki egasi funksiyasi yo'q.")}
          </p>
          <a className="wp-addr" href={addrUrl(CREDITSALE_ADDR)} target="_blank" rel="noreferrer">
            {short(CREDITSALE_ADDR)} <ExternalLink size={12} />
          </a>
        </div>

        {/* 4. DUR Token */}
        <div className="wp-section">
          <h2><Coins size={20} className="wp-icon" /> 4. {lm("DUR tokeni")}</h2>
          <p>{lm("DUR (Durvodik) — CreditSale'da savdo qilinadigan aktiv. Uning kontrakti ataylab juda sodda.")}
          </p>
          <ul className="wp-list">
            <li>{lm("Manzil:")} <a className="wp-addr" href={addrUrl(DUR_ADDRESS)} target="_blank" rel="noreferrer">{short(DUR_ADDRESS)} <ExternalLink size={12} /></a></li>
            <li>{lm("Standart: OpenZeppelin ERC-20 (o'zgartirilmagan)")}</li>
            <li>{lm("Umumiy miqdor: 100 000 000 DUR (qat'iy)")}</li>
            <li>{lm("Narx: taxminan $0.01 (Uniswap V4'dagi jonli bozor narxi)")}</li>
          </ul>
          <p>{lm("Blokcheyndagi tasdiqlangan kod — konstruktorda bir marta chiqarilgan standart OpenZeppelin ERC-20. Unda:")}</p>
          <ul className="wp-list">
            <li><strong>{lm("Mint funksiyasi yo'q")}</strong> {lm("— joylangandan keyin miqdor butunlay qat'iy")}</li>
            <li><strong>{lm("Egasi / admin yo'q")}</strong> {lm("— kontraktda imtiyozli rollar yo'q")}</li>
            <li><strong>{lm("Pauza, qora ro'yxat yoki o'tkazma solig'i yo'q")}</strong> {lm("— sotishni to'sadigan mexanizm yo'q")}</li>
          </ul>
          <p>
            {lm("O'tkazma mantig'i to'liq o'zgartirilmagan OpenZeppelin standarti bo'lgani uchun token texnik jihatdan honeypot (sotib bo'lmaydigan tuzoq) bo'la olmaydi.")}
          </p>
        </div>

        {/* 5. Tokenomics */}
        <div className="wp-section">
          <h2><BarChart3 size={20} className="wp-icon" /> 5. {lm("Tokenomika")}</h2>
          <p>{lm("DUR umumiy miqdori: 100 000 000 (qat'iy, qo'shimcha chiqarib bo'lmaydi).")}
          </p>
          <ul className="wp-list">
            <li><strong>{lm("Airdrop yoki bepul tarqatish yo'q.")}</strong> {lm("DUR olmoqchi bo'lgan har kim uni ochiq Uniswap bozoridan sotib oladi.")}</li>
            <li><strong>{lm("Narx faqat savdo orqali o'sadi.")}</strong> {lm("Sun'iy narx mexanizmi yo'q.")}</li>
            <li>{lm("Umumiy miqdorning 95% (95 000 000 DUR) Vault'da bekor qilib bo'lmaydigan uchta oqimda bloklangan (15 000 000 DUR 2–3-yillar oralig'ida, 30 000 000 DUR 3–5-yillar oralig'ida va 50 000 000 DUR 5–10-yillar oralig'ida ochiladi) — blokcheynda tekshirish mumkin (Xavfsizlik va bloklar bo'limiga qarang).")}
          </li>
          </ul>
          <div className="wp-note">
            {lm("Tasdiqlangan taqsimot: 95% Vault'da bloklangan (blokcheyndagi tranzaksiyalar uchun Xavfsizlik va bloklar bo'limiga qarang).")}
          </div>
        </div>

        {/* 6. Liquidity Strategy */}
        <div className="wp-section">
          <h2><BarChart3 size={20} className="wp-icon" /> 6. {lm("Likvidlik strategiyasi")}</h2>
          <p>
            {lm("DUR/USDC likvidligi jamlangan Uniswap V4 pozitsiyalari orqali asta-sekin kiritiladi. Likvidlik diapazonma-diapazon qo'shiladi; har bir diapazon narxning ikki barobar oshishini qamraydi va 10 segmentga bo'linadi; har bir segment narxni bir necha foizga siljitadi, taxminan $100 lik bitim narxni 1% atrofida o'zgartiradi.")}
          </p>
          <ul className="wp-list">
            <li>{lm("Har bir diapazon taxminan 7 000 USDC bilan to'ldiriladi (birinchisi ~7 400).")}</li>
            <li>{lm("Narx o'sgani sari har keyingi diapazonga qo'yiladigan DUR taxminan ikki barobar kamayadi, chunki yuqori narxda o'sha USDC'ga kamroq DUR keladi.")}</li>
            <li>{lm("Maqsad — narxning tartibli, asta-sekin shakllanishi, keskin sakrash yoki qulashsiz.")}</li>
          </ul>
          <table className="wp-table">
            <thead><tr><th>{lm("Diapazon")}</th><th>{lm("Narx oralig'i")}</th><th>DUR (~)</th><th>USDC (~)</th><th>{lm("Holat")}</th></tr></thead>
            <tbody>
              {liquidityRanges.map((r) => (
                <tr key={r.n}>
                  <td className="mono">{r.n}</td>
                  <td className="mono">{r.range}</td>
                  <td className="mono">{r.dur}</td>
                  <td className="mono">{r.usdc}</td>
                  <td>
                    <span className="wp-pending" style={
                      r.kind === "seeding" ? { color: "#22c55e", background: "rgba(34,197,94,0.12)", borderColor: "rgba(34,197,94,0.3)" }
                      : r.kind === "projected" ? { color: "var(--text-muted, #4a5568)", background: "rgba(120,130,150,0.1)", borderColor: "var(--border, #2a3040)" }
                      : {}
                    }>
                      {r.kind === "seeding" ? lm("Kiritilmoqda") : r.kind === "planned" ? lm("Rejalashtirilgan") : lm("Proyeksiya")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            <strong>{lm("Joriy holat:")}</strong> {lm("1-diapazonni to'ldirish boshlandi — birinchi qism $0.01 narx darajasida 0.3% li Uniswap V4 pulidagi ishlab turgan jamlangan DUR/USDC pozitsiyasi. Keyingi qismlar uni butun diapazonga kengaytiradi.")}
          {' '}
            <a className="wp-addr" href="https://arbiscan.io/token/0xd88F38F930b7952f2DB2432Cb002E7abbF3dD869?a=184527" target="_blank" rel="noreferrer">
              {lm("Pozitsiya")} #184527 <ExternalLink size={12} />
            </a>
          </p>
          <p>
            {lm("1–5-diapazonlar aniq kiritish rejasi; 6–10-diapazonlar shu qoidaning proyeksiyasi (narx ikki barobar oshadi, har diapazonga ~7 000 USDC, DUR ikki barobar kamayadi). 10-diapazongacha taxminan 946 500 DUR (umumiy miqdorning ~0.95%) va 70 400 USDC atrofida kiritiladi, narx $0.01 dan ~$10 ga qarab boradi.")}
          </p>
          <div className="wp-note">
            {lm("Bu kiritish boshlang'ich turtki mexanizmi, narxni doimiy boshqarish emas. Sikl keyingi diapazonlarda davom etishi mumkin, lekin har yangi diapazonga tobora kamroq DUR kerak bo'ladi. Jamoa kiritayotgan organik likvidlik ochiq bozor DUR narxini o'zi belgilashiga yetarli darajada chuqurlashgach, rejali kiritish to'xtaydi.")}
          </div>
        </div>

        {/* 7. Security & Locks */}
        <div className="wp-section">
          <h2><Shield size={20} className="wp-icon" /> 7. {lm("Xavfsizlik va bloklar")}</h2>
          <p>
            {lm("NasiyaSale token va likvidlikni belgilangan muddatga bloklash uchun alohida Vault kontraktidan foydalanadi; bu taklifning to'planib qolishini kamaytiradi va uzoq muddatli majburiyatni ko'rsatadi. Vault'dagi har qanday blokni Arbitrum One'da ochiq tekshirish mumkin.")}
          </p>

          <div className="wp-note">
            <strong>{lm("Holat")}:</strong> {lm("Jami 95 000 000 DUR (umumiy miqdorning 95%) bo'lgan uchta oqimli blok faol. Uchalasi Arbitrum One'da bajarilgan va quyida tranzaksiya havolalari bilan berilgan. Qolgan kichik DUR miqdorlari to'plangani sari ular ham uzoqroq yoki qisqaroq muddatga bloklanadi, har bir yangi blok bajarilgach shu yerga qo'shiladi.")}
          </div>

          <h3>{lm("7.1 Vault kontrakti")}</h3>
          <ul className="wp-list">
            <li>{lm("Manzil:")} <a className="wp-addr" href={addrUrl(VAULT_ADDR)} target="_blank" rel="noreferrer">{short(VAULT_ADDR)} <ExternalLink size={12} /></a></li>
            <li>{lm("Oqimli bloklar vaqt o'tishi bilan bir tekis ochiladi va yaratilgach bekor qilib bo'lmaydi. Ixtiyoriy cliff bilan blok tanlangan boshlanish sanasigacha hech narsa ochmaydi, keyin tugash sanasigacha bir tekis ochiladi.")}</li>
            <li>{lm("Muddatli bloklar tokenlarni tanlangan ochilish vaqtigacha ushlab turadi, keyin ularni yechib olish mumkin.")}</li>
            <li>{lm("Favqulodda yechib olish yo'li faqat blok ochilish vaqtidan 48 soat o'tgach ishlaydi.")}</li>
            <li>{lm("Bloklar holati saytning Vault sahifasida ochiq ko'rinadi.")}</li>
          </ul>

          <h3>{lm("7.2 Bajarilgan bloklar")}</h3>
          <ul className="wp-list">
            <li>
              <strong>{lm("15 000 000 DUR (umumiy miqdorning 15%) — 2 yillik cliff bilan oqimli blok.")}</strong>{' '}
              {lm("2028-yil 3-iyulgacha hech narsa ochilmaydi; keyin bloklangan miqdor 2029-yil 3-iyulgacha bir tekis ochiladi — aynan 30M blokining cliff'i ochiladigan paytda tugab, uzluksiz ochilish jadvalini bir qadam oldinga uzaytiradi.")}
          {' '}
              <a className="wp-addr" href="https://arbiscan.io/tx/0x792897db1db0b9627d77fd4565329b5ba98e05350993d3948a5da88ddee88410" target="_blank" rel="noreferrer">
                {lm("Depozit tranzaksiyasi")} <ExternalLink size={12} />
              </a>
            </li>
            <li>
              <strong>{lm("30 000 000 DUR (umumiy miqdorning 30%) — 3 yillik cliff bilan oqimli blok.")}</strong>{' '}
              {lm("2029-yil 2-iyulgacha hech narsa ochilmaydi; keyin bloklangan miqdor 2031-yil 2-iyulgacha bir tekis ochiladi — aynan 50M blokining cliff'i ochiladigan paytda tugaydi, shunda ikki blok uzluksiz, asta kamayuvchi ochilish jadvalini hosil qiladi.")}
          {' '}
              <a className="wp-addr" href="https://arbiscan.io/tx/0x458fcc0e61186a3d66e1b23ccbdb5b576065864400e98655580c4c4508b5f229" target="_blank" rel="noreferrer">
                {lm("Depozit tranzaksiyasi")} <ExternalLink size={12} />
              </a>
            </li>
            <li>
              <strong>{lm("50 000 000 DUR (umumiy miqdorning 50%) — 5 yillik cliff bilan oqimli blok.")}</strong>{' '}
              {lm("2031-yil 2-iyulgacha hech narsa ochilmaydi; keyin bloklangan miqdor 2036-yil 30-iyungacha bir tekis ochiladi. Oqimni bekor qilib bo'lmaydi, favqulodda yo'l ham faqat tugash sanasidan 48 soat o'tgach ochiladi — tokenlar butun muddat davomida muomaladan tashqarida ekanini isbotlash mumkin.")}
          {' '}
              <a className="wp-addr" href="https://arbiscan.io/tx/0xa3c81c00229dbd1eed74447218c32c052286fde65b50dfbaabd1b8deef0d0339" target="_blank" rel="noreferrer">
                {lm("Depozit tranzaksiyasi")} <ExternalLink size={12} />
              </a>
            </li>
          </ul>
        </div>

        {/* 8. Roadmap */}
        <div className="wp-section">
          <h2><Map size={20} className="wp-icon" /> 8. {lm("Yo'l xaritasi")}</h2>
          <p>{lm("Quyidagilar rejalashtirilgan yo'nalishlar, kafolat emas:")}</p>
          <ul className="wp-list">
            <li><strong>{lm("Likvidlik bloklarini bajarish.")}</strong> {lm("Likvidlik bloklarini Arbitrum One'da qo'yish va tranzaksiya havolalarini shu yerda e'lon qilish.")}</li>
            <li><strong>{lm("Mustaqil xavfsizlik auditi.")}</strong> {lm("Murakkabroq kontraktlar (NasiyaSale va Vault) keng ommaviy ishga tushirishdan oldin professional tashqi auditdan o'tishi rejalashtirilgan.")}</li>
            <li><strong>{lm("Islom moliyasi ekspertizasi.")}</strong> {lm("Foizsiz savdo modeli bo'yicha malakali islom moliyasi olimi yoki kengashidan rasmiy ekspertiza va, berilsa, sertifikat olish.")}</li>
            <li><strong>{lm("Markazsizlashtirishni davom ettirish.")}</strong> {lm("DUR ko'proq qo'llarda bo'lishi uchun uni vaqt o'tishi bilan yanada keng tarqatish.")}</li>
          </ul>
        </div>

        {/* 9. Disclaimer */}
        <div className="wp-section">
          <h2><AlertTriangle size={20} className="wp-icon" /> 9. {lm("Ogohlantirish")}</h2>
          <div className="wp-disclaimer">
            <ul style={{ paddingLeft: 18, margin: 0 }}>
              <li>{lm("Bu hujjat ma'lumot uchun, moliyaviy, huquqiy yoki diniy maslahat emas.")}</li>
              <li>{lm("DUR qiymati kafolatlanmagan. Narxini to'liq ochiq bozor belgilaydi, u oshishi ham, tushishi ham mumkin.")}</li>
              <li>{lm("Yozilayotgan paytda smart-kontraktlar hali mustaqil auditdan o'tmagan. Foydalanuvchilar ular bilan o'z xavfi ostida ishlaydi.")}</li>
              <li>{lm("NasiyaSale hali Shariatga muvofiq deb sertifikatlanmagan; bunday ekspertiza rejalashtirilgan, lekin tugallanmagan.")}</li>
              <li>{lm("Kriptovalyuta qoidalari davlatga qarab farq qiladi. Foydalanuvchilar o'z yurisdiksiyasi qonunlariga rioya qilishga o'zlari javobgar.")}</li>
            </ul>
          </div>
        </div>

        <div style={{ textAlign: "center", padding: "24px 0", color: "var(--text-muted, #4a5568)", fontSize: 12, borderTop: "1px solid var(--border, #2a3040)" }}>
          NasiyaSale · Arbitrum One · nasiyasale.vercel.app
        </div>

      </div>
    </>
  );
}
