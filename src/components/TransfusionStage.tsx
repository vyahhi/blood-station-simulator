import { Heart } from 'lucide-react';
import { BloodType } from '../game/blood';

interface TransfusionStageProps {
  donorType: BloodType;
  patientType: BloodType;
  pumpedMl: number;
  targetMl: number;
  bpm: number;
  isPumping: boolean;
  status: 'idle' | 'pumping' | 'perfect' | 'good' | 'warn' | 'alarm';
  deltaText: string | null;
}

export function TransfusionStage({
  donorType,
  patientType,
  pumpedMl,
  targetMl,
  bpm,
  isPumping,
  status,
  deltaText,
}: TransfusionStageProps) {
  const bagCapacity = Math.max(600, targetMl + 150);
  const bagRemainingPct = Math.max(
    6,
    Math.min(94, ((bagCapacity - pumpedMl) / bagCapacity) * 100)
  );

  // Body fill scale goes from 0 to 125% of targetMl, so target line sits at 80% height
  const tankMaxMl = targetMl * 1.25;
  const fillRatio = Math.max(0, Math.min(1, pumpedMl / tankMaxMl));
  const targetRatio = pumpedMl / targetMl;
  const inSweetSpot = Math.abs(pumpedMl - targetMl) <= 4;
  const isOver = pumpedMl > targetMl * 1.03;
  const beatDuration = bpm > 0 ? `${(60 / bpm).toFixed(2)}s` : '0s';

  // SVG body vertical bounds: top y=8, bottom y=214 (total height = 206)
  const bodyTop = 8;
  const bodyBottom = 214;
  const bodyHeight = bodyBottom - bodyTop;
  const liquidHeight = fillRatio * bodyHeight;
  const liquidY = bodyBottom - liquidHeight;
  const targetY = bodyBottom - 0.8 * bodyHeight;

  // Precision bar progress (0..120%, target notch at 83.3%)
  const barFillPct = Math.min(100, (targetRatio / 1.2) * 100);
  const barTargetPct = (1 / 1.2) * 100;

  const outlineColor =
    status === 'alarm'
      ? '#fb7185'
      : inSweetSpot || status === 'perfect'
        ? '#34d399'
        : 'rgba(148, 163, 184, 0.58)';

  return (
    <div className={`stage-canvas stage-${status}`}>
      {/* Connected Curved SVG IV Tubing (Donor Drip Chamber -> Pump -> Human Forearm) */}
      <svg
        className="iv-tubing-svg"
        viewBox="0 0 600 264"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 88 208 C 88 248, 195 248, 300 232 C 405 216, 470 236, 488 152"
          fill="none"
          stroke="rgba(148, 163, 184, 0.22)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 88 208 C 88 248, 195 248, 300 232 C 405 216, 470 236, 488 152"
          fill="none"
          stroke="#7f102c"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M 88 208 C 88 248, 195 248, 300 232 C 405 216, 470 236, 488 152"
          fill="none"
          stroke={status === 'alarm' ? '#fb7185' : '#f43f5e'}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray="14 18"
          className={isPumping ? 'tube-stream flowing' : 'tube-stream'}
        />
      </svg>

      {/* Left: Hanging Donor Blood Bag */}
      <div className="stage-col">
        <div className={`donor-rig ${isPumping ? 'is-pumping' : ''}`}>
          <div className="bag-hanger">
            <div className="bag-hook" />
            <div className="bag-ports">
              <span />
              <span />
            </div>
          </div>

          <div className="bag-body">
            <div
              className="bag-liquid"
              style={{ height: `${bagRemainingPct}%` }}
            >
              <div className="bag-wave" />
            </div>
            <div className="bag-gloss" />
            <div className="bag-label">
              <span className="bag-label-type">{donorType}</span>
              <span className="bag-barcode" />
            </div>
            <div className="bag-ticks">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>

          <div className="drip-chamber">
            <div className={`drip-drop ${isPumping ? 'dropping' : ''}`} />
            <div className="drip-pool" />
          </div>
        </div>
      </div>

      {/* Center: Big Digital Readout + Precision Target Bar + Stamp + Pump Rotor */}
      <div className="stage-center">
        <div className="digital-readout">
          <div className={`readout-live status-${status}`}>
            {pumpedMl.toFixed(1)}
            <span>mL</span>
          </div>
          <div className={`readout-target ${inSweetSpot ? 'in-zone' : ''}`}>
            <span className="target-dot" />
            {targetMl.toFixed(1)} mL
          </div>

          {/* Sleek Precision Target Gauge */}
          <div className="precision-bar">
            <div
              className="precision-notch"
              style={{ left: `${barTargetPct}%` }}
            />
            <div
              className={`precision-fill ${
                isOver ? 'over' : inSweetSpot ? 'sweet' : ''
              }`}
              style={{ width: `${barFillPct}%` }}
            />
          </div>
        </div>

        <div className={`delta-stamp ${deltaText ? 'visible' : ''} stamp-${status}`}>
          {deltaText ?? '\u00A0'}
        </div>

        {/* Visual Peristaltic Pump Wheel sitting on the IV line */}
        <div className={`pump-wheel ${isPumping ? 'spinning' : ''}`}>
          <span className="roller r1" />
          <span className="roller r2" />
          <span className="roller r3" />
          <span className="wheel-hub" />
        </div>
      </div>

      {/* Right: Expressive Human Body Recipient */}
      <div className="stage-col">
        <div className={`patient-human-wrap ${status === 'alarm' ? 'is-shaking' : ''}`}>
          <div className={`patient-type-pill pill-${status}`}>
            <Heart
              size={14}
              fill="currentColor"
              className={bpm > 0 ? 'heart-icon beating' : 'heart-icon'}
              style={
                bpm > 0
                  ? ({ animationDuration: beatDuration } as React.CSSProperties)
                  : undefined
              }
            />
            <span>{patientType}</span>
          </div>

          <svg
            viewBox="0 0 130 222"
            className={`recipient-human-svg ${inSweetSpot || status === 'perfect' ? 'is-sweet' : ''} ${status === 'alarm' ? 'is-alarm' : ''}`}
            aria-label="Human blood recipient"
          >
            <defs>
              <clipPath id="recipientBodyClip">
                <circle cx="65" cy="24" r="15.5" />
                <path
                  d="M 57 38 L 73 38 L 73 46
                     Q 96 47 101 56
                     L 111 108 Q 112 115 106 116 Q 100 117 98 110
                     L 90 73 L 88 128
                     L 93 206 Q 93 214 84 214 Q 76 214 75 205
                     L 70 142 L 60 142
                     L 55 205 Q 54 214 46 214 Q 37 214 37 206
                     L 42 128 L 40 73
                     L 32 110 Q 30 117 24 116 Q 18 115 19 108
                     L 29 56 Q 34 47 57 46 Z"
                />
              </clipPath>
              <linearGradient id="humanBloodGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isOver ? '#fb7185' : '#f43f5e'} />
                <stop offset="55%" stopColor="#be123c" />
                <stop offset="100%" stopColor="#7f102c" />
              </linearGradient>
            </defs>

            {/* Celebratory glow aura on PERFECT / GOOD */}
            {(status === 'perfect' || status === 'good') && (
              <ellipse
                cx="65"
                cy="112"
                rx="54"
                ry="98"
                fill="rgba(52, 211, 153, 0.14)"
                className="perfect-aura"
              />
            )}

            {/* Dark hollow body interior + rising blood + bubbles + internal veins */}
            <g clipPath="url(#recipientBodyClip)">
              <rect x="0" y="0" width="130" height="222" fill="#0b141f" />

              {/* Subtle internal circulatory vessels */}
              <path
                d="M 24 108 L 42 70 L 65 76 L 65 138 M 65 76 L 88 70 M 65 138 L 48 202 M 65 138 L 82 202 M 65 76 L 65 34"
                fill="none"
                stroke={isPumping ? 'rgba(251, 113, 133, 0.42)' : 'rgba(148, 163, 184, 0.14)'}
                strokeWidth="2"
                strokeDasharray="5 6"
                className={isPumping ? 'vein-pulse active' : 'vein-pulse'}
              />

              {/* Rising Blood Fill */}
              <rect
                x="0"
                y={liquidY}
                width="130"
                height={liquidHeight + 2}
                fill="url(#humanBloodGrad)"
              />

              {/* Animated liquid wave meniscus */}
              {liquidHeight > 3 && (
                <path
                  d={`M 0 ${liquidY} Q 32 ${liquidY - 3} 65 ${liquidY} T 130 ${liquidY} L 130 ${liquidY + 5} L 0 ${liquidY + 5} Z`}
                  fill="rgba(255, 228, 230, 0.48)"
                  className={isPumping ? 'liquid-wave moving' : 'liquid-wave'}
                />
              )}

              {/* Rising micro-bubbles while pumping */}
              {isPumping && liquidHeight > 22 && (
                <g className="blood-bubbles">
                  <circle cx="54" cy={liquidY + 18} r="2.2" fill="rgba(255,255,255,0.45)" />
                  <circle cx="74" cy={liquidY + 32} r="1.8" fill="rgba(255,255,255,0.38)" />
                  <circle cx="62" cy={liquidY + 46} r="2.4" fill="rgba(255,255,255,0.3)" />
                </g>
              )}
            </g>

            {/* Beating glowing heart inside chest */}
            <path
              d="M 69 78 C 69 75.5 66 74 64.5 76.2 C 63 74 60 75.5 60 78 C 60 81.2 64.5 84.5 64.5 84.5 C 64.5 84.5 69 81.2 69 78 Z"
              fill={status === 'alarm' ? '#64748b' : '#fb7185'}
              className={bpm > 0 ? 'chest-heart beating' : 'chest-heart'}
              style={
                bpm > 0
                  ? ({ animationDuration: beatDuration } as React.CSSProperties)
                  : undefined
              }
            />

            {/* Retro arcade X X eyes on mismatch / overload */}
            {status === 'alarm' && (
              <g stroke="#fb7185" strokeWidth="1.9" strokeLinecap="round">
                <line x1="57" y1="20" x2="62" y2="25" />
                <line x1="62" y1="20" x2="57" y2="25" />
                <line x1="68" y1="20" x2="73" y2="25" />
                <line x1="73" y1="20" x2="68" y2="25" />
              </g>
            )}

            {/* Sparkle stars on PERFECT hit */}
            {status === 'perfect' && (
              <g fill="#34d399" className="perfect-stars">
                <circle cx="24" cy="36" r="3" />
                <circle cx="106" cy="40" r="2.5" />
                <circle cx="110" cy="146" r="3" />
                <circle cx="18" cy="158" r="2.5" />
              </g>
            )}

            {/* Glowing Target Line across the human */}
            <line
              x1="12"
              y1={targetY}
              x2="118"
              y2={targetY}
              stroke="#34d399"
              strokeWidth="2"
              strokeDasharray="4 3"
              opacity="0.92"
            />
            <rect
              x="92"
              y={targetY - 15}
              width="32"
              height="13"
              rx="4"
              fill="#07110d"
              stroke="rgba(52, 211, 153, 0.55)"
              strokeWidth="1"
            />
            <text
              x="108"
              y={targetY - 6}
              textAnchor="middle"
              fill="#34d399"
              fontSize="8.5"
              fontWeight="800"
              fontFamily="JetBrains Mono, monospace"
            >
              {targetMl}
            </text>

            {/* Crisp Human Body Outline */}
            <circle
              cx="65"
              cy="24"
              r="15.5"
              fill="none"
              stroke={outlineColor}
              strokeWidth="2"
            />
            <path
              d="M 57 38 L 57 46 Q 34 47 29 56 L 19 108 Q 18 115 24 116 Q 30 117 32 110 L 40 73 L 42 128 L 37 206 Q 37 214 46 214 Q 54 214 55 205 L 60 142 L 70 142 L 75 205 Q 76 214 84 214 Q 93 214 93 206 L 88 128 L 90 73 L 98 110 Q 100 117 106 116 Q 112 115 111 108 L 101 56 Q 96 47 73 46 L 73 38"
              fill="none"
              stroke={outlineColor}
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {/* IV entry port dot on left forearm */}
            <circle
              cx="23"
              cy="108"
              r="4.2"
              fill={isPumping ? '#fb7185' : '#9f1239'}
              stroke="#e2e8f0"
              strokeWidth="1.5"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
