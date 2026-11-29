import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Droplet,
  Flame,
  HelpCircle,
  RotateCw,
  Trophy,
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
import { EcgMonitor } from './components/EcgMonitor';
import { TransfusionStage } from './components/TransfusionStage';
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

  // Physics loop for pumping & coasting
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

      // Immediate mismatch alarm once ~18 mL enters the line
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

  // Derive visual status & ECG BPM
  const progressRatio = pumpedMl / patient.targetMl;
  let ecgStatus: 'normal' | 'warning' | 'danger' | 'flatline' | 'perfect' =
    'normal';
  let stageStatus: 'idle' | 'pumping' | 'perfect' | 'good' | 'warn' | 'alarm' =
    phase === 'pumping' || phase === 'coasting' ? 'pumping' : 'idle';
  let bpm = 72;

  if (result) {
    if (result.grade === 'MISMATCH' || result.grade === 'OVERFILL') {
      ecgStatus = 'flatline';
      stageStatus = 'alarm';
      bpm = 0;
    } else if (result.grade === 'PERFECT') {
      ecgStatus = 'perfect';
      stageStatus = 'perfect';
      bpm = 68;
    } else if (result.grade === 'SURGICAL' || result.grade === 'STABLE') {
      ecgStatus = 'normal';
      stageStatus = 'good';
      bpm = 74;
    } else {
      ecgStatus = 'warning';
      stageStatus = 'warn';
      bpm = 114;
    }
  } else if (phase === 'pumping' || phase === 'coasting') {
    bpm = 76 + Math.min(95, progressRatio * 82);
    if (progressRatio > 1.03) {
      ecgStatus = 'danger';
      stageStatus = 'alarm';
    } else if (progressRatio > 0.85) {
      ecgStatus = 'warning';
    }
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

  return (
    <div className={`app-shell ${stageStatus === 'alarm' ? 'screen-alarm' : ''}`}>
      {/* Minimal Visual Header */}
      <header className="top-bar">
        <div className="brand">
          <div className="brand-icon">
            <Droplet size={18} fill="currentColor" />
          </div>
          <h1>BLOOD STATION</h1>
        </div>

        <div className="top-metrics">
          <div className="metric-pill" title="Best accuracy">
            <Trophy size={14} className="amber" />
            <span>
              {stats.bestErrorMl !== null
                ? `±${stats.bestErrorMl.toFixed(1)}`
                : '—'}
            </span>
          </div>
          <div className="metric-pill" title="Current streak">
            <Flame size={14} className="crimson" />
            <span>{streak}</span>
          </div>
          <button
            className="icon-btn"
            onClick={() => setShowChart(true)}
            aria-label="Blood type compatibility chart"
            title="Compatibility chart"
          >
            <HelpCircle size={17} />
          </button>
          <button
            className="icon-btn"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
        </div>
      </header>

      {/* Main Visual Console */}
      <main className="arcade-card">
        {/* Live ECG Strip */}
        <EcgMonitor
          bpm={bpm}
          status={ecgStatus}
          pumping={phase === 'pumping' || phase === 'coasting'}
        />

        {/* Visual Donor Bag -> IV Line -> Patient Fill Tank */}
        <TransfusionStage
          donorType={selectedDonor}
          patientType={patient.bloodType}
          pumpedMl={pumpedMl}
          targetMl={patient.targetMl}
          bpm={bpm}
          isPumping={phase === 'pumping' || phase === 'coasting'}
          status={stageStatus}
          deltaText={deltaText}
        />

        {/* Mini Visual Blood Bag Selector */}
        <div className="donor-grid">
          {BLOOD_TYPES.map((bt) => {
            const active = selectedDonor === bt;
            const compatible = isCompatible(patient.bloodType, bt);
            return (
              <button
                key={bt}
                className={`mini-bag-btn ${active ? 'selected' : ''} ${
                  compatible ? 'is-compatible' : ''
                }`}
                disabled={phase !== 'ready'}
                onClick={() => handleSelectDonor(bt)}
                title={compatible ? `${bt} compatible with ${patient.bloodType}` : `${bt} incompatible`}
              >
                <span className="mini-bag-fill" />
                {compatible && <span className="compat-dot" />}
                <span className="mini-bag-type">{bt}</span>
              </button>
            );
          })}
        </div>

        {/* Big Tactile Hold Button */}
        <button
          className={`pump-trigger ${phase === 'pumping' ? 'is-held' : ''} ${
            phase === 'result' ? 'is-done' : ''
          }`}
          disabled={phase === 'coasting'}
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
            <>
              <RotateCw size={22} />
              <span>NEXT</span>
            </>
          ) : (
            <>
              <Droplet size={24} fill="currentColor" />
              <span>{phase === 'pumping' ? 'PUMPING...' : 'HOLD TO PUMP'}</span>
            </>
          )}
        </button>
      </main>

      {showChart && <CompatibilityModal onClose={() => setShowChart(false)} />}
    </div>
  );
}

export default App;
