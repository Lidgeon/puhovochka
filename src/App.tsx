import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import { Layout } from '@/components/layout'
import { ProtectedRoute } from '@/components/protectedRoute'
import { AdminRoute } from '@/components/adminRoute'

// Ленивые импорты страниц
const LoginPage = lazy(() => import('@/pages/loginPage').then((m) => ({ default: m.LoginPage })))
const RegisterPage = lazy(() =>
  import('@/pages/registerPage').then((m) => ({ default: m.RegisterPage }))
)
const ForgotPasswordPage = lazy(() =>
  import('@/pages/forgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
)
const DashboardPage = lazy(() =>
  import('@/pages/dashboardPage').then((m) => ({ default: m.DashboardPage }))
)
const AdminPage = lazy(() => import('@/pages/adminPage').then((m) => ({ default: m.AdminPage })))
const AdminReviewPage = lazy(() =>
  import('@/pages/adminReviewPage').then((m) => ({ default: m.AdminReviewPage }))
)
const ProfilePage = lazy(() =>
  import('@/pages/profilePage').then((m) => ({ default: m.ProfilePage }))
)
const ReadPage = lazy(() => import('@/pages/readPage').then((m) => ({ default: m.ReadPage })))
const ReadStoryPage = lazy(() =>
  import('@/pages/readStoryPage').then((m) => ({ default: m.ReadStoryPage }))
)
const ResultsPage = lazy(() =>
  import('@/pages/resultsPage').then((m) => ({ default: m.ResultsPage }))
)
const VotePage = lazy(() => import('@/pages/votePage').then((m) => ({ default: m.VotePage })))
const WritePage = lazy(() => import('@/pages/writePage').then((m) => ({ default: m.WritePage })))
const SettingsPage = lazy(() =>
  import('@/pages/settingsPage').then((m) => ({ default: m.SettingsPage }))
)
const GuessPage = lazy(() => import('@/pages/guessPage').then((m) => ({ default: m.GuessPage })))
const RulesPage = lazy(() => import('@/pages/rulesPage').then((m) => ({ default: m.RulesPage })))

// Универсальный фолбек при загрузке чанка
const PageFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center">
      <div className="animate-pulse text-muted-foreground mb-2">Загрузка...</div>
    </div>
  </div>
)

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route element={<Layout />}>
            {/* Публичные */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Защищённые */}
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/rules" element={<RulesPage />} />
              <Route path="/write" element={<WritePage />} />
              <Route path="/read" element={<ReadPage />} />
              <Route path="/read/:id" element={<ReadStoryPage />} />
              <Route path="/vote" element={<VotePage />} />
              <Route path="/guess" element={<GuessPage />} />
              <Route path="/results" element={<ResultsPage />} />
              <Route path="/settings" element={<SettingsPage />} />

              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/admin/review/:id" element={<AdminReviewPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
