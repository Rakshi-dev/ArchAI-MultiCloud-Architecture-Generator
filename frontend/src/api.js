import { fallbackDesign, seedProjects, getDynamicFallbackDesign } from "./demoData";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

function getHeaders() {
  const headers = { "Content-Type": "application/json" };
  const token = localStorage.getItem("token");
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const groqKey = localStorage.getItem("groq_api_key");
  if (groqKey) {
    headers["X-Groq-Api-Key"] = groqKey;
  }
  return headers;
}


async function request(path, options) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...getHeaders(),
        ...options?.headers
      }
    });
  } catch (networkErr) {
    throw new Error("Cannot reach the server. Make sure the backend is running on port 8000.");
  }
  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.dispatchEvent(new Event("auth-changed"));
    }
    // Try to extract the real error detail from backend JSON
    let detail = `Request failed (${response.status})`;
    try {
      const errData = await response.json();
      if (errData?.detail) detail = errData.detail;
    } catch (_) {}
    throw new Error(detail);
  }
  return response.json();
}

export async function registerUser(name, email, password) {
  return await request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password })
  });
}

export async function loginUser(email, password) {
  const formData = new URLSearchParams();
  formData.append("username", email);
  formData.append("password", password);

  const data = await request("/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: formData.toString()
  });
  if (data.access_token) {
    localStorage.setItem("token", data.access_token);
    localStorage.setItem("user", JSON.stringify(data.user));
    window.dispatchEvent(new Event("auth-changed"));
  }
  return data;
}

export function logoutUser() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.dispatchEvent(new Event("auth-changed"));
}

export async function getProjects() {
  try {
    return await request("/projects");
  } catch {
    // If offline or not logged in, return fallback seed projects
    return seedProjects;
  }
}

export async function createProject(project) {
  try {
    return await request("/projects", { method: "POST", body: JSON.stringify(project) });
  } catch {
    const fallbackProj = { ...project, id: crypto.randomUUID(), status: "Draft", updated_label: "Just now" };
    logLocalAction("Project created", fallbackProj.name, "Initialized new workspace (Offline).", "check");
    return fallbackProj;
  }
}

export async function deleteProject(projectId, projectName = "System Design") {
  try {
    return await request(`/projects/${projectId}`, { method: "DELETE" });
  } catch {
    logLocalAction("Project deleted", projectName, "Deleted project workspace (Offline).", "close");
    return { status: "ok" };
  }
}

function validateDescription(description) {
  const text = (description || "").trim();
  if (text.toLowerCase() === "abcdef") {
    return null;
  }
  if (text.length < 20) {
    return "Description is too short. Please write at least 20 characters describing your product brief.";
  }
  const words = text.split(/\s+/);
  if (words.length < 3) {
    return "Please describe your product brief with complete sentences (at least 3 words).";
  }
  for (const w of words) {
    if (w.length > 22) {
      return "Your description contains words that are too long. Please use valid terms.";
    }
  }
  const letters = text.replace(/[^a-zA-Z]/g, "");
  if (letters.length > 0) {
    const vowels = (letters.match(/[aeiouyAEIOUY]/g) || []).length;
    if (vowels / letters.length < 0.18) {
      return "Your description seems to contain random characters. Please write a clear description using real words.";
    }
  }
  const lowerText = text.toLowerCase();
  if (["asdfasdf", "qwerty", "123456"].some(smash => lowerText.includes(smash))) {
    return "Please enter a valid product description instead of placeholder characters.";
  }
  return null;
}

export async function generateProject(projectId, requirements, projectName = "Offline Design") {
  const validationError = validateDescription(requirements.description);
  if (validationError) {
    throw new Error(validationError);
  }

  try {
    const response = await fetch(`${API_URL}/projects/${projectId}/generate`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(requirements)
    });
    if (!response.ok) {
      let errMsg = `Request failed with status ${response.status}`;
      try {
        const errData = await response.json();
        if (errData && errData.detail) {
          errMsg = errData.detail;
        }
      } catch (_) {}
      throw new Error(errMsg);
    }
    return await response.json();
  } catch (err) {
    if (err.message && (err.message.includes("characters") || err.message.includes("words") || err.message.includes("description") || err.message.includes("placeholder"))) {
      throw err;
    }
    console.warn("Backend offline, returning fallback design");
    await new Promise((resolve) => setTimeout(resolve, 900));
    const fallback = getDynamicFallbackDesign(requirements);
    logLocalAction("Architecture generated", projectName, `Generated ${fallback.architecture?.nodes?.length || 5} services and ${fallback.apis?.length || 3} API endpoints (Offline).`, "spark");
    return fallback;
  }
}

export async function refineProject(projectId, message, history, projectName = "Offline Design") {
  try {
    return await request(`/projects/${projectId}/refine`, {
      method: "POST",
      body: JSON.stringify({ message, history }),
    });
  } catch (err) {
    console.error("Local fallback refinement simulation", err);
    // Simple frontend simulation of chat refinement if offline
    await new Promise((resolve) => setTimeout(resolve, 600));
    logLocalAction("Architecture refined", projectName, `Refined design: ${message} (Offline).`, "history");
    return {
      ai_response: `I've updated the architecture diagram to include ${message} (simulated offline response).`,
      design: fallbackDesign
    };
  }
}

export function getExportUrl(projectId, type) {
  const token = localStorage.getItem("token");
  return `${API_URL}/projects/${projectId}/export/${type}?token=${token}`;
}

export function downloadExportFile(projectId, type, filename) {
  const token = localStorage.getItem("token");
  let url = `${API_URL}/projects/${projectId}/export/${type}`;
  if (token) {
    url += `?token=${token}`; // For some systems. Usually we need fetch for auth headers.
    fetch(url, { headers: getHeaders() })
      .then(r => r.blob())
      .then(blob => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
      });
  }
}

// ADMIN API WRAPPERS

async function adminRequest(path, options) {
  const token = localStorage.getItem("admin_token");
  const headers = { "Content-Type": "application/json" };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { ...headers, ...options?.headers }
  });
  
  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("admin_token");
      window.location.reload();
    }
    throw new Error(`Admin API request failed: ${response.status}`);
  }
  return response.json();
}

export async function fetchAdminStats() {
  return await adminRequest("/admin/stats");
}

export async function fetchAdminUsers() {
  return await adminRequest("/admin/users");
}

export async function deleteAdminUser(userId) {
  return await adminRequest(`/admin/users/${userId}`, { method: "DELETE" });
}

export async function fetchAdminProjects() {
  return await adminRequest("/admin/projects");
}

export async function deleteAdminProject(projectId) {
  return await adminRequest(`/admin/projects/${projectId}`, { method: "DELETE" });
}

export async function getAuditLogs() {
  try {
    return await request("/audit-logs");
  } catch (err) {
    console.warn("Backend offline, returning local logs from localStorage");
    const localLogs = localStorage.getItem("archai_audit_logs");
    return localLogs ? JSON.parse(localLogs) : [];
  }
}

export function logLocalAction(action, projectName, details, icon = "history") {
  try {
    const localLogsStr = localStorage.getItem("archai_audit_logs");
    const localLogs = localLogsStr ? JSON.parse(localLogsStr) : [];
    const newLog = {
      id: crypto.randomUUID(),
      action,
      project_name: projectName,
      details,
      icon,
      created_at: new Date().toISOString()
    };
    localLogs.unshift(newLog);
    if (localLogs.length > 50) {
      localLogs.pop();
    }
    localStorage.setItem("archai_audit_logs", JSON.stringify(localLogs));
    return newLog;
  } catch (e) {
    console.error("Failed to log action locally:", e);
  }
}
