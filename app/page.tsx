"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownLeft, ArrowUpRight, Bell, BriefcaseBusiness, CalendarDays,
  ChevronDown, ChevronRight, CircleHelp, FileText, Home, LayoutGrid, Menu,
  MoreHorizontal, Plus, Search, Settings, ShieldCheck, Sun, Tag, Wallet, X,
  ReceiptText, Landmark, Calculator, Save, Trash2, Eye, Pencil, Check,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";

type TxKind = "cash_in" | "cash_out" | "invoice" | "tax";
type LineItem = { id: string; name: string; quantity: string; unitGross: string; vat: string };
type PaymentMethod = { id: string; name: string; color: string };
type UpcomingExpense = { id: string; name: string; dueDate: string; amount: number };
type Transaction = { id: string; kind: TxKind; name: string; category: string; date: string; dateISO?: string; amount: number; paymentMethodId?: string; partner?: string; account?: string; note?: string; taxName?: string; items?: LineItem[] };
const defaultPaymentMethods: PaymentMethod[] = [{ id: "cash", name: "Készpénz", color: "#83c66b" }, { id: "card", name: "Bankkártya", color: "#6599df" }];

const money = (value: number) => new Intl.NumberFormat("hu-HU", { maximumFractionDigits: 0 }).format(Math.abs(value)) + " Ft";
const dateHu = (value: string) => new Date(value + "T12:00:00").toLocaleDateString("hu-HU");
const transactionMonth = (tx: Transaction) => tx.dateISO?.slice(0, 7) || (() => { const m = tx.date.match(/(\d{4})/); const d = tx.date.match(/(\d{1,2})\\.\\s*(\d{1,2})\\./); return m && d ? `${m[1]}-${d[2].padStart(2, "0")}` : ""; })();
const vatOptions = ["27", "18", "5", "0", "AAM", "Tárgyi adómentes", "Fordított adózás"];
const newLine = (): LineItem => ({ id: crypto.randomUUID(), name: "", quantity: "1", unitGross: "", vat: "27" });

function ArtemisMark() {
  return <svg viewBox="0 0 42 42" className="brand-mark" aria-hidden="true"><path d="M7 31.5 20.8 7l13.8 24.5" fill="none" stroke="currentColor" strokeWidth="4.3" strokeLinecap="round" strokeLinejoin="round" /><path d="M14.2 25.3h13.2" fill="none" stroke="currentColor" strokeWidth="4.3" strokeLinecap="round" /></svg>;
}
function NavItem({ icon: Icon, label, active = false, onClick }: { icon: React.ElementType; label: string; active?: boolean; onClick?: () => void }) {
  return <button onClick={onClick} className={`nav-item ${active ? "active" : ""}`}><Icon size={18} strokeWidth={1.8} /><span>{label}</span></button>;
}
function MetricCard({ label, value, note, icon: Icon, tone }: { label: string; value: string; note: string; icon: React.ElementType; tone: string }) {
  return <section className="metric-card"><div className="metric-top"><span className="metric-label">{label}</span><span className={`metric-icon ${tone}`}><Icon size={18} /></span></div><div className={`metric-value ${label === "Likviditás" && value.startsWith("−") ? "negative-balance" : ""}`}>{value}</div><div className="metric-note"><span className="note-dot" />{note}</div></section>;
}

export default function DashboardPage() {
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [activePage, setActivePage] = useState("Áttekintés");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [openingBalances, setOpeningBalances] = useState<{ bank: number; cash: number; asOf: string }>({ bank: 0, cash: 0, asOf: new Date().toISOString().slice(0, 10) });
  const [modalOpen, setModalOpen] = useState(false);
  const [step, setStep] = useState<"choose" | "form">("choose");
  const [kind, setKind] = useState<TxKind>("cash_out");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(defaultPaymentMethods);
  const [paymentMethodId, setPaymentMethodId] = useState("cash");
  const [newPaymentMethodName, setNewPaymentMethodName] = useState("");
  const [newPaymentMethodColor, setNewPaymentMethodColor] = useState("#83c66b");


  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [partner, setPartner] = useState("");
  const [note, setNote] = useState("");
  const [taxName, setTaxName] = useState("Általános forgalmi adó");
  const [items, setItems] = useState<LineItem[]>([newLine()]);
  const [loaded, setLoaded] = useState(false);
  const [txSearch, setTxSearch] = useState("");
  const [txKindFilter, setTxKindFilter] = useState("all");

  const [txPeriodFilter, setTxPeriodFilter] = useState("all");
  const [txSort, setTxSort] = useState("newest");
  const [viewTransaction, setViewTransaction] = useState<Transaction | null>(null);
  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);
  const [upcomingExpenses, setUpcomingExpenses] = useState<UpcomingExpense[]>([]);
  const [upcomingModalOpen, setUpcomingModalOpen] = useState(false);
  const [upcomingName, setUpcomingName] = useState("");
  const [upcomingDueDate, setUpcomingDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [upcomingAmount, setUpcomingAmount] = useState("");
  const [completingExpenseId, setCompletingExpenseId] = useState<string | null>(null);

  useEffect(() => {
    try { const savedMethods = localStorage.getItem("artemis-payment-methods-v1"); if (savedMethods) setPaymentMethods(JSON.parse(savedMethods)); } catch { /* use default payment methods */ }
    try { const savedUpcoming = localStorage.getItem("artemis-upcoming-expenses-v1"); if (savedUpcoming) setUpcomingExpenses(JSON.parse(savedUpcoming)); } catch { /* use empty reminders */ }

    // One-time clean-start migration: preserve a full local backup, calculate opening balances,
    // then start the active ledger empty. Never repeat after the migration marker is written.
    try {
      const migrationKey = "artemis-clean-start-v1";
      const savedOpening = localStorage.getItem("artemis-opening-balances-v1");
      if (savedOpening) setOpeningBalances(JSON.parse(savedOpening));
      if (!localStorage.getItem(migrationKey)) {
        const raw = localStorage.getItem("artemis-transactions-v3");
        const oldTransactions: Transaction[] = raw ? JSON.parse(raw) : [];
        const methodsRaw = localStorage.getItem("artemis-payment-methods-v1");
        const oldMethods: PaymentMethod[] = methodsRaw ? JSON.parse(methodsRaw) : defaultPaymentMethods;
        const cashIds = new Set(oldMethods.filter(method => method.id === "cash" || method.name.toLocaleLowerCase("hu-HU").includes("készpénz")).map(method => method.id));
        const balances = oldTransactions.reduce((sum, tx) => {
          if (cashIds.has(tx.paymentMethodId || "")) sum.cash += Number(tx.amount) || 0;
          else sum.bank += Number(tx.amount) || 0;
          return sum;
        }, { bank: 0, cash: 0 });
        const backup = { createdAt: new Date().toISOString(), transactions: oldTransactions, paymentMethods: oldMethods, categories: oldCategories };
        localStorage.setItem("artemis-legacy-archive-v1", JSON.stringify(backup));
        const opening = { ...balances, asOf: new Date().toISOString().slice(0, 10) };
        localStorage.setItem("artemis-opening-balances-v1", JSON.stringify(opening));
        localStorage.setItem(migrationKey, "completed");
        setOpeningBalances(opening);
        setTransactions([]);
      } else {
        const current = localStorage.getItem("artemis-transactions-v3");
        if (current) setTransactions(JSON.parse(current));
      }
      localStorage.removeItem("artemis-category-groups-v1");
      localStorage.removeItem("artemis-transactions-v2");
      localStorage.removeItem("artemis-transactions");
    } catch { /* Keep the app usable if local storage is unavailable or malformed. */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) localStorage.setItem("artemis-transactions-v3", JSON.stringify(transactions)); }, [transactions, loaded]);
  useEffect(() => { if (loaded) localStorage.setItem("artemis-opening-balances-v1", JSON.stringify(openingBalances)); }, [openingBalances, loaded]);
  useEffect(() => { if (loaded) localStorage.setItem("artemis-payment-methods-v1", JSON.stringify(paymentMethods)); }, [paymentMethods, loaded]);
  useEffect(() => { if (loaded) localStorage.setItem("artemis-upcoming-expenses-v1", JSON.stringify(upcomingExpenses)); }, [upcomingExpenses, loaded]);

  const openModal = () => { setCompletingExpenseId(null); setEditingTransactionId(null); setStep("choose"); setModalOpen(true); };
  const editTransaction = (tx: Transaction) => { setCompletingExpenseId(null); setEditingTransactionId(tx.id); setKind(tx.kind); setName(tx.name); setAmount(String(Math.abs(tx.amount))); setCategory(tx.category); setDate(tx.dateISO || new Date().toISOString().slice(0, 10)); setPaymentMethodId(tx.paymentMethodId || paymentMethods[0]?.id || ""); setPartner(tx.partner || ""); setNote(tx.note || ""); setTaxName(tx.taxName || "Általános forgalmi adó"); setItems(tx.items?.length ? tx.items : [newLine()]); setStep("form"); setModalOpen(true); };
  const chooseKind = (value: TxKind) => {
    setKind(value); setName(""); setAmount("");
    setDate(new Date().toISOString().slice(0, 10)); setPaymentMethodId(paymentMethods[0]?.id || ""); setPartner(""); setNote(""); setTaxName("Általános forgalmi adó"); setItems([newLine()]); setStep("form");
  };
  const invoiceTotal = items.reduce((sum, item) => sum + (Math.max(0, Number(item.quantity) || 0) * Math.max(0, Number(item.unitGross) || 0)), 0);
  const periodTransactions = useMemo(() => transactions.filter(tx => transactionMonth(tx) === period), [transactions, period]);
  const totals = useMemo(() => periodTransactions.reduce((acc, tx) => { if (tx.amount > 0) acc.income += tx.amount; else acc.expense += Math.abs(tx.amount); return acc; }, { income: 0, expense: 0 }), [periodTransactions]);
  const isCashMethod = (id?: string) => {
    const method = paymentMethods.find(item => item.id === id);
    return Boolean(method && (method.id === "cash" || method.name.toLocaleLowerCase("hu-HU").includes("készpénz")));
  };
  const cashMovement = useMemo(() => transactions.filter(tx => isCashMethod(tx.paymentMethodId)).reduce((sum, tx) => sum + tx.amount, 0), [transactions, paymentMethods]);
  const bankMovement = useMemo(() => transactions.filter(tx => !isCashMethod(tx.paymentMethodId)).reduce((sum, tx) => sum + tx.amount, 0), [transactions, paymentMethods]);
  const cashBalance = openingBalances.cash + cashMovement;
  const bankBalance = openingBalances.bank + bankMovement;
  const liquidity = cashBalance + bankBalance;
  const cashTransactions = useMemo(() => transactions.filter(tx => isCashMethod(tx.paymentMethodId)).sort((a,b)=>(b.dateISO||"").localeCompare(a.dateISO||"")), [transactions, paymentMethods]);
  const filteredTransactions = useMemo(() => { const q=txSearch.trim().toLocaleLowerCase("hu-HU"); const result=transactions.filter(tx=>(!q || [tx.name,tx.partner,tx.category,tx.note].some(v=>(v||"").toLocaleLowerCase("hu-HU").includes(q))) && (txKindFilter==="all" || tx.kind===txKindFilter) && (txPeriodFilter==="all" || transactionMonth(tx)===txPeriodFilter)); return result.sort((a,b)=>txSort==="oldest"?(a.dateISO||"").localeCompare(b.dateISO||""):txSort==="highest"?Math.abs(b.amount)-Math.abs(a.amount):txSort==="lowest"?Math.abs(a.amount)-Math.abs(b.amount):(b.dateISO||"").localeCompare(a.dateISO||"")); },[transactions,txSearch,txKindFilter,txPeriodFilter,txSort]);
  const filteredTotals = useMemo(() => filteredTransactions.reduce((acc,tx)=>{if(tx.amount>0)acc.income+=tx.amount;else acc.expense+=Math.abs(tx.amount);return acc;},{income:0,expense:0}),[filteredTransactions]);
  const deleteTransaction = (id:string) => { if(window.confirm("Biztosan törlöd ezt a tranzakciót?")) setTransactions(current=>current.filter(tx=>tx.id!==id)); };
  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numeric = kind === "invoice" ? invoiceTotal : Number(amount);
    if (!numeric || numeric <= 0) return;
    const label = kind === "tax" ? taxName : name.trim();
    if (!label) return;
    const signed = kind === "cash_in" ? numeric : -numeric;
    const tx: Transaction = { id: editingTransactionId || crypto.randomUUID(), kind, name: kind === "invoice" ? (name.trim() || "Számla kifizetése") : label, category, date: dateHu(date), dateISO: date, amount: signed, paymentMethodId, partner, note, taxName: kind === "tax" ? taxName : undefined, items: kind === "invoice" ? items : undefined };
    setTransactions(current => editingTransactionId ? current.map(item => item.id === editingTransactionId ? tx : item) : [tx, ...current]);
    if (completingExpenseId) { setUpcomingExpenses(current => current.filter(item => item.id !== completingExpenseId)); setCompletingExpenseId(null); }
    setEditingTransactionId(null); setModalOpen(false);
  };

  return <main className={`app-shell ${darkMode ? "dark" : ""}`}>
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
      <a className="brand" href="#" aria-label="Artemis főoldal"><ArtemisMark /><span>artemis</span></a>
      <div className="workspace-label">MUNKATERÜLET</div>
      <nav className="main-nav">
        <NavItem icon={Home} label="Áttekintés" active={activePage === "Áttekintés"} onClick={() => setActivePage("Áttekintés")} /><NavItem icon={ArrowDownLeft} label="Tranzakciók" active={activePage === "Tranzakciók"} onClick={() => setActivePage("Tranzakciók")} /><NavItem icon={Wallet} label="Készpénzállomány" active={activePage === "Készpénzállomány"} onClick={() => setActivePage("Készpénzállomány")} /><NavItem icon={Activity} label="Kimutatások" active={activePage === "Kimutatások"} onClick={() => setActivePage("Kimutatások")} /><NavItem icon={FileText} label="Számlák" active={activePage === "Számlák"} onClick={() => setActivePage("Számlák")} /><NavItem icon={Wallet} label="Fizetési módok" active={activePage === "Fizetési módok"} onClick={() => setActivePage("Fizetési módok")} />
      </nav>
      <div className="sidebar-bottom"><NavItem icon={Settings} label="Beállítások" active={activePage === "Beállítások"} onClick={() => setActivePage("Beállítások")} /><NavItem icon={CircleHelp} label="Súgó és támogatás" active={activePage === "Súgó és támogatás"} onClick={() => setActivePage("Súgó és támogatás")} /><div className="profile-card"><div className="avatar">AE</div><div className="profile-copy"><strong>Artemis EV</strong><span>Személyes munkaterület</span></div><MoreHorizontal size={18} /></div></div>
    </aside>
    {mobileOpen && <button className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Menü bezárása"><X size={20} /></button>}
    <section className="main-area">
      <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menü"><Menu size={19} /></button><div className="breadcrumb"><span>Munkaterület</span><ChevronRight size={14} /><strong>{activePage}</strong></div><div className="topbar-actions"><button className="icon-button search-trigger" aria-label="Keresés"><Search size={19} /></button><button className="icon-button notification-button" aria-label="Értesítések"><Bell size={19} /><i /></button><button className="icon-button" onClick={() => setDarkMode(!darkMode)} aria-label="Megjelenés váltása"><Sun size={19} /></button><div className="top-profile"><div className="top-avatar"><ArtemisMark /></div><div><strong>Artemis EV</strong><span>hello@artemis.app</span></div><ChevronDown size={15} /></div></div></header>
      <div className="content">
        {activePage === "Áttekintés" ? <>
        <div className="page-heading"><div><div className="eyebrow">ÁTTEKINTÉS / PÉNZÜGYEK</div><h1>Üdvözöl az Artemis!</h1><p>Vállalkozásod pénzügyeinek aktuális áttekintése.</p></div><div className="heading-actions"><label className="period-picker"><CalendarDays size={16}/><span>Szűrt hónap</span><input aria-label="Szűrt hónap" type="month" value={period} onChange={e => setPeriod(e.target.value)}/></label><button className="primary-button" onClick={openModal}><Plus size={17} /> Új tranzakció</button></div></div>
        <div className="section-heading"><span>PÉNZÜGYI ÁTTEKINTÉS</span></div>
        <section className="liquidity-hero">
          <div className="liquidity-hero-copy"><div className="liquidity-eyebrow"><Wallet size={17}/> TELJES LIKVIDITÁS</div><div className={`liquidity-hero-value ${liquidity < 0 ? "negative-balance" : ""}`}>{liquidity < 0 ? "−" : ""}{money(liquidity)}</div><p>A bankszámla és a készpénztár együttes, aktuális egyenlege.</p></div>
          <div className="liquidity-sources"><div><span><Landmark size={16}/> Bankszámla</span><strong className={bankBalance < 0 ? "negative-balance" : ""}>{bankBalance < 0 ? "−" : ""}{money(bankBalance)}</strong></div><div><span><Wallet size={16}/> Készpénztár</span><strong className={cashBalance < 0 ? "negative-balance" : ""}>{cashBalance < 0 ? "−" : ""}{money(cashBalance)}</strong></div></div>
        </section>
        <div className="metrics-grid"><MetricCard label="Összes bevétel" value={money(totals.income)} note="A kiválasztott hónapban" icon={ArrowUpRight} tone="green" /><MetricCard label="Összes kiadás" value={money(totals.expense)} note="A kiválasztott hónapban" icon={ArrowDownLeft} tone="red" /><MetricCard label="Egyenlegváltozás" value={(totals.income - totals.expense < 0 ? "−" : "") + money(totals.income - totals.expense)} note="Bevételek mínusz kiadások" icon={Activity} tone="purple" /></div>
        <div className="bottom-grid"><section className="panel transactions-panel"><div className="panel-heading"><div><h2>Legutóbbi tranzakciók</h2><p>Legutóbbi pénzügyi események</p></div><button className="text-button">Összes megtekintése <ChevronRight size={14}/></button></div><div className="table-scroll"><table><thead><tr><th>DÁTUM</th><th>MEGNEVEZÉS</th><th>TÍPUS</th><th>FIZETÉSI MÓD</th><th className="align-right">ÖSSZEG</th><th></th></tr></thead><tbody>{transactions.length === 0 ? <tr><td colSpan={6} className="empty-table">Még nincs rögzített tranzakció. Az „Új tranzakció” gombbal veheted fel az elsőt.</td></tr> : transactions.map(tx => <tr key={tx.id}><td>{tx.date}</td><td><strong>{tx.name}</strong></td><td>{tx.kind==="cash_in"?"Bevétel":tx.kind==="cash_out"?"Kiadás":tx.kind==="invoice"?"Számlakifizetés":"Adófizetés"}</td><td>{(()=>{const method=paymentMethods.find(m=>m.id===tx.paymentMethodId);return method?<span className="payment-method-plain"><i style={{backgroundColor:method.color}}/>{method.name}</span>:<span className="muted-cell">Nincs megadva</span>})()}</td><td className={`amount-cell ${tx.amount > 0 ? "income" : "expense"}`}>{tx.amount > 0 ? "+" : "−"}{money(tx.amount)}</td><td><button className="transaction-action view-action" onClick={()=>setViewTransaction(tx)} aria-label={"Tranzakció megtekintése: "+tx.name} title="Részletek"><Eye size={17}/></button></td></tr>)}</tbody></table></div></section>
          <section className="panel alerts-panel"><div className="panel-heading"><div><h2>Figyelmet igényel</h2><p>Közelgő kiadások és fizetési határidők</p></div><button className="add-reminder-button" onClick={()=>{setUpcomingName("");setUpcomingDueDate(new Date().toISOString().slice(0,10));setUpcomingAmount("");setUpcomingModalOpen(true);}} aria-label="Közelgő kiadás hozzáadása" title="Közelgő kiadás hozzáadása"><Plus size={17}/></button></div>{upcomingExpenses.length===0?<div className="empty-module">Még nincs közelgő kiadás rögzítve.</div>:<div className="upcoming-expense-list">{upcomingExpenses.slice().sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).map(item=><div className="upcoming-expense-row" key={item.id}><strong className="upcoming-expense-name">{item.name}</strong><span className="upcoming-due-date">{dateHu(item.dueDate)}</span><strong className="upcoming-expense-amount">{money(item.amount)}</strong><button className="transaction-action complete-action" onClick={()=>{setCompletingExpenseId(item.id);setEditingTransactionId(null);setKind("cash_out");setName(item.name);setAmount(String(item.amount));setDate(new Date().toISOString().slice(0,10));setPaymentMethodId(paymentMethods[0]?.id||"");setPartner("");setNote("Közelgő kiadás teljesítése");setStep("form");setModalOpen(true);}} aria-label={item.name+" teljesítése"} title="Kifizetés teljesítése"><Check size={16}/></button></div>)}</div>}</section>
        </div>
        </> : <><div className="page-heading"><div><div className="eyebrow">ARTEMIS / MUNKATERÜLET</div><h1>{activePage}</h1><p>{activePage === "Tranzakciók" ? "A vállalkozás pénzmozgásainak nyilvántartása." : activePage === "Készpénzállomány" ? "A vállalkozás trezorként kezelt, rendelkezésre álló készpénzének nyilvántartása." : activePage === "Kimutatások" ? "Pénzügyi teljesítmény és időszaki összesítések." : activePage === "Számlák" ? "Bejövő és kimenő számlák nyilvántartása." : activePage === "Fizetési módok" ? "A pénzmozgásokhoz használt fizetési módok és színeik kezelése." : activePage === "Beállítások" ? "Az Artemis munkaterületének beállításai." : "Segítség az Artemis használatához."}</p></div>{activePage === "Tranzakciók" && <button className="primary-button" onClick={openModal}><Plus size={17}/> Új tranzakció</button>}</div>{activePage === "Készpénzállomány" ? <><section className="cash-vault-grid"><div className="metric-card cash-vault-balance"><div className="metric-top"><span className="metric-label">Elérhető készpénz</span><span className="metric-icon green"><Wallet size={19}/></span></div><div className="metric-value">{cashBalance<0?"−":""}{money(cashBalance)}</div><div className="metric-note">Nyitó készpénz: {money(openingBalances.cash)} · Aktuális pénztármozgásokkal korrigálva</div></div><div className="metric-card cash-vault-balance"><div className="metric-top"><span className="metric-label">Bankszámla-egyenleg</span><span className="metric-icon blue"><Landmark size={19}/></span></div><div className="metric-value">{bankBalance<0?"−":""}{money(bankBalance)}</div><div className="metric-note">Nyitó banki egyenleg: {money(openingBalances.bank)} · Aktuális banki pénzmozgásokkal korrigálva</div></div><div className="cash-vault-actions"><button className="primary-button" onClick={()=>{setEditingTransactionId(null);setKind("cash_in");setName("");setAmount("");setCategory("");setDate(new Date().toISOString().slice(0,10));setPaymentMethodId("cash");setPartner("");setNote("");setStep("form");setModalOpen(true);}}><ArrowDownLeft size={17}/> Készpénz befizetése</button><button className="secondary-button" onClick={()=>{setEditingTransactionId(null);setKind("cash_out");setName("");setAmount("");setCategory(categoryGroups.cash_out[0]||"Egyéb");setDate(new Date().toISOString().slice(0,10));setPaymentMethodId("cash");setPartner("");setNote("");setStep("form");setModalOpen(true);}}><ArrowUpRight size={17}/> Készpénz kifizetése</button></div></section><section className="panel transaction-list-panel cash-vault-history"><div className="panel-heading"><div><h2>Készpénzmozgások</h2><p>Minden készpénzzel teljesített befizetés és kifizetés.</p></div><span className="alert-count">{cashTransactions.length} tétel</span></div><div className="table-scroll"><table className="full-transaction-table"><thead><tr><th>DÁTUM</th><th>MEGNEVEZÉS</th><th>TÍPUS</th><th className="align-right">ÖSSZEG</th><th></th></tr></thead><tbody>{cashTransactions.length===0?<tr><td colSpan={6} className="empty-table">Még nincs készpénzmozgás. Rögzíts egy befizetést vagy kifizetést.</td></tr>:cashTransactions.map(tx=><tr key={tx.id}><td>{tx.date}</td><td><strong>{tx.name}</strong></td><td>{tx.kind==="cash_in"?"Befizetés":tx.kind==="cash_out"?"Kifizetés":tx.kind==="invoice"?"Számlakifizetés":"Adófizetés"}</td><td className={`amount-cell ${tx.amount>0?"income":"expense"}`}>{tx.amount>0?"+":"−"}{money(tx.amount)}</td><td><button className="transaction-action view-action" onClick={()=>setViewTransaction(tx)} aria-label={"Tranzakció megtekintése: "+tx.name} title="Részletek"><Eye size={17}/></button></td></tr>)}</tbody></table></div></section></> : activePage === "Tranzakciók" ? <><div className="transaction-overview-grid"><section className="metric-card"><span className="metric-label">Összes találat</span><div className="metric-value">{filteredTransactions.length} db</div><div className="metric-note">A szűrésnek megfelelő tranzakció</div></section><section className="metric-card"><span className="metric-label">Bevételek</span><div className="metric-value">{money(filteredTotals.income)}</div><div className="metric-note">A listában szereplő bevételek</div></section><section className="metric-card"><span className="metric-label">Kiadások</span><div className="metric-value">{money(filteredTotals.expense)}</div><div className="metric-note">A listában szereplő kiadások</div></section><section className="metric-card"><span className="metric-label">Egyenlegváltozás</span><div className="metric-value">{(filteredTotals.income-filteredTotals.expense<0?"−":"")+money(filteredTotals.income-filteredTotals.expense)}</div><div className="metric-note">Bevételek mínusz kiadások</div></section></div><section className="panel transaction-list-panel"><div className="transaction-toolbar"><label className="transaction-search"><Search size={18}/><input value={txSearch} onChange={e=>setTxSearch(e.target.value)} placeholder="Keresés név, partner vagy megjegyzés alapján…"/></label><div className="transaction-filters"><select aria-label="Tranzakció típusa" value={txKindFilter} onChange={e=>setTxKindFilter(e.target.value)}><option value="all">Minden típus</option><option value="cash_in">Bevétel / befizetés</option><option value="cash_out">Kiadás / kifizetés</option><option value="invoice">Számla kifizetése</option><option value="tax">Adófizetés</option></select><input aria-label="Hónap szűrése" type="month" value={txPeriodFilter==="all"?"":txPeriodFilter} onChange={e=>setTxPeriodFilter(e.target.value||"all")}/><select aria-label="Rendezés" value={txSort} onChange={e=>setTxSort(e.target.value)}><option value="newest">Legújabb elöl</option><option value="oldest">Legrégebbi elöl</option><option value="highest">Legnagyobb összeg</option><option value="lowest">Legkisebb összeg</option></select></div></div><div className="transaction-list-caption"><span>{filteredTransactions.length} tranzakció</span><button className="text-button" onClick={()=>{setTxSearch("");setTxKindFilter("all");setTxPeriodFilter("all");setTxSort("newest");}}>Szűrők törlése</button></div><div className="table-scroll"><table className="full-transaction-table"><thead><tr><th>DÁTUM</th><th>MEGNEVEZÉS</th><th>TÍPUS</th><th>FIZETÉSI MÓD</th><th className="align-right">ÖSSZEG</th><th></th></tr></thead><tbody>{filteredTransactions.length===0?<tr><td colSpan={6} className="empty-table">{transactions.length===0?"Még nincs rögzített tranzakció. Hozd létre az elsőt az Új tranzakció gombbal.":"Nincs a szűrésnek megfelelő tranzakció. Próbálj más keresést vagy szűrőt."}</td></tr>:filteredTransactions.map(tx=><tr key={tx.id}><td>{tx.date}</td><td><div className="transaction-name"><div><strong>{tx.name}</strong>{tx.partner&&<small>{tx.partner}</small>}</div></div></td><td><span className="transaction-kind-label">{tx.kind==="cash_in"?"Bevétel":tx.kind==="cash_out"?"Kiadás":tx.kind==="invoice"?"Számlakifizetés":"Adófizetés"}</span></td><td>{(()=>{const method=paymentMethods.find(m=>m.id===tx.paymentMethodId);return method?<span className="payment-method-plain"><i style={{backgroundColor:method.color}}/>{method.name}</span>:<span className="muted-cell">Nincs megadva</span>})()}</td><td className={`amount-cell ${tx.amount>0?"income":"expense"}`}>{tx.amount>0?"+":"−"}{money(tx.amount)}</td><td><div className="transaction-row-actions"><button className="transaction-action edit-action" onClick={()=>editTransaction(tx)} aria-label={"Tranzakció szerkesztése: "+tx.name} title="Szerkesztés"><Pencil size={16}/></button><button className="transaction-action delete-action" onClick={()=>deleteTransaction(tx.id)} aria-label={"Tranzakció törlése: "+tx.name} title="Törlés"><Trash2 size={16}/></button></div></td></tr>)}</tbody></table></div></section></> : activePage === "Fizetési módok" ? <><section className="panel payment-methods-panel"><div className="panel-heading"><div><h2>Fizetési módok</h2><p>A tranzakciókhoz rendelhető pénzforrások.</p></div></div><div className="payment-method-list">{paymentMethods.map(method=><div className="payment-method-row" key={method.id}><span className="payment-method-badge large"><i style={{backgroundColor:method.color}}/>{method.name}</span><span className="payment-method-color">{method.color}</span><button className="delete-transaction" onClick={()=>{if(transactions.some(tx=>tx.paymentMethodId===method.id)){window.alert("Ezt a fizetési módot már használja tranzakció, ezért egyelőre nem törölhető.");return;}if(window.confirm("Biztosan törlöd ezt a fizetési módot?"))setPaymentMethods(current=>current.filter(m=>m.id!==method.id));}} aria-label={`${method.name} törlése`}><Trash2 size={16}/></button></div>)}</div></section><section className="panel payment-method-create"><div className="panel-heading"><div><h2>Új fizetési mód</h2><p>Add meg a nevét és válassz hozzá egy jól felismerhető színt.</p></div></div><form className="payment-method-form" onSubmit={e=>{e.preventDefault();const label=newPaymentMethodName.trim();if(!label)return;if(paymentMethods.some(m=>m.name.toLocaleLowerCase("hu-HU")===label.toLocaleLowerCase("hu-HU"))){window.alert("Ilyen nevű fizetési mód már létezik.");return;}setPaymentMethods(current=>[...current,{id:crypto.randomUUID(),name:label,color:newPaymentMethodColor}]);setNewPaymentMethodName("");}}><label className="form-field">Fizetési mód neve<input required value={newPaymentMethodName} onChange={e=>setNewPaymentMethodName(e.target.value)} placeholder="Pl. Átutalás"/></label><label className="form-field">Jelölőszín<input type="color" value={newPaymentMethodColor} onChange={e=>setNewPaymentMethodColor(e.target.value)}/></label><button className="primary-button" type="submit"><Plus size={16}/> Hozzáadás</button></form></section></> : <section className="panel module-panel"><div className="empty-state"><span className="empty-state-icon">{activePage === "Készpénzállomány" ? <Wallet/> : activePage === "Kimutatások" ? <Activity/> : activePage === "Számlák" ? <FileText/> : activePage === "Beállítások" ? <Settings/> : <CircleHelp/>}</span><h2>{activePage === "Készpénzállomány" ? "Még nincs készpénzmozgás" : activePage === "Kimutatások" ? "Még nincs mit kimutatni" : activePage === "Számlák" ? "Még nincs számla" : activePage === "Beállítások" ? "Beállítások hamarosan" : "Súgó és támogatás hamarosan"}</h2><p>"Ez a modul üres munkaterülettel indul. A következő fejlesztési körökben ide kerülnek a hozzá tartozó funkciók."</p></div></section>}</>}
        <footer className="footer"><span>© 2027 Artemis Financial</span><span>Pénzügyek, átláthatóan.</span><span><i/> Helyi adattárolás · Felhőszinkron még nincs</span></footer>
      </div>
    </section>
    {modalOpen && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModalOpen(false); }}><section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-modal-title">
      <div className="modal-heading"><div><span className="eyebrow">ÚJ PÉNZÜGYI ESEMÉNY</span><h2 id="transaction-modal-title">{step === "choose" ? "Milyen tranzakciót rögzítesz?" : editingTransactionId ? "Tranzakció szerkesztése" : kind === "invoice" ? "Számla kifizetése" : kind === "tax" ? "Adófizetés rögzítése" : kind === "cash_in" ? "Egyéb befizetés" : "Egyéb kifizetés"}</h2><p>{step === "choose" ? "Válaszd ki a tranzakció típusát." : "Töltsd ki a tranzakció legfontosabb adatait."}</p></div><button className="icon-button" onClick={() => setModalOpen(false)} aria-label="Bezárás"><X size={20}/></button></div>
      {step === "choose" ? <div className="type-tiles">
        <button className="type-tile" onClick={() => chooseKind("cash_in")}><span className="tile-icon green"><ArrowDownLeft size={22}/></span><strong>Bevétel / befizetés</strong><small>Egyéb pénz beérkezése, növeli a likviditást.</small></button>
        <button className="type-tile" onClick={() => chooseKind("cash_out")}><span className="tile-icon red"><ArrowUpRight size={22}/></span><strong>Kiadás / kifizetés</strong><small>Egyéb pénzkiadás, csökkenti a likviditást.</small></button>
        <button className="type-tile" onClick={() => chooseKind("invoice")}><span className="tile-icon purple"><ReceiptText size={22}/></span><strong>Számla kifizetése</strong><small>Tételes számlaadatok és ÁFA kezelése.</small></button>
        <button className="type-tile" onClick={() => chooseKind("tax")}><span className="tile-icon blue"><Calculator size={22}/></span><strong>Adó fizetése</strong><small>Adónem és befizetett összeg rögzítése.</small></button>
      </div> : <form onSubmit={save}>
        <button type="button" className="back-link" onClick={() => setStep("choose")}>← Vissza a tranzakciótípusokhoz</button>
        <div className="form-grid">
          {kind === "invoice" && <>
            <label className="form-field full">Számla megnevezése / partner<input value={name} onChange={e => setName(e.target.value)} placeholder="Pl. Irodaszer számla – XY Kft."/></label>
            <label className="form-field">Kategória<select required value={category} onChange={e => setCategory(e.target.value)}>{}</select></label><label className="form-field">Számla kelte<input type="date" value={date} onChange={e => setDate(e.target.value)} required/></label>
            <label className="form-field">Partner / szállító<input value={partner} onChange={e => setPartner(e.target.value)} placeholder="Szállító neve"/></label>
            <div className="form-field full"><div className="line-items-heading"><strong>Számlatételek</strong><button type="button" className="text-button" onClick={() => setItems(current => [...current, newLine()])}><Plus size={15}/> Tétel hozzáadása</button></div>
              {items.map((item, index) => <div className="invoice-line" key={item.id}><div className="line-title"><label>Tétel megnevezése<input value={item.name} onChange={e => setItems(current => current.map(x => x.id === item.id ? {...x,name:e.target.value} : x))} placeholder="Pl. Irodai papír"/></label><button type="button" className="remove-line" onClick={() => setItems(current => current.length > 1 ? current.filter(x => x.id !== item.id) : current)} aria-label="Tétel törlése"><Trash2 size={16}/></button></div><div className="line-fields"><label>Mennyiség<input type="number" min="0.01" step="any" value={item.quantity} onChange={e => setItems(current => current.map(x => x.id === item.id ? {...x,quantity:e.target.value} : x))}/></label><label>Bruttó egységár (Ft)<input type="number" min="0" step="1" value={item.unitGross} onChange={e => setItems(current => current.map(x => x.id === item.id ? {...x,unitGross:e.target.value} : x))} placeholder="0"/></label><label>ÁFA-kulcs<select value={item.vat} onChange={e => setItems(current => current.map(x => x.id === item.id ? {...x,vat:e.target.value} : x))}>{vatOptions.map(v => <option key={v} value={v}>{v === "AAM" || v === "Tárgyi adómentes" || v === "Fordított adózás" ? v : v + "%"}</option>)}</select></label></div><div className="line-total">Tétel bruttó összege: <strong>{money((Number(item.quantity)||0)*(Number(item.unitGross)||0))}</strong></div></div>)}
            </div><div className="invoice-grand-total full"><span>Számla bruttó végösszege</span><strong>{money(invoiceTotal)}</strong></div>
          </>}
          {kind === "tax" && <><label className="form-field full">Adó megnevezése<input required value={taxName} onChange={e => setTaxName(e.target.value)} placeholder="Pl. ÁFA, SZJA, járulék"/></label><label className="form-field">Kategória<select required value={category} onChange={e => setCategory(e.target.value)}>{}</select></label><label className="form-field">Befizetett összeg (Ft)<input required type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0"/></label><label className="form-field">Befizetés dátuma<input required type="date" value={date} onChange={e => setDate(e.target.value)}/></label></>}
          {(kind === "cash_in" || kind === "cash_out") && <><label className="form-field full">Megnevezés *<input required value={name} onChange={e => setName(e.target.value)} placeholder="Pl. ügyfélbefizetés vagy kisebb beszerzés"/></label><label className="form-field">Kategória *<select required value={category} onChange={e => setCategory(e.target.value)}>{}</select></label><label className="form-field">Összeg (Ft) *<input required type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0"/></label><label className="form-field">Dátum<input type="date" value={date} onChange={e => setDate(e.target.value)}/></label></>}
          <label className="form-field">Fizetési mód *<select required value={paymentMethodId} onChange={e => setPaymentMethodId(e.target.value)}>{paymentMethods.map(method => <option key={method.id} value={method.id}>{method.name}</option>)}</select></label><label className="form-field full">Megjegyzés (nem kötelező)<textarea rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="További információ…"/></label>
        </div>
        <p className="form-hint">A rögzített adatok egyelőre ezen az eszközön tárolódnak. Az ÁFA-kulcs a számlatételhez kerül elmentésre; az adózási elszámolást még nem számítja ki a rendszer.</p>
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setStep("choose")}>Vissza</button><button type="submit" className="primary-button"><Save size={16}/> {completingExpenseId ? "Teljesítés" : editingTransactionId ? "Módosítások mentése" : "Tranzakció mentése"}</button></div>
      </form>}
    </section></div>}
    {upcomingModalOpen && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setUpcomingModalOpen(false);}}><section className="transaction-modal upcoming-modal" role="dialog" aria-modal="true" aria-labelledby="upcoming-modal-title"><div className="modal-heading"><div><span className="eyebrow">PÉNZÜGYI EMLÉKEZTETŐ</span><h2 id="upcoming-modal-title">Közelgő kiadás hozzáadása</h2><p>A határidő megjelenik az áttekintésen.</p></div><button className="icon-button" onClick={()=>setUpcomingModalOpen(false)} aria-label="Bezárás"><X size={20}/></button></div><form onSubmit={e=>{e.preventDefault();const value=Number(upcomingAmount);if(!upcomingName.trim()||!upcomingDueDate||value<=0)return;setUpcomingExpenses(current=>[...current,{id:crypto.randomUUID(),name:upcomingName.trim(),dueDate:upcomingDueDate,amount:value}]);setUpcomingModalOpen(false);}}><div className="form-grid"><label className="form-field full">Megnevezés<input required value={upcomingName} onChange={e=>setUpcomingName(e.target.value)} placeholder="Pl. KATA adó"/></label><label className="form-field">Határidő<input required type="date" value={upcomingDueDate} onChange={e=>setUpcomingDueDate(e.target.value)}/></label><label className="form-field">Összeg (Ft)<input required type="number" min="1" step="1" value={upcomingAmount} onChange={e=>setUpcomingAmount(e.target.value)} placeholder="50000"/></label></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setUpcomingModalOpen(false)}>Mégse</button><button type="submit" className="primary-button"><Plus size={16}/> Kiadás hozzáadása</button></div></form></section></div>}
    {viewTransaction && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setViewTransaction(null);}}><section className="transaction-modal transaction-detail-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-detail-title"><div className="modal-heading"><div><span className="eyebrow">TRANZAKCIÓ RÉSZLETEI</span><h2 id="transaction-detail-title">{viewTransaction.name}</h2><p>{viewTransaction.date}</p></div><button className="icon-button" onClick={()=>setViewTransaction(null)} aria-label="Bezárás"><X size={20}/></button></div><div className="transaction-detail-grid"><div><span>Típus</span><strong>{viewTransaction.kind==="cash_in"?"Bevétel / befizetés":viewTransaction.kind==="cash_out"?"Kiadás / kifizetés":viewTransaction.kind==="invoice"?"Számla kifizetése":"Adófizetés"}</strong></div><div><span>Kategória</span><strong>{viewTransaction.category}</strong></div><div><span>Fizetési mód</span><strong>{paymentMethods.find(m=>m.id===viewTransaction.paymentMethodId)?.name || "Nincs megadva"}</strong></div><div><span>Összeg</span><strong className={viewTransaction.amount>0?"income":"expense"}>{viewTransaction.amount>0?"+":"−"}{money(viewTransaction.amount)}</strong></div>{viewTransaction.partner&&<div><span>Partner</span><strong>{viewTransaction.partner}</strong></div>}{viewTransaction.taxName&&<div><span>Adónem</span><strong>{viewTransaction.taxName}</strong></div>}</div>{viewTransaction.kind==="invoice"&&<section className="invoice-detail-section"><h3>Számla tételei</h3>{viewTransaction.items?.length?<div className="table-scroll"><table className="invoice-detail-table"><thead><tr><th>Tétel</th><th>Mennyiség</th><th>Bruttó egységár</th><th>ÁFA</th><th className="align-right">Összesen</th></tr></thead><tbody>{viewTransaction.items.map(item=><tr key={item.id}><td>{item.name||"Névtelen tétel"}</td><td>{item.quantity}</td><td>{money(Number(item.unitGross)||0)}</td><td>{item.vat}</td><td className="align-right">{money((Number(item.quantity)||0)*(Number(item.unitGross)||0))}</td></tr>)}</tbody></table></div>:<p>Ehhez a tranzakcióhoz nem tartoznak részletes számlatételek.</p>}</section>}{viewTransaction.note&&<div className="transaction-detail-note"><span>Megjegyzés</span><p>{viewTransaction.note}</p></div>}<div className="modal-actions"><button className="secondary-button" onClick={()=>setViewTransaction(null)}>Bezárás</button></div></section></div>}
  </main>;
}
