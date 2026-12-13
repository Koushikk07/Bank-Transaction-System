import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Activity, ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, BadgeCheck, Banknote, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Command, Copy, CreditCard, Download, Fingerprint, Landmark, LoaderCircle, LogOut, Plus, RefreshCw, ShieldCheck, Sparkles, UserRound, Wallet, X } from "lucide-react";
import { Account, AccountWithBalance, api, money, TransactionCategory, TransactionHistoryItem, transactionCategories, User } from "./api";
import LandingPage from "./LandingPage";

type Session = { user: User; token: string };
type AuthMode = "login" | "register" | "forgot" | "reset";
const SESSION_KEY = "ledger-session";
const initialSession: Session | null = (() => { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch { return null; } })();
const resetLinkAtLoad = new URLSearchParams(window.location.search).has("token");

function App() {
  const [session, setSession] = useState<Session | null>(initialSession);
  const [accounts, setAccounts] = useState<AccountWithBalance[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(Boolean(initialSession));
  const [resetToken, setResetToken] = useState(() => new URLSearchParams(window.location.search).get("token") || "");
  const [authMode, setAuthMode] = useState<AuthMode>(() => new URLSearchParams(window.location.search).has("token") ? "reset" : "login");
  const [showLanding, setShowLanding] = useState(() => !initialSession && !resetLinkAtLoad);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [fundingOpen, setFundingOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profile, setProfile] = useState<User | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<TransactionHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(Boolean(initialSession));
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPages, setHistoryPages] = useState(0);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyAccount, setHistoryAccount] = useState("all");
  const [historyDirection, setHistoryDirection] = useState<"all" | "sent" | "received">("all");
  const [historyCategory, setHistoryCategory] = useState("all");
  const [historyPeriod, setHistoryPeriod] = useState("30");
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const transferAttempt = useRef<{ signature: string; key: string } | null>(null);
  const fundingAttempt = useRef<{ signature: string; key: string } | null>(null);

  const selected = accounts.find((account) => account._id === selectedId) || accounts[0];
  const total = useMemo(() => accounts.reduce((sum, account) => sum + account.balance, 0), [accounts]);
  const displayName = profile?.name || session?.user.name || "";
  const avatar = profile?.avatarData || session?.user.avatarData || "";

  const refreshAccounts = useCallback(async (token: string) => {
    const { accounts: list } = await api.accounts(token);
    const detailed = await Promise.all(list.map(async (account) => {
      const result = await api.balance(token, account._id);
      return { ...account, balance: result.balance };
    }));
    setAccounts(detailed);
    setSelectedId((current) => detailed.some((account) => account._id === current) ? current : detailed[0]?._id || "");
  }, []);

  useEffect(() => {
    if (!session) { setLoading(false); return; }
    let active = true;
    api.accounts(session.token).then(({ accounts: list }) => Promise.all(list.map(async (account) => {
      const result = await api.balance(session.token, account._id);
      return { ...account, balance: result.balance };
    }))).then((items) => {
      if (active) { setAccounts(items); setSelectedId((current) => items.some((item) => item._id === current) ? current : items[0]?._id || ""); }
    }).catch((reason: Error) => {
      if (!active) return;
      setError(reason.message);
      if (/unauthorized|blacklisted|invalid/i.test(reason.message)) { localStorage.removeItem(SESSION_KEY); setSession(null); }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [session]);

  useEffect(() => {
    if (!session) { setProfile(null); return; }
    let active = true;
    api.profile(session.token).then(({ profile: current }) => { if (active) setProfile(current); })
      .catch((reason: Error) => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, [session?.token]);

  useEffect(() => {
    if (!session) { setHistoryLoading(false); setHistory([]); return; }
    let active = true;
    setHistoryLoading(true);
    const from = historyPeriod === "all" ? undefined : new Date(Date.now() - Number(historyPeriod) * 24 * 60 * 60 * 1000).toISOString();
    api.history(session.token, {
      page: historyPage,
      limit: 6,
      accountId: historyAccount === "all" ? undefined : historyAccount,
      direction: historyDirection === "all" ? undefined : historyDirection,
      category: historyCategory === "all" ? undefined : historyCategory,
      from,
    }).then((result) => {
      if (active) { setHistory(result.transactions); setHistoryPages(result.pagination.totalPages); setHistoryTotal(result.pagination.total); }
    }).catch((reason: Error) => { if (active) setError(reason.message); })
      .finally(() => { if (active) setHistoryLoading(false); });
    return () => { active = false; };
  }, [session, historyPage, historyAccount, historyDirection, historyCategory, historyPeriod, historyRefreshKey]);

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      if (authMode === "forgot") {
        const result = await api.forgotPassword(String(form.get("email")).trim());
        setAuthNotice(result.message);
        return;
      }
      if (authMode === "reset") {
        const password = String(form.get("password"));
        if (password !== String(form.get("confirmPassword"))) {
          setError("The passwords do not match.");
          return;
        }
        const result = await api.resetPassword({ token: resetToken, password });
        localStorage.removeItem(SESSION_KEY); setSession(null); setAccounts([]); setResetToken("");
        window.history.replaceState({}, document.title, window.location.pathname);
        setAuthMode("login"); setAuthNotice(result.message);
        return;
      }
      const result = authMode === "register"
        ? await api.register({ name: String(form.get("name")).trim(), email: String(form.get("email")).trim(), password: String(form.get("password")) })
        : await api.login({ email: String(form.get("email")).trim(), password: String(form.get("password")) });
      localStorage.setItem(SESSION_KEY, JSON.stringify(result)); setSession(result); setLoading(true); setAuthNotice("");
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  }

  async function createAccount() {
    if (!session) return;
    setBusy(true); setError("");
    try { await api.createAccount(session.token); await refreshAccounts(session.token); setNotice("Your new INR account is ready."); setShowCreate(false); }
    catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  }

  async function submitTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!session || !selected) return;
    setBusy(true); setError(""); setNotice("");
    const form = new FormData(event.currentTarget);
    const recipient = String(form.get("recipient")).trim();
    const amount = Number(form.get("amount"));
    const category = String(form.get("category")) as TransactionCategory;
    const reason = String(form.get("reason") || "").trim();
    const signature = JSON.stringify([selected._id, recipient, amount, category, reason]);
    if (!transferAttempt.current || transferAttempt.current.signature !== signature) {
      transferAttempt.current = { signature, key: crypto.randomUUID() };
    }
    try {
      await api.transfer(session.token, {
        fromAccount: selected._id,
        toAccount: recipient,
        amount,
        category,
        reason,
        idempotencyKey: transferAttempt.current.key,
      });
      transferAttempt.current = null;
      setNotice("Transfer completed successfully."); setTransferOpen(false); event.currentTarget.reset();
      setHistoryRefreshKey((current) => current + 1);
      try { await refreshAccounts(session.token); } catch (reason) { setError(`Transfer completed, but balances could not refresh: ${(reason as Error).message}`); }
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  }

  async function submitFunding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session?.user.systemUser || accounts.length === 0) return;
    setBusy(true); setError(""); setNotice("");
    const form = new FormData(event.currentTarget);
    const toAccount = String(form.get("recipient")).trim();
    const amount = Number(form.get("amount"));
    const signature = JSON.stringify([toAccount, amount]);
    if (!fundingAttempt.current || fundingAttempt.current.signature !== signature) {
      fundingAttempt.current = { signature, key: crypto.randomUUID() };
    }
    try {
      await api.fundAccount(session.token, { toAccount, amount, idempotencyKey: fundingAttempt.current.key });
      fundingAttempt.current = null;
      setNotice("Initial funds sent successfully."); setFundingOpen(false); event.currentTarget.reset();
      setHistoryRefreshKey((current) => current + 1);
      try { await refreshAccounts(session.token); } catch (reason) { setError(`Funding completed, but balances could not refresh: ${(reason as Error).message}`); }
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  }

  async function logout() {
    if (session) { try { await api.logout(session.token); } catch { /* Expired sessions can still be cleared locally. */ } }
    localStorage.removeItem(SESSION_KEY); setSession(null); setAccounts([]); setError(""); setNotice("");
    setShowLanding(true);
  }

  async function copyId(id: string) {
    await navigator.clipboard.writeText(id); setCopied(true); window.setTimeout(() => setCopied(false), 1500);
  }

  function selectAvatar(file?: File) {
    setError("");
    if (!file) { setAvatarPreview(""); return; }
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 256 * 1024) {
      setError("Choose a PNG, JPEG, or WebP image up to 256 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(String(reader.result || ""));
    reader.onerror = () => setError("Could not read that image.");
    reader.readAsDataURL(file);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!session) return;
    setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const input: { name: string; phone: string; address: string; avatarData?: string | null } = {
      name: String(form.get("name")).trim(),
      phone: String(form.get("phone")).trim(),
      address: String(form.get("address")).trim(),
    };
    if (removeAvatar) input.avatarData = null;
    else if (avatarPreview) input.avatarData = avatarPreview;
    try {
      const result = await api.updateProfile(session.token, input);
      setProfile(result.profile);
      setSession((current) => {
        if (!current) return current;
        const updated = { ...current, user: { ...current.user, ...result.profile } };
        localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
        return updated;
      });
      setAvatarPreview(""); setRemoveAvatar(false); setProfileOpen(false); setNotice("Profile saved.");
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  }

  async function downloadStatement() {
    if (!session) return;
    setBusy(true); setError("");
    const from = historyPeriod === "all" ? undefined : new Date(Date.now() - Number(historyPeriod) * 24 * 60 * 60 * 1000).toISOString();
    try {
      const blob = await api.statement(session.token, {
        accountId: historyAccount === "all" ? undefined : historyAccount,
        direction: historyDirection === "all" ? undefined : historyDirection,
        category: historyCategory === "all" ? undefined : historyCategory,
        from,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = `ledger-statement-${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Statement downloaded.");
    } catch (reason) { setError((reason as Error).message); }
    finally { setBusy(false); }
  }

  if (!session || resetToken) {
    if (showLanding && !resetToken) return <LandingPage onLogin={() => { setAuthMode("login"); setShowLanding(false); setError(""); setAuthNotice(""); }} onCreateAccount={() => { setAuthMode("register"); setShowLanding(false); setError(""); setAuthNotice(""); }} />;
    return <AuthScreen mode={authMode} setMode={(mode) => { setAuthMode(mode); setError(""); setAuthNotice(""); }} resetToken={resetToken} onSubmit={authenticate} busy={busy} error={error} notice={authNotice} onBackToHome={() => setShowLanding(true)} />;
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#home" aria-label="Ledger home"><span className="brand-mark"><Command size={19} strokeWidth={2.4} /></span><span>ledger<span className="brand-dot">.</span></span></a>
      <div className="workspace-label">WORKSPACE</div>
      <button className="workspace-switch"><span className="workspace-icon"><Landmark size={16} /></span><span className="workspace-name">Personal</span><ChevronDown size={15} /></button>
      <div className="nav-label">OVERVIEW</div>
      <nav className="main-nav"><a className="nav-item active" href="#home"><Activity size={17} />Overview</a><button className="nav-item" onClick={() => setTransferOpen(true)}><ArrowLeftRight size={17} />Transfers<span className="nav-soon">NEW</span></button><button className="nav-item" onClick={() => { setError(""); setAvatarPreview(""); setRemoveAvatar(false); setProfileOpen(true); }}><UserRound size={17}/>Profile</button>{session.user.systemUser && <button className="nav-item" onClick={() => { setError(""); setFundingOpen(true); }}><Banknote size={17} />Fund account</button>}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><strong>Need a hand?</strong><span>Your money, carefully tracked.</span><button onClick={() => setNotice("Balances are calculated from your account ledger.")}>Learn how it works <ArrowRight size={13} /></button></div>
        <button className="profile-button" onClick={logout}><span className="avatar">{avatar ? <img src={avatar} alt=""/> : displayName.slice(0, 1).toUpperCase()}</span><span className="profile-info"><strong>{displayName}</strong><small>{session.user.email}</small></span><LogOut size={16} className="logout-icon" /></button></div>
    </aside>

    <main className="main-content" id="home">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>Overview</strong></div><div className="topbar-right"><span className="secure-label"><span></span>Secure session</span><button className="icon-button" title="Refresh balances" onClick={() => refreshAccounts(session.token).catch((reason: Error) => setError(reason.message))}><RefreshCw size={16} /></button><button className="top-avatar" onClick={() => { setError(""); setAvatarPreview(""); setRemoveAvatar(false); setProfileOpen(true); }} aria-label="Open profile">{avatar ? <img src={avatar} alt=""/> : displayName.slice(0, 1).toUpperCase()}</button></div></header>

      <div className="page-content">
        <section className="welcome-row"><div><div className="eyebrow"><Sparkles size={13} /> YOUR FINANCIAL OVERVIEW</div><h1>Good to see you, {displayName.split(" ")[0]}<span className="heading-period">.</span></h1><p>Here’s what’s happening with your money today.</p></div><div className="date-pill"><span className="date-dot"></span>Live account data</div></section>
        {error && <div className="alert error-alert"><X size={17} /><span>{error}{/timeout|fetch|network/i.test(error) && <small>The hosted API may be waking up. Please try again in a few seconds.</small>}</span><button onClick={() => setError("")} aria-label="Dismiss"><X size={15} /></button></div>}
        {notice && <div className="alert success-alert"><Check size={17} /><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15} /></button></div>}

        <section className="summary-grid">
          <article className="balance-card"><div className="balance-card-top"><div className="card-label light-label">TOTAL BALANCE <span className="info-dot">i</span></div><span className="balance-chip"><span></span> Updated just now</span></div><div className="balance-amount">{loading ? <span className="skeleton amount-skeleton"></span> : money(total)}</div><div className="balance-caption">Across {accounts.length} {accounts.length === 1 ? "account" : "accounts"}</div><div className="balance-graphic" aria-hidden="true"><svg viewBox="0 0 340 92" preserveAspectRatio="none"><defs><linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#a8ecc9" stopOpacity=".22"/><stop offset="1" stopColor="#a8ecc9" stopOpacity="0"/></linearGradient></defs><path d="M0 70 C35 66 35 45 72 51 S116 70 149 48 183 53 214 37 254 52 286 28 318 24 340 12 V92 H0 Z" fill="url(#fade)"/><path d="M0 70 C35 66 35 45 72 51 S116 70 149 48 183 53 214 37 254 52 286 28 318 24 340 12" fill="none" stroke="#a8ecc9" strokeWidth="2" opacity=".72"/></svg></div></article>
          <article className="stat-card"><div className="stat-top"><span className="stat-icon accounts-icon"><Wallet size={17} /></span><span className="stat-kicker">YOUR ACCOUNTS</span><span className="stat-decoration">↗</span></div><div className="stat-number">{loading ? "—" : accounts.length.toString().padStart(2, "0")}</div><div className="stat-bottom"><span className="stat-sub">{accounts.filter((account) => account.status === "ACTIVE").length} active</span><span className="stat-foot-icon"><CreditCard size={14} /></span></div></article>
          <article className="stat-card"><div className="stat-top"><span className="stat-icon secure-icon"><ShieldCheck size={17} /></span><span className="stat-kicker">LEDGER PROTECTION</span><span className="status-live"><span></span>SECURE</span></div><div className="status-main">Double-entry<br/><span>bookkeeping.</span></div><div className="stat-bottom"><span className="stat-sub">Every transfer balanced</span><BadgeCheck size={15} className="verified-icon" /></div></article>
        </section>

        <section className="content-grid">
          <div className="accounts-panel panel"><div className="panel-heading"><div><div className="section-overline">YOUR MONEY</div><h2>Accounts <span className="count-badge">{accounts.length}</span></h2></div><button className="button button-dark button-small" onClick={() => { setError(""); setShowCreate(true); }}><Plus size={15} />Add account</button></div>
            {loading ? <div className="loading-state"><LoaderCircle className="spin" size={22}/> Gathering your account details…</div> : accounts.length === 0 ? <div className="empty-state"><span className="empty-icon"><Landmark size={22}/></span><strong>Your wallet starts here</strong><p>Create an account to keep your money organized and ready to move.</p><button className="button button-dark" onClick={() => setShowCreate(true)}><Plus size={16}/>Create your first account</button></div> : <div className="account-list">{accounts.map((account, index) => <button className={`account-row ${selected?._id === account._id ? "selected" : ""}`} key={account._id} onClick={() => setSelectedId(account._id)}><span className={`account-symbol symbol-${index % 4}`}><Landmark size={18}/></span><span className="account-meta"><strong>{account.currency} account</strong><small><span className={`account-status ${account.status.toLowerCase()}`}></span>{account.status.toLowerCase()} <span className="meta-separator">·</span> {account._id.slice(-8).toUpperCase()}</small></span><span className="account-balance">{loading ? "—" : money(account.balance, account.currency)}</span><span className="row-chevron"><ArrowRight size={15}/></span></button>)}</div>}
            {selected && <div className="account-detail"><div className="detail-top"><div><span className="section-overline">SELECTED ACCOUNT</span><h3>{selected.currency} · Personal account</h3></div><button className="copy-id" onClick={() => copyId(selected._id)}>{copied ? <Check size={13}/> : <Copy size={13}/>} {copied ? "Copied" : "Copy account ID"}</button></div><div className="id-value">{selected._id}</div><div className="detail-footer"><span><span className="detail-status-dot"></span>{selected.status === "ACTIVE" ? "Ready to use" : `Account ${selected.status.toLowerCase()}`}</span><span>Balance calculated from ledger</span></div></div>}
          </div>

          <aside className="transfer-panel"><div className="transfer-head"><div className="transfer-icon"><ArrowUpRight size={18}/></div><span className="transfer-tag">QUICK ACTION</span><button className="more-button" aria-label="Close" onClick={() => setTransferOpen(false)}><span>•••</span></button></div><h2>Move money<br/>with confidence.</h2><p>Send a secure, instant transfer to any active Ledger account.</p><div className="transfer-illustration"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="orbit orbit-three"></div><div className="transfer-center"><ArrowLeftRight size={25}/></div><span className="float-icon float-a"><Banknote size={16}/></span><span className="float-icon float-b"><ShieldCheck size={16}/></span><span className="float-icon float-c"><ArrowDownLeft size={15}/></span></div><button className="button button-mint transfer-cta" onClick={() => { setError(""); setTransferOpen(true); }} disabled={!accounts.some((account) => account.status === "ACTIVE")}><span>Start a transfer</span><ArrowRight size={16}/></button><div className="security-note"><Fingerprint size={15}/><span>Protected by secure, double-entry bookkeeping</span></div></aside>
        </section>

        <section className="history-panel panel">
          <div className="history-heading">
            <div className="history-title"><div><div className="section-overline">ACCOUNT ACTIVITY</div><h2>Transactions <span className="count-badge">{historyLoading ? "…" : history.length}</span></h2></div><button className="button button-dark button-small statement-button" onClick={downloadStatement} disabled={busy}><Download size={14}/>{busy ? "Preparing…" : "Download PDF"}</button></div>
            <div className="history-filters">
              <label><span>ACCOUNT</span><select value={historyAccount} onChange={(event) => { setHistoryAccount(event.target.value); setHistoryPage(1); }}><option value="all">All accounts</option>{accounts.map((account) => <option key={account._id} value={account._id}>{account.currency} · {account._id.slice(-6).toUpperCase()}</option>)}</select></label>
              <label><span>TYPE</span><select value={historyDirection} onChange={(event) => { setHistoryDirection(event.target.value as "all" | "sent" | "received"); setHistoryPage(1); }}><option value="all">All activity</option><option value="sent">Money sent</option><option value="received">Money received</option></select></label>
              <label><span>CATEGORY</span><select value={historyCategory} onChange={(event) => { setHistoryCategory(event.target.value); setHistoryPage(1); }}><option value="all">All categories</option>{[...transactionCategories, "INITIAL_FUNDING"].map((category) => <option key={category} value={category}>{categoryLabel(category)}</option>)}</select></label>
              <label><span>PERIOD</span><select value={historyPeriod} onChange={(event) => { setHistoryPeriod(event.target.value); setHistoryPage(1); }}><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last year</option><option value="all">All time</option></select></label>
            </div>
          </div>
          <div className="history-list">
            {historyLoading ? <div className="history-empty"><LoaderCircle className="spin" size={18}/> Loading transactions…</div> : history.length === 0 ? <div className="history-empty"><span className="empty-icon"><Activity size={19}/></span><strong>No transactions found</strong><span>Try changing the filters, or your account activity will appear here.</span></div> : history.map((transaction) => <div className="history-row" key={transaction._id}>
              <span className={`history-icon ${transaction.direction}`}>
                {transaction.direction === "sent" ? <ArrowUpRight size={17}/> : <ArrowDownLeft size={17}/>}
              </span>
              <span className="history-description"><strong>{transaction.direction === "sent" ? "Money sent" : "Money received"} <span className="history-category">{categoryLabel(transaction.category || "TRANSFER")}</span></strong><small>{formatTimestamp(transaction.createdAt)}{transaction.reason ? ` · ${transaction.reason}` : ""} · {transaction.direction === "sent" ? "To" : "From"} account ···{transaction.counterpartyAccount.slice(-6).toUpperCase()}</small></span>
              <span className={`transaction-status ${transaction.status.toLowerCase()}`}>{transaction.status.toLowerCase()}</span>
              <strong className={`transaction-amount ${transaction.direction}`}>{transaction.direction === "sent" ? "−" : "+"}{money(transaction.amount)}</strong>
            </div>)}
          </div>
          <div className="history-pagination"><span>{historyLoading ? "" : `${history.length ? (historyPage - 1) * 6 + 1 : 0}–${(historyPage - 1) * 6 + history.length} of ${historyTotal}`}</span><div><button className="icon-button" aria-label="Previous page" disabled={historyPage <= 1 || historyLoading} onClick={() => setHistoryPage((page) => Math.max(1, page - 1))}><ChevronLeft size={15}/></button><span>Page {historyPage} of {Math.max(1, historyPages)}</span><button className="icon-button" aria-label="Next page" disabled={historyLoading || historyPage >= historyPages} onClick={() => setHistoryPage((page) => page + 1)}><ChevronRight size={15}/></button></div></div>
        </section>

        <footer className="page-footer"><span>© {new Date().getFullYear()} Ledger Financial, Inc.</span><span><span className="footer-pulse"></span>All balances are calculated from immutable ledger entries</span><button onClick={() => setNotice("Ledger keeps an auditable record of credits and debits. Each transfer moves the same amount between accounts.")}>How it works <ArrowRight size={12}/></button></footer>
      </div>
    </main>

    {showCreate && <Modal title="Create an account" onClose={() => setShowCreate(false)}><div className="modal-symbol"><Wallet size={21}/></div><h3>A fresh start for your money.</h3><p>Your new personal account will be created in Indian rupees (INR).</p><div className="modal-preview"><span><span className="account-status active"></span> Personal account</span><strong>INR ₹</strong></div><button className="button button-dark modal-submit" onClick={createAccount} disabled={busy}>{busy ? <LoaderCircle className="spin" size={16}/> : <Plus size={16}/>}Create INR account</button></Modal>}
    {transferOpen && selected && <Modal title="Send a transfer" onClose={() => setTransferOpen(false)} wide><div className="transfer-modal-intro"><div className="modal-symbol mint-symbol"><ArrowUpRight size={21}/></div><div><h3>Send money securely.</h3><p>Transfers are recorded as a balanced pair in your ledger.</p></div></div><form onSubmit={submitTransfer} className="transfer-form"><label>FROM ACCOUNT<div className="input-wrap select-wrap"><Landmark size={16}/><select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>{accounts.filter((account) => account.status === "ACTIVE").map((account) => <option key={account._id} value={account._id}>{account.currency} · {money(account.balance, account.currency)}</option>)}</select><ChevronDown size={15}/></div></label><label>RECIPIENT ACCOUNT ID<div className="input-wrap"><CreditCard size={16}/><input name="recipient" required minLength={12} placeholder="Paste the recipient’s account ID" autoComplete="off"/></div><small className="field-help">Ask the recipient to share their account ID.</small></label><label>AMOUNT<div className="amount-input input-wrap"><span className="currency-prefix">₹</span><input name="amount" type="number" required min="0.01" step="0.01" max={Math.max(0, selected.balance)} placeholder="0.00"/><span className="currency-suffix">INR</span></div><small className="field-help">Available balance: {money(selected.balance, selected.currency)}</small></label><label>CATEGORY<div className="input-wrap select-wrap"><select name="category" defaultValue="TRANSFER">{transactionCategories.map((category) => <option key={category} value={category}>{categoryLabel(category)}</option>)}</select><ChevronDown size={15}/></div></label><label>REASON <span className="optional-label">OPTIONAL</span><div className="input-wrap"><input name="reason" maxLength={120} placeholder="What is this transfer for?"/></div></label><div className="transfer-disclosure"><ShieldCheck size={16}/><span>Your transfer is protected by an idempotency key and recorded in the ledger.</span></div><div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setTransferOpen(false)}>Cancel</button><button className="button button-dark" disabled={busy || !selected || selected.balance <= 0}>{busy ? <LoaderCircle className="spin" size={16}/> : <ArrowUpRight size={16}/>}Review and send</button></div></form></Modal>}
    {fundingOpen && session.user.systemUser && <Modal title="Fund a user account" onClose={() => setFundingOpen(false)} wide><div className="transfer-modal-intro"><div className="modal-symbol mint-symbol"><Banknote size={21}/></div><div><h3>Issue initial funds.</h3><p>This creates the matching system debit and user credit in the ledger.</p></div></div>{accounts.length === 0 ? <div className="funding-empty"><p>Create the system account first. The system account is the source for initial-funds transactions.</p><button className="button button-dark" onClick={async () => { setBusy(true); try { await api.createAccount(session.token); await refreshAccounts(session.token); setNotice("System source account created."); setFundingOpen(false); } catch (reason) { setError((reason as Error).message); } finally { setBusy(false); } }} disabled={busy}>{busy ? <LoaderCircle className="spin" size={16}/> : <Plus size={16}/>}Create system source account</button></div> : <form onSubmit={submitFunding} className="transfer-form"><label>NEW USER ACCOUNT ID<div className="input-wrap"><CreditCard size={16}/><input name="recipient" required minLength={12} placeholder="Paste the new account’s ID" autoComplete="off"/></div><small className="field-help">Create the user account first, then copy its account ID.</small></label><label>INITIAL AMOUNT<div className="amount-input input-wrap"><span className="currency-prefix">₹</span><input name="amount" type="number" required min="0.01" step="0.01" placeholder="0.00"/><span className="currency-suffix">INR</span></div></label><div className="transfer-disclosure"><ShieldCheck size={16}/><span>Only a system-user login can use this endpoint. The backend checks this permission too.</span></div><div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setFundingOpen(false)}>Cancel</button><button className="button button-dark" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16}/> : <Banknote size={16}/>}Issue initial funds</button></div></form>}</Modal>}
    {profileOpen && <Modal title="Profile settings" onClose={() => setProfileOpen(false)} wide><form className="profile-form" onSubmit={saveProfile}><div className="profile-card"><div className="profile-photo">{avatarPreview || (!removeAvatar && avatar) ? <img src={avatarPreview || avatar} alt="Profile"/> : displayName.slice(0, 1).toUpperCase()}</div><div className="profile-photo-actions"><strong>Profile photo</strong><small>PNG, JPEG, or WebP · up to 256 KB</small><div><label className="button button-quiet photo-upload">Choose image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { setRemoveAvatar(false); selectAvatar(event.target.files?.[0]); }}/></label>{(avatar || avatarPreview) && <button type="button" className="remove-photo" onClick={() => { setAvatarPreview(""); setRemoveAvatar(true); }}>Remove</button>}</div></div></div><div className="profile-id-card"><span>YOUR LEDGER ID</span><strong>{profile?.ledgerId || session.user.ledgerId || "Assigning…"}</strong><small>Share this ID to identify your profile.</small></div><label>FULL NAME<div className="input-wrap"><input name="name" required minLength={2} maxLength={80} defaultValue={profile?.name || session.user.name}/></div></label><label>EMAIL ADDRESS<div className="input-wrap"><input value={profile?.email || session.user.email} readOnly/></div></label><label>PHONE NUMBER <span className="optional-label">OPTIONAL</span><div className="input-wrap"><input name="phone" type="tel" maxLength={30} placeholder="Add a phone number" defaultValue={profile?.phone || ""}/></div></label><label>ADDRESS <span className="optional-label">OPTIONAL</span><div className="input-wrap"><input name="address" maxLength={200} placeholder="Add your address" defaultValue={profile?.address || ""}/></div></label><div className="profile-status"><strong>ACCOUNT STATUS</strong><div>{accounts.length ? accounts.map((account) => <span key={account._id}><i className={`account-status ${account.status.toLowerCase()}`}/>{account.currency} · {account.status.toLowerCase()}</span>) : <small>No accounts yet</small>}</div></div><div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setProfileOpen(false)}>Cancel</button><button className="button button-dark" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16}/> : <Check size={16}/>}Save profile</button></div></form></Modal>}
  </div>;
}

function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function categoryLabel(value: string | null | undefined) {
  if (!value) value = "TRANSFER";
  return value.toLowerCase().split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

function AuthScreen({ mode, setMode, resetToken, onSubmit, busy, error, notice, onBackToHome }: { mode: AuthMode; setMode: (mode: AuthMode) => void; resetToken: string; onSubmit: (event: FormEvent<HTMLFormElement>) => void; busy: boolean; error: string; notice: string; onBackToHome: () => void }) {
  const title = mode === "login" ? "Welcome back." : mode === "register" ? "Let’s get you started." : mode === "forgot" ? "Reset your password." : "Choose a new password.";
  const subtitle = mode === "login" ? "Sign in to pick up where you left off." : mode === "register" ? "Create your account to get a clearer view of your money." : mode === "forgot" ? "Enter your account email and we’ll send a secure reset link." : "Choose a new password for your Ledger account.";
  return <div className="auth-shell"><aside className="auth-story"><a className="brand auth-brand" href="#home" onClick={(event) => { event.preventDefault(); onBackToHome(); }}><span className="brand-mark"><Command size={19}/></span><span>ledger<span className="brand-dot">.</span></span></a><div className="story-content"><span className="story-pill"><span></span> A clearer view of your money</span><h1>Good money habits<br/>start with a <span>clear view.</span></h1><p>One thoughtful place to see your accounts, understand your balance, and move money with confidence.</p><div className="story-visual"><div className="visual-card"><div className="visual-top"><span>YOUR TOTAL BALANCE</span><span className="visual-eye">•••</span></div><strong>₹ 2,48,500<span>.00</span></strong><div className="visual-chart"><svg viewBox="0 0 400 90" preserveAspectRatio="none"><defs><linearGradient id="authFade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#9ee6be" stopOpacity=".27"/><stop offset="1" stopColor="#9ee6be" stopOpacity="0"/></linearGradient></defs><path d="M0 68 C35 64 48 48 82 56 S127 43 158 50 197 23 226 40 270 56 301 31 342 33 400 12 V90 H0Z" fill="url(#authFade)"/><path d="M0 68 C35 64 48 48 82 56 S127 43 158 50 197 23 226 40 270 56 301 31 342 33 400 12" fill="none" stroke="#9ee6be" strokeWidth="2"/></svg></div><div className="visual-foot"><span><i></i> +12.8% <small>this month</small></span><span className="visual-foot-label">LEDGER VERIFIED <BadgeCheck size={13}/></span></div></div><span className="visual-float float-shield"><ShieldCheck size={19}/></span><span className="visual-float float-wallet"><Wallet size={18}/></span></div></div><div className="story-foot"><span>MADE FOR CLARITY</span><span>SECURE BY DESIGN <span className="tiny-dot">•</span> BUILT ON A REAL LEDGER</span></div></aside>
    <main className="auth-main"><div className="auth-top-note">{mode === "login" || mode === "register" ? <>{mode === "login" ? "New around here?" : "Already have an account?"}<button onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Create an account" : "Sign in"}<ArrowRight size={14}/></button></> : <button onClick={() => setMode("login")}><ArrowRight className="back-arrow" size={14}/> Back to sign in</button>}</div><div className="auth-form-container"><div className="auth-icon"><Landmark size={21}/></div><div className="auth-eyebrow">WELCOME TO LEDGER</div><h2>{title}</h2><p className="auth-subtitle">{subtitle}</p><form className="auth-form" onSubmit={onSubmit}>{mode === "register" && <label>FULL NAME<div className="input-wrap"><input name="name" required minLength={2} placeholder="How should we call you?" autoComplete="name"/></div></label>}{mode !== "reset" && <label>EMAIL ADDRESS<div className="input-wrap"><input name="email" required type="email" placeholder="you@example.com" autoComplete="email"/></div></label>}{(mode === "login" || mode === "register" || mode === "reset") && <label>{mode === "reset" ? "NEW PASSWORD" : "PASSWORD"}<div className="input-wrap"><input name="password" required minLength={8} type="password" placeholder="At least 8 characters" autoComplete={mode === "login" ? "current-password" : "new-password"}/></div></label>}{mode === "reset" && <label>CONFIRM NEW PASSWORD<div className="input-wrap"><input name="confirmPassword" required minLength={8} type="password" placeholder="Enter your new password again" autoComplete="new-password"/></div></label>}{mode === "login" && <button type="button" className="forgot-link" onClick={() => setMode("forgot")}>Forgot password?</button>}{mode === "reset" && !resetToken && <div className="auth-error"><X size={15}/>This reset link is incomplete. Request a new password reset link.</div>}{error && <div className="auth-error"><X size={15}/>{error}{/timeout|fetch|network/i.test(error) && <small>The hosted API may be waking up. Give it a moment, then try again.</small>}</div>}{notice && <div className="auth-notice"><Check size={15}/>{notice}</div>}<button type="submit" className="button button-dark auth-submit" disabled={busy || (mode === "reset" && !resetToken)}>{busy ? <LoaderCircle className="spin" size={17}/> : <>{mode === "login" ? "Sign in to Ledger" : mode === "register" ? "Create your account" : mode === "forgot" ? "Send reset link" : "Save new password"}<ArrowRight size={16}/></>}</button></form><div className="auth-secure"><ShieldCheck size={15}/><span>Your connection is encrypted and your balance is derived from a verified ledger.</span></div><div className="auth-divider"><span></span> BUILT ON TRANSPARENT BOOKKEEPING <span></span></div></div><div className="auth-bottom"><span>© {new Date().getFullYear()} Ledger Financial, Inc.</span><span>Privacy <i>·</i> Terms</span></div></main></div>;
}

function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => { const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className={`modal-card ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}><div className="modal-heading"><span>{title}</span><button className="icon-button" onClick={onClose} aria-label="Close"><X size={17}/></button></div>{children}</section></div>;
}

export default App;
