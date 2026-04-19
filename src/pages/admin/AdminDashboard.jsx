import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Users, CheckCircle, AlertTriangle, Clock, Activity, Eye, ShieldAlert, Link as LinkIcon } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import { supabase } from '../../lib/supabase'
import { formatCurrency, formatRelativeTime, getTrustScoreColor } from '../../lib/utils'

const MOCK_PENDING = [
  { id: '10', company_name: 'CleanFarm Tech', industry: 'AgriTech', trust_score: 63, created_at: new Date(Date.now() - 8 * 3600000).toISOString(), status: 'pending_review' },
  { id: '11', company_name: 'MicroBank.AI', industry: 'FinTech', trust_score: 51, created_at: new Date(Date.now() - 24 * 3600000).toISOString(), status: 'pending_review' },
]
const MOCK_SUBMISSIONS = [
  { id: 's1', startup_name: 'AgroMitra', milestone_title: 'Phase 2 — 2,000 Farmers', ai_decision: 'flagged', ai_confidence_score: 71, created_at: new Date(Date.now() - 3600000).toISOString() },
  { id: 's2', startup_name: 'ShikshaBot', milestone_title: 'Phase 3 — ₹2.5L MRR', ai_decision: 'approved', ai_confidence_score: 94, created_at: new Date(Date.now() - 7200000).toISOString() },
]

function StatCard({ label, value, icon: Icon, color, className = '' }) {
  return (
    <div className={`card flex items-center gap-4 ${className}`}>
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div>
        <p className="text-2xl font-extrabold text-slate-900">{value}</p>
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const [pendingStartups, setPendingStartups] = useState(MOCK_PENDING)
  const [flaggedSubmissions, setFlaggedSubmissions] = useState(MOCK_SUBMISSIONS)
  const [stats, setStats] = useState({ total_startups: 127, active_investments: 412, total_escrow: 0.05, fraud_cases: 3 })

  useEffect(() => {
    const load = async () => {
      const { data: ps } = await supabase.from('startup_profiles').select('id, company_name, industry, trust_score, created_at, status').eq('status', 'pending_review').limit(5)
      if (ps?.length) setPendingStartups(ps)
      const { data: fs } = await supabase.from('milestone_submissions').select('*, milestones(title, startup_profiles(company_name))').in('ai_decision', ['flagged', 'pending']).order('created_at', { ascending: false }).limit(5)
      if (fs?.length) setFlaggedSubmissions(fs.map(s => ({ ...s, startup_name: s.milestones?.startup_profiles?.company_name, milestone_title: s.milestones?.title })))
    }
    load()
  }, [])

  return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-slate-500 mt-1">Platform-wide oversight and fraud management.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Startups" value={stats.total_startups} icon={Users} color="bg-blue-700" />
          <StatCard label="Active Investments" value={stats.active_investments} icon={Activity} color="bg-emerald-600" />
          <StatCard label="Total in Escrow" value={formatCurrency(stats.total_escrow, 'ETH')} icon={Activity} color="bg-purple-600" />
          <StatCard label="Open Fraud Cases" value={stats.fraud_cases} icon={ShieldAlert} color="bg-red-500" />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Pending startup reviews */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2"><Clock className="w-5 h-5 text-amber-500" /> Pending Reviews</h2>
              <span className="text-xs bg-amber-100 text-amber-700 font-medium px-2.5 py-1 rounded-full">{pendingStartups.length} waiting</span>
            </div>
            <div className="space-y-3">
              {pendingStartups.length === 0 ? (
                <div className="card text-center py-8 text-slate-400"><CheckCircle className="w-8 h-8 mx-auto mb-2" />All caught up!</div>
              ) : pendingStartups.map(s => {
                const tc = getTrustScoreColor(s.trust_score)
                return (
                  <Link key={s.id} to={`/admin/review/${s.id}`}
                    className="card hover:shadow-md hover:-translate-y-0.5 transition-all block">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-600 to-slate-800 flex items-center justify-center text-white font-bold flex-shrink-0">
                        {s.company_name?.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-900 text-sm">{s.company_name}</h3>
                        <p className="text-xs text-slate-400">{s.industry} · {formatRelativeTime(s.created_at)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${tc.text} ${tc.bg} ${tc.border}`}>
                          ★ {s.trust_score}
                        </span>
                        <Eye className="w-4 h-4 text-slate-400" />
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>

          {/* Flagged / pending milestone submissions */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-orange-500" /> Flagged Submissions</h2>
            </div>
            <div className="space-y-3">
              {flaggedSubmissions.map(s => (
                <Link key={s.id} to={`/admin/milestone/${s.id}`}
                  className="card hover:shadow-md hover:-translate-y-0.5 transition-all block">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      s.ai_decision === 'flagged' ? 'bg-amber-100' : s.ai_decision === 'approved' ? 'bg-emerald-100' : 'bg-red-100'
                    }`}>
                      {s.ai_decision === 'flagged' ? <AlertTriangle className="w-5 h-5 text-amber-600" /> :
                       s.ai_decision === 'approved' ? <CheckCircle className="w-5 h-5 text-emerald-600" /> :
                       <AlertTriangle className="w-5 h-5 text-red-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-900 text-sm">{s.startup_name}</h3>
                      <p className="text-xs text-slate-400 truncate">{s.milestone_title}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-700">{s.ai_confidence_score}%</p>
                      <p className="text-xs text-slate-400">AI confidence</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="lg:col-span-2">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Quick Actions</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <Link to="/admin/transactions" className="card hover:shadow-md transition-all flex items-center gap-3">
                <Activity className="w-8 h-8 text-blue-600" />
                <div><p className="font-semibold text-slate-900 text-sm">Transaction Monitor</p><p className="text-xs text-slate-400">View all bank activity</p></div>
              </Link>
              <Link to="/admin/fraud/new" className="card hover:shadow-md transition-all flex items-center gap-3">
                <ShieldAlert className="w-8 h-8 text-red-500" />
                <div><p className="font-semibold text-slate-900 text-sm">Open Fraud Case</p><p className="text-xs text-slate-400">Flag suspicious startup</p></div>
              </Link>
              <Link to="/notifications" className="card hover:shadow-md transition-all flex items-center gap-3">
                <Users className="w-8 h-8 text-emerald-600" />
                <div><p className="font-semibold text-slate-900 text-sm">Notify Investors</p><p className="text-xs text-slate-400">Send platform alerts</p></div>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
