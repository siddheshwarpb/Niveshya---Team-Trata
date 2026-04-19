import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Upload, FileText, CheckCircle, Clock, X, Send } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'

export default function ProofSubmission() {
  const { milestoneId } = useParams()
  const { profile } = useSelector(s => s.auth)
  const navigate = useNavigate()
  const [milestone, setMilestone] = useState(null)
  const [description, setDescription] = useState('')
  const [files, setFiles] = useState({})
  const [uploading, setUploading] = useState({})
  const [uploadedUrls, setUploadedUrls] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)

  useEffect(() => {
    supabase.from('milestones').select('*').eq('id', milestoneId).single()
      .then(({ data }) => { if (data) setMilestone(data) })
  }, [milestoneId])

  const handleFileSelect = (reqIndex, file) => {
    if (!file) return
    if (file.size > 10 * 1024 * 1024) { toast.error('File must be under 10 MB'); return }
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
    if (!allowed.includes(file.type)) { toast.error('Only PDF, JPG, PNG, and XLSX are allowed'); return }
    setFiles(f => ({ ...f, [reqIndex]: file }))
  }

  const handleUpload = async (reqIndex) => {
    const file = files[reqIndex]
    if (!file) return
    setUploading(u => ({ ...u, [reqIndex]: true }))
    try {
      const path = `${milestoneId}/${Date.now()}-${file.name}`
      const { error } = await supabase.storage.from('proof-submissions').upload(path, file)
      if (error) throw error
      const { data: { publicUrl } } = supabase.storage.from('proof-submissions').getPublicUrl(path)
      setUploadedUrls(u => ({ ...u, [reqIndex]: publicUrl }))
      toast.success(`${file.name} uploaded successfully!`)
    } catch (err) {
      toast.error(`Upload failed: ${err.message}`)
    } finally {
      setUploading(u => ({ ...u, [reqIndex]: false }))
    }
  }

  const handleSubmit = async () => {
    if (!description.trim()) { toast.error('Please describe what you achieved'); return }
    const requirements = milestone?.proof_requirements || []
    const allUploaded = requirements.every((_, i) => uploadedUrls[i])
    if (requirements.length > 0 && !allUploaded) { toast.error('Please upload all required documents'); return }

    setSubmitting(true)
    try {
      // Get startup ID
      const { data: sp } = await supabase.from('startup_profiles').select('id').eq('user_id', profile.id).single()

      const proofDocs = Object.entries(uploadedUrls).map(([i, url]) => ({
        requirement: requirements[i] || `Document ${Number(i)+1}`,
        url, filename: files[i]?.name, uploaded_at: new Date().toISOString()
      }))

      // Create submission record
      const { data: submission } = await supabase.from('milestone_submissions').insert({
        milestone_id: milestoneId, startup_id: sp.id,
        startup_description: description, proof_documents: proofDocs, final_status: 'pending'
      }).select().single()

      // Update milestone to submitted
      await supabase.from('milestones').update({ status: 'submitted' }).eq('id', milestoneId)

      setAnalyzing(true)
      // Simulate AI analysis (in production, AI service is called here)
      await new Promise(r => setTimeout(r, 3000))

      // Mock AI decision
      const aiScore = Math.random() * 40 + 60 // 60-100
      const aiDecision = aiScore >= 80 ? 'approved' : aiScore >= 60 ? 'flagged' : 'rejected'
      await supabase.from('milestone_submissions').update({
        ai_decision: aiDecision,
        ai_confidence_score: Math.round(aiScore),
        ai_analysis_report: {
          document_authenticity: { score: Math.round(Math.random()*30+70), flags: [] },
          vendor_verification: { score: Math.round(Math.random()*20+80), flags: [] },
          bank_matching: { score: Math.round(Math.random()*25+75), flags: [] },
          timeline_analysis: { score: Math.round(Math.random()*20+80), flags: [] },
          anomaly_detection: { score: Math.round(Math.random()*10+90), flags: [] },
          proof_claim: { score: Math.round(aiScore), flags: [] },
        }
      }).eq('id', submission.id)

      navigate(`/startup/verification/${submission.id}`)
    } catch (err) {
      toast.error(err.message)
    } finally { setSubmitting(false); setAnalyzing(false) }
  }

  const requirements = milestone?.proof_requirements || []

  if (analyzing) return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="card p-10">
          <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-5">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">AI is Analyzing Your Proof</h2>
          <p className="text-slate-500 mt-2 text-sm">Running 6-layer verification: document authenticity, vendor GST check, bank transaction matching, timeline analysis, anomaly detection, and NLP proof verification...</p>
          <div className="mt-6 space-y-2">
            {['Checking document authenticity...', 'Verifying vendor GSTINs...', 'Matching bank transactions...', 'Analyzing activity timeline...'].map((step, i) => (
              <div key={step} className="flex items-center gap-2 text-sm text-slate-600">
                <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin flex-shrink-0" style={{ animationDelay: `${i*0.2}s` }} />
                {step}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Submit Milestone Proof</h1>
          <p className="text-slate-500 mt-1">{milestone?.title || 'Loading milestone...'}</p>
        </div>

        <div className="space-y-5">
          {/* Requirements */}
          {requirements.length > 0 && (
            <div className="card space-y-4">
              <h2 className="font-bold text-slate-900 flex items-center gap-2"><FileText className="w-5 h-5 text-blue-600" /> Required Documents</h2>
              {requirements.map((req, i) => (
                <div key={i} className={`p-4 rounded-xl border ${uploadedUrls[i] ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200'}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {uploadedUrls[i] ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <div className="w-4 h-4 rounded-full border-2 border-slate-300" />}
                      <span className="text-sm font-medium text-slate-800">{req}</span>
                    </div>
                    {files[i] && !uploadedUrls[i] && (
                      <button onClick={() => setFiles(f => { const n = {...f}; delete n[i]; return n })}
                        className="text-slate-400 hover:text-red-500"><X className="w-4 h-4" /></button>
                    )}
                  </div>
                  {uploadedUrls[i] ? (
                    <div className="flex items-center gap-2 text-xs text-emerald-700">
                      <CheckCircle className="w-3.5 h-3.5" /> {files[i]?.name} uploaded
                    </div>
                  ) : files[i] ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 flex-1 truncate">{files[i].name}</span>
                      <button onClick={() => handleUpload(i)} disabled={uploading[i]}
                        className="text-xs bg-blue-700 text-white px-3 py-1.5 rounded-lg font-medium disabled:opacity-50">
                        {uploading[i] ? 'Uploading...' : 'Upload Now'}
                      </button>
                    </div>
                  ) : (
                    <label className="flex items-center gap-2 cursor-pointer text-sm text-blue-700 hover:text-blue-800">
                      <Upload className="w-4 h-4" />
                      <span>Choose file (PDF, JPG, PNG, XLSX — max 10MB)</span>
                      <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.xlsx"
                        onChange={e => handleFileSelect(i, e.target.files?.[0])} />
                    </label>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Description */}
          <div className="card">
            <h2 className="font-bold text-slate-900 mb-3">Describe What You Achieved</h2>
            <p className="text-xs text-slate-400 mb-3">Be specific. The AI will compare this description against your milestone goal. Vague answers lower your verification score.</p>
            <textarea className="input-field h-36 resize-none" value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder={`Describe specifically what you achieved for: ${milestone?.title || 'this milestone'}...\n\nInclude: exact metrics, dates, how you achieved the goal, and any challenges you overcame.`} />
            <p className="text-xs text-right text-slate-400 mt-1">{description.length} chars</p>
          </div>

          {/* Submit */}
          <button onClick={handleSubmit} disabled={submitting}
            className="btn-primary w-full justify-center py-4 disabled:opacity-50 text-base">
            <Send className="w-5 h-5" />
            {submitting ? 'Submitting...' : 'Submit for AI Verification'}
          </button>

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-700">
            <strong>⏱️ What happens next:</strong> Our 6-layer AI will analyze your documents and description. Results arrive within 60 seconds. If approved, your funds are released automatically.
          </div>
        </div>
      </main>
    </div>
  )
}
