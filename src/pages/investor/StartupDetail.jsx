import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Shield, Users, Globe, CheckCircle, Lock, IndianRupee, MessageSquare, Send, Star } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import TrustScoreBadge from '../../components/common/TrustScoreBadge'
import MilestoneTimeline from '../../components/common/MilestoneTimeline'
import { supabase } from '../../lib/supabase'
import { formatCurrency, formatDate, getFundingProgress, formatRelativeTime } from '../../lib/utils'
import toast from 'react-hot-toast'

const TABS = ['Overview', 'Milestones', 'Verified Records', 'Investors']

const MOCK_STARTUP = {
  id: '1', company_name: 'AgroMitra', industry: 'AgriTech', trust_score: 87,
  funding_raised_so_far: 0.0002, total_funding_required: 0.005, team_size: 5,
  business_description: 'AgroMitra uses AI-powered image recognition to detect crop diseases in real time. Farmers simply take a photo on their phone and receive an instant diagnosis with recommended treatment — in their local language. Built for Bharat.',
  founding_date: '2022-06-01', website_url: 'https://agromitra.in', status: 'active',
  business_verification: {
    gstin: '27AAPCA0477Q1Z9', gst_verified: true, udyam_number: 'UDYAM-MH-20-0123456',
    udyam_verified: true, bank_account_verified: true, incorporation_verified: true
  },
  kyc: { aadhaar_verified: true, pan_verified: true, digilocker_linked: true, face_match_score: 96.4 }
}

const MOCK_MILESTONES = [
  { id: 'm1', startup_id: '1', milestone_number: 1, title: 'MVP — Disease Detection App', description: 'Build and test the core AI model for 5 crop types with 85% accuracy.', funding_amount: 0.001, deadline: '2024-03-01', status: 'approved', proof_requirements: ['Working app demo', 'Model accuracy report', 'User testing feedback'] },
  { id: 'm2', startup_id: '1', milestone_number: 2, title: 'First 2,000 Farmers Onboarded', description: 'Onboard 2,000 active farming families across 3 districts in Maharashtra.', funding_amount: 0.0015, deadline: '2024-07-01', status: 'in_progress', proof_requirements: ['User count dashboard screenshot', 'GST invoices for marketing spend', 'Testimonial videos'] },
  { id: 'm3', startup_id: '1', milestone_number: 3, title: 'Revenue Target — ₹2.5L MRR', description: 'Achieve ₹2.5 lakh monthly recurring revenue through premium subscriptions.', funding_amount: 0.0025, deadline: '2024-12-01', status: 'upcoming', proof_requirements: ['GST filings', 'Bank statement', 'MRR dashboard'] },
]

export default function StartupDetail() {
  const { id } = useParams()
  const { profile } = useSelector(s => s.auth)
  const [tab, setTab] = useState('Overview')
  const [startup, setStartup] = useState(MOCK_STARTUP)
  const [milestones, setMilestones] = useState(MOCK_MILESTONES)
  const [investors, setInvestors] = useState([])
  const [investAmount, setInvestAmount] = useState(0.0001)
  const [investing, setInvesting] = useState(false)
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const { data: sp } = await supabase.from('startup_profiles').select('*, business_verification(*)').eq('id', id).single()
      if (sp) setStartup(sp)
      const { data: ms } = await supabase.from('milestones').select('*').eq('startup_id', id).order('milestone_number')
      if (ms?.length) setMilestones(ms)
      
      try {
        const res = await fetch(`http://localhost:8080/startup/${id}/investments`)
        if (res.ok) {
          const invs = await res.json()
          setInvestors(invs)
        }
      } catch (e) { console.error(e) }
      
      setLoading(false)
    }
    load()
  }, [id])

  const handleInvest = async () => {
    if (!profile) { toast.error('Please login to invest'); return }
    if (investAmount <= 0) { toast.error('Enter a valid ETH amount'); return }

    setInvesting(true)
    try {
      // Import blockchain service
      const { init, deposit } = await import('../../services/blockchainService')

      // Connect MetaMask + switch to Sepolia
      const account = await init()
      toast('MetaMask connected: ' + account.slice(0, 8) + '...', { icon: '🦊' })

      // Send ETH to contract
      const txHash = await deposit(investAmount)
      toast.success('Transaction sent! Saving...')

      // Save to Spring Boot DB
      const token = localStorage.getItem('token')
      const amountWei = BigInt(Math.floor(investAmount * 1e18)).toString()

        await fetch('http://localhost:8080/investor/invest', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ startupId: id, amountWei, transactionHash: txHash, walletAddress: account })
        })

      toast.success(`✅ Invested ${investAmount} ETH on Sepolia!`)
      window.open(`https://sepolia.etherscan.io/tx/${txHash}`, '_blank')

    } catch (err) {
      toast.error(err.message || 'Investment failed')
    } finally {
      setInvesting(false)
    }
  }

  const handleQuestion = async () => {
    if (!question.trim()) return
    await supabase.from('investor_questions').insert({
      startup_id: id, investor_id: profile?.id, question: question.trim()
    })
    setQuestion('')
    toast.success('Question sent to the founder!')
  }

  const progress = getFundingProgress(startup.funding_raised_so_far, startup.total_funding_required)

  if (loading) return (
    <div className="min-h-screen bg-slate-50"><Navbar /><div className="max-w-5xl mx-auto px-4 py-8">
      <div className="h-48 bg-white rounded-2xl animate-pulse" />
    </div></div>
  )

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero banner */}
        <div className="bg-gradient-to-br from-navy-950 to-blue-700 rounded-2xl p-6 sm:p-8 mb-6 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-white text-3xl font-bold">
                {startup.company_name?.charAt(0)}
              </div>
              <div>
                <h1 className="text-2xl font-extrabold">{startup.company_name}</h1>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs bg-white/20 px-2.5 py-1 rounded-full font-medium">{startup.industry}</span>
                  {startup.website_url && <a href={startup.website_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-blue-200 hover:text-white"><Globe className="w-3.5 h-3.5" /> Website</a>}
                </div>
              </div>
            </div>
            <TrustScoreBadge score={startup.trust_score} size="md" />
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2">
            {/* Tabs */}
            <div className="flex gap-1 bg-white rounded-xl border border-slate-100 p-1 mb-6 overflow-x-auto">
              {TABS.map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className={`flex-1 text-sm font-medium py-2 px-3 rounded-lg whitespace-nowrap transition-all ${tab === t ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                  {t}
                </button>
              ))}
            </div>

            {tab === 'Overview' && (
              <div className="card">
                <h2 className="font-bold text-slate-900 mb-3">About {startup.company_name}</h2>
                <p className="text-slate-600 leading-relaxed mb-5">{startup.business_description}</p>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><span className="text-slate-400">Founded</span><p className="font-medium">{formatDate(startup.founding_date)}</p></div>
                  <div><span className="text-slate-400">Team Size</span><p className="font-medium">{startup.team_size} members</p></div>
                </div>
              </div>
            )}

            {tab === 'Milestones' && (
              <div className="card">
                <MilestoneTimeline milestones={milestones} isFounder={false} />
              </div>
            )}

            {tab === 'Verified Records' && (
              <div className="card space-y-4">
                <h2 className="font-bold text-slate-900">Government-Verified Records</h2>
                {[
                  { label: 'Aadhaar Identity', verified: startup.kyc?.aadhaar_verified, source: 'UIDAI', note: `Face match: ${startup.kyc?.face_match_score}%` },
                  { label: 'PAN Card', verified: startup.kyc?.pan_verified, source: 'NSDL', note: '' },
                  { label: 'DigiLocker Documents', verified: startup.kyc?.digilocker_linked, source: 'MeitY DigiLocker', note: '3 docs fetched' },
                  { label: 'GST Registration', verified: !!startup.business_verification?.gst_verified, source: 'GSTN Portal', note: startup.business_verification?.gstin },
                  { label: 'Udyam Registration', verified: !!startup.business_verification?.udyam_verified, source: 'MSME Ministry', note: startup.business_verification?.udyam_number },
                  { label: 'Bank Account', verified: !!startup.business_verification?.bank_account_verified, source: 'Penny Drop Verified', note: '' },
                ].map(({ label, verified, source, note }) => (
                  <div key={label} className={`flex items-start gap-3 p-4 rounded-xl border ${verified ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                    {verified ? <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" /> : <div className="w-5 h-5 rounded-full border-2 border-slate-300 flex-shrink-0 mt-0.5" />}
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">{label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{source}{note ? ` — ${note}` : ''}</p>
                    </div>
                    {verified && <span className="ml-auto text-xs text-emerald-700 font-medium bg-emerald-100 px-2 py-0.5 rounded-full">Verified</span>}
                  </div>
                ))}
              </div>
            )}

            {tab === 'Investors' && (
              <div className="card">
                <h2 className="font-bold text-slate-900 mb-4">Current Investors</h2>
                <div className="space-y-3">
                  {investors.length === 0 && (
                    <p className="text-sm text-slate-400">No on-chain investors yet.</p>
                  )}
                  {investors.map((inv, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center"><Users className="w-4 h-4 text-blue-500" /></div>
                        <div>
                          <p className="text-sm font-medium text-slate-700">{inv.investor?.walletAddress?.slice(0, 10)}...{inv.investor?.walletAddress?.slice(-4)}</p>
                          <p className="text-xs text-slate-400">{formatRelativeTime(inv.investedAt)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-blue-700">{formatCurrency(Number(inv.amountWei) / 1e18, 'ETH')}</p>
                        <a href={`https://sepolia.etherscan.io/tx/${inv.transactionHash}`} target="_blank" rel="noreferrer" className="text-[10px] text-blue-400 hover:underline">View Tx</a>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Ask a question */}
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h3 className="font-semibold text-slate-800 text-sm mb-3">Ask the founder a question</h3>
                  <div className="flex gap-2">
                    <input className="input-field text-sm flex-1" value={question}
                      onChange={e => setQuestion(e.target.value)}
                      placeholder="E.g. How do you plan to scale to 10,000 farmers?" />
                    <button onClick={handleQuestion} className="btn-primary px-4 py-2 text-sm"><Send className="w-4 h-4" /></button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar — Invest */}
          <div className="space-y-4">
            <div className="card sticky top-20">
              <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2"><Lock className="w-4 h-4 text-blue-600" /> Invest in {startup.company_name}</h2>
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-slate-500">Raised</span>
                  <span className="font-semibold text-blue-700">{formatCurrency(startup.funding_raised_so_far, 'ETH')}</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full progress-fill" style={{ width: `${progress}%` }} />
                </div>
                <div className="flex justify-between text-xs text-slate-400 mt-1">
                  <span>{progress}% funded</span>
                  <span>Goal: {formatCurrency(startup.total_funding_required, 'ETH')}</span>
                </div>
              </div>

              <div className="mb-4">
                <label className="label">Your Investment Amount (ETH)</label>
                <input type="number" className="input-field" min={500} step={100} value={investAmount} onChange={e => setInvestAmount(Number(e.target.value))} />
                <div className="flex gap-2 mt-2">
                  {[0.0001, 0.0005, 0.001].map(amt => (
                    <button key={amt} onClick={() => setInvestAmount(amt)}
                      className="px-3 py-1 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
                      {amt} ETH
                    </button>
                  ))}
                </div>
              </div>

              <button onClick={handleInvest} disabled={investing}
                className="btn-primary w-full justify-center disabled:opacity-50">
                <IndianRupee className="w-4 h-4" />
                {investing ? 'Processing...' : `Invest ${investAmount} ETH`}
              </button>

              <div className="mt-4 space-y-2 text-xs text-slate-500">
                <div className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-emerald-500" /> Money protected by escrow</div>
                <div className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> AI-verified milestone releases</div>
                <div className="flex items-center gap-1.5"><Star className="w-3.5 h-3.5 text-amber-400" /> Platform Protection Fund active</div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
