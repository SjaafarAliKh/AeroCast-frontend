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

  // Source form
  const [name, setName] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [type, setType] = useState("camera");

  // Control room
  const [pvwSource, setPvwSource] = useState(null);
  const [pgmSource, setPgmSource] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const socketRef = useRef(null);
  const [takeLogs, setTakeLogs] = useState([]);

  async function loadData() {
    try {
      const prodRes = await api.get(`/productions/${id}`);
      setProduction(prodRes.data);

      const srcRes = await getSourcesByProduction(id);
      setSources(srcRes);

      // Load the PGM source saved on the server (if any)
      if (prodRes.data.pgmSourceId) {
        const pgm = srcRes.find((s) => s._id === prodRes.data.pgmSourceId);
        setPgmSource(pgm || null);
      }
    } catch {
      setError("Failed to load data.");
    }
  }

  useEffect(() => {
    loadData();
  }, [id]);

  // Socket connection (depends only on shareToken)
  useEffect(() => {
    if (!production?.shareToken) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    const socket = createControlSocket(token);
    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketConnected(true);
      socket.emit("join_control", { shareToken: production.shareToken });
    });

    socket.on("disconnect", () => setSocketConnected(false));

    socket.on("control_error", (data) => {
      setError(data.message || "Socket error");
    });

    socket.on("take_logged", (log) => {
      setTakeLogs((prev) => [log, ...prev]);
    });

    return () => socket.disconnect();
  }, [production?.shareToken]);

  // Load existing take logs
  useEffect(() => {
    if (!production) return;
    api.get(`/productions/${id}/takes`)
      .then((res) => setTakeLogs(res.data))
      .catch(() => {});
  }, [production, id]);

  async function handleAddSource(e) {
    e.preventDefault();
    try {
      await addSource(id, { name, videoUrl, type });
      setName("");
      setVideoUrl("");
      loadData();
    } catch {
      setError("Failed to add source.");
    }
  }

  function handleCut() {
    if (!pvwSource) return;
    if (!socketRef.current?.connected) {
      return setError("Not connected to the server.");
    }

    setPgmSource(pvwSource);
    socketRef.current.emit("cut_pgm", {
      productionId: id,
      sourceId: pvwSource._id,
      currentTime: 0,
      playbackRate: 1,
      isPlaying: true,
    });
  }

  function handleAuto() {
    if (!pvwSource) return;
    if (!socketRef.current?.connected) {
      return setError("Not connected to the server.");
    }

    setTimeout(() => {
      setPgmSource(pvwSource);
      socketRef.current.emit("auto_pgm", {
        productionId: id,
        sourceId: pvwSource._id,
        currentTime: 0,
        playbackRate: 1,
        isPlaying: true,
        durationMs: 1000,
      });
    }, 1000);
  }

  if (error) return <div className="cr-shell"><div className="auth-card err">{error}</div></div>;
  if (!production) return <div className="cr-shell"><p style={{ color: "var(--text-muted)" }}>Loading...</p></div>;

  const viewerUrl = `${window.location.origin}/watch/${production.shareToken}`;

  // Helper to resolve source name in TakeLog
  const sourceName = (log) =>
    log.source?.name ||
    sources.find((s) => s._id === log.source)?.name ||
    "Unknown";

  const performedBy = (log) => log.performedBy?.username || "You";

  return (
    <div className="cr-shell">
      <Link to="/dashboard" style={{ color: "var(--accent)", textDecoration: "none", fontSize: 13 }}>
        ← Back to Dashboard
      </Link>

      <div className="cr-header" style={{ marginTop: 12 }}>
        <div>
          <div className="title-sub">Control Room</div>
          <h1>{production.title}</h1>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div className="chip">
            <span className={`dot ${socketConnected ? "on" : "off"}`} />
            {socketConnected ? "CONNECTED" : "DISCONNECTED"}
          </div>
          <div className="chip">{production.status.toUpperCase()}</div>
        </div>
      </div>

      {/* Monitors */}
      <div className="monitors">
        <div className={`monitor ${pvwSource ? "pvw" : ""}`}>
          <div className="tag">PVW</div>
          {pvwSource ? (
            <video key={pvwSource._id} src={pvwSource.videoUrl} autoPlay muted loop playsInline />
          ) : (
            <div className="empty">No Source Selected</div>
          )}
          <div className="umd">
            <span>PREVIEW</span>
            <span className="tally pvw">PVW</span>
            <span>{pvwSource?.name || "—"}</span>
          </div>
        </div>

        <div className={`monitor ${pgmSource ? "pgm" : ""}`}>
          <div className="tag">PGM</div>
          {pgmSource ? (
            <video key={pgmSource._id} src={pgmSource.videoUrl} autoPlay muted loop playsInline />
          ) : (
            <div className="empty">ON AIR — No Source</div>
          )}
          <div className="umd">
            <span>PROGRAM</span>
            <span className="tally pgm">PGM</span>
            <span>{pgmSource?.name || "—"}</span>
          </div>
        </div>
      </div>

      {/* Switcher */}
      <div className="switcher">
        <button className="btn btn-danger" onClick={handleCut} disabled={!pvwSource}>
          CUT → PGM
        </button>
        <button className="btn btn-amber" onClick={handleAuto} disabled={!pvwSource}>
          AUTO (1s)
        </button>
      </div>

      {/* Sources */}
      <div className="panel" style={{ marginTop: 24 }}>
        <div className="panel-title">Available Sources</div>
        {sources.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>No sources yet. Add one below.</p>
        ) : (
          <div className="src-grid">
            {sources.map((src) => (
              <div key={src._id} className={`src-card ${pvwSource?._id === src._id ? "active" : ""}`}>
                <h4>{src.name}</h4>
                <div className="t">{src.type}</div>
                <button className="btn btn-success" style={{ width: "100%", padding: "6px 10px", fontSize: 12 }} onClick={() => setPvwSource(src)}>
                  Set to PVW
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Source */}
      <div className="panel" style={{ marginTop: 20 }}>
        <div className="panel-title">Add Video Source</div>
        <form onSubmit={handleAddSource} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Name (e.g., CAM01)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{ padding: "10px 12px", background: "var(--bg-recessed)", border: "1px solid var(--border-panel)", color: "var(--text-primary)", borderRadius: 8, flex: "0 0 180px" }}
          />
          <input
            type="text"
            placeholder="URL (e.g., https://.../cam1.mp4)"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            required
            style={{ padding: "10px 12px", background: "var(--bg-recessed)", border: "1px solid var(--border-panel)", color: "var(--text-primary)", borderRadius: 8, flex: 1 }}
          />
          <button type="submit" className="btn btn-primary">Add Source</button>
        </form>
      </div>

      {/* QR */}
      <div className="panel" style={{ marginTop: 20 }}>
        <div className="panel-title">Audience QR Code</div>
        <div className="qr-wrap">
          <div className="qr-frame">
            <QRCodeSVG value={viewerUrl} size={180} />
          </div>
          <div className="qr-link">{viewerUrl}</div>
        </div>
      </div>

      {/* TakeLog */}
      <div className="panel" style={{ marginTop: 20 }}>
        <div className="panel-title">Take Log</div>
        {takeLogs.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>No transitions recorded yet.</p>
        ) : (
          <div className="log-list">
            {takeLogs.map((log) => (
              <div key={log._id} className="log-row">
                <span className={`badge ${log.action}`}>{log.action}</span>
                <span>→ {sourceName(log)}</span>
                <span className="who">
                  {performedBy(log)} · {new Date(log.createdAt).toLocaleTimeString()}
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