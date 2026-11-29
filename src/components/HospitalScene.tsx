import { useEffect, useRef } from 'react';
import { BloodType, PatientAppearance } from '../game/blood';
import { soundEngine } from '../game/sound';

interface HospitalSceneProps {
  donorType: BloodType;
  patientType: BloodType;
  appearance: PatientAppearance;
  pumpedMl: number;
  targetMl: number;
  bpm: number;
  isPumping: boolean;
  status: 'idle' | 'pumping' | 'perfect' | 'good' | 'warn' | 'alarm';
  deltaText: string | null;
}

export function HospitalScene({
  donorType,
  patientType,
  appearance,
  pumpedMl,
  targetMl,
  bpm,
  isPumping,
  status,
  deltaText,
}: HospitalSceneProps) {
  const ecgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ecgStateRef = useRef({ bpm, status, isPumping });
  ecgStateRef.current = { bpm, status, isPumping };

  // Live animated wall ECG monitor matching the warm sage palette
  useEffect(() => {
    const canvas = ecgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const w = canvas.width;
    const h = canvas.height;
    const midY = h * 0.56;
    const history = new Float32Array(w).fill(midY);
    let writeX = 0;
    let phase = 0;
    let lastTime = performance.now();
    let beeped = false;

    const sample = (p: number) => {
      if (p > 0.14 && p < 0.22) return -Math.sin(((p - 0.14) / 0.08) * Math.PI) * 4;
      if (p >= 0.27 && p < 0.30) return ((p - 0.27) / 0.03) * 6;
      if (p >= 0.30 && p < 0.35) return 6 - Math.sin(((p - 0.30) / 0.05) * Math.PI) * 28;
      if (p >= 0.35 && p < 0.39) return Math.sin(((p - 0.35) / 0.04) * Math.PI) * 11;
      if (p >= 0.50 && p < 0.64) return -Math.sin(((p - 0.50) / 0.14) * Math.PI) * 6;
      return 0;
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const { bpm: curBpm, status: curStatus, isPumping: pumpingNow } =
        ecgStateRef.current;
      const steps = Math.max(1, Math.round(72 * dt));
      const beatsPerSec = curStatus === 'alarm' ? 0 : curBpm / 60;

      for (let i = 0; i < steps; i++) {
        const stepDt = dt / steps;
        if (curStatus === 'alarm') {
          history[writeX] = midY;
        } else {
          phase += beatsPerSec * stepDt;
          if (phase >= 1) {
            phase -= 1;
            beeped = false;
          }
          if (phase >= 0.31 && !beeped && pumpingNow) {
            beeped = true;
            soundEngine.playEcgBeep(Math.min(1, Math.max(0, (curBpm - 72) / 85)));
          }
          history[writeX] = midY + sample(phase);
        }
        writeX = (writeX + 1) % w;
      }

      ctx.fillStyle = '#e4e8dc';
      ctx.fillRect(0, 0, w, h);

      const strokeColor =
        curStatus === 'alarm'
          ? '#e4525b'
          : curStatus === 'warn'
            ? '#d98a2b'
            : '#426e5f';

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const gap = 10;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < w; i++) {
        const behind = (writeX - i + w) % w;
        if (behind > 0 && behind < gap) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(i, history[i]);
          started = true;
        } else {
          ctx.lineTo(i, history[i]);
        }
      }
      ctx.stroke();

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Blood bag liquid level drains smoothly as pumpedMl rises
  const bagCapacity = Math.max(600, targetMl + 150);
  const bagRemaining = Math.max(
    0.08,
    Math.min(0.92, (bagCapacity - pumpedMl) / bagCapacity)
  );
  // Bag interior vertical bounds: y=86..206 (height 120)
  const bagLiquidH = bagRemaining * 116;
  const bagLiquidY = 204 - bagLiquidH;

  const isHappy = status === 'perfect' || status === 'good' || isPumping;
  const isAlarm = status === 'alarm';
  const isWarn = status === 'warn';

  return (
    <div className={`hospital-stage ${isAlarm ? 'is-shaking' : ''}`}>
      {/* Wall-mounted minimal ECG Monitor */}
      <div className={`wall-ecg ${isAlarm ? 'ecg-alarm' : ''}`}>
        <span className="wall-ecg-dot" />
        <canvas
          ref={ecgCanvasRef}
          width={148}
          height={64}
          className="wall-ecg-canvas"
        />
      </div>

      {/* Main Hospital Illustration SVG */}
      <svg
        viewBox="0 0 640 330"
        className="hospital-svg"
        aria-label="Hospital patient receiving blood transfusion"
      >
        <defs>
          <clipPath id="bagClip">
            <rect x="116" y="84" width="96" height="122" rx="22" />
          </clipPath>
        </defs>

        {/* Soft Floor Shadow */}
        <ellipse cx="348" cy="306" rx="242" ry="14" fill="#e6e4d8" />

        {/* === IV STAND === */}
        <path
          d="M 86 296 L 86 64 Q 86 52 98 52 L 154 52 Q 164 52 164 62 L 164 74"
          fill="none"
          stroke="#758f84"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <line
          x1="58"
          y1="296"
          x2="114"
          y2="296"
          stroke="#758f84"
          strokeWidth="7"
          strokeLinecap="round"
        />

        {/* === HANGING BLOOD BAG === */}
        {/* Bag top cap */}
        <rect x="148" y="72" width="32" height="13" rx="6" fill="#cdd4c8" />
        {/* Bag outer shell */}
        <rect
          x="114"
          y="82"
          width="100"
          height="126"
          rx="24"
          fill="#fbfaf5"
          stroke="#c9c6b8"
          strokeWidth="3"
        />
        {/* Draining crimson blood */}
        <g clipPath="url(#bagClip)">
          <rect
            x="114"
            y={bagLiquidY}
            width="100"
            height={bagLiquidH + 8}
            fill="#e4525b"
          />
          <path
            d={`M 114 ${bagLiquidY} Q 140 ${bagLiquidY - 6} 164 ${bagLiquidY} T 214 ${bagLiquidY} L 214 ${bagLiquidY + 10} L 114 ${bagLiquidY + 10} Z`}
            fill="#ef757d"
            className={isPumping ? 'bag-meniscus pumping' : 'bag-meniscus'}
          />
        </g>
        {/* Bag center label with donor blood type */}
        <rect x="135" y="122" width="58" height="44" rx="8" fill="#faf8f0" />
        <text
          x="164"
          y="151"
          textAnchor="middle"
          fill="#3f6a5c"
          fontSize="20"
          fontWeight="800"
          fontFamily="JetBrains Mono, monospace"
        >
          {donorType}
        </text>

        {/* === IV TUBE & ROLLER CLAMP === */}
        <path
          d="M 164 208 L 164 236 Q 164 252 182 252 L 254 252"
          fill="none"
          stroke="#cfd4c8"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {/* Animated blood stream inside tube while pumping */}
        <path
          d="M 164 208 L 164 236 Q 164 252 182 252 L 254 252"
          fill="none"
          stroke="#e4525b"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="10 12"
          className={isPumping ? 'iv-blood-line flowing' : 'iv-blood-line'}
        />
        {/* Clamp box */}
        <rect x="154" y="216" width="20" height="24" rx="5" fill="#426b5d" />
        <line
          x1="160"
          y1="228"
          x2="168"
          y2="228"
          stroke="#faf8f0"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* === HOSPITAL BED === */}
        {/* Headboard & Footboard */}
        <rect x="176" y="214" width="9" height="58" rx="4.5" fill="#b7c6ba" />
        <rect x="556" y="214" width="9" height="58" rx="4.5" fill="#b7c6ba" />

        {/* Pillow */}
        <path
          d="M 186 244 Q 186 218 220 218 L 266 226 Q 278 230 278 248 Z"
          fill="#ffffff"
        />

        {/* === PATIENT LYING IN BED === */}
        {/* Torso / Shoulder */}
        <path
          d="M 250 226 Q 282 214 316 236 L 316 254 L 246 254 Z"
          fill={appearance.skinShadow}
        />
        {/* Resting Forearm with white IV tape patch */}
        <path
          d="M 244 236 L 308 246 Q 318 248 316 256 Q 314 263 304 261 L 244 250 Z"
          fill={appearance.skin}
        />
        <rect
          x="252"
          y="241"
          width="16"
          height="10"
          rx="3"
          fill="#ffffff"
          transform="rotate(9 260 246)"
        />

        {/* Patient Head */}
        <g transform="translate(228, 206) rotate(-14)">
          {/* Hair back layer (for long, bob, bun, curly) */}
          {appearance.hairStyle === 'long' && (
            <path
              d="M -36 -4 C -40 -30, 8 -38, 28 -18 C 36 2, 24 28, -8 32 C -26 32, -40 16, -36 -4 Z"
              fill={appearance.hairColor}
            />
          )}
          {appearance.hairStyle === 'bob' && (
            <path
              d="M -34 -2 C -36 -30, 8 -38, 28 -16 C 32 2, 24 18, 12 22 L -26 18 C -34 12, -34 4, -34 -2 Z"
              fill={appearance.hairColor}
            />
          )}
          {appearance.hairStyle === 'bun' && (
            <>
              <circle cx="-24" cy="-22" r="14" fill={appearance.hairColor} />
              <path
                d="M -32 -2 C -34 -28, 8 -36, 26 -16 C 28 -10, 22 -2, 14 -4 C 2 -10, -16 -6, -24 6 Z"
                fill={appearance.hairColor}
              />
            </>
          )}
          {appearance.hairStyle === 'curly' && (
            <g fill={appearance.hairColor}>
              <circle cx="-24" cy="-14" r="13" />
              <circle cx="-12" cy="-24" r="14" />
              <circle cx="6" cy="-25" r="14" />
              <circle cx="22" cy="-17" r="12" />
              <circle cx="-27" cy="2" r="11" />
            </g>
          )}
          {appearance.hairStyle === 'swoop' && (
            <path
              d="M -34 -2 C -36 -30, 8 -38, 28 -18 C 32 -12, 26 -2, 18 -4 C 4 -10, -16 -6, -24 6 Z"
              fill={appearance.hairColor}
            />
          )}
          {appearance.hairStyle === 'spiky' && (
            <path
              d="M -28 2 L -32 -14 L -20 -18 L -16 -32 L -4 -24 L 6 -34 L 14 -22 L 28 -24 L 24 -8 Z"
              fill={appearance.hairColor}
            />
          )}

          {/* Face circle */}
          <circle cx="2" cy="4" r="28" fill={appearance.skin} />

          {/* Hair front fringe / swoop */}
          {(appearance.hairStyle === 'swoop' ||
            appearance.hairStyle === 'bob' ||
            appearance.hairStyle === 'long' ||
            appearance.hairStyle === 'bun') && (
            <path
              d="M -26 -2 C -26 -24, 10 -32, 27 -14 C 14 -16, -2 -12, -14 2 Z"
              fill={appearance.hairColor}
            />
          )}
          {appearance.hairStyle === 'bald' && (
            <path
              d="M -12 -16 Q -2 -22 10 -18"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {/* Rosy cheeks */}
          <circle
            cx="-14"
            cy="12"
            r="5"
            fill={isAlarm ? '#d46a6a' : appearance.cheek}
            opacity={isHappy || isAlarm ? 0.55 : 0.25}
          />
          <circle
            cx="18"
            cy="12"
            r="4.5"
            fill={isAlarm ? '#d46a6a' : appearance.cheek}
            opacity={isHappy || isAlarm ? 0.45 : 0.2}
          />

          {/* Optional Freckles */}
          {appearance.freckles && (
            <g fill="#8c543e" opacity="0.45">
              <circle cx="-13" cy="10" r="1.1" />
              <circle cx="-9" cy="12" r="1.1" />
              <circle cx="15" cy="10" r="1.1" />
              <circle cx="19" cy="12" r="1.1" />
            </g>
          )}

          {/* Optional Beard */}
          {appearance.beard && (
            <path
              d="M -18 14 C -14 31, 18 31, 22 14 C 15 21, -11 21, -18 14 Z"
              fill={appearance.hairColor}
              opacity="0.92"
            />
          )}

          {/* Subtle elder forehead lines */}
          {appearance.elder && (
            <g stroke="rgba(61,60,58,0.22)" strokeWidth="1.4" strokeLinecap="round" fill="none">
              <path d="M -6 -8 Q 2 -10 10 -8" />
            </g>
          )}

          {/* Expressive Eyes & Mouth */}
          {isAlarm ? (
            <g stroke="#2f2d2c" strokeWidth="2.6" strokeLinecap="round" fill="none">
              <line x1="-10" y1="0" x2="-3" y2="7" />
              <line x1="-3" y1="0" x2="-10" y2="7" />
              <line x1="7" y1="0" x2="14" y2="7" />
              <line x1="14" y1="0" x2="7" y2="7" />
              <path d="M -5 18 Q 0 13 5 18 T 15 18" />
            </g>
          ) : isWarn ? (
            <g stroke="#2f2d2c" strokeWidth="2.6" strokeLinecap="round" fill="none">
              <circle cx="-6" cy="4" r="2.2" fill="#2f2d2c" />
              <circle cx="10" cy="4" r="2.2" fill="#2f2d2c" />
              <line x1="-3" y1="16" x2="9" y2="16" />
            </g>
          ) : (
            <g stroke="#2f2d2c" strokeWidth="2.6" strokeLinecap="round" fill="none">
              <path d="M -11 4 Q -6 -2 -1 4" />
              <path d="M 6 4 Q 11 -2 16 4" />
              <path
                d={
                  status === 'perfect'
                    ? 'M -5 13 Q 3 23 11 13'
                    : 'M -4 14 Q 3 20 10 14'
                }
              />
            </g>
          )}

          {/* Optional Round Glasses */}
          {appearance.glasses && (
            <g stroke="#426b5d" strokeWidth="2" fill="rgba(255,255,255,0.18)">
              <circle cx="-6" cy="3" r="8" />
              <circle cx="11" cy="3" r="8" />
              <line x1="2" y1="3" x2="3" y2="3" />
            </g>
          )}
        </g>

        {/* Blanket covering body */}
        <path
          d="M 294 252 L 320 222 Q 410 222 508 232 L 522 252 Z"
          fill="#9eb39e"
        />
        {/* Blanket inner fold */}
        <path
          d="M 280 252 L 310 226 L 332 226 L 312 252 Z"
          fill="#6d897a"
        />
        {/* Subtle blanket crease lines */}
        <path
          d="M 358 228 Q 372 240 374 252 M 412 230 Q 426 240 430 252 M 462 234 Q 474 242 478 252"
          fill="none"
          stroke="#88a08b"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Mattress */}
        <rect x="184" y="250" width="374" height="16" rx="4" fill="#89a395" />
        {/* Bed Frame */}
        <rect x="182" y="264" width="378" height="22" rx="10" fill="#466c5f" />
        {/* Bed Legs */}
        <rect x="194" y="282" width="10" height="24" rx="5" fill="#6b887d" />
        <rect x="536" y="282" width="10" height="24" rx="5" fill="#6b887d" />

        {/* === SPEECH BUBBLE WITH PATIENT BLOOD TYPE === */}
        <g transform="translate(274, 118)">
          <circle cx="34" cy="34" r="32" fill="#fbfaf3" />
          <path d="M 10 56 L 2 68 L 22 61 Z" fill="#fbfaf3" />
          {/* Blood type inside bubble */}
          <text
            x="34"
            y="41"
            textAnchor="middle"
            fill={isAlarm ? '#e4525b' : '#e4525b'}
            fontSize="21"
            fontWeight="800"
            fontFamily="JetBrains Mono, monospace"
          >
            {patientType}
          </text>
        </g>

        {/* Celebratory sparkles on PERFECT */}
        {status === 'perfect' && (
          <g fill="#426e5f" className="scene-sparkles">
            <circle cx="204" cy="144" r="4" />
            <circle cx="346" cy="148" r="3.5" />
            <circle cx="248" cy="126" r="3" />
          </g>
        )}

        {/* Crisp result pill floating gently over blanket */}
        {deltaText && (
          <g transform="translate(362, 168)">
            <rect
              x="0"
              y="0"
              width="136"
              height="34"
              rx="17"
              fill={
                status === 'perfect' || status === 'good'
                  ? '#426e5f'
                  : status === 'alarm'
                    ? '#e4525b'
                    : '#d98a2b'
              }
            />
            <text
              x="68"
              y="22"
              textAnchor="middle"
              fill="#fbfaf4"
              fontSize="14"
              fontWeight="800"
              fontFamily="JetBrains Mono, monospace"
            >
              {deltaText}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
