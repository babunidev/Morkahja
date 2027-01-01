/**
 * The address the API listens on. Default 127.0.0.1: the reverse proxy, the
 * Vite dev server (also for `npm run dev:phone`), the bots and the admin tool
 * all run on the same host. `MORKAHJA_API_HOST` names another address when the
 * proxy runs elsewhere (then set `TRUST_PROXY` too); `0.0.0.0` is every IPv4 one.
 */
export function resolveListenHost(value: string | undefined): string {
  return value?.trim() || '127.0.0.1';
}
