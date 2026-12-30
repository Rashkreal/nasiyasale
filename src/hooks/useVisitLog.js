import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { ref, push, set, onValue, onDisconnect, serverTimestamp } from 'firebase/database';
import { db } from '../firebase';

// Tashriflar jurnali: kirgan/chiqqan vaqt, sahifa, qurilma turi, bot belgisi.
// IP, joylashuv va hamyon manzili yozilmaydi.
const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse|phantom|selenium|puppeteer|playwright|facebookexternalhit|preview/i;

function botReason() {
  if (navigator.webdriver) return 'avtomatlashtirilgan brauzer';
  if (BOT_UA.test(navigator.userAgent || '')) return 'bot nomi';
  return '';
}

function device() {
  const ua = navigator.userAgent || '';
  const os = /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android'
    : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : "Noma'lum";
  const br = /MetaMask/i.test(ua) ? 'MetaMask' : /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera'
    : /YaBrowser/.test(ua) ? 'Yandex' : /Firefox|FxiOS/.test(ua) ? 'Firefox'
    : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Boshqa';
  return `${os} · ${br}`;
}

// Telegram xabari: bitta tabda bir marta (sahifa yangilansa qayta yuborilmaydi)
function notifyOwner(info) {
  try {
    if (sessionStorage.getItem('ns_notified')) return;
    sessionStorage.setItem('ns_notified', '1');
  } catch { /* xotira yopiq bo'lsa ham yuboramiz */ }
  fetch('/api/notify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(info),
  }).catch(() => {});
}

export function isOwnerDevice() {
  try { return localStorage.getItem('ns_owner') === '1'; } catch { return false; }
}

export function useVisitLog() {
  const { pathname } = useLocation();
  const visit = useRef(null);
  const path = useRef(pathname);
  path.current = pathname;

  useEffect(() => {
    if (isOwnerDevice() || window.location.pathname === '/admin') return undefined;
    const node = push(ref(db, 'visits'));
    const out = ref(db, `visits/${node.key}/out`);
    let created = false;
    let acted = false;
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    const markAct = () => {
      if (acted || !created) return;
      acted = true;
      set(ref(db, `visits/${node.key}/act`), true).catch(() => {});
      events.forEach((e) => window.removeEventListener(e, markAct, true));
    };
    events.forEach((e) => window.addEventListener(e, markAct, true));

    const unsub = onValue(ref(db, '.info/connected'), async (snap) => {
      if (!snap.val()) return;
      try {
        if (!created) {
          const reason = botReason();
          await set(node, {
            in: serverTimestamp(),
            page: path.current.slice(0, 100),
            device: device(),
            lang: (navigator.language || '').slice(0, 20),
            bot: Boolean(reason),
            why: reason,
          });
          created = true;
          visit.current = node.key;
          notifyOwner({ page: path.current, device: device(), bot: Boolean(reason) });
        }
        await onDisconnect(out).set(serverTimestamp());
        await set(out, null); // qayta ulanganda "chiqdi" belgisi olib tashlanadi
      } catch { /* qoidalar qo'yilmagan bo'lsa, sayt ishiga xalaqit bermaydi */ }
    });

    return () => {
      unsub();
      events.forEach((e) => window.removeEventListener(e, markAct, true));
    };
  }, []);

  useEffect(() => {
    if (!visit.current || pathname === '/admin') return;
    set(ref(db, `visits/${visit.current}/last`), pathname.slice(0, 100)).catch(() => {});
  }, [pathname]);
}

export function VisitLogger() {
  useVisitLog();
  return null;
}
