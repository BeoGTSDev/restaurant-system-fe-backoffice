"use client";
import { useState } from "react";
import { staffLogin } from "../api";
import { API } from "../../../config/api";
import type { User } from "../types";


export default function Login({ onSuccess }: { onSuccess: (token: string, user: User) => void }) {
  const [staffCode, setStaffCode] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Screen action: handles the submit action. It reads page state, may call the backend, and updates the UI state.
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const response = await staffLogin(staffCode, pin);
      const json = await response.json();
      if (!response.ok) throw new Error(json.message || "Login failed.");
      if (!json.user.permissions.some((permission: string) => ["view_dishup", "manage_expeditor", "update_order_status"].includes(permission))) throw new Error("This account cannot operate Dish Up.");
      onSuccess(json.token, json.user);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Login failed.";
      setError(message === "Failed to fetch"
        ? `Cannot reach the kitchen service at ${API}. Check that the backend is running, then try again.`
        : message);
    }
    finally { setLoading(false); }
  };
  return <main className="loginPage"><form onSubmit={submit}>
    <div className="loginMark">ML</div><p>MAISON LUCAS / KITCHEN</p><h1>Dish Up</h1><span>Kitchen service and station coordination</span>
    {error && <div className="loginError" role="alert" aria-live="polite">{error}</div>}
    <label>Staff code<input value={staffCode} onChange={event => setStaffCode(event.target.value)} placeholder="0001" autoFocus /></label>
    <label>4-digit PIN<input value={pin} onChange={event => setPin(event.target.value)} type="password" inputMode="numeric" maxLength={4} placeholder="----" /></label>
    <button disabled={loading}>{loading ? "Signing in..." : "Open kitchen display"}</button>
  </form></main>;
}
