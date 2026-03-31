# 🍽️ Restoran Adisyon Sistemi - Kullanıcı Kılavuzu

> **Müşteriler İçin Kapsamlı Kullanım Rehberi**

---

## 📋 İçindekiler

1. [Başlangıç](#1-başlangıç)
2. [Sisteme Giriş ve Kayıt](#2-sisteme-giriş-ve-kayıt)
3. [Ana Dashboard Kullanımı](#3-ana-dashboard-kullanımı)
4. [Admin Paneli Kılavuzu](#4-admin-paneli-kılavuzu)
5. [Garson Paneli Kılavuzu](#5-garson-paneli-kılavuzu)
6. [Mutfak Paneli Kılavuzu](#6-mutfak-paneli-kılavuzu)
7. [Kasa Paneli Kılavuzu](#7-kasa-paneli-kılavuzu)
8. [Özellik Detayları](#8-özellik-detayları)
9. [Sık Karşılaşılan Sorunlar](#9-sık-karşılaşılan-sorunlar)
10. [İpuçları ve Püf Noktaları](#10-ipuçları-ve-püf-noktaları)

---

## 1. Başlangıç

### 1.1 Sistem Gereksinimleri

Restoran Adisyon Sistemi'ni kullanabilmek için:

- ✅ İnternet bağlantısı olan bir cihaz
- ✅ Modern bir web tarayıcısı (Chrome, Firefox, Safari, Edge)
- ✅ Tablet veya bilgisayar (mobil telefon da kullanılabilir)
- ✅ Ekran çözünürlüğü: 1024x768 veya üzeri (tablet/telefon için optimize edilmiştir)

### 1.2 Uygulamaya Erişim

1. **Web Tarayıcısını Açın**
   - Chrome, Firefox, Safari veya Edge kullanabilirsiniz
   - Adres çubuğuna uygulama URL'sini girin

2. **İlk Açılış**
   ```
   ┌─────────────────────────────────────┐
   │   RESTORAN ADİSYON SİSTEMİ          │
   │                                     │
   │   [Giriş Yap]    [Kayıt Ol]        │
   └─────────────────────────────────────┘
   ```

3. **Giriş Sayfası**
   - Açılışta karşınıza giriş ekranı gelir
   - Mevcut hesabınız varsa "Giriş Yap" butonuna tıklayın
   - Yeni kullanıcıysanız "Kayıt Ol" butonuna tıklayın

---

## 2. Sisteme Giriş ve Kayıt

### 2.1 Yeni Restoran Kaydı

#### Adım 1: Kayıt Formunu Doldurun

Ekranda şu form görünecektir:

```
┌─────────────────────────────────────────┐
│         RESTORAN KAYDI OLUŞTUR          │
├─────────────────────────────────────────┤
│                                         │
│  📧 Email Adresi                        │
│  ┌───────────────────────────────────┐ │
│  │ örnek@restoran.com                │ │
│  └───────────────────────────────────┘ │
│                                         │
│  🔒 Şifre                              │
│  ┌───────────────────────────────────┐ │
│  │ ••••••••                          │ │
│  └───────────────────────────────────┘ │
│                                         │
│  🏢 Restoran Adı                       │
│  ┌───────────────────────────────────┐ │
│  │ Lezzet Durağı Restoran            │ │
│  └───────────────────────────────────┘ │
│                                         │
│  👤 Ad Soyad                           │
│  ┌───────────────────────────────────┐ │
│  │ Ahmet Yılmaz                      │ │
│  └───────────────────────────────────┘ │
│                                         │
│  📱 Telefon (Opsiyonel)                │
│  ┌───────────────────────────────────┐ │
│  │ 0555 123 45 67                    │ │
│  └───────────────────────────────────┘ │
│                                         │
│  ┌───────────────────────────────────┐ │
│  │      KAYIT OL                     │ │
│  └───────────────────────────────────┘ │
│                                         │
│  Zaten hesabınız var mı? [Giriş Yap]   │
└─────────────────────────────────────────┘
```

#### Adım 2: Bilgileri Girin

1. **Email Adresi**: Restoran için kullanacağınız email adresini girin
   - ⚠️ Bu email adresi ile sisteme giriş yapacaksınız
   - ⚠️ Geçerli bir email formatı olmalı (örnek: info@restoran.com)

2. **Şifre**: Güçlü bir şifre oluşturun
   - ✅ En az 6 karakter olmalı
   - ✅ Harf, rakam ve özel karakter kombinasyonu önerilir
   - ✅ Şifrenizi güvenli bir yerde saklayın

3. **Restoran Adı**: Restoranınızın adını girin
   - Örnek: "Lezzet Durağı Restoran"
   - Bu ad tüm sistemde görünecektir

4. **Ad Soyad**: Yönetici adınızı girin
   - Sistemde "Admin" olarak görüneceksiniz

5. **Telefon**: Opsiyonel, ancak önerilir
   - İletişim için kullanılabilir

#### Adım 3: Kayıt Ol Butonuna Tıklayın

```
┌─────────────────────────────────────┐
│  ✅ Kayıt işlemi tamamlanıyor...    │
│                                     │
│  [Yükleniyor...]                    │
└─────────────────────────────────────┘
```

**Kayıt sonrası otomatik olarak:**
- ✅ Restoranınız oluşturulur
- ✅ İlk 10 masa otomatik oluşturulur (Masa 1, Masa 2, ... Masa 10)
- ✅ 7 günlük deneme süreniz başlar
- ✅ Admin paneline yönlendirilirsiniz

---

### 2.2 Mevcut Hesapla Giriş

#### Adım 1: Giriş Ekranını Açın

```
┌─────────────────────────────────────────┐
│         SİSTEME GİRİŞ YAP               │
├─────────────────────────────────────────┤
│                                         │
│  👤 Rol Seçimi                          │
│  ┌───────────────────────────────────┐ │
│  │ ▼ Yönetici (Admin)                │ │
│  └───────────────────────────────────┘ │
│                                         │
│  📧 Email Adresi                        │
│  ┌───────────────────────────────────┐ │
│  │ örnek@restoran.com                │ │
│  └───────────────────────────────────┘ │
│                                         │
│  🔒 Şifre                              │
│  ┌───────────────────────────────────┐ │
│  │ ••••••••                          │ │
│  └───────────────────────────────────┘ │
│                                         │
│  ┌───────────────────────────────────┐ │
│  │      GİRİŞ YAP                    │ │
│  └───────────────────────────────────┘ │
│                                         │
│  Hesabınız yok mu? [Kayıt Ol]          │
└─────────────────────────────────────────┘
```

#### Adım 2: Rolünüzü Seçin

Sisteme giriş yaparken rol seçmeniz gerekir:

- **Yönetici (Admin)**: Tüm panellere erişim
- **Garson**: Sipariş alma ve masa yönetimi
- **Mutfak**: Sipariş hazırlama
- **Kasiyer**: Ödeme alma

**Önemli:** Her rol için ayrı email/şifre kombinasyonu kullanılır. Admin tarafından oluşturulan personel hesapları ile giriş yapılır.

#### Adım 3: Email ve Şifre Girin

1. Kayıt olurken kullandığınız email adresini girin
2. Şifrenizi girin
3. "Giriş Yap" butonuna tıklayın

#### Adım 4: Dashboard'a Yönlendirme

Başarılı giriş sonrası:
```
┌─────────────────────────────────────┐
│  ✅ Giriş başarılı!                 │
│                                     │
│  Ana sayfaya yönlendiriliyorsunuz...│
└─────────────────────────────────────┘
```

Otomatik olarak **Ana Dashboard**'a yönlendirilirsiniz.

---

### 2.3 Giriş Hataları ve Çözümleri

| Hata | Çözüm |
|------|-------|
| "Email adresi veya şifre hatalı" | Email ve şifrenizi kontrol edin, büyük/küçük harf duyarlı |
| "Bu email adresi zaten kullanılıyor" | Farklı bir email adresi deneyin veya "Giriş Yap" kullanın |
| "Şifre en az 6 karakter olmalıdır" | Şifrenizi en az 6 karakter yapın |
| "Geçerli bir email giriniz" | Email formatını kontrol edin (örnek@domain.com) |

---

## 3. Ana Dashboard Kullanımı

### 3.1 Dashboard'a Genel Bakış

Giriş yaptıktan sonra ana dashboard ekranı açılır:

```
┌─────────────────────────────────────────────────────────────┐
│  🏢 Lezzet Durağı Restoran                    👤 Ahmet Y.  │
│                                                             │
│  Hoş Geldiniz, Ahmet Yılmaz!                               │
│  Restoran yönetim paneline hoş geldiniz.                   │
│                                                             │
│  ┌──────────────────┐  ┌──────────────────┐              │
│  │ Abonelik: Deneme │  │ 5 gün kaldı      │              │
│  └──────────────────┘  └──────────────────┘              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  📊 GENEL BAKIŞ                                            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐    │
│  │ 🪑       │ │ 👥       │ │ ☕       │ │ ⏰       │    │
│  │ Masalar  │ │ Personel │ │ Ürünler │ │ Sipariş  │    │
│  │    15    │ │    8     │ │   45    │ │    3     │    │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘    │
│                                                             │
│  🚀 HIZLI ERİŞİM                                           │
│  ┌──────────────────┐ ┌──────────────────┐              │
│  │ ⚙️  Yönetici     │ │ 👨‍🍳 Garson       │              │
│  │    Paneli        │ │    Paneli        │              │
│  │                  │ │                  │              │
│  │ Personel, ürün,  │ │ Masa ve sipariş  │              │
│  │ masa ve rapor    │ │ yönetimi         │              │
│  └──────────────────┘ └──────────────────┘              │
│                                                             │
│  ┌──────────────────┐ ┌──────────────────┐              │
│  │ 🔥 Mutfak        │ │ 💰 Kasa          │              │
│  │    Paneli        │ │    Paneli        │              │
│  │                  │ │                  │              │
│  │ Sipariş          │ │ Ödeme ve hesap   │              │
│  │ hazırlama        │ │ işlemleri        │              │
│  └──────────────────┘ └──────────────────┘              │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Dashboard Öğeleri

#### Üst Kısım (Header)

- **Restoran Adı**: Sol üstte restoran adınız görünür
- **Kullanıcı Bilgisi**: Sağ üstte adınız ve profil ikonu
- **Çıkış Butonu**: Sağ üstte çıkış yapma butonu

#### İstatistik Kartları

Dashboard'da 4 ana istatistik kartı bulunur:

1. **Toplam Masa**: Restoranınızdaki toplam masa sayısı
   - Mavi renk
   - Masa ikonu

2. **Personel**: Aktif personel sayısı
   - Mor renk
   - Kullanıcı ikonu

3. **Ürünler**: Menüdeki toplam ürün sayısı
   - Turuncu renk
   - Kahve/ürün ikonu

4. **Aktif Siparişler**: Bekleyen siparişlerin sayısı
   - Yeşil renk
   - Saat ikonu

#### Hızlı Erişim Panelleri

Dashboard'da 4 ana panele hızlı erişim butonları vardır:

1. **Yönetici Paneli** (Mor gradient)
   - Personel yönetimi
   - Ürün yönetimi
   - Masa yönetimi
   - Raporlar

2. **Garson Paneli** (Mavi gradient)
   - Masa görünümü
   - Sipariş alma
   - Sipariş takibi

3. **Mutfak Paneli** (Turuncu gradient)
   - Sipariş listesi
   - Durum güncelleme
   - Bildirimler

4. **Kasa Paneli** (Yeşil gradient)
   - Ödeme alma
   - Hesap kesme
   - Günlük rapor

### 3.3 Dashboard Kullanımı

#### Panel Erişimi

1. İstediğiniz panel kartına tıklayın
2. O panele yönlendirilirsiniz
3. Geri dönmek için sol üstteki "Ana Sayfa" veya "Dashboard" linkine tıklayın

#### Abonelik Durumu

Dashboard'da abonelik durumunuz görüntülenir:

```
┌─────────────────────────────────────┐
│  📦 Abonelik Paketi: Deneme Süresi  │
│                                     │
│  Durum: ⏰ Deneme (5 gün kaldı)     │
│                                     │
│  Bitiş Tarihi: 15 Ocak 2025        │
│                                     │
│  [Paket Seç] [Ödeme Yap]           │
└─────────────────────────────────────┘
```

---

## 4. Admin Paneli Kılavuzu

### 4.1 Admin Paneline Giriş

#### Adım 1: Dashboard'dan Erişim

1. Ana Dashboard'da **"Yönetici Paneli"** kartına tıklayın
2. Veya üst menüden **"Admin"** linkine tıklayın

#### Adım 2: Admin Panel Görünümü

```
┌─────────────────────────────────────────────────────────────┐
│  YÖNETİM PANELİ                               👤 Ahmet Y.   │
├─────────────────────────────────────────────────────────────┤
│  [Personel] [Ürünler] [Masalar] [Raporlar]                │
│  ─────────────────                                         │
│                                                             │
│  👥 PERSONEL YÖNETİMİ                                      │
│  ┌─────────────────────────────────────────────────────┐  │
│  │  [+ Yeni Personel Ekle]                            │  │
│  ├─────────────────────────────────────────────────────┤  │
│  │  👤 Ahmet Yılmaz        📧 ahmet@restoran.com      │  │
│  │     🔵 Admin             ✅ Aktif                   │  │
│  │     [Düzenle] [Sil]                                 │  │
│  ├─────────────────────────────────────────────────────┤  │
│  │  👤 Ayşe Demir           📧 ayse@restoran.com       │  │
│  │     🟢 Garson             ✅ Aktif                   │  │
│  │     [Düzenle] [Sil]                                 │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 4.2 Personel Yönetimi

#### 4.2.1 Yeni Personel Ekleme

**Adım 1: "Yeni Personel Ekle" Butonuna Tıklayın**

Ekranda bir modal pencere açılacaktır:

```
┌─────────────────────────────────────┐
│  ✏️ YENİ PERSONEL EKLE          [X] │
├─────────────────────────────────────┤
│                                     │
│  Ad *                               │
│  ┌───────────────────────────────┐ │
│  │                               │ │
│  └───────────────────────────────┘ │
│                                     │
│  Soyad *                            │
│  ┌───────────────────────────────┐ │
│  │                               │ │
│  └───────────────────────────────┘ │
│                                     │
│  Email *                            │
│  ┌───────────────────────────────┐ │
│  │ personel@restoran.com         │ │
│  └───────────────────────────────┘ │
│                                     │
│  Telefon                            │
│  ┌───────────────────────────────┐ │
│  │ 0555 123 45 67                │ │
│  └───────────────────────────────┘ │
│                                     │
│  Rol *                              │
│  ┌───────────────────────────────┐ │
│  │ ▼ Garson                     │ │
│  │   - Admin                    │ │
│  │   - Garson                   │ │
│  │   - Mutfak                   │ │
│  │   - Kasiyer                  │ │
│  └───────────────────────────────┘ │
│                                     │
│  Şifre *                            │
│  ┌───────────────────────────────┐ │
│  │ ••••••••                      │ │
│  └───────────────────────────────┘ │
│                                     │
│  ┌───────────────────────────────┐ │
│  │        KAYDET                 │ │
│  └───────────────────────────────┘ │
│                                     │
│  ┌───────────────────────────────┐ │
│  │        İPTAL                  │ │
│  └───────────────────────────────┘ │
└─────────────────────────────────────┘
```

**Adım 2: Personel Bilgilerini Girin**

1. **Ad**: Personelin adını girin (zorunlu)
2. **Soyad**: Personelin soyadını girin (zorunlu)
3. **Email**: Personelin email adresini girin (zorunlu)
   - ⚠️ Bu email ile sisteme giriş yapacak
   - ⚠️ Her personel için farklı email olmalı

4. **Telefon**: Opsiyonel telefon numarası

5. **Rol**: Personelin rolünü seçin
   - **Admin**: Tüm panellere erişim
   - **Garson**: Sipariş alma ve masa yönetimi
   - **Mutfak**: Sipariş hazırlama
   - **Kasiyer**: Ödeme alma

6. **Şifre**: Personel için şifre belirleyin (zorunlu)
   - ✅ En az 6 karakter
   - ✅ Şifreyi personelle paylaşmayı unutmayın

**Adım 3: "Kaydet" Butonuna Tıklayın**

```
┌─────────────────────────────────────┐
│  ✅ Personel başarıyla eklendi!     │
└─────────────────────────────────────┘
```

Yeni personel listeye eklenir ve sisteme giriş yapabilir.

#### 4.2.2 Personel Düzenleme

1. Personel listesinde düzenlemek istediğiniz personelin yanındaki **"Düzenle"** butonuna tıklayın
2. Açılan formda bilgileri güncelleyin
3. **"Kaydet"** butonuna tıklayın

**Düzenlenebilir Bilgiler:**
- Ad Soyad
- Email
- Telefon
- Rol
- Şifre (değiştirilebilir)
- Aktif/Pasif durumu

#### 4.2.3 Personel Silme/Deaktif Etme

1. Personel listesinde silmek istediğiniz personelin yanındaki **"Sil"** butonuna tıklayın
2. Onay mesajı çıkacaktır:

```
┌─────────────────────────────────────┐
│  ⚠️ Personel Silinecek              │
│                                     │
│  Bu işlem geri alınamaz.            │
│  Personeli silmek istediğinizden    │
│  emin misiniz?                      │
│                                     │
│  [İptal]  [Sil]                     │
└─────────────────────────────────────┘
```

3. Onaylarsanız personel silinir

**Önemli:** Personel silindikten sonra o kişi sisteme giriş yapamaz.

---

### 4.3 Ürün Yönetimi

#### 4.3.1 Ürün Yönetimi Sekmesine Geçiş

1. Admin panelinde **"Ürünler"** sekmesine tıklayın

#### 4.3.2 Ürün Listesi Görünümü

```
┌─────────────────────────────────────────────────────────────┐
│  ☕ ÜRÜN YÖNETİMİ                                           │
├─────────────────────────────────────────────────────────────┤
│  [+ Yeni Ürün Ekle]                                        │
│                                                             │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐      │
│  │  🍝          │ │  🥩          │ │  🍕          │      │
│  │  Spaghetti   │ │  İskender    │ │  Pizza       │      │
│  │              │ │              │ │              │      │
│  │  ₺45.00      │ │  ₺75.00      │ │  ₺60.00      │      │
│  │              │ │              │ │              │      │
│  │  ✅ Mevcut   │ │  ✅ Mevcut   │ │  ❌ Yok      │      │
│  │  [Düzenle]   │ │  [Düzenle]   │ │  [Düzenle]   │      │
│  └──────────────┘ └──────────────┘ └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

#### 4.3.3 Yeni Ürün Ekleme

**Adım 1: "Yeni Ürün Ekle" Butonuna Tıklayın**

```
┌─────────────────────────────────────┐
│  ✏️ YENİ ÜRÜN EKLE             [X]  │
├─────────────────────────────────────┤
│                                     │
│  Ürün Adı *                         │
│  ┌───────────────────────────────┐ │
│  │ Spaghetti Carbonara           │ │
│  └───────────────────────────────┘ │
│                                     │
│  Kategori *                         │
│  ┌───────────────────────────────┐ │
│  │ ▼ Ana Yemek                  │ │
│  │   - Ana Yemek                │ │
│  │   - İçecek                   │ │
│  │   - Tatlı                    │ │
│  └───────────────────────────────┘ │
│                                     │
│  Açıklama                           │
│  ┌───────────────────────────────┐ │
│  │ Kremalı makarna sosu ile...   │ │
│  │                               │ │
│  └───────────────────────────────┘ │
│                                     │
│  Fiyat *                            │
│  ┌───────────────────────────────┐ │
│  │ 45.00                         │ │
│  └───────────────────────────────┘ │
│                                     │
│  Görsel URL (Opsiyonel)             │
│  ┌───────────────────────────────┐ │
│  │ https://...                   │ │
│  └───────────────────────────────┘ │
│                                     │
│  ☑ Ürün mevcut                     │
│                                     │
│  ┌───────────────────────────────┐ │
│  │        KAYDET                 │ │
│  └───────────────────────────────┘ │
└─────────────────────────────────────┘
```

**Adım 2: Ürün Bilgilerini Girin**

1. **Ürün Adı**: Ürünün adını girin (zorunlu)
   - Örnek: "Spaghetti Carbonara", "İskender", "Pizza Margherita"

2. **Kategori**: Ürünü bir kategoriye atayın (zorunlu)
   - Eğer kategori yoksa önce kategori oluşturmalısınız

3. **Açıklama**: Ürün hakkında açıklama yazın (opsiyonel)
   - Malzemeler, özellikler vb.

4. **Fiyat**: Ürün fiyatını girin (zorunlu)
   - Sadece sayı girin (örn: 45.00)
   - Sistem otomatik olarak "₺" sembolünü ekler

5. **Görsel URL**: Ürün görseli için URL (opsiyonel)
   - Görsel yükleme özelliği eklenebilir

6. **Ürün Mevcut**: Checkbox ile ürünün mevcut olup olmadığını belirleyin
   - ✅ İşaretli: Ürün menüde görünür
   - ❌ İşaretsiz: Ürün menüde görünmez (tükendi)

**Adım 3: "Kaydet" Butonuna Tıklayın**

Ürün listeye eklenir ve garson panelinde görünür hale gelir.

#### 4.3.4 Ürün Düzenleme

1. Ürün kartında **"Düzenle"** butonuna tıklayın
2. Açılan formda bilgileri güncelleyin
3. Özellikle **fiyat** ve **mevcut durum** güncellemelerini sık yapabilirsiniz
4. **"Kaydet"** butonuna tıklayın

#### 4.3.5 Ürün Kategorileri Oluşturma

Kategori yönetimi için:

1. **"Kategoriler"** sekmesine gidin veya ürün eklerken kategori oluşturun
2. **"+ Yeni Kategori"** butonuna tıklayın

```
┌─────────────────────────────────────┐
│  ✏️ YENİ KATEGORİ EKLE         [X]  │
├─────────────────────────────────────┤
│                                     │
│  Kategori Adı *                     │
│  ┌───────────────────────────────┐ │
│  │ Ana Yemek                     │ │
│  └───────────────────────────────┘ │
│                                     │
│  Renk Kodu                          │
│  ┌───────────────────────────────┐ │
│  │ #8B5CF6                       │ │
│  └───────────────────────────────┘ │
│                                     │
│  ┌───────────────────────────────┐ │
│  │        KAYDET                 │ │
│  └───────────────────────────────┘ │
└─────────────────────────────────────┘
```

3. Kategori adını girin
4. İsteğe bağlı renk kodu ekleyin (masa kategorilerinde kullanılır)
5. **"Kaydet"** butonuna tıklayın

---

### 4.4 Masa Yönetimi

#### 4.4.1 Masa Yönetimi Sekmesine Geçiş

1. Admin panelinde **"Masalar"** sekmesine tıklayın

#### 4.4.2 Masa Listesi Görünümü

```
┌─────────────────────────────────────────────────────────────┐
│  🪑 MASA YÖNETİMİ                                           │
├─────────────────────────────────────────────────────────────┤
│  [+ Yeni Masa Ekle]                                        │
│                                                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐    │
│  │ 🪑 Masa 1│ │ 🪑 Masa 2│ │ 🪑 Masa 3│ │ 🪑 Masa 4│    │
│  │          │ │          │ │          │ │          │    │
│  │ Ana Kat  │ │ Ana Kat  │ │ Bahçe    │ │ VIP      │    │
│  │          │ │          │ │          │ │          │    │
│  │ 🔵 Boş   │ │ 🟣 Dolu  │ │ 🟢 Hazır │ │ 🔵 Boş   │    │
│  │          │ │          │ │          │ │          │    │
│  │ [Düzenle]│ │ [Düzenle]│ │ [Düzenle]│ │ [Düzenle]│    │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘    │
└─────────────────────────────────────────────────────────────┘
```

#### 4.4.3 Yeni Masa Ekleme

**Adım 1: "Yeni Masa Ekle" Butonuna Tıklayın**

```
┌─────────────────────────────────────┐
│  ✏️ YENİ MASA EKLE             [X]  │
├─────────────────────────────────────┤
│                                     │
│  Masa Numarası *                    │
│  ┌───────────────────────────────┐ │
│  │ 11                            │ │
│  └───────────────────────────────┘ │
│                                     │
│  Masa Adı                           │
│  ┌───────────────────────────────┐ │
│  │ Masa 11                       │ │
│  └───────────────────────────────┘ │
│                                     │
│  Masa Kategorisi                    │
│  ┌───────────────────────────────┐ │
│  │ ▼ Ana Kat                    │ │
│  │   - Ana Kat                  │ │
│  │   - Bahçe                    │ │
│  │   - VIP                      │ │
│  └───────────────────────────────┘ │
│                                     │
│  ┌───────────────────────────────┐ │
│  │        KAYDET                 │ │
│  └───────────────────────────────┘ │
└─────────────────────────────────────┘
```

**Adım 2: Masa Bilgilerini Girin**

1. **Masa Numarası**: Masaya numara verin (zorunlu)
   - Örnek: 11, 12, 13...
   - Her masa için benzersiz numara olmalı

2. **Masa Adı**: Masa için özel isim (opsiyonel)
   - Örnek: "Masa 11", "Köşe Masa", "Pencere Yanı"
   - Boş bırakılırsa "Masa [numara]" otomatik olur

3. **Masa Kategorisi**: Masayı bir kategoriye atayın (opsiyonel)
   - Ana Kat, Bahçe, VIP vb.
   - Kategorilere göre filtreleme yapılabilir

**Adım 3: "Kaydet" Butonuna Tıklayın**

Yeni masa garson panelinde görünür hale gelir.

#### 4.4.4 Toplu Masa Oluşturma

Çok sayıda masa eklemek için:

1. Masa ekleme formunu açın
2. Her masa için ayrı ayrı formu doldurup kaydedin
3. Veya sistemin otomatik oluşturduğu ilk 10 masayı kullanın

**İpucu:** Kayıt olurken otomatik 10 masa oluşturulur. İhtiyaç duyarsanız yeni masalar ekleyebilirsiniz.

---

### 4.5 Raporlar

#### 4.5.1 Raporlar Sekmesine Geçiş

1. Admin panelinde **"Raporlar"** sekmesine tıklayın

#### 4.5.2 Rapor Görünümü

```
┌─────────────────────────────────────────────────────────────┐
│  📊 RAPORLAR                                                │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  📅 Tarih Seçimi                                            │
│  ┌──────────────────┐  ┌──────────────────┐              │
│  │ Başlangıç:      │  │ Bitiş:          │              │
│  │ [01.01.2025 ▼]  │  │ [31.01.2025 ▼]  │              │
│  └──────────────────┘  └──────────────────┘              │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │  💰 GÜNLÜK CİRO RAPORU                             │  │
│  ├─────────────────────────────────────────────────────┤  │
│  │  Toplam Ciro: ₺12,450.00                           │  │
│  │  Sipariş Sayısı: 156                               │  │
│  │  Ortalama Sipariş: ₺79.81                          │  │
│  │                                                     │  │
│  │  📈 Grafik Görünümü                                │  │
│  │  [━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━]     │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │  🏆 EN ÇOK SATAN ÜRÜNLER                           │  │
│  ├─────────────────────────────────────────────────────┤  │
│  │  1. İskender         - 45 adet  - ₺3,375.00        │  │
│  │  2. Pizza Margherita - 38 adet  - ₺2,280.00        │  │
│  │  3. Lahmacun         - 32 adet  - ₺1,280.00        │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  [📥 CSV İndir]  [📄 PDF İndir]                           │
└─────────────────────────────────────────────────────────────┘
```

#### 4.5.3 Rapor Türleri

1. **Günlük Ciro Raporu**
   - Toplam gelir
   - Sipariş sayısı
   - Ortalama sipariş tutarı
   - Tarih bazlı filtreleme

2. **Ürün Performans Raporu**
   - En çok satılan ürünler
   - Ürün bazlı gelir
   - Adet bazlı sıralama

3. **Personel Performans Raporu**
   - En çok sipariş alan garson
   - Garson bazlı ciro
   - Performans grafikleri

4. **Masa Kullanım Raporu**
   - Masa bazlı ciro
   - En çok kullanılan masalar
   - Dönüş hızı

#### 4.5.4 Rapor Filtreleme

1. **Tarih Aralığı Seçimi**
   - Başlangıç tarihi seçin
   - Bitiş tarihi seçin
   - Otomatik olarak o tarih aralığındaki veriler gösterilir

2. **Rapor Güncelleme**
   - Tarih değiştirdiğinizde rapor otomatik güncellenir
   - Grafikler ve tablolar yenilenir

#### 4.5.5 Rapor İndirme

1. **CSV İndirme**
   - **"CSV İndir"** butonuna tıklayın
   - Excel'de açılabilir format indirilir

2. **PDF İndirme** (Planlı)
   - Yakında PDF formatında indirme özelliği eklenecek

---

## 5. Garson Paneli Kılavuzu

### 5.1 Garson Paneline Giriş

#### Adım 1: Dashboard'dan Erişim

1. Ana Dashboard'da **"Garson Paneli"** kartına tıklayın
2. Veya üst menüden **"Garson"** linkine tıklayın

#### Adım 2: Garson Panel Görünümü

```
┌─────────────────────────────────────────────────────────────┐
│  👨‍🍳 GARSON PANELİ                           👤 Ayşe Demir   │
├─────────────────────────────────────────────────────────────┤
│  [Masalar] [Siparişlerim] [Ürünler] [Profil]              │
│  ─────────────────                                         │
│                                                             │
│  🔍 Arama: [________________]  📂 Kategori: [Tümü ▼]      │
│                                                             │
│  🪑 MASALAR                                                │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐    │
│  │ Masa 1   │ │ Masa 2   │ │ Masa 3   │ │ Masa 4   │    │
│  │          │ │          │ │          │ │          │    │
│  │ 🔵 Boş   │ │ 🟣 Dolu  │ │ 🟢 Hazır │ │ 🟠 Servis │    │
│  │          │ │          │ │          │ │          │    │
│  │          │ │ Sipariş  │ │ Sipariş  │ │ Sipariş  │    │
│  │          │ │ Var      │ │ Hazır    │ │ Edildi   │    │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### 5.2 Masa Görünümü

#### Masa Durumları

Garson panelinde masalar renk kodlu görünür:

- **🔵 Mavi (Boş)**: Masa kullanıma hazır, sipariş alınabilir
- **🟣 Mor (Dolu)**: Masa aktif, sipariş alınmış, bekliyor
- **🟢 Yeşil (Hazır)**: Siparişler hazır, servis edilmeli
- **🟠 Turuncu (Servis Edildi)**: Siparişler servis edildi, ödeme bekleniyor

#### Masa Seçimi

1. İstediğiniz masaya tıklayın
2. Masa detayları açılır
3. Eğer masa boşsa, yeni sipariş oluşturabilirsiniz
4. Eğer masa doluysa, mevcut siparişleri görüntüleyebilirsiniz

### 5.3 Yeni Sipariş Oluşturma

#### Adım 1: Boş Bir Masaya Tıklayın

```
┌─────────────────────────────────────┐
│  🪑 Masa 5                          │
│                                     │
│  Durum: 🔵 Boş                      │
│                                     │
│  [Yeni Sipariş Ver]                 │
└─────────────────────────────────────┘
```

#### Adım 2: "Yeni Sipariş Ver" Butonuna Tıklayın

Sipariş modalı açılır:

```
┌─────────────────────────────────────────────────────────────┐
│  📝 YENİ SİPARİŞ - Masa 5                           [X]     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  📂 KATEGORİLER                                             │
│  [Ana Yemek] [İçecek] [Tatlı] [Salata]                    │
│  ─────────────────                                         │
│                                                             │
│  🔍 Ürün Ara: [________________]                           │
│                                                             │
│  ÜRÜNLER                                                    │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐      │
│  │ 🍝           │ │ 🥩           │ │ 🍕           │      │
│  │ Spaghetti    │ │ İskender     │ │ Pizza        │      │
│  │              │ │              │ │              │      │
│  │ ₺45.00       │ │ ₺75.00       │ │ ₺60.00       │      │
│  │              │ │              │ │              │      │
│  │ [+ Ekle]     │ │ [+ Ekle]     │ │ [+ Ekle]     │      │
│  └──────────────┘ └──────────────┘ └──────────────┘      │
│                                                             │
│  🛒 SEPET                                                   │
│  ┌─────────────────────────────────────────────────────┐  │
│  │  🍝 Spaghetti Carbonara     2x  ₺90.00  [−] [+]   │  │
│  │  🥩 İskender                 1x  ₺75.00  [−] [+]   │  │
│  │                                                    │  │
│  │  TOPLAM: ₺165.00                                  │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  📝 Not (Opsiyonel)                                         │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ Acil olsun lütfen                                  │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │        SİPARİŞİ GÖNDER                              │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

#### Adım 3: Ürünleri Sepete Ekleyin

1. **Kategori Seçimi**: Üstteki kategorilerden birini seçin
   - Ana Yemek, İçecek, Tatlı vb.

2. **Ürün Seçimi**: Ürün kartındaki **"+ Ekle"** butonuna tıklayın
   - Ürün otomatik olarak sepete eklenir
   - Miktar varsayılan olarak 1'dir

3. **Miktar Artırma/Azaltma**:
   - Sepette **"+"** butonuna tıklayarak miktarı artırın
   - **"-"** butonuna tıklayarak miktarı azaltın
   - Miktar 0 olduğunda ürün sepetten çıkar

4. **Ürün Seçenekleri** (varsa):
   - Bazı ürünlerde ekstra seçenekler olabilir
   - Örnek: "Ekstra peynir", "Orta boy", "Acılı"

5. **Özel Not Ekleme**:
   - Ürün için özel not ekleyebilirsiniz
   - Örnek: "Az pişmiş olsun", "Ekstra sos"

#### Adım 4: Sipariş Notu Ekleyin (Opsiyonel)

Sipariş genelinde not ekleyebilirsiniz:
- Örnek: "Acil olsun lütfen", "Çocuklu masa"

#### Adım 5: "Siparişi Gönder" Butonuna Tıklayın

```
┌─────────────────────────────────────┐
│  ✅ Sipariş başarıyla gönderildi!   │
│                                     │
│  Mutfağa bildirim gönderildi.       │
└─────────────────────────────────────┘
```

**Sipariş gönderildikten sonra:**
- ✅ Sipariş mutfak paneline anında iletildi
- ✅ Mutfak personeline sesli bildirim gitti
- ✅ Masa durumu "Dolu" (Mor) oldu
- ✅ Sipariş "Beklemede" durumuna geçti

### 5.4 Mevcut Siparişleri Görüntüleme

#### Adım 1: Dolu/ aktif Masaya Tıklayın

```
┌─────────────────────────────────────┐
│  🪑 Masa 3                          │
│                                     │
│  Durum: 🟣 Dolu                     │
│                                     │
│  [Siparişleri Görüntüle]            │
└─────────────────────────────────────┘
```

#### Adım 2: Sipariş Detaylarını İnceleyin

```
┌─────────────────────────────────────────────────────────────┐
│  📋 MASA 3 - SİPARİŞLER                           [X]       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  🕐 14:30 - Sipariş #12345                                 │
│  ┌─────────────────────────────────────────────────────┐  │
│  │  🟡 Beklemede                                       │  │
│  │                                                     │  │
│  │  🍝 Spaghetti Carbonara     2x  ₺90.00            │  │
│  │     Not: Ekstra peynir                            │  │
│  │                                                     │  │
│  │  🥩 İskender                 1x  ₺75.00            │  │
│  │                                                     │  │
│  │  📝 Genel Not: Acil olsun lütfen                  │  │
│  │                                                     │  │
│  │  TOPLAM: ₺165.00                                   │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  [➕ Yeni Ürün Ekle]  [✏️ Düzenle]  [❌ İptal Et]         │
└─────────────────────────────────────────────────────────────┘
```

### 5.5 Sipariş Durumu Takibi

Siparişleriniz farklı durumlarda olabilir:

1. **🟡 Beklemede (Pending)**: Sipariş gönderildi, mutfak henüz başlamadı
2. **🔵 Hazırlanıyor (Preparing)**: Mutfak siparişi hazırlıyor
3. **🟢 Hazır (Ready)**: Sipariş hazır, servis edilmeli
4. **🟣 Servis Edildi (Served)**: Sipariş müşteriye iletildi

**Durum Değişiklikleri:**
- Durum değişiklikleri otomatik olarak güncellenir
- Hazır olduğunda sesli bildirim alırsınız
- Masa rengi duruma göre değişir

### 5.6 Yeni Ürün Ekleme (Mevcut Siparişe)

1. Açık sipariş modalında **"+ Yeni Ürün Ekle"** butonuna tıklayın
2. Ürün seçim ekranı açılır
3. İstediğiniz ürünleri seçin
4. **"Ekle"** butonuna tıklayın
5. Ürünler mevcut siparişe eklenir

### 5.7 Masa Değiştirme

#### Adım 1: Servis Edilmiş Masaya Tıklayın

```
┌─────────────────────────────────────┐
│  🪑 Masa 5                          │
│                                     │
│  Durum: 🟠 Servis Edildi            │
│                                     │
│  [Siparişleri Görüntüle]            │
│  [🔄 Masa Değiştir]                 │
└─────────────────────────────────────┘
```

#### Adım 2: "Masa Değiştir" Butonuna Tıklayın

```
┌─────────────────────────────────────┐
│  🔄 MASA DEĞİŞTİR            [X]    │
├─────────────────────────────────────┤
│                                     │
│  Mevcut Masa: Masa 5                │
│                                     │
│  Yeni Masa Seçin:                   │
│  ┌──────────┐ ┌──────────┐         │
│  │ Masa 8   │ │ Masa 9   │         │
│  │          │ │          │         │
│  │ 🔵 Boş   │ │ 🔵 Boş   │         │
│  │          │ │          │         │
│  │ [Seç]    │ │ [Seç]    │         │
│  └──────────┘ └──────────┘         │
│                                     │
│  ⚠️ Tüm siparişler yeni masaya      │
│     taşınacaktır.                   │
│                                     │
│  [İptal]  [Taşı]                    │
└─────────────────────────────────────┘
```

#### Adım 3: Yeni Masayı Seçin ve "Taşı" Butonuna Tıklayın

```
┌─────────────────────────────────────┐
│  ✅ Masa başarıyla değiştirildi!    │
│                                     │
│  Tüm siparişler Masa 8'e taşındı.   │
└─────────────────────────────────────┘
```

**Masa değiştirme sonrası:**
- ✅ Eski masa (Masa 5) boş olur
- ✅ Yeni masa (Masa 8) dolu olur
- ✅ Tüm siparişler yeni masaya taşınır
- ✅ Sipariş geçmişi korunur

### 5.8 Garson Çağrıları

#### Garson Çağrısı Geldiğinde

```
┌─────────────────────────────────────┐
│  🔔 GARSON ÇAĞRISI                  │
│                                     │
│  Masa 7 sizi çağırıyor!             │
│                                     │
│  Çağrı Türü: Garson                │
│  Zaman: 2 dakika önce               │
│                                     │
│  [Yanıtla]  [Kapat]                 │
└─────────────────────────────────────┘
```

1. Sesli bildirim çalar
2. Ekranda popup görünür
3. **"Yanıtla"** butonuna tıklayarak çağrıyı kabul edin
4. Masaya gidip müşteriye yardımcı olun

---

## 6. Mutfak Paneli Kılavuzu

### 6.1 Mutfak Paneline Giriş

#### Adım 1: Dashboard'dan Erişim

1. Ana Dashboard'da **"Mutfak Paneli"** kartına tıklayın
2. Veya üst menüden **"Mutfak"** linkine tıklayın

#### Adım 2: Mutfak Panel Görünümü

```
┌─────────────────────────────────────────────────────────────┐
│  🔥 MUTFAK PANELİ                          👨‍🍳 Mehmet Aşçı │
├─────────────────────────────────────────────────────────────┤
│  [Tümü] [Beklemede] [Hazırlanıyor] [Hazır]                │
│  ─────────────────                                         │
│                                                             │
│  📋 YENİ SİPARİŞLER                                        │
│  ┌─────────────────────────────────────────────────────┐  │
│  │  🕐 14:35 - Masa 3                                 │  │
│  │  ────────────────────────────────────────────────  │  │
│  │                                                     │  │
│  │  🟡 Beklemede                                       │  │
│  │                                                     │  │
│  │  🍝 Spaghetti Carbonara     2x                     │  │
│  │     Not: Ekstra peynir                            │  │
│  │                                                     │  │
│  │  🥩 İskender                 1x                     │  │
│  │                                                     │  │
│  │  📝 Genel Not: Acil olsun lütfen                  │  │
│  │                                                     │  │
│  │  [🔥 Hazırlanıyor]  [❌ İptal]                    │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 6.2 Sipariş Listesi

#### Sipariş Durumlarına Göre Filtreleme

Üstteki sekmelerle siparişleri filtreleyebilirsiniz:

- **Tümü**: Tüm siparişler
- **Beklemede**: Yeni gelen, henüz başlanmamış siparişler
- **Hazırlanıyor**: Şu anda hazırlanmakta olan siparişler
- **Hazır**: Hazırlanmış, servis bekleyen siparişler

### 6.3 Yeni Sipariş Geldiğinde

#### Bildirim Sistemi

Yeni sipariş geldiğinde:

1. **Sesli Bildirim**: Loop eden ses çalar
2. **Görsel Bildirim**: Ekranda yeni sipariş kartı belirir
3. **Zamanlayıcı**: Siparişin ne kadar süredir beklendiği gösterilir

```
🔔 YENİ SİPARİŞ!
Masa 5 - 2 ürün
```

### 6.4 Sipariş Hazırlamaya Başlama

#### Adım 1: "Hazırlanıyor" Butonuna Tıklayın

```
┌─────────────────────────────────────┐
│  ✅ Sipariş hazırlanmaya başlandı   │
│                                     │
│  Durum güncellendi.                 │
└─────────────────────────────────────┘
```

**Durum değişikliği:**
- Sipariş durumu "Beklemede" → "Hazırlanıyor" olur
- Garson panelinde mavi badge gösterilir
- Zamanlayıcı başlar

#### Adım 2: Siparişi Hazırlayın

- Sipariş kartında ürünleri görüntüleyin
- Özel notlara dikkat edin
- Zamanlayıcıyı takip edin

### 6.5 Siparişi Hazır Olarak İşaretleme

#### Adım 1: Sipariş Hazır Olduğunda "Hazır" Butonuna Tıklayın

```
┌─────────────────────────────────────┐
│  ✅ Sipariş hazır olarak işaretlendi│
│                                     │
│  Garsonlara bildirim gönderildi.    │
└─────────────────────────────────────┘
```

**Hazır işaretlendiğinde:**
- ✅ Sipariş durumu "Hazır" olur
- ✅ Garson paneline sesli bildirim gider
- ✅ Masa rengi yeşil olur
- ✅ Garsonlar siparişi görebilir

### 6.6 Sipariş İptali

Eğer bir sipariş iptal edilecekse:

1. Sipariş kartında **"İptal"** butonuna tıklayın
2. Onay istenir:

```
┌─────────────────────────────────────┐
│  ⚠️ Sipariş İptal Edilecek          │
│                                     │
│  Bu işlem geri alınamaz.            │
│  Siparişi iptal etmek istediğinizden│
│  emin misiniz?                      │
│                                     │
│  [İptal]  [Evet, İptal Et]          │
└─────────────────────────────────────┘
```

3. Onaylarsanız sipariş iptal edilir
4. Garson paneline bildirim gider

### 6.7 Sesli Bildirimleri Kontrol Etme

#### Sessiz Mod

Mutfak panelinde sesli bildirimleri kapatabilirsiniz:

1. Sağ üstteki **🔇** butonuna tıklayın
2. Sesler kapanır
3. Tekrar tıklayarak açabilirsiniz

**Önemli:** Yeni siparişler geldiğinde görsel bildirimler çalışmaya devam eder.

---

## 7. Kasa Paneli Kılavuzu

### 7.1 Kasa Paneline Giriş

#### Adım 1: Dashboard'dan Erişim

1. Ana Dashboard'da **"Kasa Paneli"** kartına tıklayın
2. Veya üst menüden **"Kasa"** linkine tıklayın

#### Adım 2: Kasa Panel Görünümü

```
┌─────────────────────────────────────────────────────────────┐
│  💰 KASA PANELİ                           👤 Fatma Kasiyer │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  🪑 MASALAR - ÖDEME BEKLEYEN                               │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐                  │
│  │ Masa 3   │ │ Masa 5   │ │ Masa 7   │                  │
│  │          │ │          │ │          │                  │
│  │ 🟠 Servis│ │ 🟠 Servis│ │ 🟠 Servis│                  │
│  │          │ │          │ │          │                  │
│  │ ₺165.00  │ │ ₺240.00  │ │ ₺95.00   │                  │
│  │          │ │          │ │          │                  │
│  │ [Öde]    │ │ [Öde]    │ │ [Öde]    │                  │
│  └──────────┘ └──────────┘ └──────────┘                  │
│                                                             │
│  📊 GÜNLÜK ÖZET                                            │
│  ┌─────────────────────────────────────────────────────┐  │
│  │  Toplam Ciro: ₺5,450.00                            │  │
│  │  Sipariş Sayısı: 68                                │  │
│  │  Nakit: ₺3,200.00  |  Kart: ₺2,250.00             │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 Ödeme Alma İşlemi

#### Adım 1: Ödeme Yapılacak Masayı Seçin

Servis edilmiş masalardan birine tıklayın:

```
┌─────────────────────────────────────┐
│  🪑 Masa 3                          │
│                                     │
│  Durum: 🟠 Servis Edildi            │
│                                     │
│  Toplam: ₺165.00                    │
│                                     │
│  [Hesabı Görüntüle ve Öde]          │
└─────────────────────────────────────┘
```

#### Adım 2: Hesap Detaylarını Görüntüleyin

```
┌─────────────────────────────────────────────────────────────┐
│  💳 ÖDEME - Masa 3                                 [X]       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  📋 SİPARİŞ DETAYLARI                                       │
│  ┌─────────────────────────────────────────────────────┐  │
│  │  🍝 Spaghetti Carbonara     2x  ₺90.00            │  │
│  │  🥩 İskender                 1x  ₺75.00            │  │
│  │                                                    │  │
│  │  ARA TOPLAM: ₺165.00                              │  │
│  │  KDV: ₺0.00                                       │  │
│  │  ──────────────────────────────────               │  │
│  │  TOPLAM: ₺165.00                                  │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  💳 ÖDEME YÖNTEMİ                                           │
│  ┌──────────────┐ ┌──────────────┐                       │
│  │ 💵 Nakit     │ │ 💳 Kredi Kartı│                       │
│  │   [Seç]      │ │   [Seç]      │                       │
│  └──────────────┘ └──────────────┘                       │
│                                                             │
│  💰 Alınan Para (Nakit için)                                │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ 200.00                                              │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  💵 Para Üstü: ₺35.00                                      │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │        ÖDEMEYİ TAMAMLA                              │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

#### Adım 3: Ödeme Yöntemini Seçin

1. **Nakit Ödeme**:
   - **"💵 Nakit"** butonuna tıklayın
   - Alınan para miktarını girin
   - Sistem otomatik olarak para üstünü hesaplar

2. **Kredi Kartı Ödeme**:
   - **"💳 Kredi Kartı"** butonuna tıklayın
   - POS cihazı entegrasyonu (planlı)
   - Veya manuel olarak kart ile ödendi işaretlenir

#### Adım 4: Ödemeyi Tamamlayın

1. Bilgileri kontrol edin
2. **"Ödemeyi Tamamla"** butonuna tıklayın

```
┌─────────────────────────────────────┐
│  ✅ Ödeme başarıyla alındı!         │
│                                     │
│  Masa boşaltıldı.                   │
│  Günlük ciroya eklendi.             │
└─────────────────────────────────────┘
```

**Ödeme sonrası:**
- ✅ Sipariş durumu "Ödendi" olur
- ✅ Masa "Boş" durumuna geçer
- ✅ Günlük ciroya eklenir
- ✅ Raporlarda görünür

### 7.3 Para Üstü Hesaplama

Nakit ödemelerde:

1. Toplam tutarı görün
2. Alınan para miktarını girin
3. Sistem otomatik olarak para üstünü hesaplar:

```
Toplam: ₺165.00
Alınan: ₺200.00
───────────────
Para Üstü: ₺35.00
```

### 7.4 Günlük Ciro Görüntüleme

Kasa panelinde anlık günlük ciro görüntülenir:

```
┌─────────────────────────────────────┐
│  📊 GÜNLÜK ÖZET                     │
├─────────────────────────────────────┤
│  Toplam Ciro: ₺5,450.00            │
│  Sipariş Sayısı: 68                │
│  Ortalama Sipariş: ₺80.15          │
│                                     │
│  Nakit: ₺3,200.00                   │
│  Kredi Kartı: ₺2,250.00             │
└─────────────────────────────────────┘
```

**Günlük ciro bilgileri:**
- Bugünkü toplam gelir
- Toplam sipariş sayısı
- Ortalama sipariş tutarı
- Ödeme yöntemlerine göre dağılım

### 7.5 Fiş Yazdırma

Fiş yazdırma özelliği planlanmaktadır. Yakında:
- Otomatik fiş yazdırma
- Fiş şablonları
- Yazıcı entegrasyonu

---

## 8. Özellik Detayları

### 8.1 Gerçek Zamanlı Güncellemeler

Sistem gerçek zamanlı çalışır:

- ✅ Siparişler anında tüm panellerde görünür
- ✅ Durum değişiklikleri anında güncellenir
- ✅ Bildirimler anında ulaşır
- ✅ Masa durumları anında değişir

**Nasıl Çalışır:**
- Supabase Realtime teknolojisi kullanılır
- Her panel otomatik olarak güncellenir
- İnternet bağlantınız olduğu sürece güncel kalır

### 8.2 Bildirim Sistemi

#### Bildirim Türleri

1. **Sesli Bildirimler**
   - Yeni sipariş geldiğinde
   - Sipariş hazır olduğunda
   - Garson çağrısı geldiğinde

2. **Görsel Bildirimler**
   - Ekranda popup'lar
   - Toast mesajları
   - Durum değişiklikleri

3. **Sessiz Mod**
   - Sesleri kapatabilirsiniz
   - Sadece görsel bildirimler çalışır

### 8.3 Masa Durum Yönetimi

Masalar otomatik olarak durum değiştirir:

```
Boş → Dolu → Hazır → Servis Edildi → Boş
 🔵      🟣      🟢        🟠          🔵
```

**Durum Akışı:**
1. **Boş**: Yeni sipariş alınabilir
2. **Dolu**: Sipariş alındı, mutfakta
3. **Hazır**: Sipariş hazır, servis bekliyor
4. **Servis Edildi**: Servis yapıldı, ödeme bekliyor
5. **Boş**: Ödeme alındı, masa temiz

### 8.4 Sipariş Geçmişi

Tüm siparişler kayıt altında tutulur:

- ✅ Sipariş numarası
- ✅ Masa bilgisi
- ✅ Ürünler ve miktarlar
- ✅ Tarih ve saat
- ✅ Toplam tutar
- ✅ Ödeme durumu

**Görüntüleme:**
- Kasa panelinden tüm siparişleri görebilirsiniz
- Raporlarda sipariş detayları görünür
- CSV/PDF olarak indirebilirsiniz

---

## 9. Sık Karşılaşılan Sorunlar

### 9.1 Giriş Sorunları

| Sorun | Çözüm |
|-------|-------|
| "Email veya şifre hatalı" | Email ve şifrenizi kontrol edin. Büyük/küçük harf duyarlıdır |
| "Bu email zaten kullanılıyor" | Farklı email deneyin veya "Giriş Yap" kullanın |
| Sayfa yüklenmiyor | İnternet bağlantınızı kontrol edin, tarayıcıyı yenileyin |
| Rol seçimi görünmüyor | Tarayıcı cache'ini temizleyin (Ctrl+F5) |

### 9.2 Sipariş Sorunları

| Sorun | Çözüm |
|-------|-------|
| Sipariş mutfağa gitmiyor | İnternet bağlantınızı kontrol edin, sayfayı yenileyin |
| Ürün sepete eklenmiyor | Sayfayı yenileyin, ürünün mevcut olduğundan emin olun |
| Sipariş durumu güncellenmiyor | Sayfayı yenileyin, gerçek zamanlı bağlantıyı kontrol edin |

### 9.3 Masa Sorunları

| Sorun | Çözüm |
|-------|-------|
| Masa durumu değişmiyor | Sayfayı yenileyin |
| Masa görünmüyor | Admin panelinden masanın oluşturulduğundan emin olun |
| Masa değiştirme çalışmıyor | Siparişlerin servis edilmiş durumda olduğundan emin olun |

### 9.4 Bildirim Sorunları

| Sorun | Çözüm |
|-------|-------|
| Sesli bildirim çalmıyor | Tarayıcı ses ayarlarını kontrol edin, sessiz modda olabilir |
| Bildirimler gelmiyor | Sayfayı yenileyin, gerçek zamanlı bağlantıyı kontrol edin |
| Çok fazla bildirim | Sessiz modu açabilirsiniz |

### 9.5 Performans Sorunları

| Sorun | Çözüm |
|-------|-------|
| Sayfa yavaş açılıyor | İnternet bağlantınızı kontrol edin, tarayıcı cache'ini temizleyin |
| Görseller yüklenmiyor | İnternet bağlantınızı kontrol edin |
| Animasyonlar takılıyor | Tarayıcınızı güncelleyin, diğer sekmeleri kapatın |

---

## 10. İpuçları ve Püf Noktaları

### 10.1 Hızlı Erişim İpuçları

- ✅ **Klavye Kısayolları**: Yakında eklenecek
- ✅ **Sık Kullanılanlar**: Panelleri tarayıcıda sık kullanılanlara ekleyin
- ✅ **Bookmark**: Her panel için ayrı bookmark oluşturun

### 10.2 Sipariş Alma İpuçları

- ✅ **Toplu Ürün Ekleme**: Aynı üründen çok ekleyecekseniz sepette miktarı artırın
- ✅ **Not Ekleme**: Özel istekler için mutlaka not ekleyin
- ✅ **Kategori Kullanımı**: Ürünleri kategorilere ayırarak hızlı bulun

### 10.3 Masa Yönetimi İpuçları

- ✅ **Masa Kategorileri**: Masaları kategorilere ayırın (Ana Kat, Bahçe vb.)
- ✅ **Renk Kodları**: Masa durumlarını renklerle takip edin
- ✅ **Hızlı Geçiş**: Boş masalara hızlıca sipariş verebilirsiniz

### 10.4 Raporlama İpuçları

- ✅ **Düzenli Kontrol**: Günlük ciroyu düzenli kontrol edin
- ✅ **Tarih Filtreleme**: Belirli tarih aralıklarını analiz edin
- ✅ **CSV İndirme**: Raporları CSV olarak indirip Excel'de analiz edin

### 10.5 Performans İpuçları

- ✅ **Tarayıcı Güncelleme**: Tarayıcınızı güncel tutun
- ✅ **Sekme Yönetimi**: Gereksiz sekmeleri kapatın
- ✅ **İnternet Bağlantısı**: Stabil bir internet bağlantısı kullanın

---

## 📞 Destek ve Yardım

### Yardım İhtiyacınız mı Var?

- 📧 **Email Desteği**: support@restoranadisyon.com
- 📱 **Telefon**: 0555 123 45 67 (Çalışma saatleri: 09:00 - 18:00)
- 💬 **Canlı Destek**: Yakında eklenecek

### Dokümantasyon

- 📚 **Kullanıcı Kılavuzu**: Bu dokümantasyon
- 🎥 **Video Eğitimler**: Yakında eklenecek
- ❓ **SSS**: Sık sorulan sorular sayfası

---

## 🎉 Başarılar Dileriz!

Restoran Adisyon Sistemi ile işlerinizin daha verimli olmasını dileriz. 

Herhangi bir sorunuz veya öneriniz olursa lütfen bizimle iletişime geçin.

**Son Güncelleme**: 2025  
**Versiyon**: 1.0.0

---

*Bu kılavuz, Restoran Adisyon Sistemi'nin tüm özelliklerini kullanmanıza yardımcı olmak için hazırlanmıştır. Güncellemeler için lütfen dokümantasyon sayfasını ziyaret edin.*


