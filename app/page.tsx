"use client";

import { useState } from "react";
import {
  Activity, ArrowDownLeft, ArrowUpRight, Bell, BriefcaseBusiness, CalendarDays,
  ChevronDown, ChevronRight, CircleHelp, FileText, Home, LayoutGrid, Menu,
  MoreHorizontal, Plus, Search, Settings, ShieldCheck, Sun, Tag, Wallet, X,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";

const monthly = [
  { month: "Jan", income: 680, expense: 290 }, { month: "Feb", income: 760, expense: 310 },
  { month: "Mar", income: 720, expense: 340 }, { month: "Apr", income: 890, expense: 360 },
  { month: "May", income: 810, expense: 330 }, { month: "Jun", income: 960, expense: 420 },
  { month: "Jul", income: 880, expense: 380 }, { month: "Aug", income: 1040, expense: 450 },
  { month: "Sep", income: 920, expense: 390 }, { month: "Oct", income: 1110, expense: 470 },
  { month: "Nov", income: 980, expense: 410 }, { month: "Dec", income: 1200, expense: 510 },
];
const cashFlow = [
  { year: "2022", value: 42 }, { year: "2023", value: 58 }, { year: "2024", value: 54 },
  { year: "2025", value: 76 }, { year: "2026", value: 92 },
];
const transactions = [
  { name: "Adobe Creative Cloud", category: "Software", date: "Dec 28, 2026", amount: -12900, type: "expense", icon: LayoutGrid },
  { name: "Website project · Acme", category: "Client payment", date: "Dec 27, 2026", amount: 450000, type: "income", icon: BriefcaseBusiness },
  { name: "Business travel", category: "Travel", date: "Dec 22, 2026", amount: -86500, type: "expense", icon: CalendarDays },
  { name: "Monthly retainer · Northstar", category: "Client payment", date: "Dec 18, 2026", amount: 320000, type: "income", icon: BriefcaseBusiness },
];
const alerts = [
  { title: "Upcoming tax payment", detail: "Due in 10 days · 542,000 Ft", icon: CalendarDays, tone: "purple" },
  { title: "Monthly revenue target achieved", detail: "+12.4% compared to last month", icon: ShieldCheck, tone: "green" },
  { title: "Quarterly review scheduled", detail: "January 12, 2027 · 10:00", icon: FileText, tone: "blue" },
];
const money = (value: number) => new Intl.NumberFormat("hu-HU", { maximumFractionDigits: 0 }).format(Math.abs(value)) + " Ft";

function ArtemisMark() {
  return <svg viewBox="0 0 42 42" className="brand-mark" aria-hidden="true">
    <path d="M7 31.5 20.8 7l13.8 24.5" fill="none" stroke="currentColor" strokeWidth="4.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14.2 25.3h13.2" fill="none" stroke="currentColor" strokeWidth="4.3" strokeLinecap="round" />
  </svg>;
}
function NavItem({ icon: Icon, label, active = false }: { icon: React.ElementType; label: string; active?: boolean }) {
  return <button className={`nav-item ${active ? "active" : ""}`}><Icon size={18} strokeWidth={1.8} /><span>{label}</span></button>;
}
function MetricCard({ label, value, note, icon: Icon, tone }: { label: string; value: string; note: string; icon: React.ElementType; tone: string }) {
  return <section className="metric-card"><div className="metric-top"><span className="metric-label">{label}</span><span className={`metric-icon ${tone}`}><Icon size={18} /></span></div><div className="metric-value">{value}</div><div className="metric-note"><span className="note-dot" />{note}</div></section>;
}

export default function DashboardPage() {
  const [period, setPeriod] = useState("2026");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  return <main className={`app-shell ${darkMode ? "dark" : ""}`}>
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
      <a className="brand" href="#" aria-label="Artemis home"><ArtemisMark /><span>artemis</span></a>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="main-nav">
        <NavItem icon={Home} label="Dashboard" active />
        <NavItem icon={ArrowDownLeft} label="Transactions" />
        <NavItem icon={Wallet} label="Accounts" />
        <NavItem icon={Activity} label="Reports" />
        <NavItem icon={FileText} label="Invoices" />
        <NavItem icon={Tag} label="Categories" />
      </nav>
      <div className="sidebar-bottom">
        <NavItem icon={Settings} label="Settings" />
        <NavItem icon={CircleHelp} label="Help & support" />
        <div className="profile-card"><div className="avatar">AE</div><div className="profile-copy"><strong>Artemis EV</strong><span>Personal workspace</span></div><MoreHorizontal size={18} /></div>
      </div>
    </aside>
    {mobileOpen && <button className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={20} /></button>}
    <section className="main-area">
      <header className="topbar">
        <button className="icon-button mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu"><Menu size={19} /></button>
        <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>Dashboard</strong></div>
        <div className="topbar-actions">
          <button className="icon-button search-trigger" aria-label="Search"><Search size={19} /></button>
          <button className="icon-button notification-button" aria-label="Notifications"><Bell size={19} /><i /></button>
          <button className="icon-button" onClick={() => setDarkMode(!darkMode)} aria-label="Toggle appearance"><Sun size={19} /></button>
          <div className="top-profile"><div className="top-avatar"><ArtemisMark /></div><div><strong>Artemis EV</strong><span>hello@artemis.app</span></div><ChevronDown size={15} /></div>
        </div>
      </header>
      <div className="content">
        <div className="page-heading">
          <div><div className="eyebrow">OVERVIEW / FINANCIALS</div><h1>Good afternoon, Artemis</h1><p>Here’s what’s happening with your business today.</p></div>
          <div className="heading-actions"><button className="secondary-button"><CalendarDays size={16} /> Jan 1 – Dec 31, 2026 <ChevronDown size={14} /></button><button className="primary-button"><Plus size={17} /> New transaction</button></div>
        </div>
        <div className="section-heading"><span>FINANCIAL OVERVIEW</span><button>View details <ChevronRight size={14} /></button></div>
        <div className="metrics-grid">
          <MetricCard label="Total revenue" value="8,420,000 Ft" note="+12.4% vs. previous year" icon={ArrowUpRight} tone="green" />
          <MetricCard label="Total expenses" value="3,215,600 Ft" note="+4.8% vs. previous year" icon={ArrowDownLeft} tone="red" />
          <MetricCard label="Net profit" value="5,204,400 Ft" note="61.8% profit margin" icon={Activity} tone="purple" />
          <MetricCard label="Current liquidity" value="4,726,800 Ft" note="Across 2 accounts" icon={Wallet} tone="blue" />
        </div>
        <div className="analytics-grid">
          <section className="panel revenue-panel">
            <div className="panel-heading"><div><h2>Revenue vs expenses</h2><p>Monthly income and outgoing payments</p></div><select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Select year"><option>2026</option><option>2025</option><option>2024</option></select></div>
            <div className="chart-wrap bar-chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthly} barGap={5} barCategoryGap="23%" margin={{ top: 10, right: 5, left: -14, bottom: 0 }}><CartesianGrid vertical={false} stroke="#ECECF2" strokeDasharray="4 5" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#858596", fontSize: 11 }} dy={10} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#858596", fontSize: 11 }} tickFormatter={(v) => `${v / 1000}M`} /><Tooltip formatter={(v) => [`${Number(v).toLocaleString("hu-HU")} ezer Ft`, ""]} contentStyle={{ borderRadius: 12, border: "1px solid #ECECF2" }} /><Bar dataKey="income" name="Revenue" fill="#21834A" radius={[5, 5, 0, 0]} /><Bar dataKey="expense" name="Expenses" fill="#C63D45" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div>
            <div className="chart-legend"><span><i className="legend-green" />Revenue</span><span><i className="legend-red" />Expenses</span></div>
          </section>
          <section className="panel cash-panel">
            <div className="panel-heading"><div><h2>Net cash flow</h2><p>Liquidity trend over time</p></div><MoreHorizontal size={19} /></div>
            <div className="cash-summary"><strong>4.72M Ft</strong><span><ArrowUpRight size={14} /> 8.6% this year</span></div>
            <div className="chart-wrap cash-chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={cashFlow} margin={{ top: 10, right: 7, left: -18, bottom: 0 }}><defs><linearGradient id="cashFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5748C8" stopOpacity={0.2} /><stop offset="100%" stopColor="#5748C8" stopOpacity={0.01} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#ECECF2" strokeDasharray="4 5" /><XAxis dataKey="year" axisLine={false} tickLine={false} tick={{ fill: "#858596", fontSize: 11 }} dy={8} /><YAxis hide domain={[0, 110]} /><Tooltip formatter={(v) => [`${v} index`, "Cash flow"]} contentStyle={{ borderRadius: 12, border: "1px solid #ECECF2" }} /><Area type="monotone" dataKey="value" stroke="#5142BD" strokeWidth={2.8} fill="url(#cashFill)" activeDot={{ r: 5 }} /></AreaChart></ResponsiveContainer></div>
          </section>
        </div>
        <div className="bottom-grid">
          <section className="panel transactions-panel">
            <div className="panel-heading"><div><h2>Recent transactions</h2><p>Your latest business activity</p></div><button className="text-button">View all <ChevronRight size={14} /></button></div>
            <div className="table-scroll"><table><thead><tr><th>TRANSACTION</th><th>CATEGORY</th><th>DATE</th><th className="align-right">AMOUNT</th><th>STATUS</th></tr></thead><tbody>{transactions.map((tx) => { const Icon = tx.icon; return <tr key={tx.name}><td><div className="transaction-name"><span className={`transaction-icon ${tx.type}`}><Icon size={16} /></span><strong>{tx.name}</strong></div></td><td><span className="category-pill">{tx.category}</span></td><td className="date-cell">{tx.date}</td><td className={`amount-cell ${tx.type}`}>{tx.amount > 0 ? "+" : "−"}{money(tx.amount)}</td><td><span className="status-pill completed">Completed</span></td></tr>; })}</tbody></table></div>
          </section>
          <section className="panel alerts-panel">
            <div className="panel-heading"><div><h2>Attention center</h2><p>Items that may need your focus</p></div><span className="alert-count">3</span></div>
            <div className="alerts-list">{alerts.map((alert) => { const Icon = alert.icon; return <div className="alert-row" key={alert.title}><span className={`alert-icon ${alert.tone}`}><Icon size={17} /></span><div><strong>{alert.title}</strong><p>{alert.detail}</p></div></div>; })}</div>
            <button className="all-alerts">See all notifications <ChevronRight size={14} /></button>
          </section>
        </div>
        <footer className="footer"><span>© 2027 Artemis Financial</span><span>Personal finance, with clarity.</span><span><i /> UI prototype · Sample data</span></footer>
      </div>
    </section>
  </main>;
}
