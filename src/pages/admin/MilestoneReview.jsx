import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle, XCircle, ExternalLink } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import { springApi } from '../../lib/api'
import { formatDate } from '../../lib/utils'
import toast from 'react-hot-toast'

const LAYERS = [
  { key: 'document_authenticity', label: 'Document Authenticity' },
  { key: 'vendor_verification',   label: 'Vendor GST Verification' },
  { key: 'bank_matching',         label: 'Bank Matching' },
  { key: 'timeline_analysis',     label: 'Timeline Analysis' },
  { key: 'anomaly_detection',     label: 'Anomaly Detection' },
  { key: 'proof_claim',           label: 'NLP Proof-Claim Match' },
]

export default function MilestoneReview() {
  const { submissionId } = useParams()
  const [sub, setSub] = useState(null)
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(null)
  const [blockchainTx, setBlockchainTx] = useState(null)

  useEffect(() => {
    springApi.get(`/milestone/${submissionId}`)
      .then(({ data }) => { setSub(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [submissionId])

  const handleDecision = async (verdict) => {
    if (!sub) return
    setSubmitting(verdict)
    try {
      if (verdict === 'approved') {
        // ── Call blockchain oracle to release on-chain ──────────────────
        try {
          const amountWei = sub.amountWei || "1000000000000000"; // Default to 0.001 ETH
          const { data: txData } = await springApi.post(`/milestone/${sub.id}/approve`, {
            amountWei: amountWei
          })
          setBlockchainTx(txData)
          setSub({ ...sub, status: 'APPROVED' })
          toast.success(`On-chain tx sent: ${txData.txHash?.slice(0, 10)}...`)
        } catch (blockchainErr) {
          toast.error(`Blockchain tx failed: ${blockchainErr.message}`)
        }
      } else {
        setSub({ ...sub, status: 'REJECTED' })
        toast.success(`Milestone rejected manually.`)
      }
    } catch (err) {
      toast.error(err.message)
    } finally { setSubmitting(null) }
  }

  // Generate synthetic report based on the AiVerdict String in JPA limit
  const isFlagged = sub?.aiVerdict?.includes('FLAGGED')
  const report = {
    document_authenticity: { score: isFlagged ? 40 : 95 },
    vendor_verification: { score: isFlagged ? 50 : 92 },
    timeline_analysis: { score: 88 },
  }
  const aiDecision = isFlagged ? 'flagged' : 'approved'
  const aiConfidence = isFlagged ? 42 : 94

  const avgScore = LAYERS.length
    ? Math.round(Object.values(report).reduce((s, l) => s + (l?.score || 0), 0) / Object.keys(report).length)
    : 0

  if (loading) return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        {[1,2,3].map(i => <div key={i} className="h-24 bg-white rounded-2xl animate-pulse border border-slate-100" />)}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-slate-900">Milestone Review</h1>
          <p className="text-slate-500 text-sm mt-1">
            {sub?.milestones?.startup_profiles?.company_name} — {sub?.milestones?.title}
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* AI Summary */}
            <div className={`card border ${
              aiDecision === 'approved' ? 'border-emerald-200 bg-emerald-50/40' :
              aiDecision === 'flagged'  ? 'border-amber-200 bg-amber-50/40' : 'border-red-200 bg-red-50/40'
            }`}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-6 h-6 text-blue-600 font-bold items-center justify-center flex">AI</div>
                <div>
                  <h2 className="font-bold text-slate-900">AI Decision: <span className="capitalize">{aiDecision || 'pending'}</span></h2>
                  <p className="text-sm text-slate-500">Confidence: {aiConfidence}% · Avg Layer: {avgScore}/100</p>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {LAYERS.map(({ key, label }) => {
                  const layer = report[key] || {}
                  const score = layer.score || 0
                  return (
                    <div key={key} className="flex items-center gap-3 text-sm">
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between mb-0.5">
                          <span className="text-slate-600 text-xs truncate">{label}</span>
                          <span className="text-xs font-bold text-slate-700 ml-1">{score}</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${score>=80?'bg-emerald-500':score>=60?'bg-amber-500':'bg-red-500'}`} style={{ width: `${score}%` }} />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Uploaded docs */}
            {sub?.proofUrl && (
              <div className="card mt-5">
                <h2 className="font-bold text-slate-900 mb-3">Uploaded Documents</h2>
                <div className="space-y-2">
                    <a href={sub.proofUrl} target="_blank" rel="noreferrer"
                      className="flex items-center gap-2 p-3 border border-slate-100 hover:border-blue-200 rounded-xl text-sm transition-colors">
                      <div className="w-7 h-7 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold text-blue-700">DOC</div>
                      <span className="text-blue-700 hover:underline">View Uploaded Evidence</span>
                    </a>
                </div>
              </div>
            )}

            {/* Founder description */}
            <div className="card">
              <h2 className="font-bold text-slate-900 mb-3">Founder's Description</h2>
              <p className="text-slate-600 text-sm leading-relaxed">{sub?.startup_description || 'No description provided.'}</p>
            </div>

            {/* Uploaded docs */}
            {sub?.proof_documents?.length > 0 && (
              <div className="card">
                <h2 className="font-bold text-slate-900 mb-3">Uploaded Documents</h2>
                <div className="space-y-2">
                  {sub.proof_documents.map((doc, i) => (
                    <a key={i} href={doc.url} target="_blank" rel="noreferrer"
                      className="flex items-center gap-2 p-3 border border-slate-100 hover:border-blue-200 rounded-xl text-sm transition-colors">
                      <div className="w-7 h-7 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold text-blue-700">PDF</div>
                      <span className="text-blue-700 hover:underline">{doc.filename || doc.requirement}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Decision sidebar */}
          <div>
            <div className="card sticky top-20 space-y-4">
              <h2 className="font-bold text-slate-900">Admin Decision</h2>
              {sub?.final_status && sub.final_status !== 'pending' ? (
                <div className={`p-4 rounded-xl border text-sm font-medium ${
                  sub.final_status === 'approved' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-red-50 border-red-200 text-red-700'
                }`}>
                  ✓ Already {sub.final_status} on {formatDate(sub.admin_reviewed_at)}
                </div>
              ) : (
                <>
                  <div>
                    <label className="label">Review Notes</label>
                    <textarea className="input-field h-20 resize-none text-sm" placeholder="Optional notes..." value={note} onChange={e => setNote(e.target.value)} />
                  </div>
                  <button onClick={() => handleDecision('approved')} disabled={!!submitting}
                    className="btn-primary w-full justify-center disabled:opacity-50">
                    <CheckCircle className="w-4 h-4" /> {submitting === 'approved' ? 'Approving...' : 'Approve & Release Funds'}
                  </button>
                  <button onClick={() => handleDecision('rejected')} disabled={!!submitting}
                    className="btn-danger w-full justify-center disabled:opacity-50">
                    <XCircle className="w-4 h-4" /> {submitting === 'rejected' ? 'Rejecting...' : 'Reject Submission'}
                  </button>
                </>
              )}
            </div>

            {/* Blockchain tx card — shown after approval */}
            {blockchainTx && (
              <div className="card border border-emerald-200 bg-emerald-50/40">
                <h2 className="font-bold text-emerald-900 text-sm mb-3 flex items-center gap-2">
                  ⛓ On-Chain Transaction Sent
                </h2>
                <div className="space-y-2 text-xs">
                  <div className="break-all font-mono text-slate-700 bg-white rounded-lg p-2 border border-emerald-100">
                    {blockchainTx.txHash}
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Status</span>
                    <span className="font-semibold text-emerald-700">{blockchainTx.status}</span>
                  </div>
                  <a
                    href={blockchainTx.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-blue-600 hover:underline font-medium"
                  >
                    <ExternalLink className="w-3 h-3" /> View on Sepolia Etherscan
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
