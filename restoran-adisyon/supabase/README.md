# Supabase Fonksiyonları

Bu klasör, Supabase veritabanında kullanılan fonksiyonları ve tetikleyicileri içerir.

## Fonksiyonlar

### update_order_status

Sipariş durumunu güncelleyen güvenli bir RPC fonksiyonu.

```sql
-- Kullanım örneği
SELECT update_order_status('sipariş-uuid', 'ready');
```

#### Parametreler:
- `order_id`: Güncellenecek siparişin UUID'si
- `new_status`: Yeni sipariş durumu ('pending', 'preparing', 'ready', 'delivered', 'served', 'paid')

#### Dönüş değeri:
- `BOOLEAN`: İşlem başarılıysa TRUE, değilse hata fırlatır

## Kurulum

Bu fonksiyonları Supabase veritabanınıza eklemek için:

1. Supabase yönetim panelinde "SQL Editor" bölümüne gidin
2. İlgili SQL dosyasını açın
3. SQL kodunu editöre kopyalayın ve çalıştırın

## Güvenlik

Bu fonksiyonlar `SECURITY DEFINER` olarak tanımlanmıştır, yani veritabanı sahibinin izinleriyle çalışırlar. Bu, kullanıcıların doğrudan tablolara erişmesine gerek kalmadan güvenli bir şekilde işlem yapmasını sağlar.

## Hata Yönetimi

Tüm fonksiyonlar, geçersiz parametreler veya bulunamayan kayıtlar için uygun hata mesajları döndürür. Bu hatalar, istemci tarafında yakalanıp kullanıcıya gösterilebilir.







