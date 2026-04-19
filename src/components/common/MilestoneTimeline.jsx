import { CheckCircle, Circle, Clock, XCircle, ChevronRight } from 'lucide-react'
import { getMilestoneStatusStyle, formatDate, getDaysUntilDeadline, formatCurrency } from '../../lib/utils'

const StatusIcon = ({ status }) => {
  const icons = {
    approved:    <CheckCircle className="w-5 h-5 text-emerald-500" />,
    in_progress: <Clock className="w-5 h-5 text-blue-500" />,
    submitted:   <Clock className="w-5 h-5 text-purple-500" />,
    failed:      <XCircle className="w-5 h-5 text-red-500" />,
    rejected:    <XCircle className="w-5 h-5 text-red-500" />,
    upcoming:    <Circle className="w-5 h-5 text-slate-300" />,
  }
  return icons[status] || icons.upcoming
}

export default function MilestoneTimeline({ milestones = [], onSubmitProof, isFounder = false }) {
  return (
    <div className="space-y-0">
      {milestones.map((m, idx) => {
        const styleInfo = getMilestoneStatusStyle(m.status)
        const days = getDaysUntilDeadline(m.deadline)
        const isActive = m.status === 'in_progress'

        return (
          <div key={m.id} className="flex gap-4">
            {/* Left line + icon */}
            <div className="flex flex-col items-center">
              <div className={`flex-shrink-0 w-10 h-10 rounded-full border-2 flex items-center justify-center z-10
                ${isActive ? 'border-blue-500 bg-blue-50 animate-pulse-slow' : 'border-slate-200 bg-white'}`}>
                <StatusIcon status={m.status} />
              </div>
              {idx < milestones.length - 1 && (
                <div className={`w-0.5 flex-1 my-1 ${
                  m.status === 'approved' ? 'bg-emerald-300' : 'bg-slate-200'
                }`} style={{ minHeight: 24 }} />
              )}
            </div>

            {/* Card */}
            <div className={`flex-1 mb-4 rounded-xl border p-4 transition-all duration-200
              ${isActive ? 'border-blue-200 bg-blue-50/40 shadow-sm' : 'border-slate-100 bg-white'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-medium text-slate-400">Phase {m.milestone_number}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${styleInfo.classes}`}>
                      {styleInfo.label}
                    </span>
                    {isActive && days !== null && (
                      <span className={`text-xs font-medium ${days < 7 ? 'text-red-600' : 'text-slate-500'}`}>
                        {days > 0 ? `${days} days left` : 'Overdue'}
                      </span>
                    )}
                  </div>
                  <h4 className="font-semibold text-slate-900 mt-1">{m.title}</h4>
                  <p className="text-sm text-slate-500 mt-0.5 line-clamp-2">{m.description}</p>
                  <div className="flex items-center gap-4 mt-2">
                    <span className="text-sm font-semibold text-blue-700">{formatCurrency(m.funding_amount)}</span>
                    <span className="text-xs text-slate-400">Due: {formatDate(m.deadline)}</span>
                  </div>
                </div>

                {isFounder && isActive && onSubmitProof && (
                  <button
                    onClick={() => onSubmitProof(m.id)}
                    className="flex-shrink-0 flex items-center gap-1 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium px-3 py-2 rounded-lg transition-colors"
                  >
                    Submit Proof
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
