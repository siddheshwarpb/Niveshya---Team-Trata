import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { CheckCircle, XCircle, AlertTriangle, Shield, TrendingUp, FileText, Activity, Zap, Brain } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import { supabase } from '../../lib/supabase'
import { formatDate } from '../../lib/utils'

const LAYERS = [
  { key: 'document_authenticity', label: 'Document Authenticity', icon: FileText, color: 'blue', desc: 'Checks for editing, pixel manipulation, metadata forgery, and watermark removal.' },
  { key: 'vendor_verification', label: 'Vendor GST Verification', icon: Shield, color: 'purple', desc: 'Validates all vendor GSTINs against the live GSTN portal. Cross-checks if the startup is a real customer.' },
  { key: 'bank_matching', label: 'Bank Transaction Matching', icon: Activity, color: 'emerald', desc: 'Matches claimed expenses to actual bank debits via Account Aggregator data.' },
  { key: 'timeline_analysis', label: 'Activity Timeline Analysis', icon: TrendingUp, color: 'amber', desc: 'Checks if platform activity (logins, submissions, calls) is consistent with claimed progress.' },
  { key: 'anomaly_detection', label: 'Anomaly Detection', icon: Zap, color: 'rose', desc: 'ML model trained on 500+ fraud cases. Detects unusual patterns across all data points.' },
  { key: 'proof_claim', label: 'NLP Proof-Claim Match', icon: Brain, color: 'cyan', desc: 'AI reads the description and compares against the milestone contract text for semantic coherence.' },
]

const COLORS = {
  blue: 'bg-blue-50 text-blue-700 border-blue-200 from-blue-500 to-blue-700',
  purple: 'bg-purple-50 text-purple-700 border-purple-200 from-purple-500 to-purple-700',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 from-emerald-500 to-emerald-700',
  amber: 'bg-amber-50 text-amber-700 border-amber-200 from-amber-500 to-amber-700',
  rose: 'bg-rose-50 text-rose-700 border-rose-200 from-rose-500 to-rose-700',
  cyan: 'bg-cyan-50 text-cyan-700 border-cyan-200 from-cyan-500 to-cyan-700',
}

const ScoreBar = ({ score, color }) => {
  const pct = Math.round(score || 0)
  const getBarColor = () => {
    if (pct >= 80) return 'bg-emerald-500'
    if (pct >= 60) return 'bg-amber-500'
    return 'bg-red-500'
  }
  return (
    <div>
      <div className="flex justify-between text-xs mb-1"><span className="text-slate-500">Score</span><span className="font-bold text-slate-700">{pct}/100</span></div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-1000 ${getBarColor()}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export default function AIVerificationResult() {
  const { submissionId } = useParams()
  const [submission, setSubmission] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const mockReport = {
      document_authenticity: { score: 91, flags: [] },
      vendor_verification:   { score: 85, flags: [] },
      bank_matching:         { score: 88, flags: [] },
      timeline_analysis:     { score: 79, flags: ['Minor activity gap detected in Week 3'] },
      anomaly_detection:     { score: 90, flags: [] },
      proof_claim:           { score: 82, flags: [] },
    }
    const mockSubmission = {
      id: submissionId, ai_decision: 'approved', ai_confidence_score: 86,
      ai_analysis_report: mockReport, created_at: new Date().toISOString(),
      startup_description: 'We successfully onboarded 2,150 farmers across 4 districts in Maharashtra. Our AI detected 847 disease cases with an accuracy of 89.2%.'
    }
    supabase.from('milestone_submissions').select('*, milestones(title, startup_id, startup_profiles(company_name))').eq('id', submissionId).single()
      .then(({ data }) => { setSubmission(data || mockSubmission); setLoading(false) })
      .catch(() => { setSubmission(mockSubmission); setLoading(false) })
  }, [submissionId])

  if (loading) return <div className="min-h-screen bg-slate-50"><Navbar /><div className="max-w-3xl mx-auto px-4 py-12"><div className="h-96 bg-white rounded-2xl animate-pulse" /></div></div>

  const decision = submission?.ai_decision || 'approved'
  const confidence = submission?.ai_confidence_score || 86
  const report = submission?.ai_analysis_report || {}
  const avgScore = LAYERS.length ? Math.round(Object.values(report).reduce((s, l) => s + (l.score || 0), 0) / LAYERS.length) : 0

  const decisionConfig = {
    approved: { icon: CheckCircle, bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', color: 'text-emerald-600', title: 'Milestone Approved ✅', sub: 'Funds have been released to your escrow wallet.' },
    flagged:  { icon: AlertTriangle, bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', color: 'text-amber-600', title: 'Under Admin Review ⚠️', sub: 'AI flagged some concerns. An admin will review within 24 hours.' },
    rejected: { icon: XCircle, bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', color: 'text-red-600', title: 'Milestone Rejected ❌', sub: 'The proof did not meet the required AI verification threshold.' },
  }[decision] || {}
  const DecisionIcon = decisionConfig.icon || CheckCircle

  return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <main className="max-w-3xl mx-auto px-4 py-10">
        {/* Decision card */}
        <div className={`card border ${decisionConfig.border} ${decisionConfig.bg} mb-6`}>
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl ${decisionConfig.bg} flex items-center justify-center border ${decisionConfig.border}`}>
              <DecisionIcon className={`w-8 h-8 ${decisionConfig.color}`} />
            </div>
            <div className="flex-1">
              <h1 className={`text-xl font-extrabold ${decisionConfig.color}`}>{decisionConfig.title}</h1>
              <p className="text-slate-600 text-sm mt-0.5">{decisionConfig.sub}</p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-extrabold text-slate-900">{confidence}%</p>
              <p className="text-xs text-slate-400">AI Confidence</p>
            </div>
          </div>
        </div>

        {/* Overall avg */}
        <div className="card mb-6 flex items-center gap-6">
          <div>
            <p className="text-sm text-slate-500 mb-1">Average Layer Score</p>
            <p className="text-4xl font-extrabold text-slate-900">{avgScore}<span className="text-2xl text-slate-400">/100</span></p>
          </div>
          <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
            <div className={`h-full rounded-full ${avgScore >= 80 ? 'bg-emerald-500' : avgScore >= 60 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${avgScore}%` }} />
          </div>
        </div>

        {/* 6-layer breakdown */}
        <h2 className="font-bold text-slate-900 mb-4">6-Layer Verification Breakdown</h2>
        <div className="grid sm:grid-cols-2 gap-4 mb-6">
          {LAYERS.map(({ key, label, icon: Icon, color, desc }) => {
            const layer = report[key] || {}
            const c = COLORS[color] || ''
            const [bg, text, border, grad] = c.split(' ')
            return (
              <div key={key} className={`card border ${border || 'border-slate-100'}`}>
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${grad || 'from-slate-500 to-slate-700'} flex items-center justify-center flex-shrink-0`}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="font-semibold text-slate-900 text-sm leading-tight">{label}</h3>
                </div>
                <ScoreBar score={layer.score} />
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">{desc}</p>
                {layer.flags?.length > 0 && (
                  <div className="mt-3 space-y-1">
                    {layer.flags.map(flag => (
                      <div key={flag} className="flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 rounded-lg px-2 py-1">
                        <AlertTriangle className="w-3 h-3 flex-shrink-0" /> {flag}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="flex gap-3">
          <Link to="/startup/dashboard" className="btn-secondary flex-1 justify-center">Back to Dashboard</Link>
          {decision === 'rejected' && <Link to={`/startup/submit-proof/${submission?.milestone_id}`} className="btn-primary flex-1 justify-center">Resubmit Proof</Link>}
        </div>
      </main>
    </div>
  )
}
