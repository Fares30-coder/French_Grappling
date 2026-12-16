import type { CustomerInfo } from 'react-native-purchases';
import { describe, expect, it, vi } from 'vitest';
import { createNoAds, ENTITLEMENT, type Sdk, storeKey } from './no-ads';

const info = (owned: boolean) =>
  ({ entitlements: { active: owned ? { [ENTITLEMENT]: {} } : {} } }) as unknown as CustomerInfo;
const codes = {
  PURCHASE_CANCELLED_ERROR: '1',
  PRODUCT_ALREADY_PURCHASED_ERROR: '6',
  NETWORK_ERROR: '10',
  PAYMENT_PENDING_ERROR: '20',
  OFFLINE_CONNECTION_ERROR: '35',
};
const lifetime = { product: { priceString: '4,99 €' } };

function setup(overrides: Record<string, unknown> = {}) {
  const sdk = {
    addCustomerInfoUpdateListener: vi.fn(),
    getCustomerInfo: vi.fn(async () => info(false)),
    getOfferings: vi.fn(async () => ({ current: { lifetime } })),
    purchasePackage: vi.fn(async () => ({ customerInfo: info(true) })),
    restorePurchases: vi.fn(async () => info(true)),
    PURCHASES_ERROR_CODE: codes,
    ...overrides,
  };
  return { sdk, noAds: createNoAds(sdk as unknown as Sdk) };
}
const settled = () => new Promise((resolve) => setTimeout(resolve));
const failing = (code: string) => async () => {
  throw Object.assign(new Error('store'), { code });
};

describe('storeKey', () => {
  it('uses the Test Store in development only', () => {
    expect(storeKey(true, 'test_a', 'appl_b')).toBe('test_a');
    expect(storeKey(false, 'test_a', 'appl_b')).toBe('appl_b');
    expect(storeKey(false, 'test_a', undefined)).toBeNull();
    expect(storeKey(false, 'test_a', 'test_a')).toBeNull();
    expect(storeKey(true, ' ', 'appl_b')).toBeNull();
  });
});

describe('purchase status', () => {
  it('is unknown until it has been read, then free or owned', async () => {
    for (const owned of [false, true]) {
      const { noAds } = setup({ getCustomerInfo: async () => info(owned) });
      expect(noAds.get().status).toBe('unknown');
      await settled();
      expect(noAds.get().status).toBe(owned ? 'owned' : 'free');
    }
  });

  it('follows the SDK, even when the first read fails', async () => {
    const { sdk, noAds } = setup({ getCustomerInfo: failing('10') });
    await settled();
    expect(noAds.get().status).toBe('free');
    const changed = vi.fn();
    noAds.subscribe(changed);
    sdk.addCustomerInfoUpdateListener.mock.calls[0]?.[0](info(true));
    expect(noAds.get().status).toBe('owned');
    expect(changed).toHaveBeenCalled();
  });

  it('never hides a purchase announced before a failed read', async () => {
    const { sdk, noAds } = setup({ getCustomerInfo: failing('10') });
    sdk.addCustomerInfoUpdateListener.mock.calls[0]?.[0](info(true));
    await settled();
    expect(noAds.get().status).toBe('owned');
  });

  it('is free, with nothing to sell, without the SDK', async () => {
    const noAds = createNoAds(null);
    expect(noAds.get()).toMatchObject({ status: 'free', available: false });
    expect(await noAds.buy()).toBeNull();
  });
});

describe('buying', () => {
  it("shows the store's price, then removes the ads", async () => {
    const { noAds } = setup();
    await settled();
    expect(noAds.get()).toMatchObject({ status: 'free', price: '4,99 €' });
    expect(await noAds.buy()).toBeNull();
    expect(noAds.get()).toMatchObject({ status: 'owned', busy: false });
  });

  it('never starts two purchases', async () => {
    const { sdk, noAds } = setup();
    await Promise.all([noAds.buy(), noAds.buy(), noAds.restore()]);
    expect(sdk.purchasePackage).toHaveBeenCalledTimes(1);
    expect(sdk.restorePurchases).not.toHaveBeenCalled();
  });

  it('says nothing when the user cancels, and keeps the ads', async () => {
    const { noAds } = setup({ purchasePackage: failing('1') });
    await settled();
    expect(await noAds.buy()).toBeNull();
    expect(noAds.get()).toMatchObject({ status: 'free', busy: false });
  });

  it('explains every other failure', async () => {
    for (const [code, title] of [
      ['20', 'Achat en attente'],
      ['6', 'Déjà acheté'],
      ['35', 'Pas de connexion'],
      ['2', 'Ça n’a pas marché'],
    ] as const) {
      const { noAds } = setup({ purchasePackage: failing(code) });
      expect((await noAds.buy())?.title).toBe(title);
      expect(noAds.get()).toMatchObject({ status: 'free', busy: false });
    }
  });

  it('asks for the price again after a failure, and sells nothing but the lifetime package', async () => {
    const getOfferings = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ current: { lifetime: null, monthly: {} } })
      .mockResolvedValue({ current: { lifetime } });
    const { sdk, noAds } = setup({ getOfferings });
    await settled();
    expect((await noAds.buy())?.title).toBe('Achat indisponible');
    expect(sdk.purchasePackage).not.toHaveBeenCalled();
    await noAds.buy();
    expect(noAds.get()).toMatchObject({ status: 'owned', price: '4,99 €' });
  });
});

describe('restoring', () => {
  it('removes the ads, or says that there is nothing to restore', async () => {
    const found = setup().noAds;
    expect(await found.restore()).toBeNull();
    expect(found.get().status).toBe('owned');
    const none = setup({ restorePurchases: async () => info(false) }).noAds;
    expect((await none.restore())?.title).toBe('Aucun achat trouvé');
    expect(none.get().status).toBe('free');
  });
});
