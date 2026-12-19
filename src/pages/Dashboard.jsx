import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { getMyProductions, createProduction, deleteProduction } from "../services/productionService";
import { useAuth } from "../context/AuthContext";

function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [productions, setProductions] = useState([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      const data = await getMyProductions();
      setProductions(data);
    } catch (err) {
      setError("Failed to load productions.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    document.title = "Dashboard — AeroCast";
    loadData();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await createProduction({ title });
      setTitle("");
      loadData();
    } catch {
      setError("Failed to create production.");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this production?")) return;
    try {
      await deleteProduction(id);
      loadData();
    } catch (err) {
      setError("Failed to delete.");
    }
  }

  return (
    <div className="dash-shell">
      <h1 className="dash-title">Control Room Dashboard</h1>
      <p className="dash-sub">
        Signed in as <strong>{user?.fullName || user?.username}</strong> · {user?.role}
      </p>

      {error && <div className="auth-card err" style={{ marginBottom: 16 }}>{error}</div>}

      {/* Create New Production */}
      <div className="panel">
        <div className="panel-title">New Production</div>
        <form onSubmit={handleCreate} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Show title (e.g., Champions League Final)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            style={{
              flex: 1,
              background: "var(--bg-recessed)",
              border: "1px solid var(--border-panel)",
              color: "var(--text-primary)",
              padding: "10px 12px",
              borderRadius: 8,
              fontFamily: "var(--font-ui)",
              fontSize: 14,
              outline: "none",
            }}
          />
          <button type="submit" className="btn btn-primary">Create</button>
        </form>
      </div>

      {/* Production List */}
      <h2 style={{ marginTop: 28, marginBottom: 14, fontSize: 14, textTransform: "uppercase", letterSpacing: 2, fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>
        My Productions
      </h2>

      {loading ? (
        <p style={{ color: "var(--text-muted)" }}>Loading...</p>
      ) : productions.length === 0 ? (
        <p style={{ color: "var(--text-muted)" }}>No productions yet. Create your first show above.</p>
      ) : (
        <div className="dash-grid">
          {productions.map((prod) => (
            <div key={prod._id} className="prod-card">
              <h3>{prod.title}</h3>
              <div className="meta">STATUS · {prod.status.toUpperCase()}</div>
              <div className="meta" style={{ marginTop: 4 }}>TOKEN · {prod.shareToken}</div>

              <div className="row">
                <button className="btn btn-success" onClick={() => navigate(`/productions/${prod._id}`)}>
                  Control Room
                </button>
                <button className="btn btn-danger" onClick={() => handleDelete(prod._id)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Dashboard;