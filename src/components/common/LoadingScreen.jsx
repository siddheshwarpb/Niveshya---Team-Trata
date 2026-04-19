import { Shield, TrendingUp, Lock, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-800 to-blue-700 flex items-center justify-center">
      <div className="text-center animate-fade-in">
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center">
            <Shield className="w-7 h-7 text-white" />
          </div>
          <span className="text-white text-3xl font-bold">TrustSeed</span>
        </div>
        <div className="flex items-center justify-center gap-1.5">
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
        <p className="text-blue-200 mt-4 text-sm">Loading your dashboard...</p>
      </div>
    </div>
  )
}
