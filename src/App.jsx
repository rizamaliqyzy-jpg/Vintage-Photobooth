import { useState, useRef, useEffect, useCallback } from "react";
import "./App.css";

const STYLES = [
  {
    id: "paris",
    name: "Paris",
    desc: "dark vintage grain",
    emoji: "🗼",
    bg: "#1a1410",
    filter: "sepia(0.7) contrast(1.3) brightness(0.75) saturate(0.6)",
    tags: ["grain", "vignette", "sepia", "dark"],
    rotate: "-0.8deg",
  },
  {
    id: "argentina",
    name: "Argentina",
    desc: "warm golden retro",
    emoji: "🌿",
    bg: "#d4a96a",
    filter: "sepia(0.55) saturate(1.08) brightness(1.03) contrast(1.12) hue-rotate(-10deg)",
    tags: ["warm", "golden", "retro", "aged"],
    rotate: "0.9deg",
  },
  {
    id: "korea",
    name: "Korea",
    desc: "white base + pink outline",
    emoji: "🌸",
    bg: "#fff9fc",
    filter: "brightness(1.08) contrast(1.02) saturate(0.92) sepia(0.06) hue-rotate(-8deg)",
    tags: ["white", "pink-outline", "soft", "clean"],
    rotate: "-0.4deg",
  },
  {
    id: "japan",
    name: "Japan",
    desc: "vintage warm film",
    emoji: "⛩️",
    bg: "#f2e7d7",
    filter: "sepia(0.28) contrast(1.12) brightness(1.03) saturate(0.85) hue-rotate(-12deg)",
    tags: ["vintage", "warm", "faded", "film"],
    rotate: "1.1deg",
  },
  {
    id: "newyork",
    name: "New York",
    desc: "b&w retro film",
    emoji: "🌆",
    bg: "#2a2a2a",
    filter: "grayscale(1) contrast(1.22) brightness(0.95) sepia(0.14)",
    tags: ["b&w", "retro", "film", "urban"],
    rotate: "0.5deg",
  },
  {
    id: "brazil",
    name: "Brazil",
    desc: "vivid retro pop",
    emoji: "🌴",
    bg: "#1f6b25",
    filter: "saturate(1.55) brightness(1.03) contrast(1.14) sepia(0.22) hue-rotate(5deg)",
    tags: ["vivid", "warm", "retro", "pop"],
    rotate: "-1.2deg",
  },
  {
    id: "london",
    name: "London",
    desc: "cool foggy grey",
    emoji: "🌧️",
    bg: "#9aafc4",
    filter: "saturate(0.3) brightness(0.95) contrast(1.1) hue-rotate(200deg)",
    tags: ["grey", "cool", "foggy", "moody"],
    rotate: "0.3deg",
  },
  {
    id: "dubai",
    name: "Dubai",
    desc: "golden retro luxe",
    emoji: "✨",
    bg: "#c8a55a",
    filter: "sepia(0.45) saturate(1.18) brightness(1.06) contrast(1.1) hue-rotate(-5deg)",
    tags: ["golden", "warm", "retro", "luxe"],
    rotate: "-0.7deg",
  },
];

const FRAMES = [
  { id: "square",   name: "Square",   ratio: "1:1",  w: 1,  h: 1, vis: { w: 26, h: 26 }, strip: false },
  { id: "insta",    name: "Insta",    ratio: "4:5",  w: 4,  h: 5, vis: { w: 22, h: 28 }, strip: false },
  { id: "wide",     name: "Wide",     ratio: "16:9", w: 16, h: 9, vis: { w: 34, h: 19 }, strip: false },
  { id: "portrait", name: "Portrait", ratio: "3:4",  w: 3,  h: 4, vis: { w: 20, h: 28 }, strip: false },
  { id: "strip",    name: "Strip ×3", ratio: "2:3",  w: 2,  h: 3, vis: { w: 14, h: 30 }, strip: true  },
];

const STRIP_COUNT = 3;
const GAP_BETWEEN_SNAPS = 1800;

export default function App() {
  const [activeStyle, setActiveStyle] = useState(STYLES[0]);
  const [activeFrame, setActiveFrame] = useState(FRAMES[0]);
  const [phase, setPhase] = useState("home");
  const [countdown, setCountdown] = useState(null);
  const [capturedImages, setCapturedImages] = useState([]);
  const [stripProgress, setStripProgress] = useState(null);
  const [stream, setStream] = useState(null);
  const [flashActive, setFlashActive] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const stripCanvasRef = useRef(null);
  const countdownRef = useRef(null);
  const isShooting = useRef(false);
  const styleSectionRef = useRef(null);
  const frameSectionRef = useRef(null);
  const gallerySectionRef = useRef(null);

  const scrollToSection = useCallback(
    (target) => {
      const map = {
        styles: styleSectionRef,
        frames: frameSectionRef,
        gallery: gallerySectionRef,
      };
      const ref = map[target];
      if (!ref?.current) return;
      ref.current.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    []
  );

  const startCamera = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setStream(s);
      setPhase("camera");
    } catch {
      alert("Camera access denied. Please allow camera permissions and try again.");
    }
  }, []);

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream, phase]);

  useEffect(() => {
    return () => { if (stream) stream.getTracks().forEach((t) => t.stop()); };
  }, [stream]);

  const stopCamera = useCallback(() => {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    clearInterval(countdownRef.current);
    isShooting.current = false;
    setStream(null);
    setPhase("home");
    setCapturedImages([]);
    setStripProgress(null);
    setCountdown(null);
    setFlashActive(false);
  }, [stream]);

  const goHomeThen = useCallback(
    (cb) => {
      if (phase === "home") {
        cb();
        return;
      }
      stopCamera();
      setTimeout(cb, 50);
    },
    [phase, stopCamera]
  );
const captureSingleFrame = useCallback((aspectW, aspectH) => {
  const video = videoRef.current;
  const canvas = canvasRef.current;
  if (!video || !canvas) return null;

  const aspect = aspectW / aspectH;
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const vAspect = vw / vh;

  let sx, sy, sw, sh;
  if (vAspect > aspect) {
    sh = vh; sw = vh * aspect; sx = (vw - sw) / 2; sy = 0;
  } else {
    sw = vw; sh = vw / aspect; sx = 0; sy = (vh - sh) / 2;
  }

  const W = 600;
  const H = Math.round(W / aspect);
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // bake the CSS filter directly onto the canvas
  ctx.filter = activeStyle.filter;


    // flip horizontally so saved image is not mirrored
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, W, H);
    ctx.restore();

    // reset filter before drawing vignette so it stays clean
  ctx.filter = "none";
  
 // vignette overlay
  const grad = ctx.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.75);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

    return canvas.toDataURL("image/jpeg", 0.92);
  }, []);

  // Composite 3 strip photos into one tall paper strip image on canvas
  const buildStripImage = useCallback((images, styleName) => {
    const sc = stripCanvasRef.current;
    if (!sc) return Promise.resolve(null);

    const PHOTO_W = 560;
    const PHOTO_H = Math.round(PHOTO_W * (3 / 2)); // 2:3 aspect per photo
    const PAD = 28;
    const GAP = 14;
    const LABEL_H = 40;

    sc.width = PHOTO_W + PAD * 2;
    sc.height = PAD + (PHOTO_H + GAP) * images.length - GAP + LABEL_H + PAD;

    const ctx = sc.getContext("2d");

    // paper background
    ctx.fillStyle = "#f5f0e8";
    ctx.fillRect(0, 0, sc.width, sc.height);

    // halftone dots
    ctx.fillStyle = "rgba(160,148,130,0.2)";
    for (let x = 10; x < sc.width; x += 20) {
      for (let y = 10; y < sc.height; y += 20) {
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const loadImage = (src) =>
      new Promise((res) => {
        const img = new Image();
        img.onload = () => res(img);
        img.src = src;
      });

    return Promise.all(images.map(loadImage)).then((imgs) => {
      imgs.forEach((img, i) => {
        const y = PAD + i * (PHOTO_H + GAP);

        // clip to rounded rect
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(PAD, y, PHOTO_W, PHOTO_H, 4);
        ctx.clip();
        ctx.drawImage(img, PAD, y, PHOTO_W, PHOTO_H);
        ctx.restore();

        // border
        ctx.strokeStyle = "#1a1a1a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(PAD, y, PHOTO_W, PHOTO_H, 4);
        ctx.stroke();

        // shot number badge
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.beginPath();
        ctx.roundRect(PAD + 8, y + 8, 28, 20, 3);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.font = "bold 13px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${i + 1}`, PAD + 22, y + 22);
      });

      // footer label
      const labelY = sc.height - PAD + 12;
      ctx.fillStyle = "#aaa";
      ctx.font = "15px cursive";
      ctx.textAlign = "center";
      ctx.fillText(`photobooth.world  ·  ${styleName}  ·  strip`, sc.width / 2, labelY);

      return sc.toDataURL("image/jpeg", 0.93);
    });
  }, []);

  const runCountdownThen = useCallback((onSnap) => {
    return new Promise((resolve) => {
      let count = 3;
      setCountdown(count);
      const tick = () => {
        count--;
        if (count > 0) {
          setCountdown(count);
          countdownRef.current = setTimeout(tick, 1000);
        } else {
          setCountdown(null);
          setFlashActive(true);
          setTimeout(() => setFlashActive(false), 220);
          resolve(onSnap());
        }
      };
      countdownRef.current = setTimeout(tick, 1000);
    });
  }, []);

  const takePhoto = useCallback(async () => {
    if (isShooting.current) return;
    isShooting.current = true;

    const isStrip = activeFrame.strip;

    if (!isStrip) {
      const img = await runCountdownThen(() =>
        captureSingleFrame(activeFrame.w, activeFrame.h)
      );
      if (img) {
        setCapturedImages([img]);
        setPhase("result");
      }
      isShooting.current = false;
      return;
    }

    // Strip mode: 3 consecutive snaps
    const shots = [];
    for (let i = 0; i < STRIP_COUNT; i++) {
      setStripProgress({ current: i + 1, total: STRIP_COUNT });
      const img = await runCountdownThen(() =>
        captureSingleFrame(activeFrame.w, activeFrame.h)
      );
      if (img) shots.push(img);

      if (i < STRIP_COUNT - 1) {
        await new Promise((r) => setTimeout(r, GAP_BETWEEN_SNAPS));
      }
    }

    setStripProgress(null);
    if (shots.length === STRIP_COUNT) {
      setCapturedImages(shots);
      setPhase("result");
    }
    isShooting.current = false;
  }, [activeFrame, runCountdownThen, captureSingleFrame]);

  const retake = () => {
    setCapturedImages([]);
    setStripProgress(null);
    isShooting.current = false;
    setPhase("camera");
  };

  const downloadPhoto = useCallback(async () => {
    if (!capturedImages.length) return;

    if (activeFrame.strip && capturedImages.length === STRIP_COUNT) {
      const stripData = await buildStripImage(capturedImages, activeStyle.name);
      if (stripData) {
        const link = document.createElement("a");
        link.href = stripData;
        link.download = `photobooth-${activeStyle.id}-strip-${Date.now()}.jpg`;
        link.click();
      }
    } else {
      const link = document.createElement("a");
      link.href = capturedImages[0];
      link.download = `photobooth-${activeStyle.id}-${activeFrame.id}-${Date.now()}.jpg`;
      link.click();
    }
  }, [capturedImages, activeStyle, activeFrame, buildStripImage]);

  const isStripFrame = activeFrame.strip;
  const retroChicStyles = useRef(new Set(["argentina", "japan", "newyork", "brazil", "dubai"]));
  const isRetroChic = retroChicStyles.current.has(activeStyle.id);
  const overlayClass = `style-overlay style-texture style-${activeStyle.id}${isRetroChic ? " style-retroChic" : ""}`;

  return (
    <div className="app">
      <canvas ref={canvasRef} style={{ display: "none" }} />
      <canvas ref={stripCanvasRef} style={{ display: "none" }} />
      {flashActive && <div className="flash-overlay" />}

      {/* NAV */}
      <nav className="nav">
        <div className="logo" onClick={stopCamera} style={{ cursor: "pointer" }}>
          photo<span>booth</span>.world
        </div>
        <div className="nav-links">
          <button
            type="button"
            className="nav-link"
            onClick={() => goHomeThen(() => scrollToSection("styles"))}
          >
            styles
          </button>
          <button
            type="button"
            className="nav-link"
            onClick={() => goHomeThen(() => scrollToSection("frames"))}
          >
            frames
          </button>
          <button
            type="button"
            className="nav-link"
            onClick={() => goHomeThen(() => scrollToSection("gallery"))}
          >
            gallery
          </button>
          <button
            type="button"
            className="nav-link nav-cta"
            onClick={() => {
              if (phase === "home") startCamera();
              else if (phase === "camera") takePhoto();
              else goHomeThen(() => startCamera());
            }}
          >
            start →
          </button>
        </div>
      </nav>

      {/* ── HOME ── */}
      {phase === "home" && (
        <main className="home">
          <div className="hero">
            <h1 className="hero-title">
              pick your world.
              <svg className="underline-svg" viewBox="0 0 280 8" fill="none">
                <path d="M2 5 Q40 2 80 5 Q120 8 160 4 Q200 1 240 5 Q260 7 278 4"
                  stroke="#e8303a" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </h1>
            <h1 className="hero-title">take your shot.</h1>
            <p className="hero-sub">choose a style — pick a frame — snap away</p>
          </div>

          <div className="divider" />

          <div ref={styleSectionRef} className="section-anchor" />
          <div className="section-label">// booth style</div>
          <div className="style-grid">
            {STYLES.map((s) => (
              <div
                key={s.id}
                className={`style-card ${activeStyle.id === s.id ? "active" : ""}`}
                style={{ "--rot": s.rotate }}
                data-style={s.id}
                onClick={() => setActiveStyle(s)}
              >
                {activeStyle.id === s.id && <div className="active-badge">selected!</div>}
                <div className="style-preview" style={{ background: s.bg }}>
                  <div className="style-preview-texture" aria-hidden="true" />
                  <span>{s.emoji}</span>
                </div>
                <div className="style-info">
                  <div className="style-name">{s.name}</div>
                  <div className="style-desc">{s.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="divider" />

          <div ref={frameSectionRef} className="section-anchor" />
          <div className="section-label">// frame size</div>
          <div className="frame-grid">
            {FRAMES.map((f, i) => (
              <div
                key={f.id}
                className={`frame-card ${activeFrame.id === f.id ? "active" : ""} ${f.strip ? "strip-frame-card" : ""}`}
                style={{ "--rot": `${(i % 2 === 0 ? 1 : -1) * (0.3 + i * 0.2)}deg` }}
                onClick={() => setActiveFrame(f)}
              >
                {f.strip && <div className="strip-badge">×3</div>}
                <div className="frame-vis" style={{ position: "relative" }}>
                  <div className="frame-rect" style={{ width: f.vis.w, height: f.vis.h, position: "relative", zIndex: 3 }} />
                  {f.strip && (
                    <>
                      <div className="frame-rect" style={{ width: f.vis.w, height: f.vis.h, position: "absolute", opacity: 0.45, top: "calc(50% - 15px - 3px)", left: "calc(50% - 7px + 3px)", zIndex: 2 }} />
                      <div className="frame-rect" style={{ width: f.vis.w, height: f.vis.h, position: "absolute", opacity: 0.2, top: "calc(50% - 15px - 6px)", left: "calc(50% - 7px + 6px)", zIndex: 1 }} />
                    </>
                  )}
                </div>
                <div className="frame-name">{f.name}</div>
                <div className="frame-ratio">{f.ratio}</div>
              </div>
            ))}
          </div>

          <div className="divider" />

          <div ref={gallerySectionRef} className="section-anchor" />
          <div className="section-label">// gallery</div>
          <div className="gallery-note">
            your downloaded photos live in your device’s downloads folder.
          </div>

          <div className="divider" />

          <div className="section-label">// current pick</div>
          <div className="preview-info">
            <div className="tape tape-top" />
            <div className="preview-left">
              <div className="preview-swatch" style={{ background: activeStyle.bg }}>
                <span>{activeStyle.emoji}</span>
              </div>
              <div className="frame-vis" style={{ height: 52 }}>
                <div className="frame-rect" style={{ width: activeFrame.vis.w * 1.5, height: activeFrame.vis.h * 1.5 }} />
              </div>
            </div>
            <div className="preview-right">
              <div className="preview-title">
                {activeStyle.name} · {activeFrame.ratio}
                {isStripFrame && <span className="strip-pill">3 snaps</span>}
              </div>
              <div className="preview-desc">
                {activeStyle.desc} — {activeFrame.name.toLowerCase()} frame
                {isStripFrame && " · composited into one strip"}
              </div>
              <div className="tags">
                {activeStyle.tags.map((t) => (
                  <span key={t} className="tag">{t}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="cta-row">
            <button className="btn-main" onClick={startCamera}>
              {isStripFrame ? "open camera — 3 shots →" : "open camera →"}
            </button>
            <label className="btn-sec" style={{ cursor: "pointer" }}>
              <input
                type="file" accept="image/*" style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = (ev) => { setCapturedImages([ev.target.result]); setPhase("result"); };
                  reader.readAsDataURL(file);
                }}
              />
              ↑ upload photo
            </label>
          </div>
          <div className="scribble-note">
            {isStripFrame
              ? "* strip mode: 3 countdowns → 3 snaps → 1 downloadable strip!"
              : "* selfie camera — mirrors your face naturally :)"}
          </div>
        </main>
      )}

      {/* ── CAMERA ── */}
      {phase === "camera" && (
        <div className="camera-view">
          {stripProgress && (
            <div className="strip-progress">
              {Array.from({ length: STRIP_COUNT }).map((_, i) => (
                <div
                  key={i}
                  className={`strip-dot ${
                    i < stripProgress.current - 1
                      ? "done"
                      : i === stripProgress.current - 1
                      ? "active"
                      : ""
                  }`}
                />
              ))}
              <span className="strip-progress-label">
                snap {stripProgress.current} of {stripProgress.total}
              </span>
            </div>
          )}

          <div
            className="camera-frame-wrapper"
            style={{ aspectRatio: `${activeFrame.w}/${activeFrame.h}` }}
          >
            <video
              ref={videoRef}
              autoPlay playsInline muted
              className="camera-video"
              style={{ filter: activeStyle.filter, transform: "scaleX(-1) scale(0.94)" }}
            />
            <div className={overlayClass} aria-hidden="true" />
            <div className="photo-frame" aria-hidden="true" />
            {countdown !== null && (
              <div className="countdown-overlay">
                <span className="countdown-number">{countdown}</span>
              </div>
            )}
            <div className="camera-corners">
              <div className="corner tl" /><div className="corner tr" />
              <div className="corner bl" /><div className="corner br" />
            </div>
          </div>

          <div className="camera-info">
            <span className="camera-style-label">
              {activeStyle.emoji} {activeStyle.name} · {activeFrame.ratio}
              {isStripFrame && " · strip ×3"}
            </span>
          </div>

          <div className="camera-controls">
            <button className="btn-sec" onClick={stopCamera}>← back</button>
            <button className="btn-shoot" onClick={takePhoto} disabled={isShooting.current}>
              {isShooting.current
                ? (countdown !== null ? countdown : "wait...")
                : (isStripFrame ? "●×3" : "● shoot")}
            </button>
            <div style={{ width: 80 }} />
          </div>

          {isStripFrame && !isShooting.current && (
            <div className="scribble-note">3 countdowns · 3 snaps · auto-combined into 1 strip</div>
          )}
        </div>
      )}

      {/* ── RESULT ── */}
      {phase === "result" && capturedImages.length > 0 && (
        <div className="result-view">
          <div className="result-label">
            {isStripFrame && capturedImages.length === STRIP_COUNT ? "// your strip" : "// your shot"}
          </div>

          {isStripFrame && capturedImages.length === STRIP_COUNT ? (
            <div className="strip-result">
              <div className="tape tape-result" />
              {capturedImages.map((img, i) => (
                <div
                  key={i}
                  className="strip-photo-wrapper"
                  style={{ "--rot": `${i % 2 === 0 ? -0.6 : 0.6}deg` }}
                >
                  <img
                    src={img}
                    alt={`strip ${i + 1}`}
                    className="strip-photo-img"
                    style={{ filter: activeStyle.filter }}
                  />
                  <div className={overlayClass} aria-hidden="true" />
                  <div className="photo-frame photo-frame--tight" aria-hidden="true" />
                  <div className="strip-num">{i + 1}</div>
                </div>
              ))}
              <div className="strip-footer">{activeStyle.name} · photobooth.world</div>
            </div>
          ) : (
            <div className="result-polaroid" style={{ "--rot": "-1deg" }}>
              <div className="tape tape-result" />
              <img
                src={capturedImages[0]}
                alt="your photo"
                className="result-img"
                style={{ filter: activeStyle.filter }}
              />
              <div className={overlayClass} aria-hidden="true" />
              <div className="photo-frame photo-frame--result" aria-hidden="true" />
              <div className="result-caption">{activeStyle.name} · {activeFrame.ratio}</div>
            </div>
          )}

          <div className="result-actions">
            <button className="btn-main" onClick={downloadPhoto}>
              ↓ download {isStripFrame && capturedImages.length === STRIP_COUNT ? "strip" : "photo"}
            </button>
            <button className="btn-sec" onClick={retake}>retake</button>
            <button className="btn-sec" onClick={stopCamera}>← home</button>
          </div>
          <div className="scribble-note">
            {isStripFrame && capturedImages.length === STRIP_COUNT
              ? "* all 3 shots composited + filter baked into one strip jpg"
              : `* saved as jpg with ${activeStyle.name.toLowerCase()} filter baked in`}
          </div>
        </div>
      )}
    </div>
  );
}
