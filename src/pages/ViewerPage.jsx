import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { createViewerSocket } from "../services/socketService";

// SMPTE-style color bars shown when the Program source has lost its signal
const BARS =
  "linear-gradient(90deg,#c0c0c0 0 14.28%,#c0c000 14.28% 28.56%,#00c0c0 28.56% 42.84%,#00c000 42.84% 57.12%,#c000c0 57.12% 71.4%,#c00000 71.4% 85.68%,#0000c0 85.68%)";

function ViewerPage() {
  const { shareToken } = useParams();
  const [pgm, setPgm] = useState(null);
  const [connected, setConnected] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [transition, setTransition] = useState(null);

  const videoRef = useRef(null);
  const nextVideoRef = useRef(null);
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
    socket.on("room_error", () => setInvalid(true));

    socket.on("pgm_change", (state) => {
      if (state.serverTime) {
        offsetRef.current = state.serverTime - Date.now();
      }

      if (
        state.transitionType === "AUTO" &&
        state.previousVideoUrl &&
        state.transitionDuration > 0
      ) {
        setTransition({
          previousVideoUrl: state.previousVideoUrl,
          previousSourceId: state.previousSourceId,
          currentTime: state.previousCurrentTime,
          playbackRate: state.previousPlaybackRate,
          isPlaying: state.previousIsPlaying,
          updatedAt: state.previousUpdatedAt,
          duration: state.transitionDuration,
        });
      } else {
        setTransition(null);
      }

      setPgm(state);
    });

    // The Program source lost or regained its signal
    socket.on("pgm_status", ({ status }) => {
      setPgm((prev) => (prev ? { ...prev, status } : prev));
    });

    return () => socket.disconnect();
  }, [shareToken]);

  // Keep the previous video available until the crossfade finishes
  useEffect(() => {
    if (!transition) return;

    const timer = setTimeout(() => {
      setTransition(null);
    }, transition.duration);

    return () => clearTimeout(timer);
  }, [transition]);

  // Sync the video position when metadata loads (late joiners and live cuts)
  function syncTo(video, state) {
    const playbackRate = state.playbackRate ?? 1;

    const elapsed =
      state.isPlaying === false
        ? 0
        : Math.max(
          0,
          (Date.now() +
            offsetRef.current -
            (state.updatedAt || Date.now())) / 1000
        );

    const target =
      (state.currentTime ?? 0) + elapsed * playbackRate;

    video.playbackRate = playbackRate;

    if (Number.isFinite(video.duration) && video.duration > 0) {
      video.currentTime = target % video.duration;
    } else {
      video.currentTime = target;
    }
  }

  // Play/pause + rate (position handled by syncTo)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !pgm) return;
    if (typeof pgm.playbackRate === "number") video.playbackRate = pgm.playbackRate;
    if (pgm.isPlaying !== false) video.play().catch(() => { });
    else video.pause();
  }, [pgm]);

  function handleEnableAudio() {
    if (videoRef.current) {
      videoRef.current.muted = false;
      videoRef.current.play().catch(() => { });
      setHasAudio(true);
    }
  }

  const down = pgm?.status === "down";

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

      {/* Video / Stream state */}
      {invalid ? (
        <div className="waiting">
          <h2 style={{ fontWeight: 800, letterSpacing: 0 }}>This link is not valid</h2>
          <p style={{ marginTop: 8, fontSize: 12 }}>
            Ask the director for a new QR code.
          </p>
        </div>
      ) : pgm && down ? (
        <div
          style={{
            width: "100%",
            maxWidth: 900,
            aspectRatio: "16 / 9",
            background: BARS,
            display: "grid",
            placeItems: "center",
          }}
        >
          <span
            style={{
              background: "rgba(0,0,0,.8)",
              padding: "6px 14px",
              borderRadius: 4,
              fontFamily: "var(--font-mono)",
              letterSpacing: 2,
            }}
          >
            NO SIGNAL
          </span>
        </div>
      ) : pgm ? (
        <div
          style={{
            position: "relative",
            width: "100%",
            maxWidth: 900,
            aspectRatio: "16 / 9",
            overflow: "hidden",
            background: "#000",
          }}
        >
          {/* Previous video */}
          {transition && (
            <video
              key={`previous-${transition.previousSourceId}`}
              ref={nextVideoRef}
              src={transition.previousVideoUrl}
              autoPlay
              loop
              playsInline
              muted
              onLoadedMetadata={(e) =>
                syncTo(e.currentTarget, {
                  currentTime: transition.currentTime,
                  playbackRate: transition.playbackRate,
                  isPlaying: transition.isPlaying,
                  updatedAt: transition.updatedAt,
                })
              }
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "contain",
              }}
            />
          )}

          {/* Current / new PGM video */}
          <video
            key={pgm.pgmSourceId}
            ref={videoRef}
            src={pgm.videoUrl}
            autoPlay
            loop
            playsInline
            muted={!hasAudio}
            onLoadedMetadata={(e) => syncTo(e.currentTarget, pgm)}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "contain",
              opacity: transition ? 0 : 1,
              animation: transition
                ? `viewerCrossfade ${transition.duration}ms ease-in-out forwards`
                : "none",
            }}
          />
        </div>
      ) : (
        <div className="waiting">
          <h2 style={{ fontWeight: 800, letterSpacing: 0 }}>Waiting for broadcast…</h2>
          <p style={{ marginTop: 8, fontSize: 12 }}>
            The director has not yet started the Program output.
          </p>
        </div>
      )}

      {/* Tap to unmute */}
      {pgm && !down && !hasAudio && (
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