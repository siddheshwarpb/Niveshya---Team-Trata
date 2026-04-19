import { useState, useEffect } from 'react'
import { Activity, TrendingDown, ArrowUp, ArrowDown, RefreshCw, ExternalLink, Link, ShieldCheck } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import { supabase } from '../../lib/supabase'
import { springApi } from '../../lib/api'
import { formatCurrency, formatRelativeTime } from '../../lib/utils'

const MOCK_TRANSACTIONS = [
  { id: 't1', type: 'deposit',  amount: 0.0001,  description: 'Investor investment — AgroMitra', startup_name: 'AgroMitra', created_at: new Date(Date.now() - 3600000).toISOString(), is_flagged: false },
  { id: 't2', type: 'release', amount: 0.001, description: 'Milestone 1 funds released — AgroMitra', startup_name: 'AgroMitra', created_at: new Date(Date.now() - 7200000).toISOString(), is_flagged: false },
  { id: 't3', type: 'deposit',  amount: 0.0005,  description: 'Investor investment — ShikshaBot', startup_name: 'ShikshaBot', created_at: new Date(Date.now() - 10800000).toISOString(), is_flagged: false },
  { id: 't4', type: 'deposit',  amount: 0.0001,  description: 'Investor investment — MediSahay', startup_name: 'MediSahay', created_at: new Date(Date.now() - 14400000).toISOString(), is_flagged: true },
  { id: 't5', type: 'refund',   amount: 0.0001,   description: 'Investor refund — milestone failed', startup_name: 'GreenDrive', created_at: new Date(Date.now() - 18000000).toISOString(), is_flagged: false },
]

export default function TransactionMonitor() {
  const [transactions, setTransactions] = useState(MOCK_TRANSACTIONS)
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState({ total_deposits: 0.05, total_releases: 0.01, total_refunds: 0.001 })
  const [blockchainTxs, setBlockchainTxs] = useState([])
  const [blockchainLoading, setBlockchainLoading] = useState(false)

  const reload = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('escrow_transactions')
      .select('*, startup_profiles(company_name)')
      .order('created_at', { ascending: false })
      .limit(50)
    if (data?.length) {
      setTransactions(data.map(t => ({
        ...t,
        startup_name: t.startup_profiles?.company_name
      })))
    }
    setLoading(false)
  }

  const reloadBlockchain = async () => {
    setBlockchainLoading(true)
    try {
      const { data } = await springApi.get('/transactions')
      setBlockchainTxs(data || [])
    } catch (e) {
      // Spring Boot may not be running — silently ignore
      console.warn('Spring Boot oracle not reachable:', e.message)
    } finally {
      setBlockchainLoading(false)
    }
  }

  useEffect(() => { reload(); reloadBlockchain() }, [])

  const filtered = filter === 'all' ? transactions : filter === 'flagged' ? transactions.filter(t => t.is_flagged) : transactions.filter(t => t.type === filter)

  const typeStyle = {
    deposit:  { icon: ArrowDown, bg: 'bg-emerald-50', text: 'text-emerald-700', amountColor: 'text-emerald-700', prefix: '+' },
    release:  { icon: ArrowUp,   bg: 'bg-blue-50',    text: 'text-blue-700',    amountColor: 'text-blue-700',    prefix: '→' },
    refund:   { icon: TrendingDown, bg: 'bg-amber-50', text: 'text-amber-700',  amountColor: 'text-amber-600',   prefix: '-' },
    default:  { icon: Activity,  bg: 'bg-slate-50',    text: 'text-slate-600',   amountColor: 'text-slate-700',   prefix: '' },
  }

  return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Transaction Monitor</h1>
            <p className="text-slate-500 mt-1">All platform-wide escrow movements in real time.</p>
          </div>
          <button onClick={reload} disabled={loading} className="btn-ghost text-sm gap-1.5">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: 'Total Deposits', value: formatCurrency(stats.total_deposits, 'ETH'), color: 'text-emerald-700', bg: 'bg-emerald-50' },
            { label: 'Total Released', value: formatCurrency(stats.total_releases, 'ETH'), color: 'text-blue-700',    bg: 'bg-blue-50' },
            { label: 'Total Refunded', value: formatCurrency(stats.total_refunds, 'ETH'),  color: 'text-amber-700',   bg: 'bg-amber-50' },
          ].map(({ label, value, color, bg }) => (
            <div key={label} className={`card ${bg} border-0`}>
              <p className={`text-xl font-extrabold ${color}`}>{value}</p>
              <p className="text-sm text-slate-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-5">
          {['all', 'deposit', 'release', 'refund', 'flagged'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`text-sm px-4 py-2 rounded-full font-medium capitalize transition-all ${
                filter === f
                  ? f === 'flagged' ? 'bg-red-600 text-white' : 'bg-blue-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
              }`}>
              {f}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  {['Transaction', 'Startup', 'Amount', 'Time', 'Status'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map(tx => {
                  const style = typeStyle[tx.type] || typeStyle.default
                  const Icon = style.icon
                  return (
                    <tr key={tx.id} className={`hover:bg-slate-50/60 transition-colors ${tx.is_flagged ? 'bg-red-50/30' : ''}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className={`w-7 h-7 rounded-lg ${style.bg} flex items-center justify-center flex-shrink-0`}>
                            <Icon className={`w-4 h-4 ${style.text}`} />
                          </div>
                          <span className="text-slate-700 text-xs truncate max-w-36">{tx.description}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{tx.startup_name || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`font-bold ${style.amountColor}`}>{style.prefix}{formatCurrency(tx.amount, 'ETH')}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">{formatRelativeTime(tx.created_at)}</td>
                      <td className="px-4 py-3">
                        {tx.is_flagged
                          ? <span className="text-xs font-medium bg-red-100 text-red-700 px-2 py-0.5 rounded-full">⚠ Flagged</span>
                          : <span className="text-xs font-medium bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">Clear</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="py-12 text-center text-slate-400">No transactions found.</div>
            )}
          </div>
        </div>

        {/* ── Blockchain On-Chain Transactions ─────────────────────────── */}
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Link className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">Blockchain Transactions (Sepolia)</h2>
            </div>
            <button onClick={reloadBlockchain} disabled={blockchainLoading} className="btn-ghost text-sm gap-1.5">
              <RefreshCw className={`w-4 h-4 ${blockchainLoading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>

          {blockchainTxs.length === 0 ? (
            <div className="card text-center py-10 text-slate-400">
              <p className="text-sm">No on-chain transactions yet, or Spring Boot oracle is not running.</p>
              <p className="text-xs mt-1 font-mono">http://localhost:8080/transactions</p>
            </div>
          ) : (
            <div className="card overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-100">
                    <tr>
                      {['Milestone ID', 'Startup', 'Amount (Wei)', 'Tx Hash', 'Status', 'Time'].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {blockchainTxs.map(tx => (
                      <tr key={tx.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-4 py-3 text-xs font-mono text-slate-500 max-w-28 truncate">{tx.milestoneId || '—'}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{tx.startupName || '—'}</td>
                        <td className="px-4 py-3 text-xs font-mono text-slate-700">{tx.amountWei || '—'}</td>
                        <td className="px-4 py-3">
                          {tx.txHash ? (
                            <a href={tx.explorerUrl} target="_blank" rel="noreferrer"
                              className="flex items-center gap-1 text-blue-600 hover:underline text-xs font-mono">
                              {tx.txHash.slice(0, 12)}… <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : <span className="text-slate-300 text-xs">pending</span>}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                            tx.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-700' :
                            tx.status === 'FAILED'    ? 'bg-red-100 text-red-700' :
                                                        'bg-amber-100 text-amber-700'
                          }`}>{tx.status}</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">{formatRelativeTime(tx.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
