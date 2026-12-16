"use client";

import { useEffect, useState } from "react";
import {
  Activity, ShieldCheck, FileText, ClipboardCheck, Users,
  BriefcaseBusiness, Clock3, WalletCards, LockKeyhole,
  Bell, Plus, LogOut, RefreshCw, Search, CheckCircle2,
  AlertCircle, Sparkles
} from "lucide-react";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4005").replace(/\/+$/, "");

const menu = [
  ["Overview", "overview"],
  ["Products", "products"],
  ["Quotes", "quotes"],
  ["Policies", "policies"],
  ["Claims", "claims"],
  ["Settlements", "settlements"],
  ["Audit & compliance", "audit"]
];

type User = { id: string; name: string; role: string };

export default function Home() {
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [active, setActive] = useState("Overview");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [email, setEmail] = useState("demo@insurecore.app");
  const [password, setPassword] = useState("InsureCore-Demo-2026!");

  const [products, setProducts] = useState<any[]>([]);
  const [policies, setPolicies] = useState<any[]>([]);
  const [claims, setClaims] = useState<any[]>([]);
  const [audit, setAudit] = useState<any[]>([]);
  const [quote, setQuote] = useState<any>(null);

  const [productId, setProductId] = useState("");
  const [multiplier, setMultiplier] = useState("1");
  const [policyStart, setPolicyStart] = useState("2026-12-15");
  const [policyEnd, setPolicyEnd] = useState("2027-12-15");
  const [premium, setPremium] = useState("12500");
  const [claimPolicy, setClaimPolicy] = useState("");
  const [claimDescription, setClaimDescription] = useState("");
  const [claimAmount, setClaimAmount] = useState("");
  const [selectedClaim, setSelectedClaim] = useState("");
  const [approvedAmount, setApprovedAmount] = useState("");
  const [settlementKey, setSettlementKey] = useState("");

  async function api(path: string, options: any = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {})
      }
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.error || result.message || `Request failed (${response.status})`);
    }
    return result;
  }

  function asList(value: any): any[] {
    if (Array.isArray(value)) return value;
    if (value && Array.isArray(value.value)) return value.value;
    return value ? [value] : [];
  }

  async function loadData() {
    if (!token) return;
    setLoading(true);
    setError("");

    try {
      const [p, po, c] = await Promise.all([
        api("/api/v1/products"),
        api("/api/v1/policies"),
        api("/api/v1/claims")
      ]);

      setProducts(asList(p));
      setPolicies(asList(po));
      setClaims(asList(c));

      if (user?.role === "ADMIN") {
        const a = await api("/api/v1/audit");
        setAudit(asList(a));
      } else {
        setAudit([]);
      }

      if (!productId && asList(p).length) {
        setProductId(asList(p)[0].id);
        setPremium(String(asList(p)[0].basePremium));
      }

      if (!claimPolicy && asList(po).length) {
        setClaimPolicy(asList(po)[0].id);
      }
    } catch (e: any) {
      setError(e.message || "Unable to load application data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const savedToken = sessionStorage.getItem("insurecore_token");
    const savedUser = sessionStorage.getItem("insurecore_user");
    if (savedToken && savedUser) {
      setToken(savedToken);
      try { setUser(JSON.parse(savedUser)); } catch { }
    }
  }, []);

  useEffect(() => {
    if (token) loadData();
  }, [token]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await fetch(`${API}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await result.json();
      if (!result.ok) throw new Error(data.error || "Login failed.");
      sessionStorage.setItem("insurecore_token", data.token);
      sessionStorage.setItem("insurecore_user", JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setPassword("");
      setNotice("Welcome to InsureCore.");
    } catch (e: any) {
      setError(e.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    sessionStorage.removeItem("insurecore_token");
    sessionStorage.removeItem("insurecore_user");
    setToken("");
    setUser(null);
    setProducts([]);
    setPolicies([]);
    setClaims([]);
    setAudit([]);
    setActive("Overview");
  }

  async function calculateQuote(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await api("/api/v1/quotes", {
        method: "POST",
        body: JSON.stringify({
          productId,
          coverageMultiplier: Number(multiplier)
        })
      });
      setQuote(result);
      setNotice("Illustrative quote calculated.");
    } catch (e: any) {
      setError(e.message);
    } finally { setLoading(false); }
  }

  async function createPolicy(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api("/api/v1/policies", {
        method: "POST",
        body: JSON.stringify({
          userId: user?.id,
          productId,
          startDate: new Date(policyStart + "T00:00:00").toISOString(),
          endDate: new Date(policyEnd + "T23:59:59").toISOString(),
          premium: Number(premium)
        })
      });
      setNotice("Policy issued successfully.");
      await loadData();
    } catch (e: any) {
      setError(e.message);
    } finally { setLoading(false); }
  }

  async function createClaim(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api("/api/v1/claims", {
        method: "POST",
        body: JSON.stringify({
          policyId: claimPolicy,
          description: claimDescription,
          requestedAmount: Number(claimAmount)
        })
      });
      setNotice("Claim submitted successfully.");
      setClaimDescription("");
      setClaimAmount("");
      await loadData();
    } catch (e: any) {
      setError(e.message);
    } finally { setLoading(false); }
  }

  async function decideClaim(decision: "APPROVED" | "REJECTED") {
    if (!selectedClaim) return setError("Select a claim first.");
    setError("");
    setLoading(true);
    try {
      const body: any = { decision };
      if (decision === "APPROVED") body.approvedAmount = Number(approvedAmount);
      await api(`/api/v1/claims/${selectedClaim}/decision`, {
        method: "PATCH",
        body: JSON.stringify(body)
      });
      setNotice(`Claim ${decision.toLowerCase()}.`);
      await loadData();
    } catch (e: any) {
      setError(e.message);
    } finally { setLoading(false); }
  }

  async function settleClaim(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedClaim) return setError("Select a claim first.");
    setError("");
    setLoading(true);
    try {
      await api(`/api/v1/claims/${selectedClaim}/settlements`, {
        method: "POST",
        body: JSON.stringify({ idempotencyKey: settlementKey })
      });
      setNotice("Settlement created successfully.");
      setSettlementKey("");
      await loadData();
    } catch (e: any) {
      setError(e.message);
    } finally { setLoading(false); }
  }

  const money = (value: any) =>
    Number(value || 0).toLocaleString("en-IN", {
      style: "currency", currency: "INR", maximumFractionDigits: 0
    });

  const card = "rounded-2xl border border-white/[.07] bg-[#111c30] p-5";
  const field = "mt-2 w-full rounded-xl border border-white/10 bg-[#0b1425] px-3 py-3 text-sm text-white outline-none focus:border-indigo-400";
  const btn = "rounded-xl bg-indigo-500 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-50";
  const smallBtn = "rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5";

  if (!user || !token) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#080d18] px-5 text-white">
        <form onSubmit={login} className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111c30] p-8 shadow-2xl">
          <div className="mb-7 flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-500"><ShieldCheck size={25}/></div>
            <div><h1 className="text-2xl font-bold">InsureCore</h1><p className="text-xs tracking-widest text-slate-500">INSURANCE OPERATIONS</p></div>
          </div>
          <h2 className="text-xl font-semibold">Welcome back</h2>
          <p className="mt-2 text-sm text-slate-400">Sign in to your insurance workspace.</p>
          <label className="mt-6 block text-xs text-slate-400">Email address</label>
          <input className={field} type="email" value={email} onChange={e=>setEmail(e.target.value)} required/>
          <label className="mt-4 block text-xs text-slate-400">Password</label>
          <input className={field} type="password" value={password} onChange={e=>setPassword(e.target.value)} required/>
          {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}
          <p className="mt-5 text-xs text-slate-400 text-center">PUBLIC DEMO LOGIN: demo@insurecore.app | Password: InsureCore-Demo-2026!</p><button className={`${btn} mt-6 w-full`} disabled={loading}>{loading ? "Signing in..." : "Sign in"}</button>
          <p className="mt-5 text-center text-xs text-slate-500">Educational demo environment Â· Synthetic data</p>
        </form>
      </main>
    );
  }

  const stats = [
    ["Products", products.length, BriefcaseBusiness],
    ["Policies", policies.length, ShieldCheck],
    ["Claims", claims.length, ClipboardCheck],
    ["Audit events", audit.length, LockKeyhole]
  ];

  const title = active === "Overview" ? "Portfolio overview" : `${active} workspace`;

  return (
    <div className="min-h-screen bg-[#080d18] text-slate-100 lg:flex">
      <aside className="flex w-full shrink-0 flex-col border-b border-white/[.07] bg-[#0d1628] p-4 lg:w-[250px] lg:border-b-0 lg:border-r lg:p-5">
        <div className="mb-10 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-indigo-400 to-violet-600"><ShieldCheck/></div>
          <div className="text-lg font-bold">insure<span className="text-indigo-400">core</span><div className="text-[9px] tracking-[.25em] text-slate-500">INSURANCE OS</div></div>
        </div>
        <div className="mb-3 px-3 text-[10px] uppercase tracking-[.2em] text-slate-600">Workspace</div>
        <nav className="flex flex-wrap gap-2 lg:flex-col lg:space-y-1 lg:gap-0">
          {menu.map(([name])=><button key={name} onClick={()=>{console.log("NAV CLICK:",name);setActive(name);}} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] transition-colors ${active===name?"bg-indigo-500/15 text-indigo-200":"text-slate-400 hover:bg-white/[.04]"}`}>
            {name==="Overview"?<Activity size={17}/>:name==="Products"?<BriefcaseBusiness size={17}/>:name==="Quotes"?<FileText size={17}/>:name==="Policies"?<ShieldCheck size={17}/>:name==="Claims"?<ClipboardCheck size={17}/>:name==="Settlements"?<WalletCards size={17}/>:<LockKeyhole size={17}/>}
            {name}
          </button>)}
        </nav>
        <div className="mt-auto rounded-2xl border border-indigo-400/15 bg-indigo-500/[.08] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-200"><Sparkles size={15}/> InsureCore Intelligence</div>
          <p className="mt-2 text-xs leading-5 text-slate-400">Live workspace connected to the InsureCore API.</p>
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-white/[.07] pt-5">
          <div><div className="text-xs font-semibold">{user.name}</div><div className="text-[10px] text-slate-500">{user.role}</div></div>
          <button onClick={logout} title="Sign out" className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><LogOut size={17}/></button>
        </div>
      </aside>

      <section className="min-w-0 flex-1">
        <header className="flex min-h-[74px] items-center justify-between border-b border-white/[.07] bg-[#0b1120] px-5 md:px-9">
          <div><div className="text-[11px] text-slate-500">Workspace / <span className="text-slate-300">{active}</span></div><div className="mt-1 text-sm font-semibold">{title}</div></div>
          <div className="flex items-center gap-2">
            <button onClick={loadData} className={smallBtn} disabled={loading}><RefreshCw size={14}/></button>
            <button onClick={logout} className={smallBtn}><LogOut size={14}/><span className="ml-2">Sign out</span></button>
          </div>
        </header>

        <main className="mx-auto max-w-[1350px] px-5 py-8 md:px-9">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
            <div><div className="mb-2 flex items-center gap-2 text-xs text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-400"/> API connected <span className="rounded border border-white/10 px-2 py-0.5 text-[9px]">SYNTHETIC DATA</span></div><h1 className="text-3xl font-semibold tracking-tight">{active==="Overview"?"Good day":active}<span className="text-indigo-300">.</span></h1><p className="mt-2 text-sm text-slate-500">Insurance policies, claims and operational activity.</p></div>
            <button onClick={loadData} className={smallBtn}>Refresh data</button>
          </div>

          {error && <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-200"><AlertCircle size={17}/>{error}</div>}
          {notice && <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-sm text-emerald-200"><span className="flex items-center gap-2"><CheckCircle2 size={17}/>{notice}</span><button onClick={()=>setNotice("")}>Ã—</button></div>}
          {loading && <p className="mb-4 text-xs text-indigo-300">Loading / processing...</p>}

          {active==="Overview" && <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map(([label,value,Icon]:any)=><div key={label} className={card}><div className="mb-5 flex items-center justify-between text-xs text-slate-400">{label}<span className="rounded-xl bg-indigo-400/10 p-2.5 text-indigo-300"><Icon size={17}/></span></div><div className="text-3xl font-semibold">{value}</div><div className="mt-2 text-[11px] text-slate-500">Live API records</div></div>)}
            </div>
            <div className="mt-5 grid gap-5 xl:grid-cols-2">
              <div className={card}><h3 className="text-sm font-semibold">Recent policies</h3>{policies.slice(0,5).map(p=><div key={p.id} className="flex justify-between gap-3 border-b border-white/[.06] py-4 text-xs"><div><b>{p.policyNumber}</b><p className="mt-1 text-slate-500">{p.product?.name || p.productId}</p></div><div className="text-right"><b>{money(p.premium)}</b><p className="mt-1 text-emerald-300">{p.status}</p></div></div>)}{!policies.length&&<p className="py-5 text-xs text-slate-500">No policies found.</p>}</div>
              <div className={card}><h3 className="text-sm font-semibold">Recent claims</h3>{claims.slice(0,5).map(c=><div key={c.id} className="flex justify-between gap-3 border-b border-white/[.06] py-4 text-xs"><div><b>{c.claimNumber}</b><p className="mt-1 text-slate-500">{c.description}</p></div><div className="text-right"><b>{money(c.requestedAmount)}</b><p className="mt-1 text-indigo-300">{c.status}</p></div></div>)}{!claims.length&&<p className="py-5 text-xs text-slate-500">No claims found.</p>}</div>
            </div>
          </>}

          {active==="Products" && <div className={card}><h3 className="mb-4 text-sm font-semibold">Available insurance products</h3><div className="grid gap-4 md:grid-cols-3">{products.map(p=><div key={p.id} className="rounded-xl border border-white/10 bg-[#0b1425] p-5"><div className="text-xs text-indigo-300">{p.code}</div><h3 className="mt-2 text-lg font-semibold">{p.name}</h3><p className="mt-2 text-xs text-slate-400">{p.description}</p><div className="mt-5 text-xs text-slate-400">Base premium <b className="float-right text-white">{money(p.basePremium)}</b></div><div className="mt-3 text-xs text-slate-400">Coverage limit <b className="float-right text-white">{money(p.coverageLimit)}</b></div><div className="mt-3 text-xs text-slate-400">Deductible <b className="float-right text-white">{money(p.deductible)}</b></div></div>)}</div></div>}

          {active==="Quotes" && <div className="grid gap-5 lg:grid-cols-2"><form onSubmit={calculateQuote} className={card}><h3 className="text-sm font-semibold">Generate an illustrative quote</h3><label className="mt-5 block text-xs text-slate-400">Insurance product</label><select className={field} value={productId} onChange={e=>setProductId(e.target.value)} required>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><label className="mt-4 block text-xs text-slate-400">Coverage multiplier (0.5â€“3)</label><input className={field} type="number" min=".5" max="3" step=".1" value={multiplier} onChange={e=>setMultiplier(e.target.value)} required/><button className={`${btn} mt-5`} disabled={loading}>Calculate quote</button></form>{quote&&<div className={card}><h3 className="text-sm font-semibold">Quote result</h3><div className="mt-5 text-xs text-slate-400">Annual premium</div><div className="mt-1 text-3xl font-semibold text-indigo-300">{money(quote.annualPremium)}</div><div className="mt-4 text-xs text-slate-400">Coverage limit <b className="float-right text-white">{money(quote.coverageLimit)}</b></div><div className="mt-3 text-xs text-slate-400">Deductible <b className="float-right text-white">{money(quote.deductible)}</b></div><p className="mt-5 text-xs text-amber-300">{quote.disclaimer || "Illustrative calculation only."}</p></div>}</div>}

          {active==="Policies" && <div className="space-y-5"><form onSubmit={createPolicy} className={card}><h3 className="text-sm font-semibold">Issue policy</h3><p className="mt-1 text-xs text-slate-500">Creates a policy for the currently signed-in account.</p><div className="mt-4 grid gap-4 md:grid-cols-2"><label className="text-xs text-slate-400">Product<select className={field} value={productId} onChange={e=>{setProductId(e.target.value);const p=products.find(x=>x.id===e.target.value);if(p)setPremium(String(p.basePremium));}}>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label className="text-xs text-slate-400">Premium (INR)<input className={field} type="number" min="1" value={premium} onChange={e=>setPremium(e.target.value)} required/></label><label className="text-xs text-slate-400">Start date<input className={field} type="date" value={policyStart} onChange={e=>setPolicyStart(e.target.value)} required/></label><label className="text-xs text-slate-400">End date<input className={field} type="date" value={policyEnd} onChange={e=>setPolicyEnd(e.target.value)} required/></label></div><button className={`${btn} mt-5`} disabled={loading}>Issue policy</button></form><div className={card}><h3 className="mb-4 text-sm font-semibold">Policy register</h3>{policies.map(p=><div key={p.id} className="flex flex-wrap justify-between gap-3 border-b border-white/[.06] py-4 text-xs"><div><b>{p.policyNumber}</b><p className="mt-1 text-slate-500">{p.product?.name || p.productId}</p></div><div className="text-right"><b>{money(p.premium)}</b><p className="mt-1 text-emerald-300">{p.status}</p></div></div>)}{!policies.length&&<p className="text-xs text-slate-500">No policies available.</p>}</div></div>}

          {active==="Claims" && <div className="space-y-5"><form onSubmit={createClaim} className={card}><h3 className="text-sm font-semibold">Submit a claim</h3><label className="mt-4 block text-xs text-slate-400">Active policy</label><select className={field} value={claimPolicy} onChange={e=>setClaimPolicy(e.target.value)} required>{policies.filter(p=>p.status==="ACTIVE").map(p=><option key={p.id} value={p.id}>{p.policyNumber}</option>)}</select><label className="mt-4 block text-xs text-slate-400">Description (minimum 10 characters)</label><textarea className={field} rows={3} value={claimDescription} onChange={e=>setClaimDescription(e.target.value)} minLength={10} required/><label className="mt-4 block text-xs text-slate-400">Requested amount (INR)</label><input className={field} type="number" min="1" value={claimAmount} onChange={e=>setClaimAmount(e.target.value)} required/><button className={`${btn} mt-5`} disabled={loading || !policies.some(p=>p.status==="ACTIVE")}>Submit claim</button></form><div className={card}><h3 className="mb-4 text-sm font-semibold">Claims register</h3>{claims.map(c=><div key={c.id} className="flex flex-wrap justify-between gap-3 border-b border-white/[.06] py-4 text-xs"><div><b>{c.claimNumber}</b><p className="mt-1 text-slate-500">{c.description}</p></div><div className="text-right"><b>{money(c.requestedAmount)}</b><p className="mt-1 text-indigo-300">{c.status}</p><button className="mt-2 text-indigo-300 underline" onClick={()=>{setSelectedClaim(c.id);setApprovedAmount(String(c.requestedAmount));setActive("Settlements");}}>Select for review</button></div></div>)}{!claims.length&&<p className="text-xs text-slate-500">No claims available.</p>}</div></div>}

          {active==="Settlements" && <div className="grid gap-5 lg:grid-cols-2"><div className={card}><h3 className="text-sm font-semibold">Claim decision</h3><label className="mt-4 block text-xs text-slate-400">Select claim</label><select className={field} value={selectedClaim} onChange={e=>setSelectedClaim(e.target.value)}><option value="">Choose claim</option>{claims.map(c=><option key={c.id} value={c.id}>{c.claimNumber} Â· {c.status}</option>)}</select><label className="mt-4 block text-xs text-slate-400">Approved amount (INR)</label><input className={field} type="number" min="1" value={approvedAmount} onChange={e=>setApprovedAmount(e.target.value)}/><div className="mt-5 flex flex-wrap gap-2"><button type="button" className={btn} onClick={()=>decideClaim("APPROVED")} disabled={loading}>Approve</button><button type="button" className="rounded-xl border border-rose-400/30 px-4 py-3 text-sm text-rose-300" onClick={()=>decideClaim("REJECTED")} disabled={loading}>Reject</button></div><p className="mt-4 text-[11px] text-slate-500">Only authorized claims officers, underwriters and administrators can make decisions.</p></div><form onSubmit={settleClaim} className={card}><h3 className="text-sm font-semibold">Create settlement</h3><p className="mt-2 text-xs text-slate-400">Select an approved claim and provide a unique idempotency key.</p><label className="mt-4 block text-xs text-slate-400">Idempotency key (minimum 8 characters)</label><input className={field} minLength={8} value={settlementKey} onChange={e=>setSettlementKey(e.target.value)} required/><button className={`${btn} mt-5`} disabled={loading}>Settle approved claim</button></form><div className={`${card} lg:col-span-2`}><h3 className="mb-4 text-sm font-semibold">Current claim statuses</h3>{claims.map(c=><div key={c.id} className="flex justify-between border-b border-white/[.06] py-3 text-xs"><span>{c.claimNumber}</span><b className="text-indigo-300">{c.status}</b></div>)}</div></div>}

          {active==="Audit & compliance" && <div className={card}><h3 className="mb-4 text-sm font-semibold">Audit trail</h3>{audit.map(a=><div key={a.id} className="border-b border-white/[.06] py-4 text-xs"><div className="flex justify-between gap-3"><b>{a.action}</b><span className="text-slate-500">{new Date(a.createdAt).toLocaleString()}</span></div><p className="mt-1 text-slate-400">{a.entityType} Â· {a.entityId}</p></div>)}{!audit.length&&<p className="text-xs text-slate-500">No audit events available.</p>}</div>}

          <footer className="mt-8 flex flex-wrap justify-between gap-2 text-[10px] text-slate-600"><span>Â© 2026 InsureCore Â· Educational demo</span><span>API: {API}</span></footer>
        </main>
      </section>
    </div>
  );
}



