import { useState, useEffect } from 'react'
import { Search, SlidersHorizontal, Star } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import StartupCard from '../../components/common/StartupCard'
import { springApi } from '../../lib/api'

const INDUSTRIES = ['All', 'AgriTech', 'EdTech', 'HealthTech', 'FinTech', 'CleanTech', 'FoodTech', 'LogisticsTech']

export default function ExploreStartups() {
  const [startups, setStartups] = useState([])
  const [filtered, setFiltered] = useState([])
  const [industry, setIndustry] = useState('All')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('trust_score')
  const [minScore, setMinScore] = useState(0)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const { data } = await springApi.get('/investor/startups')
        if (data?.length) {
          const mappedStartups = data.map(s => ({
            id: s.id,
            company_name: s.companyName,
            industry: 'Tech', // we don't have industry in JPA model yet, default to Tech 
            trust_score: s.trustScore || 50,
            funding_raised_so_far: 0,
            total_funding_required: parseInt(s.fundingGoalWei) / 1e18 || 0,
            team_size: 1,
            business_description: 'An early-stage verification startup.',
            status: s.verificationStatus || 'ACTIVE'
          }))
          setStartups(mappedStartups)
        }
      } catch (err) {
        console.error("Failed to load startups:", err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  useEffect(() => {
    let list = [...startups]
    if (industry !== 'All') list = list.filter(s => s.industry === industry)
    if (search.trim()) list = list.filter(s => s.company_name?.toLowerCase().includes(search.toLowerCase()) || s.business_description?.toLowerCase().includes(search.toLowerCase()))
    if (minScore > 0) list = list.filter(s => s.trust_score >= minScore)
    list.sort((a, b) => sortBy === 'trust_score' ? b.trust_score - a.trust_score : b.funding_raised_so_far - a.funding_raised_so_far)
    setFiltered(list)
  }, [startups, industry, search, sortBy, minScore])

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Explore Startups</h1>
          <p className="text-slate-500 mt-1">Browse AI-verified startups — every profile is government-backed and milestone-locked.</p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-100 p-4 mb-6 flex flex-wrap gap-4 items-center">
          <div className="relative flex-1 min-w-0 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input className="input-field pl-9 py-2 text-sm" placeholder="Search startups..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <SlidersHorizontal className="w-4 h-4 text-slate-400" />
            <select className="input-field py-2 text-sm w-auto" value={sortBy} onChange={e => setSortBy(e.target.value)}>
              <option value="trust_score">Sort: Trust Score</option>
              <option value="funding">Sort: Funding Progress</option>
            </select>
            <select className="input-field py-2 text-sm w-auto" value={minScore} onChange={e => setMinScore(Number(e.target.value))}>
              <option value={0}>Min Score: Any</option>
              <option value={50}>50+</option>
              <option value={70}>70+</option>
              <option value={80}>80+</option>
            </select>
          </div>
        </div>

        {/* Industry tabs */}
        <div className="flex gap-2 flex-wrap mb-6">
          {INDUSTRIES.map(ind => (
            <button key={ind} onClick={() => setIndustry(ind)}
              className={`text-sm px-4 py-2 rounded-full font-medium transition-all ${industry === ind ? 'bg-blue-700 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-300'}`}>
              {ind}
            </button>
          ))}
        </div>

        {/* Results */}
        <p className="text-sm text-slate-500 mb-4">{filtered.length} startup{filtered.length !== 1 ? 's' : ''} found</p>
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1,2,3,4,5,6].map(i => <div key={i} className="h-64 bg-white rounded-2xl animate-pulse border border-slate-100" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Star className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-400">No startups match your filters.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map(s => <StartupCard key={s.id} startup={s} />)}
          </div>
        )}
      </main>
    </div>
  )
}
