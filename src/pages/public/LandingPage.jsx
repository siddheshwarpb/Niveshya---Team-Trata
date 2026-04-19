import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  Shield, Lock, Brain, TrendingUp, CheckCircle, Users, Zap,
  ArrowRight, Star, Globe, FileCheck, BarChart3, AlertTriangle,
  ChevronDown, IndianRupee
} from 'lucide-react'
import { formatNumber } from '../../lib/utils'
import { supabase } from '../../lib/supabase'

// Animated counter
function AnimatedCounter({ target, prefix = '', suffix = '' }) {
  const [count, setCount] = useState(0)
  const ref = useRef(null)
  const started = useRef(false)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true
        const duration = 1800
        const steps = 60
        const increment = target / steps
        let current = 0
        const timer = setInterval(() => {
          current += increment
          if (current >= target) { setCount(target); clearInterval(timer) }
          else setCount(Math.floor(current))
        }, duration / steps)
      }
    })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [target])

  return <span ref={ref}>{prefix}{formatNumber(count)}{suffix}</span>
}

const HOW_IT_WORKS = [
  { icon: FileCheck, color: 'from-blue-500 to-blue-700', title: 'Startups Get Verified', desc: 'Aadhaar, PAN, DigiLocker — identity pulled directly from government sources. No fake profiles.' },
  { icon: Lock, color: 'from-emerald-500 to-emerald-700', title: 'Milestones Lock the Funds', desc: 'Money sits in secure escrow. Released only when AI verifies real progress — tranche by tranche.' },
  { icon: Brain, color: 'from-purple-500 to-purple-700', title: 'AI Watches Every Rupee', desc: 'Deep document forensics, bank transaction matching, vendor GST verification, and anomaly detection.' },
]

const FEATURES = [
  { icon: Shield, title: 'Government-Verified Identity', desc: 'Live Aadhaar face auth, PAN check, and DigiLocker integration eliminate all fake profiles.' },
  { icon: Lock, title: 'Smart Escrow Protection', desc: 'Your money never goes to founders directly. Phase-wise release only after verified proof.' },
  { icon: Brain, title: '6-Layer AI Audit', desc: 'Document forensics, vendor GST cross-check, bank matching, timeline analysis, and NLP verification.' },
  { icon: Users, title: 'Community Validation', desc: 'Real customers and investors validate startup claims publicly on top of AI verification.' },
  { icon: BarChart3, title: 'Live Spending Dashboard', desc: 'Track every rupee in real time through connected bank statements — not self-reported data.' },
  { icon: AlertTriangle, title: 'Proactive Fraud Alerts', desc: 'AI monitors transactions every 6 hours. Suspicious activity freezes funds before the next milestone.' },
]

const MOCK_STARTUPS = [
  { id: '1', company_name: 'AgroMitra', industry: 'AgriTech', trust_score: 87, funding_raised_so_far: 380000, total_funding_required: 500000, team_size: 5, business_description: 'AI-powered crop disease detection for small farmers using mobile cameras.' },
  { id: '2', company_name: 'MediSahay', industry: 'HealthTech', trust_score: 74, funding_raised_so_far: 120000, total_funding_required: 300000, team_size: 3, business_description: 'Affordable telemedicine platform connecting rural patients to specialist doctors.' },
  { id: '3', company_name: 'ShikshaBot', industry: 'EdTech', trust_score: 91, funding_raised_so_far: 470000, total_funding_required: 500000, team_size: 7, business_description: 'Vernacular language AI tutor for children in Tier 3 cities across India.' },
]

export default function LandingPage() {
  const [startups, setStartups] = useState([])
  const [stats, setStats] = useState({ totalStartups: 12, totalInvestors: 48, totalFundsSecured: 0.05, milestonesVerified: 8 })

  useEffect(() => {
    // Load dynamic startups
    springApi.get('/investor/startups')
      .then(({ data }) => {
        if (data?.length) {
          setStartups(data.slice(0, 3).map(s => ({
            id: s.id,
            company_name: s.companyName,
            industry: 'Tech',
            trust_score: s.trustScore || 50,
            funding_raised_so_far: 0,
            total_funding_required: parseInt(s.fundingGoalWei) / 1e18 || 0,
            business_description: 'An early-stage verification startup.'
          })))
        }
      })
    
    // Load dynamic stats
    springApi.get('/public/stats')
      .then(({ data }) => {
        if (data) setStats(data)
      })
  }, [])

  return (
    <div className="min-h-screen bg-white font-sans">
      {/* ── NAVBAR ── */}
      <header className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-700 to-blue-900 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="font-extrabold text-xl text-slate-900">Niveshya</span>
          </Link>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-blue-700 transition-colors">How It Works</a>
            <a href="#features" className="hover:text-blue-700 transition-colors">Features</a>
            <a href="#startups" className="hover:text-blue-700 transition-colors">Explore</a>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 px-3 py-2 rounded-lg hover:bg-slate-100 transition-all">Login</Link>
            <Link to="/register" className="text-sm font-semibold bg-blue-700 hover:bg-blue-800 text-white px-4 py-2.5 rounded-xl transition-all shadow-md">Get Started →</Link>
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="relative pt-32 pb-24 overflow-hidden bg-hero-pattern bg-slate-900">
        {/* Decorative blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 -left-32 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 -right-32 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 text-emerald-300 text-sm font-medium px-4 py-1.5 rounded-full mb-6">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            India's First AI-Powered Milestone Investment Platform
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-white leading-tight mb-6">
            We Don't Fund Ideas.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
              We Fund Execution.
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-blue-100 max-w-2xl mx-auto mb-10">
            Invest in verified Indian startups safely. Money sits in escrow and releases only when AI confirms real progress — ETH by ETH, milestone by milestone.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/register/investor"
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-8 py-4 rounded-xl text-base transition-all shadow-lg hover:shadow-emerald-500/30 hover:-translate-y-0.5"
            >
              <Activity className="w-5 h-5" />
              Start Investing
            </Link>
            <Link
              to="/register/startup"
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-white/10 backdrop-blur-sm hover:bg-white/20 border border-white/30 text-white font-bold px-8 py-4 rounded-xl text-base transition-all"
            >
              <TrendingUp className="w-5 h-5" />
              Raise Funding
            </Link>
          </div>

          {/* Trust badges */}
          <div className="flex flex-wrap items-center justify-center gap-6 mt-12">
            {['Aadhaar Verified', 'Escrow Protected', 'AI Audited', 'DPDP Compliant'].map(b => (
              <div key={b} className="flex items-center gap-1.5 text-blue-200 text-sm">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                {b}
              </div>
            ))}
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/40 animate-bounce">
          <ChevronDown className="w-6 h-6" />
        </div>
      </section>

      {/* ── STATS ── */}
      <section className="py-16 bg-slate-50 border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { label: 'Startups Funded', value: stats.totalStartups, prefix: '' },
              { label: 'Total Investors', value: stats.totalInvestors, prefix: '' },
              { label: 'Funds Secured', value: stats.totalFundsSecured, prefix: 'Ξ', isEth: true },
              { label: 'Milestones Verified', value: stats.milestonesVerified, prefix: '' },
            ].map(({ label, value, prefix, isEth }) => (
              <div key={label} className="text-center">
                <div className="text-3xl sm:text-4xl font-extrabold text-blue-700">
                  {prefix}{isEth ? value.toFixed(4) : value}
                </div>
                <p className="text-sm font-medium text-slate-500 mt-1">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-extrabold text-slate-900 mb-4">How Niveshya Works</h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">A three-layer trust system that makes fraud nearly impossible and accountability absolute.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map(({ icon: Icon, color, title, desc }) => (
              <div key={title} className="relative p-8 rounded-2xl border border-slate-100 hover:border-blue-200 hover:shadow-lg transition-all duration-300 group">
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center mb-6 shadow-md group-hover:scale-105 transition-transform`}>
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{title}</h3>
                <p className="text-slate-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES GRID ── */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-extrabold text-slate-900 mb-4">Built for Trust. Designed for India.</h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">Every feature exists to protect investors and reward honest founders.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-white p-6 rounded-2xl border border-slate-100 hover:shadow-md transition-all duration-200">
                <div className="w-11 h-11 bg-blue-50 rounded-xl flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6 text-blue-700" />
                </div>
                <h3 className="font-bold text-slate-900 mb-2">{title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURED STARTUPS ── */}
      <section id="startups" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-12">
            <div>
              <h2 className="text-4xl font-extrabold text-slate-900">Featured Startups</h2>
              <p className="text-slate-500 mt-2">AI-verified, government-backed, milestone-locked startups seeking investment.</p>
            </div>
            <Link to="/register/investor" className="hidden sm:flex items-center gap-1 text-blue-700 font-semibold hover:gap-2 transition-all">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {startups.map(startup => {
              const progress = startup.total_funding_required
                ? Math.min(100, Math.round((startup.funding_raised_so_far / startup.total_funding_required) * 100)) : 0
              return (
                <div key={startup.id} className="bg-white rounded-2xl border border-slate-100 p-6 hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center text-white font-bold text-lg">
                        {startup.company_name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900">{startup.company_name}</h3>
                        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">{startup.industry}</span>
                      </div>
                    </div>
                    <div className={`flex items-center gap-1 text-sm font-bold px-2.5 py-1 rounded-full border ${
                      startup.trust_score >= 75 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      startup.trust_score >= 50 ? 'bg-amber-50 text-amber-700 border-amber-200' :
                      'bg-red-50 text-red-700 border-red-200'
                    }`}>
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {startup.trust_score}
                    </div>
                  </div>
                  <p className="text-sm text-slate-500 mb-4 line-clamp-2">{startup.business_description}</p>
                  <div className="mb-4">
                    <div className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>{startup.funding_raised_so_far.toFixed(4)} ETH raised</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                  <Link to="/register/investor" className="block text-center bg-blue-700 hover:bg-blue-800 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors">
                    Invest Now
                  </Link>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── CTA BANNER ── */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-4xl sm:text-5xl font-extrabold text-white mb-6">
            Ready to Invest with Confidence?
          </h2>
          <p className="text-xl text-blue-100 mb-10">
            Join the community of investors who trust Niveshya to protect their capital and verify every claim.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register/investor" className="flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-8 py-4 rounded-xl text-base transition-all shadow-lg">
              <Activity className="w-5 h-5" /> Start Investing Today
            </Link>
            <Link to="/register/startup" className="flex items-center justify-center gap-2 bg-white/10 backdrop-blur-sm hover:bg-white/20 border border-white/30 text-white font-bold px-8 py-4 rounded-xl text-base transition-all">
              <TrendingUp className="w-5 h-5" /> List Your Startup
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-slate-950 text-slate-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 bg-blue-700 rounded-lg flex items-center justify-center">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <span className="text-white font-bold text-lg">Niveshya</span>
            </div>
            <p className="text-sm text-center">India's first AI-powered milestone-based startup investment platform.</p>
            <p className="text-xs">© 2026 Niveshya. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

