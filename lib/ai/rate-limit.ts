type WindowCounter = {
  count: number;
  resetAt: number;
};

export type RateLimitDecision =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number };

type CharacterRateLimiterOptions = {
  windowMs: number;
  perClientMax: number;
  globalMax: number;
  maxTrackedClients: number;
};

const DEFAULT_OPTIONS: CharacterRateLimiterOptions = {
  windowMs: 60_000,
  perClientMax: 8,
  globalMax: 100,
  maxTrackedClients: 2_048,
};

/**
 * A deliberately small, bounded, process-local abuse guard. It reduces
 * accidental or low-effort request bursts, but deployments must also enable
 * a shared rate limit at the hosting/proxy layer because serverless instances
 * do not share this state.
 */
export class CharacterRateLimiter {
  private readonly options: CharacterRateLimiterOptions;
  private readonly clients = new Map<string, WindowCounter>();
  private global: WindowCounter = { count: 0, resetAt: 0 };
  private checks = 0;

  constructor(options: Partial<CharacterRateLimiterOptions> = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  check(clientKey: string, now = Date.now()): RateLimitDecision {
    this.checks += 1;
    if (this.checks % 64 === 0) this.pruneExpired(now);

    this.global = currentWindow(this.global, now, this.options.windowMs);

    const boundedKey = this.resolveClientBucket(clientKey, now);
    const existing = this.clients.get(boundedKey) ?? { count: 0, resetAt: 0 };
    const client = currentWindow(existing, now, this.options.windowMs);
    this.clients.set(boundedKey, client);

    const globalBlocked = this.global.count >= this.options.globalMax;
    const clientBlocked = client.count >= this.options.perClientMax;
    if (globalBlocked || clientBlocked) {
      const resetAt = Math.max(
        globalBlocked ? this.global.resetAt : now,
        clientBlocked ? client.resetAt : now,
      );
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1_000)),
      };
    }

    this.global.count += 1;
    client.count += 1;
    return { allowed: true };
  }

  private resolveClientBucket(clientKey: string, now: number): string {
    if (this.clients.has(clientKey)) return clientKey;
    if (this.clients.size < this.options.maxTrackedClients) return clientKey;

    this.pruneExpired(now);
    return this.clients.size < this.options.maxTrackedClients
      ? clientKey
      : '__overflow__';
  }

  private pruneExpired(now: number): void {
    for (const [key, counter] of this.clients) {
      if (counter.resetAt <= now) this.clients.delete(key);
    }
  }
}

function currentWindow(
  counter: WindowCounter,
  now: number,
  windowMs: number,
): WindowCounter {
  return counter.resetAt > now
    ? counter
    : { count: 0, resetAt: now + windowMs };
}

function plausibleAddress(value: string | null): string | null {
  if (!value) return null;
  const candidate = value.split(',', 1)[0]?.trim();
  if (!candidate || candidate.length > 64) return null;
  return /^[0-9a-f:.]+$/i.test(candidate) ? candidate.toLowerCase() : null;
}

/**
 * Derive a client bucket from platform-injected headers only.
 *
 * `cf-connecting-ip` is intentionally not trusted by default — without
 * Cloudflare in front of the app it is fully client-controlled and would
 * make per-client limits inert. Set POLYME_TRUST_CLOUDFLARE=1 when the
 * deployment actually terminates TLS at Cloudflare.
 */
export function characterRateLimitKey(
  request: Request,
  userId?: string,
): string {
  const clientKey = (() => {
    if (process.env.POLYME_TRUST_CLOUDFLARE === '1') {
      const cloudflare = plausibleAddress(
        request.headers.get('cf-connecting-ip'),
      );
      if (cloudflare) return cloudflare;
    }

    return (
      plausibleAddress(request.headers.get('x-real-ip')) ??
      plausibleAddress(request.headers.get('x-forwarded-for')) ??
      '__unknown__'
    );
  })();

  return userId ? `user:${userId}|client:${clientKey}` : clientKey;
}

export const characterRateLimiter = new CharacterRateLimiter();
