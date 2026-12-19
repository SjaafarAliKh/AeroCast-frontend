import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router";
import { QRCodeSVG } from "qrcode.react";
import api from "../services/api";
import {
  getSourcesByProduction,
  addSource,
  updateSource,
  deleteSource,
  updateProduction,
} from "../services/productionService";
import { createControlSocket } from "../services/socketService";

const pad = (n) => String(n).padStart(2, "0");

// Timecode since the current Program source went on air (HH:MM:SS:FF at 25 fps)
function useTimecode(startedAt) {
  const [tc, setTc] = useState("00:00:00:00");
  useEffect(() => {
    if (!startedAt) {
      setTc("00:00:00:00");
      return;
    }
    const start = new Date(startedAt).getTime();
    const timer = setInterval(() => {
      const ms = Math.max(0, Date.now() - start);
      const s = Math.floor(ms / 1000);
      setTc(
        `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(
          s % 60
        )}:${pad(Math.floor((ms % 1000) / 40))}`
      );
    }, 40);
    return () => clearInterval(timer);
  }, [startedAt]);
  return tc;
}

// One monitor (PVW or PGM) with a label bar. A "down" source shows color bars.
function Monitor({ kind, source, fadeTo, fading, tbar = 0, videoRef, fadeVideoRef, onVideoReady, onFadeReady }) {
  const down = source && source.status === "down";
  return (
    <div className={`monitor ${kind}`}>
      <div className="tag">{kind.toUpperCase()}</div>
      {!source && <div className="empty">No source</div>}
      {source && !down && (
        <video
          ref={videoRef}
          key={source._id}
          src={source.videoUrl}
          autoPlay
          muted
          loop
          playsInline
          onLoadedMetadata={onVideoReady}
        />
      )}
      {down && (
        <div className="bars">
          <span>NO SIGNAL</span>
        </div>
      )}
      {fadeTo && (
        <video
          ref={fadeVideoRef}
          key={`fade-${fadeTo._id}`}
          className={`cr-fade ${fading ? "go" : ""}`}
          src={fadeTo.videoUrl}
          autoPlay
          muted
          loop
          playsInline
          onLoadedMetadata={onFadeReady}
        />
      )}
      {kind === "pgm" && source && <span className="air">ON AIR</span>}
      <div className="umd">
        <span>{kind.toUpperCase()}</span>
        <span className={`tally ${kind}`}>{kind.toUpperCase()}</span>
        <span>{source?.name || "—"}</span>
      </div>
    </div>
  );
}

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
  const [pvwId, setPvwId] = useState(null);
  const [pgmId, setPgmId] = useState(null);
  const [fadeTo, setFadeTo] = useState(null);
  const [fading, setFading] = useState(false);

  const [socketConnected, setSocketConnected] = useState(false);
  const [takeLogs, setTakeLogs] = useState([]);

  const socketRef = useRef(null);
  const timerRef = useRef(null);
  const pvwVideoRef = useRef(null);
  const pgmVideoRef = useRef(null);
  const fadeVideoRef = useRef(null);
  const offsetRef = useRef(0);
  const programSyncRef = useRef(null);
  const previewAnchorRef = useRef(null);
  const fadeLockRef = useRef(false);
  const pgmIdRef = useRef(null);
  const pvwIdRef = useRef(null);
  const fadeToRef = useRef(null);
  const sourceTimesRef = useRef({});

  const [programSync, setProgramSync] = useState(null);
  const [previewAnchor, setPreviewAnchor] = useState(null);

  const pvw = sources.find((s) => s._id === pvwId) || null;
  const pgm = sources.find((s) => s._id === pgmId) || null;
  pgmIdRef.current = pgmId;
  pvwIdRef.current = pvwId;
  fadeToRef.current = fadeTo;
  previewAnchorRef.current = previewAnchor;
  const tc = useTimecode(pgm ? production?.programStartedAt : null);

  const [title, setTitle] = useState("");
  const [showPhone, setShowPhone] = useState(false);
  const [copied, setCopied] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [tbar, setTbar] = useState(0);

  async function loadData() {
    try {
      const prodRes = await api.get(`/productions/${id}`);
      setProduction(prodRes.data);
      setTitle(prodRes.data.title);

      const srcRes = await getSourcesByProduction(id);
      setSources(srcRes);

      // Load the PGM/PVW source saved on the server (if any)
      setPgmId(prodRes.data.pgmSourceId || null);
      setPvwId(prodRes.data.pvwSourceId || null);
    } catch {
      setError("Failed to load data.");
    }
  }

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    document.title = production?.title
      ? `${production.title} — AeroCast`
      : "Control Room — AeroCast";
  }, [production?.title]);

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

    socket.on("pgm_change", (state) => {
      if (state?.serverTime) offsetRef.current = state.serverTime - Date.now();
      programSyncRef.current = state;
      setProgramSync(state);
      if (!fadeLockRef.current && state?.pgmSourceId) {
        setPgmId(String(state.pgmSourceId));
        setProduction((p) =>
          p
            ? {
              ...p,
              pgmSourceId: state.pgmSourceId,
              programStartedAt: new Date(state.updatedAt).toISOString(),
            }
            : p
        );
      }
    });

    return () => socket.disconnect();
  }, [production?.shareToken]);

  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      clearTimeout(timerRef.current);
    };
  }, []);

  // Load existing take logs
  useEffect(() => {
    if (!production) return;
    api.get(`/productions/${id}/takes`)
      .then((res) => setTakeLogs(res.data))
      .catch(() => { });
  }, [production, id]);

  // Send a control event; shows an error if the socket is not connected
  function emit(event, payload) {
    const s = socketRef.current;
    if (!s?.connected) {
      setError("Not connected to the server.");
      return false;
    }
    s.emit(event, { productionId: id, ...payload });
    return true;
  }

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

  async function toggleStatus(src) {
    try {
      const updated = await updateSource(src._id, {
        status: src.status === "down" ? "ok" : "down",
      });
      setSources((prev) =>
        prev.map((s) => (s._id === updated._id ? updated : s))
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update the source.");
    }
  }

  async function handleDeleteSource(src) {
    if (!window.confirm(`Delete source ${src.name}?`)) return;
    try {
      await deleteSource(src._id);
      setSources((prev) => prev.filter((s) => s._id !== src._id));
      if (pgmId === src._id) setPgmId(null);
      if (pvwId === src._id) setPvwId(null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete the source.");
    }
  }

  async function saveTitle() {
    const next = title.trim();
    if (!next || next === production.title) {
      setTitle(production.title);
      return;
    }
    try {
      const updated = await updateProduction(id, { title: next });
      setProduction((p) => ({ ...p, title: updated.title }));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to rename the production.");
      setTitle(production.title);
    }
  }

  function copyLink(url) {
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }



  function handleTbar(value) {
    const v = Math.max(0, Math.min(100, Number(value)));
    setTbar(v);
    if (v >= 100) {
      handleCut();
      setTbar(0);
    }
  }

  function applyMonitorAudio(enabled) {
    if (pvwVideoRef.current) {
      pvwVideoRef.current.muted = true;
    }

    const activePgmVideo =
      fadeToRef.current && fadeVideoRef.current
        ? fadeVideoRef.current
        : pgmVideoRef.current;

    if (pgmVideoRef.current) {
      pgmVideoRef.current.muted =
        !enabled || activePgmVideo !== pgmVideoRef.current;
    }

    if (fadeVideoRef.current) {
      fadeVideoRef.current.muted =
        !enabled || activePgmVideo !== fadeVideoRef.current;
    }

    if (enabled && activePgmVideo) {
      activePgmVideo.play().catch(() => {});
    }
  }

  function toggleControlRoomAudio() {
    setAudioEnabled((prev) => {
      const next = !prev;
      applyMonitorAudio(next);
      return next;
    });
  }

  useEffect(() => {
    applyMonitorAudio(audioEnabled);
  }, [audioEnabled, pvwId, pgmId, fadeTo?._id, fading]);

  function selectPvw(sourceId) {
    const prevId = pvwIdRef.current;
    const prevVideo = pvwVideoRef.current;
    if (prevId && prevVideo && Number.isFinite(prevVideo.currentTime)) {
      sourceTimesRef.current[prevId] = {
        currentTime: prevVideo.currentTime,
        updatedAt: Date.now(),
      };
    }

    setPvwId(sourceId);
    // Persist the preview source (silent if the socket is offline)
    if (socketRef.current?.connected) {
      socketRef.current.emit("set_pvw", { productionId: id, sourceId });
    }
  }

  function expectedMediaTime(state, offsetMs = 0) {
    const playbackRate = state.playbackRate ?? 1;
    const elapsed =
      state.isPlaying === false
        ? 0
        : Math.max(0, (Date.now() + offsetMs - (state.updatedAt || Date.now())) / 1000);
    return (state.currentTime ?? 0) + elapsed * playbackRate;
  }

  function seekVideo(video, state, offsetMs) {
    if (!video || !state) return;
    let target = expectedMediaTime(state, offsetMs);
    if (Number.isFinite(video.duration) && video.duration > 0) {
      target = target % video.duration;
    }
    if (!Number.isFinite(target)) return;
    if (Math.abs((video.currentTime || 0) - target) > 0.25) {
      video.currentTime = target;
    }
    if (typeof state.playbackRate === "number") video.playbackRate = state.playbackRate;
    if (state.isPlaying !== false) video.play().catch(() => { });
    else video.pause();
  }

  function seekProgramVideo() {
    const state = programSyncRef.current;
    if (!state || String(state.pgmSourceId) !== String(pgmIdRef.current)) return;
    seekVideo(pgmVideoRef.current, state, offsetRef.current);
  }

  function seekPreviewVideo() {
    const video = pvwVideoRef.current;
    const currentPvwId = pvwIdRef.current;
    if (!video || !currentPvwId) return;

    const anchor = previewAnchorRef.current;
    if (anchor && String(anchor.sourceId) === String(currentPvwId)) {
      seekVideo(video, anchor, 0);
      return;
    }

    const saved = sourceTimesRef.current[currentPvwId];
    if (!saved) return;

    const elapsed = Math.max(0, (Date.now() - saved.updatedAt) / 1000);
    let target = (saved.currentTime || 0) + elapsed;
    if (Number.isFinite(video.duration) && video.duration > 0) {
      target = target % video.duration;
    }
    if (Number.isFinite(target) && Math.abs((video.currentTime || 0) - target) > 0.25) {
      video.currentTime = target;
    }
    video.play().catch(() => { });
  }

  function seekFadeVideo() {
    const state = programSyncRef.current;
    const incoming = fadeToRef.current;
    if (!state || !incoming || String(state.pgmSourceId) !== String(incoming._id)) return;
    seekVideo(fadeVideoRef.current, state, offsetRef.current);
  }

  useEffect(() => {
    seekProgramVideo();
  }, [programSync, pgmId]);

  useEffect(() => {
    seekPreviewVideo();
  }, [previewAnchor, pvwId]);

  useEffect(() => {
    seekFadeVideo();
  }, [programSync, fadeTo]);

  function capturePgmAnchor(sourceId) {
    if (!sourceId) return null;
    const video = pgmVideoRef.current;
    const currentTime = video ? video.currentTime : 0;
    sourceTimesRef.current[sourceId] = {
      currentTime,
      updatedAt: Date.now(),
    };
    return {
      sourceId,
      currentTime,
      playbackRate: video ? video.playbackRate : 1,
      isPlaying: video ? !video.paused && !video.ended : true,
      updatedAt: Date.now(),
    };
  }

  function emitTake(sourceId, action) {
    if (sourceId === pgmId) return false;
    const video = pvwVideoRef.current;
    const currentTime = video ? video.currentTime : 0;
    const playbackRate = video ? video.playbackRate : 1;
    const isPlaying = video ? !video.paused && !video.ended : true;
    const event = action === "AUTO" ? "auto_pgm" : "cut_pgm";
    return emit(event, { sourceId, currentTime, playbackRate, isPlaying });
  }

  function commitProgram(sourceId, previousId, anchor) {
    setPgmId(sourceId);
    setProduction((p) => ({
      ...p,
      pgmSourceId: sourceId,
      programStartedAt: new Date().toISOString(),
    }));
    if (previousId && anchor) {
      setPreviewAnchor(anchor);
      selectPvw(previousId);
    }
  }

  // CUT: PVW goes to PGM and the old PGM goes to PVW (like a real switcher)
  function handleCut() {
    if (!pvw || fadeTo) return;
    const previous = pgmId;
    const anchor = capturePgmAnchor(previous);
    if (!emitTake(pvw._id, "CUT")) return;
    commitProgram(pvw._id, previous, anchor);
  }

  // AUTO: broadcast at the press, and run the one-second dissolve in parallel
  function handleAuto() {
    if (!pvw || fadeTo) return;
    const target = pvw;
    const previous = pgmId;
    const anchor = capturePgmAnchor(previous);
    if (!emitTake(target._id, "AUTO")) return;
    fadeLockRef.current = true;
    setFadeTo(target);
    setTbar(0);
    requestAnimationFrame(() => setFading(true));
    let v = 0;
    const step = 100 / 50; // 50 frames = 1s
    const interval = setInterval(() => {
      v += step;
      if (v >= 100) {
        clearInterval(interval);
        const fadeTime = fadeVideoRef.current?.currentTime;
        fadeLockRef.current = false;
        setFading(false);
        commitProgram(target._id, previous, anchor);
        if (
          pgmVideoRef.current &&
          Number.isFinite(fadeTime) &&
          Math.abs((pgmVideoRef.current.currentTime || 0) - fadeTime) > 0.25
        ) {
          pgmVideoRef.current.currentTime = fadeTime;
        }
        setFadeTo(null);
        setTbar(0);
      } else {
        setTbar(Math.round(v));
      }
    }, 20);
    timerRef.current = interval;
  }

  // Keyboard shortcuts: 1-9 select PVW, Space = CUT, A = AUTO, M = Audio toggle  
  useEffect(() => {
    function onKey(e) {
      const tag = e.target.tagName;
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(tag) ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      if (e.code === "Space") {
        if (tag === "BUTTON") return;
        e.preventDefault();
        handleCut();
      } else if (e.key.toLowerCase() === "a") {
        handleAuto();
      } else if (e.key.toLowerCase() === "m") {
        toggleControlRoomAudio();
      } else if (/^[1-9]$/.test(e.key) && sources[Number(e.key) - 1]) {
        selectPvw(sources[Number(e.key) - 1]._id);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sources, pvw, pgm, fadeTo, toggleControlRoomAudio]);

  if (error && !production) return <div className="cr-shell"><div className="auth-card err">{error}</div></div>;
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
        {/* Production title */}

        <div>
          <div className="title-sub">Control Room</div>
          <input
            className="cr-title-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            aria-label="Production title"
          />
        </div>

        {/* Connection, Audio and Timecode */}
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div className="chip">
            <span className={`dot ${socketConnected ? "on" : "off"}`} />
            {socketConnected ? "CONNECTED" : "DISCONNECTED"}
          </div>
          <div className="chip">{pgm ? "LIVE" : production.status.toUpperCase()}</div>
          <button
            type="button"
            className={`btn btn-ghost ${audioEnabled ? "is-on" : ""}`}
            onClick={toggleControlRoomAudio}
            aria-pressed={audioEnabled}
            title={audioEnabled ? "Mute PGM audio" : "Unmute PGM audio"}
          >
            {audioEnabled ? "🔊 PGM Audio On" : "🔇 PGM Muted"}
          </button>
          <div className="cr-tc" aria-label="Time on air">{tc}</div>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="cr-error" role="alert">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Dismiss">×</button>
        </div>
      )}

      {/* Monitors */}
      <div className="monitors">
        <Monitor
          kind="pvw"
          source={pvw}
          videoRef={pvwVideoRef}
          onVideoReady={seekPreviewVideo}
        />
        <Monitor
          kind="pgm"
          source={pgm}
          fadeTo={fadeTo}
          fading={fading}
          tbar={tbar}
          videoRef={pgmVideoRef}
          fadeVideoRef={fadeVideoRef}
          onVideoReady={seekProgramVideo}
          onFadeReady={seekFadeVideo}
        />
      </div>

      {/* 4-CAM Sources */}
      <div className="src-grid" style={{ marginTop: 16 }}>
        {sources.map((src) => {
          const isPgm = src._id === pgmId;
          const isPvw = src._id === pvwId;
          const status = isPgm ? "PGM" : isPvw ? "PVW" : "STBY";
          const className = isPgm ? "is-pgm" : isPvw ? "is-pvw" : "";
          const syncVideo = (el) => {
            if (!el) return;
            if (isPgm && pgmVideoRef.current && Number.isFinite(pgmVideoRef.current.currentTime)) {
              if (Math.abs((el.currentTime || 0) - pgmVideoRef.current.currentTime) > 0.35) {
                el.currentTime = pgmVideoRef.current.currentTime;
              }
            } else if (isPvw && pvwVideoRef.current && Number.isFinite(pvwVideoRef.current.currentTime)) {
              if (Math.abs((el.currentTime || 0) - pvwVideoRef.current.currentTime) > 0.35) {
                el.currentTime = pvwVideoRef.current.currentTime;
              }
            }
          };
          return (
            <div key={src._id} className={`src-card ${className}`}>
              <div className="src-thumb">
                {src.status === "down" ? (
                  <div className="bars">
                    <span>NO SIGNAL</span>
                  </div>
                ) : (
                  <video
                    key={src._id}
                    src={src.videoUrl}
                    autoPlay
                    muted
                    loop
                    playsInline
                    onLoadedMetadata={(e) => syncVideo(e.currentTarget)}
                    onTimeUpdate={(e) => syncVideo(e.currentTarget)}
                  />
                )}
                <span className={`src-tally ${className}`}>{status}</span>
              </div>
              <div className="src-label">{src.name}</div>
            </div>
          );
        })}
      </div>

      {/* Switcher */}
      <div className="switcher">
        <button className="btn btn-danger" onClick={handleCut} disabled={!pvw || !!fadeTo}>
          CUT
        </button>
        <button className="btn btn-amber" onClick={handleAuto} disabled={!pvw || !!fadeTo}>
          AUTO
        </button>
        <div className="tbar-wrap">
          <label htmlFor="tbar" className="tbar-label">T-BAR</label>
          <input
            id="tbar"
            type="range"
            min="0"
            max="100"
            value={tbar}
            onChange={(e) => handleTbar(e.target.value)}
            disabled={!pvw || !!fadeTo}
            className="tbar-slider"
          />
          <span className="tbar-value">{tbar}%</span>
        </div>
      </div>

      <div className="cr-hint">Keys: 1-9 select PVW · Space CUT · A AUTO · M Audio</div>

      {pgm && (
        <div className="panel" style={{ marginTop: 14, padding: 12 }}>
          <div className="panel-title" style={{ marginBottom: 8 }}>Instant Replay (PGM)</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                const v = pgmVideoRef.current;
                if (!v) return;
                v.currentTime = Math.max(0, (v.currentTime || 0) - 5);
                socketRef.current?.emit("pgm_sync", {
                  productionId: id,
                  sourceId: pgm._id,
                  currentTime: v.currentTime,
                  playbackRate: v.playbackRate || 1,
                  isPlaying: !v.paused,
                });
              }}
            >
              -5s Replay
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                const v = pgmVideoRef.current;
                if (!v) return;
                if (v.paused) v.play().catch(() => { });
                else v.pause();
                socketRef.current?.emit("pgm_sync", {
                  productionId: id,
                  sourceId: pgm._id,
                  currentTime: v.currentTime || 0,
                  playbackRate: v.playbackRate || 1,
                  isPlaying: !v.paused,
                });
              }}
            >
              Play / Pause
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                const v = pgmVideoRef.current;
                if (!v) return;
                v.playbackRate = v.playbackRate === 0.5 ? 1 : 0.5;
                socketRef.current?.emit("pgm_sync", {
                  productionId: id,
                  sourceId: pgm._id,
                  currentTime: v.currentTime || 0,
                  playbackRate: v.playbackRate,
                  isPlaying: !v.paused,
                });
              }}
            >
              0.5x / 1x
            </button>
            <button
              type="button"
              className="btn btn-amber"
              onClick={() => {
                const v = pgmVideoRef.current;
                const state = programSyncRef.current;
                if (!v || !state) return;

                let target = expectedMediaTime(state, offsetRef.current);
                if (Number.isFinite(v.duration) && v.duration > 0) {
                  target = target % v.duration;
                }
                if (Number.isFinite(target)) {
                  v.currentTime = target;
                }
                v.playbackRate = 1;
                v.play().catch(() => { });

                socketRef.current?.emit("pgm_sync", {
                  productionId: id,
                  sourceId: pgm._id,
                  currentTime: v.currentTime || 0,
                  playbackRate: 1,
                  isPlaying: true,
                });
              }}
            >
              Live Edge
            </button>
          </div>
        </div>
      )}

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

      {/* Sources */}
      <div className="panel" style={{ marginTop: 20 }}>
        <div className="panel-title">Available Sources</div>
        {sources.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>No sources yet.</p>
        ) : (
          <div className="src-grid">
            {sources.map((src) => (
              <div
                key={src._id}
                className={`src-card ${pvwId === src._id ? "active" : ""}`}
              >
                <h4>{src.name}</h4>
                <div className="t">{src.type}</div>
                <span className={`status ${src.status}`}>
                  {src.status === "down" ? "● OFF AIR" : "● SIGNAL OK"}
                </span>
                <button
                  className="btn btn-success"
                  style={{ width: "100%", padding: "6px 10px", fontSize: 12 }}
                  onClick={() => selectPvw(src._id)}
                >
                  Set to PVW
                </button>
                <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                  <button
                    className="btn btn-ghost"
                    style={{ flex: 1, padding: "4px 8px", fontSize: 11 }}
                    onClick={() => toggleStatus(src)}
                  >
                    {src.status === "down" ? "Set OK" : "Set DOWN"}
                  </button>
                  <button
                    className="btn btn-danger"
                    style={{ padding: "4px 8px", fontSize: 11 }}
                    onClick={() => handleDeleteSource(src)}
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* QR */}
      <div className="panel" style={{ marginTop: 20 }}>
        <div className="panel-title">Audience QR Code</div>
        <div className="qr-wrap">
          <div className="qr-frame">
            <QRCodeSVG value={viewerUrl} size={180} />
          </div>
          <div className="qr-link">{viewerUrl}</div>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 12 }}>
            <button className="btn btn-ghost" onClick={() => copyLink(viewerUrl)}>
              {copied ? "Copied" : "Copy link"}
            </button>
            <a className="btn btn-ghost" href={viewerUrl} target="_blank" rel="noreferrer">
              Open
            </a>
          </div>
        </div>
      </div>

      {/* iframe preview */}
      <div className="panel" style={{ marginTop: 20 }}>
        <div className="panel-title">Audience Preview</div>
        <label style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12, fontSize: 13, color: "var(--text-muted)" }}>
          <input type="checkbox" checked={showPhone} onChange={(e) => setShowPhone(e.target.checked)} />
          Show live preview (what viewers see)
        </label>
        {showPhone && (
          <div className="cr-phone">
            <div className="cr-phone-top">LIVE · AUDIENCE VIEW</div>
            <iframe title="Audience preview" src={viewerUrl} allow="autoplay" />
          </div>
        )}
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