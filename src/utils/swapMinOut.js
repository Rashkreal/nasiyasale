import { ethers } from 'ethers';

// Svop himoyasi: Chainlink narxi bo'yicha kutilgan miqdordan eng ko'pi bilan
// 1% kam qabul qilinadi (kontraktning o'z chegarasi 5%).
const SLIPPAGE_BPS = 100n;
const BPS = 10000n;
const USDC_ID = 2;
const UNIT = [10n ** 8n, 10n ** 18n]; // 0 = WBTC, 1 = WETH

const ABI = [
  'function positions(uint256) external view returns (address buyer, address seller, uint256 priceUSDC, uint256 dueDate, uint8 collateralTokenId, uint256 collateralAmount, uint16 bufferBps, uint8 status)',
  'function getTokenPriceUSDC(uint8 tokenId) external view returns (uint256)',
  'function PROTOCOL_FEE_BPS() external view returns (uint16)',
];

export async function swapMinOut(dexAddress, runner, positionId, targetTokenId) {
  const dex = new ethers.Contract(dexAddress, ABI, runner);
  const [pos, feeBps] = await Promise.all([dex.positions(positionId), dex.PROTOCOL_FEE_BPS()]);
  const from = Number(pos.collateralTokenId);
  const to = Number(targetTokenId);
  const amountIn = pos.collateralAmount - (pos.collateralAmount * BigInt(feeBps)) / BPS;
  const usdValue = from === USDC_ID ? amountIn : (amountIn * (await dex.getTokenPriceUSDC(from))) / UNIT[from];
  const expected = to === USDC_ID ? usdValue : (usdValue * UNIT[to]) / (await dex.getTokenPriceUSDC(to));
  return (expected * (BPS - SLIPPAGE_BPS)) / BPS;
}
