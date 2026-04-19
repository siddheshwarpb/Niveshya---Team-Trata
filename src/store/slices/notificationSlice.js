import { createSlice } from '@reduxjs/toolkit'
import { supabase } from '../../lib/supabase'

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: {
    items: [],
    unreadCount: 0,
    loading: false,
  },
  reducers: {
    setNotifications(state, action) {
      state.items = action.payload
      state.unreadCount = action.payload.filter(n => !n.is_read).length
    },
    addNotification(state, action) {
      state.items.unshift(action.payload)
      if (!action.payload.is_read) state.unreadCount += 1
    },
    markRead(state, action) {
      const item = state.items.find(n => n.id === action.payload)
      if (item && !item.is_read) {
        item.is_read = true
        state.unreadCount = Math.max(0, state.unreadCount - 1)
      }
    },
    markAllRead(state) {
      state.items.forEach(n => { n.is_read = true })
      state.unreadCount = 0
    },
    setLoading(state, action) {
      state.loading = action.payload
    },
  },
})

export const { setNotifications, addNotification, markRead, markAllRead, setLoading } = notificationSlice.actions

export const fetchNotifications = (userId) => async (dispatch) => {
  dispatch(setLoading(true))
  const { data } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50)
  if (data) dispatch(setNotifications(data))
  dispatch(setLoading(false))
}

export default notificationSlice.reducer
