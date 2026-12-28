// Asks our server for a new call. The server has the API key and the call settings.
export async function createCall(password: string): Promise<string> {
  const response = await fetch("/api/calls", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const { joinUrl, error } = await response.json().catch(() => ({}));
  if (!response.ok || !joinUrl) {
    throw new Error(error ?? `HTTP status ${response.status}`);
  }
  return joinUrl;
}
