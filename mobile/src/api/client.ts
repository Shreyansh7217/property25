import { Platform } from "react-native";
import { resolveMobileConfig, type MobileRuntimeConfig } from "../config/env";

export type NormalizedApiErrorCode =
  | "NETWORK_OFFLINE"
  | "TIMEOUT"
  | "CONFIG_ERROR"
  | "UNAUTHENTICATED"
  | "FEATURE_LOCKED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "SERVER_ERROR"
  | "INVALID_RESPONSE";

export class MobileApiError extends Error {
  public readonly status: number;
  public readonly code: NormalizedApiErrorCode;
  public readonly retryable: boolean;

  constructor(
    message: string,
    status: number,
    code: NormalizedApiErrorCode,
    retryable = false
  ) {
    super(message);
    this.name = "MobileApiError";
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, string | number | boolean | Array<string | number> | undefined | null>;
  body?: unknown;
  bearerToken?: string | null;
  timeoutMs?: number;
  maxRetries?: number;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
  configOverride?: MobileRuntimeConfig;
}

function buildUrl(
  baseUrl: string,
  path: string,
  query?: ApiRequestOptions["query"]
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${baseUrl}${normalizedPath}`);
  if (query) {
    for (const [key, val] of Object.entries(query)) {
      if (val === undefined || val === null || val === "") continue;
      if (Array.isArray(val)) {
        for (const item of val) {
          url.searchParams.append(key, String(item));
        }
      } else {
        url.searchParams.set(key, String(val));
      }
    }
  }
  return url.toString();
}

function mapStatusToCode(status: number, serverError?: string): NormalizedApiErrorCode {
  if (serverError === "FEATURE_LOCKED") return "FEATURE_LOCKED";
  if (status === 401) return "UNAUTHENTICATED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 429) return "RATE_LIMITED";
  if (status === 400 || status === 422) return "VALIDATION_ERROR";
  return "SERVER_ERROR";
}

function resolvePlatformClientHeader(): string {
  const os = typeof Platform?.OS === "string" ? Platform.OS : "native";
  if (os === "ios") return "mobile-native-ios";
  if (os === "android") return "mobile-native-android";
  return "mobile-native";
}

/**
 * Enterprise Mobile HTTPS API Client (BE-14 Phase 09)
 * - Configurable environment URL with strict production HTTPS enforcement.
 * - AbortController timeout + external cancellation propagation.
 * - Safe bounded retry strictly for idempotent GET requests ONLY (NEVER retries POST/PATCH/DELETE!).
 * - Never logs Authorization Bearer tokens.
 */
export async function mobileApiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const config = options.configOverride ?? resolveMobileConfig();
  if (!config.isConfigured || !config.apiBaseUrl) {
    throw new MobileApiError(
      config.configurationError || "Mobile backend URL is not configured.",
      0,
      "CONFIG_ERROR",
      false
    );
  }

  const method = options.method ?? "GET";
  const timeoutMs = options.timeoutMs ?? 12_000;
  // STRICT RULE: NEVER blindly retry non-idempotent mutations!
  const allowedRetries = method === "GET" ? Math.min(options.maxRetries ?? 2, 2) : 0;
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const url = buildUrl(config.apiBaseUrl, path, options.query);

  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-LSF-Client": resolvePlatformClientHeader(),
    "X-LSF-App-Version": config.appVersion,
  };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.bearerToken) {
    headers.Authorization = `Bearer ${options.bearerToken}`;
  }

  let attempt = 0;
  while (true) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onExternalAbort = () => controller.abort();
    options.signal?.addEventListener("abort", onExternalAbort, { once: true });

    try {
      const response = await fetchFn(url, {
        method,
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timer);
      options.signal?.removeEventListener("abort", onExternalAbort);

      let parsed: Record<string, unknown> | null = null;
      const text = await response.text();
      if (text) {
        try {
          parsed = JSON.parse(text) as Record<string, unknown>;
        } catch {
          if (response.ok) {
            throw new MobileApiError(
              "Server returned an invalid response payload.",
              response.status,
              "INVALID_RESPONSE",
              false
            );
          }
        }
      }

      if (!response.ok) {
        const serverErrorCode = typeof parsed?.error === "string" ? parsed.error : undefined;
        const message =
          (typeof parsed?.message === "string" && parsed.message) ||
          (typeof parsed?.error === "string" && parsed.error) ||
          `Request failed with status ${response.status}.`;
        const code = mapStatusToCode(response.status, serverErrorCode);
        const retryable = method === "GET" && (response.status >= 500 || response.status === 429);

        if (retryable && attempt < allowedRetries) {
          attempt += 1;
          await new Promise((r) => setTimeout(r, 250 * attempt));
          continue;
        }
        throw new MobileApiError(message, response.status, code, retryable);
      }

      if (parsed === null) {
        throw new MobileApiError(
          "Empty response received from server.",
          response.status,
          "INVALID_RESPONSE",
          false
        );
      }

      return parsed as T;
    } catch (err) {
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", onExternalAbort);

      if (err instanceof MobileApiError) {
        throw err;
      }

      const isAbort = err instanceof Error && err.name === "AbortError";
      if (options.signal?.aborted) {
        throw new MobileApiError("Request cancelled.", 0, "TIMEOUT", false);
      }

      if (attempt < allowedRetries) {
        attempt += 1;
        await new Promise((r) => setTimeout(r, 250 * attempt));
        continue;
      }

      if (isAbort) {
        throw new MobileApiError(
          "The request timed out. Please check your connection and try again.",
          0,
          "TIMEOUT",
          true
        );
      }

      throw new MobileApiError(
        "Unable to reach property25 servers. Please verify your internet connection.",
        0,
        "NETWORK_OFFLINE",
        true
      );
    }
  }
}
