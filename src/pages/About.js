import React from 'react';
import { Shield, Zap, TrendingUp, Lock, Users, Info } from 'lucide-react';
import { lm } from '../i18nLM';
import { useLang } from '../hooks/useLang';

export default function About() {
  useLang(); // til almashganda qayta chizish

  return (
    <div style={{ maxWidth: '850px', margin: '0 auto' }}>
      <div className="page-header">
        <h1 className="page-title">
          <Info size={24} style={{ marginRight: '10px' }} />
          {lm("NasiyaSale haqida")}
        </h1>
        <p className="page-subtitle">
          {lm("Arbitrum One'dagi uchta smart-kontraktdan iborat platforma: CreditSale, ListingMarket va Vault")}
        </p>
      </div>

      <section className="card" style={{ padding: '24px', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.3rem', marginBottom: '4px' }}>{lm("NasiyaSale nimalardan iborat?")}</h2>
        <h3 style={{ fontSize: '1.05rem', margin: '14px 0 4px' }}>CreditSale</h3>
        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>{lm("DUR tokenini nasiyaga sotish va sotib olish. To'lov USDC'da. Savdo garovli (WBTC yoki WETH) yoki garovsiz (Business Level ishonch bali asosida) bo'ladi. Komissiya yo'q, admin yo'q.")}</p>
        <h3 style={{ fontSize: '1.05rem', margin: '14px 0 4px' }}>ListingMarket</h3>
        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>{lm("WBTC'ni nasiyaga sotish va sotib olish. Narx USDC'da kelishiladi, muddat 1–30 kun. Xaridor garov qo'yadi, WBTC va garov to'lovgacha kontraktda turadi; ularni WBTC, WETH yoki USDC'ga almashtirish mumkin. Xaridor garov zaxirasini 4% dan 20% gacha o'zi tanlaydi va qarzni garovning o'zidan ham to'lashi mumkin. Muddat o'tsa yoki garov qiymati yetmay qolsa, pozitsiya likvidatsiya qilinadi va garov USDC'ga aylantirib to'lanadi. Komissiya: 0.3% (bitim ochilganda va har bir almashtirishda). Admin yo'q.")}</p>
        <h3 style={{ fontSize: '1.05rem', margin: '14px 0 4px' }}>Vault</h3>
        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>{lm("DUR tokeni qulflanganini foydalanuvchilarga ko'rsatish uchun. Umumiy DUR taklifining 95% i shu kontraktda bloklangan va belgilangan muddatlar davomida asta-sekin ochiladi; ochilmagan qismini muddatidan oldin yechib bo'lmaydi. Qulflarni istalgan kishi Vault sahifasida va blokcheynda tekshira oladi.")}</p>
      </section>

      <p style={{ color: 'var(--text-muted)', margin: '0 0 12px' }}>{lm("Quyidagi bo'limlar CreditSale (DUR savdosi) qoidalari haqida.")}</p>

      {/* 1. General Principles */}
      <section className="card" style={{ padding: '24px', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.3rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Shield size={22} color="var(--accent-bright)" />
          {lm("Umumiy tamoyillar")}
        </h2>
        <ul style={{ lineHeight: 1.8, paddingLeft: '20px', color: 'var(--text-secondary)' }}>
          <li><strong>{lm("Egasiz va o'zgarmas:")}</strong> {lm("CreditSale kontraktida admin, egasi yoki yangilash yo'li yo'q. U Arbitrum One'ga joylangan va hech kim uni hech qachon o'zgartira olmaydi. Noto'g'ri manzilga yuborilgan tokenlarni qaytarib bo'lmaydi.")}</li>
          <li><strong>{lm("Hammasi ochiq:")}</strong> {lm("Barcha e'lonlar, narxlar va holatlar blokcheynda ochiq ko'rinadi. Yashirin imtiyozlar yo'q.")}</li>
          <li><strong>{lm("Islomiy tamoyillar:")}</strong> {lm("Garovli savdoda garovdan faqat qarzga teng qismi olinadi, ortig'i xaridorga qaytariladi (rahn). Foiz (ribo) ham, jarima ham yo'q.")}</li>
        </ul>
      </section>

      {/* 2. Collateralized Trading */}
      <section className="card" style={{ padding: '24px', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.3rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Lock size={22} color="var(--warning)" />
          {lm("Garovli savdo")}
        </h2>
        <ul style={{ lineHeight: 1.8, paddingLeft: '20px', color: 'var(--text-secondary)' }}>
          <li><strong>{lm("Garov tokenlari:")}</strong> {lm("Faqat WBTC va WETH qabul qilinadi.")}</li>
          <li><strong>{lm("Kim e'lon joylay oladi?")}</strong> {lm("Garovli e'lonni sotuvchi ham, xaridor ham joylay oladi. Xaridor e'lon joylaganda garovni kontraktga o'tkazadi. Sotuvchi e'lon joylaganda DUR'ni kontraktga o'tkazadi.")}</li>
          <li><strong>{lm("Narxlar:")}</strong> {lm("Garov narxi e'lon joylangan paytda Chainlink'dan olinadi va butun savdo davomida qat'iy qoladi. Narx oxirgi 48 soatda yangilanmagan bo'lsa, zaxira mexanizmi ishga tushadi.")}</li>
          <li><strong>{lm("To'lov:")}</strong> {lm("Xaridor istalgan vaqtda — oldin ham, kech ham — USDC bilan to'lashi mumkin. To'langach garov qaytariladi va xaridor BL ball oladi.")}</li>
          <li><strong>{lm("To'lanmasa (default):")}</strong> {lm("Muddati o'tgan garovli e'lonni sotuvchi yoki xaridor \"claim\" qilishi mumkin. Sotuvchi garovdan faqat qarzga teng miqdorni oladi, qolgani xaridorga qaytadi.")}</li>
          <li><strong>{lm("Qo'shimcha garov zaxirasi:")}</strong> {lm("E'lon egasi garov qiymatini 0-20% ga oshirishi mumkin, bu narx o'zgarishidan himoya qiladi.")}</li>
        </ul>
      </section>

      {/* 3. Uncollateralized Trading */}
      <section className="card" style={{ padding: '24px', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.3rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Users size={22} color="var(--success)" />
          {lm("Garovsiz savdo (BL asosida)")}
        </h2>
        <ul style={{ lineHeight: 1.8, paddingLeft: '20px', color: 'var(--text-secondary)' }}>
          <li><strong>{lm("Business Level (BL):")}</strong> {lm("Garovsiz savdo faqat yetarli BL balli bor xaridorlarga ochiq. BL ballari vaqt o'tishi bilan muvaffaqiyatli to'lovlar orqali yig'iladi.")}</li>
          <li><strong>{lm("BL hisoblash:")}</strong>
            <ul>
              <li>{lm("Garovli savdoda: DUR miqdorining 10% i BL sifatida qo'shiladi.")}</li>
              <li>{lm("Garovsiz savdoda: DUR miqdorining 100% i BL sifatida qo'shiladi (yuqori xavf uchun mukofot).")}</li>
            </ul>
          </li>
          <li><strong>{lm("Qanday ishlaydi?")}</strong> {lm("Xaridor garovsiz e'lon joylaydi va BL band qilinadi. Sotuvchi tasdiqlagach, DUR xaridorga o'tkaziladi. Xaridor vaqtida to'lasa, BL yana oshadi.")}</li>
          <li><strong>{lm("To'lanmasa:")}</strong> {lm("Xaridorning shu sotuvchidagi BL'i nolga tushadi, u qora ro'yxatga kiradi va yangi garovsiz e'lon joylay olmaydi. Qora ro'yxatdan chiqish uchun qarzni Pay After Default orqali USDC bilan to'lash kerak (BL tiklanmaydi, lekin garovsiz savdo qilish imkoni qaytadi).")} {lm("Boshqa sotuvchilardagi BL saqlanadi, ammo qora ro'yxatda turgan vaqtda uni garovsiz savdoda ishlatib bo'lmaydi.")}</li>
          <li><strong>{lm("BL limiti:")}</strong> {lm("Bitta sotuvchidagi faol garovsiz qarzlar yig'indisi BL'ning o'ndan biridan oshmaydi. Bu xavfni cheklaydi.")}</li>
        </ul>
      </section>

      {/* 4. Price Deviation Protection */}
      <section className="card" style={{ padding: '24px', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.3rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <TrendingUp size={22} color="var(--info)" />
          {lm("Narx og'ishidan himoya (anti-flash-loan)")}
        </h2>
        <ul style={{ lineHeight: 1.8, paddingLeft: '20px', color: 'var(--text-secondary)' }}>
          <li><strong>{lm("E'lon egasining limiti:")}</strong> {lm("Har bir garovli e'londa uning egasi narxning ruxsat etilgan maksimal og'ish foizini belgilaydi (0.01%-20%). Bu qiymat e'lon kartasida \"limit: X.XX%\" ko'rinishida chiqadi.")}</li>
          <li><strong>{lm("Avtomatik himoya:")}</strong> {lm("Tasdiqlash paytida Chainlink'dagi joriy narx e'lon joylangan paytdagi narx bilan solishtiriladi. Farq belgilangan foizdan oshsa, kontrakt tranzaksiyani avtomatik bekor qiladi.")}</li>
          <li><strong>{lm("Standart chegara:")}</strong> {lm("Tomonlardan biri aniq foiz ko'rsatmasa, kontrakt avtomatik ravishda 2% limit qo'llaydi.")}</li>
          <li><strong>{lm("Ikki tomonlama:")}</strong> {lm("Tasdiqlovchi ham o'z limitini belgilashi mumkin. Ikki limitdan qaysi biri qattiqroq bo'lsa, o'sha amal qiladi.")}</li>
        </ul>
      </section>

      {/* 5. Oracle */}
      <section className="card" style={{ padding: '24px', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.3rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Zap size={22} color="var(--accent-bright)" />
          {lm("Narx manbasi (Oracle)")}
        </h2>
        <ul style={{ lineHeight: 1.8, paddingLeft: '20px', color: 'var(--text-secondary)' }}>
          <li><strong>{lm("Chainlink:")}</strong> {lm("Barcha narxlar Arbitrum One'dagi Chainlink WBTC/USD va ETH/USD manbalaridan olinadi.")}</li>
          <li><strong>{lm("L2 Sequencer himoyasi:")}</strong> {lm("Arbitrum sequencer to'xtab qolsa, narxga bog'liq barcha amallar to'xtatiladi. Sequencer tiklangach, 1 soatlik kutish davri bor.")}</li>
          <li><strong>{lm("Zaxira narx:")}</strong> {lm("Chainlink uzoq vaqt (48 soatdan ko'p) ishlamasa, e'londa saqlangan zaxira narx ishlatiladi. Bu narxni istalgan kishi yangilashi mumkin (refreshSnapshot).")}</li>
        </ul>
      </section>

      {/* 6. Addresses — full list on the Tokenomics page */}
      <section className="card" style={{ padding: '24px', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.3rem', marginBottom: '12px' }}>
          {lm("Tarmoq va manzillar")}
        </h2>
        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '8px' }}>
          {lm("NasiyaSale Arbitrum One tarmog'ida ishlaydi (Chain ID 42161). Barcha token va kontrakt manzillari — DUR, USDC, WBTC, WETH, CreditSale, ListingMarket va Vault — Tokenomics sahifasida to'liq berilgan va Arbiscan havolalari orqali tekshirilishi mumkin.")}
        </p>
      </section>
    </div>
  );
}