import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { TrendingUp, IndianRupee, CheckCircle, Bell, AlertTriangle, Eye, ChevronRight, Activity, Star, ShieldCheck } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import { springApi } from '../../lib/api'
import { formatCurrency, formatRelativeTime, getTrustScoreColor, getFundingProgress } from '../../lib/utils'

const MOCK_ALERTS = [
  { id: '1', title: 'Milestone Approved', message: 'AgroMitra completed Phase 1 — Prototype verified by AI.', type: 'success', time: '2h ago' },
  { id: '2', title: 'New Startup Listed', message: 'ShikshaBot is now accepting investments.', type: 'info', time: '1d ago' },
]

function StatCard({ label, value, icon: Icon, color, sub }) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <p className="text-2xl font-extrabold text-slate-900">{value}</p>
        <p className="text-sm text-slate-500">{label}</p>
        {sub && <p className="text-xs text-emerald-600 font-medium mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

export default function InvestorDashboard() {
  const { profile } = useSelector(s => s.auth)
  const [investments, setInvestments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const { data } = await springApi.get('/investor/portfolio')
        if (data?.length) {
          setInvestments(data.map(inv => ({
            id: inv.id,
            company_name: inv.startup?.companyName,
            industry: 'Tech', // default for now
            trust_score: inv.startup?.trustScore || 50,
            amount: parseInt(inv.amountWei) / 1e18 || 0, // Convert Wei to ETH for display if needed, or keep as string
            status: inv.status,
            startup_id: inv.startup?.id,
            funding_raised_so_far: 0,
            total_funding_required: parseInt(inv.startup?.fundingGoalWei) / 1e18 || 0,
            current_milestone: 'Active',
          })))
        }
      } catch(err) {
        console.error("Failed to fetch portfolio: ", err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [profile])

  const totalInvested = investments.reduce((s, i) => s + i.amount, 0)
  const healthScore = investments.length ? Math.round(investments.reduce((s, i) => s + i.trust_score, 0) / investments.length) : 0

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {profile?.full_name?.split(' ')[0] || 'Investor'} 👋</h1>
          <p className="text-slate-500 mt-1">Here's your investment portfolio at a glance.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Invested" value={formatCurrency(totalInvested, 'ETH')} icon={Activity} color="bg-blue-700" />
          <StatCard label="Active Startups" value={investments.length} icon={TrendingUp} color="bg-emerald-600" />
          <StatCard label="Milestones Done" value={investments.length > 0 ? 1 : 0} icon={CheckCircle} color="bg-purple-600" />
          <StatCard label="Portfolio Health" value={`${healthScore}/100`} icon={ShieldCheck} color={healthScore >= 75 ? 'bg-emerald-600' : healthScore >= 50 ? 'bg-amber-500' : 'bg-red-500'} />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* My Investments */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">My Investments</h2>
              <Link to="/investor/portfolio" className="text-sm text-blue-700 font-medium hover:underline flex items-center gap-1">View All <ChevronRight className="w-4 h-4" /></Link>
            </div>
            {loading ? (
              <div className="space-y-3">{[1,2].map(i => <div key={i} className="card h-24 animate-pulse bg-slate-100" />)}</div>
            ) : investments.length === 0 ? (
              <div className="card text-center py-12">
                <Activity className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 mb-4">No investments yet.</p>
                <Link to="/investor/explore" className="btn-primary text-sm px-5 py-2.5">Explore Startups</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {investments.map(inv => {
                  const progress = getFundingProgress(inv.funding_raised_so_far, inv.total_funding_required)
                  const tc = getTrustScoreColor(inv.trust_score)
                  return (
                    <Link key={inv.id} to={`/investor/startup/${inv.startup_id}`}
                      className="card hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 block">
                      <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                          {inv.company_name?.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <h3 className="font-bold text-slate-900">{inv.company_name}</h3>
                            <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{inv.industry}</span>
                          </div>
                          <p className="text-xs text-slate-500 truncate">{inv.current_milestone}</p>
                          <div className="flex items-center gap-3 mt-1.5">
                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full" style={{ width: `${progress}%` }} />
                            </div>
                            <span className="text-xs text-slate-400">{progress}%</span>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="font-bold text-blue-700">{formatCurrency(inv.amount, 'ETH')}</p>
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${tc.text} ${tc.bg} ${tc.border}`}>
                            ★ {inv.trust_score}
                          </span>
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}

            {/* Explore CTA */}
            <Link to="/investor/explore" className="mt-4 flex items-center justify-center gap-2 border-2 border-dashed border-blue-200 hover:border-blue-400 text-blue-600 font-medium py-3 rounded-xl transition-colors text-sm">
              <Eye className="w-4 h-4" /> Explore More Startups
            </Link>
          </div>

          {/* Alerts Sidebar */}
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-4">Recent Alerts</h2>
            <div className="space-y-3">
              {MOCK_ALERTS.map(a => (
                <div key={a.id} className={`card border ${a.type === 'success' ? 'border-emerald-200 bg-emerald-50/50' : a.type === 'warning' ? 'border-amber-200 bg-amber-50/50' : 'border-blue-100'}`}>
                  <div className="flex items-start gap-2.5">
                    {a.type === 'success' ? <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" /> :
                     a.type === 'warning' ? <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" /> :
                     <Bell className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />}
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{a.message}</p>
                      <p className="text-xs text-slate-400 mt-1">{a.time}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Protection Fund */}
            <div className="mt-4 card border border-blue-100 bg-blue-50/50">
              <h3 className="font-semibold text-blue-900 text-sm mb-1">🛡️ Platform Protection Fund</h3>
              <p className="text-2xl font-extrabold text-blue-700">0.05 ETH</p>
              <div className="h-1.5 bg-blue-100 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full" style={{ width: '68%' }} />
              </div>
              <p className="text-xs text-blue-600 mt-1">68% funded — protects your investments</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
