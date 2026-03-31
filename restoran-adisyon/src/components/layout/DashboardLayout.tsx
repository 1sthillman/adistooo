import { useState, useCallback, memo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'

interface DashboardLayoutProps {
  children: React.ReactNode
}

// Performans için memoize edilmiş DashboardLayout
export const DashboardLayout = memo(function DashboardLayout({ children }: DashboardLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  
  // useCallback ile fonksiyonu memoize et
  const handleLogout = useCallback(async () => {
    await logout()
    navigate('/login')
  }, [logout, navigate])
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* Main content */}
      <div>
        <main>
          {children}
        </main>
      </div>
    </div>
  )
})

