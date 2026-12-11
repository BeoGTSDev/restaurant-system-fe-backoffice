import { API } from "../../config/api";

export async function api(path: string, token: string, options: RequestInit = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(options.headers || {}) },
    cache: "no-store"
  });
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(response.status === 404
      ? "Kitchen service is currently unavailable. Please try again shortly."
      : `Kitchen API returned an invalid response (${response.status}).`);
  }
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || "Kitchen request failed.");
  return json;
}


export function staffLogin(staffCode: string, pin: string) {
  return fetch(`${API}/auth/staff-login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ staffCode, pin }) });
}
