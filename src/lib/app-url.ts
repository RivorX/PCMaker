/** Public URL used in links sent by the server. Never derive this from a request host. */
export function getAppUrl(): string | undefined {
  const configuredUrl = process.env.APP_URL?.trim();
  if (configuredUrl) return configuredUrl;

  if (process.env.RENDER === "true") {
    return process.env.RENDER_EXTERNAL_URL?.trim() || undefined;
  }

  // `dev:local` binds to port 3001; the regular dev server and Compose use 3000.
  return process.env.PCMAKER_LOCAL === "true"
    ? "http://127.0.0.1:3001"
    : "http://localhost:3000";
}
