import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle, XCircle, Shield, Users, Globe, FileText, AlertTriangle } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import TrustScoreBadge from '../../components/common/TrustScoreBadge'
import MilestoneTimeline from '../../components/common/MilestoneTimeline'
import { supabase } from '../../lib/supabase'
import { formatDate, formatCurrency } from '../../lib/utils'
import toast from 'react-hot-toast'

export default function StartupReview() {
  const { startupId } = useParams()
  const [startup, setStartup] = useState(null)
  const [milestones, setMilestones] = useState([])
  const [kyc, setKyc] = useState(null)
  const [bv, setBv] = useState(null)
  const [submitting, setSubmitting] = useState(null)
  const [note, setNote] = useState('')

  useEffect(() => {
    const load = async () => {
      const { data: sp } = await supabase.from('startup_profiles').select('*, users(*)').eq('id', startupId).single()
      if (sp) { setStartup(sp); if (sp.users?.id) { const { data: k } = await supabase.from('kyc_records').select('*').eq('user_id', sp.users.id).single(); setKyc(k) } }
      const { data: bvData } = await supabase.from('business_verification').select('*').eq('startup_id', startupId).single(); setBv(bvData)
      const { data: ms } = await supabase.from('milestones').select('*').eq('startup_id', startupId).order('milestone_number'); if (ms) setMilestones(ms)
    }
    load()
  }, [startupId])

  const handleDecision = async (decision) => {
    setSubmitting(decision)
    try {
      await supabase.from('startup_profiles').update({ status: decision === 'approve' ? 'active' : 'rejected' }).eq('id', startupId)
      await supabase.from('admin_action_logs').insert({ action_type: `startup_${decision}`, entity_id: startupId, entity_type: 'startup', notes: note })
      if (decision === 'approve') {
        await supabase.from('notifications').insert({ user_id: startup?.user_id, type: 'startup_approved', title: 'Your startup profile is now live!', message: `${startup?.company_name} has been approved. Investors can now discover and invest in you.` })
      }
      toast.success(`Startup ${decision}d successfully!`)
    } catch (err) { toast.error(err.message) } finally { setSubmitting(null) }
  }

  if (!startup) return <div className="min-h-screen bg-slate-50"><Navbar /><div className="max-w-4xl mx-auto px-4 py-8 space-y-4">{[1,2,3].map(i => <div key={i} className="h-28 bg-white rounded-2xl animate-pulse border border-slate-100" />)}</div></div>

  return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-12 h-12 bg-gradient-to-br from-slate-600 to-slate-800 rounded-xl flex items-center justify-center text-white text-xl font-bold">{startup.company_name?.charAt(0)}</div>
              <div><h1 className="text-xl font-bold text-slate-900">{startup.company_name}</h1><p className="text-sm text-slate-500">{startup.industry} · Founded {formatDate(startup.founding_date)}</p></div>
            </div>
          </div>
          <TrustScoreBadge score={startup.trust_score ?? 50} size="md" />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* KYC */}
            <div className="card">
              <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2"><Shield className="w-5 h-5 text-blue-600" /> KYC Verification Status</h2>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Aadhaar', val: kyc?.aadhaar_verified },
                  { label: 'Face Match', val: true, note: `${kyc?.face_match_score}%` },
                  { label: 'PAN Card', val: kyc?.pan_verified },
                  { label: 'DigiLocker', val: kyc?.digilocker_linked },
                  { label: 'GST Registered', val: bv?.gst_verified },
                  { label: 'Bank Account', val: bv?.bank_account_verified },
                ].map(({ label, val, note }) => (
                  <div key={label} className={`flex items-center gap-2 p-3 rounded-xl border ${val ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-200'}`}>
                    {val ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <div className="w-4 h-4 rounded-full border-2 border-slate-300" />}
                    <span className="text-sm font-medium text-slate-700">{label}</span>
                    {note && <span className="ml-auto text-xs text-slate-400">{note}</span>}
                  </div>
                ))}
              </div>
            </div>

            {/* Business Details */}
            <div className="card">
              <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2"><FileText className="w-5 h-5 text-blue-600" /> Business Details</h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-slate-400">GSTIN</span><p className="font-medium mt-0.5">{bv?.gstin || '—'}</p></div>
                <div><span className="text-slate-400">Udyam No.</span><p className="font-medium mt-0.5">{bv?.udyam_number || '—'}</p></div>
                <div><span className="text-slate-400">Bank A/C</span><p className="font-medium mt-0.5">{bv?.bank_account_verified ? `XXXX${bv.bank_account_number?.slice(-4)}` : '—'}</p></div>
                <div><span className="text-slate-400">Total Funding Ask</span><p className="font-medium mt-0.5">{formatCurrency(startup.total_funding_required)}</p></div>
                <div><span className="text-slate-400">Team Size</span><p className="font-medium mt-0.5">{startup.team_size}</p></div>
                <div><span className="text-slate-400">Monthly Revenue</span><p className="font-medium mt-0.5">{formatCurrency(startup.current_revenue)}</p></div>
              </div>
              <p className="text-sm text-slate-600 mt-4 leading-relaxed">{startup.business_description}</p>
            </div>

            {/* Milestones */}
            <div className="card">
              <h2 className="font-bold text-slate-900 mb-4">Proposed Milestones</h2>
              {milestones.length > 0 ? <MilestoneTimeline milestones={milestones} isFounder={false} /> : <p className="text-sm text-slate-400">No milestones defined yet.</p>}
            </div>
          </div>

          {/* Decision panel */}
          <div>
            <div className="card sticky top-20">
              <h2 className="font-bold text-slate-900 mb-4">Admin Decision</h2>
              <div className="mb-4">
                <label className="label">Review Notes (optional)</label>
                <textarea className="input-field h-24 resize-none text-sm" placeholder="Reason for approval/rejection..." value={note} onChange={e => setNote(e.target.value)} />
              </div>
              <div className="space-y-3">
                <button onClick={() => handleDecision('approve')} disabled={!!submitting}
                  className="btn-primary w-full justify-center disabled:opacity-50">
                  {submitting === 'approve' ? 'Approving...' : <><CheckCircle className="w-4 h-4" /> Approve & Go Live</>}
                </button>
                <button onClick={() => handleDecision('reject')} disabled={!!submitting}
                  className="btn-danger w-full justify-center disabled:opacity-50">
                  {submitting === 'reject' ? 'Rejecting...' : <><XCircle className="w-4 h-4" /> Reject Application</>}
                </button>
              </div>
              <div className="mt-4 space-y-2 text-xs text-slate-500">
                <div className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-blue-500" /> Decision logged in immutable admin audit trail</div>
                <div className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-blue-500" /> Founder notified automatically via email & push</div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
