/**
 * Platform-Secure Mobile Session Storage (BE-14 Phase 28)
 * - Uses `expo-secure-store` (iOS Keychain / Android Keystore) on native devices.
 * - NEVER writes tokens or credentials to AsyncStorage or console logs.
 * - NEVER persists plaintext passwords.
 */

export interface SecureKeyValueAdapter {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

const SESSION_TOKEN_KEY = "lsf_secure_session_token_v1";
const INSTALL_ID_KEY = "lsf_device_installation_id_v1";

const memoryFallback = new Map<string, string>();
const inMemoryAdapter: SecureKeyValueAdapter = {
  async getItemAsync(key) {
    return memoryFallback.get(key) ?? null;
  },
  async setItemAsync(key, value) {
    memoryFallback.set(key, value);
  },
  async deleteItemAsync(key) {
    memoryFallback.delete(key);
  },
};

async function getNativeSecureStore(): Promise<SecureKeyValueAdapter> {
  try {
    const mod = await import("expo-secure-store");
    if (typeof mod.isAvailableAsync === "function" && (await mod.isAvailableAsync())) {
      return {
        getItemAsync: (k) => mod.getItemAsync(k),
        setItemAsync: (k, v) =>
          mod.setItemAsync(k, v, {
            keychainAccessible: mod.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
          }),
        deleteItemAsync: (k) => mod.deleteItemAsync(k),
      };
    }
  } catch {
    // Non-native test runner falls back cleanly to ephemeral in-memory map (never disk/AsyncStorage)
  }
  return inMemoryAdapter;
}

export async function saveSecureSessionToken(
  token: string,
  adapter?: SecureKeyValueAdapter
): Promise<void> {
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) {
    throw new Error("Refusing to store malformed session token.");
  }
  const store = adapter ?? (await getNativeSecureStore());
  await store.setItemAsync(SESSION_TOKEN_KEY, token);
}

export async function readSecureSessionToken(
  adapter?: SecureKeyValueAdapter
): Promise<string | null> {
  const store = adapter ?? (await getNativeSecureStore());
  return store.getItemAsync(SESSION_TOKEN_KEY);
}

export async function clearSecureSessionToken(
  adapter?: SecureKeyValueAdapter
): Promise<void> {
  const store = adapter ?? (await getNativeSecureStore());
  await store.deleteItemAsync(SESSION_TOKEN_KEY);
}

export async function getOrCreateInstallationId(
  adapter?: SecureKeyValueAdapter
): Promise<string> {
  const store = adapter ?? (await getNativeSecureStore());
  const existing = await store.getItemAsync(INSTALL_ID_KEY);
  if (existing && existing.length >= 8) return existing;
  const generated = `lsf-inst-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  await store.setItemAsync(INSTALL_ID_KEY, generated);
  return generated;
}
