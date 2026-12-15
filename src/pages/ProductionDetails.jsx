import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router";
import { getSourcesByProduction, addSource } from "../services/productionService";
import { createControlSocket } from "../services/socketService";
import { QRCodeSVG } from "qrcode.react";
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

  // Socket state
  const [socketConnected, setSocketConnected] = useState(false);
  const socketRef = useRef(null);

  // TakeLog state
  const [takeLogs, setTakeLogs] = useState([]);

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


  // Connect to Socket.io /control when production loads
  useEffect(() => {
    if (!production || !production.shareToken) return;

    const token = localStorage.getItem("token");
    if (!token) return;

    const socket = createControlSocket(token);
    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketConnected(true);
      socket.emit("join_control", { shareToken: production.shareToken });
    });

    socket.on("disconnect", () => {
      setSocketConnected(false);
    });

    socket.on("control_error", (data) => {
      setError(data.message || "Socket error");
    });

    // Receive new TakeLog entries from the server and prepend them
    socket.on("take_logged", (log) => {
      // The log returned from the server may not be populated with source/performedBy,
      // so we enrich it locally using the sources list.
      const source = sources.find((s) => s._id === log.source);
      const enriched = {
        ...log,
        source: source || { name: "Unknown", _id: log.source },
        performedBy: { username: "You", _id: log.performedBy },
      };

      setTakeLogs((prev) => [enriched, ...prev]);
    });

    return () => {
      socket.disconnect();
    };
  }, [production, sources]);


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
    if (!pvwSource) return;

    setPgmSource(pvwSource);

    if (socketRef.current && production) {
      socketRef.current.emit("cut_pgm", {
        productionId: id,
        sourceId: pvwSource._id,
        currentTime: 0,
        playbackRate: 1,
        isPlaying: true,
      });
    }
  }

  // AUTO: take PVW to PGM after 1 second
  function handleAuto() {
    if (!pvwSource) return;

    setTimeout(() => {
      setPgmSource(pvwSource);

      if (socketRef.current && production) {
        socketRef.current.emit("auto_pgm", {
          productionId: id,
          sourceId: pvwSource._id,
          currentTime: 0,
          playbackRate: 1,
          isPlaying: true,
          durationMs: 1000,
        });
      }
    }, 1000);
  }

  // Load TakeLogs on mount
  async function loadTakeLogs() {
    try {
      const res = await api.get(`/productions/${id}/takes`);
      setTakeLogs(res.data);
    } catch (err) {
      console.error("Failed to load take logs:", err);
    }
  }

  useEffect(() => {
    if (production) loadTakeLogs();
  }, [production]);

  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (!production) return <p>Loading...</p>;

  const viewerUrl = `${window.location.origin}/watch/${production.shareToken}`;

  return (
    <div style={{ maxWidth: "1000px", margin: "20px auto", padding: "20px", background: "#1e1e1e", color: "white", borderRadius: "8px" }}>
      <Link to="/dashboard" style={{ color: "#4ade80" }}>← Back to Dashboard</Link>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "10px" }}>
        <h1>{production.title} - Control Room</h1>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <span style={{
            width: "10px", height: "10px", borderRadius: "50%",
            background: socketConnected ? "#22c55e" : "#ef4444",
            boxShadow: socketConnected ? "0 0 10px #22c55e" : "0 0 10px #ef4444",
          }} />
          <span style={{ fontSize: "12px" }}>{socketConnected ? "SOCKET CONNECTED" : "SOCKET DISCONNECTED"}</span>
          <span style={{ background: production.status === "live" ? "red" : "gray", padding: "5px 10px", borderRadius: "4px" }}>
            {production.status.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Monitors */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginTop: "20px" }}>
        {/* PVW */}
        <div style={{ border: "3px solid #10b981", padding: "10px", borderRadius: "8px", background: "black" }}>
          <h3 style={{ color: "#10b981", marginTop: 0 }}>PREVIEW (PVW)</h3>
          {pvwSource ? (
            <video key={pvwSource._id} src={pvwSource.videoUrl} autoPlay muted loop playsInline style={{ width: "100%", height: "200px", objectFit: "cover" }} />
          ) : (
            <div style={{ height: "200px", display: "flex", alignItems: "center", justifyContent: "center", color: "#666" }}>No Source Selected</div>
          )}
        </div>

        {/* PGM */}
        <div style={{ border: "3px solid #ef4444", padding: "10px", borderRadius: "8px", background: "black" }}>
          <h3 style={{ color: "#ef4444", marginTop: 0 }}>PROGRAM (PGM)</h3>
          {pgmSource ? (
            <video key={pgmSource._id} src={pgmSource.videoUrl} autoPlay muted loop playsInline style={{ width: "100%", height: "200px", objectFit: "cover" }} />
          ) : (
            <div style={{ height: "200px", display: "flex", alignItems: "center", justifyContent: "center", color: "#666" }}>ON AIR (No Source)</div>
          )}
        </div>
      </div>

      {/* Buttons */}
      <div style={{ marginTop: "20px", display: "flex", gap: "10px" }}>
        <button onClick={handleCut} disabled={!pvwSource} style={{ background: "red", color: "white", padding: "10px 20px", fontSize: "18px", fontWeight: "bold", border: "none", borderRadius: "5px", opacity: pvwSource ? 1 : 0.5 }}>
          CUT TO PGM
        </button>
        <button onClick={handleAuto} disabled={!pvwSource} style={{ background: "#f59e0b", color: "black", padding: "10px 20px", fontSize: "18px", fontWeight: "bold", border: "none", borderRadius: "5px", opacity: pvwSource ? 1 : 0.5 }}>
          AUTO (1s)
        </button>
      </div>

      {/* Sources */}
      <h2 style={{ marginTop: "40px", borderBottom: "1px solid #444", paddingBottom: "10px" }}>Available Sources</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "15px", marginTop: "20px" }}>
        {sources.map((src) => (
          <div key={src._id} style={{ border: pvwSource?._id === src._id ? "2px solid #10b981" : "1px solid #444", padding: "15px", borderRadius: "8px" }}>
            <h3>{src.name}</h3>
            <p>Type: {src.type}</p>
            <button onClick={() => setPvwSource(src)} style={{ background: "green", color: "white", padding: "5px 10px", border: "none", borderRadius: "4px" }}>Set to PVW</button>
          </div>
        ))}
      </div>

      {/* Add Source Form */}
      <div style={{ background: "#333", padding: "20px", borderRadius: "8px", marginTop: "40px" }}>
        <h3>Add Video Source (Admin)</h3>
        <form onSubmit={handleAddSource} style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <input type="text" placeholder="Name (e.g., CAM01)" value={name} onChange={(e) => setName(e.target.value)} required style={{ padding: "8px" }} />
          <input type="text" placeholder="URL (e.g., /videos/cam1.mp4)" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} required style={{ padding: "8px", flex: 1 }} />
          <button type="submit" style={{ padding: "8px 15px", background: "blue", color: "white", border: "none" }}>Add</button>
        </form>
      </div>

      {/* QR Code Section */}
      <div style={{ background: "#333", padding: "20px", borderRadius: "8px", marginTop: "40px", textAlign: "center" }}>
        <h3>📱 Audience QR Code</h3>
        <p style={{ color: "#aaa", marginBottom: "15px" }}>
          Scan to watch the live Program feed on your phone.
        </p>
        <div style={{ display: "inline-block", background: "white", padding: "15px", borderRadius: "8px" }}>
          <QRCodeSVG value={viewerUrl} size={200} />
        </div>
        <p style={{ marginTop: "15px", fontFamily: "monospace", fontSize: "12px", color: "#4ade80" }}>
          {viewerUrl}
        </p>
      </div>

      {/* Take Log Section */}
      <div style={{ background: "#333", padding: "20px", borderRadius: "8px", marginTop: "40px" }}>
        <h3>📋 Take Log</h3>
        <p style={{ color: "#aaa", marginBottom: "15px" }}>
          History of CUT and AUTO transitions.
        </p>
        {takeLogs.length === 0 ? (
          <p style={{ color: "#666" }}>No transitions recorded yet.</p>
        ) : (
          <div style={{ maxHeight: "300px", overflowY: "auto" }}>
            {takeLogs.map((log) => (
              <div key={log._id} style={{ padding: "10px", borderBottom: "1px solid #444", display: "flex", justifyContent: "space-between" }}>
                <span>
                  <strong>{log.action}</strong> → {log.source?.name || "Unknown"} ({log.performedBy?.username || "Unknown"})
                </span>
                <span style={{ color: "#888", fontSize: "12px" }}>
                  {new Date(log.createdAt).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


export default ProductionDetails;