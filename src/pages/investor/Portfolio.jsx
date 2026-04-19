import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { IndianRupee, TrendingUp, CheckCircle, Clock, XCircle } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import { supabase } from '../../lib/supabase'
import { formatCurrency, formatDate, getFundingProgress, getTrustScoreColor } from '../../lib/utils'

const MOCK_PORTFOLIO = [
  { id: '1', company_name: 'AgroMitra', industry: 'AgriTech', trust_score: 87, amount: 2000, status: 'active', invested_at: '2024-02-10', startup_id: '1', funding_raised_so_far: 380000, total_funding_required: 500000, milestones_done: 1, milestones_total: 3 },
  { id: '2', company_name: 'MediSahay', industry: 'HealthTech', trust_score: 74, amount: 1000, status: 'active', invested_at: '2024-03-01', startup_id: '2', funding_raised_so_far: 120000, total_funding_required: 300000, milestones_done: 0, milestones_total: 2 },
  { id: '3', company_name: 'ShikshaBot', industry: 'EdTech', trust_score: 91, amount: 5000, status: 'active', invested_at: '2024-01-15', startup_id: '3', funding_raised_so_far: 470000, total_funding_required: 500000, milestones_done: 2, milestones_total: 3 },
]

export default function Portfolio() {
  const { profile } = useSelector(s => s.auth)
  const [investments, setInvestments] = useState(MOCK_PORTFOLIO)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      if (!profile?.id) { setLoading(false); return }
      const { data } = await supabase.from('investments').select('*, startup_profiles(*)').eq('investor_id', profile.id).eq('payment_status', 'completed')
      if (data?.length) setInvestments(data.map(inv => ({ ...inv, company_name: inv.startup_profiles?.company_name, industry: inv.startup_profiles?.industry, trust_score: inv.startup_profiles?.trust_score, startup_id: inv.startup_id, funding_raised_so_far: inv.startup_profiles?.funding_raised_so_far, total_funding_required: inv.startup_profiles?.total_funding_required })))
      setLoading(false)
    }
    load()
  }, [profile])

  const totalInvested = investments.reduce((s, i) => s + i.amount, 0)

  return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div><h1 className="text-2xl font-bold text-slate-900">My Portfolio</h1>
            <p className="text-slate-500 mt-1">{investments.length} active investment{investments.length !== 1 ? 's' : ''}</p></div>
          <div className="text-right">
            <p className="text-sm text-slate-500">Total Invested</p>
            <p className="text-2xl font-extrabold text-blue-700">{formatCurrency(totalInvested)}</p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-28 bg-white rounded-2xl animate-pulse border border-slate-100" />)}</div>
        ) : (
          <div className="space-y-4">
            {investments.map(inv => {
              const progress = getFundingProgress(inv.funding_raised_so_far, inv.total_funding_required)
              const tc = getTrustScoreColor(inv.trust_score)
              const milePct = inv.milestones_total ? Math.round((inv.milestones_done / inv.milestones_total) * 100) : 0
              return (
                <Link key={inv.id} to={`/investor/startup/${inv.startup_id}`}
                  className="bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 block">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
                      {inv.company_name?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold text-slate-900">{inv.company_name}</h3>
                        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{inv.industry}</span>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${tc.text} ${tc.bg} ${tc.border}`}>★ {inv.trust_score}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 mt-1.5">
                        <div>
                          <p className="text-xs text-slate-400 mb-0.5">Funding Progress</p>
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full" style={{ width: `${progress}%` }} /></div>
                            <span className="text-xs text-slate-500">{progress}%</span>
                          </div>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400 mb-0.5">Milestones</p>
                          <div className="flex items-center gap-1 text-xs">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                            <span>{inv.milestones_done}/{inv.milestones_total} done</span>
                          </div>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400 mb-0.5">Invested On</p>
                          <p className="text-xs text-slate-600">{formatDate(inv.invested_at)}</p>
                        </div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-lg font-extrabold text-blue-700">{formatCurrency(inv.amount)}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${inv.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-50 text-gray-500'}`}>
                        {inv.status}
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
        <div className="mt-6 text-center">
          <Link to="/investor/explore" className="btn-primary inline-flex gap-2 px-6 py-3 text-sm"><TrendingUp className="w-4 h-4" /> Explore More Startups</Link>
        </div>
      </main>
    </div>
  )
}
