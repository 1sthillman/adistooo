# ADiSTOW Arka Plan ve Kilitli Ekran Bildirimleri Rehberi

## Genel Bakış

Bu rehber, ADiSTOW uygulamasında arka planda veya kilitli ekranda bildirim gösterme özelliğinin nasıl kullanılacağını açıklar. Bu özellik sayesinde, uygulama kapalıyken, arka planda çalışırken veya cihaz kilitliyken bile kullanıcılara önemli bildirimler gönderilebilir.

## İçindekiler

1. [Giriş](#giriş)
2. [Bildirim Türleri](#bildirim-türleri)
3. [Kurulum ve Entegrasyon](#kurulum-ve-entegrasyon)
4. [Kullanım Örnekleri](#kullanım-örnekleri)
5. [Sorun Giderme](#sorun-giderme)
6. [Cihaz Özel Ayarları](#cihaz-özel-ayarları)

## Giriş

Arka plan bildirimleri, uygulamanın aktif olarak kullanılmadığı durumlarda bile kullanıcılara önemli bilgileri iletmek için kullanılır. Bu bildirimler, cihazın bildirim çubuğunda görünür ve kullanıcı tarafından görüntülenebilir.

ADiSTOW uygulaması, şu durumlarda arka plan bildirimleri gösterebilir:

- Uygulama tamamen kapalıyken
- Uygulama arka planda çalışırken
- Cihaz kilitli durumdayken

## Bildirim Türleri

ADiSTOW uygulamasında aşağıdaki bildirim türleri bulunmaktadır:

| Bildirim Türü | Açıklama | Öncelik | Kanal |
|---------------|----------|---------|-------|
| new_order | Yeni sipariş bildirimi | Yüksek | Siparişler |
| order_ready | Sipariş hazır bildirimi | Yüksek | Siparişler |
| order_delivered | Sipariş teslim alındı bildirimi | Orta | Genel |
| order_served | Sipariş servis edildi bildirimi | Orta | Genel |
| table_transfer | Masa değiştirme bildirimi | Orta | Genel |
| payment_received | Ödeme alındı bildirimi | Orta | Ödemeler |
| waiter_call | Garson çağırma bildirimi | Yüksek | Garson |
| add_to_cart | Sepete ürün ekleme bildirimi | Düşük | Genel |

## Kurulum ve Entegrasyon

### 1. Ana Uygulama Başlatma Koduna Ekleme

`main.tsx` dosyasında aşağıdaki değişiklikleri yapın:

```typescript
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { Toaster } from 'sonner';
import NotificationSystem from './utils/notifications';
import BackgroundNotificationService from './utils/notifications/backgroundNotificationService';

// Mobile optimizasyon
import './utils/mobileOptimizations.css';

// Uygulama yüklenirken gerekli sistemleri başlat
async function initializeApp() {
  try {
    // Bildirim sistemini başlat - ilk sırada olmalı
    NotificationSystem.initialize();
    
    // Arka plan bildirimleri için servisi başlat
    await BackgroundNotificationService.initialize();

    // Diğer başlatma kodları...
  } catch (error) {
    console.error('Uygulama başlatılırken hata:', error);
  }
}

// Uygulamayı render etmeden önce başlatma
initializeApp();

// ReactDOM'u yükle
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
    <Toaster position="top-right" expand={true} richColors />
  </React.StrictMode>
);
```

### 2. Mevcut Bildirim Sistemine Entegrasyon

`notificationManager.ts` dosyasında, arka plan bildirimlerini etkinleştirmek için aşağıdaki değişiklikleri yapın:

```typescript
import BackgroundNotificationService from './backgroundNotificationService';

// Bildirim gönderme ana fonksiyonu
export async function sendNotification(
  type: NotificationType, 
  tableNumber?: number, 
  options: { 
    playSound?: boolean, 
    showToast?: boolean,
    forceSend?: boolean,
    broadcastToOthers?: boolean,
    showInBackground?: boolean
  } = {}
): Promise<boolean> {
  try {
    // Mevcut kod...
    
    // Arka planda bildirim göster (opsiyonel)
    const { showInBackground = true } = options;
    if (showInBackground) {
      BackgroundNotificationService.showNotification(type, tableNumber, {
        extraData: { source: 'notification_manager' }
      });
    }
    
    // Mevcut kod devamı...
  } catch (error) {
    console.error('Bildirim gönderme hatası:', error);
    return false;
  }
}
```

## Kullanım Örnekleri

### Örnek 1: Doğrudan Arka Plan Bildirimi Gönderme

```typescript
import BackgroundNotificationService from './utils/notifications/backgroundNotificationService';

// Yeni sipariş için bildirim gönder
BackgroundNotificationService.showNotification('new_order', 5, {
  extraData: {
    orderId: '12345',
    orderTotal: 159.97
  }
});
```

### Örnek 2: Garson Çağrısı Bildirimi

```typescript
import BackgroundNotificationService from './utils/notifications/backgroundNotificationService';

// Garson çağrısı için bildirim gönder (kalıcı bildirim)
BackgroundNotificationService.showNotification('waiter_call', 3, {
  forceBackground: true // Uygulama aktif olsa bile bildirim göster
});
```

## Sorun Giderme

### Bildirimler Gelmiyor

1. **İzinleri Kontrol Edin:** Uygulamanın bildirim gösterme izinlerinin açık olduğundan emin olun.
2. **Pil Optimizasyonunu Kontrol Edin:** Android cihazlarda, pil optimizasyonu uygulamanın arka planda çalışmasını engelleyebilir.
3. **Arka Plan Veri Kullanımını Kontrol Edin:** Mobil veri kullanıyorsanız, uygulamanın arka planda veri kullanımına izin verildiğinden emin olun.

### Bildirim Sesi Çalmıyor

1. **Ses Ayarlarını Kontrol Edin:** Cihazın ses ayarlarının açık olduğundan emin olun.
2. **Bildirim Kanalını Kontrol Edin:** Android cihazlarda, bildirim kanalının ses ayarlarını kontrol edin.

## Cihaz Özel Ayarları

### Android

Android cihazlarda, bildirimlerin düzgün çalışması için aşağıdaki ayarları yapmanız gerekebilir:

1. **Pil Optimizasyonu:**
   - Ayarlar > Pil > Pil Optimizasyonu
   - ADiSTOW uygulamasını bulun ve "Optimize etme" seçeneğini seçin

2. **Arka Planda Çalışma İzni:**
   - Ayarlar > Uygulamalar > ADiSTOW > Pil
   - "Arka planda çalışmasına izin ver" seçeneğini etkinleştirin

3. **Bildirim İzinleri:**
   - Ayarlar > Uygulamalar > ADiSTOW > Bildirimler
   - Tüm bildirim kanallarının açık olduğundan emin olun

### iOS

iOS cihazlarda, bildirimlerin düzgün çalışması için aşağıdaki ayarları yapmanız gerekebilir:

1. **Bildirim İzinleri:**
   - Ayarlar > Bildirimler > ADiSTOW
   - "Bildirimlere İzin Ver" seçeneğini etkinleştirin
   - "Kilit Ekranı", "Bildirim Merkezi" ve "Afişler" seçeneklerini etkinleştirin

2. **Arka Plan Yenileme:**
   - Ayarlar > Genel > Arka Plan Uygulama Yenileme
   - ADiSTOW uygulamasını etkinleştirin

3. **Odak Modu:**
   - Ayarlar > Odak
   - Etkin odak modlarında ADiSTOW uygulamasının bildirimlerine izin verildiğinden emin olun

---

Bu rehber, ADiSTOW uygulamasının arka plan ve kilitli ekran bildirimlerini kullanmak için gereken bilgileri içermektedir. Herhangi bir sorunla karşılaşırsanız, lütfen teknik destek ekibimizle iletişime geçin.












