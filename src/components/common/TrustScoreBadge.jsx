export default function TrustScoreBadge({ score, size = 'md', showLabel = true }) {
  const getColor = (s) => {
    if (s >= 75) return { ring: '#10b981', bg: '#ecfdf5', text: '#065f46', label: 'High Trust' }
    if (s >= 50) return { ring: '#f59e0b', bg: '#fffbeb', text: '#78350f', label: 'Moderate' }
    return { ring: '#ef4444', bg: '#fef2f2', text: '#7f1d1d', label: 'Low Trust' }
  }

  const color = getColor(score)
  const sizes = {
    sm: { svg: 56, r: 22, stroke: 5, fontSize: 11, labelSize: 8 },
    md: { svg: 80, r: 32, stroke: 7, fontSize: 16, labelSize: 9 },
    lg: { svg: 120, r: 48, stroke: 9, fontSize: 24, labelSize: 12 },
  }
  const dim = sizes[size]
  const circumference = 2 * Math.PI * dim.r
  const offset = circumference - (score / 100) * circumference

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={dim.svg} height={dim.svg} viewBox={`0 0 ${dim.svg} ${dim.svg}`}>
        <circle
          cx={dim.svg / 2} cy={dim.svg / 2} r={dim.r}
          fill={color.bg} stroke="#e2e8f0" strokeWidth={dim.stroke}
        />
        <circle
          cx={dim.svg / 2} cy={dim.svg / 2} r={dim.r}
          fill="none" stroke={color.ring} strokeWidth={dim.stroke}
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" className="score-ring" style={{ transform: 'rotate(-90deg)', transformOrigin: 'center' }}
        />
        <text
          x="50%" y="50%" textAnchor="middle" dominantBaseline="middle"
          fontSize={dim.fontSize} fontWeight="700" fill={color.text}
        >{score}</text>
      </svg>
      {showLabel && (
        <span className="text-xs font-medium" style={{ color: color.text }}>{color.label}</span>
      )}
    </div>
  )
}
