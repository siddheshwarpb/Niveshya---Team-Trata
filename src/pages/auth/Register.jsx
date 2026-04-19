import { Link } from 'react-router-dom'
import { Shield, TrendingUp, IndianRupee, Users } from 'lucide-react'

export default function Register() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-800 to-blue-700 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-10">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-11 h-11 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <span className="text-white font-extrabold text-2xl">TrustSeed</span>
          </Link>
          <h1 className="text-3xl font-bold text-white mt-4">Join TrustSeed</h1>
          <p className="text-blue-200 mt-2">Choose how you want to use the platform</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          {/* Investor card */}
          <Link to="/register/investor"
            className="bg-white rounded-2xl p-7 hover:shadow-2xl hover:-translate-y-1 transition-all duration-200 group">
            <div className="w-13 h-13 w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center mb-5 group-hover:bg-emerald-100 transition-colors">
              <IndianRupee className="w-7 h-7 text-emerald-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">I'm an Investor</h2>
            <p className="text-sm text-slate-500 mb-4">Browse AI-verified startups, invest small amounts, and track every rupee in real time.</p>
            <ul className="space-y-1.5 mb-5">
              {['Start from ₹500', 'Live spending dashboard', 'Fraud protection', 'Voting rights'].map(f => (
                <li key={f} className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" /> {f}
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between">
              <span className="text-emerald-600 font-bold text-sm group-hover:gap-2 flex items-center gap-1">
                Register as Investor <span className="group-hover:translate-x-1 transition-transform">→</span>
              </span>
            </div>
          </Link>

          {/* Startup card */}
          <Link to="/register/startup"
            className="bg-white rounded-2xl p-7 hover:shadow-2xl hover:-translate-y-1 transition-all duration-200 group">
            <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mb-5 group-hover:bg-blue-100 transition-colors">
              <TrendingUp className="w-7 h-7 text-blue-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">I'm a Startup</h2>
            <p className="text-sm text-slate-500 mb-4">Get verified, set milestones, and raise funding from thousands of small investors across India.</p>
            <ul className="space-y-1.5 mb-5">
              {['Government-verified profile', 'Milestone-based funding', 'AI trust score', 'Direct investor access'].map(f => (
                <li key={f} className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" /> {f}
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between">
              <span className="text-blue-600 font-bold text-sm flex items-center gap-1">
                Register as Startup <span className="group-hover:translate-x-1 transition-transform">→</span>
              </span>
            </div>
          </Link>
        </div>

        <p className="text-center text-sm text-blue-200 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-white font-semibold hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  )
}
