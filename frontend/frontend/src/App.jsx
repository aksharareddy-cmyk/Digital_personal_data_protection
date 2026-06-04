import { useEffect, useState } from "react";
import "./App.css";
import jsPDF from "jspdf";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, ResponsiveContainer, AreaChart, Area
} from "recharts";

const NAV = [
  { id: "dashboard", icon: "◈", label: "Dashboard", roles: ["DPO", "IT Admin", "Legal", "Data Principal"] },
  { id: "scanner",   icon: "⬡", label: "PII Scanner", roles: ["DPO", "IT Admin"] },
  { id: "consent",   icon: "◉", label: "Consent",     roles: ["DPO"] },
  { id: "rights",    icon: "◎", label: "Rights",      roles: ["DPO", "Legal", "Data Principal"] },
  { id: "breach",    icon: "◆", label: "Breach",      roles: ["DPO", "Legal"] },
  { id: "audit",     icon: "≡", label: "Audit Logs",  roles: ["DPO"] },
  { id: "reports",   icon: "⬛", label: "Reports",    roles: ["DPO", "IT Admin", "Legal"] },
];

const scrollTo = (id) =>
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

export default function App() {
  /* ── state ── */
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [file, setFile] = useState(null);
  const [search, setSearch] = useState("");
  const [consents, setConsents] = useState([]);
  const [userName, setUserName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [status, setStatus] = useState("");
  const [consentFilter, setConsentFilter] = useState("");
  const [rights, setRights] = useState([]);
  const [rightsUser, setRightsUser] = useState("");
  const [requestType, setRequestType] = useState("");
  const [rightsStatus, setRightsStatus] = useState("");
  const [breaches, setBreaches] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState("");
  const [breachStatus, setBreachStatus] = useState("");
  const [breachFilter, setBreachFilter] = useState("");
  const [analytics, setAnalytics] = useState({});
  const [loggedIn, setLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [rightsFilter, setRightsFilter] = useState("");
  const [auditLogs, setAuditLogs] = useState([]);
  const [role, setRole] = useState("");
  const [reportType, setReportType] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [activeNav, setActiveNav] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [scanLoading, setScanLoading] = useState(false);

  /* ── API helpers ── */
  const api = async (url, opts = {}) => {
  try {
    const headers = {
      ...(opts.headers || {}),
      "x-role": role
    };

    const r = await fetch(`http://127.0.0.1:8000${url}`, {
      ...opts,
      headers
    });

    return await r.json();
  } catch (e) {
    console.error(e);
    return null;
  }
};

  const scanText = async () => {
    setScanLoading(true);
    const data = await api("/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (data) { setResult(data); getHistory(); getAuditLogs(); }
    setScanLoading(false);
  };

  const getHistory   = async () => { const d = await api("/history");  if (d) setHistory(d); };
  const getConsents  = async () => { const d = await api("/consent");  if (d) setConsents(d); };
  const getRights    = async () => { const d = await api("/rights");   if (d) setRights(d); };
  const getBreaches  = async () => { const d = await api("/breach");   if (d) setBreaches(d); };
  const getAnalytics = async () => { const d = await api("/analytics");if (d) setAnalytics(d); };
  const getAuditLogs = async () => { const d = await api("/audit");    if (d) setAuditLogs(d); };

  const deleteHistory = async (id) => {
    await api(`/history/${id}`, { method: "DELETE" });
    getHistory(); getAnalytics();
  };

  const createConsent = async () => {
    await api("/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_name: userName, purpose, status, expiry_date: expiryDate }),
    });
    getConsents(); getAnalytics(); getAuditLogs();
    setUserName(""); setPurpose(""); setStatus(""); setExpiryDate("");
  };

  const withdrawConsent = async (id) => {
    const data = await api(`/consent/${id}/withdraw`, { method: "PUT" });
    if (data) alert(data.message);
    getConsents(); getAnalytics(); getAuditLogs();
  };

  const createRights = async () => {
    await api("/rights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_name: rightsUser, request_type: requestType, status: rightsStatus }),
    });
    getRights(); getAnalytics(); getAuditLogs();
    setRightsUser(""); setRequestType(""); setRightsStatus("");
  };

  const createBreach = async () => {
    await api("/breach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, severity, status: breachStatus }),
    });
    getBreaches(); getAnalytics(); getAuditLogs();
    setTitle(""); setDescription(""); setSeverity(""); setBreachStatus("");
  };

  const retentionCleanup = async () => {
    const data = await api("/retention-cleanup", { method: "DELETE" });
    if (data) alert(data.message);
    getConsents(); getAnalytics(); getAuditLogs();
  };

  const uploadFile = async () => {
    if (!file) { alert("Please select a file"); return; }
    const formData = new FormData();
    formData.append("file", file);
    const data = await api("/upload", { method: "POST", body: formData });
    if (data) { setResult(data); getHistory(); }
  };

  const downloadAuditPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("DPDP Audit Logs Report", 20, 20);
    doc.setFontSize(12);
    let y = 40;
    auditLogs.forEach((item, i) => {
      doc.text(`${i + 1}. Action: ${item.action}`, 20, y); y += 10;
      doc.text(`Details: ${item.details}`, 20, y); y += 10;
      doc.text(`Created: ${item.created_at}`, 20, y); y += 15;
      if (y > 270) { doc.addPage(); y = 20; }
    });
    doc.save("DPDP_Audit_Report.pdf");
  };

  const downloadPDF = () => {
    const doc = new jsPDF();
    const gen = new Date().toLocaleString();
    doc.setFontSize(18);
    doc.text(`DPDP ${reportType || "Compliance"} Report`, 20, 20);
    doc.setFontSize(11);
    doc.text(`Generated On: ${gen}`, 20, 30);
    doc.text(`Date Range: ${fromDate || "All"} to ${toDate || "All"}`, 20, 38);
    doc.setFontSize(14);
    doc.text("1. Organisation Compliance Summary", 20, 55);
    doc.setFontSize(11);
    doc.text(`Total Scans: ${analytics.total_scans || 0}`, 20, 68);
    doc.text(`Total Consents: ${analytics.total_consents || 0}`, 20, 76);
    doc.text(`Total Rights Requests: ${analytics.total_requests || 0}`, 20, 84);
    doc.text(`Total Breaches: ${analytics.total_breaches || 0}`, 20, 92);
    doc.text(`Compliance Score: ${analytics.compliance_score || 100}%`, 20, 100);
    if (result) {
      doc.setFontSize(14); doc.text("2. Latest Scan Summary", 20, 120);
      doc.setFontSize(11);
      doc.text(`Masked Text: ${result.masked_text || ""}`, 20, 133);
    }
    doc.save("DPDP_Regulator_Compliance_Report.pdf");
  };

  useEffect(() => {
    if (loggedIn) {
      getHistory(); getConsents(); getRights();
      getBreaches(); getAnalytics(); getAuditLogs();
    }
  }, [loggedIn]);

  /* ── derived ── */
  const complianceScore = analytics.compliance_score || 100;
  const upcomingExpiries = consents.filter(c => {
    if (!c.expiry_date) return false;
    const diff = (new Date(c.expiry_date) - new Date()) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 7;
  }).length;

  const chartData = [
    { name: "Scans",    value: analytics.total_scans || 0 },
    { name: "Consents", value: analytics.total_consents || 0 },
    { name: "Rights",   value: analytics.total_requests || 0 },
    { name: "Breaches", value: analytics.total_breaches || 0 },
  ];

  const breachSeverityData = [
    { name: "Low",    value: breaches.filter(b => b.severity === "Low").length },
    { name: "Medium", value: breaches.filter(b => b.severity === "Medium").length },
    { name: "High",   value: breaches.filter(b => b.severity === "High").length },
  ];

  const trendData = [
    { t: "Jan", v: 12 }, { t: "Feb", v: 19 }, { t: "Mar", v: 14 },
    { t: "Apr", v: 28 }, { t: "May", v: 22 }, { t: "Jun", v: 35 },
  ];

  const visibleNav = NAV.filter(n => n.roles.includes(role));

  /* ══════════════════════ LOGIN ══════════════════════ */
  if (!loggedIn) {
    return (
      <div className="login-scene">
        <div className="login-grid-bg" />
        <div className="login-orb login-orb-1" />
        <div className="login-orb login-orb-2" />

        <div className="login-card">
          <div className="lc-header">
            <div className="lc-shield">
              <span>🛡</span>
            </div>
            <h1 className="lc-title">DPDP Shield</h1>
            <p className="lc-sub">India Data Protection & Compliance Platform</p>
          </div>

          <div className="lc-divider"><span>Secure Access</span></div>

          <div className="lc-field">
            <label>Username</label>
            <div className="lc-input-wrap">
              <span className="lc-input-icon">⬡</span>
              <input type="text" placeholder="admin"
                value={username} onChange={e => setUsername(e.target.value)} />
            </div>
          </div>

          <div className="lc-field">
            <label>Password</label>
            <div className="lc-input-wrap">
              <span className="lc-input-icon">◈</span>
              <input type="password" placeholder="••••••••"
                value={password} onChange={e => setPassword(e.target.value)} />
            </div>
          </div>

          <div className="lc-field">
            <label>Role</label>
            <div className="lc-input-wrap">
              <span className="lc-input-icon">◎</span>
              <select value={role} onChange={e => setRole(e.target.value)}>
                <option value="">Select your role</option>
                <option value="DPO">Data Protection Officer</option>
                <option value="IT Admin">IT Admin</option>
                <option value="Legal">Legal</option>
                <option value="Data Principal">Data Principal</option>
              </select>
            </div>
          </div>

          <button className="lc-btn" onClick={() => {
            if (username === "admin" && password === "admin123" && role)
              setLoggedIn(true);
            else alert("Invalid credentials or role not selected.");
          }}>
            <span>Access Platform</span>
            <span>→</span>
          </button>

          <p className="lc-note">Protected under DPDP Act 2023 · ISO 27001 Compliant</p>
        </div>
      </div>
    );
  }

  /* ══════════════════════ MAIN APP ══════════════════════ */
  return (
    <div className={`shell ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>

      {/* ── SIDEBAR ── */}
      <aside className="sidebar">
        <div className="sb-logo">
          <div className="sb-logo-mark">🛡</div>
          <div>
            <div className="sb-logo-name">DPDP Shield</div>
            <div className="sb-logo-ver">v2.0 · Compliant</div>
          </div>
        </div>

        <div className="sb-section-label">Navigation</div>

        <nav className="sb-nav">
          {visibleNav.map(n => (
            <button key={n.id}
              className={`sb-item ${activeNav === n.id ? "sb-item-active" : ""}`}
              onClick={() => { setActiveNav(n.id); scrollTo(n.id); }}>
              <span className="sb-icon">{n.icon}</span>
              <span>{n.label}</span>
              {n.id === "breach" && analytics.open_breaches > 0 && (
                <span className="sb-badge">{analytics.open_breaches}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sb-bottom">
          <div className="sb-user">
            <div className="sb-avatar">{role[0]}</div>
            <div>
              <div className="sb-user-name">{role}</div>
              <div className="sb-user-status">● Active session</div>
            </div>
          </div>
          <button className="sb-logout" onClick={() => { setLoggedIn(false); setRole(""); }}>
            ⎋ Logout
          </button>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main className="main">

        {/* TOPBAR */}
        <header className="topbar">
          <div className="tb-left">
            <button className="tb-toggle" onClick={() => setSidebarOpen(o => !o)}>☰</button>
            <div>
              <h1 className="tb-title">DPDP Compliance Platform</h1>
              <p className="tb-sub">Personal Data Protection & Monitoring</p>
            </div>
          </div>
          <div className="tb-right">
            <div className="tb-score">
              <div className="tb-score-ring">
                <svg viewBox="0 0 36 36" className="score-svg">
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none" stroke="#1a2d45" strokeWidth="3" />
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none" stroke="#00d4ff" strokeWidth="3"
                    strokeDasharray={`${complianceScore}, 100`}
                    strokeLinecap="round" />
                </svg>
                <span className="score-num">{complianceScore}%</span>
              </div>
              <div>
                <div className="tb-score-label">Compliance</div>
                <div className="tb-score-sub">Score</div>
              </div>
            </div>
            <div className="tb-chip">{role}</div>
          </div>
        </header>

        <div className="content">

          {/* ═══ DASHBOARD ═══ */}
          <section id="dashboard">
            <div className="section-heading">
              <span className="section-tag">◈ Overview</span>
              <h2>Compliance Dashboard</h2>
              <p>Real-time monitoring of DPDP Act 2023 compliance metrics</p>
            </div>

            {/* KPI GRID */}
            <div className="kpi-grid">
              {[
                { label: "Total Scans",       value: analytics.total_scans || 0,    color: "blue",   icon: "⬡" },
                { label: "Active Consents",   value: analytics.total_consents || 0, color: "cyan",   icon: "◉" },
                { label: "Rights Requests",   value: analytics.total_requests || 0, color: "purple", icon: "◎" },
                { label: "Open Breaches",     value: analytics.open_breaches || 0,  color: "red",    icon: "◆" },
                { label: "Compliance Score",  value: `${complianceScore}%`,         color: "green",  icon: "◈" },
                { label: "Expired Consents",  value: analytics.expired_consents || 0, color: "amber", icon: "⬛" },
                { label: "Pending Requests",  value: analytics.pending_requests || 0, color: "purple", icon: "◎" },
                { label: "Expiring Soon",     value: upcomingExpiries,              color: "amber",  icon: "◆" },
              ].map((k, i) => (
                <div key={i} className={`kpi-card kpi-${k.color}`} style={{ animationDelay: `${i * 0.07}s` }}>
                  <div className="kpi-icon">{k.icon}</div>
                  <div className="kpi-val">{k.value}</div>
                  <div className="kpi-label">{k.label}</div>
                  <div className="kpi-glow" />
                </div>
              ))}
            </div>

            {/* CHARTS ROW */}
            <div className="charts-row">
              <div className="chart-panel">
                <div className="chart-panel-header">
                  <span className="cph-title">Activity Overview</span>
                  <span className="cph-tag">Live</span>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={chartData} barSize={32}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#0e2040" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#475569", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: "#0f1a2e", border: "1px solid #1a2d45", borderRadius: 10, fontSize: 12 }} />
                    <Bar dataKey="value" fill="url(#barGrad)" radius={[6, 6, 0, 0]} />
                    <defs>
                      <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#00d4ff" />
                        <stop offset="100%" stopColor="#0057ff" />
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="chart-panel">
                <div className="chart-panel-header">
                  <span className="cph-title">Breach Severity</span>
                  <span className="cph-tag">Realtime</span>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={breachSeverityData} dataKey="value" nameKey="name"
                      outerRadius={80} innerRadius={45} paddingAngle={3} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                      {breachSeverityData.map((_, i) => (
                        <Cell key={i} fill={["#22c55e", "#f59e0b", "#ef4444"][i]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: "#0f1a2e", border: "1px solid #1a2d45", borderRadius: 10 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="chart-panel">
                <div className="chart-panel-header">
                  <span className="cph-title">Scan Trend</span>
                  <span className="cph-tag">6 months</span>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#0e2040" vertical={false} />
                    <XAxis dataKey="t" tick={{ fill: "#475569", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#475569", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: "#0f1a2e", border: "1px solid #1a2d45", borderRadius: 10 }} />
                    <Area type="monotone" dataKey="v" stroke="#00d4ff" fill="url(#areaGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* RECENT ACTIVITY */}
            <div className="panel">
              <div className="panel-hdr">
                <span className="panel-title">Recent Audit Activity</span>
                <span className="panel-sub">{auditLogs.length} events</span>
              </div>
              <div className="table-wrap">
                <table className="dtable">
                  <thead>
                    <tr>
                      <th>Action</th><th>Details</th><th>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.slice(0, 6).map(item => (
                      <tr key={item.id}>
                        <td><span className="badge badge-blue">{item.action}</span></td>
                        <td className="td-muted">{item.details}</td>
                        <td className="td-muted">{item.created_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* ═══ PII SCANNER ═══ */}
          {(role === "DPO" || role === "IT Admin") && (
            <section id="scanner">
              <div className="section-heading">
                <span className="section-tag">⬡ Detection</span>
                <h2>PII Scanner</h2>
                <p>Detect and mask Indian personal identifiers using regex + LLM + NER</p>
              </div>

              <div className="panel scanner-panel">
                <div className="scanner-split">
                  <div className="scanner-left">
                    <label className="field-label">Input Text</label>
                    <textarea className="scan-textarea" rows={10}
                      placeholder="Paste or type text to scan for PII (Aadhaar, PAN, mobile, email, UPI, passport…)"
                      value={text} onChange={e => setText(e.target.value)} />
                    <div className="scanner-actions">
                      <button className="btn-primary" onClick={scanText} disabled={scanLoading}>
                        {scanLoading ? "⟳ Scanning…" : "⬡ Scan Text"}
                      </button>
                    </div>
                  </div>

                  <div className="scanner-right">
                    <label className="field-label">Upload Document</label>
                    <div className="upload-zone" onClick={() => document.getElementById("fup").click()}>
                      <div className="upload-icon">⬛</div>
                      <div className="upload-text">
                        {file ? file.name : "Click or drag TXT / PDF"}
                      </div>
                      <div className="upload-sub">Supported: .txt, .pdf</div>
                      <input id="fup" type="file" hidden onChange={e => setFile(e.target.files[0])} />
                    </div>
                    <button className="btn-outline mt12" onClick={uploadFile}>⬛ Upload & Scan</button>
                  </div>
                </div>

                {result && (
                  <div className="result-section">
                    <div className="result-hdr">
                      <span className="section-tag">◉ Scan Results</span>
                    </div>
                    <div className="masked-box">
                      <label className="field-label">Masked Output</label>
                      <div className="masked-text">{result.masked_text}</div>
                    </div>
                    <div className="pii-grid">
                      {[
                        ["Aadhaar", result.aadhaar],
                        ["PAN", result.pan],
                        ["Mobile", result.mobile],
                        ["Email", result.email],
                        ["UPI", result.upi],
                        ["Voter ID", result.voter],
                        ["Passport", result.passport],
                        ["Driving Licence", result.driving_license],
                      ].map(([label, val]) => (
                        <div key={label} className="pii-chip-group">
                          <div className="pii-chip-label">{label}</div>
                          {(val || []).length === 0
                            ? <span className="pii-empty">None detected</span>
                            : (val || []).map((v, i) => (
                                <span key={i} className="pii-chip">{v}</span>
                              ))}
                        </div>
                      ))}
                    </div>


                    {result.llm_pii && result.llm_pii.length > 0 && (
                      <div className="llm-result">
                        <label className="field-label">LLM Detected PII</label>
                        <pre className="code-pre">{JSON.stringify(result.llm_pii, null, 2)}</pre>
                      </div>
                    )}

                    {result.presidio_pii && result.presidio_pii.length > 0 && (
                      <div className="llm-result">
                          <label className="field-label">Microsoft Presidio Detected PII</label>
                          <pre className="code-pre">
                          {JSON.stringify(result.presidio_pii, null, 2)}
                        </pre>
                      </div>
      )}

                    {result.ner_entities && result.ner_entities.length > 0 && (
                      <div className="llm-result">
                        <label className="field-label">spaCy NER Entities</label>
                        <pre className="code-pre">{JSON.stringify(result.ner_entities, null, 2)}</pre>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Scan History */}
              <div className="panel mt20">
                <div className="panel-hdr">
                  <span className="panel-title">Scan History</span>
                  <input className="search-input" placeholder="Search…" value={search}
                    onChange={e => setSearch(e.target.value)} />
                </div>
                <div className="table-wrap">
                  <table className="dtable">
                    <thead>
                      <tr><th>ID</th><th>Original Text</th><th>Masked Text</th><th>Created</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                      {history.filter(h => h.original_text.toLowerCase().includes(search.toLowerCase())).map(item => (
                        <tr key={item.id}>
                          <td className="td-mono">#{item.id}</td>
                          <td className="td-muted td-truncate">{item.original_text}</td>
                          <td className="td-muted td-truncate">{item.masked_text}</td>
                          <td className="td-muted">{item.created_at}</td>
                          <td><button className="btn-danger-sm" onClick={() => deleteHistory(item.id)}>Delete</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ═══ CONSENT ═══ */}
          {role === "DPO" && (
            <section id="consent">
              <div className="section-heading">
                <span className="section-tag">◉ Consent</span>
                <h2>Consent Management</h2>
                <p>Record, track, and withdraw data processing consents</p>
              </div>

              <div className="panel">
                <div className="form-row">
                  <div className="form-col">
                    <label className="field-label">User Name</label>
                    <input placeholder="Enter user name" value={userName} onChange={e => setUserName(e.target.value)} />
                  </div>
                  <div className="form-col">
                    <label className="field-label">Purpose</label>
                    <input placeholder="Data processing purpose" value={purpose} onChange={e => setPurpose(e.target.value)} />
                  </div>
                  <div className="form-col">
                    <label className="field-label">Expiry Date</label>
                    <input type="date" value={expiryDate} onChange={e => setExpiryDate(e.target.value)} />
                  </div>
                  <div className="form-col">
                    <label className="field-label">Status</label>
                    <select value={status} onChange={e => setStatus(e.target.value)}>
                      <option value="">Select Status</option>
                      <option value="Granted">Granted</option>
                      <option value="Denied">Denied</option>
                      <option value="Withdrawn">Withdrawn</option>
                    </select>
                  </div>
                </div>
                <div className="action-row">
                  <button className="btn-primary" onClick={createConsent}>◉ Save Consent</button>
                  <button className="btn-outline" onClick={retentionCleanup}>⬛ Run Retention Cleanup</button>
                  <select className="filter-select" value={consentFilter} onChange={e => setConsentFilter(e.target.value)}>
                    <option value="">All Consents</option>
                    <option value="Granted">Granted</option>
                    <option value="Denied">Denied</option>
                  </select>
                </div>

                <div className="table-wrap mt12">
                  <table className="dtable">
                    <thead>
                      <tr><th>User</th><th>Purpose</th><th>Status</th><th>Expiry</th><th>State</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                      {consents.filter(c => !consentFilter || c.status === consentFilter).map(item => {
                        const expired = item.expiry_date && new Date(item.expiry_date) < new Date();
                        return (
                          <tr key={item.id}>
                            <td className="td-bold">{item.user_name}</td>
                            <td className="td-muted">{item.purpose}</td>
                            <td>
                              <span className={`badge ${item.status === "Withdrawn" ? "badge-red" : item.status === "Denied" ? "badge-amber" : "badge-green"}`}>
                                {item.status}
                              </span>
                            </td>
                            <td className="td-muted">{item.expiry_date || "No Expiry"}</td>
                            <td>
                              <span className={`badge ${expired ? "badge-red" : "badge-green"}`}>
                                {expired ? "Expired" : "Active"}
                              </span>
                            </td>
                            <td>
                              {item.status !== "Withdrawn" && (
                                <button className="btn-danger-sm" onClick={() => withdrawConsent(item.id)}>Withdraw</button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ═══ RIGHTS ═══ */}
          {["DPO", "Legal", "Data Principal"].includes(role) && (
            <section id="rights">
              <div className="section-heading">
                <span className="section-tag">◎ Rights</span>
                <h2>Rights Management</h2>
                <p>Handle data subject requests: access, correction, and erasure</p>
              </div>

              <div className="panel">
                <div className="form-row">
                  <div className="form-col">
                    <label className="field-label">User Name</label>
                    <input placeholder="Data subject name" value={rightsUser} onChange={e => setRightsUser(e.target.value)} />
                  </div>
                  <div className="form-col">
                    <label className="field-label">Request Type</label>
                    <select value={requestType} onChange={e => setRequestType(e.target.value)}>
                      <option value="">Select Request Type</option>
                      <option value="Right to Access">Right to Access</option>
                      <option value="Right to Correction">Right to Correction</option>
                      <option value="Right to Erasure">Right to Erasure</option>
                    </select>
                  </div>
                  <div className="form-col">
                    <label className="field-label">Status</label>
                    <select value={rightsStatus} onChange={e => setRightsStatus(e.target.value)}>
                      <option value="">Select Status</option>
                      <option value="Pending">Pending</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                </div>
                <div className="action-row">
                  <button className="btn-primary" onClick={createRights}>◎ Save Request</button>
                  <select className="filter-select" value={rightsFilter} onChange={e => setRightsFilter(e.target.value)}>
                    <option value="">All Requests</option>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div className="table-wrap mt12">
                  <table className="dtable">
                    <thead>
                      <tr><th>User</th><th>Request Type</th><th>Status</th><th>Created</th><th>Remaining Hrs</th><th>Deadline</th></tr>
                    </thead>
                    <tbody>
                      {rights.filter(r => !rightsFilter || r.status === rightsFilter).map(item => (
                        <tr key={item.id}>
                          <td className="td-bold">{item.user_name}</td>
                          <td className="td-muted">{item.request_type}</td>
                          <td>
                            <span className={`badge ${item.status === "Completed" ? "badge-green" : "badge-amber"}`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="td-muted">{item.created_at}</td>
                          <td className="td-mono">{item.remaining_hours}h</td>
                          <td>
                            <span className={`badge ${item.deadline_state === "OVERDUE" ? "badge-red" : item.deadline_state === "48H WARNING" ? "badge-amber" : "badge-green"}`}>
                              {item.deadline_state}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ═══ BREACH ═══ */}
          {["DPO", "Legal"].includes(role) && (
            <section id="breach">
              <div className="section-heading">
                <span className="section-tag">◆ Security</span>
                <h2>Breach Management</h2>
                <p>Log, track, and resolve personal data breaches within DPDP timelines</p>
              </div>

              <div className="panel">
                <div className="form-row">
                  <div className="form-col">
                    <label className="field-label">Breach Title</label>
                    <input placeholder="Brief breach title" value={title} onChange={e => setTitle(e.target.value)} />
                  </div>
                  <div className="form-col">
                    <label className="field-label">Severity</label>
                    <select value={severity} onChange={e => setSeverity(e.target.value)}>
                      <option value="">Select Severity</option>
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                  <div className="form-col">
                    <label className="field-label">Status</label>
                    <select value={breachStatus} onChange={e => setBreachStatus(e.target.value)}>
                      <option value="">Select Status</option>
                      <option value="Open">Open</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-col" style={{ gridColumn: "1 / -1" }}>
                    <label className="field-label">Description</label>
                    <textarea rows={3} placeholder="Describe the breach incident…"
                      value={description} onChange={e => setDescription(e.target.value)} />
                  </div>
                </div>
                <div className="action-row">
                  <button className="btn-primary" onClick={createBreach}>◆ Log Breach</button>
                  <select className="filter-select" value={breachFilter} onChange={e => setBreachFilter(e.target.value)}>
                    <option value="">All Breaches</option>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div className="table-wrap mt12">
                  <table className="dtable">
                    <thead>
                      <tr><th>Title</th><th>Description</th><th>Severity</th><th>Status</th><th>Remaining Hrs</th><th>State</th></tr>
                    </thead>
                    <tbody>
                      {breaches.filter(b => !breachFilter || b.severity === breachFilter).map(item => (
                        <tr key={item.id}>
                          <td className="td-bold">{item.title}</td>
                          <td className="td-muted td-truncate">{item.description}</td>
                          <td>
                            <span className={`badge ${item.severity === "High" ? "badge-red" : item.severity === "Medium" ? "badge-amber" : "badge-green"}`}>
                              {item.severity}
                            </span>
                          </td>
                          <td className="td-muted">{item.status}</td>
                          <td className="td-mono">{item.remaining_hours}h</td>
                          <td>
                            <span className={`badge ${item.state === "OVERDUE" ? "badge-red" : item.state === "48H WARNING" ? "badge-amber" : "badge-green"}`}>
                              {item.state}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ═══ AUDIT ═══ */}
          {role === "DPO" && (
            <section id="audit">
              <div className="section-heading">
                <span className="section-tag">≡ Audit</span>
                <h2>Audit Logs</h2>
                <p>Complete tamper-evident audit trail of all platform activities</p>
              </div>

              <div className="panel">
                <div className="action-row">
                  <button className="btn-primary" onClick={downloadAuditPDF}>⬛ Download Audit PDF</button>
                  <span className="count-badge">{auditLogs.length} entries</span>
                </div>
                <div className="table-wrap mt12">
                  <table className="dtable">
                    <thead>
                      <tr><th>Action</th><th>Details</th><th>Timestamp</th></tr>
                    </thead>
                    <tbody>
                      {auditLogs.map(item => (
                        <tr key={item.id}>
                          <td><span className="badge badge-blue">{item.action}</span></td>
                          <td className="td-muted">{item.details}</td>
                          <td className="td-muted">{item.created_at}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ═══ REPORTS ═══ */}
          {["DPO", "IT Admin", "Legal"].includes(role) && (
            <section id="reports">
              <div className="section-heading">
                <span className="section-tag">⬛ Reports</span>
                <h2>Report Builder</h2>
                <p>Generate regulator-ready compliance reports for DPDP Act 2023</p>
              </div>

              <div className="panel">
                <div className="form-row">
                  <div className="form-col">
                    <label className="field-label">Report Type</label>
                    <select value={reportType} onChange={e => setReportType(e.target.value)}>
                      <option value="">Select Report Type</option>
                      <option value="Compliance">Compliance Report</option>
                      <option value="Audit">Audit Report</option>
                      <option value="Breach">Breach Report</option>
                    </select>
                  </div>
                  <div className="form-col">
                    <label className="field-label">From Date</label>
                    <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
                  </div>
                  <div className="form-col">
                    <label className="field-label">To Date</label>
                    <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} />
                  </div>
                </div>

                <div className="report-summary">
                  {[
                    ["Total Scans", analytics.total_scans || 0],
                    ["Total Consents", analytics.total_consents || 0],
                    ["Rights Requests", analytics.total_requests || 0],
                    ["Total Breaches", analytics.total_breaches || 0],
                    ["Compliance Score", `${complianceScore}%`],
                    ["Pending Requests", analytics.pending_requests || 0],
                  ].map(([label, val]) => (
                    <div key={label} className="report-stat">
                      <div className="report-stat-val">{val}</div>
                      <div className="report-stat-label">{label}</div>
                    </div>
                  ))}
                </div>

                <button className="btn-primary" onClick={downloadPDF}>
                  ⬛ Download Compliance Report PDF
                </button>
              </div>
            </section>
          )}

        </div>{/* /content */}
      </main>
    </div>
  );
}