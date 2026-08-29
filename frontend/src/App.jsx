import React, { useEffect, useMemo, useState, useRef } from "react";
import { 
  getProjects, createProject, deleteProject, generateProject, refineProject, getAuditLogs,
  registerUser, loginUser, logoutUser, downloadExportFile 
} from "./api";
import { fallbackDesign, getDynamicFallbackDesign } from "./demoData";
import { Icon } from "./icons";

// React Flow Imports
import { ReactFlow, Background, Controls } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

const navItems = [
  { id: "workspace", label: "Design workspace", icon: "grid" },
  { id: "projects", label: "Workspace library", icon: "folder" },
  { id: "history", label: "Audit trail", icon: "history" }
];

const resultTabs = [
  ["overview", "Overview"],
  ["requirements", "Requirement Analysis"],
  ["aws-arch", "AWS Architecture"],
  ["azure-arch", "Azure Architecture"],
  ["gcp-arch", "GCP Architecture"],
  ["software-specs", "Software Specs"],
  ["database", "Database Design"],
  ["apis", "API Design"],
  ["deployment", "Deployment Specs"],
  ["cost", "Cost Analysis"],
  ["comparison", "Cloud Comparison"],
  ["recommendation", "Recommendation"],
  ["latency", "Latency Simulator"],
  ["roadmap", "Roadmap"],
];

const initialForm = {
  description:
    "Build an AI-powered collaborative workspace where product teams can upload files, generate structured project plans, discuss ideas in real time, and track analytics.",
  expected_users: 50000,
  availability: "High",
  monthly_budget: 750,
  region: "us-east-1",
  compliance: [],
  preferred_stack: "React + FastAPI",
};

// ----------------------------------------------------
// AUTHENTICATION COMPONENT
// ----------------------------------------------------
function AuthPage({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isLogin) {
        await loginUser(email, password);
        onLoginSuccess();
      } else {
        await registerUser(name, email, password);
        // Automatically login after register
        await loginUser(email, password);
        onLoginSuccess();
      }
    } catch (err) {
      setError(isLogin ? "Invalid email or password" : "Registration failed. Email might already exist.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="brand-mark">
            <span className="brand-dot one" />
            <span className="brand-dot two" />
            <span className="brand-dot three" />
            <Icon name="spark" size={24} />
          </div>
          <h1>ArchAI</h1>
          <p>AI-Powered System Design Generator</p>
        </div>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <label>
              <span>Full Name</span>
              <input type="text" placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
          )}
          <label>
            <span>Email Address</span>
            <input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            <span>Password</span>
            <input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>

          {error && <div className="auth-error"><Icon name="shield" size={14} /> {error}</div>}

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? <span className="spinner" /> : (isLogin ? "Sign In" : "Create Account")}
          </button>
        </form>

        <div className="auth-switch">
          {isLogin ? (
            <p>Don't have an account? <button onClick={() => setIsLogin(false)}>Sign Up</button></p>
          ) : (
            <p>Already have an account? <button onClick={() => setIsLogin(true)}>Sign In</button></p>
          )}
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// LAYOUT COMPONENTS
// ----------------------------------------------------
function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark">
        <span className="brand-dot one" />
        <span className="brand-dot two" />
        <span className="brand-dot three" />
        <Icon name="spark" size={18} />
      </div>
      <div>
        <strong>ArchAI</strong>
        <span>System design, accelerated</span>
      </div>
    </div>
  );
}

function Sidebar({ activeNav, setActiveNav, open, setOpen, onNew, user, onLogout, toggleTheme, theme }) {
  return (
    <>
      <button className={`mobile-scrim ${open ? "visible" : ""}`} onClick={() => setOpen(false)} />
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <Brand />
        <button className="new-project" onClick={onNew}>
          <span><Icon name="plus" size={17} /> New project</span>
          <kbd>N</kbd>
        </button>
        <nav>
          <p className="nav-label">Workspace</p>
          {navItems.map((item) => (
            <button
              key={item.id}
              className={activeNav === item.id ? "active" : ""}
              onClick={() => {
                setActiveNav(item.id);
                setOpen(false);
              }}
            >
              <Icon name={item.icon} size={18} />
              {item.label}
            </button>
          ))}
          <p className="nav-label lower">Manage</p>
          <button 
            className={activeNav === "settings" ? "active" : ""} 
            onClick={() => {
              setActiveNav("settings");
              setOpen(false);
            }}
          >
            <Icon name="settings" size={18} />
            Settings
          </button>

        </nav>
        <div className="sidebar-bottom">
          <button 
            onClick={toggleTheme} 
            style={{ width: "100%", padding: "10px", background: "transparent", color: "var(--muted)", border: "1px solid var(--line)", borderRadius: "8px", marginBottom: "15px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", fontSize: "12px", cursor: "pointer", transition: "all 0.2s" }}
          >
            <Icon name="spark" size={14} /> {theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          </button>
          <div className="usage">
            <div><span>Monthly generations</span><strong>7 / 100</strong></div>
            <div className="usage-track"><span style={{ width: "7%" }} /></div>
            <small>Resets in 18 days</small>
          </div>
          <div className="user-card" onClick={onLogout} title="Click to log out">
            <div className="avatar">{user?.name ? user.name.split(" ").map(n=>n[0]).join("") : "AK"}</div>
            <div>
              <strong>{user?.name || "Alex Kim"}</strong>
              <span>{user?.role || "Product architect"}</span>
            </div>
            <Icon name="close" size={13} />
          </div>
        </div>
      </aside>
    </>
  );
}

function Topbar({ setSidebarOpen, onExport, apiOnline, currentProjectName }) {
  return (
    <header className="topbar" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", height: "58px", borderBottom: "1px solid var(--line)", background: "var(--bg)", backdropFilter: "blur(10px)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <button className="icon-button mobile-menu" onClick={() => setSidebarOpen(true)} style={{ marginRight: "8px" }}><Icon name="menu" /></button>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "var(--muted)", fontWeight: "500" }}>
          <span>Projects</span>
          <span style={{ color: "var(--muted)", fontSize: "10px" }}>&gt;</span>
          <span style={{ color: "#ecedf3", fontWeight: "600" }}>{currentProjectName || "System Design 6/5/2026"}</span>
        </div>
      </div>
      
      <div className="top-actions" style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <div className={`api-status ${apiOnline ? "online" : ""}`} style={{ fontSize: "9px" }}><i /> {apiOnline ? "API connected" : "Demo mode"}</div>
        <button className="secondary-button" onClick={onExport} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "11px", height: "32px", padding: "0 12px" }}>
          <Icon name="download" size={14} /> Export PDF
        </button>
      </div>
    </header>
  );
}

function Workflow() {
  return (
    <div className="workflow">
      {[
        ["01", "Describe", "Your product brief"],
        ["02", "Analyze", "Features & constraints"],
        ["03", "Architect", "Services & data flow"],
        ["04", "Ship", "Export the blueprint"],
      ].map(([number, title, text], index) => (
        <div className={`workflow-step step-${index} ${index === 0 ? "active" : ""}`} key={title}>
          <span>{number}</span>
          <div><strong>{title}</strong><small>{text}</small></div>
          {index < 3 && <Icon name="chevron" size={14} />}
        </div>
      ))}
    </div>
  );
}

function RequirementsForm({ form, setForm, onGenerate, generating }) {
  const toggleCompliance = (value) => {
    setForm((current) => ({
      ...current,
      compliance: current.compliance.includes(value)
        ? current.compliance.filter((item) => item !== value)
        : [...current.compliance, value],
    }));
  };

  const chipClasses = {
    "payment flow": "sug-purple",
    "real-time chat": "sug-cyan",
    "file uploads": "sug-green",
    "AI recommendations": "sug-yellow"
  };

  const compClasses = {
    "SOC 2": "comp-soc-2",
    "HIPAA": "comp-hipaa",
    "GDPR": "comp-gdpr"
  };

  const quickTemplates = {
    "E-Commerce App": "I want to build a high-traffic e-commerce application. It needs a web frontend, a mobile app, secure payment processing, a product catalog with fast search, an inventory management backend, and user authentication with roles.",
    "SaaS Platform": "Build a multi-tenant B2B SaaS platform. It needs subscription billing, role-based access control, an analytics dashboard for customers, and a robust API gateway for third-party integrations.",
    "Social Network": "A real-time social networking app for sharing photos and videos. It requires a highly scalable media storage solution, a global CDN, real-time WebSockets for chat and notifications, and an algorithmic recommendation feed."
  };

  return (
    <section className="brief-card">
      <div className="brief-main">
        <div className="field-heading">
          <div><span className="field-kicker"><Icon name="spark" size={14} /> Product brief</span><h2>What are you building?</h2></div>
          <span className="character-count">{(form.description || "").length} / 1500</span>
        </div>
        
        <div style={{ marginBottom: "12px", display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: "11px", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px", fontWeight: "600", marginRight: "4px" }}>Beginner Templates:</span>
          {Object.entries(quickTemplates).map(([label, text]) => (
            <button
              key={label}
              className="secondary-button"
              style={{ fontSize: "11px", padding: "4px 10px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px" }}
              onClick={() => setForm({ ...form, description: text })}
            >
              <Icon name="spark" size={11} style={{ color: "#fcd34d" }} /> {label}
            </button>
          ))}
        </div>

        <textarea
          value={form.description}
          maxLength={1500}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
          placeholder="Describe the product, its users, and the most important workflows..."
        />
        <div className="prompt-suggestions">
          <span>Try adding:</span>
          {["payment flow", "real-time chat", "file uploads", "AI recommendations"].map((label) => (
            <button
              key={label}
              className={chipClasses[label] || ""}
              onClick={() => !form.description.toLowerCase().includes(label) && setForm({ ...form, description: `${form.description} Include ${label}.` })}
            >
              + {label}
            </button>
          ))}
        </div>
      </div>
      <div className="brief-options">
        <label>
          <span>Expected users</span>
          <select value={form.expected_users} onChange={(event) => setForm({ ...form, expected_users: Number(event.target.value) })}>
            <option value="1000">Up to 1K</option>
            <option value="10000">Up to 10K</option>
            <option value="50000">Up to 50K</option>
            <option value="250000">Up to 250K</option>
            <option value="1000000">1M+</option>
          </select>
        </label>
        <label>
          <span>Availability</span>
          <select value={form.availability} onChange={(event) => setForm({ ...form, availability: event.target.value })}>
            <option>Standard</option>
            <option>High</option>
            <option>Mission critical</option>
          </select>
        </label>
        <label>
          <span>Monthly budget</span>
          <div className="money-input"><b>$</b><input type="number" min="50" value={form.monthly_budget} onChange={(event) => setForm({ ...form, monthly_budget: Number(event.target.value) })} /><small>/mo</small></div>
          <input type="range" min="50" max="5000" step="50" className="budget-slider" value={Math.min(5000, form.monthly_budget || 50)} onChange={(event) => setForm({ ...form, monthly_budget: Number(event.target.value) })} />
        </label>
        <div className="compliance-options">
          <span>Compliance needs</span>
          <div>
            {["SOC 2", "HIPAA", "GDPR"].map((item) => (
              <button 
                className={`${form.compliance.includes(item) ? "selected" : ""} ${compClasses[item] || ""}`} 
                key={item} 
                onClick={() => toggleCompliance(item)}
              >
                {form.compliance.includes(item) && <Icon name="check" size={12} />} {item}
              </button>
            ))}
          </div>
        </div>
        <button className="generate-button" disabled={generating || (form.description || "").length < 20} onClick={onGenerate}>
          {generating ? <span className="spinner" /> : <Icon name="spark" size={18} />}
          {generating ? "Designing your system..." : "Generate architecture"}
          {!generating && <Icon name="arrow" size={17} />}
        </button>
        <p className="privacy-note"><Icon name="shield" size={13} /> Your product brief stays private.</p>
      </div>
    </section>
  );
}

function ScoreRing({ value, label }) {
  let displayVal = value !== undefined && value !== null ? value : "—";
  let numericPercent = 0;

  if (typeof value === "number") {
    numericPercent = value;
  } else if (typeof value === "string") {
    const valUpper = value.trim().toUpperCase();
    if (valUpper === "A") numericPercent = 95;
    else if (valUpper === "B") numericPercent = 80;
    else if (valUpper === "C") numericPercent = 65;
    else if (valUpper === "D") numericPercent = 50;
    else if (valUpper === "F") numericPercent = 30;
    else {
      const parsed = parseFloat(value);
      if (!isNaN(parsed)) numericPercent = parsed;
    }
  }

  numericPercent = Math.max(0, Math.min(100, numericPercent));

  return (
    <div className="score-item">
      <div className="score-ring" style={{ "--score": `${numericPercent * 3.6}deg` }}>
        <span>{displayVal}</span>
      </div>
      <small>{label}</small>
    </div>
  );
}

function QualityStrip({ quality }) {
  return (
    <div className="quality-strip">
      <div className="quality-intro">
        <span className="eyebrow"><Icon name="spark" size={14} /> Design confidence</span>
        <h3>Production-ready foundation</h3>
        <p>Scored against modern cloud architecture best practices.</p>
      </div>
      <div className="scores">
        <ScoreRing value={quality.scalability} label="Scalability" />
        <ScoreRing value={quality.reliability} label="Reliability" />
        <ScoreRing value={quality.security} label="Security" />
        <ScoreRing value={quality.cost_efficiency} label="Cost efficiency" />
      </div>
    </div>
  );
}

// ----------------------------------------------------
// SVG DYNAMIC ARCHITECTURE DIAGRAM
function SVGArchitectureDiagram({ design, name = "System Design" }) {
  const [highlightedKeys, setHighlightedKeys] = useState([]);
  const prevDesignRef = useRef(null);

  useEffect(() => {
    if (!design || !prevDesignRef.current) {
      prevDesignRef.current = design;
      return;
    }

    const prevDesign = prevDesignRef.current;
    prevDesignRef.current = design;

    const prevLa = prevDesign.logical_architecture || {};
    const currentLa = design.logical_architecture || {};

    const changed = [];

    const arrayEqual = (a, b) => {
      if (!a || !b) return a === b;
      if (a.length !== b.length) return false;
      return a.every((val, index) => val === b[index]);
    };

    // 1. Actors
    if (!arrayEqual(prevLa.actors?.roles, currentLa.actors?.roles)) {
      changed.push("actors");
    }
    // 2. Clients
    if (prevLa.client_interfaces?.web !== currentLa.client_interfaces?.web || 
        prevLa.client_interfaces?.mobile !== currentLa.client_interfaces?.mobile) {
      changed.push("clients");
    }
    // 3. Gateway
    if (prevLa.backend_layer?.gateway !== currentLa.backend_layer?.gateway || 
        prevLa.security_layer?.auth_mechanism !== currentLa.security_layer?.auth_mechanism) {
      changed.push("gateway");
    }
    // 4. Database
    const prevTables = (prevLa.database_layer?.tables || []).map(t => t.name);
    const currentTables = (currentLa.database_layer?.tables || []).map(t => t.name);
    if (prevLa.database_layer?.engine !== currentLa.database_layer?.engine || !arrayEqual(prevTables, currentTables)) {
      changed.push("database");
    }
    // 5. Cache
    if (prevLa.cache_layer?.engine !== currentLa.cache_layer?.engine) {
      changed.push("cache");
    }
    // 6. Storage
    if (prevLa.storage_layer?.engine !== currentLa.storage_layer?.engine) {
      changed.push("storage");
    }
    // 7. Integrations
    const prevInt = (prevLa.external_integrations || []).map(i => i.name);
    const currentInt = (currentLa.external_integrations || []).map(i => i.name);
    if (!arrayEqual(prevInt, currentInt)) {
      changed.push("integrations");
    }
    // 8. Deployment
    if (prevLa.deployment_layer?.containers !== currentLa.deployment_layer?.containers || 
        prevLa.deployment_layer?.orchestrator !== currentLa.deployment_layer?.orchestrator) {
      changed.push("deployment");
    }
    // 9. Monitoring
    if (prevLa.monitoring_layer?.telemetry !== currentLa.monitoring_layer?.telemetry || 
        prevLa.monitoring_layer?.logs !== currentLa.monitoring_layer?.logs) {
      changed.push("monitoring");
    }

    // 10. Business Modules
    const prevModules = prevLa.business_modules || [];
    const currentModules = currentLa.business_modules || [];
    currentModules.forEach(mod => {
      const prevMod = prevModules.find(m => m.id === mod.id);
      if (!prevMod) {
        changed.push(mod.id);
      } else {
        if (prevMod.name !== mod.name || !arrayEqual(prevMod.features, mod.features)) {
          changed.push(mod.id);
        }
      }
    });

    if (changed.length > 0) {
      setHighlightedKeys(changed);
      const timer = setTimeout(() => {
        setHighlightedKeys([]);
      }, 7000);
      return () => clearTimeout(timer);
    }
  }, [design]);

  // Construct backward-compatible logical_architecture fallback if missing
  const la = design?.logical_architecture || {
    project_overview: {
      summary: "System design architecture layout.",
      project_type: "Logical Microservices Stack",
      readiness_score: 85
    },
    actors: {
      roles: ["Solution Architect", "System Customers"],
      interactions: "Actors interact through web and mobile client interfaces executing API controllers."
    },
    client_interfaces: {
      web: "React JS Single Page App (Web dashboard interface)",
      mobile: "React Native Mobile App (iOS / Android user portals)"
    },
    application_workflow: {
      description: "End-to-end request life-cycle validation and execution sequence.",
      steps: [
        "1. Client triggers HTTPS request containing authorization token.",
        "2. API Gateway validates JWT signature and checks rate limits.",
        "3. Core Business Services process active CRUD transactions.",
        "4. Persistent storage database commits state records."
      ]
    },
    frontend_layer: {
      framework: "React.js Web App",
      state_management: "Zustand state store",
      styling: "TailwindCSS styling"
    },
    backend_layer: {
      framework: "FastAPI REST API",
      style: "Modular Monolith Backend",
      gateway: "FastAPI JWT Gateway Router"
    },
    business_modules: (design?.architecture?.nodes || []).filter(n => n.category === "Compute" || n.category === "Intelligence").map((n, idx) => ({
      id: n.id,
      name: n.label,
      description: n.reason,
      features: [n.service, "CRUD endpoint actions", "Schema data checks"]
    })),
    shared_services: {
      notification: "SendGrid Email Dispatcher & Push notifications",
      logging: "Structured logs telemetry collector & Logging engine"
    },
    database_layer: {
      engine: design?.database?.engine || "PostgreSQL Relational DB",
      tables: (design?.database?.tables || [
        {
          name: "operational_tables",
          fields: ["id UUID PK", "created_at TIMESTAMPTZ", "payload JSONB"]
        }
      ])
    },
    cache_layer: {
      engine: "In-Memory Cache (Redis Cache)",
      strategy: "Cache-aside write-through caching strategy"
    },
    storage_layer: {
      engine: "Blob Object Storage Engine",
      details: "Asset storage folder pools for file uploads"
    },
    external_integrations: [
      {
        name: "External REST Mailer API",
        purpose: "Sending user notifications"
      }
    ],
    communication_layer: {
      sync: "Synchronous REST over HTTP/2",
      async: "Asynchronous event queues broker"
    },
    security_layer: {
      auth_mechanism: "JWT RS256 Stateless Tokens Validation",
      encryption: "AES-256-GCM data-at-rest & TLS 1.3 in-transit"
    },
    deployment_layer: {
      containers: "Docker container builds",
      orchestrator: "Serverless Container Runner",
      ci_cd: "GitHub Actions Automated Pipeline workflows"
    },
    monitoring_layer: {
      telemetry: "OpenTelemetry diagnostics exporter",
      logs: "Elasticsearch Kibana Logs aggregator dashboard"
    },
    technology_stack: {
      frontend: "React, TailwindCSS, Axios",
      backend: "FastAPI (Python), SQLAlchemy, Pydantic",
      databases: "PostgreSQL, Redis cache"
    },
    non_functional_requirements: {
      scalability: "Horizontal autoscaling of container pods",
      security_compliance: "SOC 2 auditing trails & GDPR privacy policies"
    }
  };

  const width = 1100;
  const height = 660;

  // Text truncation helper to prevent SVG overlaps
  const truncate = (text, max = 32) => {
    if (!text) return "";
    let clean = text.replace(/^•\s*/, "");
    if (clean.length > max) {
      return clean.substring(0, max - 3) + "...";
    }
    return clean;
  };

  // Distribute business microservices dynamically
  const modules = la.business_modules || [];
  const modulePositions = {};
  const serviceCardsY = 245;
  modules.forEach((mod, idx) => {
    let x = 340;
    if (modules.length > 1) {
      const startX = 120;
      const spacingX = 440 / (modules.length - 1);
      x = startX + idx * spacingX;
    } else {
      x = 340;
    }
    modulePositions[mod.id || `mod-${idx}`] = { x, y: serviceCardsY, mod };
  });

  const handleDownload = () => {
    const svgEl = document.getElementById("logical-architecture-svg");
    if (!svgEl) return;
    const svgData = new XMLSerializer().serializeToString(svgEl);
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const svgUrl = URL.createObjectURL(svgBlob);
    const downloadLink = document.createElement("a");
    downloadLink.href = svgUrl;
    downloadLink.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-logical-architecture.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };

  // Node positions map for connection routing (aligned columns)
  const nodePositions = {
    "actors": { x: 120, y: 105 },
    "clients": { x: 340, y: 105 },
    "gateway": { x: 560, y: 105 },
    "database": { x: 120, y: 395 },
    "cache": { x: 340, y: 395 },
    "storage": { x: 560, y: 395 },
    "integrations": { x: 120, y: 515 },
    "deployment": { x: 340, y: 515 },
    "observability": { x: 560, y: 515 }
  };

  // Add microservices positions to map
  Object.entries(modulePositions).forEach(([id, pos]) => {
    nodePositions[id] = { x: pos.x, y: pos.y };
  });

  // Curved paths mapping
  const connections = [];
  connections.push(["actors", "clients"]);
  connections.push(["clients", "gateway"]);
  
  // Gateway down to each microservice module
  modules.forEach(mod => {
    connections.push(["gateway", mod.id]);
  });

  // Microservices down to datastores
  modules.forEach(mod => {
    connections.push([mod.id, "database"]);
    connections.push([mod.id, "cache"]);
    connections.push([mod.id, "storage"]);
  });

  return (
    <div style={{ position: "relative", width: "100%", height: "550px", background: "#0c0d16", borderRadius: "12px", border: "1px solid var(--border-strong, rgba(255,255,255,0.08))", overflow: "hidden" }}>
      {/* Downloader Button */}
      <button 
        onClick={handleDownload}
        className="secondary-button"
        style={{
          position: "absolute",
          top: "12px",
          right: "12px",
          zIndex: 10,
          padding: "6px 12px",
          fontSize: "10px",
          display: "flex",
          alignItems: "center",
          gap: "6px",
          borderRadius: "6px",
          background: "rgba(15, 23, 42, 0.75)",
          border: "1px solid rgba(139, 92, 246, 0.3)",
          color: "#fff",
          cursor: "pointer",
          backdropFilter: "blur(4px)"
        }}
      >
        <Icon name="download" size={13} /> Export Diagram
      </button>

      {/* SVG Canvas */}
      <svg
        id="logical-architecture-svg"
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height="100%"
        style={{ background: "#060713", display: "block" }}
      >
        <defs>
          {/* Cybernetic Tech Grid */}
          <pattern id="diagGrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(139, 92, 246, 0.04)" strokeWidth="0.8" />
            <circle cx="0" cy="0" r="1.2" fill="rgba(139, 92, 246, 0.15)" />
          </pattern>

          {/* Connection Lines Gradient */}
          <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.8" />
          </linearGradient>

          {/* Card Shadows */}
          <filter id="cardShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="-2" dy="4" stdDeviation="6" floodColor="#000" floodOpacity="0.5" />
          </filter>
          
          <filter id="svgGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* 1. Grid Background */}
        <rect width={width} height={height} fill="url(#diagGrid)" />

        {/* 2. Swimlane Boundaries */}
        {/* Experience Boundary */}
        <rect x="20" y="35" width="700" height="125" rx="10" ry="10" fill="none" stroke="rgba(167, 139, 250, 0.25)" strokeWidth="1.2" strokeDasharray="4 4" />
        <text x="35" y="54" fill="#d8b4fe" fontSize="10" fontWeight="900" letterSpacing="1">HIGH-LEVEL DESIGN (HLD) - USER INTERFACES & GATEWAYS</text>

        {/* Backend Services Boundary */}
        <rect x="20" y="170" width="700" height="135" rx="10" ry="10" fill="none" stroke="rgba(56, 189, 248, 0.25)" strokeWidth="1.2" strokeDasharray="4 4" />
        <text x="35" y="191" fill="#7dd3fc" fontSize="10" fontWeight="900" letterSpacing="1">MID-LEVEL DESIGN (MLD) - BUSINESS LOGIC MICROSERVICES LAYER</text>

        {/* Databases Boundary */}
        <rect x="20" y="325" width="700" height="250" rx="10" ry="10" fill="none" stroke="rgba(34, 211, 238, 0.25)" strokeWidth="1.2" strokeDasharray="4 4" />
        <text x="35" y="346" fill="#67e8f9" fontSize="10" fontWeight="900" letterSpacing="1">LOW-LEVEL DESIGN (LLD) - PERSISTENT STORAGE, INTEGRATIONS & SERVICES</text>

        {/* 3. Connections Curves */}
        {connections.map(([srcId, dstId], idx) => {
          const src = nodePositions[srcId];
          const dst = nodePositions[dstId];
          if (!src || !dst) return null;
          
          const pathId = `path-${srcId}-${dstId}-${idx}`;
          const cardW = 170;
          const cardH = 95;
          const startPt = {
            x: src.x + (src.x < dst.x ? cardW/2 : (src.x > dst.x ? -cardW/2 : 0)),
            y: src.y + (src.y < dst.y ? cardH/2 : (src.y > dst.y ? -cardH/2 : 0))
          };
          const endPt = {
            x: dst.x + (src.x < dst.x ? -cardW/2 : (src.x > dst.x ? cardW/2 : 0)),
            y: dst.y + (src.y < dst.y ? -cardH/2 : (src.y > dst.y ? cardH/2 : 0))
          };

          const pathD = `M ${startPt.x} ${startPt.y} C ${(startPt.x + endPt.x)/2} ${startPt.y}, ${(startPt.x + endPt.x)/2} ${endPt.y}, ${endPt.x} ${endPt.y}`;

          return (
            <g key={pathId}>
              <path d={pathD} stroke="url(#lineGrad)" strokeWidth="3.5" fill="none" opacity="0.08" filter="url(#svgGlow)" />
              <path id={pathId} d={pathD} stroke="url(#lineGrad)" strokeWidth="1.2" fill="none" opacity="0.5" />
              <circle r="2" fill="#00ffcc" filter="url(#svgGlow)">
                <animateMotion dur={`${3.2 + (idx % 3) * 0.8}s`} repeatCount="indefinite" path={pathD} />
              </circle>
            </g>
          );
        })}

        {/* 4. Layer Node Cards */}
        <g transform="translate(120, 105)" filter="url(#cardShadow)" className={highlightedKeys.includes("actors") ? "highlighted-card" : ""}>
          <rect x="-85" y="-47.5" width="170" height="95" rx="8" ry="8" fill="#0d0f1e" stroke="#a78bfa" strokeWidth="1.2" opacity="0.95" />
          <path d="M -77 -47.5 L 77 -47.5" stroke="#a78bfa" strokeWidth="1.8" strokeLinecap="round" />
          <text x="-75" y="-34.5" fill="rgba(255,255,255,0.75)" fontSize="7.5" fontWeight="700">ACTORS & ROLES (HLD)</text>
          <text x="-75" y="-22.5" fill="#ffffff" fontSize="8.5" fontWeight="700">Project User Roles</text>
          <text x="-75" y="-12.5" fill="#a78bfa" fontSize="7.2" fontWeight="600">Actors Layer</text>
          <line x1="-75" y1="-5.5" x2="75" y2="-5.5" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8" />
          {(la.actors?.roles || []).slice(0, 3).map((role, idx) => (
            <text key={idx} x="-75" y={5 + idx * 11} fill="rgba(255,255,255,0.75)" fontSize="6.8">• {truncate(role, 32)}</text>
          ))}
          {highlightedKeys.includes("actors") && (
            <g transform="translate(45, -38)">
              <rect x="-32" y="-8" width="64" height="16" rx="4" fill="#fbbf24" />
              <text x="0" y="3.5" fill="#000000" fontSize="7.2" fontWeight="900" textAnchor="middle">UPDATED</text>
            </g>
          )}
        </g>

        <g transform="translate(340, 105)" filter="url(#cardShadow)" className={highlightedKeys.includes("clients") ? "highlighted-card" : ""}>
          <rect x="-85" y="-47.5" width="170" height="95" rx="8" ry="8" fill="#0d0f1e" stroke="#a78bfa" strokeWidth="1.2" opacity="0.95" />
          <path d="M -77 -47.5 L 77 -47.5" stroke="#a78bfa" strokeWidth="1.8" strokeLinecap="round" />
          <text x="-75" y="-34.5" fill="rgba(255,255,255,0.75)" fontSize="7.5" fontWeight="700">CLIENT INTERFACES (HLD)</text>
          <text x="-75" y="-22.5" fill="#ffffff" fontSize="8.5" fontWeight="700">{truncate(la.frontend_layer?.framework, 26)}</text>
          <text x="-75" y="-12.5" fill="#a78bfa" fontSize="7.2" fontWeight="600">{truncate(la.frontend_layer?.styling, 28)}</text>
          <line x1="-75" y1="-5.5" x2="75" y2="-5.5" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8" />
          <text x="-75" y="5" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Web: {truncate(la.client_interfaces?.web, 28)}</text>
          <text x="-75" y="16" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Mobile: {truncate(la.client_interfaces?.mobile, 28)}</text>
          <text x="-75" y="27" fill="rgba(255,255,255,0.75)" fontSize="6.8">• State: {truncate(la.frontend_layer?.state_management, 28)}</text>
          {highlightedKeys.includes("clients") && (
            <g transform="translate(45, -38)">
              <rect x="-32" y="-8" width="64" height="16" rx="4" fill="#fbbf24" />
              <text x="0" y="3.5" fill="#000000" fontSize="7.2" fontWeight="900" textAnchor="middle">UPDATED</text>
            </g>
          )}
        </g>

        <g transform="translate(560, 105)" filter="url(#cardShadow)" className={highlightedKeys.includes("gateway") ? "highlighted-card" : ""}>
          <rect x="-85" y="-47.5" width="170" height="95" rx="8" ry="8" fill="#0d0f1e" stroke="#f87171" strokeWidth="1.2" opacity="0.95" />
          <path d="M -77 -47.5 L 77 -47.5" stroke="#f87171" strokeWidth="1.8" strokeLinecap="round" />
          <text x="-75" y="-34.5" fill="rgba(255,255,255,0.75)" fontSize="7.5" fontWeight="700">GATEWAY & SECURITY (HLD)</text>
          <text x="-75" y="-22.5" fill="#ffffff" fontSize="8.5" fontWeight="700">{truncate(la.backend_layer?.gateway, 26)}</text>
          <text x="-75" y="-12.5" fill="#f87171" fontSize="7.2" fontWeight="600">{truncate(la.security_layer?.auth_mechanism, 28)}</text>
          <line x1="-75" y1="-5.5" x2="75" y2="-5.5" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8" />
          <text x="-75" y="5" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Auth: {truncate(la.security_layer?.auth_mechanism, 28)}</text>
          <text x="-75" y="16" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Encryption: {truncate(la.security_layer?.encryption, 28)}</text>
          <text x="-75" y="27" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Policy: Rate Limiting & API CORS</text>
          {highlightedKeys.includes("gateway") && (
            <g transform="translate(45, -38)">
              <rect x="-32" y="-8" width="64" height="16" rx="4" fill="#fbbf24" />
              <text x="0" y="3.5" fill="#000000" fontSize="7.2" fontWeight="900" textAnchor="middle">UPDATED</text>
            </g>
          )}
        </g>

        {/* DYNAMIC BUSINESS SERVICES MICROSERVICES CARD */}
        {Object.entries(modulePositions).map(([id, pos]) => {
          const { x, y, mod } = pos;
          return (
            <g key={id} transform={`translate(${x}, ${y})`} filter="url(#cardShadow)" className={highlightedKeys.includes(id) ? "highlighted-card" : ""}>
              <rect x="-85" y="-47.5" width="170" height="95" rx="8" ry="8" fill="#0d0f1e" stroke="#38bdf8" strokeWidth="1.2" opacity="0.95" />
              <path d="M -77 -47.5 L 77 -47.5" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
              <text x="-75" y="-34.5" fill="rgba(255,255,255,0.75)" fontSize="7.5" fontWeight="700">BUSINESS MODULE (MLD)</text>
              <text x="-75" y="-22.5" fill="#ffffff" fontSize="8.5" fontWeight="700">{truncate(mod.name, 26)}</text>
              <text x="-75" y="-12.5" fill="#38bdf8" fontSize="7.2" fontWeight="600">{truncate(la.backend_layer?.framework, 28)}</text>
              <line x1="-75" y1="-5.5" x2="75" y2="-5.5" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8" />
              {(mod.features || []).slice(0, 3).map((feat, fIdx) => (
                <text key={fIdx} x="-75" y={5 + fIdx * 11} fill="rgba(255,255,255,0.75)" fontSize="6.8">• {truncate(feat, 32)}</text>
              ))}
              {highlightedKeys.includes(id) && (
                <g transform="translate(45, -38)">
                  <rect x="-32" y="-8" width="64" height="16" rx="4" fill="#fbbf24" />
                  <text x="0" y="3.5" fill="#000000" fontSize="7.2" fontWeight="900" textAnchor="middle">UPDATED</text>
                </g>
              )}
            </g>
          );
        })}

        <g transform="translate(120, 395)" filter="url(#cardShadow)" className={highlightedKeys.includes("database") ? "highlighted-card" : ""}>
          <rect x="-85" y="-47.5" width="170" height="95" rx="8" ry="8" fill="#0d0f1e" stroke="#22d3ee" strokeWidth="1.2" opacity="0.95" />
          <path d="M -77 -47.5 L 77 -47.5" stroke="#22d3ee" strokeWidth="1.8" strokeLinecap="round" />
          <text x="-75" y="-34.5" fill="rgba(255,255,255,0.75)" fontSize="7.5" fontWeight="700">DATABASE LAYER (MLD/LLD)</text>
          <text x="-75" y="-22.5" fill="#ffffff" fontSize="8.5" fontWeight="700">{truncate(la.database_layer?.engine, 26)}</text>
          <text x="-75" y="-12.5" fill="#22d3ee" fontSize="7.2" fontWeight="600">Storage persistent</text>
          <line x1="-75" y1="-5.5" x2="75" y2="-5.5" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8" />
          {(la.database_layer?.tables || []).slice(0, 3).map((table, tIdx) => (
            <text key={tIdx} x="-75" y={5 + tIdx * 11} fill="rgba(255,255,255,0.75)" fontSize="6.8">• Schema Table: {truncate(table.name, 24)}</text>
          ))}
          {highlightedKeys.includes("database") && (
            <g transform="translate(45, -38)">
              <rect x="-32" y="-8" width="64" height="16" rx="4" fill="#fbbf24" />
              <text x="0" y="3.5" fill="#000000" fontSize="7.2" fontWeight="900" textAnchor="middle">UPDATED</text>
            </g>
          )}
        </g>

        <g transform="translate(340, 395)" filter="url(#cardShadow)" className={highlightedKeys.includes("cache") ? "highlighted-card" : ""}>
          <rect x="-85" y="-47.5" width="170" height="95" rx="8" ry="8" fill="#0d0f1e" stroke="#22d3ee" strokeWidth="1.2" opacity="0.95" />
          <path d="M -77 -47.5 L 77 -47.5" stroke="#22d3ee" strokeWidth="1.8" strokeLinecap="round" />
          <text x="-75" y="-34.5" fill="rgba(255,255,255,0.75)" fontSize="7.5" fontWeight="700">CACHE LAYER (MLD)</text>
          <text x="-75" y="-22.5" fill="#ffffff" fontSize="8.5" fontWeight="700">{truncate(la.cache_layer?.engine, 26)}</text>
          <text x="-75" y="-12.5" fill="#22d3ee" fontSize="7.2" fontWeight="600">{truncate(la.cache_layer?.strategy, 28)}</text>
          <line x1="-75" y1="-5.5" x2="75" y2="-5.5" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8" />
          <text x="-75" y="5" fill="rgba(255,255,255,0.75)" fontSize="6.8">• In-Memory caching storage</text>
          <text x="-75" y="16" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Caching Pattern: Cache-aside</text>
          <text x="-75" y="27" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Fast sub-millisecond delays</text>
          {highlightedKeys.includes("cache") && (
            <g transform="translate(45, -38)">
              <rect x="-32" y="-8" width="64" height="16" rx="4" fill="#fbbf24" />
              <text x="0" y="3.5" fill="#000000" fontSize="7.2" fontWeight="900" textAnchor="middle">UPDATED</text>
            </g>
          )}
        </g>

        <g transform="translate(560, 395)" filter="url(#cardShadow)" className={highlightedKeys.includes("storage") ? "highlighted-card" : ""}>
          <rect x="-85" y="-47.5" width="170" height="95" rx="8" ry="8" fill="#0d0f1e" stroke="#22d3ee" strokeWidth="1.2" opacity="0.95" />
          <path d="M -77 -47.5 L 77 -47.5" stroke="#22d3ee" strokeWidth="1.8" strokeLinecap="round" />
          <text x="-75" y="-34.5" fill="rgba(255,255,255,0.75)" fontSize="7.5" fontWeight="700">STORAGE LAYER (MLD)</text>
          <text x="-75" y="-22.5" fill="#ffffff" fontSize="8.5" fontWeight="700">{truncate(la.storage_layer?.engine, 26)}</text>
          <text x="-75" y="-12.5" fill="#22d3ee" fontSize="7.2" fontWeight="600">{truncate(la.storage_layer?.details, 28)}</text>
          <line x1="-75" y1="-5.5" x2="75" y2="-5.5" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8" />
          <text x="-75" y="5" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Static assets upload hosting</text>
          <text x="-75" y="16" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Signed URLs token security</text>
          <text x="-75" y="27" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Backup durability enabled</text>
          {highlightedKeys.includes("storage") && (
            <g transform="translate(45, -38)">
              <rect x="-32" y="-8" width="64" height="16" rx="4" fill="#fbbf24" />
              <text x="0" y="3.5" fill="#000000" fontSize="7.2" fontWeight="900" textAnchor="middle">UPDATED</text>
            </g>
          )}
        </g>

        <g transform="translate(120, 515)" filter="url(#cardShadow)" className={highlightedKeys.includes("integrations") ? "highlighted-card" : ""}>
          <rect x="-85" y="-47.5" width="170" height="95" rx="8" ry="8" fill="#0d0f1e" stroke="#fbbf24" strokeWidth="1.2" opacity="0.95" />
          <path d="M -77 -47.5 L 77 -47.5" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" />
          <text x="-75" y="-34.5" fill="rgba(255,255,255,0.75)" fontSize="7.5" fontWeight="700">EXTERNAL INTEGRATIONS (LLD)</text>
          <text x="-75" y="-22.5" fill="#ffffff" fontSize="8.5" fontWeight="700">Third Party Services</text>
          <text x="-75" y="-12.5" fill="#fbbf24" fontSize="7.2" fontWeight="600">{truncate(la.communication_layer?.sync, 28)}</text>
          <line x1="-75" y1="-5.5" x2="75" y2="-5.5" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8" />
          {(la.external_integrations || []).slice(0, 3).map((ext, eIdx) => (
            <text key={eIdx} x="-75" y={5 + eIdx * 11} fill="rgba(255,255,255,0.75)" fontSize="6.8">• {truncate(ext.name, 12)}: {truncate(ext.purpose, 20)}</text>
          ))}
          {highlightedKeys.includes("integrations") && (
            <g transform="translate(45, -38)">
              <rect x="-32" y="-8" width="64" height="16" rx="4" fill="#fbbf24" />
              <text x="0" y="3.5" fill="#000000" fontSize="7.2" fontWeight="900" textAnchor="middle">UPDATED</text>
            </g>
          )}
        </g>

        <g transform="translate(340, 515)" filter="url(#cardShadow)" className={highlightedKeys.includes("deployment") ? "highlighted-card" : ""}>
          <rect x="-85" y="-47.5" width="170" height="95" rx="8" ry="8" fill="#0d0f1e" stroke="#fbbf24" strokeWidth="1.2" opacity="0.95" />
          <path d="M -77 -47.5 L 77 -47.5" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" />
          <text x="-75" y="-34.5" fill="rgba(255,255,255,0.75)" fontSize="7.5" fontWeight="700">DEPLOYMENT LAYER (LLD)</text>
          <text x="-75" y="-22.5" fill="#ffffff" fontSize="8.5" fontWeight="700">{truncate(la.deployment_layer?.containers, 26)}</text>
          <text x="-75" y="-12.5" fill="#fbbf24" fontSize="7.2" fontWeight="600">{truncate(la.deployment_layer?.orchestrator, 28)}</text>
          <line x1="-75" y1="-5.5" x2="75" y2="-5.5" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8" />
          <text x="-75" y="5" fill="rgba(255,255,255,0.75)" fontSize="6.8">• CI/CD: {truncate(la.deployment_layer?.ci_cd, 22)}</text>
          <text x="-75" y="16" fill="rgba(255,255,255,0.75)" fontSize="6.8">• VPC private subnet topology</text>
          <text x="-75" y="27" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Code pipeline container registry</text>
          {highlightedKeys.includes("deployment") && (
            <g transform="translate(45, -38)">
              <rect x="-32" y="-8" width="64" height="16" rx="4" fill="#fbbf24" />
              <text x="0" y="3.5" fill="#000000" fontSize="7.2" fontWeight="900" textAnchor="middle">UPDATED</text>
            </g>
          )}
        </g>

        <g transform="translate(560, 515)" filter="url(#cardShadow)" className={highlightedKeys.includes("monitoring") ? "highlighted-card" : ""}>
          <rect x="-85" y="-47.5" width="170" height="95" rx="8" ry="8" fill="#0d0f1e" stroke="#10b981" strokeWidth="1.2" opacity="0.95" />
          <path d="M -77 -47.5 L 77 -47.5" stroke="#10b981" strokeWidth="1.8" strokeLinecap="round" />
          <text x="-75" y="-34.5" fill="rgba(255,255,255,0.75)" fontSize="7.5" fontWeight="700">MONITORING LAYER (LLD)</text>
          <text x="-75" y="-22.5" fill="#ffffff" fontSize="8.5" fontWeight="700">{truncate(la.monitoring_layer?.telemetry, 26)}</text>
          <text x="-75" y="-12.5" fill="#10b981" fontSize="7.2" fontWeight="600">{truncate(la.monitoring_layer?.logs, 28)}</text>
          <line x1="-75" y1="-5.5" x2="75" y2="-5.5" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8" />
          <text x="-75" y="5" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Distributed request tracking stats</text>
          <text x="-75" y="16" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Live dashboards logging visual</text>
          <text x="-75" y="27" fill="rgba(255,255,255,0.75)" fontSize="6.8">• Alarms alert notifications rules</text>
          {highlightedKeys.includes("monitoring") && (
            <g transform="translate(45, -38)">
              <rect x="-32" y="-8" width="64" height="16" rx="4" fill="#fbbf24" />
              <text x="0" y="3.5" fill="#000000" fontSize="7.2" fontWeight="900" textAnchor="middle">UPDATED</text>
            </g>
          )}
        </g>

        {/* 5. Right Sidebar (Application Workflow timeline) */}
        <g transform="translate(865, 305)" filter="url(#cardShadow)">
          {/* Timeline Box Container */}
          <rect x="-140" y="-210" width="280" height="420" rx="10" ry="10" fill="#0d0f1e" stroke="rgba(167, 139, 250, 0.25)" strokeWidth="1.2" />
          <path d="M -132 -210 L 132 -210" stroke="#a78bfa" strokeWidth="1.8" strokeLinecap="round" />
          <text x="-125" y="-190" fill="rgba(255,255,255,0.4)" fontSize="7" fontWeight="700" letterSpacing="0.5">APPLICATION WORKFLOW</text>
          <text x="-125" y="-173" fill="#ffffff" fontSize="9" fontWeight="700">Dynamic User Transactions Flow</text>
          <line x1="-125" y1="-163" x2="125" y2="-163" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="0.8" />
          
          <text x="-125" y="-148" fill="rgba(255,255,255,0.5)" fontSize="7.2" fontWeight="600">
            {truncate(la.application_workflow?.description, 60)}
          </text>
          
          <line x1="-115" y1="-125" x2="-115" y2="175" stroke="rgba(167, 139, 250, 0.2)" strokeWidth="1.5" strokeDasharray="2 2" />

          {/* Workflow steps */}
          {(la.application_workflow?.steps || []).slice(0, 6).map((step, sIdx) => (
            <g key={sIdx} transform={`translate(0, ${-115 + sIdx * 50})`}>
              <circle cx="-115" cy="0" r="3.5" fill="#060713" stroke="#a78bfa" strokeWidth="1.5" />
              <circle cx="-115" cy="0" r="1.5" fill="#00ffcc" />
              <text x="-102" y="-4" fill="#ffffff" fontSize="7.2" fontWeight="700">Step {sIdx + 1}</text>
              <text x="-102" y="6" fill="rgba(255,255,255,0.75)" fontSize="6.8" fontWeight="500">
                {truncate(step, 36)}
              </text>
            </g>
          ))}
        </g>

        {/* 6. Footer Banners */}
        {/* Tech Stack Banner */}
        <g transform="translate(340, 615)" filter="url(#cardShadow)">
          <rect x="-320" y="-18" width="640" height="34" rx="6" ry="6" fill="#0d0f1e" stroke="#f59e0b" strokeWidth="1" />
          <text x="-310" y="4" fill="#f59e0b" fontSize="8" fontWeight="700">LOGICAL TECH STACK:</text>
          <text x="-170" y="3.5" fill="rgba(255,255,255,0.85)" fontSize="7.2">Frontend: {truncate(la.technology_stack?.frontend, 45)}  •  Backend: {truncate(la.technology_stack?.backend, 45)}  •  Data: {truncate(la.technology_stack?.databases, 35)}</text>
        </g>

        {/* NFR & Compliance Banner */}
        <g transform="translate(865, 615)" filter="url(#cardShadow)">
          <rect x="-140" y="-18" width="280" height="34" rx="6" ry="6" fill="#0d0f1e" stroke="#10b981" strokeWidth="1" />
          <text x="-130" y="4" fill="#10b981" fontSize="8" fontWeight="700">NFR COMPLIANCE:</text>
          <text x="-35" y="3.5" fill="rgba(255,255,255,0.85)" fontSize="7.2">{truncate(la.non_functional_requirements?.security_compliance, 30)}</text>
        </g>
      </svg>
    </div>
  );
}

// ----------------------------------------------------
// REACT FLOW VISUALIZATION CANVAS
// ----------------------------------------------------
function ArchitectureCanvas({ nodes, connections, selectedNode, setSelectedNode, design, onUpdateDesign, hideSandbox }) {
  const [viewMode, setViewMode] = useState(hideSandbox ? "image" : "sandbox"); // default to image for Phase 1, sandbox for Phase 2
  const [is3D, setIs3D] = useState(false);
  const safeNodes = nodes || [];
  const safeConnections = connections || [];

  // Dynamically format nodes for React Flow
  const reactFlowNodes = useMemo(() => {
    const layers = {};
    safeNodes.forEach((node) => {
      layers[node.category] ||= [];
      layers[node.category].push(node);
    });

    const layerOrder = ["Experience", "Edge", "Compute", "Data", "Operations", "Intelligence"];
    const flowNodes = [];

    layerOrder.forEach((layer, layerIndex) => {
      const items = layers[layer] || [];
      items.forEach((node, nodeIndex) => {
        const isSelected = selectedNode?.id === node.id;
        flowNodes.push({
          id: node.id,
          type: "default",
          sourcePosition: "right",
          targetPosition: "left",
          data: {
            label: (
              <div className="flow-node-content">
                <div className="flow-node-header">
                  <span className="flow-node-cat">{node.category}</span>
                </div>
                <div className="flow-node-title">{node.label}</div>
                <div className="flow-node-service">{node.service}</div>
              </div>
            ),
          },
          position: {
            x: 60 + layerIndex * 260,
            y: 80 + nodeIndex * 130,
          },
          style: {
            background: isSelected ? "rgba(124, 58, 237, 0.9)" : "rgba(30, 27, 75, 0.7)",
            color: "#fff",
            border: isSelected ? "2px solid #c084fc" : "1px solid rgba(139, 92, 246, 0.3)",
            borderRadius: "12px",
            padding: "8px 12px",
            width: "200px",
            boxShadow: isSelected ? "0 0 20px rgba(168, 85, 247, 0.6)" : "0 4px 15px rgba(0, 0, 0, 0.2)",
            backdropFilter: "blur(12px)",
            cursor: "pointer",
            textAlign: "left"
          },
        });
      });
    });
    return flowNodes;
  }, [safeNodes, selectedNode]);

  // Dynamically format edges for React Flow
  const reactFlowEdges = useMemo(() => {
    return safeConnections.map(([source, target], index) => ({
      id: `edge-${source}-${target}-${index}`,
      source,
      target,
      type: "smoothstep",
      animated: true,
      style: { stroke: "rgba(168, 85, 247, 0.6)", strokeWidth: 2 },
    }));
  }, [safeConnections]);

  const onNodeClick = (event, node) => {
    const rawNode = safeNodes.find((n) => n.id === node.id);
    if (rawNode) setSelectedNode(rawNode);
  };

  const handleAddToolboxNode = (type) => {
    if (!onUpdateDesign || !design) return;

    const updated = JSON.parse(JSON.stringify(design));
    const currentArchitecture = updated.architecture || { nodes: [], connections: [] };
    const provider = (currentArchitecture.provider || "AWS").toUpperCase();

    const providerTemplates = {
      AWS: {
        cache: {
          id: "cache",
          label: "Data Cache Layer",
          service: "ElastiCache Redis",
          category: "Data",
          reason: "In-memory database cache for sub-millisecond query latency.",
          icon: "bolt"
        },
        queue: {
          id: "queue",
          label: "Dispatch Message Queue",
          service: "Amazon SQS + SNS",
          category: "Compute",
          reason: "Asynchronous task broker and message queuing worker scheduler.",
          icon: "queue"
        },
        storage: {
          id: "storage",
          label: "Object Storage",
          service: "Amazon S3",
          category: "Data",
          reason: "Secure, durable asset storage for static uploads.",
          icon: "file"
        },
        ai: {
          id: "ai",
          label: "AI Inference Tier",
          service: "Amazon Bedrock",
          category: "Intelligence",
          reason: "Serverless foundation models for AI features.",
          icon: "spark"
        }
      },
      AZURE: {
        cache: {
          id: "cache",
          label: "Data Cache Layer",
          service: "Azure Cache for Redis",
          category: "Data",
          reason: "In-memory database cache for sub-millisecond query latency.",
          icon: "bolt"
        },
        queue: {
          id: "queue",
          label: "Dispatch Message Queue",
          service: "Azure Service Bus",
          category: "Compute",
          reason: "Asynchronous task broker and message queuing worker scheduler.",
          icon: "queue"
        },
        storage: {
          id: "storage",
          label: "Object Storage",
          service: "Azure Blob Storage",
          category: "Data",
          reason: "Secure, durable asset storage for static uploads.",
          icon: "file"
        },
        ai: {
          id: "ai",
          label: "AI Inference Tier",
          service: "Azure OpenAI Service",
          category: "Intelligence",
          reason: "Scale generative models on private endpoints.",
          icon: "spark"
        }
      },
      GCP: {
        cache: {
          id: "cache",
          label: "Data Cache Layer",
          service: "Google Memorystore (Redis)",
          category: "Data",
          reason: "In-memory database cache for sub-millisecond query latency.",
          icon: "bolt"
        },
        queue: {
          id: "queue",
          label: "Dispatch Message Queue",
          service: "Google Cloud Pub/Sub",
          category: "Compute",
          reason: "Asynchronous task broker and message queuing worker scheduler.",
          icon: "queue"
        },
        storage: {
          id: "storage",
          label: "Object Storage",
          service: "Google Cloud Storage",
          category: "Data",
          reason: "Secure, durable asset storage for static uploads.",
          icon: "file"
        },
        ai: {
          id: "ai",
          label: "AI Inference Tier",
          service: "Google Vertex AI",
          category: "Intelligence",
          reason: "Enterprise machine learning platform.",
          icon: "spark"
        }
      }
    };

    const templates = providerTemplates[provider] || providerTemplates.AWS;
    const template = templates[type];
    if (!template) return;

    if (currentArchitecture.nodes.some(n => n.id === template.id)) {
      alert(`${template.label} is already present in this design blueprint.`);
      return;
    }

    currentArchitecture.nodes.push(template);

    const apiNode = currentArchitecture.nodes.find(n => n.category === "Compute" || n.id === "api");
    if (apiNode) {
      currentArchitecture.connections.push([apiNode.id, template.id]);
    }

    if (updated.cost && updated.cost.breakdown) {
      const itemCosts = { cache: 38, queue: 18, storage: 16, ai: 85 };
      updated.cost.breakdown.push({
        service: `${provider} ${template.service}`,
        monthly: itemCosts[type]
      });
      updated.cost.monthly_total = updated.cost.breakdown.reduce((sum, item) => sum + item.monthly, 0);
      updated.cost.yearly_total = updated.cost.monthly_total * 12;
      updated.cost.status = updated.cost.monthly_total <= updated.cost.budget ? "Within budget" : "Review required";
    }

    const currentProviderKey = provider.toLowerCase();
    if (updated.cloud_architectures && updated.cloud_architectures[currentProviderKey]) {
      updated.cloud_architectures[currentProviderKey] = currentArchitecture;
    }

    onUpdateDesign(updated);
  };

  return (
    <div className="architecture-canvas" style={{ height: "500px", position: "relative" }}>
      <div className="canvas-toolbar" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
          <div>
            <div><span className="live-dot" /> End-to-End Logical Design</div>
            <div><small>{viewMode === "image" ? "AI Generated Visual Blueprint" : "Scroll to Zoom · Drag to Move"}</small></div>
          </div>
          
          {/* Mode Switcher */}
          {!hideSandbox && (
            <div className="mode-selector-tabs" style={{ display: "flex", background: "rgba(255, 255, 255, 0.04)", padding: "2px", borderRadius: "8px", border: "1px solid rgba(255, 255, 255, 0.05)", flexShrink: 0 }}>
              <button 
                onClick={() => setViewMode("image")}
                className={`mode-tab-btn ${viewMode === "image" ? "active" : ""}`}
                style={{
                  border: 0,
                  background: viewMode === "image" ? "var(--purple)" : "transparent",
                  color: "#fff",
                  fontSize: "10px",
                  fontWeight: "600",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  transition: "all 0.2s",
                  whiteSpace: "nowrap"
                }}
              >
                AI Blueprint Image
              </button>
              <button 
                onClick={() => setViewMode("sandbox")}
                className={`mode-tab-btn ${viewMode === "sandbox" ? "active" : ""}`}
                style={{
                  border: 0,
                  background: viewMode === "sandbox" ? "var(--purple)" : "transparent",
                  color: "#fff",
                  fontSize: "10px",
                  fontWeight: "600",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  transition: "all 0.2s",
                  whiteSpace: "nowrap"
                }}
              >
                Interactive Sandbox
              </button>
            </div>
          )}
        </div>

      </div>

      {viewMode === "image" ? (
        <SVGArchitectureDiagram 
          design={design} 
          name={design?.name || "System Design"} 
        />
      ) : (
        <>
          {/* Sandbox Toolbox Sidebar */}
          <div className="sandbox-toolbox" style={{
            position: "absolute",
            left: "12px",
            top: "60px",
            zIndex: 10,
            background: "rgba(14, 17, 29, 0.9)",
            border: "1px solid var(--line)",
            borderRadius: "8px",
            padding: "12px",
            width: "140px",
            boxShadow: "0 4px 15px rgba(0,0,0,0.3)",
            backdropFilter: "blur(8px)"
          }}>
            <h5 style={{ margin: "0 0 10px 0", fontSize: "10px", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Sandbox Tools</h5>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <button onClick={() => handleAddToolboxNode("cache")} className="secondary-button" style={{ padding: "6px 8px", fontSize: "10px", width: "100%", justifyContent: "flex-start", gap: "6px" }}>
                <Icon name="bolt" size={12} /> + Add Cache
              </button>
              <button onClick={() => handleAddToolboxNode("queue")} className="secondary-button" style={{ padding: "6px 8px", fontSize: "10px", width: "100%", justifyContent: "flex-start", gap: "6px" }}>
                <Icon name="queue" size={12} /> + Add Queue
              </button>
              <button onClick={() => handleAddToolboxNode("storage")} className="secondary-button" style={{ padding: "6px 8px", fontSize: "10px", width: "100%", justifyContent: "flex-start", gap: "6px" }}>
                <Icon name="file" size={12} /> + Storage
              </button>
              <button onClick={() => handleAddToolboxNode("ai")} className="secondary-button" style={{ padding: "6px 8px", fontSize: "10px", width: "100%", justifyContent: "flex-start", gap: "6px" }}>
                <Icon name="spark" size={12} /> + AI Agent
              </button>
            </div>
          </div>
          
          <div className={`react-flow-wrapper ${is3D ? 'is-isometric' : ''}`} style={{ height: "450px", width: "100%", overflow: "hidden", perspective: "2000px" }}>
            <ReactFlow
              nodes={reactFlowNodes}
              edges={reactFlowEdges}
              onNodeClick={onNodeClick}
              style={{ width: "100%", height: "100%" }}
              fitView
              fitViewOptions={{ padding: is3D ? 0.5 : 0.2 }}
              nodesConnectable={false}
              nodesDraggable={true}
              zoomOnScroll={true}
              panOnScroll={false}
              proOptions={{ hideAttribution: true }}
            >
              <Background color="rgba(124, 58, 237, 0.15)" gap={16} size={1.5} />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>

          <div className={`node-inspector ${selectedNode ? "visible" : ""}`}>
            {selectedNode && (
              <>
                <button className="inspector-close" onClick={() => setSelectedNode(null)}><Icon name="close" size={15} /></button>
                <span className="eyebrow">{selectedNode.category}</span>
                <h3>{selectedNode.label}</h3>
                <strong>{selectedNode.service}</strong>
                <p>{selectedNode.reason}</p>
                <button className="text-button">View {design?.architecture?.provider || "AWS"} Documentation <Icon name="arrow" size={14} /></button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ----------------------------------------------------
// SYSTEM PROMPT EDITOR PANEL
// ----------------------------------------------------
function RefinementChat({ projectId, projectName, onUpdateDesign, form, setForm, onGenerate }) {
  const [loading, setLoading] = useState(false);
  const [editedDescription, setEditedDescription] = useState(form?.description || "");
  const [statusMessage, setStatusMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    if (form?.description) {
      setEditedDescription(form.description);
    }
  }, [form]);

  const handleSavePrompt = async (e) => {
    if (e) e.preventDefault();
    if (!editedDescription.trim() || loading) return;
    
    setStatusMessage({ type: "info", text: "Updating prompt and regenerating architecture..." });
    setLoading(true);
    
    const updatedForm = { ...form, description: editedDescription };
    setForm(updatedForm);
    
    const result = await onGenerate(updatedForm);
    setLoading(false);
    
    if (result && result.success) {
      setStatusMessage({
        type: "success",
        text: "System design architecture regenerated successfully!"
      });
    } else {
      const errMsg = result?.error || "Unknown generation error";
      setStatusMessage({
        type: "error",
        text: `Regeneration failed: "${errMsg}"`
      });
    }
  };

  return (
    <div className="refinement-chat" style={{ display: "flex", flexDirection: "column", gap: "15px", padding: "20px" }}>
      <div className="chat-header" style={{ display: "flex", alignItems: "center", gap: "8px", borderBottom: "1px solid var(--border-strong)", paddingBottom: "12px" }}>
        <Icon name="edit" size={16} style={{ color: "var(--purple-light)" }} />
        <h4 style={{ margin: 0 }}>Edit System Prompt</h4>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px", flex: 1 }}>
        <label style={{ fontSize: "10px", color: "var(--text-muted)", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px" }}>
          System Description Brief
        </label>
        <textarea
          value={editedDescription}
          onChange={(e) => setEditedDescription(e.target.value)}
          disabled={loading}
          placeholder="Describe the system architecture requirements..."
          style={{
            width: "100%",
            flex: 1,
            minHeight: "150px",
            background: "var(--panel-3)",
            border: "1px solid var(--border-strong)",
            borderRadius: "8px",
            color: "var(--text-primary)",
            padding: "12px",
            fontSize: "12px",
            lineHeight: "1.6",
            fontFamily: "inherit",
            resize: "vertical"
          }}
        />

        {statusMessage.text && (
          <div style={{
            padding: "10px 12px",
            borderRadius: "6px",
            fontSize: "11px",
            lineHeight: "1.4",
            background: statusMessage.type === "success" 
              ? "rgba(16, 185, 129, 0.08)" 
              : statusMessage.type === "error" 
              ? "rgba(244, 63, 94, 0.08)" 
              : "rgba(139, 92, 246, 0.08)",
            border: statusMessage.type === "success" 
              ? "1px solid rgba(16, 185, 129, 0.3)" 
              : statusMessage.type === "error" 
              ? "1px solid rgba(244, 63, 94, 0.3)" 
              : "1px solid rgba(139, 92, 246, 0.3)",
            color: statusMessage.type === "success" 
              ? "#10b981" 
              : statusMessage.type === "error" 
              ? "#f43f5e" 
              : "var(--purple-light)"
          }}>
            {statusMessage.text}
          </div>
        )}

        <button 
          onClick={handleSavePrompt}
          disabled={loading || !editedDescription.trim()}
          style={{
            background: loading ? "var(--border-strong)" : "var(--purple)",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            padding: "10px 16px",
            fontSize: "12px",
            fontWeight: "600",
            cursor: loading ? "wait" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            transition: "all 0.2s ease"
          }}
        >
          {loading ? (
            <>
              <span className="spinner" style={{ width: "12px", height: "12px" }} />
              Regenerating Architecture...
            </>
          ) : (
            <>
              <Icon name="spark" size={14} />
              Apply & Regenerate
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// FLOATING AI ASSISTANT CHATBOT
// ----------------------------------------------------
function FloatingChatAssistant({ projectId, projectName, design, onUpdateDesign }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hi! I'm your ArchAI Assistant. You can ask me any questions about your project design, or request modifications to the architecture (e.g. 'Explain the database layout', 'How much does it cost?', 'Add a Redis cache')."
    }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSend = async (userMessage) => {
    if (!userMessage.trim() || loading) return;

    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role,
        content: m.content
      }));

      const response = await refineProject(projectId, userMessage, history, projectName);
      
      setMessages(prev => [...prev, { role: "assistant", content: response.ai_response }]);
      if (response.design) {
        onUpdateDesign(response.design);
      }
    } catch (err) {
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: "Sorry, I had trouble answering your request. Please check your Groq API key in Settings or try again." 
      }]);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    handleSend(inputValue);
    setInputValue("");
  };

  const handleSuggestion = (text) => {
    handleSend(text);
  };

  const handleReset = () => {
    if (window.confirm("Do you want to reset the chat history?")) {
      setMessages([
        {
          role: "assistant",
          content: "Chat history reset. How can I help you today?"
        }
      ]);
    }
  };

  const suggestions = [
    "Explain database schema",
    "Summarize monthly costs",
    "What is the recommended cloud?",
    "Check security compliance",
    "Add a Redis cache"
  ];

  return (
    <div className={`floating-chat-container ${isOpen ? "open" : ""}`}>
      {/* Mini FAB Button */}
      <button className="floating-chat-fab" onClick={() => setIsOpen(!isOpen)} title="Chat with AI Assistant">
        <Icon name={isOpen ? "close" : "message"} size={20} />
        {!isOpen && <span className="chat-badge-pulse" />}
      </button>

      {/* Slide-out Glassmorphic Chat Panel */}
      {isOpen && (
        <div className="floating-chat-panel">
          <div className="chat-panel-header">
            <div className="title-left">
              <Icon name="spark" size={15} />
              <h4>ArchAI Assistant</h4>
            </div>
            <div className="header-actions">
              <button className="reset-btn" onClick={handleReset} title="Reset chat history">
                <Icon name="history" size={13} />
              </button>
              <button className="close-panel-btn" onClick={() => setIsOpen(false)}>
                <Icon name="close" size={14} />
              </button>
            </div>
          </div>

          <div className="chat-panel-messages">
            {messages.map((m, idx) => (
              <div key={idx} className={`chat-bubble-wrapper ${m.role === "user" ? "user-wrapper" : "ai-wrapper"}`}>
                <div className="chat-bubble">
                  <p>{m.content}</p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="chat-bubble-wrapper ai-wrapper">
                <div className="chat-bubble loading-bubble">
                  <span className="spinner-dots"><span/><span/><span/></span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Suggestions Chips */}
          <div className="chat-panel-suggestions">
            {suggestions.map((text, idx) => (
              <button key={idx} className="suggestion-chip" onClick={() => handleSuggestion(text)} disabled={loading}>
                {text}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} className="chat-panel-input">
            <input 
              type="text" 
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask a question..." 
              disabled={loading}
            />
            <button type="submit" disabled={loading || !inputValue.trim()}>
              <Icon name="arrow" size={16} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function DesignSidebar({ design }) {
  return (
    <aside className="design-sidebar">
      <div className="analysis-score">
        <div className="big-ring" style={{ "--score": `${(design.analysis?.readiness_score || 100) * 3.6}deg` }}>
          <span>{design.analysis?.readiness_score || 100}%</span>
        </div>
        <div><span className="eyebrow">Brief quality</span><h3>Ready to design</h3><p>Strong detail across features and scale.</p></div>
      </div>
      <div className="side-section">
        <div className="side-title"><h4>Detected capabilities</h4><span>{(design.analysis?.detected_features || []).length}</span></div>
        <div className="capability-list">
          {(design.analysis?.detected_features || []).map((item) => <span key={item}><Icon name="check" size={12} /> {item}</span>)}
        </div>
      </div>
      <div className="side-section">
        <div className="side-title"><h4>Design priorities</h4></div>
        <ul className="priority-list">
          {(design.analysis?.priorities || []).slice(0, 4).map((item, index) => <li key={item}><b>{index + 1}</b>{item}</li>)}
        </ul>
      </div>
      <div className="cost-mini">
        <span>Estimated infrastructure</span>
        <strong>${design.cost?.monthly_total || 0}<small>/ month</small></strong>
        <div><i style={{ width: `${Math.min(100, ((design.cost?.monthly_total || 0) / (design.cost?.budget || 1)) * 100)}%` }} /></div>
        <p><Icon name="check" size={13} /> {design.cost?.status || "OK"} · ${design.cost?.budget || 0} target</p>
      </div>
    </aside>
  );
}

function RequirementsAnalysisView({ analysis }) {
  if (!analysis) return null;
  return (
    <section className="detail-view fade-in-up">
      <div className="section-heading">
        <div>
          <span className="eyebrow"><i className="live-dot" style={{background: 'var(--purple-light)'}}/> AI Prompt Extraction</span>
          <h2 style={{ backgroundImage: "linear-gradient(to right, var(--text-heading), #a5b4fc)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Requirement Analysis</h2>
          <p>Extracted project parameters and engineering constraints analyzed by AI model.</p>
        </div>
      </div>
      
      {/* Premium Stats Grid */}
      <div className="premium-stats-grid">
        <article className="glass-card premium-stat">
          <div className="stat-icon-wrapper" style={{ color: "var(--purple-light)", background: "rgba(139, 92, 246, 0.1)" }}>
            <Icon name="box" size={20} />
          </div>
          <div className="stat-content">
            <span>Project Type</span>
            <strong>{analysis.project_type || "SaaS"}</strong>
          </div>
        </article>
        <article className="glass-card premium-stat">
          <div className="stat-icon-wrapper" style={{ color: "var(--cyan)", background: "rgba(34, 211, 238, 0.1)" }}>
            <Icon name="users" size={20} />
          </div>
          <div className="stat-content">
            <span>Expected Users</span>
            <strong>{Number(analysis.expected_users || 0).toLocaleString()}</strong>
          </div>
        </article>
        <article className="glass-card premium-stat">
          <div className="stat-icon-wrapper" style={{ color: "var(--green)", background: "rgba(16, 185, 129, 0.1)" }}>
            <Icon name="dollar" size={20} />
          </div>
          <div className="stat-content">
            <span>Monthly Budget</span>
            <strong>${analysis.budget || 500}</strong>
          </div>
        </article>
        <article className="glass-card premium-stat">
          <div className="stat-icon-wrapper" style={{ color: "var(--orange)", background: "rgba(245, 158, 11, 0.1)" }}>
            <Icon name="globe" size={20} />
          </div>
          <div className="stat-content">
            <span>Primary Region</span>
            <strong>{analysis.region || "us-east-1"}</strong>
          </div>
        </article>
      </div>

      <div className="analysis-details-grid">
        {/* Core Cloud Requirements */}
        <div className="glass-card analysis-section">
          <h3 className="section-title gradient-purple">
            <Icon name="spark" size={18} /> Core Cloud Requirements
          </h3>
          <div className="premium-key-value">
            <div className="kv-row">
              <span className="kv-key">Availability</span>
              <span className="kv-value">{analysis.availability}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Real-time Needs</span>
              <span className="kv-value">{analysis.realtime}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Analytics Needs</span>
              <span className="kv-value">{analysis.analytics}</span>
            </div>
          </div>
        </div>

        {/* Security & Compliance */}
        <div className="glass-card analysis-section">
          <h3 className="section-title gradient-cyan">
            <Icon name="shield" size={18} /> Security & Compliance
          </h3>
          
          <h4 className="sub-heading">Security Controls</h4>
          <div className="premium-tag-cloud">
            {analysis.security && analysis.security.length > 0 ? (
              analysis.security.map((item) => (
                <span key={item} className="premium-tag">
                  🛡️ {item}
                </span>
              ))
            ) : (
              <span className="premium-tag empty">No special security requirements</span>
            )}
          </div>
          
          <h4 className="sub-heading" style={{ marginTop: "24px" }}>Compliance Standards</h4>
          <div className="premium-tag-cloud">
            {analysis.compliance && analysis.compliance.length > 0 ? (
              analysis.compliance.map((item) => (
                <span key={item} className="premium-tag compliance">
                  📋 {item}
                </span>
              ))
            ) : (
              <span className="premium-tag empty">Standard compliance</span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Overview({ design, selectedNode, setSelectedNode, projectId, projectName, onUpdateDesign, hideSandbox, form, setForm, onGenerate }) {
  return (
    <>
      <QualityStrip quality={design.quality || {scalability: 'A', reliability: 'A', security: 'A', cost_efficiency: 'A'}} />
      <div className="result-grid">
        <ArchitectureCanvas 
          nodes={design.architecture?.nodes || []} 
          connections={design.architecture?.connections || []}
          selectedNode={selectedNode}
          setSelectedNode={setSelectedNode}
          design={design}
          onUpdateDesign={onUpdateDesign}
          hideSandbox={hideSandbox}
        />
        <RefinementChat 
          projectId={projectId} 
          projectName={projectName} 
          onUpdateDesign={onUpdateDesign} 
          form={form}
          setForm={setForm}
          onGenerate={onGenerate}
        />
      </div>
      <section className="recommendations">
        <div className="section-heading"><div><span className="eyebrow">Architecture review</span><h2>Recommended next moves</h2></div><button className="secondary-button">Review all</button></div>
        <div className="recommendation-grid">
          {(design.recommendations || []).map((item, index) => (
            <article key={item.title}>
              <span className="recommendation-number">{String(index + 1).padStart(2, "0")}</span>
              <div><span className={`impact ${(item.impact || 'low').toLowerCase()}`}>{item.impact || 'Low'} impact</span><h3>{item.title}</h3><p>{item.detail}</p></div>
              <button><Icon name="arrow" size={17} /></button>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function SoftwareSpecsView({ software_architecture, database }) {
  if (!software_architecture) {
    return (
      <section className="detail-view fade-in-up" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', textAlign: 'center' }}>
        <div style={{ background: 'rgba(34, 211, 238, 0.05)', padding: '24px', borderRadius: '50%', marginBottom: '24px', border: '1px solid rgba(34, 211, 238, 0.1)' }}>
          <Icon name="grid" size={48} style={{ color: 'var(--cyan)' }} />
        </div>
        <h2 style={{ fontSize: '24px', marginBottom: '12px', color: 'var(--text-heading)' }}>Software Specs Not Generated</h2>
        <p style={{ color: 'var(--muted)', maxWidth: '400px', lineHeight: '1.6' }}>
          This legacy blueprint was generated without detailed software specifications. Please generate a new architecture blueprint to see full framework and language recommendations.
        </p>
      </section>
    );
  }
  return (
    <section className="detail-view fade-in-up">
      <div className="section-heading">
        <div>
          <span className="eyebrow"><i className="live-dot" style={{background: 'var(--cyan)'}}/> Architecture Specs</span>
          <h2 style={{ backgroundImage: "linear-gradient(to right, var(--text-heading), #67e8f9)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Software Design Specifications</h2>
          <p>End-to-end framework stack selection and database placement decisions.</p>
        </div>
      </div>
      
      <div className="premium-specs-grid">
        <article className="glass-card hover-lift">
          <header className="card-header">
            <span className="icon-wrapper" style={{ color: "var(--purple-light)", background: "rgba(139, 92, 246, 0.1)" }}>
              <Icon name="grid" size={20} />
            </span>
            <h3>System Pattern</h3>
          </header>
          <div className="big-spec-value gradient-purple">
            {software_architecture.style}
          </div>
          <p className="spec-description">
            The primary systemic organization pattern selected to best scale operations given the user volume constraints.
          </p>
        </article>
        
        <article className="glass-card hover-lift">
          <header className="card-header">
            <span className="icon-wrapper" style={{ color: "var(--cyan)", background: "rgba(34, 211, 238, 0.1)" }}>
              <Icon name="window" size={20} />
            </span>
            <h3>Frontend Specifications</h3>
          </header>
          <div className="spec-list">
            <div className="spec-item">
              <span className="spec-label">Framework</span>
              <strong className="spec-val">{software_architecture.frontend?.framework || "React"}</strong>
            </div>
            <div className="spec-item">
              <span className="spec-label">Hosting</span>
              <strong className="spec-val">{software_architecture.frontend?.hosting || "CDN"}</strong>
            </div>
            <div className="spec-item">
              <span className="spec-label">State</span>
              <strong className="spec-val">{software_architecture.frontend?.state_management || "Context API"}</strong>
            </div>
            <div className="spec-item">
              <span className="spec-label">Styling</span>
              <strong className="spec-val">{software_architecture.frontend?.style_library || "Tailwind CSS"}</strong>
            </div>
          </div>
        </article>
        
        <article className="glass-card hover-lift">
          <header className="card-header">
            <span className="icon-wrapper" style={{ color: "var(--green)", background: "rgba(16, 185, 129, 0.1)" }}>
              <Icon name="code" size={20} />
            </span>
            <h3>Backend Specifications</h3>
          </header>
          <div className="spec-list">
            <div className="spec-item">
              <span className="spec-label">Framework</span>
              <strong className="spec-val">{software_architecture.backend?.framework || "FastAPI"}</strong>
            </div>
            <div className="spec-item">
              <span className="spec-label">Language</span>
              <strong className="spec-val">{software_architecture.backend?.language || "Python"}</strong>
            </div>
            <div className="spec-item">
              <span className="spec-label">Runtime</span>
              <strong className="spec-val">{software_architecture.backend?.runtime || "Docker"}</strong>
            </div>
            <div className="spec-item">
              <span className="spec-label">Gateway</span>
              <strong className="spec-val">{software_architecture.backend?.gateway || "API Gateway"}</strong>
            </div>
          </div>
        </article>
      </div>

      {database && database.justification && (
        <div style={{ marginTop: "24px", padding: "20px", background: "rgba(124, 58, 237, 0.05)", border: "1px solid rgba(124, 58, 237, 0.2)", borderRadius: "8px" }}>
          <header style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
            <span style={{ color: "var(--purple-light)" }}><Icon name="database" size={18} /></span>
            <strong style={{ fontSize: "14px" }}>Database Selection Justification ({database.engine})</strong>
          </header>
          <p style={{ fontSize: "13px", color: "var(--foreground)", lineHeight: "1.6", margin: 0 }}>
            {database.justification}
          </p>
        </div>
      )}
    </section>
  );
}

function DeploymentView({ deployment_architecture }) {
  if (!deployment_architecture) return null;
  return (
    <section className="detail-view" style={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "12px", padding: "24px" }}>
      <div className="section-heading" style={{ borderBottom: "1px solid var(--line)", paddingBottom: "16px", marginBottom: "24px" }}>
        <span className="eyebrow" style={{ color: "var(--purple-purple)", fontSize: "11px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px" }}>Deployment Infrastructure</span>
        <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#ecedf3", margin: "4px 0 8px 0" }}>VPC Network Subnets & Delivery Pipeline</h2>
        <p style={{ color: "var(--muted)", fontSize: "13px", margin: 0 }}>Security isolation boundaries and automated CI/CD lifecycle stages.</p>
      </div>

      {/* CI/CD section */}
      <div style={{ marginBottom: "32px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h3 style={{ fontSize: "12px", fontWeight: "600", color: "#a9b1d6", textTransform: "uppercase", letterSpacing: "1px", margin: 0 }}>
            Automated Delivery Pipeline
          </h3>
          {/* Tooling badges */}
          <div style={{ display: "flex", gap: "8px" }}>
            {deployment_architecture.ci_cd?.map((tool, idx) => (
              <span key={idx} style={{ fontSize: "10px", padding: "3px 8px", background: "rgba(139, 92, 246, 0.08)", border: "1px solid rgba(139, 92, 246, 0.2)", borderRadius: "4px", color: "#a78bfa" }}>
                {tool}
              </span>
            ))}
          </div>
        </div>

        {/* Interactive horizontal pipeline steps */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", position: "relative" }}>
          {deployment_architecture.stages?.map((stage, idx) => (
            <div key={idx} className="pipeline-step-card" style={{ 
              background: "rgba(10, 15, 30, 0.4)", 
              border: "1px solid var(--line)", 
              borderRadius: "8px", 
              padding: "16px",
              position: "relative",
              overflow: "hidden"
            }}>
              {/* Highlight top line */}
              <div style={{ 
                height: "3px", 
                position: "absolute", 
                top: 0, 
                left: 0, 
                right: 0, 
                background: idx === 0 ? "linear-gradient(90deg, #3b82f6, #60a5fa)" : 
                            idx === 1 ? "linear-gradient(90deg, #8b5cf6, #a78bfa)" :
                            idx === 2 ? "linear-gradient(90deg, #f59e0b, #fbbf24)" :
                            "linear-gradient(90deg, #10b981, #34d399)"
              }}></div>
              
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                <span style={{ 
                  display: "inline-flex", 
                  alignItems: "center", 
                  justifyContent: "center", 
                  width: "22px", 
                  height: "22px", 
                  borderRadius: "50%", 
                  background: "rgba(255, 255, 255, 0.05)", 
                  color: "#ecedf3", 
                  fontSize: "11px", 
                  fontWeight: "700",
                  border: "1px solid var(--line)"
                }}>{idx + 1}</span>
                <strong style={{ fontSize: "13px", color: "#ecedf3" }}>{stage.name}</strong>
              </div>
              <p style={{ fontSize: "12px", color: "var(--muted)", lineHeight: "1.45", margin: 0 }}>{stage.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Network isolation diagram section */}
      <div>
        <h3 style={{ fontSize: "12px", fontWeight: "600", color: "#a9b1d6", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "16px" }}>
          VPC Network isolation (Security Boundaries)
        </h3>

        {/* VPC Canvas container */}
        <div style={{ 
          background: "#080c14", 
          backgroundImage: "radial-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px)", 
          backgroundSize: "16px 16px",
          border: "1px solid var(--line)", 
          borderRadius: "12px", 
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "24px",
          position: "relative"
        }}>
          {/* Internet Gateway (IGW) / Public Entrance Indicator */}
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", flexDirection: "column", gap: "6px" }}>
            <div style={{ 
              display: "flex", 
              alignItems: "center", 
              gap: "8px", 
              padding: "6px 12px", 
              background: "rgba(59, 130, 246, 0.08)", 
              border: "1px solid rgba(59, 130, 246, 0.3)", 
              borderRadius: "20px",
              color: "#60a5fa",
              fontSize: "11px",
              fontWeight: "600"
            }}>
              <Icon name="radio" size={13} />
              Internet Gateway (IGW) Ingress
            </div>
            {/* Visual Dotted Connection Downward */}
            <div style={{ width: "2px", height: "20px", borderLeft: "2px dotted rgba(59, 130, 246, 0.4)" }}></div>
          </div>

          {/* VPC Boundary Frame */}
          <div style={{ 
            border: "1px dashed rgba(255, 255, 255, 0.15)", 
            borderRadius: "8px", 
            padding: "20px",
            background: "rgba(255, 255, 255, 0.01)",
            position: "relative"
          }}>
            <span style={{ 
              position: "absolute", 
              top: "-9px", 
              left: "15px", 
              fontSize: "10px", 
              fontWeight: "700", 
              color: "rgba(255,255,255,0.4)", 
              background: "#080c14", 
              padding: "0 8px",
              textTransform: "uppercase"
            }}>Virtual Private Cloud (VPC) Ingress Boundary</span>

            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {/* 1. Public Subnet */}
              <div className="subnet-tier" style={{ 
                background: "rgba(239, 68, 68, 0.01)", 
                border: "1px solid rgba(239, 68, 68, 0.2)", 
                borderRadius: "8px", 
                padding: "16px",
                position: "relative"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", borderBottom: "1px solid rgba(239, 68, 68, 0.1)", paddingBottom: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#ef4444" }}></span>
                    <strong style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.5px", color: "#f87171" }}>Public Subnet (DMZ Zone)</strong>
                  </div>
                  <span style={{ fontSize: "9px", color: "rgba(239, 68, 68, 0.6)", fontFamily: "monospace" }}>CIDR: 10.0.1.0/24 & 10.0.2.0/24</span>
                </div>
                
                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                  {deployment_architecture.boundaries?.public_subnet?.map(service => (
                    <div key={service} style={{ 
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "12px", 
                      padding: "6px 12px", 
                      background: "rgba(239, 68, 68, 0.06)", 
                      border: "1px solid rgba(239, 68, 68, 0.15)", 
                      borderRadius: "6px", 
                      color: "#f87171"
                    }}>
                      <Icon name="shield" size={12} />
                      <strong>{service}</strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dotted link between Public and Private */}
              <div style={{ display: "flex", justifyContent: "center", margin: "-10px 0" }}>
                <div style={{ width: "2px", height: "15px", borderLeft: "2px dotted rgba(139, 92, 246, 0.4)" }}></div>
              </div>

              {/* 2. Private Subnet */}
              <div className="subnet-tier" style={{ 
                background: "rgba(139, 92, 246, 0.01)", 
                border: "1px solid rgba(139, 92, 246, 0.2)", 
                borderRadius: "8px", 
                padding: "16px",
                position: "relative"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", borderBottom: "1px solid rgba(139, 92, 246, 0.1)", paddingBottom: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#8b5cf6" }}></span>
                    <strong style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.5px", color: "#a78bfa" }}>Private Subnet (Application Compute Tier)</strong>
                  </div>
                  <span style={{ fontSize: "9px", color: "rgba(139, 92, 246, 0.6)", fontFamily: "monospace" }}>CIDR: 10.0.11.0/24 & 10.0.12.0/24</span>
                </div>
                
                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                  {deployment_architecture.boundaries?.private_subnet?.map(service => (
                    <div key={service} style={{ 
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "12px", 
                      padding: "6px 12px", 
                      background: "rgba(139, 92, 246, 0.06)", 
                      border: "1px solid rgba(139, 92, 246, 0.15)", 
                      borderRadius: "6px", 
                      color: "#a78bfa"
                    }}>
                      <Icon name="code" size={12} />
                      <strong>{service}</strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dotted link between Private and Isolated */}
              <div style={{ display: "flex", justifyContent: "center", margin: "-10px 0" }}>
                <div style={{ width: "2px", height: "15px", borderLeft: "2px dotted rgba(34, 197, 94, 0.4)" }}></div>
              </div>

              {/* 3. Isolated Subnet */}
              <div className="subnet-tier" style={{ 
                background: "rgba(34, 197, 94, 0.01)", 
                border: "1px solid rgba(34, 197, 94, 0.2)", 
                borderRadius: "8px", 
                padding: "16px",
                position: "relative"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", borderBottom: "1px solid rgba(34, 197, 94, 0.1)", paddingBottom: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#22c55e" }}></span>
                    <strong style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.5px", color: "#4ade80" }}>Isolated Subnet (Persistent Data Tier)</strong>
                  </div>
                  <span style={{ fontSize: "9px", color: "rgba(34, 197, 94, 0.6)", fontFamily: "monospace" }}>CIDR: Fully Private / Non-routing</span>
                </div>
                
                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                  {deployment_architecture.boundaries?.isolated_subnet?.map(service => (
                    <div key={service} style={{ 
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "12px", 
                      padding: "6px 12px", 
                      background: "rgba(34, 197, 94, 0.06)", 
                      border: "1px solid rgba(34, 197, 94, 0.15)", 
                      borderRadius: "6px", 
                      color: "#4ade80"
                    }}>
                      <Icon name="database" size={12} />
                      <strong>{service}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}

function RoadmapView({ development_roadmap, estimated_development_time }) {
  if (!development_roadmap) {
    return (
      <section className="detail-view fade-in-up" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', textAlign: 'center' }}>
        <div style={{ background: 'rgba(251, 113, 133, 0.05)', padding: '24px', borderRadius: '50%', marginBottom: '24px', border: '1px solid rgba(251, 113, 133, 0.1)' }}>
          <Icon name="check" size={48} style={{ color: 'var(--orange)' }} />
        </div>
        <h2 style={{ fontSize: '24px', marginBottom: '12px', color: 'var(--text-heading)' }}>Agile Roadmap Not Generated</h2>
        <p style={{ color: 'var(--muted)', maxWidth: '400px', lineHeight: '1.6' }}>
          This legacy blueprint does not include a phased implementation roadmap. Generate a new project to unlock structured weekly sprints and tasks.
        </p>
      </section>
    );
  }
  return (
    <section className="detail-view fade-in-up">
      <div className="section-heading" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <span className="eyebrow"><i className="live-dot" style={{background: 'var(--orange)'}}/> Agile Planning</span>
          <h2 style={{ backgroundImage: "linear-gradient(to right, var(--text-heading), #fcd34d)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Development Roadmap</h2>
          <p>Structured execution phases prioritized by business value and technical dependency.</p>
        </div>
        {estimated_development_time && (
          <div className="glass-card" style={{ padding: "12px 20px", background: "rgba(251, 191, 36, 0.05)", border: "1px solid rgba(251, 191, 36, 0.2)", borderRadius: "8px", textAlign: "right" }}>
            <span style={{ display: "block", fontSize: "10px", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "4px" }}>Estimated Effort</span>
            <strong style={{ color: "#fbbf24", fontSize: "14px" }}>{estimated_development_time}</strong>
          </div>
        )}
      </div>

      <div className="premium-roadmap">
        <div className="roadmap-timeline-vertical">
          {development_roadmap.sprints?.map((sprint, idx) => (
            <div key={idx} className={`sprint-card glass-card hover-lift ${sprint.status}`} style={{ position: "relative" }}>
              <div className={`roadmap-node ${sprint.status}`} />
              
              <header className="sprint-header">
                <h3 className="gradient-orange">
                  {sprint.phase}
                </h3>
                <span className={`sprint-status-pill premium-pill ${sprint.status}`}>
                  {sprint.status === "active" ? "In Progress" : "Backlog"}
                </span>
              </header>
              
              <ul className="sprint-tasks-list">
                {sprint.tasks?.map((task, tIdx) => (
                  <li key={tIdx}>
                    <span className="task-bullet">
                      <Icon name={sprint.status === "active" ? "spark" : "check"} size={13} />
                    </span>
                    <span>{task}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FolderStructureView({ folder_structure }) {
  if (!folder_structure) return null;
  return (
    <section className="detail-view fade-in-up">
      <div className="section-heading">
        <div>
          <span className="eyebrow"><i className="live-dot" /> Repository Layout</span>
          <h2 style={{ backgroundImage: "linear-gradient(to right, var(--text-heading), #a5b4fc)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Production Folder Structure</h2>
          <p>Organized modular structure for scalable development.</p>
        </div>
      </div>
      <div className="vscode-explorer">
        {folder_structure.tree?.map((path, idx) => {
          const depth = (path.match(/\//g) || []).length;
          const isFolder = path.endsWith('/');
          const name = path.split('/').filter(Boolean).pop() + (isFolder ? '/' : '');
          
          return (
            <div key={idx} className="explorer-row" style={{ paddingLeft: `${depth * 15 + 20}px`, '--indent': depth }}>
              <div className="explorer-icon">
                {isFolder ? <Icon name="folder" size={14} /> : <Icon name="file" size={14} />}
              </div>
              <span className={`explorer-text ${isFolder ? 'folder' : 'file'}`}>
                {name}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function AuthFlowView({ authentication_flow }) {
  if (!authentication_flow) return null;
  return (
    <section className="detail-view fade-in-up">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Security Model</span>
          <h2>Authentication Flow</h2>
          <p>Identity and access management strategy.</p>
        </div>
      </div>
      <div className="glass-card" style={{ padding: "24px", color: "var(--text-primary)", fontSize: "15px", lineHeight: "1.8", borderLeft: "4px solid #34d399", display: "flex", flexDirection: "column", gap: "12px" }}>
        {authentication_flow.split('\\n').map((line, idx) => {
          const parts = line.split(/(\*\*.*?\*\*)/).map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={i} style={{ color: "var(--text-heading)", display: "inline-block", marginRight: "4px" }}>{part.slice(2, -2)}</strong>;
            }
            return part;
          });
          return (
            <div key={idx} style={{ background: "rgba(255,255,255,0.02)", padding: "12px 16px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
              {parts}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function McpIntegrationView({ mcp_logs }) {
  if (!mcp_logs) return null;
  return (
    <section className="detail-view fade-in-up">
      <div className="section-heading">
        <div>
          <span className="eyebrow"><i className="live-dot" style={{ background: '#3b82f6' }}/> Orchestration</span>
          <h2>MCP Agent Logs</h2>
          <p>Live audit trail of AI tools invoked to generate this blueprint.</p>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {mcp_logs.map((log, idx) => (
          <div key={idx} className="glass-card hover-lift" style={{ padding: "16px", display: "flex", alignItems: "center", gap: "16px", border: "1px solid rgba(59, 130, 246, 0.2)" }}>
            <div style={{ background: "rgba(59, 130, 246, 0.1)", padding: "12px", borderRadius: "50%" }}>
              <Icon name="code" size={16} style={{ color: "#60a5fa" }} />
            </div>
            <div>
              <strong style={{ display: "block", color: "#93c5fd", fontSize: "12px", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "4px" }}>Tool: {log.tool}</strong>
              <span style={{ color: "var(--text-primary)", fontSize: "14px" }}>{log.action}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function DatabaseView({ database }) {
  return (
    <section className="detail-view">
      <div className="section-heading">
        <div><span className="eyebrow">Generated data model</span><h2>{database.engine}</h2><p>A normalized starter schema with room for product-specific fields.</p></div>
        <button className="secondary-button"><Icon name="download" size={15} /> Export SQL</button>
      </div>
      <div className="schema-canvas">
        {database.tables.map((table, tableIndex) => (
          <article className="schema-table" key={table.name}>
            <header><div><Icon name="database" size={16} /><strong>{table.name}</strong></div><span>{table.fields.length} fields</span></header>
            {table.fields.map((field, fieldIndex) => (
              <div className="schema-field" key={field}><i className={fieldIndex === 0 ? "key" : ""} /> <code>{field}</code></div>
            ))}
            {tableIndex < database.tables.length - 1 && <span className="schema-link" />}
          </article>
        ))}
      </div>
    </section>
  );
}

function ApiView({ apis }) {
  return (
    <section className="detail-view">
      <div className="section-heading">
        <div><span className="eyebrow">Generated contract</span><h2>REST API surface</h2><p>Starter endpoints with authentication boundaries already called out.</p></div>
        <button className="secondary-button"><Icon name="download" size={15} /> OpenAPI JSON</button>
      </div>
      <div className="api-table">
        <div className="api-row api-header"><span>Method</span><span>Endpoint</span><span>Purpose</span><span>Access</span></div>
        {apis.map((api) => (
          <div className="api-row" key={`${api.method}-${api.path}`}>
            <span><b className={`method ${api.method.toLowerCase()}`}>{api.method}</b></span>
            <code>{api.path}</code>
            <span>{api.description}</span>
            <span className="auth-pill"><Icon name="shield" size={12} /> {api.auth}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function CostAnalysisView({ design }) {
  const cloudCosts = design.cloud_costs || {
    aws: { monthly_total: 250, breakdown: [] },
    azure: { monthly_total: 270, breakdown: [] },
    gcp: { monthly_total: 230, breakdown: [] }
  };

  const totals = [
    { provider: "AWS", total: cloudCosts.aws.monthly_total, color: "#f97316" },
    { provider: "Azure", total: cloudCosts.azure.monthly_total, color: "#3b82f6" },
    { provider: "GCP", total: cloudCosts.gcp.monthly_total, color: "#10b981" }
  ];

  const maxTotal = Math.max(...totals.map(t => t.total), 1);

  return (
    <section className="detail-view cost-view">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Cost Analysis</span>
          <h2>Multi-Cloud Cost Comparison</h2>
          <p>Directional monthly cost estimations evaluated side-by-side.</p>
        </div>
      </div>

      <div className="cost-layout" style={{ display: "grid", gridTemplateColumns: "1.2fr 1.8fr", gap: "24px" }}>
        <div className="cost-hero" style={{ padding: "20px" }}>
          <h3 style={{ marginBottom: "16px", color: "var(--text-heading)" }}>Monthly Estimate Summary</h3>
          {totals.map((t) => (
            <div key={t.provider} style={{ marginBottom: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <strong>{t.provider}</strong>
                <span style={{ color: t.color }}>${t.total} / mo</span>
              </div>
              <div className="budget-track" style={{ background: "rgba(255,255,255,0.05)" }}>
                <i style={{ width: `${(t.total / maxTotal) * 100}%`, backgroundColor: t.color }} />
              </div>
            </div>
          ))}

          {/* Side-by-Side Cost Chart Visualization */}
          <div style={{ marginTop: "24px", padding: "16px", background: "rgba(255,255,255,0.02)", borderRadius: "8px", border: "1px solid var(--line)" }}>
            <h4 style={{ fontSize: "11px", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "16px", textAlign: "center", fontWeight: "600" }}>Monthly Price Comparison Chart</h4>
            <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", height: "140px", paddingBottom: "10px", borderBottom: "1px solid var(--line)" }}>
              {/* AWS Bar */}
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "60px" }}>
                <div style={{ color: "#f97316", fontSize: "11px", fontWeight: "bold", marginBottom: "4px" }}>${cloudCosts.aws.monthly_total}</div>
                <div style={{ width: "24px", height: `${(cloudCosts.aws.monthly_total / Math.max(cloudCosts.aws.monthly_total, cloudCosts.azure.monthly_total, cloudCosts.gcp.monthly_total, 1)) * 100}px`, background: "linear-gradient(to top, #f97316 0%, #ffedd5 100%)", borderRadius: "4px 4px 0 0", boxShadow: "0 2px 8px rgba(249,115,22,0.3)" }} />
                <span style={{ fontSize: "10px", color: "var(--muted)", marginTop: "6px" }}>AWS</span>
              </div>
              {/* Azure Bar */}
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "60px" }}>
                <div style={{ color: "#3b82f6", fontSize: "11px", fontWeight: "bold", marginBottom: "4px" }}>${cloudCosts.azure.monthly_total}</div>
                <div style={{ width: "24px", height: `${(cloudCosts.azure.monthly_total / Math.max(cloudCosts.aws.monthly_total, cloudCosts.azure.monthly_total, cloudCosts.gcp.monthly_total, 1)) * 100}px`, background: "linear-gradient(to top, #3b82f6 0%, #dbeafe 100%)", borderRadius: "4px 4px 0 0", boxShadow: "0 2px 8px rgba(59,130,246,0.3)" }} />
                <span style={{ fontSize: "10px", color: "var(--muted)", marginTop: "6px" }}>Azure</span>
              </div>
              {/* GCP Bar */}
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "60px" }}>
                <div style={{ color: "#10b981", fontSize: "11px", fontWeight: "bold", marginBottom: "4px" }}>${cloudCosts.gcp.monthly_total}</div>
                <div style={{ width: "24px", height: `${(cloudCosts.gcp.monthly_total / Math.max(cloudCosts.aws.monthly_total, cloudCosts.azure.monthly_total, cloudCosts.gcp.monthly_total, 1)) * 100}px`, background: "linear-gradient(to top, #10b981 0%, #d1fae5 100%)", borderRadius: "4px 4px 0 0", boxShadow: "0 2px 8px rgba(16,185,129,0.3)" }} />
                <span style={{ fontSize: "10px", color: "var(--muted)", marginTop: "6px" }}>GCP</span>
              </div>
            </div>
          </div>

          <div className="saving-note" style={{ marginTop: "24px" }}>
            <Icon name="spark" size={17} />
            <p>
              <strong>Cost Optimizer Tip:</strong>
              <span>GCP generally offers the lowest serverless compute starting costs, while AWS and Azure provide massive enterprise commits.</span>
            </p>
          </div>
        </div>

        <div className="cost-breakdown" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px" }}>
          {Object.entries(cloudCosts).map(([name, cloud]) => (
            <div key={name} style={{ background: "var(--panel-2)", padding: "16px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.05)" }}>
              <h3 style={{ textTransform: "uppercase", color: "#c084fc", fontSize: "14px", borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: "8px", marginBottom: "12px" }}>
                {name} Resources
              </h3>
              {cloud.breakdown?.map((item) => (
                <div key={item.service} style={{ fontSize: "12px", display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                  <span style={{ color: "rgba(255,255,255,0.6)" }}>{item.service}</span>
                  <strong>${item.monthly}</strong>
                </div>
              ))}
              <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", marginTop: "12px", paddingTop: "8px", display: "flex", justifycontent: "space-between", fontSize: "13px" }}>
                <strong>Total</strong>
                <strong style={{ color: "#34d399" }}>${cloud.monthly_total}/mo</strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CloudComparisonView({ design }) {
  const comparison = design.cloud_comparison || {
    aws: { cost: 8, security: 9, scalability: 9, availability: 9 },
    azure: { cost: 7, security: 9, scalability: 9, availability: 9 },
    gcp: { cost: 10, security: 9, scalability: 9, availability: 9 }
  };
  const recommendation = design.recommended_cloud || {
    recommended_cloud: "AWS",
    best_cost: "GCP",
    best_enterprise: "Azure",
    reason: ["High-speed network and mature content delivery paths."]
  };
  const architectures = design.cloud_architectures || {};

  const fallbackServiceMapping = {
    Experience: {
      aws: "Static Web Site (React + CloudFront)",
      azure: "Static Web Apps (Azure Static Apps)",
      gcp: "Storage Bucket Web Hosting"
    },
    Edge: {
      aws: "Amazon API Gateway",
      azure: "Azure API Management",
      gcp: "Google Cloud API Gateway"
    },
    Compute: {
      aws: "Core Serverless (AWS Lambda)",
      azure: "Event Compute (Azure Functions)",
      gcp: "Serverless Compute (Cloud Functions)"
    },
    Data: {
      aws: "Operational database (RDS PostgreSQL)",
      azure: "Managed Database (Azure SQL)",
      gcp: "Secure DB (Cloud SQL)"
    },
    Operations: {
      aws: "Telemetry (CloudWatch Logs)",
      azure: "Observability (Azure Monitor)",
      gcp: "Insight Telemetry (Cloud Logging)"
    }
  };

  // Extract key services dynamically from cloud_architectures nodes
  const getServiceByCategory = (providerKey, categoryName) => {
    const nodes = architectures[providerKey.toLowerCase()]?.nodes || [];
    const found = nodes.find(n => n.category === categoryName);
    if (found) {
      return `${found.label} (${found.service})`;
    }
    const fallbackVal = fallbackServiceMapping[categoryName]?.[providerKey.toLowerCase()];
    return fallbackVal || "N/A";
  };

  const categoriesToCompare = ["Experience", "Edge", "Compute", "Data", "Operations"];

  return (
    <section className="detail-view">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Cloud Comparison</span>
          <h2>Provider Capability Scorecard</h2>
          <p>Relative ratings (1-10) for critical parameters customized to project requirements.</p>
        </div>
      </div>

      {/* 1. Scorecards Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px", marginBottom: "32px" }}>
        {Object.entries(comparison).map(([provider, scores]) => {
          const providerColors = {
            aws: { primary: "#f97316", bg: "rgba(249, 115, 22, 0.05)", border: "rgba(249, 115, 22, 0.2)" },
            azure: { primary: "#3b82f6", bg: "rgba(59, 130, 246, 0.05)", border: "rgba(59, 130, 246, 0.2)" },
            gcp: { primary: "#10b981", bg: "rgba(16, 185, 129, 0.05)", border: "rgba(16, 185, 129, 0.2)" }
          };
          const colors = providerColors[provider.toLowerCase()] || { primary: "#8b5cf6", bg: "rgba(139, 92, 246, 0.05)", border: "rgba(139, 92, 246, 0.2)" };

          return (
            <div key={provider} style={{
              background: colors.bg,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 4px 20px rgba(0,0,0,0.15)"
            }}>
              <h3 style={{ textTransform: "uppercase", color: colors.primary, fontSize: "18px", marginBottom: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>{provider}</span>
                <span style={{ fontSize: "11px", padding: "4px 8px", background: "rgba(255,255,255,0.05)", borderRadius: "4px", color: "var(--muted)" }}>
                  Avg: {((scores.cost + scores.security + scores.scalability + scores.availability) / 4).toFixed(1)}/10
                </span>
              </h3>
              
              {/* Individual Score Metrics */}
              {Object.entries(scores).map(([metric, value]) => (
                <div key={metric} style={{ marginBottom: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", marginBottom: "4px" }}>
                    <span style={{ textTransform: "capitalize", color: "var(--muted)" }}>{metric}</span>
                    <strong style={{ color: "#fff" }}>{value}/10</strong>
                  </div>
                  <div style={{ height: "6px", background: "rgba(255,255,255,0.06)", borderRadius: "3px", overflow: "hidden" }}>
                    <div style={{
                      width: `${value * 10}%`,
                      height: "100%",
                      background: colors.primary,
                      borderRadius: "3px",
                      transition: "width 0.5s ease-out"
                    }} />
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* 2. Service Comparison Grid */}
      <div className="section-heading" style={{ marginTop: "32px", borderTop: "1px solid var(--line)", paddingTop: "32px" }}>
        <div>
          <span className="eyebrow">Service Comparison</span>
          <h2>Service Mapping Side-by-Side</h2>
          <p>See how the target layers translate dynamically between cloud providers.</p>
        </div>
      </div>

      <div className="api-table" style={{ marginTop: "20px" }}>
        <div className="api-row api-header" style={{ display: "grid", gridTemplateColumns: "150px 1fr 1fr 1fr", gap: "16px", padding: "12px 16px" }}>
          <span>Layer</span>
          <span style={{ color: "#f97316", fontWeight: "600" }}>AWS</span>
          <span style={{ color: "#3b82f6", fontWeight: "600" }}>Azure</span>
          <span style={{ color: "#10b981", fontWeight: "600" }}>GCP</span>
        </div>
        {categoriesToCompare.map((category) => (
          <div key={category} className="api-row" style={{ display: "grid", gridTemplateColumns: "150px 1fr 1fr 1fr", gap: "16px", padding: "14px 16px", borderBottom: "1px solid var(--line)", alignItems: "center" }}>
            <span style={{ fontWeight: "600", color: "#fff" }}>{category}</span>
            <span style={{ color: "rgba(255,255,255,0.8)", fontSize: "12px" }}>{getServiceByCategory("aws", category)}</span>
            <span style={{ color: "rgba(255,255,255,0.8)", fontSize: "12px" }}>{getServiceByCategory("azure", category)}</span>
            <span style={{ color: "rgba(255,255,255,0.8)", fontSize: "12px" }}>{getServiceByCategory("gcp", category)}</span>
          </div>
        ))}
      </div>

      {/* 3. Decision Badges */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px", marginTop: "32px" }} className="results-grid-two">
        <div style={{ padding: "20px", background: "rgba(16, 185, 129, 0.05)", border: "1px solid rgba(16, 185, 129, 0.2)", borderRadius: "12px" }}>
          <h4 style={{ color: "#34d399", fontSize: "15px", marginBottom: "8px" }}>💰 Best Budget Provider</h4>
          <strong style={{ fontSize: "18px", color: "#fff" }}>{recommendation.best_cost}</strong>
          <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.7)", marginTop: "6px" }}>Offers the lowest operational base rate compute, database indexes, and cache engines.</p>
        </div>
        <div style={{ padding: "20px", background: "rgba(59, 130, 246, 0.05)", border: "1px solid rgba(59, 130, 246, 0.2)", borderRadius: "12px" }}>
          <h4 style={{ color: "#60a5fa", fontSize: "15px", marginBottom: "8px" }}>🏢 Best Enterprise Fit</h4>
          <strong style={{ fontSize: "18px", color: "#fff" }}>{recommendation.best_enterprise}</strong>
          <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.7)", marginTop: "6px" }}>Matches enterprise SLA configurations, complex IAM policy compliance, and audit logging needs.</p>
        </div>
      </div>
    </section>
  );
}

function RecommendationView({ design }) {
  const recommendation = design.recommended_cloud || {};
  const provider = (recommendation.recommended_cloud || "AWS").toUpperCase();

  const providerThemes = {
    AWS: {
      name: "Amazon Web Services",
      primary: "#f97316",
      bg: "linear-gradient(135deg, rgba(249, 115, 22, 0.15) 0%, rgba(249, 115, 22, 0.02) 100%)",
      border: "rgba(249, 115, 22, 0.3)",
      badgeBg: "rgba(249, 115, 22, 0.1)",
      icon: "spark"
    },
    AZURE: {
      name: "Microsoft Azure",
      primary: "#3b82f6",
      bg: "linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(59, 130, 246, 0.02) 100%)",
      border: "rgba(59, 130, 246, 0.3)",
      badgeBg: "rgba(59, 130, 246, 0.1)",
      icon: "shield"
    },
    GCP: {
      name: "Google Cloud Platform",
      primary: "#10b981",
      bg: "linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(16, 185, 129, 0.02) 100%)",
      border: "rgba(16, 185, 129, 0.3)",
      badgeBg: "rgba(16, 185, 129, 0.1)",
      icon: "code"
    }
  };

  const theme = providerThemes[provider] || providerThemes.AWS;

  const nextSteps = [
    { title: "Bootstrap Infrastructure as Code", desc: "Initialize Terraform manifests or CloudFormation templates mapping the compute and data layers.", icon: "folder" },
    { title: "Configure Security Baselines", desc: "Define IAM roles, security groups, and attach WAF firewall rule groups to API gateways.", icon: "shield" },
    { title: "Define Database Backup & Retention", desc: "Schedule automated snapshots, multi-region database replications, and point-in-time recovery.", icon: "database" }
  ];

  return (
    <section className="detail-view">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Architectural decision</span>
          <h2>Platform Selection Blueprint</h2>
          <p>The optimal cloud fit based on budget, scaling limits, and compliance constraints.</p>
        </div>
      </div>

      {/* Hero Recommendation Card */}
      <div style={{
        padding: "32px",
        background: theme.bg,
        border: `1px solid ${theme.border}`,
        borderRadius: "16px",
        boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
        position: "relative",
        overflow: "hidden",
        marginBottom: "32px"
      }}>
        {/* Decorative background glow */}
        <div style={{
          position: "absolute",
          top: "-50px",
          right: "-50px",
          width: "200px",
          height: "200px",
          background: theme.primary,
          filter: "blur(80px)",
          opacity: 0.15,
          pointerEvents: "none"
        }} />

        <div style={{ display: "flex", gap: "6px", alignItems: "center", textTransform: "uppercase", fontSize: "11px", fontWeight: "600", letterSpacing: "1px", color: theme.primary, padding: "4px 10px", background: theme.badgeBg, width: "fit-content", borderRadius: "20px", marginBottom: "16px" }}>
          <Icon name={theme.icon} size={12} /> Recommended Platform
        </div>
        
        <h2 style={{ fontSize: "36px", margin: "0 0 8px 0", color: "#fff", fontWeight: "800", letterSpacing: "-0.5px" }}>{theme.name}</h2>
        <p style={{ color: "var(--muted)", fontSize: "14px", marginBottom: "24px", maxWidth: "600px" }}>
          Selected as the primary cloud provider matching the availability index, pricing optimization thresholds, and target regional compliance rules.
        </p>

        <h3 style={{ color: "var(--text-heading)", fontSize: "15px", marginBottom: "16px", borderBottom: "1px solid var(--line)", paddingBottom: "10px", fontWeight: "600" }}>Architectural Rationale</h3>
        <ul style={{ paddingLeft: "0", listStyle: "none", margin: 0 }}>
          {recommendation.reason?.map((r, idx) => (
            <li key={idx} style={{ display: "flex", gap: "16px", alignItems: "flex-start", marginBottom: "16px" }}>
              <span style={{
                background: theme.primary,
                color: "#fff",
                borderRadius: "50%",
                minWidth: "24px",
                height: "24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "12px",
                fontWeight: "bold",
                boxShadow: `0 2px 8px ${theme.primary}50`
              }}>
                {idx + 1}
              </span>
              <span style={{ color: "rgba(255,255,255,0.9)", fontSize: "14px", lineHeight: "1.6" }}>{r}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Platform Implementation Next Steps */}
      <div className="section-heading" style={{ marginTop: "40px" }}>
        <div>
          <span className="eyebrow">Implementation roadmap</span>
          <h2>Platform Implementation Next Moves</h2>
          <p>Critical tactical operations required to transition this layout into production.</p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}>
        {nextSteps.map((step, idx) => (
          <div key={idx} style={{
            background: "var(--panel)",
            border: "1px solid var(--line)",
            borderRadius: "12px",
            padding: "24px",
            transition: "transform 0.2s, border-color 0.2s"
          }} className="step-card">
            <div style={{
              width: "40px",
              height: "40px",
              background: "rgba(139, 92, 246, 0.1)",
              border: "1px solid rgba(139, 92, 246, 0.2)",
              borderRadius: "8px",
              display: "grid",
              placeItems: "center",
              color: "var(--purple-light)",
              marginBottom: "16px"
            }}>
              <Icon name={step.icon} size={20} />
            </div>
            <h4 style={{ color: "#fff", fontSize: "15px", fontWeight: "600", marginBottom: "8px" }}>{step.title}</h4>
            <p style={{ color: "var(--muted)", fontSize: "12px", lineHeight: "1.6" }}>{step.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function LatencySimulatorView({ design }) {
  const [selectedUserBase, setSelectedUserBase] = useState("na"); // na, eu, ap
  const [cdnEnabled, setCdnEnabled] = useState(true);
  const [animating, setAnimating] = useState(true);

  // Coordinates for SVG map (width=800, height=300)
  const locations = {
    hubs: {
      na: { name: "North America (New York)", x: 220, y: 150 },
      eu: { name: "Europe (London)", x: 420, y: 110 },
      ap: { name: "Asia-Pacific (Tokyo)", x: 680, y: 150 }
    },
    clouds: {
      aws: { name: "AWS (Virginia)", x: 250, y: 170, color: "#f97316" },
      azure: { name: "Azure (Ireland)", x: 400, y: 120, color: "#3b82f6" },
      gcp: { name: "GCP (Oregon)", x: 140, y: 140, color: "#10b981" }
    }
  };

  // Base ping values from user base to datacenter (offline simulation logic)
  const baseLatencies = {
    na: { aws: 25, azure: 85, gcp: 75 },
    eu: { aws: 85, azure: 20, gcp: 140 },
    ap: { aws: 160, azure: 220, gcp: 110 }
  };

  const calculateLatency = (hub, cloud) => {
    const raw = baseLatencies[hub][cloud];
    if (cdnEnabled) {
      return Math.round(raw * 0.35 + 10);
    }
    return raw;
  };

  const activeHub = locations.hubs[selectedUserBase];

  return (
    <section className="detail-view">
      <div className="section-heading">
        <div>
          <span className="eyebrow"><Icon name="radio" size={14} /> Interactive Simulation</span>
          <h2>Cloud Network Latency Simulator</h2>
          <p>Simulate packets traveling dynamically from global user bases to cloud regions. Toggle Edge caching to measure performance benefits.</p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: "20px", marginTop: "24px" }} className="latency-grid">
        {/* SVG Network Map */}
        <div style={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "12px", padding: "20px", position: "relative" }}>
          <div style={{ display: "flex", gap: "10px", marginBottom: "15px", alignItems: "center" }}>
            <span style={{ fontSize: "10px", fontWeight: "700", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>Select User Base:</span>
            {Object.entries(locations.hubs).map(([id, hub]) => (
              <button 
                key={id} 
                onClick={() => {
                  setSelectedUserBase(id);
                  setAnimating(false);
                  setTimeout(() => setAnimating(true), 20);
                }} 
                style={{ 
                  fontSize: "10px", 
                  padding: "4px 10px", 
                  borderRadius: "20px", 
                  border: selectedUserBase === id ? "1px solid var(--purple)" : "1px solid var(--line)", 
                  background: selectedUserBase === id ? "rgba(139, 92, 246, 0.15)" : "transparent",
                  color: selectedUserBase === id ? "var(--purple-light)" : "var(--muted)",
                  transition: "all 0.2s"
                }}
              >
                {hub.name.split(" ")[0]}
              </button>
            ))}
          </div>

          <div style={{ width: "100%", height: "300px", background: "#06080f", borderRadius: "10px", position: "relative", overflow: "hidden", border: "1px solid rgba(255,255,255,0.03)" }}>
            <svg width="100%" height="100%" viewBox="0 0 800 300" style={{ position: "absolute", left: 0, top: 0 }}>
              {/* Simplified global network mesh grid in background */}
              <path d="M 50,150 Q 200,100 400,150 T 750,150" fill="none" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />
              <path d="M 100,50 Q 300,150 500,50 T 700,250" fill="none" stroke="rgba(255,255,255,0.01)" strokeWidth="1" />

              {/* Network Hops Routing Lines */}
              {Object.entries(locations.clouds).map(([id, cloud]) => {
                const pathId = `path-${selectedUserBase}-${id}`;
                const controlX = (activeHub.x + cloud.x) / 2;
                const controlY = (activeHub.y + cloud.y) / 2 - 40;
                const pathD = `M ${activeHub.x},${activeHub.y} Q ${controlX},${controlY} ${cloud.x},${cloud.y}`;
                return (
                  <g key={id}>
                    {/* Background path line */}
                    <path 
                      d={pathD} 
                      fill="none" 
                      stroke={cloud.color} 
                      strokeWidth="2" 
                      strokeOpacity="0.15" 
                      strokeDasharray="4 4"
                    />
                    
                    {/* Animated pulsing packet */}
                    {animating && (
                      <circle r="4" fill={cloud.color} style={{ filter: `drop-shadow(0 0 4px ${cloud.color})` }}>
                        <animateMotion dur="1.5s" repeatCount="indefinite" path={pathD} />
                        <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.8;1" dur="1.5s" repeatCount="indefinite" />
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* User base node */}
              <g transform={`translate(${activeHub.x}, ${activeHub.y})`}>
                <circle r="16" fill="rgba(139, 92, 246, 0.12)" stroke="var(--purple-light)" strokeWidth="1.5" />
                <circle r="5" fill="var(--purple-light)" style={{ filter: "drop-shadow(0 0 6px var(--purple-light))" }} />
                <text y="-22" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold">User Base</text>
              </g>

              {/* Cloud Regions Pins */}
              {Object.entries(locations.clouds).map(([id, cloud]) => (
                <g key={id} transform={`translate(${cloud.x}, ${cloud.y})`}>
                  <circle r="12" fill="rgba(255,255,255,0.02)" stroke={cloud.color} strokeWidth="1.5" />
                  <circle r="4" fill={cloud.color} style={{ filter: `drop-shadow(0 0 4px ${cloud.color})` }} />
                  <text y="-18" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold">{id.toUpperCase()}</text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Latency Dashboard Sidebar */}
        <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
          {/* CDN Switcher */}
          <div style={{ padding: "15px", background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "10px" }}>
            <span style={{ display: "block", fontSize: "10px", fontWeight: "700", color: "var(--muted)", textTransform: "uppercase", marginBottom: "8px", letterSpacing: "0.5px" }}>Edge CDN Caching</span>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "12px", color: "#fff" }}>Enable Edge CDN</span>
              <button 
                onClick={() => setCdnEnabled(!cdnEnabled)}
                style={{
                  width: "40px",
                  height: "22px",
                  borderRadius: "11px",
                  background: cdnEnabled ? "var(--purple)" : "rgba(255,255,255,0.1)",
                  border: 0,
                  position: "relative",
                  transition: "background 0.2s",
                  cursor: "pointer"
                }}
              >
                <div style={{
                  width: "14px",
                  height: "14px",
                  borderRadius: "50%",
                  background: "#fff",
                  position: "absolute",
                  top: "4px",
                  left: cdnEnabled ? "22px" : "4px",
                  transition: "left 0.2s"
                }} />
              </button>
            </div>
            <p style={{ margin: "8px 0 0", fontSize: "9px", color: "var(--muted)", lineHeight: "1.4" }}>
              CDN caches static assets close to users, resolving requests instantly from edge nodes instead of origins.
            </p>
          </div>

          {/* Performance Comparison */}
          <div style={{ padding: "18px 15px", background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "10px" }}>
            <span style={{ display: "block", fontSize: "10px", fontWeight: "700", color: "var(--muted)", textTransform: "uppercase", marginBottom: "15px", letterSpacing: "0.5px" }}>RTT Latency comparison</span>
            {Object.entries(locations.clouds).map(([id, cloud]) => {
              const ping = calculateLatency(selectedUserBase, id);
              return (
                <div key={id} style={{ marginBottom: "16px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", marginBottom: "4px" }}>
                    <span style={{ color: "#fff", fontWeight: "600" }}>{id.toUpperCase()}</span>
                    <strong style={{ color: cloud.color }}>{ping} ms</strong>
                  </div>
                  <div style={{ height: "6px", background: "rgba(255,255,255,0.06)", borderRadius: "3px", overflow: "hidden" }}>
                    <div style={{
                      width: `${Math.min(100, (ping / 250) * 100)}%`,
                      height: "100%",
                      background: cloud.color,
                      borderRadius: "3px",
                      transition: "width 0.4s ease"
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function Results({ projectId, projectName, design: rawDesign, activeTab, setActiveTab, onExport, onUpdateDesign, form, setForm, onGenerate }) {
  const [selectedNode, setSelectedNode] = useState(null);

  const design = useMemo(() => {
    if (rawDesign && !rawDesign.cloud_architectures) {
      const fallback = getDynamicFallbackDesign({
        description: rawDesign.logical_architecture?.description || rawDesign.analysis?.summary || "",
        expected_users: rawDesign.analysis?.expected_users || 50000,
        availability: rawDesign.analysis?.availability || "High",
        monthly_budget: rawDesign.cost?.budget || 750,
        region: rawDesign.analysis?.region || "us-east-1",
        compliance: rawDesign.analysis?.compliance || [],
        preferred_stack: rawDesign.technology_stack?.frontend || "React + FastAPI"
      });
      return {
        ...rawDesign,
        cloud_architectures: fallback.cloud_architectures,
        cloud_costs: fallback.cloud_costs,
        cloud_comparison: fallback.cloud_comparison,
        recommended_cloud: fallback.recommended_cloud
      };
    }
    return rawDesign;
  }, [rawDesign]);

  const tabGroups = [
    {
      id: "group-app",
      label: "Phase 1: App Architecture",
      icon: "grid",
      tabs: [
        ["overview", "Logical Architecture"],
        ["requirements", "Requirements Brief"],
        ["software-specs", "Tech Stack Specs"],
        ["folder-structure", "Folder Structure"],
        ["auth-flow", "Authentication Flow"],
        ["database", "Database Schema"],
        ["apis", "API Endpoints"],
        ["roadmap", "Agile Roadmap"]
      ]
    },
    {
      id: "group-cloud",
      label: "Phase 2: Cloud Infrastructure",
      icon: "bolt",
      tabs: [
        ["aws-arch", "AWS Architecture"],
        ["azure-arch", "Azure Architecture"],
        ["gcp-arch", "GCP Architecture"],
        ["cost", "Cost Comparison"],
        ["recommendation", "Best Cloud Recommendation"],
        ["comparison", "Cloud Ratings"],
        ["latency", "Latency Simulator"],
        ["deployment", "Network Subnets"]
      ]
    },
    {
      id: "group-mcp",
      label: "Phase 3: MCP Integration",
      icon: "spark",
      tabs: [
        ["mcp-integration", "Agent Orchestration Logs"]
      ]
    }
  ];

  const activeGroup = tabGroups.find(g => g.tabs.some(t => t[0] === activeTab)) || tabGroups[0];

  const handleExportMd = () => {
    downloadExportFile(projectId, "md", "archai-system-design.md");
  };

  const handleExportTerraform = () => {
    let provider = (design.recommended_cloud?.recommended_cloud || "AWS").toLowerCase();
    if (activeTab === "aws-arch") {
      provider = "aws";
    } else if (activeTab === "azure-arch") {
      provider = "azure";
    } else if (activeTab === "gcp-arch") {
      provider = "gcp";
    }

    const nodes = (design.cloud_architectures && design.cloud_architectures[provider]?.nodes) || design.architecture?.nodes || [];
    
    let tfContent = `# -------------------------------------------------------------------\n`;
    tfContent += `# Generated by ArchAI Platform Selection Blueprint\n`;
    tfContent += `# Target Provider: ${provider.toUpperCase()}\n`;
    tfContent += `# Generated on: ${new Date().toISOString()}\n`;
    tfContent += `# -------------------------------------------------------------------\n\n`;

    if (provider === "azure") {
      tfContent += `provider "azurerm" {\n  features {}\n}\n\n`;
      tfContent += `resource "azurerm_resource_group" "rg" {\n  name     = "archai-resources"\n  location = "${design.analysis?.region || "East US"}"\n}\n\n`;
    } else if (provider === "gcp") {
      tfContent += `provider "google" {\n  project = "archai-project"\n  region  = "${design.analysis?.region || "us-central1"}"\n}\n\n`;
    } else {
      tfContent += `provider "aws" {\n  region = "${design.analysis?.region || "us-east-1"}"\n}\n\n`;
    }

    nodes.forEach((node) => {
      const category = node.category;
      const serviceLower = (node.service || "").toLowerCase();
      const nodeName = node.id.replace(/[^a-zA-Z0-9_]/g, "_");

      tfContent += `# Layer: ${category} | Role: ${node.label}\n`;
      
      if (provider === "azure") {
        if (category === "Compute") {
          tfContent += `resource "azurerm_container_app" "${nodeName}" {\n  name                         = "${nodeName}"\n  resource_group_name          = azurerm_resource_group.rg.name\n  container_app_environment_id = "environment-id"\n  template {\n    container {\n      name   = "app"\n      image  = "mcr.microsoft.com/azuredocs/aci-helloworld:latest"\n      cpu    = "0.25"\n      memory = "0.5Gi"\n    }\n  }\n}\n\n`;
        } else if (category === "Data" && serviceLower.includes("postgre")) {
          tfContent += `resource "azurerm_postgresql_flexible_server" "${nodeName}" {\n  name                   = "${nodeName}-server"\n  resource_group_name    = azurerm_resource_group.rg.name\n  location               = azurerm_resource_group.rg.location\n  version                = "13"\n  administrator_login    = "psqladmin"\n  administrator_password = "Password123!"\n  storage_mb             = 32768\n  sku_name               = "GP_Gen5_2"\n}\n\n`;
        } else if (category === "Data" && serviceLower.includes("cosmos")) {
          tfContent += `resource "azurerm_cosmosdb_account" "${nodeName}" {\n  name                = "${nodeName}-cosmos"\n  location            = azurerm_resource_group.rg.location\n  resource_group_name = azurerm_resource_group.rg.name\n  offer_type          = "Standard"\n  kind                = "GlobalDocumentDB"\n  consistency_policy {\n    consistency_level = "Session"\n  }\n  geo_location {\n    location          = azurerm_resource_group.rg.location\n    failover_priority = 0\n  }\n}\n\n`;
        } else if (serviceLower.includes("blob") || serviceLower.includes("storage")) {
          tfContent += `resource "azurerm_storage_account" "${nodeName}" {\n  name                     = "${nodeName}store"\n  resource_group_name      = azurerm_resource_group.rg.name\n  location                 = azurerm_resource_group.rg.location\n  account_tier             = "Standard"\n  account_replication_type = "LRS"\n}\n\n`;
        } else {
          tfContent += `# Default Generic Resource for ${node.label}\n`;
          tfContent += `resource "null_resource" "${nodeName}" {\n  triggers = {\n    service = "${node.service}"\n  }\n}\n\n`;
        }
      } else if (provider === "gcp") {
        if (category === "Compute") {
          tfContent += `resource "google_cloud_run_service" "${nodeName}" {\n  name     = "${nodeName}"\n  location = "${design.analysis?.region || "us-central1"}"\n  template {\n    spec {\n      containers {\n        image = "gcr.io/cloudrun/hello"\n      }\n    }\n  }\n}\n\n`;
        } else if (category === "Data" && serviceLower.includes("sql")) {
          tfContent += `resource "google_sql_database_instance" "${nodeName}" {\n  name             = "${nodeName}-db"\n  database_version = "POSTGRES_13"\n  settings {\n    tier = "db-f1-micro"\n  }\n}\n\n`;
        } else if (serviceLower.includes("bucket") || serviceLower.includes("storage")) {
          tfContent += `resource "google_storage_bucket" "${nodeName}" {\n  name     = "archai-bucket-${nodeName}"\n  location = "US"\n}\n\n`;
        } else {
          tfContent += `# Default Generic Resource for ${node.label}\n`;
          tfContent += `resource "google_project_service" "${nodeName}" {\n  service = "${nodeName}.googleapis.com"\n}\n\n`;
        }
      } else {
        if (category === "Compute" && serviceLower.includes("lambda")) {
          tfContent += `resource "aws_lambda_function" "${nodeName}" {\n  filename      = "lambda_function_payload.zip"\n  function_name = "${nodeName}_handler"\n  role          = "arn:aws:iam::123456789012:role/lambda_role"\n  handler       = "index.handler"\n  runtime       = "nodejs18.x"\n}\n\n`;
        } else if (category === "Compute" && serviceLower.includes("ecs")) {
          tfContent += `resource "aws_ecs_cluster" "${nodeName}_cluster" {\n  name = "${nodeName}-cluster"\n}\n\nresource "aws_ecs_task_definition" "${nodeName}_task" {\n  family                = "service"\n  container_definitions = jsonencode([\n    {\n      name      = "first"\n      image     = "service-first"\n      cpu       = 10\n      memory    = 512\n      essential = true\n    }\n  ])\n}\n\n`;
        } else if (category === "Data" && serviceLower.includes("dynamo")) {
          tfContent += `resource "aws_dynamodb_table" "${nodeName}" {\n  name           = "${nodeName}-metadata"\n  billing_mode   = "PAY_PER_REQUEST"\n  hash_key       = "UserId"\n  attribute {\n    name = "UserId"\n    type = "S"\n  }\n}\n\n`;
        } else if (category === "Data" && (serviceLower.includes("rds") || serviceLower.includes("aurora"))) {
          tfContent += `resource "aws_db_instance" "${nodeName}" {\n  allocated_storage   = 20\n  db_name             = "archai_db"\n  engine              = "postgres"\n  engine_version      = "13"\n  instance_class      = "db.t3.micro"\n  username            = "dbadmin"\n  password            = "Password123!"\n  skip_final_snapshot = true\n}\n\n`;
        } else if (serviceLower.includes("s3") || serviceLower.includes("bucket") || serviceLower.includes("storage")) {
          tfContent += `resource "aws_s3_bucket" "${nodeName}" {\n  bucket = "archai-bucket-${nodeName}"\n}\n\n`;
        } else {
          tfContent += `# Default Generic Resource for ${node.label}\n`;
          tfContent += `resource "aws_ssm_parameter" "${nodeName}" {\n  name  = "/archai/${nodeName}/service"\n  type  = "String"\n  value = "${node.service}"\n}\n\n`;
        }
      }
    });

    const blob = new Blob([tfContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `archai-${provider}-infrastructure.tf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="results">
      <div className="results-heading">
        <div><span className="eyebrow"><i className="live-dot" /> Blueprint generated</span><h2>Your system architecture</h2><p>{design.analysis?.summary || "Blueprint loaded."}</p></div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button className="secondary-button" onClick={handleExportMd}><Icon name="download" size={15} /> Export Markdown</button>
          <button className="secondary-button" onClick={handleExportTerraform} style={{ background: "rgba(139, 92, 246, 0.15)", border: "1px solid rgba(139, 92, 246, 0.3)", color: "var(--purple-light)" }}><Icon name="code" size={15} /> Export Terraform</button>
          <button className="secondary-button" onClick={onExport}><Icon name="download" size={15} /> Export PDF</button>
        </div>
      </div>
      
      <div className="category-tabs">
        {tabGroups.map((group) => {
          const isActive = group.id === activeGroup.id;
          return (
            <button
              key={group.id}
              className={`category-tab-btn ${isActive ? "active" : ""}`}
              onClick={() => setActiveTab(group.tabs[0][0])}
            >
              <Icon name={group.icon} size={15} />
              {group.label}
            </button>
          );
        })}
      </div>
      
      <div className="sub-tabs">
        {activeGroup.tabs.map(([id, label]) => (
          <button
            key={id}
            className={`sub-tab-btn ${activeTab === id ? "active" : ""}`}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {activeTab === "overview" && (
        <Overview 
          key="overview" 
          design={{ ...design, architecture: design.application_architecture || design.architecture }} 
          selectedNode={selectedNode} 
          setSelectedNode={setSelectedNode} 
          projectId={projectId} 
          projectName={projectName}
          onUpdateDesign={onUpdateDesign} 
          hideSandbox={true}
          form={form}
          setForm={setForm}
          onGenerate={onGenerate}
        />
      )}
      {activeTab === "requirements" && <RequirementsAnalysisView analysis={design.analysis} />}
      {activeTab === "aws-arch" && (
        <Overview 
          key="aws-arch"
          design={{ ...design, architecture: design.cloud_architectures?.aws || design.architecture }} 
          selectedNode={selectedNode} 
          setSelectedNode={setSelectedNode} 
          projectId={projectId} 
          projectName={projectName}
          onUpdateDesign={onUpdateDesign} 
          form={form}
          setForm={setForm}
          onGenerate={onGenerate}
        />
      )}
      {activeTab === "azure-arch" && (
        <Overview 
          key="azure-arch"
          design={{ ...design, architecture: design.cloud_architectures?.azure || design.architecture }} 
          selectedNode={selectedNode} 
          setSelectedNode={setSelectedNode} 
          projectId={projectId} 
          projectName={projectName}
          onUpdateDesign={onUpdateDesign} 
          form={form}
          setForm={setForm}
          onGenerate={onGenerate}
        />
      )}
      {activeTab === "gcp-arch" && (
        <Overview 
          key="gcp-arch"
          design={{ ...design, architecture: design.cloud_architectures?.gcp || design.architecture }} 
          selectedNode={selectedNode} 
          setSelectedNode={setSelectedNode} 
          projectId={projectId} 
          projectName={projectName}
          onUpdateDesign={onUpdateDesign} 
          form={form}
          setForm={setForm}
          onGenerate={onGenerate}
        />
      )}
      {activeTab === "software-specs" && <SoftwareSpecsView software_architecture={design.software_architecture} database={design.database} />}
      {activeTab === "folder-structure" && <FolderStructureView folder_structure={design.folder_structure} />}
      {activeTab === "auth-flow" && <AuthFlowView authentication_flow={design.authentication_flow} />}
      {activeTab === "database" && <DatabaseView database={design.database} />}
      {activeTab === "apis" && <ApiView apis={design.apis} />}
      {activeTab === "mcp-integration" && <McpIntegrationView mcp_logs={design.mcp_logs} />}
      {activeTab === "deployment" && <DeploymentView deployment_architecture={design.deployment_architecture} />}
      {activeTab === "cost" && <CostAnalysisView design={design} />}
      {activeTab === "comparison" && <CloudComparisonView design={design} />}
      {activeTab === "recommendation" && <RecommendationView design={design} />}
      {activeTab === "latency" && <LatencySimulatorView design={design} />}
      {activeTab === "roadmap" && <RoadmapView development_roadmap={design.development_roadmap} estimated_development_time={design.estimated_development_time} />}
    </section>
  );
}

function Workspace({ form, setForm, currentProject, setCurrentProject, design, setDesign, setProjects, onExport, activeNav }) {
  const [generating, setGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [error, setError] = useState(null);
  const [thinkingStep, setThinkingStep] = useState(-1);

  useEffect(() => {
    if (activeNav === "dashboard") {
      setActiveTab("overview");
    } else if (activeNav === "cloud-arch") {
      setActiveTab("overview");
    } else if (activeNav === "api-design") {
      setActiveTab("apis");
    } else if (activeNav === "db-models") {
      setActiveTab("database");
    } else if (activeNav === "security") {
      setActiveTab("overview");
    } else if (activeNav === "deployment") {
      setActiveTab("deployment");
    } else if (activeNav === "cost-estimator") {
      setActiveTab("cost");
    } else if (activeNav === "analytics") {
      setActiveTab("latency");
    } else if (activeNav === "workspace") {
      setActiveTab("overview");
    }
  }, [activeNav, design]);

  const steps = [
    "Understanding Product",
    "Analyzing Scale",
    "Selecting Database",
    "Choosing APIs",
    "Generating Architecture",
    "Cloud Recommendation",
    "Cost Analysis",
    "Security Analysis",
    "Deployment Strategy"
  ];

  const handleGenerate = async (overrideForm) => {
    setError(null);
    setGenerating(true);
    
    // Start thinking animation
    setThinkingStep(0);
    const stepInterval = setInterval(() => {
      setThinkingStep((prev) => {
        if (prev >= 8) {
          return 8;
        }
        return prev + 1;
      });
    }, 800);

    try {
      let project = currentProject;
      const targetForm = (overrideForm && overrideForm.description) ? overrideForm : form;
      if (!project || !project.id || project.id.startsWith("fallback-")) {
        project = await createProject({ name: "System Design " + new Date().toLocaleDateString(), description: targetForm.description.slice(0, 180) });
        setCurrentProject(project);
      }
      const result = await generateProject(project.id, targetForm, project.name);
      
      // Let the steps complete or jump to end
      clearInterval(stepInterval);
      setThinkingStep(8);
      await new Promise(r => setTimeout(r, 600)); // Let the user see the completed step
      
      setDesign(result);
      const updatedProject = { ...project, status: "Ready", design: result, description: targetForm.description };
      setCurrentProject(updatedProject);
      setProjects((current) => [
        updatedProject,
        ...current.filter((item) => item.id !== project.id)
      ]);
      setActiveTab("overview");
      return { success: true };
    } catch (err) {
      console.error(err);
      clearInterval(stepInterval);
      const errMsg = err.message || "Failed to generate architecture layout.";
      setError(errMsg);
      if (!design) {
        setDesign(null);
      }
      return { success: false, error: errMsg };
    } finally {
      setThinkingStep(-1);
      setGenerating(false);
    }
  };

  const handleUpdateDesign = (updatedDesign) => {
    setDesign(updatedDesign);
    if (currentProject) {
      setProjects((current) => current.map((p) => p.id === currentProject.id ? { ...p, design: updatedDesign } : p));
    }
  };

  return (
    <main className="main-content">
      {/* Stars/Glow backdrop on the prompt screen if design is empty */}
      {!design && (
        <>
          <div className="cosmic-glow-1" style={{ position: "absolute", width: "300px", height: "300px", background: "rgba(139, 92, 246, 0.12)", filter: "blur(80px)", borderRadius: "50%", left: "15%", top: "30%", pointerEvents: "none", zIndex: 0 }} />
          <div className="cosmic-glow-2" style={{ position: "absolute", width: "250px", height: "250px", background: "rgba(68, 212, 232, 0.08)", filter: "blur(80px)", borderRadius: "50%", right: "20%", bottom: "20%", pointerEvents: "none", zIndex: 0 }} />
        </>
      )}

      {/* AI Thinking Interface overlay */}
      {thinkingStep >= 0 && (
        <div className="thinking-modal-overlay" style={{
          position: "fixed",
          top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(3, 5, 12, 0.85)",
          backdropFilter: "blur(10px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999
        }}>
          <div className="thinking-card" style={{
            width: "580px",
            padding: "32px",
            background: "#0c0f1d",
            border: "1px solid rgba(139, 92, 246, 0.3)",
            borderRadius: "15px",
            boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
            textAlign: "center"
          }}>
            <h2 style={{ fontSize: "14px", color: "var(--purple-light)", textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: "24px", fontWeight: "700" }}>AI Thinking Interface</h2>
            
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "24px 10px",
              marginBottom: "32px"
            }}>
              {steps.map((step, idx) => {
                const isActive = idx === thinkingStep;
                const isDone = idx < thinkingStep;
                return (
                  <div key={step} style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "8px",
                    opacity: isActive || isDone ? 1 : 0.25,
                    transition: "opacity 0.3s ease"
                  }}>
                    <div style={{
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      background: isDone ? "#22c55e" : isActive ? "var(--purple)" : "rgba(255,255,255,0.05)",
                      border: "1px solid " + (isActive ? "var(--purple-light)" : "var(--line)"),
                      boxShadow: isActive ? "0 0 15px var(--purple)" : isDone ? "0 0 10px #22c55e" : "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: isDone || isActive ? "#fff" : "var(--muted)",
                      fontSize: "11px",
                      fontWeight: "700"
                    }}>
                      {isDone ? "✓" : idx + 1}
                    </div>
                    <span style={{ fontSize: "11px", color: isActive ? "#fff" : "var(--muted)", fontWeight: isActive ? "600" : "400" }}>{step}</span>
                  </div>
                );
              })}
            </div>
            
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: "12px", borderTop: "1px solid var(--line)", paddingTop: "16px" }}>
              <span className="spinner" style={{ display: "inline-block", width: "12px", height: "12px", border: "2px solid rgba(255,255,255,0.1)", borderTopColor: "var(--purple)", borderRadius: "50%", animation: "spin 1s linear infinite", marginRight: "8px", verticalAlign: "middle" }} />
              Live progress: <strong style={{ color: "var(--purple-light)" }}>{steps[thinkingStep]}...</strong>
            </div>
          </div>
        </div>
      )}

      {!design && (
        <section className="hero">
          <div>
            <span className="eyebrow"><span className="status-dot" /> AI design workspace</span>
            <h1>Turn a product idea into<br /><em>a production blueprint.</em></h1>
            <p>Describe what you are building. ArchAI maps the services, data model, APIs, and cloud costs in one connected design.</p>
          </div>
          <div className="hero-orbit">
            <div className="orbit-core"><Icon name="spark" size={28} /></div>
            <span className="orbit-node n1"><Icon name="database" size={16} /></span>
            <span className="orbit-node n2"><Icon name="shield" size={16} /></span>
            <span className="orbit-node n3"><Icon name="code" size={16} /></span>
          </div>
        </section>
      )}

      {/* Show workflow selector only if design is empty */}
      {!design && <Workflow />}

      {error && (
        <div className="error-alert-banner" style={{
          background: "rgba(239, 68, 68, 0.1)",
          border: "1px solid rgb(239, 68, 68)",
          borderRadius: "8px",
          padding: "1rem",
          color: "#ff8b8b",
          margin: "1rem auto 2rem",
          maxWidth: "760px",
          display: "flex",
          gap: "0.75rem",
          alignItems: "flex-start",
          fontSize: "13px",
          boxShadow: "0 4px 12px rgba(0,0,0,0.2)"
        }}>
          <span style={{ marginTop: "2px" }}><Icon name="shield" size={16} /></span>
          <div style={{ flex: 1 }}>
            <strong style={{ display: "block", marginBottom: "0.25rem", color: "#ff4b4b" }}>Validation Error</strong>
            {error}
          </div>
          <button onClick={() => setError(null)} style={{
            background: "none",
            border: "none",
            color: "var(--muted)",
            cursor: "pointer",
            padding: 0,
            fontSize: "11px",
            lineHeight: 1
          }}>Dismiss</button>
        </div>
      )}

      {!design && <RequirementsForm form={form} setForm={setForm} onGenerate={handleGenerate} generating={generating} />}
      
      {design && (
        <div id="results">
          <Results 
            projectId={currentProject?.id} 
            projectName={currentProject?.name}
            design={design} 
            activeTab={activeTab} 
            setActiveTab={setActiveTab} 
            onExport={onExport} 
            onUpdateDesign={handleUpdateDesign}
            form={form}
            setForm={setForm}
            onGenerate={handleGenerate}
          />
          <FloatingChatAssistant 
            projectId={currentProject?.id} 
            projectName={currentProject?.name}
            design={design} 
            onUpdateDesign={handleUpdateDesign} 
          />
        </div>
      )}
    </main>
  );
}

function ProjectsPage({ projects, onOpen, onNew, onDelete, onDeleteMultiple }) {
  const [selectedProjectIds, setSelectedProjectIds] = useState([]);

  useEffect(() => {
    setSelectedProjectIds(prev => prev.filter(id => projects.some(p => p.id === id)));
  }, [projects]);

  const handleSelectToggle = (projectId) => {
    setSelectedProjectIds(prev => 
      prev.includes(projectId) 
        ? prev.filter(id => id !== projectId) 
        : [...prev, projectId]
    );
  };

  const handleSelectAllToggle = () => {
    if (projects.length === 0) return;
    if (selectedProjectIds.length === projects.length) {
      setSelectedProjectIds([]);
    } else {
      setSelectedProjectIds(projects.map(p => p.id));
    }
  };

  const handleDeleteSelected = () => {
    if (selectedProjectIds.length === 0) return;
    onDeleteMultiple(selectedProjectIds).then(() => {
      setSelectedProjectIds([]);
    });
  };

  return (
    <main className="main-content page-view">
      <div className="page-title">
        <div>
          <span className="eyebrow">Workspace library</span>
          <h1>All projects</h1>
          <p>Every system design, from first brief to exported blueprint.</p>
        </div>
        <button className="primary-small" onClick={onNew}>
          <Icon name="plus" size={16} /> New project
        </button>
      </div>

      <div className="project-stats">
        <article><span>Active projects</span><strong>{projects.length}</strong><small>Across your workspace</small></article>
        <article><span>Blueprints ready</span><strong>{projects.filter((p) => p.status === "Ready" || p.design).length}</strong><small>Ready to share</small></article>
        <article><span>Avg. design score</span><strong>92</strong><small>Strong foundation</small></article>
      </div>

      {projects.length > 0 && (
        <div className="library-controls" style={{ 
          display: "flex", 
          justifyContent: "space-between", 
          alignItems: "center", 
          marginBottom: "20px", 
          padding: "12px 20px", 
          background: "var(--panel)", 
          border: "1px solid var(--line)", 
          borderRadius: "10px",
          marginTop: "16px"
        }}>
          <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", color: "var(--text)", fontSize: "14px", fontWeight: "500", userSelect: "none" }}>
            <input 
              type="checkbox" 
              checked={projects.length > 0 && selectedProjectIds.length === projects.length}
              onChange={handleSelectAllToggle}
              style={{ 
                cursor: "pointer", 
                width: "16px", 
                height: "16px", 
                accentColor: "var(--purple-light)",
                borderRadius: "4px"
              }}
            />
            <span>Select All Projects</span>
          </label>
          {selectedProjectIds.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <span style={{ fontSize: "13px", color: "var(--muted)", fontWeight: "500" }}>{selectedProjectIds.length} selected</span>
              <button 
                onClick={handleDeleteSelected}
                style={{
                  background: "rgba(239, 68, 68, 0.15)",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  color: "#f87171",
                  padding: "6px 14px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: "600",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  transition: "all 0.2s ease"
                }}
                onMouseEnter={e => { e.currentTarget.style.background = "rgba(239, 68, 68, 0.25)"; e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.5)"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "rgba(239, 68, 68, 0.15)"; e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.3)"; }}
              >
                <Icon name="close" size={13} /> Delete Selected
              </button>
            </div>
          )}
        </div>
      )}

      <div className="projects-grid">
        {projects.map((project, index) => {
          const isSelected = selectedProjectIds.includes(project.id);
          return (
            <article 
              className="project-card" 
              key={project.id}
              style={isSelected ? { 
                borderColor: "var(--purple-light)", 
                boxShadow: "0 0 12px rgba(139, 92, 246, 0.15)"
              } : {}}
            >
              <div className={`project-art art-${(index % 3) + 1}`} onClick={() => onOpen(project)}>
                <span><Icon name={index === 0 ? "spark" : index === 1 ? "database" : "pulse"} size={25} /></span>
                <i /><i /><i />
              </div>
              <div className="project-body">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <input 
                      type="checkbox" 
                      checked={isSelected}
                      onChange={() => handleSelectToggle(project.id)}
                      onClick={(e) => e.stopPropagation()}
                      style={{ 
                        cursor: "pointer", 
                        width: "16px", 
                        height: "16px", 
                        accentColor: "var(--purple-light)"
                      }}
                    />
                    <span className={`project-status ${project.design ? "ready" : "draft"}`}>{project.design ? "Ready" : "Draft"}</span>
                    <small style={{ marginLeft: "4px" }}>{project.updated_label || "Updated recently"}</small>
                  </div>
                  <button className="delete-proj-btn" onClick={(e) => { e.stopPropagation(); onDelete(project.id); }} title="Delete project"><Icon name="close" size={14} /></button>
                </div>
                <h3 onClick={() => onOpen(project)} style={{ cursor: "pointer" }}>{project.name}</h3>
                <p>{project.description || "No description provided."}</p>
                <footer onClick={() => onOpen(project)} style={{ cursor: "pointer" }}><span>React</span><span>FastAPI</span><span>AWS</span><Icon name="arrow" size={15} /></footer>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}

function formatActivityTime(dateStr) {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    
    const options = { hour: '2-digit', minute: '2-digit', hour12: false };
    const timeStr = date.toLocaleTimeString([], options);
    
    if (date.toDateString() === now.toDateString()) {
      return `Today, ${timeStr}`;
    }
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return `Yesterday, ${timeStr}`;
    }
    
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${monthNames[date.getMonth()]} ${date.getDate()}, ${timeStr}`;
  } catch (e) {
    return dateStr;
  }
}

function HistoryPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = () => {
    setLoading(true);
    getAuditLogs()
      .then(data => {
        setLogs(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load audit logs:", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <main className="main-content page-view">
      <div className="page-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <span className="eyebrow">Audit trail</span>
          <h1>Generation history</h1>
          <p>Track how your product ideas evolved into system designs.</p>
        </div>
        <button 
          className="secondary-button" 
          onClick={fetchLogs} 
          disabled={loading}
          style={{ padding: "8px 16px", display: "flex", alignItems: "center", gap: "8px", background: "var(--panel-2)", border: "1px solid var(--line)", borderRadius: "6px", color: "var(--text)", cursor: "pointer" }}
        >
          <Icon name="history" size={15} />
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "200px", color: "var(--muted)" }}>
          <p>Loading audit trail...</p>
        </div>
      ) : logs.length === 0 ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "300px", textAlign: "center" }}>
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '24px', borderRadius: '50%', marginBottom: '24px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
            <Icon name="history" size={48} style={{ color: 'var(--muted)', opacity: 0.5 }} />
          </div>
          <h2 style={{ fontSize: '20px', marginBottom: '8px', color: '#fff' }}>No Audit Logs Found</h2>
          <p style={{ color: 'var(--muted)', maxWidth: '400px', lineHeight: '1.6', fontSize: '14px' }}>
            When you generate systems, refine architectures, or export blueprints, they will be logged here.
          </p>
        </div>
      ) : (
        <div className="history-list">
          {logs.map((log) => (
            <article key={log.id}>
              <div className="history-time">{formatActivityTime(log.created_at)}</div>
              <div className="history-icon">
                <Icon name={log.icon || "history"} size={18} />
              </div>
              <div>
                <span>{log.project_name}</span>
                <h3>{log.action}</h3>
                <p>{log.details}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

function SettingsPage({ activeTheme, setActiveTheme }) {
  const [groqKey, setGroqKey] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    setGroqKey(localStorage.getItem("groq_api_key") || "");
  }, []);

  const handleSave = () => {
    localStorage.setItem("groq_api_key", groqKey);
    setStatusMsg("Groq API Key saved successfully!");
    setTimeout(() => setStatusMsg(""), 3000);
  };

  return (
    <main className="main-content page-view">
      <div className="page-title"><div><span className="eyebrow">Workspace controls</span><h1>Settings</h1><p>Configure generation defaults and integrations.</p></div><button className="primary-small" onClick={handleSave}>Save changes</button></div>
      <div className="settings-layout">
        <section>
          <h2>Connected Intelligence</h2><p>Provide a Groq API Key to enable Llama-3 based real-time system design and refinement.</p>
          <label>
            <span>Groq Cloud API Key</span>
            <input 
              type="password" 
              value={groqKey} 
              onChange={(e) => setGroqKey(e.target.value)} 
              placeholder="gsk_••••••••••••••••••••••••••••••••" 
              style={{
                width: "100%",
                background: "var(--panel-2)",
                border: "1px solid rgba(139, 92, 246, 0.3)",
                color: "var(--text)",
                padding: "10px 14px",
                borderRadius: "8px",
                fontSize: "14px",
                marginTop: "6px"
              }}
            />
            <small style={{ color: "rgba(255, 255, 255, 0.5)", marginTop: "6px", display: "block" }}>
              Get your key from <a href="https://console.groq.com/" target="_blank" rel="noreferrer" style={{ color: "#a78bfa" }}>Groq Console</a>. Your key is stored locally in your browser.
            </small>
          </label>
          {statusMsg && <div style={{ color: "#34d399", fontSize: "14px", marginTop: "10px" }}><Icon name="check" size={14} /> {statusMsg}</div>}
        </section>
        
        <section>
          <h2>Theme Customization</h2><p>Select your preferred application workspace color theme.</p>
          <label style={{ display: "block", marginTop: "12px" }}>
            <span>Workspace Theme</span>
            <select 
              value={activeTheme} 
              onChange={(e) => setActiveTheme(e.target.value)}
              style={{
                width: "100%",
                background: "var(--panel-2)",
                border: "1px solid rgba(139, 92, 246, 0.3)",
                color: "var(--text)",
                padding: "10px 14px",
                borderRadius: "8px",
                fontSize: "14px",
                marginTop: "6px",
                cursor: "pointer"
              }}
            >
              <option value="default">Default Dark Space</option>
              <option value="nord">Nordic Slate</option>
              <option value="cyberpunk">Cyberpunk Neon</option>
              <option value="forest">Forest Mint</option>
              <option value="light">Light Minim</option>
            </select>
          </label>
        </section>

        <section>
          <h2>Generation Defaults</h2><p>Used as a starting point for every new product brief.</p>
          <label><span>Preferred application stack</span><select defaultValue="React + FastAPI"><option>React + FastAPI</option><option>Next.js + Node.js</option><option>Vue + Django</option></select></label>
          <label><span>Default AWS region</span><select defaultValue="us-east-1"><option>us-east-1</option><option>us-west-2</option><option>eu-west-1</option><option>ap-south-1</option></select></label>
          <label><span>Cost optimization profile</span><select defaultValue="Balanced"><option>Lean</option><option>Balanced</option><option>Performance first</option></select></label>
        </section>
      </div>
    </main>
  );
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [activeNav, setActiveNav] = useState("workspace");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [currentProject, setCurrentProject] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [design, setDesign] = useState(null);
  const [apiOnline, setApiOnline] = useState(false);
  const [activeTheme, setActiveTheme] = useState(localStorage.getItem("archai_theme") || "light");
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    document.body.classList.remove("theme-nord", "theme-cyberpunk", "theme-forest", "theme-light");
    if (activeTheme !== "default") {
      document.body.classList.add(`theme-${activeTheme}`);
    }
    localStorage.setItem("archai_theme", activeTheme);
  }, [activeTheme]);

  useEffect(() => {
    if (theme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const checkAuth = () => {
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");
    if (token && userStr) {
      setIsAuthenticated(true);
      setUser(JSON.parse(userStr));
    } else {
      setIsAuthenticated(false);
      setUser(null);
    }
  };

  useEffect(() => {
    checkAuth();
    window.addEventListener("auth-changed", checkAuth);
    return () => window.removeEventListener("auth-changed", checkAuth);
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      getProjects().then((data) => {
        setProjects(data);
        setApiOnline(data.length > 0 && !data[0]?.id.startsWith("fallback-"));
        if (data.length > 0) {
          const firstReady = data.find(p => p.design) || data[0];
          setCurrentProject(firstReady);
          setDesign(firstReady.design || null);
          if (firstReady.design) {
            setForm({
              description: firstReady.description || "",
              expected_users: firstReady.design.cost?.budget ? 50000 : 10000,
              availability: "High",
              monthly_budget: firstReady.design.cost?.budget || 500,
              region: "us-east-1",
              compliance: [],
              preferred_stack: "React + FastAPI"
            });
          }
        }
      });
    }
  }, [isAuthenticated]);

  const handleNew = () => {
    setForm({ ...initialForm, description: "" });
    setCurrentProject({ id: "fallback-" + crypto.randomUUID(), name: "Draft System", status: "Draft" });
    setDesign(null);
    setActiveNav("workspace");
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenProject = (project) => {
    setCurrentProject(project);
    setDesign(project.design || null);
    if (project.design) {
      setForm({
        description: project.description || "",
        expected_users: project.design.cost?.budget ? 50000 : 10000,
        availability: "High",
        monthly_budget: project.design.cost?.budget || 500,
        region: "us-east-1",
        compliance: [],
        preferred_stack: "React + FastAPI"
      });
    } else {
      setForm({ ...initialForm, description: project.description || "" });
    }
    setActiveNav("workspace");
    setSidebarOpen(false);
    setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const handleDeleteProject = async (projectId) => {
    const projToDelete = projects.find(p => p.id === projectId);
    const projName = projToDelete ? projToDelete.name : "System Design";
    if (window.confirm("Are you sure you want to delete this project?")) {
      await deleteProject(projectId, projName);
      setProjects(prev => prev.filter(p => p.id !== projectId));
      if (currentProject?.id === projectId) {
        setDesign(null);
        setCurrentProject(null);
      }
    }
  };

  const handleDeleteMultipleProjects = async (projectIds) => {
    if (projectIds.length === 0) return;
    const confirmMessage = projectIds.length === 1 
      ? "Are you sure you want to delete this project?" 
      : `Are you sure you want to delete the ${projectIds.length} selected projects?`;
    if (window.confirm(confirmMessage)) {
      const projsToDelete = projects.filter(p => projectIds.includes(p.id));
      await Promise.all(
        projsToDelete.map(p => deleteProject(p.id, p.name))
      );
      setProjects(prev => prev.filter(p => !projectIds.includes(p.id)));
      if (currentProject && projectIds.includes(currentProject.id)) {
        setDesign(null);
        setCurrentProject(null);
      }
    }
  };

  const handleExportPdf = () => {
    if (!currentProject?.id) return;
    downloadExportFile(currentProject.id, "pdf", `${currentProject.name.toLowerCase().replace(/ /g, "-")}-system-design.pdf`);
  };

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to sign out?")) {
      logoutUser();
    }
  };

  if (!isAuthenticated) {
    return <AuthPage onLoginSuccess={checkAuth} />;
  }

  return (
    <div className="app-shell">
      <Sidebar 
        activeNav={activeNav} 
        setActiveNav={setActiveNav} 
        open={sidebarOpen} 
        setOpen={setSidebarOpen} 
        onNew={handleNew} 
        user={user}
        onLogout={handleLogout}
        projects={projects}
        theme={theme}
        toggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      />
      <div className="app-area">
        <Topbar 
          setSidebarOpen={setSidebarOpen} 
          onExport={handleExportPdf} 
          apiOnline={apiOnline} 
          currentProjectName={currentProject?.name}
        />
        {activeNav === "workspace" && (
          <Workspace 
            form={form} 
            setForm={setForm} 
            currentProject={currentProject}
            setCurrentProject={setCurrentProject}
            design={design} 
            setDesign={setDesign} 
            setProjects={setProjects}
            projects={projects}
            onExport={handleExportPdf} 
          />
        )}
        {activeNav === "projects" && (
          <ProjectsPage 
            projects={projects} 
            onOpen={handleOpenProject} 
            onNew={handleNew} 
            onDelete={handleDeleteProject}
            onDeleteMultiple={handleDeleteMultipleProjects}
          />
        )}
        {activeNav === "history" && <HistoryPage />}
        {activeNav === "settings" && <SettingsPage activeTheme={activeTheme} setActiveTheme={setActiveTheme} />}
      </div>
    </div>
  );
}
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    this.setState({ error, errorInfo });
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "40px", color: "red", background: "#fee" }}>
          <h2>Something went wrong in React.</h2>
          <pre>{this.state.error?.toString()}</pre>
          <pre>{this.state.errorInfo?.componentStack}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppWithErrorBoundary() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}

export default AppWithErrorBoundary;