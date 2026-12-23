"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import type { Station, KitchenItem, TableTicket, User, KitchenEvent } from "./types";
import ThemeSwitcher from "../../components/theme/ThemeSwitcher";
import LogsBoard from "./components/LogsBoard";
import ExpectedBoard from "./components/ExpectedBoard";
import StationBoard from "./components/StationBoard";
import AccessDenied from "./components/AccessDenied";
import Login from "./components/Login";
import CancelDialog, { type CancelApproval } from "./components/CancelDialog";


export default function DishUp() {
  const [hydrated, setHydrated] = useState(false);
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<"dine" | "desserts" | "fired" | "history" | "logs" | "station">("dine");
  const [stations, setStations] = useState<Station[]>([]);
  const [stationCode, setStationCode] = useState("HOT");
  const [items, setItems] = useState<KitchenItem[]>([]);
  const [tables, setTables] = useState<TableTicket[]>([]);
  const [clock, setClock] = useState(new Date());
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState<number | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [filter, setFilter] = useState("all");
  const [events, setEvents] = useState<KitchenEvent[]>([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [failOpen, setFailOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const stationsLoaded = useRef(false);
  const [focusTableId, setFocusTableId] = useState<number | null>(null);
  const canViewDishUp = Boolean(user?.permissions.some(permission => ["view_dishup", "manage_expeditor", "update_order_status"].includes(permission)));
  const canExpedite = Boolean(user?.permissions.some(permission => ["manage_expeditor", "update_order_status"].includes(permission)));
  // Same grants the backend requires from the person requesting a cancellation.
  const canCancel = Boolean(user?.permissions.some(permission => ["create_order", "update_order"].includes(permission)));
  const canWorkStation = Boolean(user?.permissions.some(permission => ["work_kitchen_station", "update_order_status"].includes(permission)));
  const canViewLogs = Boolean(user?.permissions.some(permission => ["view_kitchen_logs", "update_order_status"].includes(permission)));

  useEffect(() => {
    const restoreSession = window.setTimeout(() => {
      const savedUser = sessionStorage.getItem("dishup-user");
      setToken(sessionStorage.getItem("dishup-token") || "");
      setUser(savedUser ? JSON.parse(savedUser) : null);
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(restoreSession);
  }, []);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      // Station setup is fixed on the server, so the 2.5s refresh loads it only once.
      if (!stationsLoaded.current) {
        const config = await api("/kitchen/config", token);
        setStations(config.data.stations);
        stationsLoaded.current = true;
      }
      if (view === "logs") {
        const result = await api("/kitchen/logs", token);
        setEvents(result.data.events || []);
        setItems([]);
      } else if (view === "history") {
        const result = await api("/kitchen/history", token);
        setTables(result.data.tables || []); setItems(result.data.items || []);
      } else if (view !== "station") {
        const result = await api("/kitchen/expected", token);
        setTables(result.data.tables || []);
        setItems(result.data.items || []);
      } else {
        const result = await api(`/kitchen/stations/${stationCode}`, token);
        setTables([]);
        setItems(result.data.items || []);
      }
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to synchronize kitchen.");
    }
  }, [token, view, stationCode]);

  useEffect(() => {
    const initial = window.setTimeout(load, 0);
    const sync = window.setInterval(load, 2500);
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => { window.clearTimeout(initial); window.clearInterval(sync); window.clearInterval(timer); };
  }, [load]);

  useEffect(() => {
    if (!focusTableId || view === "logs") return;
    const timer = window.setTimeout(() => {
      document.getElementById(`ticket-${focusTableId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [focusTableId, view, tables]);

  // Screen action: changes and saves update station selection. It reads page state, may call the backend, and updates the UI state.
  const updateStationSelection = async (status: "Cooking" | "Pickup") => {
    const stationSelection = items.filter(item => selected.includes(item.id));
    const allowed = status === "Cooking"
      ? stationSelection.every(item => ["Fired", "Remake"].includes(item.status))
      : stationSelection.every(item => item.status === "Cooking");
    if (!stationSelection.length || !allowed) return;
    setUpdating(stationSelection[0].id);
    try {
      await api("/kitchen/actions", token, {
        method: "POST",
        body: JSON.stringify({
          itemIds: stationSelection.map(item => item.id),
          action: status === "Cooking" ? "COOK" : "PICKUP"
        })
      });
      setSelected([]);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update station items.");
    } finally { setUpdating(null); }
  };

  // Screen action: handles the run action action. It reads page state, may call the backend, and updates the UI state.
  const runAction = async (action: string, selectedReason = "") => {
    const allowed: Record<string, string[]> = {
      FIRE: ["Pending"], ASAP: ["Pending", "Fired", "Remake"], DONE: ["Pickup", "Ready"],
      FAIL: ["Fired", "Cooking", "Pickup", "Ready", "Served"]
    };
    const actionItems = tables.flatMap(table => table.items).filter(item => selected.includes(item.id));
    const selectedStatuses = actionItems.map(item => item.status);
    if (!selected.length || (allowed[action] && selectedStatuses.some(status => !allowed[action].includes(status)))) return;
    if (action === "RETURN" && actionItems.some(item => !item.previousStatus)) return;
    if (action === "FAIL" && !selectedReason) {
      setFailOpen(true);
      return;
    }
    setUpdating(selected[0]);
    try {
      await api(action === "RETURN" ? "/kitchen/return" : "/kitchen/actions", token, {
        method: "POST", body: JSON.stringify(action === "RETURN" ? { itemIds: selected } : { itemIds: selected, action, reason: selectedReason })
      });
      setFailOpen(false); setSelected([]); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Kitchen action failed."); }
    finally { setUpdating(null); }
  };

  // Screen action: sends the selected items with the supervisor approval. Errors go back to the dialog.
  const confirmCancel = async (approval: CancelApproval) => {
    await api("/kitchen/actions", token, {
      method: "POST", body: JSON.stringify({ itemIds: selected, action: "CANCEL", ...approval })
    });
    setCancelOpen(false); setSelected([]); await load();
  };

  if (!hydrated) return null;

  if (token && user && !canViewDishUp) {
    return <AccessDenied user={user} onLogout={() => {
      sessionStorage.removeItem("dishup-token");
      sessionStorage.removeItem("dishup-user");
      setToken("");
      setUser(null);
    }} />;
  }

  if (!token || !user) return <Login onSuccess={(nextToken, nextUser) => {
    sessionStorage.setItem("dishup-token", nextToken);
    sessionStorage.setItem("dishup-user", JSON.stringify(nextUser));
    setToken(nextToken); setUser(nextUser);
  }} />;
  const selectedItems = tables.flatMap(table => table.items).filter(item => selected.includes(item.id));
  const selectedStatuses = selectedItems.map(item => item.status);
  // Screen action: runs the action enabled step. It reads page state, may call the backend, and updates the UI state.
  const actionEnabled = (action: string) => {
    const allowed: Record<string, string[]> = {
      FIRE: ["Pending"], ASAP: ["Pending", "Fired", "Remake"], DONE: ["Pickup", "Ready"],
      FAIL: ["Fired", "Cooking", "Pickup", "Ready", "Served"],
      CANCEL: ["Pending", "Fired", "Cooking", "Pickup", "Ready", "Remake"],
      RETURN: ["Pending", "Fired", "Cooking", "Pickup", "Ready", "Served", "Remake", "Cancelled"]
    };
    if (!selectedStatuses.length) return false;
    if (action === "RETURN") return selectedItems.every(item => Boolean(item.previousStatus));
    return selectedStatuses.every(status => allowed[action].includes(status));
  };

  return <main className={`kds ${view === "station" ? "stationMode" : ""}`}>
    {view === "station" ? <header className="stationHeader">
      <div><small>MAISON LUCAS / KITCHEN STATION</small><h1>{stations.find(station => station.code === stationCode)?.name || stationCode}</h1></div>
      <div className="stationCommands">
        <button disabled={!selected.length || !items.filter(item => selected.includes(item.id)).every(item => ["Fired","Remake"].includes(item.status))} onClick={() => updateStationSelection("Cooking")}>START COOKING</button>
        <button disabled={!selected.length || !items.filter(item => selected.includes(item.id)).every(item => item.status === "Cooking")} onClick={() => updateStationSelection("Pickup")}>READY TO PICKUP</button>
        <button className="stationDeselect" disabled={!selected.length} onClick={() => setSelected([])}>DESELECT</button>
      </div>
      <div className="stationClock"><small>{clock.toLocaleDateString("en-US", { weekday:"short", month:"short", day:"2-digit" })}</small><b>{clock.toLocaleTimeString("en-GB", { hour:"2-digit", minute:"2-digit" })}</b></div>
      <ThemeSwitcher />
      <div className="profileMenu">
        <button className="avatarButton" onClick={() => setProfileOpen(value => !value)}>{user.fullName.slice(0,1).toUpperCase()}</button>
        {profileOpen && <div className="profileDropdown"><b>{user.fullName}</b><small>{user.role}</small>
          <button onClick={() => { setView("dine"); setProfileOpen(false); }}>Return to Expeditor</button>
          {canWorkStation && <><p>SWITCH STATION</p><div className="stationChoices">{stations.map(station => <button key={station.code} onClick={() => { setStationCode(station.code); setProfileOpen(false); }}>{station.name}</button>)}</div></>}
          <button onClick={() => { sessionStorage.clear(); setToken(""); setUser(null); }}>Logout</button>
        </div>}
      </div>
    </header> : <header className="topbar">
      <div className="dateClock"><small>{clock.toLocaleDateString("en-US", { weekday:"short", month:"short", day:"2-digit" })}</small><b>{clock.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</b></div>
      <nav className="viewSwitch">{[
        ["dine","Dine-in","◉",tables.length],["desserts","Desserts","△",items.filter(item => /dessert|pastry|cake/i.test(item.categoryName)).length],
        ["fired","Fired","♨",items.filter(item => ["Fired","Cooking","Pickup","Remake"].includes(item.status)).length],
        ["history","History","▣",0],["logs","Logs","◷",events.length]
      ].filter(([key]) => !["desserts", "fired"].includes(String(key)) && (key !== "logs" || canViewLogs)).map(([key,label,icon,count]) => <button key={String(key)} className={view === key ? "active" : ""} onClick={() => { setView(key as typeof view); setSelected([]); setFocusTableId(null); }}>
        <i>{icon}</i><span>{label}</span>{Number(count) > 0 && <em>{count}</em>}
      </button>)}</nav>
      {canExpedite && <div className={`commandBar ${selected.length ? "enabled" : "disabled"}`} aria-disabled={!selected.length}>
        <button disabled={!actionEnabled("FIRE")} className="fire" onClick={() => runAction("FIRE")}>FIRE</button><button disabled={!actionEnabled("ASAP")} className="asap" onClick={() => runAction("ASAP")}>ASAP</button>
        <button disabled={!actionEnabled("DONE")} className="done" onClick={() => runAction("DONE")}>DONE</button><button disabled={!actionEnabled("FAIL")} className="fail" onClick={() => setFailOpen(true)}>FAIL</button>
        {canCancel && <button disabled={!actionEnabled("CANCEL")} className="iconCommand cancel" title="Cancel" onClick={() => setCancelOpen(true)}>×</button>}
        <button disabled={!actionEnabled("RETURN")} className="iconCommand" title="Return" onClick={() => runAction("RETURN")}>↶</button>
      </div>}
      <ThemeSwitcher />
      <div className="profileMenu">
        <button className="avatarButton" onClick={() => setProfileOpen(value => !value)}>{user.fullName.slice(0,1).toUpperCase()}</button>
        {profileOpen && <div className="profileDropdown"><b>{user.fullName}</b><small>{user.role}</small>
          <button onClick={() => { setView("dine"); setProfileOpen(false); }}>Join Expeditor</button>
          {canWorkStation && <><p>JOIN STATION</p>
          <div className="stationChoices">{stations.map(station => <button key={station.code} onClick={() => { setStationCode(station.code); setView("station"); setProfileOpen(false); }}>{station.name}</button>)}</div></>}
          <button onClick={() => { sessionStorage.clear(); setToken(""); setUser(null); }}>Logout</button>
        </div>}
      </div>
    </header>}

    {error && <div className="errorbar">{error}<button onClick={load}>Retry</button></div>}

    {failOpen && <div className="failOverlay" role="presentation" onMouseDown={() => setFailOpen(false)}>
      <section className="failDialog" role="dialog" aria-modal="true" aria-label="Select remake reason" onMouseDown={event => event.stopPropagation()}>
        <header><div><small>REMAKE ITEM</small><h2>Select failure reason</h2></div><button onClick={() => setFailOpen(false)}>×</button></header>
        <p>Tap one reason to send the selected item(s) back as an ASAP remake.</p>
        <div>{["Skill fail","Ingredient fail","Quality fail","Temperature fail","Dropped or damaged","Guest request"].map(reason =>
          <button key={reason} onClick={() => runAction("FAIL", reason)}>{reason}</button>)}</div>
      </section>
    </div>}

    {cancelOpen && <CancelDialog count={selected.length} onClose={() => setCancelOpen(false)} onConfirm={confirmCancel} />}

    {view === "logs" ? <LogsBoard events={events} filter={filter} onFilter={setFilter} onOpen={async event => {
      setFocusTableId(event.tableId);
      setFilter("all");
      const expected = await api("/kitchen/expected", token);
      setView((expected.data.tables || []).some((table: TableTicket) => table.tableId === event.tableId) ? "dine" : "history");
    }} /> : view !== "station"
      ? <ExpectedBoard tables={tables} selected={selected} onSelect={id => canExpedite && setSelected(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id])} mode={view} filter={filter} onFilter={setFilter} onClear={() => setSelected([])} />
      : <StationBoard items={items} updating={updating} selected={selected} onSelect={id => setSelected(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id])} />}
  </main>;
}
