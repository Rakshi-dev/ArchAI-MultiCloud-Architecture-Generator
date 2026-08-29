import React, { useState, useEffect } from 'react';
import { Icon } from './icons';
import AdminDashboard from './AdminDashboard';
import { loginUser, registerUser } from './api';
import './styles.css';

function AdminAuthPage({ onLoginSuccess }) {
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
        const data = await loginUser(email, password);
        if (data.access_token) {
          localStorage.setItem("admin_token", data.access_token);
          onLoginSuccess();
        }
      } else {
        await registerUser(name, email, password);
        const data = await loginUser(email, password);
        if (data.access_token) {
          localStorage.setItem("admin_token", data.access_token);
          onLoginSuccess();
        }
      }
    } catch (err) {
      setError(isLogin ? "Invalid admin credentials" : "Registration failed. Email might already exist.");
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
          <h1>ArchAI <span style={{ color: "var(--purple-light)" }}>Admin</span></h1>
          <p>Secure Administration Portal</p>
        </div>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <label>
              <span>Full Name</span>
              <input type="text" placeholder="Admin Name" value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
          )}
          <label>
            <span>Admin Email</span>
            <input type="email" placeholder="admin@archai.io" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            <span>Password</span>
            <input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>

          {error && <div className="auth-error"><Icon name="shield" size={14} /> {error}</div>}

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? <span className="spinner" /> : (isLogin ? "Access Portal" : "Register Admin")}
          </button>
        </form>
        
        <div className="auth-switch">
          {isLogin ? (
            <p>New Administrator? <button onClick={() => setIsLogin(false)}>Register Here</button></p>
          ) : (
            <p>Already an Admin? <button onClick={() => setIsLogin(true)}>Sign In</button></p>
          )}
        </div>

        <div className="auth-switch" style={{ marginTop: "10px", borderTop: "1px solid var(--line)", paddingTop: "15px", textAlign: "center" }}>
          <p><a href="/" style={{ color: "var(--text-muted)", textDecoration: "none", fontSize: "13px" }}>&larr; Back to Standard Application</a></p>
        </div>
      </div>
    </div>
  );
}

export default function AdminApp() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');

  useEffect(() => {
    const token = localStorage.getItem("admin_token");
    if (token) {
      setIsAuthenticated(true);
    }
  }, []);

  useEffect(() => {
    if (theme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const handleLogout = () => {
    localStorage.removeItem("admin_token");
    setIsAuthenticated(false);
  };

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  if (!isAuthenticated) {
    return <AdminAuthPage onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return <AdminDashboard onExit={handleLogout} theme={theme} toggleTheme={toggleTheme} />;
}
