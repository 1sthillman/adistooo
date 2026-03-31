# Restoran Adisyon Sistemi Dokümantasyonu (WiFi / Yerel Ağ, Supabase’siz)

Bu belge, restoran adisyon uygulamamızın Supabase gibi bulut servislerinden tamamen bağımsız, yalnızca aynı WiFi/LAN ağı altında çalışan cihazlar üzerinde gerçek zamanlı sipariş yönetimi yapabilen sürümünün **uçtan uca tasarımını, CSS/UX kurallarını, veri modellerini, iş mantığını ve bakım süreçlerini** içerir. Amaç; uygulamayı Android/iOS tabletler veya masaüstü terminaller üzerine kurup, sadece restoranın lokal ağına bağlıyken birebir aynı deneyimi sunmaktır.

---

## İçindekiler

1. [Sistem Özeti](#1-sistem-özeti)  
2. [Tasarım İlkeleri ve Varsayımlar](#2-tasarım-ilkeleri-ve-varsayımlar)  
3. [Ağ Mimarisi ve Topoloji](#3-ağ-mimarisi-ve-topoloji)  
4. [Uygulama Katmanları](#4-uygulama-katmanları)  
5. [Veri Akışları ve Olay Mekaniği](#5-veri-akışları-ve-olay-mekaniği)  
6. [UI/UX Tasarım Kuralları ve CSS Sistemi](#6-uiux-tasarım-kuralları-ve-css-sistemi)  
7. [İstemci Modülleri](#7-istemci-modülleri)  
8. [Sunucu Modülleri ve Servisleri](#8-sunucu-modülleri-ve-servisleri)  
9. [Veritabanı Şeması (SQLite 3)](#9-veritabanı-şeması-sqlite-3)  
10. [Gerçek Zamanlı Haberleşme Katmanı](#10-gerçek-zamanlı-haberleşme-katmanı)  
11. [Güvenlik, Kimlik Doğrulama ve Yetkilendirme](#11-güvenlik-kimlik-doğrulama-ve-yetkilendirme)  
12. [Bildirim, Ses ve Offline Davranışı](#12-bildirim-ses-ve-offline-davranışı)  
13. [Kurulum, Konfigürasyon ve Dağıtım](#13-kurulum-konfigürasyon-ve-dağıtım)  
14. [İzleme, Test, Bakım ve Yedekleme](#14-izleme-test-bakım-ve-yedekleme)  
15. [Gelişim Yol Haritası ve Riskler](#15-gelişim-yol-haritası-ve-riskler)  
16. [Ekler](#16-ekler)

---

## 1. Sistem Özeti

- **Amaç**: Masalar, garsonlar, mutfak ve kasa arasında gerçek zamanlı, kesintisiz sipariş yönetimi.
- **Dağıtım Modeli**: Yerel WiFi / Ethernet ağı üzerinde çalışan peer cihazlar + tek bir ana terminal (master node).
- **Teknoloji Yığını**:
  - UI: React + Vite + TailwindCSS (Capacitor ile mobil paketlenebilir).
  - İstemci veri katmanı: Zustand Store + IndexedDB offline cache.
  - Sunucu: Node.js (Express + ws) veya Deno tabanlı hafif REST + WebSocket servisi.
  - Veritabanı: SQLite 3 (WAL modu, otomatik yedekleme scriptleri).
  - İletişim: WebSocket (JSON mesajlaşma) + HTTP REST (CRUD & dosya transferi).

---

## 2. Tasarım İlkeleri ve Varsayımlar

| İlke | Açıklama |
| --- | --- |
| Supabase bağımsızlığı | Tüm auth, veri ve real-time mekanikleri yerel sunucu tarafından yönetilir. |
| Aynı ağ zorunluluğu | İstemciler yalnızca aynı WiFi/Ethernet broadcast domain içerisinde çalışır. |
| Offline toleransı | Her istemci 5 dakikaya kadar offline kalabilir; işlem kuyrukları tekrar bağlanınca senkron olur. |
| Roller | Admin, Garson, Mutfak, Kasa, Yönetici, Havale Yetkilisi rolleri korunur. |
| Kritik verilerin korunması | Sipariş, ödeme ve çağrı kayıtları 10 yıl saklama hedefi ile yedeklenir. |
| Donanım kısıtı | Ana terminal minimum i5/8GB RAM, istemciler Android 10+/iOS14+. |

---

## 3. Ağ Mimarisi ve Topoloji

```mermaid
flowchart LR
    AP[WiFi Access Point] -->|802.11ax| SRV[(Ana Terminal / Sunucu)]
    SRV -->|LAN| Printer(Fiş Yazıcı)
    SRV <-->|WebSocket:8080| GARSON1[Garson Tablet]
    SRV <-->|WebSocket:8080| GARSON2[Garson Telefon]
    SRV <-->|WebSocket:8080| KITCHEN[Mutfak Paneli]
    SRV <-->|WebSocket:8080| CASHIER[Kasa Terminali]
    SRV <-->|WebSocket:8080| ADMIN[Yönetici Paneli]
```

- **Portlar**:
  - `:8080/ws` → WebSocket real-time kanalı.
  - `:8080/api/*` → REST API uçları.
  - `:8080/files/*` → Menü görseli, rapor çıktısı gibi statik dosyalar.
- **Bağlantı Süreçleri**:
  - TLS opsiyonel (self-signed sertifika ile). Yerel ağda dahi TLS tercih edilir.
  - Her cihaz, ilk bağlantıda bir **cihaz kimliği (device_id)** üretir ve sunucuya kaydeder.

---

## 4. Uygulama Katmanları

| Katman | Sorumluluklar |
| --- | --- |
| **Presentation (UI)** | Tailwind/React, responsive grid, Cam efektleri, Sonner toasts. |
| **State Management** | Zustand + React Query, optimistic updates, offline kuyruklar. |
| **Services** | `socketService`, `orderService`, `audioService`, `cacheService`. |
| **Data Access** | SQLite için REST API, istemcide IndexedDB. |
| **Infrastructure** | WebSocket broker, cron scheduler, backup daemon. |

---

## 5. Veri Akışları ve Olay Mekaniği

### 5.1 Sipariş Yaşam Döngüsü

```mermaid
stateDiagram-v2
    [*] --> Hazırlanıyor: Yeni sipariş
    Hazırlanıyor --> Serviste: Mutfak "hazır" dediğinde
    Serviste --> Ödendi: Kasa tahsilatı
    Ödendi --> Arşiv: Kapanış cron'u
    Hazırlanıyor --> İptal: Admin/Kasa iptali
```

- **Durum Renkleri**: Pending (sarı), Preparing (mavi), Ready (yeşil), Served (mor), Paid (turuncu), Archived (gri), Cancelled (kırmızı).
- **Optimistic UI**: Garson siparişi kaydederken UI anında `pending` gösterir, 2 sn içinde sunucu onaylamazsa uyarı.

### 5.2 Garson Çağrı Akışı

1. Masa QR kodundan veya tablette `Garson Çağır` butonuna basılır.
2. Tablet `waiter_call` mesajı gönderir.
3. Sunucu, rolü `waiter` olan tüm cihazlara toast + ses gönderir.
4. Garson çağrıyı aldığında durum `acknowledged`.

### 5.3 Ödeme Akışı

1. Kasa paneli, masanın aktif siparişlerini listeler.
2. Ödeme tutarı + yöntem + alınan para girilir.
3. Sunucu `payments` kaydı açar, siparişi `paid` yapar.
4. Masa kilidi kaldırılır, istatistikler tetiklenir.

### 5.4 Offline & Sync

- Her cihaz `pendingActions` kuyruğu tutar.
- Bağlantı koptuğunda işlemler timestamp ile saklanır.
- Yeniden bağlanınca `sync_request` → sunucu `sync_response` döner.

---

## 6. UI/UX Tasarım Kuralları ve CSS Sistemi

### 6.1 Tasarım Sabitleri

| Token | Değer | Kullanım |
| --- | --- | --- |
| `--color-primary` | `#1a1a1a` | Arka plan, kartlar |
| `--color-secondary` | `#d4af37` | Vurgular, ikonlar |
| `--color-accent` | `#f5f5f5` | Metin, ikon |
| `--radius-xl` | `24px` | Cam kart köşeleri |
| `--blur-glass` | `12px` | Cam efekti |

### 6.2 Layout

- Grid sistemi: `minmax(250px, 1fr)` kolonlar, responsive breakpoints `xs/sm/md/lg`.
- Mobilde alt navigasyon, tablette kart tabanı.

### 6.3 Bileşen Kütüphanesi

```css
.glass-card {
  @apply bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-6 shadow-lg;
}

.status-chip[data-status='pending']   { @apply bg-yellow-500/20 text-yellow-300; }
.status-chip[data-status='preparing'] { @apply bg-blue-500/20 text-blue-300; }
.status-chip[data-status='ready']     { @apply bg-green-500/20 text-green-300; }
.status-chip[data-status='paid']      { @apply bg-emerald-500/20 text-emerald-300; }
.status-chip[data-status='cancelled'] { @apply bg-red-500/20 text-red-300; }

.action-button {
  @apply px-4 py-2 rounded-xl font-semibold transition-colors;
}
.action-button.primary   { @apply bg-blue-500 hover:bg-blue-600 text-white; }
.action-button.secondary { @apply bg-slate-700 hover:bg-slate-600 text-slate-100; }
.action-button.danger    { @apply bg-rose-500 hover:bg-rose-600 text-white; }
```

### 6.4 Animasyonlar

- Framer Motion ile `fadeIn`, `scaleOnTap`.
- Loading durumları: skeleton shimmer, Lottie support.

### 6.5 Durum Bazlı UI

| Olay | UI Tepkisi |
| --- | --- |
| Yeni sipariş | Kart highlight + sesli ping + Sonner toast |
| Sipariş iptal | Kart kırmızı border, iptal nedeni tooltip |
| Bağlantı koptu | Üstte sarı banner, offline kuyruğu ikonla gösterilir |
| Masada güvenlik kilidi | Masa kartında kilit ikonu + modal |

---

## 7. İstemci Modülleri

### 7.1 Garson Paneli

- Masa grid görünümü, filtreler (dolu/boş, kategori).
- Sipariş oluşturma wizard:
  1. Masa seç → mevcut sipariş açılır.
  2. Kategori/ürün pick, opsiyon modalları.
  3. Not girişi, özet kontrol.
- Split check, masalar arası taşıma.

### 7.2 Mutfak Paneli

- Kategoriye göre sütunlar (Yemek, İçecek, Tatlı).
- Kart üzerinde ürün listesi + notlar.
- Hazır/İptal butonları, kronometre.
- Sesli çağrı: her yeni siparişte loop eden ses (mute toggles).

### 7.3 Kasa Paneli

- Masaların ödeme durumu.
- Para üstü hesaplayıcı, POS entegrasyon API kancası.
- Gün sonu raporu (X/Z raporu benzeri).

### 7.4 Yönetici Paneli

- Raporlar, grafikler, CSV/PDF export.
- Personel, Ürün, Masa, Paket yönetimi.
- Tema ayarları (renk, logo, duvar kağıdı).

### 7.5 Ortak Modüller

- Splash Animation (Capacitor native).
- Subscription overlay (yerelde de paket kontrol simülasyonu).
- ErrorBoundary, global notification cleaner, performance optimizer.

---

## 8. Sunucu Modülleri ve Servisleri

| Servis | Görev |
| --- | --- |
| **API Gateway (Express)** | `/api/*` uçları, JWT doğrulama, rate limit. |
| **WebSocket Broker** | Bağlı cihaz takibi, rol bazlı broadcast, offline kuyruk. |
| **DB Katmanı** | SQLite bağlantı havuzu, WAL, foreign key enforcement. |
| **Scheduler** | Eski sipariş temizliği, rapor hesaplaması, otomatik yedek. |
| **Backup Daemon** | Saatlik `.db` kopyası + günlük `.sql` dump. |
| **File Service** | Görsel, rapor, ses dosyaları için CDN benzeri statik servis. |

### 8.1 API Örnekleri

```http
POST /api/auth/login
POST /api/orders
PATCH /api/orders/:id/status
POST /api/payments
GET /api/reports/daily?date=2025-11-20
```

### 8.2 Scheduler Görevleri

- `order_cleanup`: 24 saatten eski tamamlanmamış siparişleri raporla.
- `session_prune`: 48 saati dolduran oturumları kapat.
- `backup_full`: Saat başı `restoran.db` kopyası, gün sonunda `.sql`.

---

## 9. Veritabanı Şeması (SQLite 3)

### 9.1 Notlar

- UUID yerine `TEXT` (ULID/UUID string) kullanılır.
- `TIMESTAMP` alanları ISO formatlı string saklanır.
- JSON alanları SQLite JSON1 eklentisi ile yönetilir.

### 9.2 Tablo Tanımları

Her tablo Supabase şemasının birebir karşılığı olacak şekilde uyarlanmıştır.

#### admin_users
```sql
CREATE TABLE admin_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);
```

#### bank_transfer_payments
```sql
CREATE TABLE bank_transfer_payments (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  sender_name TEXT NOT NULL,
  sender_note TEXT,
  transfer_reference TEXT,
  transfer_date TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  admin_note TEXT,
  email TEXT,
  package_id TEXT,
  restaurant_name TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

#### calls
```sql
CREATE TABLE calls (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL,
  table_id TEXT NOT NULL,
  type TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  session_id TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

#### categories
```sql
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT,
  name TEXT NOT NULL,
  type TEXT,
  subcategories TEXT DEFAULT '[]',
  created_at TEXT DEFAULT (datetime('now'))
);
```

#### daily_revenues
```sql
CREATE TABLE daily_revenues (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT,
  date TEXT NOT NULL,
  order_count INTEGER DEFAULT 0,
  total_revenue NUMERIC DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
```

#### daily_sales
```sql
CREATE TABLE daily_sales (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL,
  sale_date TEXT DEFAULT (date('now')),
  amount NUMERIC NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

#### masa_categories
```sql
CREATE TABLE masa_categories (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

#### notifications
```sql
CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT,
  target_role TEXT NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  message TEXT,
  data TEXT,
  table_number INTEGER,
  sound TEXT DEFAULT 'default-notification',
  is_read INTEGER DEFAULT 0,
  is_global INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
```

#### order_archives
```sql
CREATE TABLE order_archives (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL,
  original_order_id TEXT NOT NULL,
  table_id TEXT,
  total_amount NUMERIC,
  status TEXT DEFAULT 'archived',
  created_at TEXT NOT NULL,
  archived_at TEXT DEFAULT (datetime('now'))
);
```

#### order_items
```sql
CREATE TABLE order_items (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL,
  order_id TEXT,
  product_id TEXT,
  product_name TEXT,
  product_description TEXT,
  quantity INTEGER NOT NULL,
  price NUMERIC NOT NULL,
  total_price NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'pending',
  options TEXT DEFAULT '[]',
  product_options TEXT,
  special_note TEXT,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
```

#### order_items_with_details (view/de-normalize tablo)
```sql
CREATE TABLE order_items_with_details (
  id TEXT PRIMARY KEY,
  order_id TEXT,
  restaurant_id TEXT,
  product_id TEXT,
  product_name TEXT,
  product_description TEXT,
  product_base_price NUMERIC,
  quantity INTEGER,
  price NUMERIC,
  total_price NUMERIC,
  status TEXT,
  options TEXT,
  product_options TEXT,
  notes TEXT,
  special_note TEXT,
  created_at TEXT
);
```

#### orders
```sql
CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT,
  table_id TEXT,
  waiter_id TEXT,
  staff_id TEXT,
  session_id TEXT,
  status TEXT DEFAULT 'pending',
  note TEXT,
  notes TEXT,
  total_amount NUMERIC,
  payment_method TEXT,
  payment_received NUMERIC,
  change_amount NUMERIC,
  change NUMERIC,
  created_at TEXT DEFAULT (datetime('now'))
);
```

#### payments
```sql
CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT,
  order_id TEXT,
  table_id TEXT,
  cashier_id TEXT,
  staff_id TEXT,
  package_id TEXT,
  method TEXT,
  type TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  received_amount NUMERIC,
  change_amount NUMERIC,
  stripe_payment_intent_id TEXT,
  status TEXT DEFAULT 'pending',
  created_at TEXT DEFAULT (datetime('now'))
);
```

#### product_categories
```sql
CREATE TABLE product_categories (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT,
  name TEXT NOT NULL,
  description TEXT,
  color_hex TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

#### products
```sql
CREATE TABLE products (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT,
  category_id TEXT,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL,
  options TEXT DEFAULT '[]',
  category TEXT,
  image_url TEXT,
  sort_order INTEGER DEFAULT 0,
  is_available INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);
```

#### restaurants
```sql
CREATE TABLE restaurants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  address TEXT,
  logo_url TEXT,
  currency TEXT DEFAULT '₺',
  theme TEXT DEFAULT '{"accent":"#f5f5f5","primary":"#1a1a1a","secondary":"#d4af37"}',
  subscription_status TEXT DEFAULT 'trial',
  subscription_package TEXT,
  subscription_package_id TEXT,
  subscription_start TEXT DEFAULT (datetime('now')),
  subscription_end TEXT,
  trial_start_date TEXT DEFAULT (datetime('now')),
  trial_end_date TEXT,
  max_tables INTEGER DEFAULT 10,
  max_users INTEGER DEFAULT 3,
  table_limit INTEGER DEFAULT 3,
  table_count INTEGER DEFAULT 10,
  is_active INTEGER DEFAULT 1,
  password TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
```

#### session_cleanup_logs
```sql
CREATE TABLE session_cleanup_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cleanup_date TEXT DEFAULT (datetime('now')),
  sessions_deleted INTEGER DEFAULT 0,
  usage_limits_deleted INTEGER DEFAULT 0,
  message TEXT
);
```

#### staff
```sql
CREATE TABLE staff (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT,
  user_id TEXT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  password TEXT,
  role TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,
  created_by TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

#### subscription_packages
```sql
CREATE TABLE subscription_packages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL,
  period TEXT DEFAULT 'monthly',
  duration_days INTEGER DEFAULT 30,
  max_staff INTEGER DEFAULT 5,
  max_tables INTEGER NOT NULL,
  is_popular INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  features TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

#### table_categories
```sql
CREATE TABLE table_categories (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT,
  name TEXT NOT NULL,
  description TEXT,
  color_hex TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

#### tables
```sql
CREATE TABLE tables (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT,
  category_id TEXT,
  name TEXT,
  table_number INTEGER NOT NULL,
  status TEXT DEFAULT 'empty',
  order_locked INTEGER DEFAULT 0,
  current_order_id TEXT,
  qr_code TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
```

#### urunler (legacy)
```sql
CREATE TABLE urunler (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ad TEXT NOT NULL UNIQUE,
  kategori TEXT NOT NULL,
  fiyat NUMERIC NOT NULL,
  image_url TEXT,
  mevcut INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

#### user_sessions
```sql
CREATE TABLE user_sessions (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL UNIQUE,
  restaurant_id TEXT NOT NULL,
  table_id TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  last_activity TEXT DEFAULT (datetime('now')),
  expires_at TEXT DEFAULT (datetime('now','+1 day')),
  created_at TEXT DEFAULT (datetime('now'))
);
```

#### user_usage_limits
```sql
CREATE TABLE user_usage_limits (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  action_type TEXT NOT NULL,
  daily_limit INTEGER DEFAULT 5,
  action_count INTEGER DEFAULT 0,
  last_action_date TEXT DEFAULT (date('now')),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

#### users
```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  password TEXT,
  password_hash TEXT NOT NULL,
  role TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);
```

#### waiter_calls
```sql
CREATE TABLE waiter_calls (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL,
  table_id TEXT NOT NULL,
  table_number INTEGER NOT NULL,
  table_name TEXT NOT NULL,
  call_type TEXT DEFAULT 'garson',
  status TEXT DEFAULT 'pending',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

### 9.3 İndeksler

```sql
CREATE INDEX idx_orders_restaurant_id ON orders(restaurant_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_tables_restaurant_id ON tables(restaurant_id);
CREATE INDEX idx_staff_restaurant_role ON staff(restaurant_id, role);
CREATE INDEX idx_payments_restaurant_date ON payments(restaurant_id, created_at);
```

### 9.4 Başlangıç Scripti

```sql
.read schema.sql
INSERT INTO restaurants (id, name, email) VALUES ('resto-1', 'Demo Restoran', 'demo@restoran.local');
INSERT INTO staff (id, restaurant_id, first_name, last_name, email, role, password)
VALUES ('staff-admin-1','resto-1','Demo','Admin','admin@restoran.local','admin',hash_password('Admin123!'));
```

---

## 10. Gerçek Zamanlı Haberleşme Katmanı

### 10.1 Mesaj Tipleri

| Tip | Kullanım | Örnek Payload |
| --- | --- | --- |
| `auth` | Cihaz kimlik doğrulama | `{ "type":"auth","data":{"staffId":"...","role":"waiter","deviceId":"A1"}}` |
| `order_update` | Sipariş oluştur/güncelle | `{ "type":"order_update","data":{"orderId":"o1","status":"preparing"}}` |
| `waiter_call` | Masa çağrısı | `{ "type":"waiter_call","data":{"tableId":"t1","callType":"garson"}}` |
| `table_status_change` | Masa durum güncellemesi | `{ "type":"table_status_change","data":{"tableId":"t1","status":"busy"}}` |
| `sync_request` | Offline kuyruk gönderimi | `{ "type":"sync_request","data":{"since":"2025-11-20T10:00:00Z"}}` |
| `sync_response` | Delta veri | `{ "type":"sync_response","data":{"orders":[...]}}` |
| `notification` | Global/local bildirim | `{ "type":"notification","data":{"title":"Yeni sipariş"}}` |

### 10.2 WebSocket Yaşam Döngüsü

1. İstemci `socket.connect()` → `auth` mesajı.
2. Sunucu cihazı register eder, role-based oda oluşturur.
3. Sunucu heartbeat (`ping`/`pong`) 15 sn.
4. Bağlantı düşerse 3 sn → 5 sn → 10 sn exponential backoff.

### 10.3 Mesaj Doğrulama Akışı

```mermaid
sequenceDiagram
    participant Client
    participant Server
    Client->>Server: auth {token, deviceId}
    Server->>Server: token doğrula, rol ata
    Server-->>Client: auth_ack {sessionId}
    Client->>Server: order_update {sessionId,...}
    Server-->>Client: ack / err
```

---

## 11. Güvenlik, Kimlik Doğrulama ve Yetkilendirme

- **Hashleme**: Argon2id (salt + pepper). `hash_password()` stored procedure ile.
- **JWT**: Yerel sunucu `HS512` imzalı token üretir, payload’da `restaurant_id`, `role`, `device_id`.
- **Rol Bazlı Yetki**:
  - Admin: tüm uçlara erişim.
  - Waiter: `orders`, `tables`, `waiter_calls`.
  - Kitchen: sadece `orders` read/update (hazırlama).
  - Cashier: `payments`, `orders`.
  - Havale (opsiyonel): `bank_transfer_payments`.
- **Veri Şifreleme**:
  - Dinlemeye karşı TLS (self-signed) veya WPA3 ağ şifrelemesi zorunlu.
  - Veritabanı `SQLCipher` ile şifrelenebilir (opsiyonel).
- **Cihaz Kaydı**:
  - İlk girişte cihaza `device_secret` verilir; future logins bu secret ile yapılır.

---

## 12. Bildirim, Ses ve Offline Davranışı

### 12.1 Ses Sistemi

- `audioLoop.ts`: sipariş, çağrı, hata için farklı `.mp3` dosyaları preload.
- Mutfak: Yeni sipariş ses döngüsü, buton ile sessize alınabilir.
- Kasa: Ödeme hatası → kısa alarm.

### 12.2 Bildirim Katmanı

- Sonner toast ayarları:
  ```tsx
  <Toaster
    position="top-right"
    expand={false}
    richColors
    closeButton
    toastOptions={{
      style: { background: 'rgba(40,40,50,0.9)', color: '#fff', border: '1px solid rgba(255,255,255,0.15)' }
    }}
  />
  ```
- Push izinleri: Mobilde devre dışı, sadece uygulama içi.

### 12.3 Offline Politika

- `indexedDB (localforage)` ile `orders`, `tables` snapshot.
- Retry mekanizması: 5 denemeye kadar.
- Kullanıcıya sarı banner + “Yeniden Bağlan” butonu.

---

## 13. Kurulum, Konfigürasyon ve Dağıtım

### 13.1 Ana Terminal

```bash
git clone https://github.com/adistoo/restoran-adisyon-local.git
cd restoran-adisyon-local
cp .env.example .env.local   # DB yolu, JWT secret, TLS cert
npm install
npm run init-db              # SQLite schema + seed
npm run build
npm run start:server         # API + WebSocket
```

- **Servis Olarak Çalıştırma**: PM2 veya systemd.
- **DB Dizini**: `data/restoran.db` (WAL açık).

### 13.2 İstemci (Web)

```bash
npm run dev -- --host 0.0.0.0 --port 4173
# üretim
npm run build && npm run preview
```

- `.env.client`:
  ```
  VITE_API_URL=http://192.168.1.10:8080/api
  VITE_WS_URL=ws://192.168.1.10:8080/ws
  ```

### 13.3 Mobil Paketleme

- Capacitor:
  ```bash
  npm run build
  npx cap sync android
  npx cap open android
  ```
- İnternetsiz kullanım için `capacitor.config.ts` de `server: { url: "" }`.

---

## 14. İzleme, Test, Bakım ve Yedekleme

| Alan | Detay |
| --- | --- |
| **Loglama** | Winston + günlük rotasyonu, `logs/*.log`. |
| **Sağlık Kontrolü** | `GET /api/health` (DB, WS, disk). |
| **Unit Test** | Vitest (React), Jest (Node). |
| **E2E Test** | Playwright: masa akışı, offline senaryosu. |
| **Yedekleme** | `backup/full` klasörü, son 7 gün `.db`, son 30 gün `.sql`. |
| **Geri Yükleme** | `npm run restore -- --file backups/2025-11-20.sql`. |
| **Bakım** | Haftalık indeks analizi, aylık vacuum. |

### 14.1 Test Senaryoları

- **Garson akışı**: Masa seç → ürün ekle → offline mod simülasyonu.
- **Mutfak**: Aynı siparişi iki cihaz aynı anda güncelleme (kilit testi).
- **Kasa**: İptal + tekrar ödeme, para üstü doğruluğu.
- **Yönetim**: Rapor tarih filtreleri, CSV export.

---

## 15. Gelişim Yol Haritası ve Riskler

| Özellik | Açıklama | Durum |
| --- | --- | --- |
| P2P fallback | Ana terminal down olduğunda ikinci cihazın takeover yapması | Planlama |
| BLE/NFC entegrasyonu | Masa cihazlarını hızlı eşleştirme | Araştırma |
| Otomatik güncelleme | OTA paket dağıtımı | Devam ediyor |
| Çok şubeli senaryo | Şubeler arası replikasyon | Sonraki faz |

**Riskler**:
- Aynı ağda bandwidth tıkanması → QoS önerilir.
- Tablet bataryaları → minimum %20 uyarısı.
- Yetkisiz cihaz erişimi → MAC filtre + WPA3 önerisi.

---

## 16. Ekler

### 16.1 Örnek Config Dosyası

```ini
# config/server.env
PORT=8080
DB_PATH=./data/restoran.db
JWT_SECRET=super-secret-key
SSL_KEY=./certs/server.key
SSL_CERT=./certs/server.crt
BACKUP_DIR=./backups
```

### 16.2 Örnek Masa QR İçeriği

```
restoran-adisyon://table?restaurant_id=resto-1&table_id=table-12
```

### 16.3 Performans Tavsiyeleri

- WebSocket için `permessage-deflate` aktif.
- React memo + `useDeferredValue` ile büyük liste optimizasyonu.
- SQLite WAL + `PRAGMA synchronous=NORMAL`.

---

Bu dokümantasyon, restoran adisyon uygulamasının Supabase olmaksızın **aynı tasarım, aynı davranış ve eksiksiz SQL şeması** ile yerel ağda nasıl çalışacağını profesyonel seviyede tanımlar. Buradaki adımları izleyerek, tüm cihazlar yalnızca restoranın WiFi ağına bağlıyken gerçek zamanlı sipariş yönetimini sorunsuzca sürdürebilir. tüm modüller, CSS kuralları, mantık akışları ve bakım süreçleri birebir açıklanmıştır.

