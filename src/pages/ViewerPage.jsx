import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { createViewerSocket } from "../services/socketService";

// SMPTE-style color bars shown when the Program source has lost its signal
const BARS =
  "linear-gradient(90deg,#c0c0c0 0 14.28%,#c0c000 14.28% 28.56%,#00c0c0 28.56% 42.84%,#00c000 42.84% 57.12%,#c000c0 57.12% 71.4%,#c00000 71.4% 85.68%,#0000c0 85.68%)";

const DRIFT_LIMIT = 0.35;

function ViewerPage() {
  const { shareToken } = useParams();
  const [pgm, setPgm] = useState(null);
  const [connected, setConnected] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [transition, setTransition] = useState(null);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [chromeOn, setChromeOn] = useState(true);

  const videoRef = useRef(null);
  const nextVideoRef = useRef(null);
  const socketRef = useRef(null);
  const shellRef = useRef(null);
  const offsetRef = useRef(0); // serverTime - localTime (ms)
  const pgmRef = useRef(null);
  const syncingRef = useRef(false);

  pgmRef.current = pgm;

  useEffect(() => {
    document.title = pgm?.name
      ? `${pgm.name} — Live · AeroCast`
      : "Live Broadcast — AeroCast";
  }, [pgm?.name]);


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

  function expectedMediaTime(state) {
    const playbackRate = state.playbackRate ?? 1;
    const elapsed =
      state.isPlaying === false
        ? 0
        : Math.max(
          0,
          (Date.now() + offsetRef.current - (state.updatedAt || Date.now())) / 1000
        );
    return (state.currentTime ?? 0) + elapsed * playbackRate;
  }

  function wrappedTime(video, seconds) {
    if (Number.isFinite(video.duration) && video.duration > 0) {
      return seconds % video.duration;
    }
    return seconds;
  }

  function driftSeconds(video, target) {
    let delta = (video.currentTime || 0) - target;
    const duration = video.duration;
    if (Number.isFinite(duration) && duration > 0) {
      delta = ((delta % duration) + duration) % duration;
      if (delta > duration / 2) delta -= duration;
    }
    return Math.abs(delta);
  }

  // Seek to the server playhead. syncingRef keeps this seek from being treated as a user seek.
  function syncTo(video, state, trackSeek = true) {
    if (!video || !state) return;

    const playbackRate = state.playbackRate ?? 1;
    const target = wrappedTime(video, expectedMediaTime(state));

    if (!Number.isFinite(target)) return;

    video.playbackRate = playbackRate;

    if (Math.abs((video.currentTime || 0) - target) > 0.15) {
      if (trackSeek) {
        syncingRef.current = true;
        setTimeout(() => {
          syncingRef.current = false;
        }, 400);
      }
      video.currentTime = target;
    }

    if (state.isPlaying !== false) video.play().catch(() => { });
    else video.pause();
  }

  function rejectUserSeek(video) {
    const state = pgmRef.current;
    if (!video || !state || syncingRef.current) return;
    syncTo(video, state);
  }

  function resumeIfLive(video) {
    const state = pgmRef.current;
    if (!video || !state || state.isPlaying === false) return;
    if (!video.paused) return;
    video.play().catch(() => { });
  }

  // Correct large drift. A short network delay stays under the threshold.
  useEffect(() => {
    const timer = setInterval(() => {
      const video = videoRef.current;
      const state = pgmRef.current;
      if (!video || !state || video.readyState < 1) return;
      const target = wrappedTime(video, expectedMediaTime(state));
      if (driftSeconds(video, target) > DRIFT_LIMIT) syncTo(video, state);
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  // Play/pause + rate (position handled by syncTo)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !pgm) return;
    if (typeof pgm.playbackRate === "number") video.playbackRate = pgm.playbackRate;
    if (pgm.isPlaying !== false) video.play().catch(() => { });
    else video.pause();
  }, [pgm]);

  useEffect(() => {
    [videoRef.current, nextVideoRef.current].forEach((video) => {
      if (!video) return;
      video.volume = volume;
      video.muted = muted || volume === 0;
    });
  }, [volume, muted, pgm, transition]);

  useEffect(() => {
    let lock = null;
    let cancelled = false;

    async function acquire() {
      if (!navigator.wakeLock?.request || document.visibilityState !== "visible") return;
      try {
        const sentinel = await navigator.wakeLock.request("screen");
        if (cancelled) sentinel.release();
        else lock = sentinel;
      } catch {
        // Wake Lock is unavailable in this browser. The page still plays.
      }
    }

    function onVisible() {
      if (document.visibilityState === "visible") acquire();
    }

    acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release();
    };
  }, []);

  useEffect(() => {
    function onChange() {
      setFullscreen(document.fullscreenElement === shellRef.current);
    }
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!fullscreen) {
      setChromeOn(true);
      return;
    }
    let timer;
    const show = () => {
      setChromeOn(true);
      clearTimeout(timer);
      timer = setTimeout(() => setChromeOn(false), 2500);
    };
    show();
    const el = shellRef.current;
    el?.addEventListener("pointermove", show);
    return () => {
      clearTimeout(timer);
      el?.removeEventListener("pointermove", show);
    };
  }, [fullscreen]);

  function toggleMute() {
    setMuted((prev) => {
      if (prev) setHasAudio(true);
      return !prev;
    });
  }

  function changeVolume(value) {
    const next = Math.max(0, Math.min(1, Number(value)));
    setVolume(next);
    setMuted(next === 0);
    if (next > 0) setHasAudio(true);
  }

  function toggleFullscreen() {
    const el = shellRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.().catch(() => { });
  }

  function onViewerKeyDown(e) {
    const tag = e.target.tagName;
    if (tag === "INPUT" || tag === "BUTTON" || tag === "TEXTAREA") return;
    if (["Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.code)) {
      e.preventDefault();
    }
  }

  const down = pgm?.status === "down";
  const showControls = pgm && !down && !invalid;

  return (
    <div
      className={`viewer-shell${fullscreen && !chromeOn ? " fs-quiet" : ""}`}
      ref={shellRef}
      onKeyDown={onViewerKeyDown}
    >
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
          className="viewer-frame"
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
        <div className="viewer-frame">
          {/* Previous video */}
          {transition && (
            <video
              key={`previous-${transition.previousSourceId}`}
              ref={nextVideoRef}
              className="is-previous"
              src={transition.previousVideoUrl}
              autoPlay
              loop
              playsInline
              muted
              disablePictureInPicture
              onLoadedMetadata={(e) =>
                syncTo(
                  e.currentTarget,
                  {
                    currentTime: transition.currentTime,
                    playbackRate: transition.playbackRate,
                    isPlaying: transition.isPlaying,
                    updatedAt: transition.updatedAt,
                  },
                  false
                )
              }
            />
          )}

          {/* Current / new PGM video */}
          <video
            key={pgm.pgmSourceId}
            ref={videoRef}
            className={transition ? "is-incoming" : undefined}
            style={
              transition
                ? { "--fade-ms": `${transition.duration}ms` }
                : undefined
            }
            src={pgm.videoUrl}
            autoPlay
            loop
            playsInline
            muted={muted || volume === 0}
            disablePictureInPicture
            controls={false}
            onLoadedMetadata={(e) => syncTo(e.currentTarget, pgm)}
            onSeeking={(e) => rejectUserSeek(e.currentTarget)}
            onSeeked={() => {
              requestAnimationFrame(() => {
                syncingRef.current = false;
              });
            }}
            onPause={(e) => resumeIfLive(e.currentTarget)}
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

      {showControls && (
        <div className="viewer-controls">
          <button type="button" onClick={toggleMute}>
            {muted ? (hasAudio ? "Unmute" : "Tap to Enable Audio") : "Mute"}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={muted ? 0 : volume}
            onChange={(e) => changeVolume(e.target.value)}
            aria-label="Volume"
          />
          <button type="button" onClick={toggleFullscreen}>
            {fullscreen ? "Exit fullscreen" : "Fullscreen"}
          </button>
        </div>
      )}

      {/* PGM tag */}
      {pgm && <div className="pgm-tag">PGM · {pgm.name}</div>}
    </div>
  );
}

export default ViewerPage;