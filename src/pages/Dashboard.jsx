import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router";
import { getMyProductions, createProduction, deleteProduction } from "../services/productionService";
import { useAuth } from "../context/AuthContext";

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [productions, setProductions] = useState([]);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("match");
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
    loadData();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await createProduction({ title, type });
      setTitle(""); 
      loadData();   
    } catch (err) {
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
    <div style={{ maxWidth: "800px", margin: "40px auto", padding: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h1>AeroCast Dashboard</h1>
        <div>
          <span style={{ marginRight: "15px" }}>Welcome, {user?.fullName} ({user?.role})</span>
          <button onClick={logout} style={{ padding: "5px 10px", background: "#ef4444", color: "white", border: "none", borderRadius: "4px" }}>Logout</button>
        </div>
      </div>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {/* Create Production Form */}
      <div style={{ background: "#f4f4f4", padding: "20px", borderRadius: "8px", marginBottom: "20px" }}>
        <h2>Create New Show</h2>
        <form onSubmit={handleCreate} style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <input 
            type="text" 
            placeholder="Show Title (e.g., Champions League)" 
            value={title} 
            onChange={(e) => setTitle(e.target.value)} 
            required 
            style={{ padding: "8px", flex: 1 }}
          />
          <select value={type} onChange={(e) => setType(e.target.value)} style={{ padding: "8px" }}>
            <option value="match">Match</option>
            <option value="studio">Studio</option>
          </select>
          <button type="submit" style={{ padding: "8px 15px", background: "blue", color: "white", border: "none", borderRadius: "4px" }}>Create</button>
        </form>
      </div>

      {/* Production List */}
      <h2>My Productions</h2>
      {loading ? (
        <p>Loading...</p>
      ) : productions.length === 0 ? (
        <p>No productions created yet.</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
          {productions.map((prod) => (
            <div key={prod._id} style={{ border: "1px solid #ccc", padding: "15px", borderRadius: "8px" }}>
              <h3>{prod.title}</h3>
              <p>Type: {prod.type?.toUpperCase() || "N/A"}</p>
              <p>Status: {prod.status}</p>
              
              <div style={{ marginTop: "15px", display: "flex", gap: "10px" }}>
                {/* هذا هو الزر الذي كان يسبب المشكلة، تم وضعه في مكانه الصحيح داخل الـ map */}
                <button 
                  onClick={() => navigate(`/productions/${prod._id}`)} 
                  style={{ background: "green", color: "white", border: "none", padding: "5px 10px", borderRadius: "4px", cursor: "pointer" }}
                >
                  Manage Sources
                </button>
                
                <button 
                  onClick={() => handleDelete(prod._id)} 
                  style={{ background: "red", color: "white", border: "none", padding: "5px 10px", borderRadius: "4px", cursor: "pointer" }}
                >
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