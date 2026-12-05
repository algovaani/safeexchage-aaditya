import { PlatformSettings } from '../models/PlatformSettings.js';
import { roundMoney } from '../utils/money.js';
import { canUseUniqueAddressDerivation } from './depositAddressDerivation.js';

const SETTINGS_KEY = 'platform';

export async function getPlatformSettings({ includeSecrets = false } = {}) {
  let query = PlatformSettings.findOne({ key: SETTINGS_KEY });
  if (includeSecrets) {
    query = query.select('+bnbPrivateKey +ethPrivateKey +trcPrivateKey +evmMnemonic');
  }
  let doc = await query.lean();
  if (!doc) {
    doc = (await PlatformSettings.create({
      key: SETTINGS_KEY,
      bnbWalletAddress: process.env.PLATFORM_USDT_ADDRESS || '',
      ethWalletAddress: process.env.PLATFORM_USDT_ADDRESS || '',
      trcWalletAddress: process.env.PLATFORM_USDT_ADDRESS || '',
      usdtWalletAddress: process.env.PLATFORM_USDT_ADDRESS || '',
      bankName: process.env.PLATFORM_BANK_NAME || '',
      bankAccountNumber: process.env.PLATFORM_BANK_ACCOUNT || '',
      bankIfsc: process.env.PLATFORM_BANK_IFSC || '',
      bankAccountHolder: process.env.PLATFORM_BANK_HOLDER || '',
      bankUpiId: '',
      bankQrCode: '',
      showAdminPaymentAccount: true,
      depositMode: 'manual',
    })).toObject();
  }
  return doc;
}

/** On-chain auto-credit (Moralis/Tatum) removed — deposits are always manual admin credit. */
export function isManualDepositMode() {
  return true;
}

export function formatBankSettings(doc) {
  const isVisible = doc.showAdminPaymentAccount !== false;
  return {
    name: doc.bankName || process.env.PLATFORM_BANK_NAME || '',
    account: doc.bankAccountNumber || process.env.PLATFORM_BANK_ACCOUNT || '',
    ifsc: doc.bankIfsc || process.env.PLATFORM_BANK_IFSC || '',
    branch: doc.bankBranch || '',
    holder: doc.bankAccountHolder || process.env.PLATFORM_BANK_HOLDER || '',
    upiId: doc.bankUpiId || '',
    qrCode: doc.bankQrCode || '',
    showAccount: isVisible,
    showAdminPaymentAccount: isVisible,
  };
}

export function formatPublicSettings(doc) {
  const isVisible = doc.showAdminPaymentAccount !== false;
  const baseRate = roundMoney(Number(doc.usdtInrRate ?? 83.5));
  const rawDepositRate = Number(doc.cashInPersonDepositRate);
  const rawWithdrawRate = Number(doc.cashInPersonWithdrawRate);
  const depositRate = Number.isFinite(rawDepositRate) && rawDepositRate > 0 ? roundMoney(rawDepositRate) : baseRate;
  const withdrawRate = Number.isFinite(rawWithdrawRate) && rawWithdrawRate > 0 ? roundMoney(rawWithdrawRate) : baseRate;

  return {
    bnbWalletAddress: doc.bnbWalletAddress || '',
    ethWalletAddress: doc.ethWalletAddress || '',
    usdtWalletAddress: doc.usdtWalletAddress || '',
    trcWalletAddress: doc.trcWalletAddress || '',
    depositMode: 'manual',
    manualDeposits: true,
    bank: formatBankSettings(doc),
    showAdminPaymentAccount: isVisible,
    hasBnbPrivateKey: Boolean(doc.bnbPrivateKey),
    hasEthPrivateKey: Boolean(doc.ethPrivateKey),
    hasTrcPrivateKey: Boolean(doc.trcPrivateKey),
    hasEvmMnemonic: canUseUniqueAddressDerivation(doc),
    referralRewardUsdt: roundMoney(Number(doc.referralRewardUsdt ?? 0)),
    usdtInrRate: baseRate,
    cashInPersonDepositRate: depositRate,
    cashInPersonWithdrawRate: withdrawRate,
    updatedAt: doc.updatedAt,
  };
}

/** Full settings for admin UI — includes secret values (never expose on public routes). */
export function formatAdminSettings(doc) {
  const isVisible = doc.showAdminPaymentAccount !== false;
  return {
    ...formatPublicSettings(doc),
    showAdminPaymentAccount: isVisible,
    bankName: doc.bankName || '',
    bankAccountNumber: doc.bankAccountNumber || '',
    bankIfsc: doc.bankIfsc || '',
    bankBranch: doc.bankBranch || '',
    bankAccountHolder: doc.bankAccountHolder || '',
    bankUpiId: doc.bankUpiId || '',
    bankQrCode: doc.bankQrCode || '',
    bnbPrivateKey: doc.bnbPrivateKey || '',
    ethPrivateKey: doc.ethPrivateKey || '',
    trcPrivateKey: doc.trcPrivateKey || '',
    evmMnemonic: doc.evmMnemonic || '',
  };
}

export async function updatePlatformSettings(adminUserId, body) {
  const allowed = [
    'bnbWalletAddress',
    'ethWalletAddress',
    'usdtWalletAddress',
    'trcWalletAddress',
    'depositMode',
    'bankName',
    'bankAccountNumber',
    'bankIfsc',
    'bankBranch',
    'bankAccountHolder',
    'bankUpiId',
    'bankQrCode',
    'showAdminPaymentAccount',
    'bnbPrivateKey',
    'ethPrivateKey',
    'trcPrivateKey',
    'evmMnemonic',
    'referralRewardUsdt',
    'usdtInrRate',
    'cashInPersonDepositRate',
    'cashInPersonWithdrawRate',
  ];

  const update = { updatedBy: adminUserId };
  const secretKeys = new Set(['bnbPrivateKey', 'ethPrivateKey', 'trcPrivateKey', 'evmMnemonic']);
  for (const key of allowed) {
    if (body[key] === undefined) continue;
    if (key === 'referralRewardUsdt') {
      const num = Number(body[key]);
      update[key] = roundMoney(Number.isFinite(num) && num > 0 ? num : 0);
      continue;
    }
    if (key === 'usdtInrRate') {
      const num = Number(body[key]);
      update[key] = roundMoney(Number.isFinite(num) && num >= 1 ? num : 83.5);
      continue;
    }
    if (key === 'cashInPersonDepositRate' || key === 'cashInPersonWithdrawRate') {
      const num = Number(body[key]);
      update[key] = roundMoney(Number.isFinite(num) && num >= 0 ? num : 0);
      continue;
    }
    if (key === 'showAdminPaymentAccount') {
      update[key] = Boolean(body[key]);
      continue;
    }
    if (key === 'depositMode') {
      update[key] = 'manual';
      continue;
    }
    let val = String(body[key] || '').trim();
    if (key === 'trcWalletAddress' || key === 'usdtWalletAddress') {
      val = val.replace(/\s+/g, '');
    }
    if (secretKeys.has(key)) {
      if (val) update[key] = val;
    } else {
      update[key] = val;
    }
  }

  await PlatformSettings.findOneAndUpdate(
    { key: SETTINGS_KEY },
    { $set: update, $setOnInsert: { key: SETTINGS_KEY } },
    { upsert: true, new: true, runValidators: true }
  );

  const doc = await PlatformSettings.findOne({ key: SETTINGS_KEY }).select(
    '+bnbPrivateKey +ethPrivateKey +trcPrivateKey +evmMnemonic'
  );

  if (!isManualDepositMode()) {
    const { refreshAllUserDepositAddresses } = await import('./userDepositAddressService.js');
    await refreshAllUserDepositAddresses().catch((err) => {
      console.error('[platformSettings] address refresh failed:', err.message);
    });
  }

  return doc;
}

export function chainPlatformAddress(settings, chain) {
  const map = {
    BNB: settings.bnbWalletAddress,
    ETH: settings.ethWalletAddress,
    TRC: settings.trcWalletAddress || settings.usdtWalletAddress,
  };
  let addr = String(map[chain] || '').trim();
  if (chain === 'TRC') addr = addr.replace(/\s+/g, '');
  return addr;
}

export function platformDepositAddress(settings, chain, currency = '') {
  const upper = String(chain || '').toUpperCase();
  const cur = String(currency || '').toUpperCase();
  if (cur === 'USDT' && settings.usdtWalletAddress) {
    return String(settings.usdtWalletAddress).trim();
  }
  return chainPlatformAddress(settings, upper);
}
