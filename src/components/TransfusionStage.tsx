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
  const inSweetSpot = Math.abs(pumpedMl - targetMl) <= 4;
  const isOver = pumpedMl > targetMl * 1.03;
  const beatDuration = bpm > 0 ? `${(60 / bpm).toFixed(2)}s` : '0s';

  // SVG body vertical bounds: top y=8, bottom y=214 (total height = 206)
  const bodyTop = 8;
  const bodyBottom = 214;
  const bodyHeight = bodyBottom - bodyTop;
  const liquidHeight = fillRatio * bodyHeight;
  const liquidY = bodyBottom - liquidHeight;
  const targetY = bodyBottom - 0.8 * bodyHeight; // 80% up the body

  const outlineColor =
    status === 'alarm'
      ? '#fb7185'
      : inSweetSpot || status === 'perfect'
        ? '#34d399'
        : 'rgba(148, 163, 184, 0.55)';

  return (
    <div className={`stage-canvas stage-${status}`}>
      {/* Connected Curved SVG IV Tubing (Donor Drip Chamber -> Pump -> Human Arm) */}
      <svg
        className="iv-tubing-svg"
        viewBox="0 0 600 264"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {/* Outer translucent tube */}
        <path
          d="M 88 208 C 88 248, 195 248, 300 232 C 405 216, 470 236, 488 152"
          fill="none"
          stroke="rgba(148, 163, 184, 0.22)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Inner dark blood fill */}
        <path
          d="M 88 208 C 88 248, 195 248, 300 232 C 405 216, 470 236, 488 152"
          fill="none"
          stroke="#7f102c"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Animated flowing pulse inside tube */}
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

      {/* Center: Big Digital Readout + Delta Stamp + Spinning Pump Rotor */}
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

      {/* Right: Human Body Recipient filling up with blood */}
      <div className="stage-col">
        <div className="patient-human-wrap">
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
            className={`recipient-human-svg ${inSweetSpot ? 'is-sweet' : ''}`}
            aria-label="Human blood recipient"
          >
            <defs>
              <clipPath id="recipientBodyClip">
                {/* Head */}
                <circle cx="65" cy="24" r="15.5" />
                {/* Neck + Torso + Arms + Legs */}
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

            {/* Dark hollow body interior */}
            <g clipPath="url(#recipientBodyClip)">
              <rect x="0" y="0" width="130" height="222" fill="#0b141f" />
              {/* Rising Blood Fill */}
              <rect
                x="0"
                y={liquidY}
                width="130"
                height={liquidHeight + 2}
                fill="url(#humanBloodGrad)"
              />
              {/* Bright meniscus highlight */}
              {liquidHeight > 2 && (
                <rect
                  x="0"
                  y={liquidY}
                  width="130"
                  height="3"
                  fill="rgba(255, 228, 230, 0.55)"
                />
              )}
            </g>

            {/* Glowing Target Line across the human */}
            <line
              x1="12"
              y1={targetY}
              x2="118"
              y2={targetY}
              stroke="#34d399"
              strokeWidth="2"
              strokeDasharray="4 3"
              opacity="0.9"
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
              r="4"
              fill={isPumping ? '#fb7185' : '#9f1239'}
              stroke="#e2e8f0"
              strokeWidth="1.4"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
