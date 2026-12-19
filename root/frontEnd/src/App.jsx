import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { NotificationProvider } from './contexts/NotificationContext'
import { ThemeProvider } from './contexts/ThemeContext'
import Login from './components/auth/Login'
import ResetPassword from './components/auth/ResetPassword'
import Register from './components/auth/Register'
import LandingPage from './components/landing/landingPage'
import Navbar from './components/common/Navbar'
import Sidebar from './components/common/Sidebar'
import LoadingSpinner from './components/common/LoadingSpinner'
import ErrorBoundary from './components/common/ErrorBoundary'
import AboutPage from './components/landing/pages/AboutPage'
import ServicesPage from './components/landing/pages/ServicesPage'
import FeaturesPage from './components/landing/pages/FeaturesPage'
import ContactPage from './components/landing/pages/ContactPage'
import DocumentationPage from './components/landing/pages/DocumentationPage'
import AdminDashboardMain from './components/admin/AdminDashboardMain'

// Retry dynamic imports cleanly if Vite re-optimized deps or a chunk is stale
const lazyWithRetry = (importer, key) =>
  React.lazy(async () => {
    const storageKey = `lazy_retry_${key}`
    try {
      const mod = await importer()
      sessionStorage.removeItem(storageKey)
      return mod
    } catch (error) {
      if (!sessionStorage.getItem(storageKey)) {
        sessionStorage.setItem(storageKey, '1')
        window.location.reload()
        return new Promise(() => {})
      }
      sessionStorage.removeItem(storageKey)
      throw error
    }
  })

// Lazy load components
const TripList = lazyWithRetry(() => import('./components/transport-manager/TripList'), 'TripList')
const TripForm = lazyWithRetry(() => import('./components/transport-manager/TripForm'), 'TripForm')
const DriverList = lazyWithRetry(() => import('./components/transport-manager/DriverList'), 'DriverList')
const DriverForm = lazyWithRetry(() => import('./components/transport-manager/DriverForm'), 'DriverForm')
const RequestList = lazyWithRetry(() => import('./components/transport-manager/RequestList'), 'RequestList')
const Reports = lazyWithRetry(() => import('./components/transport-manager/Reports'), 'Reports')
const DriverPerformance = lazyWithRetry(() => import('./components/transport-manager/DriverPerformance'), 'DriverPerformance')

const VehicleList = lazyWithRetry(() => import('./components/fleet-officer/VehicleList'), 'VehicleList')
const VehicleForm = lazyWithRetry(() => import('./components/fleet-officer/VehicleForm'), 'VehicleForm')
const FuelLogForm = lazyWithRetry(() => import('./components/fleet-officer/FuelLogForm'), 'FuelLogForm')
const MaintenanceForm = lazyWithRetry(() => import('./components/fleet-officer/MaintenanceForm'), 'MaintenanceForm')
const DocumentUpload = lazyWithRetry(() => import('./components/fleet-officer/DocumentUpload'), 'DocumentUpload')

const DriverTrips = lazyWithRetry(() => import('./components/driver/DriverTrips'), 'DriverTrips')
const IncidentForm = lazyWithRetry(() => import('./components/driver/IncidentForm'), 'IncidentForm')
const VehicleReport = lazyWithRetry(() => import('./components/driver/VehicleReport'), 'VehicleReport')

const StaffTrips = lazyWithRetry(() => import('./components/staff/StaffTrips'), 'StaffTrips')
const RequestForm = lazyWithRetry(() => import('./components/staff/RequestForm'), 'RequestForm')
const FeedbackForm = lazyWithRetry(() => import('./components/staff/FeedbackForm'), 'FeedbackForm')

const StudentTrips = lazyWithRetry(() => import('./components/student/StudentTrips'), 'StudentTrips')
const StudentFeedback = lazyWithRetry(() => import('./components/student/StudentFeedback'), 'StudentFeedback')

const GateSchedule = lazyWithRetry(() => import('./components/gate-guard/GateSchedule'), 'GateSchedule')

const AdminReports = lazyWithRetry(() => import('./components/admin/AdminReports'), 'AdminReports')
const AdminUsers = lazyWithRetry(() => import('./components/admin/AdminUsers'), 'AdminUsers')
const AdminAuditLog = lazyWithRetry(() => import('./components/admin/AdminAuditLog'), 'AdminAuditLog')

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, loading } = useAuth()
  
  if (loading) {
    return <LoadingSpinner />
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/" />
  }
  
  if (allowedRoles && !allowedRoles.includes(user?.role_name)) {
    return <Navigate to="/dashboard" />
  }
  
  return children
}

const AppLayout = ({ children }) => {
  const { isAuthenticated } = useAuth()
  
  if (!isAuthenticated) return children
  
  return (
    <div className="app-layout">
      <Navbar />
      <div className="main-container">
        <Sidebar />
        <main className="content">
          <ErrorBoundary>
            <React.Suspense fallback={<LoadingSpinner />}>
              {children}
            </React.Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}

const DashboardRouter = () => {
  const { user } = useAuth()
  const role = user?.role_name
  
  if (role === 'transport_manager') return <TripList />
  if (role === 'fleet_officer') return <VehicleList />
  if (role === 'driver') return <DriverTrips />
  if (role === 'staff' || role === 'department_head') return <StaffTrips />
  if (role === 'student') return <StudentTrips />
  if (role === 'gate_guard') return <GateSchedule />
  if (role === 'university_admin') return <AdminDashboardMain />
  return <TripList />
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Landing Page */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/services" element={<ServicesPage />} />
      <Route path="/features" element={<FeaturesPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/docs" element={<DocumentationPage />} />
      
      {/* Auth Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      
      {/* Protected Dashboard Routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <AppLayout>
            <DashboardRouter />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      {/* Transport Manager Routes */}
      <Route path="/trips" element={
        <ProtectedRoute allowedRoles={['transport_manager']}>
          <AppLayout>
            <TripList />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/trips/new" element={
        <ProtectedRoute allowedRoles={['transport_manager']}>
          <AppLayout>
            <TripForm />
          </AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/trips/:id/edit" element={
        <ProtectedRoute allowedRoles={['transport_manager']}>
          <AppLayout>
            <TripForm />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/drivers" element={
        <ProtectedRoute allowedRoles={['transport_manager']}>
          <AppLayout>
            <DriverList />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/drivers/new" element={
        <ProtectedRoute allowedRoles={['transport_manager']}>
          <AppLayout>
            <DriverForm />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/requests" element={
        <ProtectedRoute allowedRoles={['transport_manager']}>
          <AppLayout>
            <RequestList />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/reports" element={
        <ProtectedRoute allowedRoles={['transport_manager', 'university_admin']}>
          <AppLayout>
            <Reports />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      {/* Driver Performance Route */}
      <Route path="/driver-performance" element={
        <ProtectedRoute allowedRoles={['transport_manager']}>
          <AppLayout>
            <DriverPerformance />
          </AppLayout>
        </ProtectedRoute>
      } />
      {/* Fleet Officer Routes */}
      <Route path="/vehicles" element={
        <ProtectedRoute allowedRoles={['fleet_officer', 'transport_manager']}>
          <AppLayout>
            <VehicleList />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/vehicles/new" element={
        <ProtectedRoute allowedRoles={['fleet_officer']}>
          <AppLayout>
            <VehicleForm />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/fuel" element={
        <ProtectedRoute allowedRoles={['fleet_officer']}>
          <AppLayout>
            <FuelLogForm />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/maintenance" element={
        <ProtectedRoute allowedRoles={['fleet_officer']}>
          <AppLayout>
            <MaintenanceForm />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/documents" element={
        <ProtectedRoute allowedRoles={['fleet_officer', 'transport_manager']}>
          <AppLayout>
            <DocumentUpload />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      {/* Driver Routes */}
      <Route path="/my-trips" element={
        <ProtectedRoute allowedRoles={['driver']}>
          <AppLayout>
            <DriverTrips />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/incidents/new" element={
        <ProtectedRoute allowedRoles={['driver']}>
          <AppLayout>
            <IncidentForm />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/vehicle-report" element={
        <ProtectedRoute allowedRoles={['driver']}>
          <AppLayout>
            <VehicleReport />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      {/* Staff Routes */}
      <Route path="/schedule" element={
        <ProtectedRoute allowedRoles={['staff', 'department_head', 'student']}>
          <AppLayout>
            <StaffTrips />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/request-transport" element={
        <ProtectedRoute allowedRoles={['staff', 'department_head']}>
          <AppLayout>
            <RequestForm />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/feedback/new" element={
        <ProtectedRoute allowedRoles={['staff', 'department_head']}>
          <AppLayout>
            <FeedbackForm />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      {/* Student Routes */}
      <Route path="/student-schedule" element={
        <ProtectedRoute allowedRoles={['student']}>
          <AppLayout>
            <StudentTrips />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/student-feedback" element={
        <ProtectedRoute allowedRoles={['student']}>
          <AppLayout>
            <StudentFeedback />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      {/* Gate Guard Routes */}
      <Route path="/gate" element={
        <ProtectedRoute allowedRoles={['gate_guard']}>
          <AppLayout>
            <GateSchedule />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      {/* Admin Routes */}
      <Route path="/admin-dashboard" element={
        <ProtectedRoute allowedRoles={['university_admin']}>
          <AppLayout>
            <AdminDashboardMain />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/admin-audit-logs" element={
        <ProtectedRoute allowedRoles={['university_admin']}>
          <AppLayout>
            <AdminAuditLog />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/admin-reports" element={
        <ProtectedRoute allowedRoles={['university_admin']}>
          <AppLayout>
            <AdminReports />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/admin-users" element={
        <ProtectedRoute allowedRoles={['university_admin']}>
          <AppLayout>
            <AdminUsers />
          </AppLayout>
        </ProtectedRoute>
      } />
      
      {/* 404 Redirect */}
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}

function App() {
  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
      <Router>
        <ThemeProvider>
          <AuthProvider>
            <NotificationProvider>
              <AppRoutes />
            </NotificationProvider>
          </AuthProvider>
        </ThemeProvider>
      </Router>
    </GoogleOAuthProvider>
  )
}

export default App