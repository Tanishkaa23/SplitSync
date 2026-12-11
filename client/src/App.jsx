import React, {useState, useEffect} from "react";
import {LayoutDashboard, Users, Receipt, ArrowLeftRight, Wallet, Plus, LogOut, Menu, X, RefreshCw} from "lucide-react";
import {api} from "./api";
import {Modal} from "./components/common/Modal";
import {Auth} from "./pages/Auth";
import {Dashboard} from "./pages/Dashboard";
import {GroupForm} from "./components/groups/GroupForm";
import {Expenses} from "./pages/Expenses";
import {Settlements} from "./pages/Settlements";
import {GroupPage} from "./pages/GroupPage";
import {Groups} from "./pages/Groups";
import {PersonalBalances} from "./pages/PersonalBalances";

const nav = [
  ["dashboard", "Overview", LayoutDashboard],
  ["groups", "My groups", Users],
  ["expenses", "Expenses", Receipt],
  ["balances", "Balances", Wallet],
  ["payments", "Payments", ArrowLeftRight],
];

export function App() {
  const [user, setUser] = useState(null),
    [ready, setReady] = useState(false),
    [startupError, setStartupError] = useState(""),
    [rev, setRev] = useState(0),
    [route, setRoute] = useState(location.hash.slice(1) || "dashboard"),
    [menu, setMenu] = useState(false),
    [modal, setModal] = useState(false),
    [toast, setToast] = useState("");
  const refresh = () => setRev((x) => x + 1);
  const notify = (msg) => setToast(msg);
  const go = (page, k) => {
    location.hash = page + (k ? "/" + k : "");
    setMenu(false);
  };
  const restore = () => {
    setReady(false);
    setStartupError("");
    api("/auth/me")
      .then((r) => setUser(r.data))
      .catch((e) => {
        if (e.status !== 401) setStartupError(e.message);
      })
      .finally(() => setReady(true));
  };
  useEffect(() => {
    restore();
    const fn = () => setRoute(location.hash.slice(1) || "dashboard");
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  if (!ready) return <div className="state">Connecting to SplitSync…</div>;
  if (startupError)
    return (
      <div className="state error">
        {startupError}
        <button onClick={restore}>Retry connection</button>
      </div>
    );
  if (!user)
    return (
      <Auth
        done={(u) => {
          setUser(u);
          go("dashboard");
          refresh();
        }}
      />
    );
  const [page, groupId] = route.split("/");
  return (
    <div className="shell">
      <aside className={menu ? "sidebar open" : "sidebar"}>
        <div className="brand">
          <div className="brand-icon">
            <Wallet />
          </div>
          SplitSync
        </div>
        <small className="eyebrow">WORKSPACE</small>
        <nav>
          {nav.map(([k, label, Icon]) => (
            <button
              key={k}
              className={
                page === k || (page === "group" && k === "groups")
                  ? "active"
                  : ""
              }
              onClick={() => go(k)}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="side-card">
            <Wallet />
            <h3>Better together.</h3>
            <p>Keep shared expenses simple and friendships strong.</p>
            <button onClick={() => setModal(true)}>Create a group</button>
          </div>
          <button
            className="logout"
            onClick={async () => {
              try {
                await api("/auth/logout", "POST");
                setUser(null);
                go("dashboard");
              } catch (e) {
                notify(e.message);
              }
            }}
          >
            <LogOut size={18} /> Sign out
          </button>
        </div>
      </aside>
      {menu && (
        <button
          className="overlay"
          aria-label="Close navigation"
          onClick={() => setMenu(false)}
        />
      )}
      <main>
        <header className="top">
          <div className="top-title">
            <button
              className="icon mobile"
              aria-label="Open navigation"
              onClick={() => setMenu(true)}
            >
              <Menu />
            </button>
            <div>
              <h1>
                {page === "dashboard"
                  ? `Hello, ${user.name.split(" ")[0]}`
                  : page === "group"
                    ? "Group workspace"
                    : nav.find((x) => x[0] === page)?.[1] || "Overview"}
              </h1>
              <p>
                {new Date().toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>
          <div className="actions">
            <button
              className="icon"
              aria-label="Refresh data"
              onClick={refresh}
            >
              <RefreshCw size={19} />
            </button>
            <div className="profile">
              <div className="avatar">{user.name[0]}</div>
              <span>
                <b>{user.name}</b>
                <small>Personal account</small>
              </span>
            </div>
          </div>
        </header>
        <div className="intro">
          <div>
            <span className="eyebrow">YOUR FINANCIAL SPACE</span>
            <p>Stay on top of shared spending.</p>
          </div>
          <button className="primary" onClick={() => setModal(true)}>
            <Plus size={18} /> New group
          </button>
        </div>
        {page === "group" && groupId ? (
          <GroupPage
            key={groupId}
            groupId={groupId}
            user={user}
            rev={rev}
            refresh={refresh}
            notify={notify}
            go={go}
          />
        ) : page === "groups" ? (
          <Groups rev={rev} go={go} />
        ) : page === "expenses" ? (
          <Expenses rev={rev} />
        ) : page === "payments" ? (
          <Settlements rev={rev} />
        ) : page === "balances" ? (
          <PersonalBalances rev={rev} go={go} />
        ) : (
          <Dashboard rev={rev} go={go} />
        )}
      </main>
      {modal && (
        <Modal title="Create a group" close={() => setModal(false)}>
          <GroupForm
            save={async (body) => {
              const r = await api("/groups", "POST", body);
              setModal(false);
              refresh();
              notify("Group created successfully");
              go("group", r.data._id);
            }}
          />
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
          <button
            className="icon"
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
