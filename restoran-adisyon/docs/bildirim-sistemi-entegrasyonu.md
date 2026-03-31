# Bildirim Sistemi Entegrasyon Rehberi

## Özet

Bu doküman, ADiSTOW uygulamasındaki bildirim sisteminin yeni optimizasyonlarını ve mükerrer bildirim sorunlarını çözümünü anlatır. Bu rehberi takip ederek sesli bildirimler, toast mesajları ve push bildirimleri doğru şekilde kullanabilirsiniz.

## İçindekiler

1. [Giriş](#giriş)
2. [Yeni Özellikler](#yeni-özellikler)
3. [Entegrasyon Adımları](#entegrasyon-adımları)
4. [Örnek Kullanımlar](#örnek-kullanımlar)
5. [Sık Sorulan Sorular](#sık-sorulan-sorular)
6. [Hata Çözümleri](#hata-çözümleri)

## Giriş

Önceki bildirim sistemi, bazı durumlarda aynı bildirimler için çift ses çalma ve ekran bildirimleri sorunlarına yol açabiliyordu. Yeni bildirim yönetimi sistemi, bu sorunları çözer ve performansı artırır.

Yeni sistem şu bileşenlerden oluşur:

- Merkezi bildirim yönetimi (`notificationManager.ts`)
- Supabase veritabanı entegrasyonu ve optimizasyonları
- Eski kodla uyumluluk katmanı (`backwardCompatibility.ts`)
- Ana modül (`index.ts`)

## Yeni Özellikler

1. **Mükerrer Bildirim Engelleme**
   - Aynı bildirim kısa süre içinde tekrar gönderilirse otomatik engellenir
   - Farklı cihazlarda tekrarlanmayı önleyen imza sistemi
   - Veritabanı tarafında mükerrer kontrol

2. **Performans İyileştirmeleri**
   - Ses dosyalarının önbelleklenmesi
   - Veritabanı indekslemesi
   - Otomatik temizleme rutinleri

3. **Birleştirilmiş API**
   - Tüm bildirim fonksiyonları tek bir modülde toplandı
   - Eski kod için tam uyumluluk sağlandı
   - Okunabilir ve bakımı kolay kod yapısı

## Entegrasyon Adımları

### 1. Uygulama Başlangıcında

Ana uygulamanızın başlangıç dosyasına (örn. `main.tsx` veya `App.tsx`) bildirim sistemini başlatın:

```tsx
import NotificationSystem from './utils/notifications';

function App() {
  // Uygulama başlatılırken bildirim sistemini başlat
  useEffect(() => {
    NotificationSystem.initialize();
  }, []);
  
  return (
    // ...
  );
}
```

### 2. Mevcut Kodlar İçin Değişiklikler

**Değiştirmeniz gereken importlar:**

```diff
- import { playNotificationSound } from './utils/audioNotifications';
+ import { playNotificationSound } from './utils/notifications';
```

veya

```diff
- import { playNotificationSound, showInAppNotification } from './utils/audioNotifications';
+ import { playNotificationSound, showInAppNotification } from './utils/notifications';
```

**NOT:** Eski `audioNotifications.ts` dosyasının mevcut fonksiyonları korunduğu için, kod değişikliği yapmadan import yolunu değiştirmek yeterlidir.

### 3. Yeni Bildirim Gönderme (Tavsiye Edilen Yöntem)

Yeni bildirim fonksiyonu daha esnektir:

```typescript
import { sendNotification } from './utils/notifications';

// Temel kullanım
await sendNotification('new_order', 5); // Masa 5 için yeni sipariş

// Gelişmiş kullanım
await sendNotification('waiter_call', 12, { 
  playSound: true,           // Ses çalsın mı?
  showToast: true,           // Ekranda toast gösterilsin mi?
  forceSend: false,          // Mükerrer kontrolünü atlasın mı?
  broadcastToOthers: true    // Diğer cihazlara gönderilsin mi?
});
```

## Örnek Kullanımlar

### CashierPanel İçin Örnek

```typescript
import { sendNotification } from '../utils/notifications';

// Ödeme alındı bildirimi
const processPayment = async () => {
  // ... ödeme işlemleri ...
  
  // Başarılı ödeme bildirimi
  await sendNotification('payment_received', selectedTable?.table_number);
  
  // ... diğer işlemler ...
}
```

### WaiterPanel İçin Örnek

```typescript
import { sendNotification } from '../utils/notifications';

// Sipariş servis edildi bildirimi
const markAsServed = async (tableId: string, tableNumber: number) => {
  // ... sipariş güncelleme işlemleri ...
  
  // Servis edildi bildirimi
  await sendNotification('order_served', tableNumber);
  
  // ... diğer işlemler ...
}
```

### KitchenPanel İçin Örnek

```typescript
import { sendNotification } from '../utils/notifications';

// Sipariş hazır bildirimi
const markOrderAsReady = async (orderId: string, tableNumber: number) => {
  // ... sipariş güncelleme işlemleri ...
  
  // Hazır bildirimi
  await sendNotification('order_ready', tableNumber);
  
  // ... diğer işlemler ...
}
```

## Sık Sorulan Sorular

### Eski kodlar çalışmaya devam edecek mi?

Evet, eski `audioNotifications.ts` dosyasına yapılan tüm çağrılar, yeni `notifications` modülü üzerinden yönlendirilecek ve çalışmaya devam edecektir.

### Bildirim seslerini nasıl devre dışı bırakabilirim?

```typescript
import { enableNotifications } from './utils/notifications';

// Bildirimleri kapat
enableNotifications(false);

// Bildirimleri aç
enableNotifications(true);
```

### Kullanıcı rolünü nasıl ayarlayabilirim?

```typescript
import { setUserRole } from './utils/notifications';

// Kullanıcı rolünü ayarla
setUserRole('waiter'); // 'admin', 'waiter', 'kitchen', 'cashier' olabilir
```

## Hata Çözümleri

### Bildirim Sesi Çalmıyor

1. Tarayıcıda ses izni olduğunu kontrol edin (URL çubuğunda kilit simgesi)
2. Ses dosyalarının (`/public/audio/`) doğru konumda olduğunu kontrol edin
3. Kullanıcı etkileşimi olmadan sesler çalınamaz, mutlaka bir kullanıcı etkileşimi sonrası çalın

### Çift Bildirim Alınıyor

1. `broadcastToOthers` parametresini `false` olarak ayarlayın
2. Aynı bildirim türü ve masa için çok hızlı ardışık çağrılardan kaçının
3. Veritabanı (Supabase) bağlantısını kontrol edin

### Toast Bildirimleri Görünmüyor

1. Sonner kütüphanesinin doğru yapılandırıldığını kontrol edin
2. `showToast` parametresini `true` olarak ayarlayın

---

## Güvenlik ve Performans Notları

1. Bildirimler için hassas veri kullanmayın
2. Çok sık bildirim göndermekten kaçının (kullanıcı deneyimi için)
3. Eski bildirimler 2 günden sonra otomatik temizlenir

---

Bu rehberle ilgili sorularınız veya geri bildirimleriniz için lütfen iletişime geçin.

**Son Güncelleme:** 2025-09-06












