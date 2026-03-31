# Restoran Adisyon Sistemi

Modern, mobil uyumlu ve profesyonel bir restoran adisyon sistemi.

## Özellikler

- **Çoklu Rol Desteği**: Admin, Garson, Mutfak, Kasiyer
- **Modern Arayüz**: Glassmorphism, animasyonlar, mobil uyumlu tasarım
- **Masa Yönetimi**: Masa durumları, kategoriler, masa taşıma
- **Sipariş Süreci**: Sipariş oluşturma, mutfak bildirimleri, servis takibi
- **Ödeme İşlemleri**: Nakit/kart ödeme, para üstü hesaplama
- **Raporlar**: Günlük ciro, en çok satan ürünler, en iyi garsonlar

## Teknolojiler

- **Frontend**: React + TypeScript, Vite
- **Stil**: TailwindCSS, Framer Motion
- **Durum Yönetimi**: Zustand
- **Backend**: Supabase (PostgreSQL, Auth, Storage, Realtime)
- **Bileşenler**: Özel UI bileşenleri, Lucide Icons

## Kurulum

### 1. Bağımlılıkları Yükle

```bash
npm install
```

### 2. Supabase Veritabanı Kurulumu

1. [Supabase Dashboard](https://app.supabase.com)'a giriş yapın
2. Yeni bir proje oluşturun
3. SQL Editor'e gidin
4. `supabase-setup.sql` dosyasındaki SQL kodlarını çalıştırın

### 3. Ortam Değişkenlerini Ayarla

`.env` dosyası oluşturun:

```
VITE_SUPABASE_URL=https://your-supabase-url.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Uygulamayı Başlat

```bash
npm run dev
```

## Veritabanı Şeması

- **restaurants**: Restoran bilgileri ve abonelik durumu
- **users**: Kullanıcılar (admin, garson, mutfak, kasiyer)
- **categories**: Ürün ve masa kategorileri
- **products**: Menü ürünleri
- **tables**: Masalar ve durumları
- **orders**: Siparişler
- **payments**: Ödemeler
- **daily_revenues**: Günlük ciro kayıtları

## RLS (Row Level Security)

Tüm tablolar için RLS aktiftir. Her restoran sadece kendi verilerini görebilir ve yönetebilir.

## Kullanım

1. Kayıt ol ve giriş yap
2. Otomatik oluşturulan 10 masa ile başla
3. Kategoriler ve ürünler ekle
4. Personel ekle (garson, mutfak, kasiyer)
5. Garson panelinden sipariş ver
6. Mutfak panelinden siparişleri hazırla
7. Kasiyer panelinden ödeme al

## Abonelik

- 7 günlük ücretsiz deneme süresi
- Deneme süresi sonunda ödeme gerekli
- 10 masadan fazlası için ödeme gerekli