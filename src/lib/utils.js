// Utility functions shared across the app

export const formatCurrency = (amount, currency = 'INR') => {
  if (amount === null || amount === undefined) return currency === 'ETH' ? '0 ETH' : '₹0'
  
  if (currency === 'ETH') {
    return `${Number(amount).toFixed(4)} ETH`
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export const formatNumber = (num) => {
  if (num >= 10000000) return `${(num / 10000000).toFixed(1)}Cr`
  if (num >= 100000) return `${(num / 100000).toFixed(1)}L`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num?.toString() ?? '0'
}

export const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A'
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  })
}

export const formatRelativeTime = (dateStr) => {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days}d ago`
  return formatDate(dateStr)
}

export const getTrustScoreColor = (score) => {
  if (score >= 75) return { text: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', hex: '#10b981' }
  if (score >= 50) return { text: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', hex: '#f59e0b' }
  return { text: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', hex: '#ef4444' }
}

export const getMilestoneStatusStyle = (status) => {
  const styles = {
    upcoming:    { label: 'Upcoming',    classes: 'bg-slate-100 text-slate-600 border-slate-200' },
    in_progress: { label: 'In Progress', classes: 'bg-blue-50 text-blue-700 border-blue-200' },
    submitted:   { label: 'Submitted',   classes: 'bg-purple-50 text-purple-700 border-purple-200' },
    approved:    { label: 'Approved',    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    rejected:    { label: 'Rejected',    classes: 'bg-red-50 text-red-700 border-red-200' },
    failed:      { label: 'Failed',      classes: 'bg-red-50 text-red-700 border-red-200' },
  }
  return styles[status] || styles.upcoming
}

export const getFundingProgress = (raised, required) => {
  if (!required || required === 0) return 0
  return Math.min(100, Math.round((raised / required) * 100))
}

export const getDaysUntilDeadline = (deadline) => {
  if (!deadline) return null
  const diff = new Date(deadline).getTime() - Date.now()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

export const truncate = (str, len = 100) => {
  if (!str) return ''
  return str.length > len ? str.substring(0, len) + '...' : str
}

export const classNames = (...classes) => classes.filter(Boolean).join(' ')
