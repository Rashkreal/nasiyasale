import React from 'react';
import Snapshot from './pages/Snapshot';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import toast, { Toaster, ToastBar, useToasterStore } from 'react-hot-toast';
import { useEffect, useRef } from 'react';
import { Web3Provider } from './hooks/useWeb3';
import { LangProvider } from './hooks/useLang';
import { ThemeProvider } from './hooks/useTheme';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import CreateListing from './pages/CreateListing';
import Listings from './pages/Listings';
import Approved from './pages/Approved';
import BLLevel from './pages/BLLevel';
import TxHistory from './pages/TxHistory';
import About from './pages/About';
import Vault from './pages/Vault';
import ListingMarket from './pages/ListingMarket';
import ListingMarketListings from './pages/ListingMarketListings';
import ListingMarketPositions from './pages/ListingMarketPositions';
import ListingMarketSellerPositions from './pages/ListingMarketSellerPositions';
import ListingMarketLiquidations from './pages/ListingMarketLiquidations';
import ListingMarketChart from './pages/ListingMarketChart';

import Tokenomics from './pages/Tokenomics';
import Settings from './pages/Settings';
import Whitepaper from './pages/Whitepaper';
import Visits from './pages/Visits';
import { VisitLogger } from './hooks/useVisitLog';
import './App.css';
// Ekranda bir vaqtda faqat eng oxirgi xabar turadi ("MetaMask'ni ochish" tugmasi bundan mustasno)
function SingleToast() {
  const { toasts } = useToasterStore();
  const { pathname } = useLocation();
  const latest = useRef(toasts);
  latest.current = toasts;
  // Boshqa sahifaga o'tilganda eski xabarlar yopiladi (davom etayotgan amal xabari qoladi)
  useEffect(() => {
    latest.current
      .filter((t) => t.type !== 'loading' && t.id !== 'open-wallet')
      .forEach((t) => toast.dismiss(t.id));
  }, [pathname]);
  useEffect(() => {
    toasts
      .filter((t) => t.visible && t.id !== 'open-wallet')
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(1)
      .forEach((t) => toast.dismiss(t.id));
  }, [toasts]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <LangProvider>
        <Web3Provider>
          <BrowserRouter>
            <VisitLogger />
            <SingleToast />
            <Toaster position="top-right" toastOptions={{
              style: { background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border)', fontSize: '14px' },
              success: { iconTheme: { primary: 'var(--success)', secondary: 'white' } },
              error: { iconTheme: { primary: 'var(--danger)', secondary: 'white' } },
            }}>
              {(item) => (
                // Xabar ustiga bosilsa yopiladi
                <div onClick={() => { if (item.type !== 'loading') toast.dismiss(item.id); }} style={{ cursor: 'pointer' }}>
                  <ToastBar toast={item} />
                </div>
              )}
            </Toaster>
            <Layout>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/snapshot" element={<Snapshot />} />
                <Route path="/create" element={<CreateListing />} />
                <Route path="/listings" element={<Listings />} />
                <Route path="/approved" element={<Approved />} />
                <Route path="/bl" element={<BLLevel />} />
                <Route path="/history" element={<TxHistory />} />
                <Route path="/about" element={<About />} />
                <Route path="/vault" element={<Vault />} />
                <Route path="/listing-market" element={<ListingMarket />} />
                <Route path="/listing-market-listings" element={<ListingMarketListings />} />
                <Route path="/listing-market-positions" element={<ListingMarketPositions />} />
                <Route path="/listing-market-seller-positions" element={<ListingMarketSellerPositions />} /><Route path="/listing-market-liquidations" element={<ListingMarketLiquidations />} /><Route path="/listing-market-chart" element={<ListingMarketChart />} />
                
                <Route path="/tokenomics" element={<Tokenomics />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/whitepaper" element={<Whitepaper />} />
                <Route path="/admin" element={<Visits />} />
              </Routes>
            </Layout>
          </BrowserRouter>
        </Web3Provider>
      </LangProvider>
    </ThemeProvider>
  );
}
