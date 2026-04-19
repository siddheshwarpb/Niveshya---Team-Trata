import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { TrendingUp, IndianRupee, Clock, Users, MessageSquare, Send, Activity, RefreshCw } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import MilestoneTimeline from '../../components/common/MilestoneTimeline'
import TrustScoreBadge from '../../components/common/TrustScoreBadge'
import { springApi } from '../../lib/api'
import { formatCurrency, formatDate, getDaysUntilDeadline, formatRelativeTime } from '../../lib/utils'
import toast from 'react-hot-toast'

export default function FounderDashboard() {
  const { profile } = useSelector(s => s.auth)
  const navigate = useNavigate()
  const [startup, setStartup] = useState(null)
  const [milestones, setMilestones] = useState([])
  const [investors, setInvestors] = useState([])
  const [escrow, setEscrow] = useState({ total_collected: 0, total_released: 0 })
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [updateText, setUpdateText] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        // Fetch startup profile from Spring
        const { data: sp } = await springApi.get('/startup/profile')
        setStartup(sp)
        
        // Fetch milestones related to this startup
        if (sp && sp.id) {
           const { data: ms } = await springApi.get(`/milestone/startup/${sp.id}`)
           setMilestones(ms || [])
           
           const { data: invs } = await springApi.get(`/startup/${sp.id}/investments`)
           setInvestors(invs || [])
           
           const total = invs.reduce((sum, inv) => sum + Number(inv.amountWei) / 1e18, 0)
           setEscrow({ total_collected: total, total_released: 0 }) // Assuming 0 released for now
        }
        
      } catch (err) {
        console.error("Failed to load dashboard:", err)
        if (err.message && err.message.includes('Profile not initialized')) {
            toast.error("Please complete your registration.")
        }
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const currentMilestone = milestones.find(m => m.status === 'IN_PROGRESS' || m.status === 'PENDING')
  const daysLeft = currentMilestone && currentMilestone.deadline ? getDaysUntilDeadline(currentMilestone.deadline) : null

  const handlePostUpdate = () => {
    toast.success('Feature coming soon in Phase 2!')
  }

  const handleAnswerQuestion = async (questionId) => {
    toast.success('Feature coming soon in Phase 2!')
  }

  if (loading) return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-4">
        {[1,2,3].map(i => <div key={i} className="h-24 bg-white rounded-2xl animate-pulse border border-slate-100" />)}
      </div>
    </div>
  )

  const pendingReview = startup?.status === 'pending_review'

  return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{startup?.company_name || profile?.full_name + "'s Startup"}</h1>
              <span className={`text-xs px-3 py-1.5 rounded-full font-semibold border ${
                startup?.status === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                startup?.status === 'pending_review' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                'bg-red-50 text-red-700 border-red-200'
              }`}>{startup?.status === 'pending_review' ? '⏳ Under Review' : startup?.status === 'active' ? '✅ Live' : startup?.status || 'Unknown'}</span>
            </div>
            <p className="text-slate-500 mt-1">{startup?.industry} · {formatDate(startup?.founding_date)}</p>
          </div>
          <TrustScoreBadge score={startup?.trust_score ?? 50} size="lg" />
        </div>

        {pendingReview && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-6">
            <h2 className="font-bold text-amber-900 flex items-center gap-2"><Clock className="w-5 h-5" /> Profile Under Admin Review</h2>
            <p className="text-amber-700 text-sm mt-1">Your application is being reviewed. You'll receive an email notification within 48 hours. Once approved, your profile will go live for investors.</p>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="card text-center">
            <p className="text-2xl font-extrabold text-blue-700">{formatCurrency(escrow.total_collected, 'ETH')}</p>
            <p className="text-sm text-slate-500">Total Raised</p>
          </div>
          <div className="card text-center">
            <p className="text-2xl font-extrabold text-emerald-600">{formatCurrency(escrow.total_released, 'ETH')}</p>
            <p className="text-sm text-slate-500">Released to You</p>
          </div>
          <div className="card text-center">
            <p className="text-2xl font-extrabold text-slate-700">{formatCurrency((escrow.total_collected || 0) - (escrow.total_released || 0), 'ETH')}</p>
            <p className="text-sm text-slate-500">Still in Escrow</p>
          </div>
          <div className="card text-center">
            <p className={`text-2xl font-extrabold ${daysLeft !== null && daysLeft < 7 ? 'text-red-600' : 'text-slate-700'}`}>
              {daysLeft !== null ? (daysLeft > 0 ? `${daysLeft}d` : 'Overdue') : '—'}
            </p>
            <p className="text-sm text-slate-500">Until Next Deadline</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Milestones */}
          <div className="lg:col-span-2 space-y-5">
            <div className="card">
              <h2 className="font-bold text-slate-900 mb-5 flex items-center gap-2"><Activity className="w-5 h-5 text-blue-600" /> Milestone Progress</h2>
              <MilestoneTimeline
                milestones={milestones}
                isFounder={true}
                onSubmitProof={(id) => navigate(`/startup/submit-proof/${id}`)}
              />
            </div>

            {/* Investor Q&A */}
            <div className="card">
              <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2"><Users className="w-5 h-5 text-blue-600" /> On-Chain Investors</h2>
              <div className="space-y-4">
                {investors.length === 0 && <p className="text-sm text-slate-400">No on-chain investments detected yet.</p>}
                {investors.map(inv => (
                  <div key={inv.id} className="border border-slate-100 rounded-xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-blue-50 rounded-full flex items-center justify-center flex-shrink-0"><Users className="w-4 h-4 text-blue-500" /></div>
                      <div>
                        <p className="text-sm font-medium text-slate-700">{inv.investor?.walletAddress || 'Anonymous Wallet'}</p>
                        <p className="text-xs text-slate-400">{formatRelativeTime(inv.investedAt)} · Tx: {inv.transactionHash?.slice(0,10)}...</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-blue-700">{formatCurrency(Number(inv.amountWei) / 1e18, 'ETH')}</p>
                      <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold uppercase">{inv.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Investor Q&A */}
            <div className="card">
              <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2"><MessageSquare className="w-5 h-5 text-blue-600" /> Investor Questions</h2>
              <div className="space-y-4">
                {questions.length === 0 && <p className="text-sm text-slate-400">No questions yet.</p>}
                {questions.map(q => (
                  <div key={q.id} className="border border-slate-100 rounded-xl p-4">
                    <div className="flex items-start gap-2 mb-2">
                      <div className="w-7 h-7 bg-blue-50 rounded-full flex items-center justify-center flex-shrink-0"><Users className="w-4 h-4 text-blue-500" /></div>
                      <p className="text-sm text-slate-700 font-medium">{q.question}</p>
                    </div>
                    {q.answer ? (
                      <div className="ml-9 bg-emerald-50 rounded-lg p-3">
                        <p className="text-sm text-emerald-800">{q.answer}</p>
                      </div>
                    ) : (
                      <div className="ml-9 flex gap-2">
                        <input className="input-field text-sm flex-1" placeholder="Type your answer..."
                          value={answers[q.id] || ''} onChange={e => setAnswers(a => ({ ...a, [q.id]: e.target.value }))} />
                        <button onClick={() => handleAnswerQuestion(q.id)} className="btn-primary px-3 py-2 text-sm"><Send className="w-4 h-4" /></button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right sidebar */}
          <div className="space-y-5">
            {/* Post Update */}
            <div className="card">
              <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2"><RefreshCw className="w-4 h-4 text-blue-600" /> Post Investor Update</h2>
              <textarea className="input-field h-28 resize-none text-sm mb-3" placeholder="Share your latest progress, wins, or challenges with investors..." value={updateText} onChange={e => setUpdateText(e.target.value)} />
              <button onClick={handlePostUpdate} className="btn-primary w-full text-sm"><Send className="w-4 h-4" /> Post Update</button>
            </div>

            {/* Trust factors */}
            <div className="card">
              <h2 className="font-semibold text-slate-900 mb-4">Trust Score Factors</h2>
              {[
                { label: 'Milestone Completion', pct: 33, color: 'bg-emerald-500', note: '1/3 complete' },
                { label: 'On-Time Delivery', pct: 100, color: 'bg-emerald-500', note: 'All on time' },
                { label: 'Investor Communication', pct: 75, color: 'bg-blue-500', note: '3/4 questions answered' },
                { label: 'AI Verification Score', pct: 94, color: 'bg-emerald-500', note: 'Avg 94%' },
              ].map(({ label, pct, color, note }) => (
                <div key={label} className="mb-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600">{label}</span>
                    <span className="text-slate-400">{note}</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
