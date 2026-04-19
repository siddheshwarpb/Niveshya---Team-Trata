import { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Bell, CheckCircle, AlertTriangle, Info, Check } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import { fetchNotifications, markRead, markAllRead } from '../../store/slices/notificationSlice'
import { supabase } from '../../lib/supabase'
import { formatRelativeTime } from '../../lib/utils'

const typeConfig = {
  startup_approved: { icon: CheckCircle, color: 'text-emerald-500', bg: 'bg-emerald-50' },
  funds_released:   { icon: CheckCircle, color: 'text-blue-500',    bg: 'bg-blue-50' },
  milestone_failed: { icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-50' },
  fraud_alert:      { icon: AlertTriangle, color: 'text-red-500',   bg: 'bg-red-50' },
  default:          { icon: Bell,         color: 'text-slate-500',  bg: 'bg-slate-50' },
}

export default function NotificationsPage() {
  const dispatch = useDispatch()
  const { user, profile } = useSelector(s => s.auth)
  const { items, loading } = useSelector(s => s.notifications)

  useEffect(() => {
    if (profile?.id) dispatch(fetchNotifications(profile.id))

    // Realtime subscription
    const channel = supabase.channel('notifications')
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'notifications',
        filter: `user_id=eq.${profile?.id}`
      }, (payload) => {
        dispatch(fetchNotifications(profile.id))
      }).subscribe()

    return () => supabase.removeChannel(channel)
  }, [profile, dispatch])

  const handleMarkRead = async (notifId) => {
    dispatch(markRead(notifId))
    await supabase.from('notifications').update({ is_read: true }).eq('id', notifId)
  }

  const handleMarkAllRead = async () => {
    dispatch(markAllRead())
    if (profile?.id) await supabase.from('notifications').update({ is_read: true }).eq('user_id', profile.id).eq('is_read', false)
  }

  const MOCK_NOTIFICATIONS = [
    { id: 'n1', type: 'startup_approved', title: 'Your startup is now live!', message: 'AgroMitra has been approved and is visible to all investors.', is_read: false, created_at: new Date(Date.now() - 3600000).toISOString() },
    { id: 'n2', type: 'funds_released', title: 'Milestone funds released 🎉', message: '₹1,00,000 has been released to your bank account for Phase 1 completion.', is_read: false, created_at: new Date(Date.now() - 86400000).toISOString() },
    { id: 'n3', type: 'default', title: 'New investor question', message: 'An investor asked: "How do you plan to scale to 10,000 farmers?"', is_read: true, created_at: new Date(Date.now() - 172800000).toISOString() },
  ]

  const notifications = items.length > 0 ? items : MOCK_NOTIFICATIONS

  return (
    <div className="min-h-screen bg-slate-50"><Navbar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
            <p className="text-slate-500 mt-1 text-sm">{notifications.filter(n => !n.is_read).length} unread</p>
          </div>
          {notifications.some(n => !n.is_read) && (
            <button onClick={handleMarkAllRead} className="btn-ghost text-sm gap-1.5">
              <Check className="w-4 h-4" /> Mark all read
            </button>
          )}
        </div>

        {loading && notifications.length === 0 ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-white rounded-2xl animate-pulse border border-slate-100" />)}</div>
        ) : notifications.length === 0 ? (
          <div className="card text-center py-16">
            <Bell className="w-10 h-10 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-400">No notifications yet.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map(n => {
              const conf = typeConfig[n.type] || typeConfig.default
              const Icon = conf.icon
              return (
                <div key={n.id}
                  onClick={() => !n.is_read && handleMarkRead(n.id)}
                  className={`card cursor-pointer hover:shadow-sm transition-all duration-150 ${!n.is_read ? 'border-blue-200 bg-blue-50/20' : ''}`}>
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-xl ${conf.bg} flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-5 h-5 ${conf.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm font-semibold ${!n.is_read ? 'text-slate-900' : 'text-slate-700'}`}>{n.title}</p>
                        {!n.is_read && <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5" />}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{n.message}</p>
                      <p className="text-xs text-slate-400 mt-1.5">{formatRelativeTime(n.created_at)}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
