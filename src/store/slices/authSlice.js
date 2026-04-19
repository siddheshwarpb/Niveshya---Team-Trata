import { createSlice } from '@reduxjs/toolkit'

const parseJwt = (token) => {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch (e) {
    return null;
  }
};

const initialState = {
  user: null,
  profile: null,
  role: null,
  token: null,
  loading: true,
  error: null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuth(state, action) {
      state.token = action.payload.token
      state.profile = action.payload.profile
      state.user = action.payload.profile
      state.role = action.payload.profile?.role.toLowerCase() ?? null
      state.loading = false
    },
    setLoading(state, action) {
      state.loading = action.payload
    },
    setError(state, action) {
      state.error = action.payload
      state.loading = false
    },
    logout(state) {
      state.user = null
      state.profile = null
      state.role = null
      state.token = null
      state.loading = false
      state.error = null
      localStorage.removeItem('token')
      localStorage.removeItem('profile')
    },
  },
})

export const { setAuth, setLoading, setError, logout } = authSlice.actions

export const initializeAuth = () => async (dispatch) => {
  try {
    dispatch(setLoading(true))
    const token = localStorage.getItem('token')
    const profileStr = localStorage.getItem('profile')

    if (token && profileStr) {
      const decoded = parseJwt(token)
      if (decoded && decoded.exp * 1000 > Date.now()) {
        dispatch(setAuth({ token, profile: JSON.parse(profileStr) }))
      } else {
        // Token expired
        dispatch(logout())
      }
    } else {
      dispatch(setLoading(false))
    }
  } catch (err) {
    dispatch(setError(err.message))
  }
}

export const signOut = () => async (dispatch) => {
  dispatch(logout())
}

export default authSlice.reducer
