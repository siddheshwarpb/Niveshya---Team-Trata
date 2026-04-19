import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Shield, CheckCircle, Camera, Upload, Plus, Trash2, ChevronRight, ChevronLeft, AlertCircle, Eye, EyeOff } from 'lucide-react'
import { springApi } from '../../lib/api'
import toast from 'react-hot-toast'

const STEPS = [
  'Basic Details', 'Identity Verification', 'PAN Verification',
  'DigiLocker', 'Business Details', 'Bank Account', 'Milestones', 'Review & Submit'
]

const INDUSTRIES = ['AgriTech','EdTech','HealthTech','FinTech','CleanTech','FoodTech','LogisticsTech','RetailTech','ManufacturingTech','Other']

/* ── Mock KYC verification (replaces live govt APIs) ── */
const mockVerifyAadhaar = async (num) => {
  await new Promise(r => setTimeout(r, 1200))
  return { success: true, name: 'Rajan Kumar', dob: '1992-05-14', address: 'F-12, Sector 9, Noida, UP 201301', last_four: num.slice(-4) }
}
const mockVerifyPAN = async (pan) => {
  await new Promise(r => setTimeout(r, 800))
  return { success: true, name: 'Rajan Kumar', status: 'Valid' }
}
const mockDigiLocker = async () => {
  await new Promise(r => setTimeout(r, 1000))
  return [
    { name: 'Certificate of Incorporation', issuer: 'MCA', date: '2022-08-01' },
    { name: 'Udyam Registration', issuer: 'MSME Ministry', date: '2023-01-15' },
    { name: 'GST Registration Certificate', issuer: 'GSTN', date: '2022-09-10' },
  ]
}

export default function StartupRegistration() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPw, setShowPw] = useState(false)

  // Form state
  const [basic, setBasic] = useState({ full_name: '', email: '', phone: '', password: '' })
  const [aadhaar, setAadhaar] = useState({ number: '', otp: '', otpSent: false, verified: false, data: null })
  const [pan, setPan] = useState({ number: '', verified: false, data: null })
  const [digilocker, setDigilocker] = useState({ linked: false, docs: [] })
  const [business, setBusiness] = useState({ company_name: '', description: '', industry: '', founding_date: '', team_size: 3, current_revenue: 0, website: '', gstin: '' })
  const [bank, setBank] = useState({ account_number: '', ifsc: '', account_name: '', verified: false })
  const [milestones, setMilestones] = useState([
    { title: '', description: '', funding_amount: '', deadline: '', proof_requirements: '' }
  ])

  const next = () => {
    setError('')
    if (step === 0 && (!basic.full_name || !basic.email || !basic.phone || !basic.password)) {
      setError('Please fill all basic details before continuing')
      return
    }
    if (step === 4 && (!business.company_name || !business.industry || !business.founding_date || !business.team_size || business.current_revenue === '')) {
      setError('Please fill all business details before continuing')
      return
    }
    if (step === 6) {
      const missing = milestones.some(m => !m.title || !m.funding_amount || !m.deadline || !m.proof_requirements || !m.description)
      if (missing) {
        setError('Please fill all fields for every milestone before continuing')
        return
      }
    }
    setStep(s => Math.min(s + 1, 7))
  }
  const back = () => { setError(''); setStep(s => Math.max(s - 1, 0)) }

  // Step 1: Send Aadhaar OTP (mocked)
  const sendAadhaarOTP = async () => {
    if (aadhaar.number.length !== 12) { setError('Enter a valid 12-digit Aadhaar number'); return }
    setLoading(true)
    await new Promise(r => setTimeout(r, 800))
    setAadhaar(p => ({ ...p, otpSent: true }))
    toast.success('OTP sent to Aadhaar-linked mobile')
    setLoading(false)
  }

  const verifyAadhaarOTP = async () => {
    if (!aadhaar.otp) { setError('Enter the OTP'); return }
    setLoading(true)
    const result = await mockVerifyAadhaar(aadhaar.number)
    setAadhaar(p => ({ ...p, verified: true, data: result }))
    toast.success('Aadhaar verified successfully!')
    setLoading(false)
  }

  // Step 2: PAN
  const verifyPAN = async () => {
    if (pan.number.length !== 10) { setError('Enter a valid 10-character PAN'); return }
    setLoading(true)
    const result = await mockVerifyPAN(pan.number)
    setPan(p => ({ ...p, verified: true, data: result }))
    toast.success('PAN verified successfully!')
    setLoading(false)
  }

  // Step 3: DigiLocker
  const connectDigiLocker = async () => {
    setLoading(true)
    const docs = await mockDigiLocker()
    setDigilocker({ linked: true, docs })
    toast.success('DigiLocker connected! Fetched all documents.')
    setLoading(false)
  }

  // Step 5: Bank
  const verifyBank = async () => {
    if (!bank.account_number || !bank.ifsc) { setError('Fill account number and IFSC'); return }
    setLoading(true)
    await new Promise(r => setTimeout(r, 1000))
    setBank(p => ({ ...p, verified: true, account_name: basic.full_name }))
    toast.success('Bank account verified via penny drop!')
    setLoading(false)
  }

  const handleSubmit = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await springApi.post('/auth/register', {
        name: basic.full_name,
        email: basic.email,
        phone: basic.phone,
        password: basic.password,
        role: 'STARTUP'
      })

      const { token, email, role, name } = response.data
      const profile = { email, role, name }
      localStorage.setItem('token', token)
      localStorage.setItem('profile', JSON.stringify(profile))

      toast.success('Registration successful! (DB hooks temporarily disabled)')
      navigate('/startup/dashboard')
    } catch (err) {
      // Axios error objects store the message in err.response.data usually
      setError(err.response?.data || err.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  const addMilestone = () => {
    if (milestones.length >= 5) return
    setMilestones(p => [...p, { title: '', description: '', funding_amount: '', deadline: '', proof_requirements: '' }])
  }
  const removeMilestone = (i) => setMilestones(p => p.filter((_, idx) => idx !== i))
  const updateMilestone = (i, field, val) => {
    setMilestones(p => p.map((m, idx) => idx === i ? { ...m, [field]: val } : m))
  }

  const renderStep = () => {
    switch (step) {
      case 0: return (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Basic Details</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="label">Full Name</label><input className="input-field" value={basic.full_name} onChange={e => setBasic(p => ({ ...p, full_name: e.target.value }))} placeholder="Your legal name" /></div>
            <div><label className="label">Email</label><input type="email" className="input-field" value={basic.email} onChange={e => setBasic(p => ({ ...p, email: e.target.value }))} placeholder="your@email.com" /></div>
            <div><label className="label">Phone</label><input type="tel" className="input-field" value={basic.phone} onChange={e => setBasic(p => ({ ...p, phone: e.target.value }))} placeholder="+91 98765 43210" /></div>
            <div><label className="label">Password</label>
              <div className="relative">
                <input type={showPw?'text':'password'} className="input-field pr-10" value={basic.password} onChange={e => setBasic(p => ({ ...p, password: e.target.value }))} placeholder="Min 8 characters" />
                <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )
      case 1: return (
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">Aadhaar Verification</h2>
          <p className="text-sm text-slate-500">We fetch your identity directly from UIDAI — no manual uploads.</p>
          {aadhaar.verified ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
              <div className="flex items-center gap-2 text-emerald-700 font-semibold mb-3"><CheckCircle className="w-5 h-5" /> Aadhaar Verified</div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-slate-500">Name:</span> <span className="font-medium">{aadhaar.data?.name}</span></div>
                <div><span className="text-slate-500">DOB:</span> <span className="font-medium">{aadhaar.data?.dob}</span></div>
                <div className="col-span-2"><span className="text-slate-500">Address:</span> <span className="font-medium">{aadhaar.data?.address}</span></div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="label">Aadhaar Number</label>
                <input className="input-field" maxLength={12} value={aadhaar.number}
                  onChange={e => setAadhaar(p => ({ ...p, number: e.target.value.replace(/\D/g, '') }))}
                  placeholder="XXXX XXXX XXXX" />
              </div>
              {!aadhaar.otpSent ? (
                <button onClick={sendAadhaarOTP} disabled={loading} className="btn-primary">
                  {loading ? 'Sending OTP...' : 'Send OTP to Aadhaar Mobile'}
                </button>
              ) : (
                <div className="space-y-3">
                  <div><label className="label">Enter OTP</label>
                    <input className="input-field" maxLength={6} value={aadhaar.otp}
                      onChange={e => setAadhaar(p => ({ ...p, otp: e.target.value }))} placeholder="6-digit OTP" />
                  </div>
                  <button onClick={verifyAadhaarOTP} disabled={loading} className="btn-primary">
                    {loading ? 'Verifying...' : 'Verify Aadhaar'}
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700">
                <Camera className="w-4 h-4 flex-shrink-0" />
                <span>Face verification will be auto-matched against your Aadhaar photo during OTP verification.</span>
              </div>
            </div>
          )}
        </div>
      )
      case 2: return (
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">PAN Verification</h2>
          {pan.verified ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
              <div className="flex items-center gap-2 text-emerald-700 font-semibold mb-3"><CheckCircle className="w-5 h-5" /> PAN Verified</div>
              <p className="text-sm"><span className="text-slate-500">PAN:</span> <span className="font-medium">{pan.number}</span></p>
              <p className="text-sm mt-1"><span className="text-slate-500">Name:</span> <span className="font-medium">{pan.data?.name}</span></p>
            </div>
          ) : (
            <div className="space-y-4">
              <div><label className="label">PAN Number</label>
                <input className="input-field" maxLength={10} value={pan.number}
                  onChange={e => setPan(p => ({ ...p, number: e.target.value.toUpperCase() }))}
                  placeholder="ABCDE1234F" />
              </div>
              <button onClick={verifyPAN} disabled={loading} className="btn-primary">
                {loading ? 'Verifying...' : 'Verify PAN'}
              </button>
            </div>
          )}
        </div>
      )
      case 3: return (
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">DigiLocker Integration</h2>
          <p className="text-sm text-slate-500">Connect your DigiLocker to automatically fetch your business registration documents from government sources.</p>
          {digilocker.linked ? (
            <div className="space-y-3">
              {digilocker.docs.map(doc => (
                <div key={doc.name} className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                  <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                  <div><p className="font-medium text-slate-900 text-sm">{doc.name}</p>
                    <p className="text-xs text-slate-500">Issued by {doc.issuer} on {doc.date}</p></div>
                </div>
              ))}
            </div>
          ) : (
            <button onClick={connectDigiLocker} disabled={loading}
              className="btn-primary w-full">
              {loading ? 'Connecting...' : '🔗 Connect DigiLocker Account'}
            </button>
          )}
        </div>
      )
      case 4: return (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Business Details</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="label">Company Name</label><input className="input-field" value={business.company_name} onChange={e => setBusiness(p => ({ ...p, company_name: e.target.value }))} /></div>
            <div><label className="label">Industry</label>
              <select className="input-field" value={business.industry} onChange={e => setBusiness(p => ({ ...p, industry: e.target.value }))}>
                <option value="">Select industry</option>
                {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
            <div><label className="label">GSTIN</label><input className="input-field" value={business.gstin} onChange={e => setBusiness(p => ({ ...p, gstin: e.target.value.toUpperCase() }))} placeholder="22AAAAA0000A1Z5" /></div>
            <div><label className="label">Founding Date</label><input type="date" className="input-field" value={business.founding_date} onChange={e => setBusiness(p => ({ ...p, founding_date: e.target.value }))} /></div>
            <div><label className="label">Team Size</label><input type="number" min={1} className="input-field" value={business.team_size} onChange={e => setBusiness(p => ({ ...p, team_size: e.target.value }))} /></div>
            <div><label className="label">Current Monthly Revenue (₹)</label><input type="number" min={0} className="input-field" value={business.current_revenue} onChange={e => setBusiness(p => ({ ...p, current_revenue: e.target.value }))} /></div>
            <div className="sm:col-span-2"><label className="label">Website URL</label><input className="input-field" value={business.website} onChange={e => setBusiness(p => ({ ...p, website: e.target.value }))} placeholder="https://yourcompany.com" /></div>
            <div className="sm:col-span-2"><label className="label">Business Description</label>
              <textarea className="input-field h-24 resize-none" value={business.description} onChange={e => setBusiness(p => ({ ...p, description: e.target.value }))} placeholder="Describe your business, the problem you solve, and your target market..." />
            </div>
          </div>
        </div>
      )
      case 5: return (
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">Bank Account Linking</h2>
          <p className="text-sm text-slate-500">Link your business bank account for fund disbursements. We verify via penny drop.</p>
          {bank.verified ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
              <div className="flex items-center gap-2 text-emerald-700 font-semibold mb-2"><CheckCircle className="w-5 h-5" /> Bank Account Verified</div>
              <p className="text-sm"><span className="text-slate-500">Account:</span> <span className="font-medium">XXXX{bank.account_number.slice(-4)}</span></p>
              <p className="text-sm mt-1"><span className="text-slate-500">IFSC:</span> <span className="font-medium">{bank.ifsc}</span></p>
            </div>
          ) : (
            <div className="space-y-4">
              <div><label className="label">Account Number</label><input className="input-field" value={bank.account_number} onChange={e => setBank(p => ({ ...p, account_number: e.target.value }))} /></div>
              <div><label className="label">IFSC Code</label><input className="input-field" value={bank.ifsc} onChange={e => setBank(p => ({ ...p, ifsc: e.target.value.toUpperCase() }))} placeholder="SBIN0001234" /></div>
              <button onClick={verifyBank} disabled={loading} className="btn-primary">{loading ? 'Verifying...' : 'Verify via Penny Drop'}</button>
            </div>
          )}
        </div>
      )
      case 6: return (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Milestone Plan</h2>
            {milestones.length < 5 && (
              <button onClick={addMilestone} className="flex items-center gap-1.5 text-sm text-blue-700 font-medium hover:underline">
                <Plus className="w-4 h-4" /> Add Phase
              </button>
            )}
          </div>
          <p className="text-sm text-slate-500">Break your funding into phases. Funds are released only when each phase is AI-verified.</p>
          <div className="space-y-4">
            {milestones.map((m, i) => (
              <div key={i} className="border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-blue-700">Phase {i + 1}</span>
                  {milestones.length > 1 && (
                    <button onClick={() => removeMilestone(i)} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                  )}
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div><label className="label text-xs">Title</label><input className="input-field text-sm" value={m.title} onChange={e => updateMilestone(i, 'title', e.target.value)} placeholder="e.g. Build Prototype" /></div>
                  <div><label className="label text-xs">Funding Amount (₹)</label><input type="number" className="input-field text-sm" value={m.funding_amount} onChange={e => updateMilestone(i, 'funding_amount', e.target.value)} /></div>
                  <div><label className="label text-xs">Deadline</label><input type="date" className="input-field text-sm" value={m.deadline} onChange={e => updateMilestone(i, 'deadline', e.target.value)} /></div>
                  <div><label className="label text-xs">Proof Required</label><input className="input-field text-sm" value={m.proof_requirements} onChange={e => updateMilestone(i, 'proof_requirements', e.target.value)} placeholder="e.g. Working prototype video" /></div>
                  <div className="sm:col-span-2"><label className="label text-xs">Description</label><input className="input-field text-sm" value={m.description} onChange={e => updateMilestone(i, 'description', e.target.value)} /></div>
                </div>
              </div>
            ))}
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700">
            <strong>Total Funding:</strong> ₹{milestones.reduce((s, m) => s + Number(m.funding_amount || 0), 0).toLocaleString('en-IN')}
          </div>
        </div>
      )
      case 7: return (
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">Review & Submit</h2>
          <div className="space-y-4">
            {[
              { label: 'Identity', items: [`Name: ${basic.full_name}`, `Email: ${basic.email}`, `Aadhaar: ****${aadhaar.data?.last_four || '????'}`, `PAN: ${pan.number}`], verified: aadhaar.verified && pan.verified },
              { label: 'Company', items: [business.company_name, business.industry, `Team: ${business.team_size}`, `GSTIN: ${business.gstin}`], verified: true },
              { label: 'Bank', items: [`A/C: XXXX${bank.account_number.slice(-4)}`, `IFSC: ${bank.ifsc}`], verified: bank.verified },
              { label: 'Milestones', items: milestones.map((m, i) => `Phase ${i+1}: ${m.title} — ₹${Number(m.funding_amount||0).toLocaleString('en-IN')}`), verified: true },
            ].map(({ label, items, verified }) => (
              <div key={label} className="border border-slate-100 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  {verified ? <CheckCircle className="w-5 h-5 text-emerald-500" /> : <AlertCircle className="w-5 h-5 text-amber-500" />}
                  <span className="font-semibold text-slate-900">{label}</span>
                </div>
                <ul className="space-y-1">{items.map((item, i) => <li key={i} className="text-sm text-slate-600">{item}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      )
      default: return null
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-800 to-blue-700 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Logo */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="w-8 h-8 bg-white/10 border border-white/20 rounded-lg flex items-center justify-center"><Shield className="w-5 h-5 text-white" /></div>
            <span className="text-white font-bold text-xl">TrustSeed</span>
          </Link>
        </div>

        {/* Progress bar */}
        <div className="mb-6">
          <div className="flex justify-between text-xs text-blue-200 mb-2">
            <span>Step {step + 1} of {STEPS.length}</span>
            <span>{STEPS[step]}</span>
          </div>
          <div className="h-1.5 bg-white/20 rounded-full">
            <div className="h-full bg-emerald-400 rounded-full transition-all duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
          </div>
          <div className="flex gap-1 mt-2">
            {STEPS.map((s, i) => (
              <div key={s} className={`flex-1 h-0.5 rounded-full ${i <= step ? 'bg-emerald-400' : 'bg-white/20'}`} />
            ))}
          </div>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl mb-5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
            </div>
          )}
          {renderStep()}
          <div className="flex gap-3 mt-8">
            {step > 0 && (
              <button onClick={back} className="btn-secondary flex-1">
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
            )}
            {step < 7 ? (
              <button onClick={next} className="btn-primary flex-1">
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1 disabled:opacity-50">
                {loading ? 'Submitting...' : '🚀 Submit Application'}
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-sm text-blue-200 mt-4">
          Already have an account? <Link to="/login" className="text-white font-semibold hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  )
}
