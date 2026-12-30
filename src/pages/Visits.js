import React, { useEffect, useState } from 'react';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { ref, query, orderByChild, limitToLast, onValue } from 'firebase/database';
import { db } from '../firebase';

// Faqat sayt egasi uchun. Himoya Firebase qoidalarida: boshqa hisob o'qiy olmaydi.
const auth = getAuth(db.app);
const time = (t) => new Date(t).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', hour12: false });
const day = (t) => new Date(t).toLocaleDateString('ru-RU');

function duration(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s} soniya`;
  if (s < 3600) return `${Math.floor(s / 60)} daqiqa`;
  return `${Math.floor(s / 3600)} soat ${Math.floor((s % 3600) / 60)} daqiqa`;
}

export default function Visits() {
  const [user, setUser] = useState(undefined);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  useEffect(() => {
    if (!user) { setRows(null); return undefined; }
    const q = query(ref(db, 'visits'), orderByChild('in'), limitToLast(200));
    return onValue(q, (snap) => {
      const list = [];
      snap.forEach((c) => { list.push({ id: c.key, ...c.val() }); });
      setRows(list.reverse());
      setError('');
      try { localStorage.setItem('ns_owner', '1'); } catch { /* muhim emas */ }
    }, () => setError("Ruxsat yo'q. Bu hisob sayt egasi emas yoki Firebase qoidalari hali qo'yilmagan."));
  }, [user]);

  const login = () => signInWithPopup(auth, new GoogleAuthProvider())
    .catch((e) => setError(`Kirib bo'lmadi: ${e.code || e.message}`));

  const today = day(Date.now());
  const todayRows = (rows || []).filter((r) => day(r.in) === today);
  const bots = todayRows.filter((r) => r.bot).length;
  const muted = { color: 'var(--text-muted)', fontSize: 12 };

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h1>Tashriflar</h1>
      {error && <div className="card">{error}</div>}
      {user === null && <button className="btn btn-primary" onClick={login}>Google bilan kirish</button>}
      {user && (
        <button className="btn btn-outline btn-sm" onClick={() => { setError(''); signOut(auth); }}>
          Chiqish ({user.email})
        </button>
      )}
      {rows && (
        <div className="card">Bugun: <b>{todayRows.length - bots}</b> odam, <b>{bots}</b> bot</div>
      )}
      {rows && rows.length === 0 && <div className="card">Hozircha tashrif yo'q.</div>}
      {(rows || []).map((r) => (
        <div key={r.id} className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <b>{day(r.in)} · {time(r.in)} → {r.out ? time(r.out) : 'hozir saytda'}</b>
            <span style={{ color: r.bot ? '#f59e0b' : 'var(--success)', fontWeight: 700 }}>{r.bot ? 'Bot kirdi' : 'Odam'}</span>
          </div>
          <div style={{ fontSize: 13 }}>{r.out ? `${duration(r.out - r.in)} · ` : ''}{r.device}</div>
          <div style={muted}>
            Sahifa: {r.page}{r.last && r.last !== r.page ? ` → ${r.last}` : ''}
            {r.bot ? ` · sabab: ${r.why}` : ''}
            {!r.bot && !r.act ? ' · hech narsa bosmadi' : ''}
          </div>
        </div>
      ))}
    </div>
  );
}
