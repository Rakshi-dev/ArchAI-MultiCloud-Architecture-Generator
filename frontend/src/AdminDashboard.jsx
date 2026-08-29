import React, { useState, useEffect } from 'react';
import { Icon } from './icons';
import './admin.css';
import { fetchAdminStats, fetchAdminUsers, fetchAdminProjects, deleteAdminUser, deleteAdminProject } from './api';

export default function AdminDashboard({ onExit, theme, toggleTheme }) {
  const [activeTab, setActiveTab] = useState('overview');
  
  const [stats, setStats] = useState({ total_users: 0, total_projects: 0, total_apis: 0 });
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'overview') {
        const s = await fetchAdminStats();
        setStats(s);
        const p = await fetchAdminProjects();
        setProjects(p.slice(0, 5)); // Just recent ones
      } else if (activeTab === 'users') {
        const u = await fetchAdminUsers();
        setUsers(u);
      } else if (activeTab === 'works') {
        const p = await fetchAdminProjects();
        setProjects(p);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const handleDeleteProject = async (id) => {
    if (window.confirm("Are you sure you want to delete this project?")) {
      try {
        await deleteAdminProject(id);
        setProjects(projects.filter(p => p.id !== id));
      } catch (e) {
        alert("Failed to delete project");
      }
    }
  };

  const handleDeleteUser = async (id) => {
    if (window.confirm("Are you sure you want to delete this user? This will delete all their projects.")) {
      try {
        await deleteAdminUser(id);
        setUsers(users.filter(u => u.id !== id));
      } catch (e) {
        alert("Failed to delete user");
      }
    }
  };

  // Keep for UI logic, but adding users from Admin panel is not fully supported yet without password
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUser, setNewUser] = useState({ name: "", email: "", role: "User" });
  
  const handleAddUser = (e) => {
    e.preventDefault();
    alert("Please use the main application registration page to add a user securely with a password.");
    setShowAddUser(false);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <>
            <div className="admin-header">
              <div>
                <h1>Dashboard Overview</h1>
                <p>Welcome back, Super Admin. Here is what's happening today.</p>
              </div>
              <button className="admin-action-btn ghost"><Icon name="download" size={14}/> Export Report</button>
            </div>

            <div className="admin-grid">
              <div className="admin-metric-card">
                <span className="label">Total Registered Users</span>
                <span className="value">{loading ? "-" : stats.total_users}</span>
                <span className="trend up">Live from DB</span>
              </div>
              <div className="admin-metric-card">
                <span className="label">Blueprints Generated</span>
                <span className="value">{loading ? "-" : stats.total_projects}</span>
                <span className="trend up">Live from DB</span>
              </div>
              <div className="admin-metric-card">
                <span className="label">Total API Specs</span>
                <span className="value">{loading ? "-" : stats.total_apis}</span>
                <span className="trend up">Live from DB</span>
              </div>
            </div>

            <div className="admin-table-container">
              <div className="admin-table-header">
                <h2>Recent Architectural Generations</h2>
                <button className="admin-action-btn ghost">View All</button>
              </div>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Project Name</th>
                    <th>User</th>
                    <th>Expected Budget</th>
                    <th>Target Cloud</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((project) => (
                    <tr key={project.id}>
                      <td>{project.name}</td>
                      <td>{project.user}</td>
                      <td>{project.budget}</td>
                      <td>{project.cloud}</td>
                      <td>
                        <span className={`admin-badge ${project.status === 'Completed' ? 'success' : 'warning'}`}>
                          {project.status}
                        </span>
                      </td>
                      <td>
                        <button className="admin-action-btn danger" onClick={() => handleDeleteProject(project.id)}>
                          <Icon name="close" size={14} /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {projects.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: "center", color: "var(--text-muted)" }}>No projects found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        );
      case 'users':
        return (
          <>
            <div className="admin-header">
              <div>
                <h1>User Management</h1>
                <p>Manage platform access and permissions.</p>
              </div>
              <button className="admin-action-btn" onClick={() => setShowAddUser(!showAddUser)}>
                <Icon name={showAddUser ? "close" : "plus"} size={14}/> {showAddUser ? "Cancel" : "Invite User"}
              </button>
            </div>
            
            {showAddUser && (
              <div className="admin-table-container" style={{ padding: "24px", marginBottom: "20px" }}>
                <h3 style={{ margin: "0 0 16px" }}>Add New User</h3>
                <form onSubmit={handleAddUser} style={{ display: "flex", gap: "16px", alignItems: "flex-end" }}>
                  <label style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px", fontWeight: 600 }}>
                    Name
                    <input type="text" value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} style={{ padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} required />
                  </label>
                  <label style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px", fontWeight: 600 }}>
                    Email
                    <input type="email" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} style={{ padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }} required />
                  </label>
                  <label style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px", fontWeight: 600 }}>
                    Role
                    <select value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value})} style={{ padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                      <option>User</option>
                      <option>Admin</option>
                    </select>
                  </label>
                  <button type="submit" className="admin-action-btn" style={{ height: "40px" }}>Save User</button>
                </form>
              </div>
            )}

            <div className="admin-table-container">
              <div className="admin-table-header">
                <h2>Active Users</h2>
              </div>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Projects Count</th>
                    <th>Last Active</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user.id}>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td><span className={`admin-badge ${user.role === 'Admin' ? 'success' : 'neutral'}`}>{user.role}</span></td>
                      <td>{user.projects}</td>
                      <td>{user.lastActive}</td>
                      <td>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button className="admin-action-btn ghost"><Icon name="settings" size={14} /> Edit</button>
                          <button className="admin-action-btn danger" onClick={() => handleDeleteUser(user.id)}><Icon name="close" size={14} /> Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: "center", color: "var(--text-muted)" }}>No users found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        );
      case 'health':
        return (
          <>
             <div className="admin-header">
              <div>
                <h1>System Health & Settings</h1>
                <p>Monitor API connections and manage global settings.</p>
              </div>
            </div>
            <div className="admin-health-grid">
              <div className="admin-health-box online">
                <div>
                  <h4>FastAPI Backend (Core)</h4>
                  <p>Operational • 32ms latency</p>
                </div>
              </div>
              <div className="admin-health-box online">
                <div>
                  <h4>Authentication JWT Service</h4>
                  <p>Operational • 12ms latency</p>
                </div>
              </div>
              <div className="admin-health-box online">
                <div>
                  <h4>Groq LLM (Llama 3 70B)</h4>
                  <p>Operational • 340ms latency</p>
                </div>
              </div>
              <div className="admin-health-box online">
                <div>
                  <h4>SQLite Database</h4>
                  <p>Operational • 4ms latency</p>
                </div>
              </div>
            </div>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div className="archai-admin-panel">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <Icon name="spark" size={24} /> ArchAI Admin
        </div>
        <nav className="admin-nav">
          <button className={activeTab === 'overview' ? 'active' : ''} onClick={() => setActiveTab('overview')}>
            <Icon name="grid" size={18} /> Dashboard Overview
          </button>
          <button className={activeTab === 'users' ? 'active' : ''} onClick={() => setActiveTab('users')}>
            <Icon name="pulse" size={18} /> User Management
          </button>
          <button className={activeTab === 'health' ? 'active' : ''} onClick={() => setActiveTab('health')}>
            <Icon name="settings" size={18} /> System Health
          </button>
          
          <div style={{ marginTop: 'auto' }}>
            <button onClick={toggleTheme} style={{ width: '100%', marginBottom: '10px' }}>
              <Icon name="spark" size={18} /> {theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            </button>
            <button onClick={onExit} style={{ width: '100%', justifyContent: 'center' }}>
              <Icon name="arrow" size={18} /> Exit Admin Panel
            </button>
          </div>
        </nav>
      </aside>
      <main className="admin-content">
        {renderContent()}
      </main>
    </div>
  );
}
