// React import kaldırıldı
import { motion } from 'framer-motion'
import { AlertTriangle, Calendar, CreditCard } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'

// Animasyonlar
const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3 }
}

interface SubscriptionExpiredProps {
  onClose?: () => void
  showCloseButton?: boolean
}

export function SubscriptionExpired({ onClose, showCloseButton = false }: SubscriptionExpiredProps) {
  const { /* restaurant */ } = useAuthStore()
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <motion.div 
        {...fadeIn}
        className="w-full max-w-lg bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl overflow-hidden shadow-2xl border border-red-500/30"
      >
        <div className="p-1">
          <div className="bg-gradient-to-br from-red-600/20 to-red-800/20 rounded-xl p-6 text-center">
            <div className="mx-auto w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="text-red-500 w-8 h-8" />
            </div>
            
            <h2 className="text-2xl font-bold text-white mb-2">Deneme Süreniz Doldu</h2>
            <p className="text-slate-300 mb-6">
              Restoran adisyon sistemini kullanmaya devam etmek için lütfen aboneliğinizi yenileyin.
            </p>
            
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="flex-1 bg-slate-800/50 rounded-xl p-4 border border-white/5">
                <div className="flex items-center gap-3 mb-2">
                  <Calendar className="text-slate-400" />
                  <h3 className="font-medium text-white">Deneme Süresi</h3>
                </div>
                <p className="text-red-400">Sona Erdi</p>
              </div>
              
              <div className="flex-1 bg-slate-800/50 rounded-xl p-4 border border-white/5">
                <div className="flex items-center gap-3 mb-2">
                  <CreditCard className="text-slate-400" />
                  <h3 className="font-medium text-white">Ödeme Durumu</h3>
                </div>
                <p className="text-yellow-400">Ödeme Bekleniyor</p>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                className="flex-1 bg-gradient-to-r from-blue-600 to-blue-800 hover:from-blue-700 hover:to-blue-900 text-white font-medium py-3 px-6 rounded-xl transition-all duration-200 shadow-lg shadow-blue-900/30"
                onClick={() => window.open('https://restoran-adisyon.com/plans', '_blank')}
              >
                Abonelik Planlarını Gör
              </button>
              
              <button 
                className="flex-1 bg-gradient-to-r from-green-600 to-green-800 hover:from-green-700 hover:to-green-900 text-white font-medium py-3 px-6 rounded-xl transition-all duration-200 shadow-lg shadow-green-900/30"
                onClick={() => window.open('https://restoran-adisyon.com/payment', '_blank')}
              >
                Hemen Öde ve Devam Et
              </button>
            </div>
            
            {showCloseButton && (
              <button 
                className="mt-6 text-slate-400 hover:text-white text-sm underline"
                onClick={onClose}
              >
                Daha Sonra Hatırlat
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  )
}


