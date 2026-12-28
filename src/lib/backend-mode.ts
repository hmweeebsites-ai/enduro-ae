// Decides whether this server really holds the backend's private key.
// A copy hosted elsewhere may have the variable filled with the public key by mistake;
// that key cannot save orders, so such a server must use the Lovable-hosted endpoints.

/** True only for a genuine private (service role) key, never for a public/anon key. */
export function isPrivateBackendKey(key: string | undefined): boolean {
  if (!key) return false;
  if (key.startsWith("sb_secret_")) return true;
  if (key.startsWith("sb_publishable_")) return false;
  const payload = key.split(".")[1];
  if (!payload) return false;
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return (JSON.parse(json) as { role?: unknown }).role === "service_role";
  } catch {
    return false;
  }
}

/** Server-only: true when this server must send order work to the Lovable-hosted backend. */
export function usesRemoteBackend(): boolean {
  return !isPrivateBackendKey(process.env["SUPABASE_SERVICE_ROLE_KEY"]);
}
