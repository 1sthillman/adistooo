# Restoran Adisyon Uygulaması - PRD (Product Requirements Document)

## Proje Özeti
Profesyonel, modern ve responsive tasarımlı, Supabase altyapılı kompleks restoran adisyon ve sipariş yönetim uygulaması.

## 1. Sistem Mimarisi

### 1.1 Teknoloji Stack
- **Frontend**: React.js (v18+) + TypeScript
- **Styling**: TailwindCSS + Framer Motion (animasyonlar)
- **State Management**: Zustand
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Real-time**: Supabase Realtime
- **UI Library**: HeadlessUI + RadixUI
- **Icons**: Lucide React
- **Form Validation**: React Hook Form + Zod

### 1.2 Veritabanı Şeması

```typescript
// Restoranlar
interface Restaurant {
  id: string
  name: string
  email: string
  phone: string
  address: string
  subscription_status: 'trial' | 'active' | 'expired'
  trial_end_date: Date
  created_at: Date
  updated_at: Date
}

// Kullanıcılar
interface User {
  id: string
  restaurant_id: string
  email: string
  role: 'admin' | 'cashier' | 'waiter' | 'kitchen'
  full_name: string
  phone: string
  is_active: boolean
  created_at: Date
}

// Masalar
interface Table {
  id: string
  restaurant_id: string
  table_number: number
  name: string
  category: string
  status: 'empty' | 'occupied' | 'ready' | 'served'
  current_order_id?: string
  created_at: Date
  updated_at: Date
}

// Kategoriler
interface Category {
  id: string
  restaurant_id: string
  name: string
  type: 'product' | 'table'
  subcategories?: string[] // JSON array
  created_at: Date
}

// Ürünler
interface Product {
  id: string
  restaurant_id: string
  category_id: string
  name: string
  description: string
  price: number
  image_url?: string
  is_available: boolean
  options?: string[] // JSON array
  created_at: Date
  updated_at: Date
}

// Siparişler
interface Order {
  id: string
  restaurant_id: string
  table_id: string
  waiter_id: string
  items: OrderItem[]
  status: 'pending' | 'preparing' | 'ready' | 'delivered' | 'paid'
  total_amount: number
  payment_method?: 'cash' | 'card'
  payment_received?: number
  change_amount?: number
  notes?: string
  created_at: Date
  updated_at: Date
}

interface OrderItem {
  id: string
  product_id: string
  product_name: string
  quantity: number
  price: number
  notes?: string
  options?: string[]
  status: 'pending' | 'preparing' | 'ready' | 'delivered'
}

// Ödemeler
interface Payment {
  id: string
  restaurant_id: string
  order_id: string
  cashier_id: string
  amount: number
  method: 'cash' | 'card'
  received_amount?: number
  change_amount?: number
  created_at: Date
}

// Analytics
interface DailyRevenue {
  id: string
  restaurant_id: string
  date: Date
  total_revenue: number
  order_count: number
  created_at: Date
}
```

## 2. Kullanıcı Türleri ve Yetkiler

### 2.1 Admin (Yönetici)
- Restoran bilgilerini yönetme
- Personel ekleme/silme/düzenleme
- Ürün ve kategori yönetimi
- Masa kategorisi yönetimi
- Raporlama ve analiz
- Abonelik durumu görüntüleme

### 2.2 Garson
- Masa durumu görüntüleme
- Sipariş oluşturma
- Masa değiştirme
- Sipariş teslimi
- Müşteri hizmeti

### 2.3 Mutfak Personeli
- Gelen siparişleri görüntüleme
- Sipariş durumu güncelleme
- Sadece yeni eklenen ürünleri görme

### 2.4 Kasiyer
- Ödeme alma
- Nakit para üstü hesaplama
- Günlük ciro raporu
- Tüm sipariş geçmişini görme

## 3. Özellik Detayları

### 3.1 Kayıt ve Abonelik Sistemi

#### İlk Kayıt Akışı:
1. Restoran bilgileri ile kayıt
2. Otomatik 10 masa oluşturma
3. 7 günlük deneme süresi başlatma
4. Deneme bitiminde:
   - Tüm panellerde "Deneme süreniz bitti" ekranı
   - Ödeme yapılmadıkça hiçbir işlem yapılamaz
   - Stripe ile ödeme entegrasyonu

### 3.2 Masa Yönetimi

#### Masa Durumları ve Renkleri:
- **Boş**: Mavi (#3B82F6) - Glassmorphism efekti
- **Dolu**: Mor (#8B5CF6) - Glassmorphism efekti
- **Hazır**: Yeşil (#10B981) - Glassmorphism efekti
- **Servis Edildi**: Turuncu (#F59E0B) - Glassmorphism efekti

#### Masa Animasyonları:
- Hover: Scale efekti
- Tıklama: Ripple efekti
- Durum değişikliği: Smooth transition

### 3.3 Sipariş Akışı

#### Garson Paneli:
1. Masa seç → Ürün seç → Not ekle → Siparişi gönder
2. Mutfak bildirimi → Hazır bildirimi → Teslim al → Servis et
3. Yeni sipariş ekleme: "Yeni sipariş ver" butonu

#### Mutfak Paneli:
- Sadece yeni eklenen ürünleri göster
- "Hazır" butonu ile bildirim
- Ürün bazlı filtreleme

#### Kasiyer Paneli:
- Tüm sipariş geçmişini gör
- Ödeme alma (Nakit/Kredi Kartı)
- Para üstü hesaplama
- Ödeme sonrası masa boşaltma

### 3.4 Masa Değiştirme Özelliği

1. Servis edilmiş masaya tıkla
2. "Masa değiştir" butonu
3. Boş masaları göster (Modal)
4. Yeni masa seç → "Taşı" butonu
5. Tüm siparişler yeni masaya taşınır

### 3.5 Raporlama ve Analiz

- **Günlük Ciro**: 24 saatlik veri
- **En çok sipariş alan garson**
- **En çok satılan ürünler**
- **Masa kullanım oranları**

## 4. UI/UX Tasarım Özellikleri

### 4.1 Glassmorphism Tasarım
```css
.glass-card {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.37);
}
```

### 4.2 Responsive Tasarım
- **Mobile**: 320px+
- **Tablet**: 768px+
- **Desktop**: 1024px+
- **Large Desktop**: 1440px+

### 4.3 Animasyonlar ve Geçişler
- Page transitions
- Loading skeletons
- Success/error toasts
- Smooth scrolling
- Micro-interactions

## 5. Teknik Gereksinimler

### 5.1 Supabase Konfigürasyonu

```sql
-- Enable Row Level Security
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can only see their restaurant data" ON tables
  FOR ALL USING (restaurant_id = auth.jwt()->>'restaurant_id');

-- Realtime Subscriptions
CREATE PUBLICATION restaurant_updates FOR ALL TABLES;
```

### 5.2 API Yapısı

```typescript
// Supabase fonksiyonları
const supabaseFunctions = {
  // Auth
  registerRestaurant: async (data: RestaurantData) => { },
  login: async (email: string, password: string) => { },
  
  // Tables
  getTables: async (restaurantId: string) => { },
  createTable: async (table: TableData) => { },
  updateTableStatus: async (tableId: string, status: TableStatus) => { },
  
  // Orders
  createOrder: async (order: OrderData) => { },
  updateOrderItemStatus: async (itemId: string, status: OrderItemStatus) => { },
  
  // Payments
  processPayment: async (payment: PaymentData) => { },
  getDailyRevenue: async (restaurantId: string, date: Date) => { },
}
```

## 6. Güvenlik ve Performans

### 6.1 Güvenlik
- JWT token authentication
- Row Level Security (RLS)
- Rate limiting
- Input validation
- XSS protection

### 6.2 Performans
- Lazy loading
- Image optimization
- Code splitting
- Caching strategies
- PWA support

## 7. Test Senaryoları

### 7.1 Kullanıcı Testleri
- [ ] Restoran kaydı ve deneme süresi
- [ ] Masa oluşturma ve yönetimi
- [ ] Sipariş akışı testi
- [ ] Masa değiştirme testi
- [ ] Ödeme işlemleri testi
- [ ] Abonelik sonrası erişim testi

### 7.2 Responsive Testler
- [ ] Mobile uyumluluk
- [ ] Tablet uyumluluk
- [ ] Desktop uyumluluk
- [ ] Touch interactions

## 8. Deployment

### 8.1 Production Setup
- Vercel deployment
- Supabase production
- Environment variables
- CDN integration
- Monitoring setup

### 8.2 CI/CD Pipeline
- GitHub Actions
- Automated testing
- Staging environment
- Production deployment

## 9. Gelecek Geliştirmeler

- [ ] Multi-language support
- [ ] QR Code menu
- [ ] Kitchen display system
- [ ] Customer mobile app
- [ ] Inventory management
- [ ] Staff scheduling
- [ ] Advanced analytics
- [ ] Loyalty program
- [ ] Online ordering integration
VE MCP SUPABASE ÇAĞIR VE BUNLARI YAP 
# 1️⃣ SUPABASE VERİTABANI KURULUMU

## Supabase Dashboard'da Yapılacaklar:

### 1.1 Tabloları Oluştur
```sql
-- Restoranlar tablosu
CREATE TABLE restaurants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20),
  address TEXT,
  subscription_status VARCHAR(20) DEFAULT 'trial',
  trial_end_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Kullanıcılar tablosu
CREATE TABLE users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) CHECK (role IN ('admin', 'cashier', 'waiter', 'kitchen')),
  full_name VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Masalar tablosu
CREATE TABLE tables (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  table_number INTEGER NOT NULL,
  name VARCHAR(100),
  category VARCHAR(100),
  status VARCHAR(20) DEFAULT 'empty',
  current_order_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Kategoriler tablosu
CREATE TABLE categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(20) CHECK (type IN ('product', 'table')),
  subcategories JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ürünler tablosu
CREATE TABLE products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  image_url TEXT,
  is_available BOOLEAN DEFAULT true,
  options JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Siparişler tablosu
CREATE TABLE orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  table_id UUID REFERENCES tables(id),
  waiter_id UUID REFERENCES users(id),
  items JSONB NOT NULL DEFAULT '[]',
  status VARCHAR(20) DEFAULT 'pending',
  total_amount DECIMAL(10,2),
  payment_method VARCHAR(20),
  payment_received DECIMAL(10,2),
  change_amount DECIMAL(10,2),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ödemeler tablosu
CREATE TABLE payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id),
  cashier_id UUID REFERENCES users(id),
  amount DECIMAL(10,2) NOT NULL,
  method VARCHAR(20) CHECK (method IN ('cash', 'card')),
  received_amount DECIMAL(10,2),
  change_amount DECIMAL(10,2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Günlük ciro tablosu
CREATE TABLE daily_revenues (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  total_revenue DECIMAL(10,2) DEFAULT 0,
  order_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(restaurant_id, date)
);
```

### 1.2 RLS Policies
```sql
-- Enable RLS
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_revenues ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can see their restaurant data" ON tables
  FOR ALL USING (restaurant_id = current_setting('app.restaurant_id')::UUID);

CREATE POLICY "Users can see their restaurant products" ON products
  FOR ALL USING (restaurant_id = current_setting('app.restaurant_id')::UUID);

CREATE POLICY "Users can see their restaurant orders" ON orders
  FOR ALL USING (restaurant_id = current_setting('app.restaurant_id')::UUID);
```

---

# 2️⃣ REACT PROJESİ BAŞLATMA

## Terminal Komutları:
```bash
# Proje oluştur
npm create vite@latest restoran-adisyon -- --template react-ts
cd restoran-adisyon

# Gerekli paketleri yükle
npm install
npm install @supabase/supabase-js
npm install zustand
npm install react-router-dom
npm install @headlessui/react
npm install @radix-ui/react-dialog
npm install @radix-ui/react-dropdown-menu
npm install framer-motion
npm install react-hook-form
npm install zod
npm install @hookform/resolvers
npm install lucide-react
npm install clsx
npm install tailwind-merge
npm install date-fns
npm install sonner
```

## tailwind.config.js:
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        }
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
```

## src/lib/supabase.ts:
```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```

---

# 3️⃣ LOGIN/REGISTER SAYFALARI

## src/pages/Login.tsx:
```typescript
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuthStore } from '../stores/authStore'
import { useNavigate } from 'react-router-dom'

const loginSchema = z.object({
  email: z.string().email('Geçerli bir email girin'),
  password: z.string().min(6, 'Şifre en az 6 karakter olmalı'),
})

type LoginForm = z.infer<typeof loginSchema>

export function Login() {
  const [isRegister, setIsRegister] = useState(false)
  const login = useAuthStore((state) => state.login)
  const register = useAuthStore((state) => state.register)
  const navigate = useNavigate()

  const {
    register: registerField,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginForm) => {
    try {
      if (isRegister) {
        await register(data)
      } else {
        await login(data)
      }
      navigate('/dashboard')
    } catch (error) {
      console.error(error)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="glass-card p-8 rounded-2xl w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-8">
          {isRegister ? 'Kayıt Ol' : 'Giriş Yap'}
        </h1>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Email</label>
            <input
              {...registerField('email')}
              type="email"
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500"
            />
            {errors.email && (
              <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Şifre</label>
            <input
              {...registerField('password')}
              type="password"
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500"
            />
            {errors.password && (
              <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition"
          >
            {isRegister ? 'Kayıt Ol' : 'Giriş Yap'}
          </button>
        </form>

        <button
          onClick={() => setIsRegister(!isRegister)}
          className="mt-4 text-blue-500 hover:underline"
        >
          {isRegister ? 'Zaten hesabınız var mı?' : 'Hesap oluştur'}
        </button>
      </div>
    </div>
  )
}
```

## src/stores/authStore.ts:
```typescript
import { create } from 'zustand'
import { supabase } from '../lib/supabase'

interface AuthStore {
  user: any
  restaurant: any
  login: (credentials: { email: string; password: string }) => Promise<void>
  register: (data: { email: string; password: string }) => Promise<void>
  logout: () => Promise<void>
  checkSubscription: () => boolean
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  restaurant: null,

  login: async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error
    
    // Kullanıcı rolünü ve restoran bilgilerini al
    const { data: userData } = await supabase
      .from('users')
      .select('*, restaurants(*)')
      .eq('id', data.user.id)
      .single()
    
    set({ user: userData, restaurant: userData.restaurants })
  },

  register: async ({ email, password }) => {
    // Restoran kaydı ve deneme süresi başlatma
    const trialEndDate = new Date()
    trialEndDate.setDate(trialEndDate.getDate() + 7)

    const { data: restaurant } = await supabase
      .from('restaurants')
      .insert({
        name: 'Yeni Restoran',
        email,
        subscription_status: 'trial',
        trial_end_date: trialEndDate.toISOString(),
      })
      .select()
      .single()

    // Admin kullanıcı oluştur
    await supabase.from('users').insert({
      restaurant_id: restaurant.id,
      email,
      password_hash: password, // Hashlenecek
      role: 'admin',
      full_name: 'Admin',
    })

    // İlk 10 masayı oluştur
    const tables = Array.from({ length: 10 }, (_, i) => ({
      restaurant_id: restaurant.id,
      table_number: i + 1,
      name: `Masa ${i + 1}`,
      category: 'Ana Kat',
    }))
    
    await supabase.from('tables').insert(tables)
  },

  logout: async () => {
    await supabase.auth.signOut()
    set({ user: null, restaurant: null })
  },

  checkSubscription: () => {
    // Deneme süresi kontrolü
    return true
  },
}))
```

---

# 4️⃣ ADMIN PANELİ

## src/pages/AdminDashboard.tsx:
```typescript
import { useState } from 'react'
import { useAuthStore } from '../stores/authStore'
import { UsersSection } from '../components/admin/UsersSection'
import { ProductsSection } from '../components/admin/ProductsSection'
import { TablesSection } from '../components/admin/TablesSection'
import { ReportsSection } from '../components/admin/ReportsSection'

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('users')
  const { restaurant } = useAuthStore()

  // Deneme süresi kontrolü
  if (restaurant?.subscription_status === 'expired') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Deneme Süreniz Bitti</h1>
          <p className="text-gray-600 mb-4">Devam etmek için ödeme yapmanız gerekiyor</p>
          <button className="bg-blue-500 text-white px-6 py-2 rounded-lg">
            Ödeme Yap
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <h1 className="text-3xl font-bold">Yönetim Paneli</h1>
            <div className="text-sm text-gray-500">
              {restaurant?.subscription_status === 'trial' && (
                <span>Deneme: {new Date(restaurant.trial_end_date).toLocaleDateString()}</span>
              )}
            </div>
          </div>
          
          <nav className="flex space-x-8">
            {[
              { id: 'users', label: 'Personel' },
              { id: 'products', label: 'Ürünler' },
              { id: 'tables', label: 'Masalar' },
              { id: 'reports', label: 'Raporlar' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {activeTab === 'users' && <UsersSection />}
        {activeTab === 'products' && <ProductsSection />}
        {activeTab === 'tables' && <TablesSection />}
        {activeTab === 'reports' && <ReportsSection />}
      </div>
    </div>
  )
}
```

## src/components/admin/ProductsSection.tsx:
```typescript
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../stores/authStore'
import { Plus, Image as ImageIcon } from 'lucide-react'

interface ProductForm {
  name: string
  description: string
  price: number
  category_id: string
  is_available: boolean
}

export function ProductsSection() {
  const { restaurant } = useAuthStore()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [showModal, setShowModal] = useState(false)

  const { register, handleSubmit, reset } = useForm<ProductForm>()

  const loadProducts = async () => {
    const { data } = await supabase
      .from('products')
      .select('*, categories(*)')
      .eq('restaurant_id', restaurant?.id)
    setProducts(data || [])
  }

  const loadCategories = async () => {
    const { data } = await supabase
      .from('categories')
      .select('*')
      .eq('restaurant_id', restaurant?.id)
      .eq('type', 'product')
    setCategories(data || [])
  }

  const onSubmit = async (data: ProductForm) => {
    await supabase.from('products').insert({
      ...data,
      restaurant_id: restaurant?.id,
    })
    reset()
    setShowModal(false)
    loadProducts()
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Ürünler</h2>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-blue-500 text-white px-4 py-2 rounded-lg"
        >
          <Plus size={20} />
          Yeni Ürün
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map((product: any) => (
          <div key={product.id} className="glass-card p-4">
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} className="w-full h-48 object-cover rounded-lg mb-4" />
            ) : (
              <div className="w-full h-48 bg-gray-200 rounded-lg mb-4 flex items-center justify-center">
                <ImageIcon size={48} className="text-gray-400" />
              </div>
            )}
            <h3 className="font-semibold text-lg">{product.name}</h3>
            <p className="text-gray-600 text-sm">{product.description}</p>
            <p className="text-2xl font-bold mt-2">{product.price}₺</p>
          </div>
        ))}
      </div>

      {/* Yeni Ürün Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Yeni Ürün Ekle</h3>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <input
                {...register('name')}
                placeholder="Ürün Adı"
                className="w-full p-2 border rounded"
              />
              <textarea
                {...register('description')}
                placeholder="Açıklama"
                className="w-full p-2 border rounded"
              />
              <input
                {...register('price')}
                type="number"
                step="0.01"
                placeholder="Fiyat"
                className="w-full p-2 border rounded"
              />
              <select {...register('category_id')} className="w-full p-2 border rounded">
                <option value="">Kategori Seçin</option>
                {categories.map((cat: any) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
              <button type="submit" className="w-full bg-blue-500 text-white p-2 rounded">
                Kaydet
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
```

## .env dosyası:
```bash
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**Kurulum için:**
1. Supabase'de yukarıdaki SQL'leri çalıştır
2. `.env` dosyasını doldur
3. `npm run dev` ile başlat
