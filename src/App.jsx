import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { initializeAuth } from './store/slices/authSlice'

// Public pages
import LandingPage from './pages/public/LandingPage'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import StartupRegistration from './pages/auth/StartupRegistration'
import InvestorRegistration from './pages/auth/InvestorRegistration'

// Investor pages
import InvestorDashboard from './pages/investor/InvestorDashboard'
import ExploreStartups from './pages/investor/ExploreStartups'
import StartupDetail from './pages/investor/StartupDetail'
import Portfolio from './pages/investor/Portfolio'
import VotingScreen from './pages/investor/VotingScreen'

// Startup pages
import FounderDashboard from './pages/startup/FounderDashboard'
import ProofSubmission from './pages/startup/ProofSubmission'
import AIVerificationResult from './pages/startup/AIVerificationResult'

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard'
import StartupReview from './pages/admin/StartupReview'
import MilestoneReview from './pages/admin/MilestoneReview'
import FraudCaseManager from './pages/admin/FraudCaseManager'
import TransactionMonitor from './pages/admin/TransactionMonitor'

// Shared pages
import NotificationsPage from './pages/shared/NotificationsPage'

// Layout & Guards
import Navbar from './components/layout/Navbar'
import LoadingScreen from './components/common/LoadingScreen'

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, role, loading } = useSelector(s => s.auth)
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={`/${role}/dashboard`} replace />
  }
  return children
}

const PublicRoute = ({ children }) => {
  const { user, role, loading } = useSelector(s => s.auth)
  if (loading) return <LoadingScreen />
  if (user && role) return <Navigate to={`/${role}/dashboard`} replace />
  return children
}

export default function App() {
  const dispatch = useDispatch()

  useEffect(() => {
    dispatch(initializeAuth())
  }, [dispatch])

  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        <Route path="/register/startup" element={<PublicRoute><StartupRegistration /></PublicRoute>} />
        <Route path="/register/investor" element={<PublicRoute><InvestorRegistration /></PublicRoute>} />

        {/* Investor */}
        <Route path="/investor/dashboard" element={<ProtectedRoute allowedRoles={['investor']}><InvestorDashboard /></ProtectedRoute>} />
        <Route path="/investor/explore" element={<ProtectedRoute allowedRoles={['investor']}><ExploreStartups /></ProtectedRoute>} />
        <Route path="/investor/startup/:id" element={<ProtectedRoute allowedRoles={['investor', 'admin']}><StartupDetail /></ProtectedRoute>} />
        <Route path="/investor/portfolio" element={<ProtectedRoute allowedRoles={['investor']}><Portfolio /></ProtectedRoute>} />
        <Route path="/investor/vote/:milestoneId" element={<ProtectedRoute allowedRoles={['investor']}><VotingScreen /></ProtectedRoute>} />

        {/* Startup */}
        <Route path="/startup/dashboard" element={<ProtectedRoute allowedRoles={['startup']}><FounderDashboard /></ProtectedRoute>} />
        <Route path="/startup/submit-proof/:milestoneId" element={<ProtectedRoute allowedRoles={['startup']}><ProofSubmission /></ProtectedRoute>} />
        <Route path="/startup/verification/:submissionId" element={<ProtectedRoute allowedRoles={['startup', 'admin']}><AIVerificationResult /></ProtectedRoute>} />

        {/* Admin */}
        <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/review/:startupId" element={<ProtectedRoute allowedRoles={['admin']}><StartupReview /></ProtectedRoute>} />
        <Route path="/admin/milestone/:submissionId" element={<ProtectedRoute allowedRoles={['admin']}><MilestoneReview /></ProtectedRoute>} />
        <Route path="/admin/fraud/:caseId" element={<ProtectedRoute allowedRoles={['admin']}><FraudCaseManager /></ProtectedRoute>} />
        <Route path="/admin/transactions" element={<ProtectedRoute allowedRoles={['admin']}><TransactionMonitor /></ProtectedRoute>} />

        {/* Shared */}
        <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
