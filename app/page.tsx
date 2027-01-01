"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownLeft, ArrowUpRight, Bell, BriefcaseBusiness, CalendarDays,
  ChevronDown, ChevronRight, CircleHelp, FileText, Home, LayoutGrid, Menu,
  MoreHorizontal, Plus, Search, Settings, ShieldCheck, Sun, Tag, Wallet, X,
  ReceiptText, Landmark, Calculator, Save, Trash2,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";

type TxKind = "cash_in" | "cash_out" | "invoice" | "tax";
type LineItem = { id: string; name: string; quantity: string; unitGross: string; vat: string };
type Transaction = { id: string; kind: TxKind; name: string; category: string; date: string; dateISO?: string; amount: number; partner?: string; account?: string; note?: string; taxName?: string; items?: LineItem[] };
const defaultCategories: Record<TxKind, string[]> = { cash_in: ["Egyéb", "Repwise bevétel", "Ügyfélbevétel", "Termékértékesítés"], cash_out: ["Egyéb", "Szoftver és előfizetés", "Marketing", "Utazás", "Irodai költség", "Könyvelés", "Eszközbeszerzés"], invoice: ["Számla kifizetése"], tax: ["Adófizetés"] };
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
  const [modalOpen, setModalOpen] = useState(false);
  const [step, setStep] = useState<"choose" | "form">("choose");
  const [kind, setKind] = useState<TxKind>("cash_out");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [categoryGroups, setCategoryGroups] = useState<Record<TxKind, string[]>>(defaultCategories);
  const [category, setCategory] = useState(defaultCategories.cash_out[0]);
  const [newCategory, setNewCategory] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [partner, setPartner] = useState("");
  const [note, setNote] = useState("");
  const [taxName, setTaxName] = useState("Általános forgalmi adó");
  const [items, setItems] = useState<LineItem[]>([newLine()]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedCategories = localStorage.getItem("artemis-category-groups-v1");
      if (savedCategories) setCategoryGroups({ ...defaultCategories, ...JSON.parse(savedCategories) });
    } catch { /* use default categories */ }
    try { localStorage.removeItem("artemis-transactions-v2"); localStorage.removeItem("artemis-transactions"); } catch { /* local data unavailable */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) localStorage.setItem("artemis-transactions-v3", JSON.stringify(transactions)); }, [transactions, loaded]);
  useEffect(() => { if (loaded) localStorage.setItem("artemis-category-groups-v1", JSON.stringify(categoryGroups)); }, [categoryGroups, loaded]);

  const openModal = () => { setStep("choose"); setModalOpen(true); };
  const chooseKind = (value: TxKind) => {
    setKind(value); setName(""); setAmount(""); setCategory(categoryGroups[value][0] || "Egyéb");
    setDate(new Date().toISOString().slice(0, 10)); setPartner(""); setNote(""); setTaxName("Általános forgalmi adó"); setItems([newLine()]); setStep("form");
  };
  const invoiceTotal = items.reduce((sum, item) => sum + (Math.max(0, Number(item.quantity) || 0) * Math.max(0, Number(item.unitGross) || 0)), 0);
  const periodTransactions = useMemo(() => transactions.filter(tx => transactionMonth(tx) === period), [transactions, period]);
  const totals = useMemo(() => periodTransactions.reduce((acc, tx) => { if (tx.amount > 0) acc.income += tx.amount; else acc.expense += Math.abs(tx.amount); return acc; }, { income: 0, expense: 0 }), [periodTransactions]);
  const liquidity = useMemo(() => transactions.reduce((sum, tx) => sum + tx.amount, 0), [transactions]);
  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numeric = kind === "invoice" ? invoiceTotal : Number(amount);
    if (!numeric || numeric <= 0) return;
    const label = kind === "tax" ? taxName : name.trim();
    if (!label) return;
    const signed = kind === "cash_in" ? numeric : -numeric;
    const tx: Transaction = { id: crypto.randomUUID(), kind, name: kind === "invoice" ? (name.trim() || "Számla kifizetése") : label, category, date: dateHu(date), dateISO: date, amount: signed, partner, note, taxName: kind === "tax" ? taxName : undefined, items: kind === "invoice" ? items : undefined };
    setTransactions(current => [tx, ...current]); setModalOpen(false);
  };

  return <main className={`app-shell ${darkMode ? "dark" : ""}`}>
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
      <a className="brand" href="#" aria-label="Artemis főoldal"><ArtemisMark /><span>artemis</span></a>
      <div className="workspace-label">MUNKATERÜLET</div>
      <nav className="main-nav">
        <NavItem icon={Home} label="Áttekintés" active={activePage === "Áttekintés"} onClick={() => setActivePage("Áttekintés")} /><NavItem icon={ArrowDownLeft} label="Tranzakciók" active={activePage === "Tranzakciók"} onClick={() => setActivePage("Tranzakciók")} /><NavItem icon={Wallet} label="Számlák és egyenlegek" active={activePage === "Számlák és egyenlegek"} onClick={() => setActivePage("Számlák és egyenlegek")} /><NavItem icon={Activity} label="Kimutatások" active={activePage === "Kimutatások"} onClick={() => setActivePage("Kimutatások")} /><NavItem icon={FileText} label="Számlák" active={activePage === "Számlák"} onClick={() => setActivePage("Számlák")} /><NavItem icon={Tag} label="Kategóriák" active={activePage === "Kategóriák"} onClick={() => setActivePage("Kategóriák")} />
      </nav>
      <div className="sidebar-bottom"><NavItem icon={Settings} label="Beállítások" active={activePage === "Beállítások"} onClick={() => setActivePage("Beállítások")} /><NavItem icon={CircleHelp} label="Súgó és támogatás" active={activePage === "Súgó és támogatás"} onClick={() => setActivePage("Súgó és támogatás")} /><div className="profile-card"><div className="avatar">AE</div><div className="profile-copy"><strong>Artemis EV</strong><span>Személyes munkaterület</span></div><MoreHorizontal size={18} /></div></div>
    </aside>
    {mobileOpen && <button className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Menü bezárása"><X size={20} /></button>}
    <section className="main-area">
      <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menü"><Menu size={19} /></button><div className="breadcrumb"><span>Munkaterület</span><ChevronRight size={14} /><strong>{activePage}</strong></div><div className="topbar-actions"><button className="icon-button search-trigger" aria-label="Keresés"><Search size={19} /></button><button className="icon-button notification-button" aria-label="Értesítések"><Bell size={19} /><i /></button><button className="icon-button" onClick={() => setDarkMode(!darkMode)} aria-label="Megjelenés váltása"><Sun size={19} /></button><div className="top-profile"><div className="top-avatar"><ArtemisMark /></div><div><strong>Artemis EV</strong><span>hello@artemis.app</span></div><ChevronDown size={15} /></div></div></header>
      <div className="content">
        {activePage === "Áttekintés" ? <>
        <div className="page-heading"><div><div className="eyebrow">ÁTTEKINTÉS / PÉNZÜGYEK</div><h1>Üdvözöl az Artemis!</h1><p>Vállalkozásod pénzügyeinek aktuális áttekintése.</p></div><div className="heading-actions"><label className="period-picker"><CalendarDays size={16}/><span>Szűrt hónap</span><input aria-label="Szűrt hónap" type="month" value={period} onChange={e => setPeriod(e.target.value)}/></label><button className="primary-button" onClick={openModal}><Plus size={17} /> Új tranzakció</button></div></div>
        <div className="section-heading"><span>PÉNZÜGYI ÁTTEKINTÉS</span><button>Részletek <ChevronRight size={14} /></button></div>
        <div className="metrics-grid"><MetricCard label="Összes bevétel" value={money(totals.income)} note="Rögzített bevételek" icon={ArrowUpRight} tone="green" /><MetricCard label="Összes kiadás" value={money(totals.expense)} note="Rögzített kiadások" icon={ArrowDownLeft} tone="red" /><MetricCard label="Egyenlegváltozás" value={money(totals.income - totals.expense)} note="Bevételek mínusz kiadások" icon={Activity} tone="purple" /><MetricCard label="Likviditás" value={(liquidity < 0 ? "−" : "") + money(liquidity)} note="Aktuális pénzforrás-egyenleg" icon={Wallet} tone="blue" /></div>
        <div className="analytics-grid">
          <section className="panel revenue-panel"><div className="panel-heading"><div><h2>Bevételek és kiadások</h2><p>Havi pénzmozgások</p></div><select value={period} onChange={e => setPeriod(e.target.value)} aria-label="Hónap kiválasztása"><option value={period}>{period}</option></select></div><div className="chart-wrap bar-chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={[]} barGap={5} barCategoryGap="23%" margin={{top:10,right:5,left:-14,bottom:0}}><CartesianGrid vertical={false} stroke="#ECECF2" strokeDasharray="4 5"/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill:"#858596",fontSize:11}} dy={10}/><YAxis axisLine={false} tickLine={false} tick={{fill:"#858596",fontSize:11}} tickFormatter={v => `${v/1000}M`}/><Tooltip formatter={v => [`${Number(v).toLocaleString("hu-HU")} ezer Ft`, ""]}/><Bar dataKey="income" name="Bevétel" fill="#21834A" radius={[5,5,0,0]}/><Bar dataKey="expense" name="Kiadás" fill="#C63D45" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div><div className="chart-legend"><span><i className="legend-green"/>Bevétel</span><span><i className="legend-red"/>Kiadás</span></div></section>
          <section className="panel cash-panel"><div className="panel-heading"><div><h2>Nettó pénzáramlás</h2><p>Likviditási trend</p></div><MoreHorizontal size={19}/></div><div className="cash-summary"><strong className={liquidity < 0 ? "negative-balance" : ""}>{(liquidity < 0 ? "−" : "") + money(liquidity)}</strong><span>Aktuális likviditás</span></div><div className="chart-wrap cash-chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={[]} margin={{top:10,right:7,left:-18,bottom:0}}><defs><linearGradient id="cashFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5748C8" stopOpacity={.2}/><stop offset="100%" stopColor="#5748C8" stopOpacity={.01}/></linearGradient></defs><CartesianGrid vertical={false} stroke="#ECECF2" strokeDasharray="4 5"/><XAxis dataKey="year" axisLine={false} tickLine={false} tick={{fill:"#858596",fontSize:11}} dy={8}/><YAxis hide domain={[0,110]}/><Tooltip formatter={v => [`${v} index`, "Pénzáramlás"]}/><Area type="monotone" dataKey="value" stroke="#5142BD" strokeWidth={2.8} fill="url(#cashFill)"/></AreaChart></ResponsiveContainer></div></section>
        </div>
        <div className="bottom-grid"><section className="panel transactions-panel"><div className="panel-heading"><div><h2>Legutóbbi tranzakciók</h2><p>Legutóbbi pénzügyi események</p></div><button className="text-button">Összes megtekintése <ChevronRight size={14}/></button></div><div className="table-scroll"><table><thead><tr><th>TRANZAKCIÓ</th><th>KATEGÓRIA</th><th>DÁTUM</th><th className="align-right">ÖSSZEG</th><th>ÁLLAPOT</th></tr></thead><tbody>{transactions.length === 0 ? <tr><td colSpan={5} className="empty-table">Még nincs rögzített tranzakció. Az „Új tranzakció” gombbal veheted fel az elsőt.</td></tr> : transactions.map(tx => <tr key={tx.id}><td><div className="transaction-name"><span className={`transaction-icon ${tx.amount > 0 ? "income" : "expense"}`}>{tx.kind === "invoice" ? <ReceiptText size={16}/> : tx.kind === "tax" ? <Calculator size={16}/> : tx.amount > 0 ? <ArrowUpRight size={16}/> : <ArrowDownLeft size={16}/>}</span><strong>{tx.name}</strong></div></td><td><span className="category-pill">{tx.category}</span></td><td className="date-cell">{tx.date}</td><td className={`amount-cell ${tx.amount > 0 ? "income" : "expense"}`}>{tx.amount > 0 ? "+" : "−"}{money(tx.amount)}</td><td><span className="status-pill completed">Rögzítve</span></td></tr>)}</tbody></table></div></section>
          <section className="panel alerts-panel"><div className="panel-heading"><div><h2>Figyelmet igényel</h2><p>Fontos pénzügyi emlékeztetők</p></div><span className="alert-count">0</span></div><div className="empty-module">Még nincs megjeleníthető értesítés.</div></section>
        </div>
        </> : <><div className="page-heading"><div><div className="eyebrow">ARTEMIS / MUNKATERÜLET</div><h1>{activePage}</h1><p>{activePage === "Tranzakciók" ? "A vállalkozás pénzmozgásainak nyilvántartása." : activePage === "Számlák és egyenlegek" ? "Pénzforrások és bankszámla-egyenlegek kezelése." : activePage === "Kimutatások" ? "Pénzügyi teljesítmény és időszaki összesítések." : activePage === "Számlák" ? "Bejövő és kimenő számlák nyilvántartása." : activePage === "Kategóriák" ? "A tranzakciók saját kategóriáinak rendszerezése." : activePage === "Beállítások" ? "Az Artemis munkaterületének beállításai." : "Segítség az Artemis használatához."}</p></div>{activePage === "Tranzakciók" && <button className="primary-button" onClick={openModal}><Plus size={17}/> Új tranzakció</button>}</div>{activePage === "Kategóriák" ? <div className="category-grid">{([{kind:"cash_in" as TxKind,title:"Bevétel / befizetés",description:"A bevételekhez és beérkező pénzekhez választható kategóriák.",tone:"green",Icon:ArrowDownLeft},{kind:"cash_out" as TxKind,title:"Kiadás / kifizetés",description:"A kiadásokhoz és kimenő pénzekhez választható kategóriák.",tone:"red",Icon:ArrowUpRight},{kind:"invoice" as TxKind,title:"Számla kifizetése",description:"A számlakifizetések kategóriái.",tone:"purple",Icon:ReceiptText},{kind:"tax" as TxKind,title:"Adófizetés",description:"Az adófizetések kategóriái.",tone:"blue",Icon:Calculator}] as const).map(group => <section className="panel category-card" key={group.kind}><span className={`tile-icon ${group.tone}`}><group.Icon size={22}/></span><h2>{group.title}</h2><p>{group.description}</p><div className="category-chip-list">{categoryGroups[group.kind].map(item => <span className="editable-category" key={item}>{item}<button type="button" aria-label={`Törlés: ${item}`} onClick={() => setCategoryGroups(current => ({...current,[group.kind]:current[group.kind].filter(value => value !== item)}))}><X size={13}/></button></span>)}</div><form className="add-category-form" onSubmit={event => {event.preventDefault();const value=newCategory.trim();if(value && !categoryGroups[group.kind].some(item=>item.toLocaleLowerCase("hu-HU")===value.toLocaleLowerCase("hu-HU"))){setCategoryGroups(current=>({...current,[group.kind]:[...current[group.kind],value]}));setNewCategory("");}}}><input aria-label={group.title + " új kategória"} value={newCategory} onChange={event=>setNewCategory(event.target.value)} placeholder="Új kategória neve"/><button type="submit" className="secondary-button"><Plus size={14}/> Hozzáadás</button></form></section>)}</div> : <section className="panel module-panel"><div className="empty-state"><span className="empty-state-icon">{activePage === "Tranzakciók" ? <ArrowDownLeft/> : activePage === "Számlák és egyenlegek" ? <Wallet/> : activePage === "Kimutatások" ? <Activity/> : activePage === "Számlák" ? <FileText/> : activePage === "Kategóriák" ? <Tag/> : activePage === "Beállítások" ? <Settings/> : <CircleHelp/>}</span><h2>{activePage === "Tranzakciók" ? "Még nincs tranzakció" : activePage === "Számlák és egyenlegek" ? "Még nincs pénzforrás" : activePage === "Kimutatások" ? "Még nincs mit kimutatni" : activePage === "Számlák" ? "Még nincs számla" : activePage === "Kategóriák" ? "Kategóriák kezelése hamarosan" : activePage === "Beállítások" ? "Beállítások hamarosan" : "Súgó és támogatás hamarosan"}</h2><p>{activePage === "Tranzakciók" ? "Hozd létre az első tranzakciódat, és itt fog megjelenni a teljes listád." : "Ez a modul üres munkaterülettel indul. A következő fejlesztési körökben ide kerülnek a hozzá tartozó funkciók."}</p>{activePage === "Tranzakciók" && <button className="primary-button" onClick={openModal}><Plus size={16}/> Első tranzakció rögzítése</button>}</div></section>}</>}
        <footer className="footer"><span>© 2027 Artemis Financial</span><span>Pénzügyek, átláthatóan.</span><span><i/> Kezdeti verzió · Mintaadatok</span></footer>
      </div>
    </section>
    {modalOpen && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModalOpen(false); }}><section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-modal-title">
      <div className="modal-heading"><div><span className="eyebrow">ÚJ PÉNZÜGYI ESEMÉNY</span><h2 id="transaction-modal-title">{step === "choose" ? "Milyen tranzakciót rögzítesz?" : kind === "invoice" ? "Számla kifizetése" : kind === "tax" ? "Adófizetés rögzítése" : kind === "cash_in" ? "Egyéb befizetés" : "Egyéb kifizetés"}</h2><p>{step === "choose" ? "Válaszd ki a tranzakció típusát." : "Töltsd ki a tranzakció legfontosabb adatait."}</p></div><button className="icon-button" onClick={() => setModalOpen(false)} aria-label="Bezárás"><X size={20}/></button></div>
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
            <label className="form-field">Kategória<select required value={category} onChange={e => setCategory(e.target.value)}>{categoryGroups.invoice.map(c => <option key={c}>{c}</option>)}</select></label><label className="form-field">Számla kelte<input type="date" value={date} onChange={e => setDate(e.target.value)} required/></label>
            <label className="form-field">Partner / szállító<input value={partner} onChange={e => setPartner(e.target.value)} placeholder="Szállító neve"/></label>
            <div className="form-field full"><div className="line-items-heading"><strong>Számlatételek</strong><button type="button" className="text-button" onClick={() => setItems(current => [...current, newLine()])}><Plus size={15}/> Tétel hozzáadása</button></div>
              {items.map((item, index) => <div className="invoice-line" key={item.id}><div className="line-title"><label>Tétel megnevezése<input value={item.name} onChange={e => setItems(current => current.map(x => x.id === item.id ? {...x,name:e.target.value} : x))} placeholder="Pl. Irodai papír"/></label><button type="button" className="remove-line" onClick={() => setItems(current => current.length > 1 ? current.filter(x => x.id !== item.id) : current)} aria-label="Tétel törlése"><Trash2 size={16}/></button></div><div className="line-fields"><label>Mennyiség<input type="number" min="0.01" step="any" value={item.quantity} onChange={e => setItems(current => current.map(x => x.id === item.id ? {...x,quantity:e.target.value} : x))}/></label><label>Bruttó egységár (Ft)<input type="number" min="0" step="1" value={item.unitGross} onChange={e => setItems(current => current.map(x => x.id === item.id ? {...x,unitGross:e.target.value} : x))} placeholder="0"/></label><label>ÁFA-kulcs<select value={item.vat} onChange={e => setItems(current => current.map(x => x.id === item.id ? {...x,vat:e.target.value} : x))}>{vatOptions.map(v => <option key={v} value={v}>{v === "AAM" || v === "Tárgyi adómentes" || v === "Fordított adózás" ? v : v + "%"}</option>)}</select></label></div><div className="line-total">Tétel bruttó összege: <strong>{money((Number(item.quantity)||0)*(Number(item.unitGross)||0))}</strong></div></div>)}
            </div><div className="invoice-grand-total full"><span>Számla bruttó végösszege</span><strong>{money(invoiceTotal)}</strong></div>
          </>}
          {kind === "tax" && <><label className="form-field full">Adó megnevezése<input required value={taxName} onChange={e => setTaxName(e.target.value)} placeholder="Pl. ÁFA, SZJA, járulék"/></label><label className="form-field">Kategória<select required value={category} onChange={e => setCategory(e.target.value)}>{categoryGroups.tax.map(c => <option key={c}>{c}</option>)}</select></label><label className="form-field">Befizetett összeg (Ft)<input required type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0"/></label><label className="form-field">Befizetés dátuma<input required type="date" value={date} onChange={e => setDate(e.target.value)}/></label></>}
          {(kind === "cash_in" || kind === "cash_out") && <><label className="form-field full">Megnevezés *<input required value={name} onChange={e => setName(e.target.value)} placeholder="Pl. ügyfélbefizetés vagy kisebb beszerzés"/></label><label className="form-field">Kategória *<select required value={category} onChange={e => setCategory(e.target.value)}>{categoryGroups[kind].map(c => <option key={c}>{c}</option>)}</select></label><label className="form-field">Összeg (Ft) *<input required type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0"/></label><label className="form-field">Dátum<input type="date" value={date} onChange={e => setDate(e.target.value)}/></label></>}
          <label className="form-field full">Megjegyzés (nem kötelező)<textarea rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="További információ…"/></label>
        </div>
        <p className="form-hint">A rögzített adatok egyelőre ezen az eszközön tárolódnak. Az ÁFA-kulcs a számlatételhez kerül elmentésre; az adózási elszámolást még nem számítja ki a rendszer.</p>
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setStep("choose")}>Vissza</button><button type="submit" className="primary-button"><Save size={16}/> Tranzakció mentése</button></div>
      </form>}
    </section></div>}
  </main>;
}
