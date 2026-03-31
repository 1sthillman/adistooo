import { useEffect, Component, useState } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'
import { useSubscriptionCheck } from './hooks/useSubscriptionCheck'
import { SubscriptionExpiredOverlay } from './components/SubscriptionExpiredOverlay'
import { SubscriptionPaymentModal } from './components/SubscriptionPaymentModal'
import { Login } from './pages/Login'
import { AdminDashboard } from './pages/AdminDashboard'
import { WaiterPanel } from './pages/WaiterPanel'
import { KitchenPanel } from './pages/KitchenPanel'
import { CashierPanel } from './pages/CashierPanel'
import { Dashboard } from './pages/Dashboard'
import AdminLogin from './pages/admin/AdminLogin'
import BankTransferAdmin from './pages/admin/BankTransferAdmin'
import { Toaster } from 'sonner' // Sonner toast kütüphanesi
import { SplashAnimation } from './components/SplashAnimation'
import { Capacitor } from '@capacitor/core'
import { startNotificationCleanupService } from './utils/notificationCleaner'
import { preloadAudioFiles } from './utils/audioLoop'

// Error Boundary bileşeni
interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
          <h2 className="text-2xl font-bold text-red-600 mb-2">Uygulama bir hata ile karşılaştı</h2>
          <p className="text-gray-600 mb-4">Sorunu çözmek için uygulamayı yeniden başlatmanız gerekebilir.</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Sayfayı Yenile
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Yüklenme ekranı komponenti
const LoadingScreen = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
  </div>
)

// Korumalı route için wrapper komponenti
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, loading, user, isSubscriptionValid } = useAuthStore()
  const { isExpired } = useSubscriptionCheck()
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  
  if (loading) {
    return <LoadingScreen />
  }
  
  if (!isAuthenticated || !user) {
    console.log('Kullanıcı oturumu doğrulanamadı, giriş sayfasına yönlendiriliyor')
    return <Navigate to="/login" replace />
  }
  
  // Abonelik kontrolü
  if (isExpired) {
    return (
      <>
        <SubscriptionExpiredOverlay onPaymentClick={() => setShowPaymentModal(true)} />
        {showPaymentModal && (
          <SubscriptionPaymentModal 
            onClose={() => setShowPaymentModal(false)}
            onSuccess={() => window.location.reload()}
          />
        )}
        {children} {/* Arkada içeriği göster ama overlay ile kapat */}
      </>
    )
  }
  
  return (
    <ErrorBoundary>
      {children}
    </ErrorBoundary>
  )
}

// Sayfa bileşenleri
const AdminPage = () => <AdminDashboard />
const WaiterPage = () => <WaiterPanel />
const KitchenPage = () => <KitchenPanel />
const CashierPage = () => <CashierPanel />

function App() {
  const { checkSession, loading } = useAuthStore()
  const [showSplash, setShowSplash] = useState(Capacitor.isNativePlatform())
  
  // Sayfa yüklendiğinde oturum kontrolü ve bildirim temizleme servisini başlat
  useEffect(() => {
    checkSession()
    
    // Bildirim temizleme servisini başlat
    startNotificationCleanupService()
    
    // Ses dosyalarını önceden yükle
    preloadAudioFiles()
    
    console.log('Ses dosyaları önyükleme başlatıldı')
  }, [checkSession])
  
  // Splash animasyonu tamamlandığında çağrılacak
  const handleSplashComplete = () => {
    setShowSplash(false)
  }
  
  if (showSplash && Capacitor.isNativePlatform()) {
    return <SplashAnimation onComplete={handleSplashComplete} />
  }
  
  if (loading) {
    return <LoadingScreen />
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        {/* Sonner Toast sağlayıcısını ekleyelim */}
        <Toaster 
          position="top-right"
          expand={false}
          richColors
          closeButton
          toastOptions={{
            style: { 
              background: 'rgba(40, 40, 50, 0.9)', 
              color: '#fff',
              border: '1px solid rgba(255, 255, 255, 0.15)'
            },
          }}
        />
        
        <Routes>
          <Route path="/login" element={<Login />} />
          
          {/* Havale Yönetim Paneli Rotaları */}
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route path="/admin/bank-transfers" element={<BankTransferAdmin />} />
          
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <Navigate to="/dashboard" />
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <ErrorBoundary>
                  <Dashboard />
                </ErrorBoundary>
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute>
                <ErrorBoundary>
                  <AdminPage />
                </ErrorBoundary>
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/waiter" 
            element={
              <ProtectedRoute>
                <ErrorBoundary>
                  <WaiterPage />
                </ErrorBoundary>
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/kitchen" 
            element={
              <ProtectedRoute>
                <ErrorBoundary>
                  <KitchenPage />
                </ErrorBoundary>
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/cashier" 
            element={
              <ProtectedRoute>
                <ErrorBoundary>
                  <CashierPage />
                </ErrorBoundary>
              </ProtectedRoute>
            } 
          />
          
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  )
}

export default App