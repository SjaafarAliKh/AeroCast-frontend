import { useState, useEffect } from "react";
import { useParams, Link } from "react-router";
import { getSourcesByProduction, addSource } from "../services/productionService";
import api from "../services/api";

function ProductionDetails() {
  const { id } = useParams();
  const [production, setProduction] = useState(null);
  const [sources, setSources] = useState([]);
  const [error, setError] = useState("");

  // Form state for adding a new source
  const [name, setName] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [type, setType] = useState("camera");

  // Control Room State
  const [pvwSource, setPvwSource] = useState(null);
  const [pgmSource, setPgmSource] = useState(null);

  async function loadData() {
    try {
      const prodRes = await api.get(`/productions/${id}`);
      setProduction(prodRes.data);

      const srcRes = await getSourcesByProduction(id);
      setSources(srcRes);
    } catch (err) {
      setError("Failed to load data.");
    }
  }

  useEffect(() => {
    loadData();
  }, [id]);

  async function handleAddSource(e) {
    e.preventDefault();
    try {
      await addSource(id, { name, videoUrl, type });
      setName("");
      setVideoUrl("");
      loadData();
    } catch (err) {
      setError("Failed to add source.");
    }
  }

  // CUT: directly assign PVW to PGM
  function handleCut() {
    if (pvwSource) {
      setPgmSource(pvwSource);
    }
  }

  // AUTO: take PVW to PGM after 1 second (basic crossfade simulation)
  function handleAuto() {
    if (!pvwSource) return;
    setTimeout(() => {
      setPgmSource(pvwSource);
    }, 1000);
  }

  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (!production) return <p>Loading...</p>;

  return (
    <div style={{ maxWidth: "1000px", margin: "20px auto", padding: "20px", background: "#1e1e1e", color: "white", borderRadius: "8px" }}>
      <Link to="/dashboard" style={{ color: "#4ade80" }}>← Back to Dashboard</Link>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "10px" }}>
        <h1>{production.title} - Control Room</h1>
        <span style={{ background: production.status === "live" ? "red" : "gray", padding: "5px 10px", borderRadius: "4px" }}>
          {production.status.toUpperCase()}
        </span>
      </div>

      {/* Control Room Monitors */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginTop: "20px" }}>
        {/* PVW Monitor */}
        <div style={{ border: "3px solid #10b981", padding: "10px", borderRadius: "8px", background: "black" }}>
          <h3 style={{ color: "#10b981", marginTop: 0 }}>PREVIEW (PVW)</h3>
          {pvwSource ? (
            <video
              key={pvwSource._id}
              src={pvwSource.videoUrl}
              autoPlay
              muted
              loop
              playsInline
              style={{ width: "100%", height: "200px", objectFit: "cover" }}
            />
          ) : (
            <div style={{ height: "200px", display: "flex", alignItems: "center", justifyContent: "center", color: "#666" }}>
              No Source Selected
            </div>
          )}
        </div>

        {/* PGM Monitor */}
        <div style={{ border: "3px solid #ef4444", padding: "10px", borderRadius: "8px", background: "black" }}>
          <h3 style={{ color: "#ef4444", marginTop: 0 }}>PROGRAM (PGM)</h3>
          {pgmSource ? (
            <video
              key={pgmSource._id}
              src={pgmSource.videoUrl}
              autoPlay
              muted
              loop
              playsInline
              style={{ width: "100%", height: "200px", objectFit: "cover" }}
            />
          ) : (
            <div style={{ height: "200px", display: "flex", alignItems: "center", justifyContent: "center", color: "#666" }}>
              ON AIR (No Source)
            </div>
          )}
        </div>
      </div>

      {/* Switcher Buttons */}
      <div style={{ marginTop: "20px", display: "flex", gap: "10px" }}>
        <button
          onClick={handleCut}
          disabled={!pvwSource}
          style={{ background: "red", color: "white", padding: "10px 20px", fontSize: "18px", fontWeight: "bold", border: "none", borderRadius: "5px", opacity: pvwSource ? 1 : 0.5 }}
        >
          CUT TO PGM
        </button>

        <button
          onClick={handleAuto}
          disabled={!pvwSource}
          style={{ background: "#f59e0b", color: "black", padding: "10px 20px", fontSize: "18px", fontWeight: "bold", border: "none", borderRadius: "5px", opacity: pvwSource ? 1 : 0.5 }}
        >
          AUTO (1s)
        </button>
      </div>

      {/* Sources List */}
      <h2 style={{ marginTop: "40px", borderBottom: "1px solid #444", paddingBottom: "10px" }}>Available Sources</h2>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "15px", marginTop: "20px" }}>
        {sources.map((src) => (
          <div
            key={src._id}
            style={{ border: pvwSource?._id === src._id ? "2px solid #10b981" : "1px solid #444", padding: "15px", borderRadius: "8px" }}
          >
            <h3>{src.name}</h3>
            <p>Type: {src.type}</p>
            <button
              onClick={() => setPvwSource(src)}
              style={{ background: "green", color: "white", padding: "5px 10px", border: "none", borderRadius: "4px" }}
            >
              Set to PVW
            </button>
          </div>
        ))}
      </div>

      {/* Add Source Form (Admin) */}
      <div style={{ background: "#333", padding: "20px", borderRadius: "8px", marginTop: "40px" }}>
        <h3>Add Video Source (Admin)</h3>
        <form onSubmit={handleAddSource} style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <input type="text" placeholder="Name (e.g., CAM1)" value={name} onChange={(e) => setName(e.target.value)} required style={{ padding: "8px" }} />
          <input type="text" placeholder="URL (e.g., /videos/cam1.mp4)" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} required style={{ padding: "8px", flex: 1 }} />
          <button type="submit" style={{ padding: "8px 15px", background: "blue", color: "white", border: "none" }}>Add</button>
        </form>
      </div>
    </div>
  );
}

export default ProductionDetails;