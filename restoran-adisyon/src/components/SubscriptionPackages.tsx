import React, { useState, useEffect } from 'react';
import { CheckCircle, ChevronRight, Star } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { useAuthStore } from '../stores/authStore';

interface SubscriptionPackage {
  id: string;
  name: string;
  description: string;
  price: number;
  period: string;
  duration_days: number;
  max_tables: number;
  max_staff: number;
  features: string[];
  is_popular: boolean;
}

interface SubscriptionPackagesProps {
  onSelectPackage: (packageId: string) => void;
  selectedPackage: string;
}

export const SubscriptionPackages: React.FC<SubscriptionPackagesProps> = ({ 
  onSelectPackage,
  selectedPackage
}) => {
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [periodFilter, setPeriodFilter] = useState<string>('monthly');
  const { restaurant } = useAuthStore();

  // Paketleri yükle
  useEffect(() => {
    const loadPackages = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('subscription_packages')
          .select('*')
          .eq('period', periodFilter)
          .eq('is_active', true)
          .order('price', { ascending: true });

        if (error) throw error;
        
        if (data) {
          const formattedPackages = data.map(pkg => ({
            ...pkg,
            features: Array.isArray(pkg.features) ? pkg.features : []
          }));
          
          setPackages(formattedPackages);
          
          // İlk paketi seç (eğer seçili paket yoksa)
          if (!selectedPackage && formattedPackages.length > 0) {
            onSelectPackage(formattedPackages[0].id);
          }
        }
      } catch (error) {
        console.error('Paketler yüklenirken hata:', error);
      } finally {
        setLoading(false);
      }
    };

    loadPackages();
  }, [periodFilter, onSelectPackage, selectedPackage]);

  // Süre formatını güzelleştir
  const formatPeriod = (period: string): string => {
    switch (period) {
      case 'monthly': return 'Aylık';
      case 'quarterly': return '3 Aylık';
      case 'biannual': return '6 Aylık';
      case 'yearly': return 'Yıllık';
      default: return period;
    }
  };

  return (
    <div className="w-full">
      <div className="mb-6">
        <h3 className="text-xl font-bold text-white mb-4">Abonelik Paketleri</h3>
        
        {/* Dönem filtreleme butonları */}
        <div className="flex flex-wrap gap-2 mb-6">
          {['monthly', 'quarterly', 'biannual', 'yearly'].map((period) => (
            <button
              key={period}
              onClick={() => setPeriodFilter(period)}
              className={`px-4 py-2 rounded-lg transition-all ${
                periodFilter === period
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {formatPeriod(period)}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center p-8">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {packages.map((pkg) => (
              <motion.div
                key={pkg.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={`relative rounded-xl overflow-hidden ${
                  pkg.is_popular 
                    ? 'border-2 border-indigo-500 shadow-lg shadow-indigo-500/20' 
                    : 'border border-white/10'
                }`}
              >
                {pkg.is_popular && (
                  <div className="absolute top-0 right-0">
                    <div className="bg-indigo-500 text-white text-xs font-bold px-3 py-1 rounded-bl-lg flex items-center">
                      <Star size={12} className="mr-1" />
                      Popüler Paket
                    </div>
                  </div>
                )}
                
                <div 
                  className={`p-6 cursor-pointer transition-all ${
                    selectedPackage === pkg.id 
                      ? 'bg-gradient-to-br from-indigo-900/50 to-indigo-700/20' 
                      : 'bg-gradient-to-br from-slate-800/80 to-slate-900/80 hover:from-slate-800 hover:to-slate-800'
                  }`}
                  onClick={() => onSelectPackage(pkg.id)}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-white">{pkg.name}</h3>
                      <p className="text-sm text-slate-400">{pkg.description}</p>
                    </div>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      selectedPackage === pkg.id ? 'bg-indigo-500' : 'border border-white/30'
                    }`}>
                      {selectedPackage === pkg.id && <CheckCircle size={16} className="text-white" />}
                    </div>
                  </div>
                  
                  <div className="mb-6">
                    <div className="flex items-baseline">
                      <span className="text-3xl font-bold text-white">₺{pkg.price.toLocaleString('tr-TR')}</span>
                      <span className="text-slate-400 ml-1">/{formatPeriod(pkg.period).toLowerCase()}</span>
                    </div>
                  </div>
                  
                  <div className="space-y-2 mb-6">
                    <div className="flex items-center text-sm">
                      <div className="w-6 h-6 bg-indigo-600/30 rounded-full flex items-center justify-center mr-2">
                        <span className="text-white font-medium">{pkg.max_tables}</span>
                      </div>
                      <span className="text-slate-300">Masa</span>
                    </div>
                    
                    <div className="flex items-center text-sm">
                      <div className="w-6 h-6 bg-indigo-600/30 rounded-full flex items-center justify-center mr-2">
                        <span className="text-white font-medium">{pkg.max_staff}</span>
                      </div>
                      <span className="text-slate-300">Personel</span>
                    </div>
                  </div>
                  
                  <ul className="space-y-2">
                    {pkg.features.map((feature, index) => (
                      <li key={index} className="flex items-center text-sm">
                        <CheckCircle size={14} className="text-green-500 mr-2 flex-shrink-0" />
                        <span className="text-slate-300">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  
                  <button 
                    className={`w-full mt-6 py-2 rounded-lg flex items-center justify-center transition-colors ${
                      selectedPackage === pkg.id
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                        : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                    onClick={() => onSelectPackage(pkg.id)}
                  >
                    {selectedPackage === pkg.id ? 'Seçildi' : 'Seç'}
                    <ChevronRight size={16} className="ml-1" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};









