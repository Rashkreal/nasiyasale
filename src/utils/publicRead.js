// E'lonlarni o'qish uchun hamyon RPC'siga bog'lanmaydi: ochiq RPC'lar
// navbat bilan sinab ko'riladi (biri javob bermasa, keyingisi).
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, CONTRACT_ABI, ARBITRUM_ONE } from '../abi/contract';

const RPCS = [
  ARBITRUM_ONE.rpcUrl,
  'https://rpc.ankr.com/arbitrum/e531710028d0852baae1e1de9993017d4025b2d30d21d0ac5f812150724416b5',
];

let contracts;
function getContracts() {
  if (!contracts) {
    contracts = RPCS.map((url) => new ethers.Contract(
      CONTRACT_ADDRESS,
      CONTRACT_ABI,
      new ethers.JsonRpcProvider(url, ARBITRUM_ONE.chainId, { staticNetwork: true, batchMaxCount: 1 })
    ));
  }
  return contracts;
}

const withTimeout = (promise, ms) => new Promise((resolve, reject) => {
  const id = setTimeout(() => reject(new Error('RPC timeout')), ms);
  promise.then(
    (v) => { clearTimeout(id); resolve(v); },
    (e) => { clearTimeout(id); reject(e); }
  );
});

export async function publicRead(method, ...args) {
  const list = getContracts();
  let lastError;
  for (let i = 0; i < 4; i++) {
    try {
      return await withTimeout(list[i % list.length][method](...args), 8000);
    } catch (e) {
      lastError = e;
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw lastError;
}
