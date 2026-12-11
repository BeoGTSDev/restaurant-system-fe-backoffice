"use client";
import type { User } from "../types";


export default function AccessDenied({ user, onLogout }: { user: User; onLogout: () => void }) {
  return <main className="loginPage"><form onSubmit={event => { event.preventDefault(); onLogout(); }}>
    <div className="loginMark">ML</div>
    <p>MAISON LUCAS / KITCHEN</p>
    <h1>Kitchen access required</h1>
    <span>{user.fullName} / {user.role}</span>
    <div className="loginError">This role does not have the Update Order Status permission. Grant it in Roles &amp; Access or sign in with a kitchen account.</div>
    <button>Sign in with another account</button>
  </form></main>;
}
