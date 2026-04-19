import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { ShieldAlert, Lock, Unlock, AlertTriangle, Activity } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import { supabase } from '../../lib/supabase'
import { formatCurrency, formatDate } from '../../lib/utils'
import toast from 'react-hot-toast'

const FRAUD_TYPES = ['document_forgery','bank_fraud','milestone_fabrication','identity_theft','money_laundering','other']

export default function FraudCaseManager() {
  const { caseId } = useParams()
  const [fraudCase, setFraudCase] = useState(null)
  const [startup, setStartup] = useState(null)
  const [newCase, setNewCase] = useState({ startup_id: '', type: 'document_forgery', description: '', severity: 'medium' })
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const isNew = caseId === 'new'

  useEffect(() => {
    const load = async () => {
      if (isNew) { setLoading(false); return }
      const { data: fc } = await supabase.from('fraud_cases').select('*, startup_profiles(*)').eq('id', caseId).single()
      if (fc) { setFraudCase(fc); setStartup(fc.startup_profiles) }
      setLoading(false)
    }
    load()
  }, [caseId, isNew])

  const handleFreeze = async () => {
    if (!fraudCase) return
    setSubmitting(true)
    try {
      await supabase.from('startup_profiles').update({ status: 'frozen' }).eq('id', fraudCase.startup_id)
      await supabase.from('escrow_wallets').update({ is_frozen: true, freeze_reason: fraudCase.description }).eq('startup_id', fraudCase.startup_id)
      await supabase.from('fraud_cases').update({ status: 'funds_frozen', frozen_at: new Date().toISOString() }).eq('id', caseId)
      await supabase.from('admin_action_logs').insert({ action_type: 'funds_frozen', entity_id: caseId, entity_type: 'fraud_case' })
      toast.success('Escrow frozen. Startup notified.')
      setFraudCase(p => ({ ...p, status: 'funds_frozen' }))
    } catch (err) { toast.error(err.message) } finally { setSubmitting(false) }
  }

  const handleCreateCase = async () => {
    if (!newCase.startup_id || !newCase.description) { toast.error('Fill all required fields'); return }
    setSubmitting(true)
    try {
      await supabase.from('fraud_cases').insert({ ...newCase, reported_by: 'admin', status: 'open' })
      await supabase.from('admin_action_logs').insert({ action_type: 'fraud_case_opened', entity_id: newCase.startup_id, entity_type: 'startup', notes: newCase.description })
      toast.success('Fraud case created!')
    } catch (err) { toast.error(err.message) } finally { setSubmitting(false) }
  }

  if (loading) return <div className="min-h-screen bg-slate-50"><Navbar /><div className="max-w-3xl mx-auto px-4 py-8"><div className="h-48 bg-white rounded-2xl animate-pulse border border-slate-100" /></div></div>

  return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="w-11 h-11 bg-red-100 rounded-xl flex items-center justify-center"><ShieldAlert className="w-6 h-6 text-red-600" /></div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{isNew ? 'Open Fraud Case' : 'Fraud Case Details'}</h1>
            {!isNew && startup && <p className="text-sm text-slate-500">{startup.company_name}</p>}
          </div>
        </div>

        {isNew ? (
          <div className="card space-y-4">
            <div>
              <label className="label">Startup ID</label>
              <input className="input-field" value={newCase.startup_id} onChange={e => setNewCase(p => ({ ...p, startup_id: e.target.value }))} placeholder="Paste startup UUID from URL" />
            </div>
            <div>
              <label className="label">Fraud Type</label>
              <select className="input-field" value={newCase.type} onChange={e => setNewCase(p => ({ ...p, type: e.target.value }))}>
                {FRAUD_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ').toUpperCase()}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Severity</label>
              <div className="grid grid-cols-3 gap-2">
                {['low','medium','high'].map(s => (
                  <button key={s} type="button" onClick={() => setNewCase(p => ({ ...p, severity: s }))}
                    className={`py-2 rounded-xl border text-sm font-medium capitalize transition-all ${
                      newCase.severity === s
                        ? s === 'high' ? 'bg-red-600 text-white border-red-600' : s === 'medium' ? 'bg-amber-500 text-white border-amber-500' : 'bg-blue-600 text-white border-blue-600'
                        : 'border-slate-200 text-slate-600'
                    }`}>{s}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input-field h-28 resize-none" value={newCase.description} onChange={e => setNewCase(p => ({ ...p, description: e.target.value }))} placeholder="Describe the suspected fraud in detail..." />
            </div>
            <button onClick={handleCreateCase} disabled={submitting} className="btn-danger w-full justify-center disabled:opacity-50">
              <ShieldAlert className="w-4 h-4" /> {submitting ? 'Creating...' : 'Open Fraud Case'}
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Case summary */}
            <div className="card border border-red-200 bg-red-50/40">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-slate-400">Case ID</span><p className="font-medium mt-0.5 text-xs font-mono">{caseId}</p></div>
                <div><span className="text-slate-400">Status</span>
                  <p className={`font-semibold capitalize mt-0.5 ${
                    fraudCase?.status === 'funds_frozen' ? 'text-red-600' : fraudCase?.status === 'resolved' ? 'text-emerald-600' : 'text-amber-600'
                  }`}>{fraudCase?.status?.replace(/_/g, ' ')}</p>
                </div>
                <div><span className="text-slate-400">Type</span><p className="font-medium capitalize mt-0.5">{fraudCase?.type?.replace(/_/g,' ')}</p></div>
                <div><span className="text-slate-400">Severity</span>
                  <span className={`inline-block mt-0.5 text-xs font-bold px-2 py-0.5 rounded-full capitalize ${
                    fraudCase?.severity === 'high' ? 'bg-red-100 text-red-700' : fraudCase?.severity === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                  }`}>{fraudCase?.severity}</span>
                </div>
                <div><span className="text-slate-400">Reported</span><p className="font-medium mt-0.5">{formatDate(fraudCase?.created_at)}</p></div>
                <div><span className="text-slate-400">Escrow</span><p className="font-medium mt-0.5">{formatCurrency(startup?.funding_raised_so_far)}</p></div>
              </div>
              <div className="mt-4">
                <span className="text-slate-400 text-sm">Description</span>
                <p className="text-sm text-slate-700 mt-1">{fraudCase?.description}</p>
              </div>
            </div>

            {/* Actions */}
            <div className="card">
              <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2"><Activity className="w-5 h-5 text-red-500" /> Case Actions</h2>
              <div className="space-y-3">
                {fraudCase?.status === 'open' && (
                  <button onClick={handleFreeze} disabled={submitting} className="btn-danger w-full justify-center disabled:opacity-50">
                    <Lock className="w-4 h-4" /> {submitting ? 'Freezing...' : 'Freeze Escrow Funds Now'}
                  </button>
                )}
                {fraudCase?.status === 'funds_frozen' && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700 flex items-center gap-2">
                    <Lock className="w-4 h-4" /> Funds are currently frozen. Startup cannot receive new investments.
                  </div>
                )}
                {fraudCase?.status === 'funds_frozen' && (
                  <button onClick={() => toast('Contact legal team to unfreeze')} className="btn-secondary w-full justify-center">
                    <Unlock className="w-4 h-4" /> Unfreeze (Legal Required)
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
