import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Clock, Users, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'

const VOTE_OPTIONS = [
  { key: 'extend_deadline', icon: Clock, color: 'blue', label: 'Give More Time', desc: 'The startup will get 30 additional days and a mentor assigned to help them reach the milestone.' },
  { key: 'bring_mentor', icon: Users, color: 'purple', label: 'Bring in a Mentor', desc: 'A verified industry mentor will be assigned to guide the startup back on track at no charge.' },
  { key: 'request_refund', icon: TrendingUp, color: 'red', label: 'Request Partial Refund', desc: 'Remaining locked funds will be returned to you proportionally within 7 working days.' },
]

export default function VotingScreen() {
  const { milestoneId } = useParams()
  const { profile } = useSelector(s => s.auth)
  const navigate = useNavigate()
  const [milestone, setMilestone] = useState(null)
  const [votes, setVotes] = useState({ extend_deadline: 12, bring_mentor: 4, request_refund: 6 })
  const [selectedVote, setSelectedVote] = useState(null)
  const [hasVoted, setHasVoted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const load = async () => {
      const { data: m } = await supabase.from('milestones').select('*, startup_profiles(company_name)').eq('id', milestoneId).single()
      if (m) setMilestone(m)

      // Check if already voted
      if (profile?.id) {
        const { data: existingVote } = await supabase.from('investor_votes').select('vote_option').eq('milestone_id', milestoneId).eq('investor_id', profile.id).single()
        if (existingVote) { setHasVoted(true); setSelectedVote(existingVote.vote_option) }
      }
    }
    load()
  }, [milestoneId, profile])

  const totalVotes = Object.values(votes).reduce((s, v) => s + v, 0)

  const handleVote = async (option) => {
    if (hasVoted) return
    setSelectedVote(option)
    setSubmitting(true)
    try {
      await supabase.from('investor_votes').insert({ startup_id: milestone?.startup_id, milestone_id: milestoneId, investor_id: profile.id, vote_option: option })
      setVotes(v => ({ ...v, [option]: v[option] + 1 }))
      setHasVoted(true)
      toast.success('Your vote has been recorded!')
    } catch (err) {
      toast.error('Failed to submit vote. Please try again.')
    } finally { setSubmitting(false) }
  }

  const colorMap = { blue: 'bg-blue-50 border-blue-300 text-blue-700 ring-blue-500', purple: 'bg-purple-50 border-purple-300 text-purple-700 ring-purple-500', red: 'bg-red-50 border-red-300 text-red-700 ring-red-500' }

  return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        {/* Alert banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-8 flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <h2 className="font-bold text-amber-900 text-lg">Investor Action Required</h2>
            <p className="text-amber-700 text-sm mt-1">
              <strong>{milestone?.startup_profiles?.company_name || 'This startup'}</strong> missed their milestone deadline for <strong>"{milestone?.title}"</strong>. 
              As an investor, you have the power to decide what happens next.
            </p>
          </div>
        </div>

        {hasVoted && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 mb-6 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
            <p className="text-emerald-700 text-sm font-medium">You have already voted. Live results are shown below.</p>
          </div>
        )}

        <h3 className="text-lg font-bold text-slate-900 mb-4">Cast Your Vote</h3>
        <div className="space-y-4">
          {VOTE_OPTIONS.map(({ key, icon: Icon, color, label, desc }) => {
            const pct = totalVotes ? Math.round((votes[key] / totalVotes) * 100) : 0
            const isSelected = selectedVote === key
            return (
              <button key={key} onClick={() => handleVote(key)} disabled={hasVoted || submitting}
                className={`w-full text-left p-5 rounded-2xl border-2 transition-all duration-200 ${
                  isSelected ? `ring-2 ${colorMap[color]}` : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                } disabled:cursor-default`}>
                <div className="flex items-start gap-4">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    color === 'blue' ? 'bg-blue-100' : color === 'purple' ? 'bg-purple-100' : 'bg-red-100'
                  }`}>
                    <Icon className={`w-6 h-6 ${color === 'blue' ? 'text-blue-600' : color === 'purple' ? 'text-purple-600' : 'text-red-600'}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-bold text-slate-900">{label}</h4>
                      {hasVoted && <span className="text-sm font-bold text-slate-500">{pct}%</span>}
                    </div>
                    <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
                    {hasVoted && (
                      <div className="mt-3 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-700 ${
                          color === 'blue' ? 'bg-blue-500' : color === 'purple' ? 'bg-purple-500' : 'bg-red-500'
                        }`} style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {hasVoted && (
          <p className="text-center text-sm text-slate-400 mt-6">
            {totalVotes} investor{totalVotes !== 1 ? 's' : ''} have voted · Deadline to vote: 7 days
          </p>
        )}
      </main>
    </div>
  )
}
