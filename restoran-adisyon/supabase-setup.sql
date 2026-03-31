-- ✅ **Supabase Veritabanı - Hatasız & Profesyonel Kurulum**

-- 1. Tüm tabloları ve RLS'leri sil
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS tables CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS restaurants CASCADE;

-- 2. Restoranlar Tablosu
CREATE TABLE restaurants (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    subscription_status VARCHAR(20) DEFAULT 'trial',
    trial_end_date TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days'),
    max_tables INTEGER DEFAULT 10,
    max_users INTEGER DEFAULT 3,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Kullanıcılar Tablosu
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

-- 3.1. Personel Tablosu (staff)
CREATE TABLE staff (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) CHECK (role IN ('admin', 'cashier', 'waiter', 'kitchen')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Kategoriler Tablosu
CREATE TABLE categories (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(20) CHECK (type IN ('product', 'table')),
    subcategories JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Ürünler Tablosu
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
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Masalar Tablosu
CREATE TABLE tables (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    table_number INTEGER NOT NULL,
    name VARCHAR(100),
    category VARCHAR(100),
    status VARCHAR(20) DEFAULT 'empty',
    current_order_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Siparişler Tablosu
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
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Ödemeler Tablosu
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

-- 9. Günlük Ciro Tablosu
CREATE TABLE daily_revenues (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    total_revenue DECIMAL(10,2) DEFAULT 0,
    order_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(restaurant_id, date)
);

-- Tüm tablolar için RLS'yi aktif et
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_revenues ENABLE ROW LEVEL SECURITY;

-- JWT'den restaurant_id almak için fonksiyon
CREATE OR REPLACE FUNCTION get_restaurant_id()
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    restaurant_uuid UUID;
BEGIN
    -- JWT'den restaurant_id'yi al
    restaurant_uuid := (auth.jwt() ->> 'restaurant_id')::UUID;
    
    IF restaurant_uuid IS NULL THEN
        RAISE EXCEPTION 'Restaurant ID not found in JWT';
    END IF;
    
    RETURN restaurant_uuid;
END;
$$;

-- Fonksiyonu kullanmak için
CREATE OR REPLACE FUNCTION set_restaurant_id()
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM set_config('app.restaurant_id', get_restaurant_id()::TEXT, true);
END;
$$;

-- Auth trigger
CREATE OR REPLACE FUNCTION set_restaurant_id_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    PERFORM set_restaurant_id();
    RETURN NEW;
END;
$$;

-- Trigger'ı auth.users'a ekle
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION set_restaurant_id_trigger();

-- 1. RESTORANLAR - Sadece kendi restoranı görebilir
CREATE POLICY "Restaurants can view own data"
ON restaurants FOR SELECT
USING (id = current_setting('app.restaurant_id')::UUID);

-- 2. KULLANICILAR - Sadece kendi restoranın kullanıcıları
CREATE POLICY "Users view own restaurant"
ON users FOR SELECT
USING (restaurant_id = current_setting('app.restaurant_id')::UUID);

CREATE POLICY "Users insert for own restaurant"
ON users FOR INSERT
WITH CHECK (restaurant_id = current_setting('app.restaurant_id')::UUID);

CREATE POLICY "Users update for own restaurant"
ON users FOR UPDATE
USING (restaurant_id = current_setting('app.restaurant_id')::UUID);

-- Staff politikaları - Restoran bazlı
CREATE POLICY "Staff view own restaurant"
ON staff FOR SELECT
USING (restaurant_id = current_setting('app.restaurant_id')::UUID);

CREATE POLICY "Staff insert for own restaurant"
ON staff FOR INSERT
WITH CHECK (restaurant_id = current_setting('app.restaurant_id')::UUID);

CREATE POLICY "Staff update for own restaurant"
ON staff FOR UPDATE
USING (restaurant_id = current_setting('app.restaurant_id')::UUID);

-- 3. KATEGORİLER - Restoran bazlı
CREATE POLICY "Categories view own restaurant"
ON categories FOR ALL
USING (restaurant_id = current_setting('app.restaurant_id')::UUID)
WITH CHECK (restaurant_id = current_setting('app.restaurant_id')::UUID);

-- 4. ÜRÜNLER - Restoran bazlı
CREATE POLICY "Products view own restaurant"
ON products FOR ALL
USING (restaurant_id = current_setting('app.restaurant_id')::UUID)
WITH CHECK (restaurant_id = current_setting('app.restaurant_id')::UUID);

-- 5. MASALAR - Restoran bazlı
CREATE POLICY "Tables view own restaurant"
ON tables FOR ALL
USING (restaurant_id = current_setting('app.restaurant_id')::UUID)
WITH CHECK (restaurant_id = current_setting('app.restaurant_id')::UUID);

-- 6. SİPARİŞLER - Restoran bazlı
CREATE POLICY "Orders view own restaurant"
ON orders FOR ALL
USING (restaurant_id = current_setting('app.restaurant_id')::UUID)
WITH CHECK (restaurant_id = current_setting('app.restaurant_id')::UUID);

-- 7. ÖDEMELER - Restoran bazlı
CREATE POLICY "Payments view own restaurant"
ON payments FOR ALL
USING (restaurant_id = current_setting('app.restaurant_id')::UUID)
WITH CHECK (restaurant_id = current_setting('app.restaurant_id')::UUID);

-- 8. GÜNLÜK CİRO - Restoran bazlı
CREATE POLICY "Revenue view own restaurant"
ON daily_revenues FOR ALL
USING (restaurant_id = current_setting('app.restaurant_id')::UUID)
WITH CHECK (restaurant_id = current_setting('app.restaurant_id')::UUID);

-- Restaurant context'i ayarlamak için fonksiyon
CREATE OR REPLACE FUNCTION set_restaurant_context(restaurant_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    PERFORM set_config('app.restaurant_id', restaurant_id::TEXT, true);
END;
$$;

-- Personel girişi için fonksiyon
CREATE OR REPLACE FUNCTION direct_staff_login(staff_email TEXT, staff_password TEXT)
RETURNS TABLE (
    id UUID,
    restaurant_id UUID,
    email TEXT,
    first_name TEXT,
    last_name TEXT,
    role TEXT,
    is_active BOOLEAN,
    created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        s.id, 
        s.restaurant_id, 
        s.email, 
        s.first_name, 
        s.last_name, 
        s.role, 
        s.is_active, 
        s.created_at
    FROM 
        staff s
    WHERE 
        LOWER(s.email) = LOWER(staff_email) 
        AND s.password = staff_password
        AND s.is_active = true;
END;
$$;

-- Test verisi ekle
INSERT INTO restaurants (name, email, subscription_status, trial_end_date) 
VALUES ('Test Restoran', 'test@restoran.com', 'trial', NOW() + INTERVAL '7 days');

-- Test kullanıcısı oluştur
INSERT INTO users (restaurant_id, email, password_hash, role, full_name) 
VALUES (
  (SELECT id FROM restaurants WHERE email = 'test@restoran.com'),
  'admin@test.com',
  'auth_managed',
  'admin',
  'Admin User'
);

-- Test personelleri oluştur
INSERT INTO staff (restaurant_id, email, password, first_name, last_name, role) 
VALUES 
(
  (SELECT id FROM restaurants WHERE email = 'test@restoran.com'),
  'waiter@test.com',
  '123456',
  'Garson',
  'Test',
  'waiter'
),
(
  (SELECT id FROM restaurants WHERE email = 'test@restoran.com'),
  'cashier@test.com',
  '123456',
  'Kasiyer',
  'Test',
  'cashier'
),
(
  (SELECT id FROM restaurants WHERE email = 'test@restoran.com'),
  'kitchen@test.com',
  '123456',
  'Mutfak',
  'Test',
  'kitchen'
),
(
  (SELECT id FROM restaurants WHERE email = 'test@restoran.com'),
  'sedat@gmail.com',
  '123456',
  'Sedat',
  'Kullanıcı',
  'waiter'
);

-- Test masaları oluştur
INSERT INTO tables (restaurant_id, table_number, name, status)
SELECT 
  (SELECT id FROM restaurants WHERE email = 'test@restoran.com'),
  n,
  'Masa ' || n,
  'empty'
FROM generate_series(1, 10) AS n;

-- Masa durumu güncelleme fonksiyonu - Restoran ID kontrolü ile
CREATE OR REPLACE FUNCTION update_table_status(p_table_id UUID, p_status TEXT, p_restaurant_id UUID DEFAULT NULL)
RETURNS BOOLEAN AS $$
DECLARE
  success BOOLEAN := FALSE;
  v_restaurant_id UUID;
  v_table_exists BOOLEAN;
BEGIN
  -- Eğer restoran ID verilmediyse, tablodan al
  IF p_restaurant_id IS NULL THEN
    -- Önce masa ID'sinin geçerli olup olmadığını kontrol et
    SELECT EXISTS(SELECT 1 FROM tables WHERE id = p_table_id) INTO v_table_exists;
    
    IF NOT v_table_exists THEN
      RAISE EXCEPTION 'Masa bulunamadı: %', p_table_id;
      RETURN FALSE;
    END IF;
    
    -- Masanın ait olduğu restoran ID'sini al
    SELECT restaurant_id INTO v_restaurant_id
    FROM tables
    WHERE id = p_table_id;
  ELSE
    -- Verilen restoran ID'sini kullan
    v_restaurant_id := p_restaurant_id;
  END IF;
  
  -- Masa durumunu güncelle - restoran ID kontrolü ile
  UPDATE tables
  SET status = p_status
  WHERE id = p_table_id
  AND restaurant_id = v_restaurant_id;
  
  IF FOUND THEN
    success := TRUE;
  END IF;
  
  RETURN success;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Hata giderme komutları
/*
-- 1. Tüm RLS'leri kontrol et
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE rowsecurity = true;

-- 2. Politikaları göster
SELECT schemaname, tablename, policyname, permissive, roles, cmd 
FROM pg_policies 
ORDER BY tablename, policyname;

-- 3. Eğer hata alırsan RLS'yi geçici kapat
ALTER TABLE restaurants DISABLE ROW LEVEL SECURITY;
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
-- Diğer tablolar için de aynısı

-- 4. Tekrar aktif et
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
-- Diğer tablolar için de aynısı
*/

