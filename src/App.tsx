import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import { Layout } from '@/components/layout'
import { ProtectedRoute } from '@/components/protectedRoute'
import { LoginPage } from '@/pages/loginPage'
import { RegisterPage } from '@/pages/registerPage'
import { ForgotPasswordPage } from '@/pages/forgotPasswordPage'
import { DashboardPage } from '@/pages/dashboardPage'
import { AdminPage } from '@/pages/adminPage'
import { AdminReviewPage } from '@/pages/adminReviewPage'
import { ProfilePage } from '@/pages/profilePage'
import { ReadPage } from '@/pages/readPage'
import { ReadStoryPage } from '@/pages/readStoryPage'
import { ResultsPage } from '@/pages/resultsPage'
import { VotePage } from '@/pages/votePage'
import { WritePage } from '@/pages/writePage'
import { SettingsPage } from '@/pages/settingsPage'
import { AdminRoute } from './components/adminRoute'
import { GuessPage } from './pages/guessPage'
import { RulesPage } from './pages/rulesPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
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
            <Route path="/admin/review/:id" element={<AdminReviewPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
