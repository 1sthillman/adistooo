# Ses Bildirimleri

Bu klasör uygulama içinde kullanılan ses bildirimlerini içerir.

## Ses Dosyalarının Yerleşimi

Aşağıdaki ses dosyalarını bu klasöre yerleştirerek uygulamada kullanabilirsiniz:

1. `new_order.mp3`: Yeni sipariş oluşturulduğunda çalınır
2. `order_ready.mp3`: Sipariş hazır olduğunda çalınır
3. `order_delivered.mp3`: Sipariş teslim alındığında çalınır
4. `order_served.mp3`: Sipariş servis edildiğinde çalınır
5. `table_transfer.mp3`: Masa transferi yapıldığında çalınır
6. `payment_received.mp3`: Ödeme alındığında çalınır
7. `default-notification.mp3`: Varsayılan bildirim sesi (yukarıdaki dosyalar bulunamadığında kullanılır)

## Ses Dosyası Özellikleri

- Önerilen format: MP3 (daha iyi tarayıcı uyumluluğu için)
- Önerilen süre: 1-3 saniye (uzun bildirim sesleri kullanıcıyı rahatsız edebilir)
- Boyut: 500KB'dan küçük olması önerilir (hızlı yükleme için)

## Dikkat Edilmesi Gerekenler

- Tarayıcıların otomatik ses çalma kısıtlamaları vardır. Bu nedenle sesler ilk kullanıcı etkileşiminden sonra çalınmaya başlar.
- Sesler, kullanıcı tercihleri veya cihaz ayarları nedeniyle bazı cihazlarda çalınmayabilir.
- Tüm kullanıcılar için erişilebilir bir deneyim için, sesli bildirimlerin yanında görsel bildirimlerin de kullanılması önerilir.