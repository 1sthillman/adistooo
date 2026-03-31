import React, { useState, useEffect } from 'react';
import { CreditCard, CheckCircle, X, Lock, BanknoteIcon } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import { toast } from 'sonner';
import { SubscriptionPackages } from './SubscriptionPackages';

interface SubscriptionPaymentModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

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

export const SubscriptionPaymentModal: React.FC<SubscriptionPaymentModalProps> = ({
  onClose,
  onSuccess
}) => {
  const [loading, setLoading] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<string>('monthly');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'bank_transfer'>('bank_transfer');
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [packageDetails, setPackageDetails] = useState<SubscriptionPackage | null>(null);
  
  // Banka havalesi için alanlar
  const [bankName, setBankName] = useState('');
  const [transferDate, setTransferDate] = useState('');
  const [transferReference, setTransferReference] = useState('');
  const [senderName, setSenderName] = useState('');
  const [senderNote, setSenderNote] = useState('');
  const { restaurant, user } = useAuthStore();

  // Seçili paketin detaylarını yükle
  useEffect(() => {
    const loadPackageDetails = async () => {
      if (!selectedPackage) return;
      
      try {
        const { data, error } = await supabase
          .from('subscription_packages')
          .select('*')
          .eq('id', selectedPackage)
          .single();
          
        if (error) throw error;
        
        if (data) {
          setPackageDetails({
            ...data,
            features: Array.isArray(data.features) ? data.features : []
          });
        }
      } catch (error) {
        console.error('Paket detayları yüklenirken hata:', error);
      }
    };
    
    loadPackageDetails();
  }, [selectedPackage]);

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    
    if (!matches) return v;
    
    const match = matches[0];
    const parts = [];
    
    for (let i = 0; i < match.length; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    
    return parts.length > 1 ? parts.join(' ') : value;
  };
  
  const formatExpiry = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    
    if (v.length >= 3) {
      return `${v.substring(0, 2)}/${v.substring(2, 4)}`;
    }
    
    return value;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!restaurant) {
      toast.error('Restoran bilgisi bulunamadı');
      return;
    }
    
    if (!packageDetails) {
      toast.error('Lütfen bir paket seçin');
      return;
    }
    
    setLoading(true);
    
    try {
      if (paymentMethod === 'card') {
        // Kart ile ödeme işlemi
        // Gerçek bir ödeme entegrasyonu burada olacak
        // Şimdilik sadece abonelik durumunu güncelliyoruz
        
        // Abonelik bitiş tarihini hesapla
        const now = new Date();
        const subscriptionEnd = new Date();
        
        // Paket süresine göre bitiş tarihini ayarla
        if (packageDetails.period === 'monthly') {
          subscriptionEnd.setDate(now.getDate() + 30); // 30 gün ekle
        } else if (packageDetails.period === 'quarterly') {
          subscriptionEnd.setDate(now.getDate() + 90); // 90 gün ekle
        } else if (packageDetails.period === 'biannual') {
          subscriptionEnd.setDate(now.getDate() + 180); // 180 gün ekle
        } else if (packageDetails.period === 'yearly') {
          subscriptionEnd.setDate(now.getDate() + 365); // 365 gün ekle
        }
        
        // Restoran bilgilerini güncelle
        const { error } = await supabase
          .from('restaurants')
          .update({
            subscription_status: 'active',
            subscription_end: subscriptionEnd.toISOString(),
            subscription_package_id: selectedPackage,
            max_tables: packageDetails.max_tables,
            updated_at: new Date().toISOString()
          })
          .eq('id', restaurant?.id);
        
        if (error) throw error;
        
        // Ödeme kaydı oluştur
        await supabase
          .from('payments')
          .insert({
            restaurant_id: restaurant?.id,
            amount: packageDetails.price,
            type: 'subscription',
            method: 'card',
            status: 'completed',
            package_id: selectedPackage
          });
        
        toast.success('Ödeme başarıyla tamamlandı!');
        
        // Başarılı ödeme sonrası callback
        onSuccess();
      } else {
        // Banka havalesi ile ödeme kaydı oluştur
        const { error } = await supabase
          .from('bank_transfer_payments')
          .insert({
            restaurant_id: restaurant?.id,
            restaurant_name: restaurant?.name || '',
            amount: packageDetails.price,
            package_id: selectedPackage,
            bank_name: bankName,
            transfer_date: transferDate,
            transfer_reference: transferReference,
            sender_name: senderName,
            sender_note: senderNote,
            status: 'pending',
            created_at: new Date().toISOString(),
            email: user?.email || restaurant?.email || ''
          });
        
        if (error) {
          console.error('Havale kaydı oluşturma hatası:', error);
          throw error;
        }
        
        toast.success('Havale bilgileriniz başarıyla kaydedildi. Ödemeniz onaylandıktan sonra aboneliğiniz aktifleştirilecektir.');
        onClose();
      }
    } catch (error) {
      console.error('Ödeme hatası:', error);
      toast.error('Ödeme işlemi sırasında bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start md:items-center justify-center p-4 overflow-y-auto py-8">
      <div className="w-full max-w-2xl bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl shadow-2xl border border-white/10 overflow-hidden my-4 md:my-0">
        <div className="flex justify-between items-center p-4 border-b border-white/10">
          <h2 className="text-xl font-bold text-white">Abonelik Satın Al</h2>
          <button 
            onClick={onClose}
            className="p-1 rounded-full hover:bg-white/10 transition-colors"
          >
            <X size={20} className="text-white/70" />
          </button>
        </div>
        
        <div className="p-6">
          {/* Ödeme paketleri */}
          <div className="mb-6" id="packages-section">
            {/* Yeni abonelik paketleri komponenti */}
            <SubscriptionPackages
              onSelectPackage={setSelectedPackage}
              selectedPackage={selectedPackage}
            />
          </div>
          
          {/* Ödeme yöntemi seçimi */}
          <div className="mb-6" id="payment-section">
            <h3 className="text-lg font-medium text-white mb-3">Ödeme Yöntemi</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div 
                className={`border rounded-lg p-4 cursor-pointer transition-all ${
                  paymentMethod === 'bank_transfer' 
                    ? 'border-blue-500 bg-blue-500/10' 
                    : 'border-white/10 hover:border-white/30'
                }`}
                onClick={() => setPaymentMethod('bank_transfer')}
              >
                <div className="flex items-center mb-2">
                  <BanknoteIcon size={20} className="text-green-400 mr-2" />
                  <h4 className="font-medium text-white">Banka Havalesi</h4>
                </div>
                <p className="text-sm text-slate-400">Havale yapın, onay sonrası aktifleştirelim</p>
              </div>
            </div>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            {paymentMethod === 'card' ? (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Kart Üzerindeki İsim
                  </label>
                  <input
                    type="text"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    placeholder="Ad Soyad"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Kart Numarası
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500 pl-10"
                      placeholder="1234 5678 9012 3456"
                      maxLength={19}
                      required
                    />
                    <CreditCard size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">
                      Son Kullanma Tarihi
                    </label>
                    <input
                      type="text"
                      value={expiry}
                      onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500"
                      placeholder="AA/YY"
                      maxLength={5}
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">
                      CVC
                    </label>
                    <input
                      type="text"
                      value={cvc}
                      onChange={(e) => setCvc(e.target.value.replace(/[^0-9]/g, ''))}
                      className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500"
                      placeholder="123"
                      maxLength={3}
                      required
                    />
                  </div>
                </div>
                
                <div className="flex items-center pt-2">
                  <Lock size={14} className="text-green-500 mr-2" />
                  <span className="text-xs text-slate-400">
                    Ödeme bilgileriniz güvenli bir şekilde işlenir
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 mb-4">
                  <h4 className="text-white font-medium mb-2">Banka Bilgileri</h4>
                  <div className="space-y-2 text-sm">
                    <p className="text-slate-300"><span className="font-medium">Banka:</span> AKBANK</p>
                    <p className="text-slate-300"><span className="font-medium">Hesap Sahibi:</span> SEDAT DAĞLI</p>
                    <p className="text-slate-300 flex items-center justify-between">
                      <span><span className="font-medium">IBAN:</span> <span className="text-white font-mono select-all">TR31 0004 6006 2888 8000 1387 08</span></span>
                      <button 
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText('TR31 0004 6006 2888 8000 1387 08');
                          toast.success('IBAN kopyalandı!', {
                            position: 'top-center',
                            duration: 2000,
                            style: { background: '#10b981', color: 'white' }
                          });
                        }}
                        className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded"
                      >
                        Kopyala
                      </button>
                    </p>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Havale Yapılan Banka
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    placeholder="Türkiye İş Bankası"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Havale Tarihi
                  </label>
                  <input
                    type="date"
                    value={transferDate}
                    onChange={(e) => setTransferDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">
                      Gönderen Ad Soyad
                    </label>
                    <input
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500"
                      placeholder="Ad Soyad"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">
                      Havale Referans No (Opsiyonel)
                    </label>
                    <input
                      type="text"
                      value={transferReference}
                      onChange={(e) => setTransferReference(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500"
                      placeholder="Referans/Dekont No"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Restoran Adı <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={senderNote}
                    onChange={(e) => setSenderNote(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    placeholder="Lütfen ödeme yaptığınız restoran adını yazınız..."
                    rows={2}
                    required
                  />
                </div>
              </>
            )}
             
            <button
              type="submit"
              className={`w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white rounded-lg font-medium flex items-center justify-center transition-all duration-200 ${
                loading ? 'opacity-70 cursor-not-allowed' : ''
              }`}
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                  İşleniyor...
                </span>
              ) : (
                <>
                  {paymentMethod === 'card' ? (
                    <>
                      <CreditCard size={18} className="mr-2" />
                      {packageDetails?.price ? packageDetails.price.toLocaleString('tr-TR') : '0'}₺ Öde
                    </>
                  ) : (
                    <>
                      <BanknoteIcon size={18} className="mr-2" />
                      Havale Bilgilerini Gönder
                    </>
                  )}
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};