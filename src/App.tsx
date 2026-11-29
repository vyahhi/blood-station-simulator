import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Droplet,
  Play,
  Plus,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BLOOD_TYPES,
  BloodType,
  FLOW_PROFILES,
  Patient,
  RoundResult,
  evaluateTransfusion,
  generatePatient,
  isCompatible,
} from './game/blood';
import { soundEngine } from './game/sound';
import { LeaderboardStats, loadStats, saveStats } from './game/storage';
import { HospitalScene } from './components/HospitalScene';
import { CompatibilityModal } from './components/CompatibilityModal';

type Phase = 'ready' | 'pumping' | 'coasting' | 'result';

export function App() {
  const [round, setRound] = useState(1);
  const [patient, setPatient] = useState<Patient>(() =>
    generatePatient('classic', 1)
  );
  const [selectedDonor, setSelectedDonor] = useState<BloodType>('O+');
  const [phase, setPhase] = useState<Phase>('ready');

  const [pumpedMl, setPumpedMl] = useState(0);
  const [result, setResult] = useState<RoundResult | null>(null);
  const [streak, setStreak] = useState(0);

  const [muted, setMuted] = useState(false);
  const [showChart, setShowChart] = useState(false);
  const [stats, setStats] = useState<LeaderboardStats>(() => loadStats());

  const holdingRef = useRef(false);
  const pumpedRef = useRef(0);
  const rateRef = useRef(0);
  const phaseRef = useRef<Phase>('ready');
  const patientRef = useRef(patient);
  const donorRef = useRef(selectedDonor);
  const streakRef = useRef(streak);

  phaseRef.current = phase;
  patientRef.current = patient;
  donorRef.current = selectedDonor;
  streakRef.current = streak;

  const updateAndPersistStats = useCallback(
    (updater: (prev: LeaderboardStats) => LeaderboardStats) => {
      setStats((prev) => {
        const next = updater(prev);
        saveStats(next);
        return next;
      });
    },
    []
  );

  const finalizeRound = useCallback(
    (finalMl: number) => {
      soundEngine.stopPump();
      holdingRef.current = false;
      rateRef.current = 0;

      const curPatient = patientRef.current;
      const curDonor = donorRef.current;
      const curStreak = streakRef.current;

      const evalRes = evaluateTransfusion(
        curPatient,
        curDonor,
        finalMl,
        curStreak
      );
      setResult(evalRes);
      setPhase('result');

      const isGood =
        evalRes.grade === 'PERFECT' ||
        evalRes.grade === 'SURGICAL' ||
        evalRes.grade === 'STABLE' ||
        evalRes.grade === 'SHAKY';

      if (evalRes.grade === 'PERFECT') {
        soundEngine.playPerfect();
      } else if (isGood) {
        soundEngine.playSuccess();
      } else {
        soundEngine.playFlatlineAlarm();
      }

      const nextStreak = isGood ? curStreak + 1 : 0;
      setStreak(nextStreak);

      updateAndPersistStats((prev) => ({
        ...prev,
        bestErrorMl:
          evalRes.compatible &&
          (prev.bestErrorMl === null || evalRes.absErrorMl < prev.bestErrorMl)
            ? evalRes.absErrorMl
            : prev.bestErrorMl,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        totalPatientsSaved: prev.totalPatientsSaved + (isGood ? 1 : 0),
        perfectHits: prev.perfectHits + (evalRes.grade === 'PERFECT' ? 1 : 0),
      }));
    },
    [updateAndPersistStats]
  );

  const loadNextPatient = useCallback((nextRound: number) => {
    soundEngine.stopPump();
    holdingRef.current = false;
    pumpedRef.current = 0;
    rateRef.current = 0;
    setPumpedMl(0);
    setResult(null);
    setRound(nextRound);
    setPatient(generatePatient('classic', nextRound));
    setPhase('ready');
  }, []);

  // 60fps pumping & clamping coast loop
  useEffect(() => {
    if (phase !== 'pumping' && phase !== 'coasting') return;

    let animId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const curPatient = patientRef.current;
      const profile = FLOW_PROFILES[curPatient.flowMode];

      if (holdingRef.current) {
        rateRef.current = Math.min(
          profile.maxRate,
          rateRef.current + profile.accel * dt
        );
      } else {
        rateRef.current = Math.max(
          0,
          rateRef.current * Math.exp(-profile.coastDecay * dt)
        );
        if (rateRef.current < 1.2) {
          rateRef.current = 0;
        }
      }

      pumpedRef.current += rateRef.current * dt;
      setPumpedMl(pumpedRef.current);

      soundEngine.updatePump(pumpedRef.current / curPatient.targetMl);

      if (
        !isCompatible(curPatient.bloodType, donorRef.current) &&
        pumpedRef.current >= 18
      ) {
        finalizeRound(pumpedRef.current);
        return;
      }

      if (pumpedRef.current >= curPatient.maxSafeMl) {
        finalizeRound(pumpedRef.current);
        return;
      }

      if (!holdingRef.current && rateRef.current === 0) {
        finalizeRound(pumpedRef.current);
        return;
      }

      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [phase, finalizeRound]);

  const startHolding = useCallback(() => {
    if (showChart || phaseRef.current !== 'ready') return;
    holdingRef.current = true;
    pumpedRef.current = 0;
    rateRef.current = 22;
    setPhase('pumping');
    soundEngine.startPump();
  }, [showChart]);

  const stopHolding = useCallback(() => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    soundEngine.stopPump();
    if (phaseRef.current === 'pumping') {
      setPhase('coasting');
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showChart) {
        if (e.key === 'Escape') setShowChart(false);
        return;
      }
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        if (phaseRef.current === 'ready') {
          startHolding();
        } else if (phaseRef.current === 'result') {
          loadNextPatient(round + 1);
        }
      } else if (e.code === 'Enter' && phaseRef.current === 'result') {
        e.preventDefault();
        loadNextPatient(round + 1);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        stopHolding();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [loadNextPatient, round, showChart, startHolding, stopHolding]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleSelectDonor = (bt: BloodType) => {
    if (phase !== 'ready') return;
    setSelectedDonor(bt);
    soundEngine.playBagClick();
  };

  // Visual status & BPM
  const progressRatio = pumpedMl / patient.targetMl;
  let status: 'idle' | 'pumping' | 'perfect' | 'good' | 'warn' | 'alarm' =
    phase === 'pumping' || phase === 'coasting' ? 'pumping' : 'idle';
  let bpm = 72;

  if (result) {
    if (result.grade === 'MISMATCH' || result.grade === 'OVERFILL') {
      status = 'alarm';
      bpm = 0;
    } else if (result.grade === 'PERFECT') {
      status = 'perfect';
      bpm = 68;
    } else if (result.grade === 'SURGICAL' || result.grade === 'STABLE') {
      status = 'good';
      bpm = 74;
    } else {
      status = 'warn';
      bpm = 112;
    }
  } else if (phase === 'pumping' || phase === 'coasting') {
    bpm = 76 + Math.min(90, progressRatio * 80);
    if (progressRatio > 1.03) status = 'alarm';
  }

  let deltaText: string | null = null;
  if (result) {
    if (result.grade === 'MISMATCH') {
      deltaText = `${selectedDonor} ✕ ${patient.bloodType}`;
    } else if (result.grade === 'PERFECT') {
      deltaText = `★ ±0.0 mL`;
    } else {
      deltaText = `${result.deltaMl > 0 ? '+' : ''}${result.deltaMl.toFixed(1)} mL`;
    }
  }

  // Progress bar scale: 0..120% of targetMl, so target sits at 83.3%
  const barFillPct = Math.min(100, (progressRatio / 1.2) * 100);
  const barTargetPct = (1 / 1.2) * 100;

  return (
    <div className="app-shell">
      {/* Minimal Top Bar: Drop · Streak Dots · Medical Cross Chart & Audio */}
      <header className="top-bar">
        <div className="top-left">
          <Droplet size={24} fill="#e4525b" color="#e4525b" />
          {stats.bestErrorMl !== null && (
            <span className="best-chip" title="Best accuracy">
              ±{stats.bestErrorMl.toFixed(1)}
            </span>
          )}
        </div>

        {/* 5 Minimal Streak Dots */}
        <div className="streak-dots" title={`Streak: ${streak}`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={`streak-dot ${i < streak % 5 || (streak >= 5 && i < 5) ? 'filled' : ''}`}
            />
          ))}
        </div>

        <div className="top-right">
          <button
            className="minimal-icon-btn"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
          </button>
          <button
            className="minimal-icon-btn cross-btn"
            onClick={() => setShowChart(true)}
            aria-label="Blood compatibility chart"
            title="Compatibility chart"
          >
            <Plus size={22} strokeWidth={3.2} />
          </button>
        </div>
      </header>

      {/* Centerpiece Hospital Scene */}
      <HospitalScene
        donorType={selectedDonor}
        patientType={patient.bloodType}
        appearance={patient.appearance}
        pumpedMl={pumpedMl}
        targetMl={patient.targetMl}
        bpm={bpm}
        isPumping={phase === 'pumping' || phase === 'coasting'}
        status={status}
        deltaText={deltaText}
      />

      {/* Wide Minimal Progress Track with Target Bullseye */}
      <section className="meter-section">
        <div className="meter-drop">
          <Droplet size={20} fill="#e4525b" color="#e4525b" />
        </div>

        <div className="meter-wrap">
          {/* Live mL + Target Bullseye positioned over the target notch */}
          <div
            className="target-marker-head"
            style={{ left: `${barTargetPct}%` }}
          >
            <span className="target-ml-tag">{patient.targetMl} mL</span>
            <span className="bullseye-icon">
              <span />
            </span>
          </div>

          <div className="meter-track">
            <div
              className="meter-sweet-band"
              style={{ left: `${barTargetPct}%` }}
            />
            <div
              className="meter-fill"
              style={{ width: `${barFillPct}%` }}
            />
            <div
              className="meter-target-pin"
              style={{ left: `${barTargetPct}%` }}
            />
          </div>

          <div className="meter-live-ml">{pumpedMl.toFixed(1)} mL</div>
        </div>
      </section>

      {/* Bottom Dock: Illustrated Blood Bag Cards + Tactile Circular Pump Button */}
      <section className="bottom-dock">
        <div className="bag-cards-grid">
          {BLOOD_TYPES.map((bt) => {
            const active = selectedDonor === bt;
            const compatible = isCompatible(patient.bloodType, bt);
            return (
              <button
                key={bt}
                className={`bag-card-btn ${active ? 'selected' : ''} ${
                  compatible ? 'is-compatible' : ''
                }`}
                disabled={phase !== 'ready'}
                onClick={() => handleSelectDonor(bt)}
                title={
                  compatible
                    ? `${bt} compatible with ${patient.bloodType}`
                    : `${bt} incompatible`
                }
              >
                {compatible && <span className="compat-dot" />}
                <div className="mini-bag-icon">
                  <span className="mini-cap" />
                  <span className="mini-shell">
                    <span className="mini-blood" />
                    <span className="mini-badge">{bt}</span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Circular Tactile Play / Hold-to-Pump Trigger */}
        <button
          className={`pump-trigger circle-trigger ${
            phase === 'pumping' ? 'is-held' : ''
          } ${phase === 'result' ? 'is-done' : ''}`}
          disabled={phase === 'coasting'}
          aria-label={phase === 'result' ? 'Next patient' : 'Hold to pump'}
          onPointerDown={(e) => {
            e.preventDefault();
            if (phase === 'result') {
              loadNextPatient(round + 1);
            } else {
              startHolding();
            }
          }}
          onPointerUp={stopHolding}
          onPointerLeave={stopHolding}
          onPointerCancel={stopHolding}
        >
          {phase === 'result' ? (
            <RotateCw size={30} strokeWidth={2.6} />
          ) : (
            <Play size={30} fill="currentColor" style={{ marginLeft: 3 }} />
          )}
        </button>
      </section>

      {showChart && <CompatibilityModal onClose={() => setShowChart(false)} />}
    </div>
  );
}

export default App;
