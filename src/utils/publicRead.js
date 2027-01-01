// O'qishlar hamyon RPC'siga bog'lanmaydi: hamyon boshqa tarmoqda bo'lsa yoki
// uning RPC'si javob bermasa ham ishlaydi. Ochiq RPC'lar navbat bilan
// sinab ko'riladi (biri javob bermasa, keyingisi).
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, CONTRACT_ABI, ARBITRUM_ONE } from '../abi/contract';

const RPCS = [
  ARBITRUM_ONE.rpcUrl,
  'https://rpc.ankr.com/arbitrum/e531710028d0852baae1e1de9993017d4025b2d30d21d0ac5f812150724416b5',
];

const OPTIONS = { staticNetwork: true, batchMaxCount: 1 };

const withTimeout = (promise, ms) => new Promise((resolve, reject) => {
  const id = setTimeout(() => reject(new Error('RPC timeout')), ms);
  promise.then(
    (v) => { clearTimeout(id); resolve(v); },
    (e) => { clearTimeout(id); reject(e); }
  );
});

class FallbackRpcProvider extends ethers.JsonRpcProvider {
  constructor(urls) {
    super(urls[0], ARBITRUM_ONE.chainId, OPTIONS);
    this.backends = urls.map((u) => new ethers.JsonRpcProvider(u, ARBITRUM_ONE.chainId, OPTIONS));
  }

  async send(method, params) {
    let lastError;
    for (let i = 0; i < 4; i++) {
      try {
        return await withTimeout(this.backends[i % this.backends.length].send(method, params), 8000);
      } catch (e) {
        lastError = e;
        await new Promise((r) => setTimeout(r, 400 * (i + 1)));
      }
    }
    throw lastError;
  }
}

export const publicProvider = new FallbackRpcProvider(RPCS);

export const publicContract = new ethers.Contract(
  CONTRACT_ADDRESS,
  CONTRACT_ABI,
  publicProvider
);

export const publicRead = (method, ...args) => publicContract[method](...args);
