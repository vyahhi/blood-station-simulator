import { X } from 'lucide-react';
import { BLOOD_TYPES, COMPATIBLE_DONORS } from '../game/blood';

interface CompatibilityModalProps {
  onClose: () => void;
}

export function CompatibilityModal({ onClose }: CompatibilityModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>RBC Compatibility Chart</h2>
            <p>Safe donor blood bags for each patient blood type</p>
          </div>
          <button
            className="icon-btn"
            onClick={onClose}
            aria-label="Close chart"
          >
            <X size={18} />
          </button>
        </div>

        <div className="compat-grid">
          {BLOOD_TYPES.map((recipient) => (
            <div key={recipient} className="compat-row">
              <div className="compat-recipient">{recipient}</div>
              <div className="compat-arrow">←</div>
              <div className="compat-donors">
                {COMPATIBLE_DONORS[recipient].map((donor) => (
                  <span
                    key={donor}
                    className={`compat-pill ${donor === 'O-' ? 'pill-oneg' : ''}`}
                  >
                    {donor}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="compat-tips">
          <div>
            <strong>O-</strong> = Universal Donor (works for everyone, but
            conserve it!)
          </div>
          <div>
            <strong>AB+</strong> = Universal Recipient (accepts any blood type)
          </div>
          <div>
            <strong>Rule of thumb:</strong> Never give A, B, or + to a patient
            who doesn&apos;t have it.
          </div>
        </div>
      </div>
    </div>
  );
}
