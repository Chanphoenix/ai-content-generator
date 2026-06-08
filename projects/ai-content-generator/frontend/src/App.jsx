import { useState, useEffect } from "react";

const API = "http://127.0.0.1:8000";

export default function App() {
  const [token, setToken]     = useState(localStorage.getItem("token") || "");
  const [page, setPage]       = useState(token ? "dashboard" : "login");
  const [assets, setAssets]   = useState([]);
  const [form, setForm]       = useState({ title: "", prompt: "", content_type: "blog" });
  const [result, setResult]   = useState("");
  const [loading, setLoading] = useState(false);
  const [authForm, setAuthForm] = useState({ username: "", email: "", password: "" });
  const [authMode, setAuthMode] = useState("login");
  const [error, setError]     = useState("");

  useEffect(() => { if (token) fetchAssets(); }, [token]);

  async function fetchAssets() {
    const r = await fetch(`${API}/content/my-assets`, { headers: { Authorization: `Bearer ${token}` } });
    if (r.ok) setAssets(await r.json());
  }

  async function handleAuth(e) {
    e.preventDefault(); setError("");
    if (authMode === "register") {
      const r = await fetch(`${API}/auth/register`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(authForm)
      });
      if (r.ok) { setAuthMode("login"); return; }
      setError("Registration failed"); return;
    }
    const fd = new FormData();
    fd.append("username", authForm.username);
    fd.append("password", authForm.password);
    const r = await fetch(`${API}/auth/login`, { method: "POST", body: fd });
    if (r.ok) {
      const data = await r.json();
      setToken(data.access_token);
      localStorage.setItem("token", data.access_token);
      setPage("dashboard");
    } else { setError("Invalid credentials"); }
  }

  async function handleGenerate(e) {
    e.preventDefault(); setLoading(true); setResult("");
    const r = await fetch(`${API}/content/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(form)
    });
    if (r.ok) {
      const data = await r.json();
      setResult(data.generated);
      fetchAssets();
    }
    setLoading(false);
  }

  async function handleDelete(id) {
    await fetch(`${API}/content/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
    fetchAssets();
  }

  function logout() { setToken(""); localStorage.removeItem("token"); setPage("login"); }

  const typeColors = { blog: "#3f51b5", social: "#e91e63", email: "#ff9800", code: "#4caf50" };

  if (page !== "dashboard") return (
    <div style={{ minHeight: "100vh", background: "#f0f2f5", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "white", borderRadius: 12, padding: 40, width: 380, boxShadow: "0 4px 20px rgba(0,0,0,0.1)" }}>
        <h1 style={{ color: "#1a237e", marginBottom: 8 }}>✨ AI Content Generator</h1>
        <p style={{ color: "#888", marginBottom: 24, fontSize: 14 }}>{authMode === "login" ? "Sign in to continue" : "Create your account"}</p>
        {error && <p style={{ color: "red", marginBottom: 12, fontSize: 13 }}>{error}</p>}
        <form onSubmit={handleAuth}>
          <input style={inputStyle} placeholder="Username" value={authForm.username} onChange={e => setAuthForm({...authForm, username: e.target.value})} required />
          {authMode === "register" && <input style={inputStyle} placeholder="Email" type="email" value={authForm.email} onChange={e => setAuthForm({...authForm, email: e.target.value})} required />}
          <input style={inputStyle} placeholder="Password" type="password" value={authForm.password} onChange={e => setAuthForm({...authForm, password: e.target.value})} required />
          <button style={btnStyle} type="submit">{authMode === "login" ? "Login" : "Register"}</button>
        </form>
        <p style={{ textAlign: "center", marginTop: 16, fontSize: 13, color: "#666" }}>
          {authMode === "login" ? "No account? " : "Have account? "}
          <span style={{ color: "#3f51b5", cursor: "pointer" }} onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}>
            {authMode === "login" ? "Register" : "Login"}
          </span>
        </p>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#f0f2f5" }}>
      <header style={{ background: "#1a237e", color: "white", padding: "16px 30px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ fontSize: 20 }}>✨ AI Content Generator</h1>
        <button onClick={logout} style={{ background: "rgba(255,255,255,0.2)", border: "none", color: "white", padding: "8px 16px", borderRadius: 6, cursor: "pointer" }}>Logout</button>
      </header>

      <div style={{ maxWidth: 1100, margin: "30px auto", padding: "0 20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        {/* Generate Form */}
        <div style={cardStyle}>
          <h2 style={{ color: "#1a237e", marginBottom: 20 }}>Generate Content</h2>
          <form onSubmit={handleGenerate}>
            <input style={inputStyle} placeholder="Title" value={form.title} onChange={e => setForm({...form, title: e.target.value})} required />
            <textarea style={{...inputStyle, height: 100, resize: "vertical"}} placeholder="Describe what you want to generate..." value={form.prompt} onChange={e => setForm({...form, prompt: e.target.value})} required />
            <select style={inputStyle} value={form.content_type} onChange={e => setForm({...form, content_type: e.target.value})}>
              <option value="blog">📝 Blog Post</option>
              <option value="social">📱 Social Media</option>
              <option value="email">📧 Email</option>
              <option value="code">💻 Code</option>
            </select>
            <button style={btnStyle} type="submit" disabled={loading}>{loading ? "Generating..." : "✨ Generate"}</button>
          </form>
          {result && (
            <div style={{ marginTop: 20, background: "#f8f9fa", borderRadius: 8, padding: 16 }}>
              <h3 style={{ color: "#1a237e", marginBottom: 8, fontSize: 14 }}>Generated Output:</h3>
              <pre style={{ whiteSpace: "pre-wrap", fontSize: 13, color: "#333" }}>{result}</pre>
            </div>
          )}
        </div>

        {/* Saved Assets */}
        <div style={cardStyle}>
          <h2 style={{ color: "#1a237e", marginBottom: 20 }}>My Assets ({assets.length})</h2>
          {assets.length === 0 ? <p style={{ color: "#aaa" }}>No assets yet. Generate something!</p> :
            assets.map(a => (
              <div key={a.id} style={{ background: "#f8f9fa", borderRadius: 8, padding: 14, marginBottom: 12, borderLeft: `4px solid ${typeColors[a.content_type] || "#999"}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: 14 }}>{a.title}</strong>
                  <button onClick={() => handleDelete(a.id)} style={{ background: "#ff5252", border: "none", color: "white", borderRadius: 4, padding: "4px 10px", cursor: "pointer", fontSize: 12 }}>Delete</button>
                </div>
                <span style={{ background: typeColors[a.content_type], color: "white", borderRadius: 4, padding: "2px 8px", fontSize: 11, marginTop: 6, display: "inline-block" }}>{a.content_type}</span>
                <p style={{ fontSize: 12, color: "#666", marginTop: 6 }}>{a.prompt.slice(0, 80)}...</p>
                <p style={{ fontSize: 11, color: "#aaa", marginTop: 4 }}>{a.created_at?.slice(0, 16)}</p>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
}

const inputStyle = { width: "100%", padding: "10px 14px", borderRadius: 8, border: "1px solid #ddd", marginBottom: 12, fontSize: 14, display: "block" };
const btnStyle   = { width: "100%", padding: "12px", background: "#1a237e", color: "white", border: "none", borderRadius: 8, fontSize: 15, cursor: "pointer", fontWeight: 600 };
const cardStyle  = { background: "white", borderRadius: 12, padding: 24, boxShadow: "0 2px 8px rgba(0,0,0,0.08)", maxHeight: "80vh", overflowY: "auto" };
