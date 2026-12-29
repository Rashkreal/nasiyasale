import { useEffect, useState } from "react";
import { db } from "../firebase";
import { ref, onValue, onDisconnect, set } from "firebase/database";

function getOrCreateSessionId() {
  try {
    // Har safar sahifa yuklananda yangi session
    // sessionStorage — tab yopilganda o'chadi, F5 da ham yangilanadi
    let id = sessionStorage.getItem("_nsSession");
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem("_nsSession", id);
    }
    return id;
  } catch {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}

const SESSION_ID = getOrCreateSessionId();

function isBot() {
  const ua = navigator.userAgent || "";
  // Bot yoki crawler belgilari
  if (/bot|crawler|spider|crawling|headless|phantomjs|selenium|puppeteer/i.test(ua)) return true;
  // 800x600 — odatda bot yoki Firebase Console
  if (window.screen?.width === 800 && window.screen?.height === 600) return true;
  // UTC timezone va en-US til — Firebase Console belgisi
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const lang = navigator.language || "";
  if (tz === "UTC" && lang === "en-US") return true;
  return false;
}

// Faqat onlayn mehmonlar SONI hisoblanadi.
// Bazaga shaxsiy ma'lumot (IP, joylashuv, qurilma, hamyon manzili) yozilmaydi.
export function useOnline() {
  const [onlineCount, setOnlineCount] = useState(0);

  useEffect(() => {
    const sessionRef = ref(db, "online/" + SESSION_ID);

    if (!isBot()) {
      onDisconnect(sessionRef).remove();
      set(sessionRef, { timestamp: Date.now() })
        .catch(err => console.error("Firebase write error:", err));
    }

    const unsub = onValue(ref(db, "online"), (snapshot) => {
      const val = snapshot.val();
      // 30 daqiqadan eski sessionlarni o'tkazib yuborish
      const thirtyMinAgo = Date.now() - 30 * 60 * 1000;
      setOnlineCount(Object.values(val || {}).filter(u => u.timestamp > thirtyMinAgo).length);
    }, (err) => console.error("Firebase read error:", err));

    return () => { unsub(); };
  }, []);

  return { onlineCount };
}
