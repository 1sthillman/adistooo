import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { CreditCard, Calendar, AlertCircle, CheckCircle, ArrowRight } from 'lucide-react';

interface SubscriptionExpiredOverlayProps {
  onPaymentClick: () => void;
}

export const SubscriptionExpiredOverlay: React.FC<SubscriptionExpiredOverlayProps> = ({ 
  onPaymentClick 
}) => {
  const navigate = useNavigate();
  const { restaurant } = useAuthStore();

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/95 backdrop-blur-sm flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-md md:max-w-lg bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl shadow-2xl border border-white/10 overflow-hidden">
        <div className="bg-red-500 p-4 text-white flex items-center justify-center">
          <AlertCircle className="mr-2" size={24} />
          <h2 className="text-xl font-bold">Abonelik Süresi Doldu</h2>
        </div>
        
        <div className="p-6 md:p-8">
          <div className="flex flex-col items-center text-center mb-6">
            <img 
              src="/logo.png" 
              alt="Restaurant Logo" 
              className="w-24 h-24 mb-4 rounded-full border-4 border-white/10"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://via.placeholder.com/100?text=Logo';
              }}
            />
            <h3 className="text-xl font-bold text-white">{restaurant?.name || 'Restaurant'}</h3>
            <p className="text-slate-400 mt-1">Abonelik süreniz sona erdi</p>
          </div>
          
          <div className="space-y-4 mb-8">
            <div className="bg-slate-700/50 rounded-lg p-4 flex items-start">
              <div className="bg-amber-500/20 p-2 rounded-full mr-3">
                <Calendar size={20} className="text-amber-500" />
              </div>
              <div>
                <h4 className="font-medium text-white">Deneme Süresi Sona Erdi</h4>
                <p className="text-sm text-slate-400">Sistemi kullanmaya devam etmek için abonelik satın almalısınız.</p>
              </div>
            </div>
            
            <div className="bg-slate-700/50 rounded-lg p-4">
              <h4 className="font-medium text-white mb-3">Abonelik Avantajları</h4>
              <ul className="space-y-2">
                {[
                  'Sınırsız masa ve kullanıcı',
                  'Gelişmiş raporlama özellikleri',
                  '7/24 teknik destek',
                  'Düzenli güncellemeler'
                ].map((item, index) => (
                  <li key={index} className="flex items-center text-sm">
                    <CheckCircle size={16} className="text-green-500 mr-2 flex-shrink-0" />
                    <span className="text-slate-300">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          
          <div className="space-y-3">
            <button
              onClick={onPaymentClick}
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white rounded-lg font-medium flex items-center justify-center transition-all duration-200"
            >
              <CreditCard size={18} className="mr-2" />
              Hemen Ödeme Yap
            </button>
            
            <button
              onClick={() => navigate('/login')}
              className="w-full py-3 px-4 bg-transparent border border-white/20 text-white hover:bg-white/5 rounded-lg font-medium flex items-center justify-center transition-all duration-200"
            >
              Çıkış Yap
              <ArrowRight size={16} className="ml-2" />
            </button>
          </div>
          
          <p className="text-xs text-center text-slate-500 mt-6">
            Sorularınız için lütfen <a href="mailto:adistoww@gmail.com" className="text-blue-400 hover:underline">adistoww@gmail.com</a> adresine e-posta gönderin.
          </p>
        </div>
      </div>
    </div>
  );
};
