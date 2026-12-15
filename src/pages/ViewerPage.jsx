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

  // Connect to Socket.io and listen for updates
  useEffect(() => {
    const socket = createViewerSocket();
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      socket.emit("join_room", shareToken);
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    // Receive PGM source from the director
    socket.on("pgm_change", (state) => {
      setPgm(state);
    });

    // Receive playback sync (currentTime, playbackRate, isPlaying)
    socket.on("playback_sync", (state) => {
      setPgm((prev) => ({ ...prev, ...state }));
    });

    return () => {
      socket.disconnect();
    };
  }, [shareToken]);

  // Sync video playback state when pgm updates
  useEffect(() => {
    if (!videoRef.current || !pgm) return;

    const video = videoRef.current;

    // Apply playback rate and currentTime from state
    if (typeof pgm.playbackRate === "number") {
      video.playbackRate = pgm.playbackRate;
    }
    if (typeof pgm.currentTime === "number") {
      video.currentTime = pgm.currentTime;
    }
    if (pgm.isPlaying !== false) {
      video.play().catch(() => {
        // Autoplay with sound may be blocked by the browser
      });
    } else {
      video.pause();
    }
  }, [pgm]);

  // User must click to enable audio (browser autoplay policy)
  function handleEnableAudio() {
    if (videoRef.current) {
      videoRef.current.muted = false;
      videoRef.current.play().catch(() => {});
      setHasAudio(true);
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "#000",
      color: "white",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "center",
      padding: "20px",
    }}>
      {/* Status Header */}
      <div style={{
        position: "fixed",
        top: "10px",
        left: "10px",
        right: "10px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{
            width: "10px",
            height: "10px",
            borderRadius: "50%",
            background: connected ? "#22c55e" : "#ef4444",
            boxShadow: connected ? "0 0 10px #22c55e" : "0 0 10px #ef4444",
          }} />
          <span style={{ fontSize: "12px" }}>
            {connected ? "CONNECTED" : "DISCONNECTED"}
          </span>
        </div>
        {pgm && (
          <div style={{
            background: "#ef4444",
            padding: "4px 10px",
            borderRadius: "4px",
            fontSize: "12px",
            fontWeight: "bold",
          }}>
            ● LIVE
          </div>
        )}
      </div>

      {/* Video Player */}
      {pgm ? (
        <video
          ref={videoRef}
          src={pgm.videoUrl}
          autoPlay
          muted
          playsInline
          controls={false}
          style={{
            width: "100%",
            maxWidth: "900px",
            maxHeight: "70vh",
            background: "black",
          }}
        />
      ) : (
        <div style={{
          textAlign: "center",
          color: "#666",
        }}>
          <h2>Waiting for broadcast...</h2>
          <p>The director has not yet started the Program output.</p>
        </div>
      )}

      {/* Tap to Unmute Overlay */}
      {pgm && !hasAudio && (
        <button
          onClick={handleEnableAudio}
          style={{
            position: "fixed",
            bottom: "30px",
            background: "#2563eb",
            color: "white",
            padding: "15px 30px",
            fontSize: "18px",
            fontWeight: "bold",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(37, 99, 235, 0.5)",
          }}
        >
          🔊 Tap to Enable Audio
        </button>
      )}

      {/* Show source name */}
      {pgm && (
        <div style={{
          position: "fixed",
          bottom: "10px",
          left: "10px",
          background: "rgba(0,0,0,0.6)",
          padding: "4px 10px",
          borderRadius: "4px",
          fontSize: "12px",
          fontFamily: "monospace",
        }}>
          PGM: {pgm.name}
        </div>
      )}
    </div>
  );
}

export default ViewerPage;