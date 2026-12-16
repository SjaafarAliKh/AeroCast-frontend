import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { createViewerSocket } from "../services/socketService";

function ViewerPage() {
  const { shareToken } = useParams();
  const [pgm, setPgm] = useState(null);
  const [connected, setConnected] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);

  const videoRef = useRef(null);
  const socketRef = useRef(null);
  const offsetRef = useRef(0); // serverTime - localTime (ms)

  // Connect + listen
  useEffect(() => {
    const socket = createViewerSocket();
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      socket.emit("join_room", shareToken);
    });

    socket.on("disconnect", () => setConnected(false));

    socket.on("pgm_change", (state) => {
      if (state.serverTime) {
        offsetRef.current = state.serverTime - Date.now();
      }
      setPgm(state);
    });

    socket.on("playback_sync", (state) => {
      setPgm((prev) => ({ ...prev, ...state }));
    });

    return () => socket.disconnect();
  }, [shareToken]);

  // Sync video position when metadata loads
  function syncTo(video, state) {
    const elapsed = Math.max(
      0,
      (Date.now() + offsetRef.current - (state.updatedAt || Date.now())) / 1000
    );
    const rate = state.playbackRate || 1;
    const target = (state.currentTime || 0) + elapsed * rate;

    if (video.duration) {
      video.currentTime = target % video.duration;
    } else {
      video.currentTime = target;
    }
  }

  // Play/pause + rate (position handled by syncTo)
  useEffect(() => {
    if (!videoRef.current || !pgm) return;
    const video = videoRef.current;
    if (typeof pgm.playbackRate === "number") video.playbackRate = pgm.playbackRate;

    if (pgm.isPlaying !== false) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [pgm]);

  function handleEnableAudio() {
    if (videoRef.current) {
      videoRef.current.muted = false;
      videoRef.current.play().catch(() => {});
      setHasAudio(true);
    }
  }

  return (
    <div className="viewer-shell">
      {/* Status bar */}
      <div className="viewer-top">
        <div className="chip">
          <span className={`dot ${connected ? "on" : "off"}`} />
          {connected ? "CONNECTED" : "DISCONNECTED"}
        </div>
        {pgm && <div className="live-pill">● LIVE</div>}
      </div>

      {/* Video */}
      {pgm ? (
        <video
          key={pgm.pgmSourceId}
          ref={videoRef}
          src={pgm.videoUrl}
          autoPlay
          loop
          playsInline
          muted={!hasAudio}
          onLoadedMetadata={(e) => syncTo(e.currentTarget, pgm)}
        />
      ) : (
        <div className="waiting">
          <h2 style={{ fontWeight: 800, letterSpacing: 0 }}>Waiting for broadcast…</h2>
          <p style={{ marginTop: 8, fontSize: 12 }}>
            The director has not yet started the Program output.
          </p>
        </div>
      )}

      {/* Tap to unmute */}
      {pgm && !hasAudio && (
        <button className="unmute" onClick={handleEnableAudio}>
          🔊 Tap to Enable Audio
        </button>
      )}

      {/* PGM tag */}
      {pgm && <div className="pgm-tag">PGM · {pgm.name}</div>}
    </div>
  );
}

export default ViewerPage;