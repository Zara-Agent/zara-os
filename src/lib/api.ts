// Thin fetch wrappers. credentials:"include" so the zara_session cookie rides
// along once logged in. In dev the Vite proxy makes these same-origin.
export function apiGet(path: string): Promise<Response> {
  return fetch(path, { credentials: "include" });
}

export function apiPost(path: string, body?: unknown): Promise<Response> {
  return fetch(path, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
