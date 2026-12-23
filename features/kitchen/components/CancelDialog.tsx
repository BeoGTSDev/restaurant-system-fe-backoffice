"use client";
import { useState, type FormEvent } from "react";

export type CancelApproval = { approverStaffCode: string; approverPin: string; reason: string };

const REASONS = ["Guest changed their mind", "Wrong item ordered", "Duplicate order", "Kitchen unavailable", "Quality issue", "Staff entry error"];

export default function CancelDialog({ count, onClose, onConfirm }: {
  count: number;
  onClose: () => void;
  onConfirm: (approval: CancelApproval) => Promise<void>;
}) {
  const [staffCode, setStaffCode] = useState("");
  const [pin, setPin] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = Boolean(count && staffCode.trim() && pin.length === 4 && reason) && !busy;

  // Screen action: submits the approval and keeps the dialog open when the server refuses it.
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError("");
    try {
      await onConfirm({ approverStaffCode: staffCode.trim(), approverPin: pin, reason });
    } catch (cause) {
      setPin("");
      setError(cause instanceof Error ? cause.message : "Could not cancel the selected items.");
      setBusy(false);
    }
  };

  return <div className="failOverlay" role="presentation" onMouseDown={onClose}>
    <section className="failDialog" role="dialog" aria-modal="true" aria-label="Cancel items" onMouseDown={event => event.stopPropagation()}>
      <header><div><small>CANCEL {count} ITEM{count === 1 ? "" : "S"}</small><h2>Supervisor approval</h2></div><button type="button" aria-label="Close" onClick={onClose}>×</button></header>
      <p>A Leader, Assistant Manager, RM or Admin other than you must approve this.</p>
      <form className="cancelForm" onSubmit={submit}>
        <label>Staff code<input autoFocus autoComplete="off" value={staffCode} onChange={event => setStaffCode(event.target.value)} /></label>
        <label>4-digit PIN<input type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={event => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))} /></label>
        {REASONS.map(option => <button key={option} type="button" aria-pressed={reason === option} onClick={() => setReason(option)}>{option}</button>)}
        {error && <strong role="alert">{error}</strong>}
        <button type="submit" className="cancelConfirm" disabled={!ready}>{busy ? "Cancelling..." : "Confirm cancellation"}</button>
      </form>
    </section>
  </div>;
}
