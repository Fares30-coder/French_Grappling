import type Purchases from 'react-native-purchases';
import type { CustomerInfo, PurchasesPackage } from 'react-native-purchases';

/** The entitlement unlocked by the one-time purchase, as named in RevenueCat. */
export const ENTITLEMENT = 'no_ads';

export type NoAds = {
  /** 'unknown' until the purchase status is read: neither ads nor consent form before that. */
  status: 'unknown' | 'free' | 'owned';
  /** From the store, in the user's currency. Null until it is known. */
  price: string | null;
  /** A purchase or a restore is running: one at a time, never two payments. */
  busy: boolean;
  /** False when nothing can be sold: Expo Go, or a build without its key. */
  available: boolean;
};

/** What to tell the user. Null: nothing, the screen already shows it or they cancelled. */
export type Message = { title: string; text: string } | null;

export type Sdk = Pick<
  typeof Purchases,
  | 'addCustomerInfoUpdateListener'
  | 'getCustomerInfo'
  | 'getOfferings'
  | 'purchasePackage'
  | 'restorePurchases'
  | 'PURCHASES_ERROR_CODE'
>;

/**
 * The RevenueCat key to use. Development always gets the Test Store, which never charges anyone. A
 * release without its own key sells nothing; with a Test Store key, the SDK would crash on purpose.
 */
export function storeKey(
  dev: boolean,
  testKey: string | undefined,
  releaseKey: string | undefined,
): string | null {
  const key = (dev ? testKey : releaseKey)?.trim();
  return key && (dev || !key.startsWith('test_')) ? key : null;
}

const owns = (info: CustomerInfo) => info.entitlements.active[ENTITLEMENT] !== undefined;

/** The "no ads" purchase: its status, buying it and restoring it. `sdk` is null when it can't run. */
export function createNoAds(sdk: Sdk | null) {
  let state: NoAds = {
    status: sdk ? 'unknown' : 'free',
    price: null,
    busy: false,
    available: sdk !== null,
  };
  const listeners = new Set<() => void>();
  const update = (patch: Partial<NoAds>) => {
    state = { ...state, ...patch };
    for (const listener of listeners) listener();
  };
  const apply = (info: CustomerInfo) => update({ status: owns(info) ? 'owned' : 'free' });

  let pack: PurchasesPackage | null = null;
  async function loadPackage(from: Sdk): Promise<PurchasesPackage | null> {
    // The "lifetime" package only: a subscription can never be sold by mistake.
    pack ??= (await from.getOfferings()).current?.lifetime ?? null;
    if (pack) update({ price: pack.product.priceString });
    return pack;
  }

  if (sdk) {
    sdk.addCustomerInfoUpdateListener(apply);
    // The SDK keeps the last known status on the phone: a purchase is recognized offline.
    sdk.getCustomerInfo().then(apply, () => {
      // First launch without network: no purchase is known. The listener corrects it later.
      if (state.status === 'unknown') update({ status: 'free' });
    });
    // Without network, the price is asked again when the button is pressed.
    loadPackage(sdk).catch(() => {});
  }

  async function run(action: (from: Sdk) => Promise<Message>): Promise<Message> {
    if (!sdk || state.busy) return null;
    update({ busy: true });
    try {
      return await action(sdk);
    } catch (error) {
      return messageFor((error as { code?: string } | null)?.code, sdk.PURCHASES_ERROR_CODE);
    } finally {
      update({ busy: false });
    }
  }

  return {
    get: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    buy: () =>
      run(async (from) => {
        const found = await loadPackage(from);
        if (!found) return UNAVAILABLE;
        const { customerInfo } = await from.purchasePackage(found);
        apply(customerInfo);
        return owns(customerInfo) ? null : NOT_ACTIVE;
      }),
    restore: () =>
      run(async (from) => {
        const info = await from.restorePurchases();
        apply(info);
        return owns(info) ? null : NOTHING_TO_RESTORE;
      }),
  };
}

const UNAVAILABLE = {
  title: 'Achat indisponible',
  text: "L'achat n'est pas disponible pour le moment. Réessaie plus tard.",
};
const NOT_ACTIVE = {
  title: 'Achat enregistré',
  text: "La pub n'est pas encore retirée. Essaie « Restaurer mes achats » dans un instant.",
};
const NOTHING_TO_RESTORE = {
  title: 'Aucun achat trouvé',
  text: "Vérifie que tu utilises le compte du store avec lequel tu as fait l'achat.",
};

function messageFor(code: string | undefined, codes: Sdk['PURCHASES_ERROR_CODE']): Message {
  switch (code) {
    case codes.PURCHASE_CANCELLED_ERROR:
      return null;
    case codes.PAYMENT_PENDING_ERROR:
      return {
        title: 'Achat en attente',
        text: 'La pub disparaîtra dès que le paiement sera validé.',
      };
    case codes.PRODUCT_ALREADY_PURCHASED_ERROR:
      return {
        title: 'Déjà acheté',
        text: 'Touche « Restaurer mes achats » : tu ne paieras pas une deuxième fois.',
      };
    case codes.NETWORK_ERROR:
    case codes.OFFLINE_CONNECTION_ERROR:
      return { title: 'Pas de connexion', text: 'Vérifie ta connexion, puis réessaie.' };
    default:
      return { title: 'Ça n’a pas marché', text: 'Réessaie dans un instant.' };
  }
}
