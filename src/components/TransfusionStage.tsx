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

  // Tank scale goes from 0 to 125% of targetMl, so the target line sits at 80% height
  const tankMaxMl = targetMl * 1.25;
  const tankFillPct = Math.max(0, Math.min(100, (pumpedMl / tankMaxMl) * 100));
  const targetLinePct = 80;
  const inSweetSpot = Math.abs(pumpedMl - targetMl) <= 4;
  const beatDuration = bpm > 0 ? `${(60 / bpm).toFixed(2)}s` : '0s';

  return (
    <div className={`stage-canvas stage-${status}`}>
      {/* Connected Curved SVG IV Tubing (Donor Drip Chamber -> Pump -> Patient Tank) */}
      <svg
        className="iv-tubing-svg"
        viewBox="0 0 600 250"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {/* Outer translucent tube */}
        <path
          d="M 88 202 C 88 242, 185 242, 300 226 C 415 210, 512 242, 512 204"
          fill="none"
          stroke="rgba(148, 163, 184, 0.22)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Inner dark blood fill */}
        <path
          d="M 88 202 C 88 242, 185 242, 300 226 C 415 210, 512 242, 512 204"
          fill="none"
          stroke="#7f102c"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Animated flowing pulse inside tube */}
        <path
          d="M 88 202 C 88 242, 185 242, 300 226 C 415 210, 512 242, 512 204"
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

      {/* Right: Patient Pulsing Heart + Graduated Fill Tank */}
      <div className="stage-col">
        <div className="patient-tank-wrap">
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

          <div className={`tank-glass ${inSweetSpot ? 'tank-sweet' : ''}`}>
            <div className="tank-gloss" />

            {/* Neon Target Line */}
            <div
              className="tank-target-line"
              style={{ bottom: `${targetLinePct}%` }}
            >
              <span className="tank-target-tag">{targetMl}</span>
            </div>

            {/* Rising Blood Fill */}
            <div
              className={`tank-liquid ${
                pumpedMl > targetMl * 1.03 ? 'over' : ''
              }`}
              style={{ height: `${tankFillPct}%` }}
            >
              <div className="tank-surface" />
            </div>

            {/* Glass Graduation Marks */}
            <div className="tank-ticks">
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>

          <div className="tank-port" />
        </div>
      </div>
    </div>
  );
}
