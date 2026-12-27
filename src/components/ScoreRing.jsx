import { gradeColor } from '../lib/config.js';

export default function ScoreRing({ score, size = 130, stroke = 10 }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Math.round(score ?? 0)));
  const offset = circumference - (clamped / 100) * circumference;
  const color = gradeColor(clamped);

  return (
    <div className="score-ring" style={{ width: size, height: size }} role="img" aria-label={`Score ${clamped} out of 100`}>
      <svg width={size} height={size}>
        <circle className="ring-bg" cx={size / 2} cy={size / 2} r={radius} strokeWidth={stroke} />
        <circle
          className="ring-fg"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          stroke={color}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="ring-label">
        <span className="ring-value" style={{ color }}>{clamped}</span>
        <span className="ring-max">/ 100</span>
      </div>
    </div>
  );
}
