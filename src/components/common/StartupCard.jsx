import { Link } from 'react-router-dom'
import { TrendingUp, Users, Shield, Lock } from 'lucide-react'
import TrustScoreBadge from './TrustScoreBadge'
import { formatCurrency, getFundingProgress, truncate } from '../../lib/utils'

export default function StartupCard({ startup, showInvest = true }) {
  if (!startup) return null

  const progress = getFundingProgress(startup.funding_raised_so_far, startup.total_funding_required)

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center text-white font-bold text-base flex-shrink-0">
              {startup.company_name?.charAt(0) ?? 'S'}
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900 text-base leading-tight truncate">{startup.company_name}</h3>
              <span className="text-xs font-medium px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full">{startup.industry}</span>
            </div>
          </div>
        </div>
        <TrustScoreBadge score={startup.trust_score ?? 50} size="sm" />
      </div>

      {/* Description */}
      <p className="text-sm text-slate-500 mb-4 flex-1 line-clamp-2">{truncate(startup.business_description, 110)}</p>

      {/* Funding Progress */}
      <div className="mb-3">
        <div className="flex justify-between text-xs text-slate-500 mb-1.5">
          <span>{formatCurrency(startup.funding_raised_so_far)} raised</span>
          <span>{progress}%</span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-slate-400 mt-1">Goal: {formatCurrency(startup.total_funding_required)}</p>
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-3 text-xs text-slate-500 mb-4">
        <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {startup.team_size} members</span>
        <span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5 text-emerald-500" /> Verified</span>
        <span className="flex items-center gap-1"><Lock className="w-3.5 h-3.5 text-blue-500" /> Escrow</span>
      </div>

      {/* CTA */}
      {showInvest && (
        <Link
          to={`/investor/startup/${startup.id}`}
          className="block w-full text-center bg-blue-700 hover:bg-blue-800 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
        >
          View & Invest
        </Link>
      )}
    </div>
  )
}
