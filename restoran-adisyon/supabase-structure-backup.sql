-- Restoran Adisyon Veritabanı Yapısı Dökümü
-- Tarih: 5 Ekim, 2025
-- Veritabanı: kqbmcbpzojkcmbgjflsi

-- TABLOLAR --

CREATE TABLE IF NOT EXISTS public.admin_users (
  created_at timestamp with time zone DEFAULT now(), 
  is_active boolean DEFAULT true, 
  id uuid NOT NULL DEFAULT uuid_generate_v4(), 
  password text NOT NULL, 
  email text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.bank_transfer_payments (
  sender_name text NOT NULL, 
  sender_note text, 
  status text NOT NULL DEFAULT 'pending'::text, 
  admin_note text, 
  updated_at timestamp with time zone NOT NULL DEFAULT now(), 
  created_at timestamp with time zone NOT NULL DEFAULT now(), 
  transfer_date date NOT NULL, 
  id uuid NOT NULL DEFAULT uuid_generate_v4(), 
  transfer_reference text, 
  email text, 
  restaurant_name text, 
  package_id text, 
  amount numeric NOT NULL, 
  restaurant_id uuid NOT NULL, 
  bank_name text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.calls (
  table_id uuid NOT NULL, 
  restaurant_id uuid NOT NULL, 
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  type text NOT NULL, 
  status text NOT NULL DEFAULT 'pending'::text, 
  created_at timestamp with time zone DEFAULT now(), 
  updated_at timestamp with time zone DEFAULT now(), 
  session_id text
);

CREATE TABLE IF NOT EXISTS public.categories (
  restaurant_id uuid, 
  type character varying(20), 
  name character varying(100) NOT NULL, 
  created_at timestamp with time zone DEFAULT now(), 
  subcategories jsonb DEFAULT '[]'::jsonb, 
  id uuid NOT NULL DEFAULT gen_random_uuid()
);

CREATE TABLE IF NOT EXISTS public.daily_revenues (
  date date NOT NULL, 
  created_at timestamp with time zone DEFAULT now(), 
  order_count integer DEFAULT 0, 
  total_revenue numeric DEFAULT 0, 
  restaurant_id uuid, 
  id uuid NOT NULL DEFAULT gen_random_uuid()
);

CREATE TABLE IF NOT EXISTS public.daily_sales (
  sale_date date NOT NULL DEFAULT CURRENT_DATE, 
  amount numeric NOT NULL DEFAULT 0, 
  created_at timestamp with time zone DEFAULT now(), 
  updated_at timestamp with time zone DEFAULT now(), 
  restaurant_id uuid NOT NULL, 
  id uuid NOT NULL DEFAULT gen_random_uuid()
);

CREATE TABLE IF NOT EXISTS public.masa_categories (
  description text, 
  restaurant_id uuid NOT NULL, 
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  name character varying NOT NULL, 
  created_at timestamp with time zone DEFAULT now(), 
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  target_role character varying(20) NOT NULL, 
  restaurant_id uuid, 
  data jsonb, 
  type character varying(50) NOT NULL, 
  message text, 
  title character varying(255) NOT NULL, 
  sound character varying DEFAULT 'default-notification'::character varying, 
  body text NOT NULL, 
  is_read boolean DEFAULT false, 
  created_at timestamp with time zone DEFAULT now(), 
  table_number integer, 
  is_global boolean DEFAULT false, 
  id uuid NOT NULL DEFAULT uuid_generate_v4()
);

CREATE TABLE IF NOT EXISTS public.order_archives (
  restaurant_id uuid NOT NULL, 
  status character varying DEFAULT 'archived'::character varying, 
  id uuid NOT NULL DEFAULT uuid_generate_v4(), 
  original_order_id uuid NOT NULL, 
  created_at timestamp with time zone NOT NULL, 
  archived_at timestamp with time zone NOT NULL DEFAULT now(), 
  table_id uuid, 
  total_amount numeric
);

CREATE TABLE IF NOT EXISTS public.order_items (
  restaurant_id uuid NOT NULL, 
  total_price numeric DEFAULT 0, 
  created_at timestamp with time zone DEFAULT now(), 
  options jsonb DEFAULT '[]'::jsonb, 
  product_id uuid, 
  quantity integer NOT NULL, 
  price numeric NOT NULL, 
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  order_id uuid, 
  status character varying(20) DEFAULT 'pending'::character varying, 
  product_name text, 
  special_note text, 
  notes text
);

CREATE TABLE IF NOT EXISTS public.order_items_with_details (
  product_base_price numeric, 
  status character varying(20), 
  product_options jsonb, 
  notes text, 
  special_note text, 
  product_name text, 
  id uuid, 
  order_id uuid, 
  product_id uuid, 
  quantity integer, 
  price numeric, 
  options jsonb, 
  restaurant_id uuid, 
  created_at timestamp with time zone, 
  total_price numeric, 
  product_description text
);

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  note text, 
  staff_id uuid, 
  created_at timestamp with time zone DEFAULT now(), 
  change_amount numeric, 
  payment_received numeric, 
  total_amount numeric, 
  waiter_id uuid, 
  table_id uuid, 
  restaurant_id uuid, 
  payment_method character varying(20), 
  session_id text, 
  notes text, 
  status text DEFAULT 'pending'::text
);

CREATE TABLE IF NOT EXISTS public.payments (
  package_id text, 
  shopier_payment_id text, 
  status text DEFAULT 'pending'::text, 
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  restaurant_id uuid, 
  order_id uuid, 
  cashier_id uuid, 
  amount numeric NOT NULL, 
  received_amount numeric, 
  change_amount numeric, 
  created_at timestamp with time zone DEFAULT now(), 
  change numeric DEFAULT 0, 
  staff_id uuid, 
  table_id uuid, 
  method character varying(20), 
  type text NOT NULL, 
  stripe_payment_intent_id text
);

CREATE TABLE IF NOT EXISTS public.product_categories (
  sort_order integer DEFAULT 0, 
  name text NOT NULL, 
  description text, 
  color_hex text, 
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  restaurant_id uuid, 
  updated_at timestamp with time zone DEFAULT now(), 
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.products (
  sort_order integer DEFAULT 0, 
  created_at timestamp with time zone DEFAULT now(), 
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  restaurant_id uuid, 
  category_id uuid, 
  price numeric NOT NULL, 
  options jsonb DEFAULT '[]'::jsonb, 
  is_available boolean DEFAULT true, 
  description text, 
  name character varying(255) NOT NULL, 
  category text, 
  image_url text
);

CREATE TABLE IF NOT EXISTS public.restaurants (
  phone character varying(20), 
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  trial_end_date timestamp with time zone DEFAULT (now() + '7 days'::interval), 
  created_at timestamp with time zone DEFAULT now(), 
  theme jsonb DEFAULT '{\"accent\": \"#f5f5f5\", \"primary\": \"#1a1a1a\", \"secondary\": \"#d4af37\"}'::jsonb, 
  table_count integer DEFAULT 10, 
  is_active boolean DEFAULT true, 
  subscription_start timestamp with time zone DEFAULT now(), 
  subscription_end timestamp with time zone DEFAULT (now() + '7 days'::interval), 
  table_limit integer DEFAULT 3, 
  trial_start_date timestamp with time zone DEFAULT now(), 
  max_tables integer DEFAULT 10, 
  max_users integer DEFAULT 3, 
  address text, 
  subscription_status character varying(20) DEFAULT 'trial'::character varying, 
  logo_url text, 
  currency text DEFAULT '₺'::text, 
  password text, 
  subscription_package text, 
  subscription_package_id text, 
  name character varying(255) NOT NULL, 
  email character varying(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.session_cleanup_logs (
  sessions_deleted integer DEFAULT 0, 
  usage_limits_deleted integer DEFAULT 0, 
  message text, 
  id integer NOT NULL DEFAULT nextval('session_cleanup_logs_id_seq'::regclass), 
  cleanup_date timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff (
  created_at timestamp with time zone DEFAULT now(), 
  role text NOT NULL, 
  first_name text NOT NULL, 
  created_by uuid, 
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  password text, 
  is_active boolean DEFAULT true, 
  user_id uuid, 
  restaurant_id uuid, 
  email text, 
  phone text, 
  updated_at timestamp with time zone DEFAULT now(), 
  last_name text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.subscription_packages (
  max_staff integer DEFAULT 5, 
  period character varying(20) DEFAULT 'monthly'::character varying, 
  name text NOT NULL, 
  updated_at timestamp with time zone DEFAULT now(), 
  is_popular boolean DEFAULT false, 
  duration_days integer DEFAULT 30, 
  created_at timestamp with time zone DEFAULT now(), 
  is_active boolean DEFAULT true, 
  features jsonb, 
  id text NOT NULL, 
  max_tables integer NOT NULL, 
  price numeric NOT NULL, 
  description text
);

CREATE TABLE IF NOT EXISTS public.table_categories (
  color_hex text, 
  created_at timestamp with time zone DEFAULT now(), 
  description text, 
  updated_at timestamp with time zone DEFAULT now(), 
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  restaurant_id uuid, 
  sort_order integer DEFAULT 0, 
  name text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.tables (
  category_id uuid, 
  created_at timestamp with time zone DEFAULT now(), 
  status text DEFAULT 'empty'::text, 
  order_locked boolean DEFAULT false, 
  table_number integer NOT NULL, 
  name character varying(100), 
  current_order_id uuid, 
  restaurant_id uuid, 
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  qr_code text
);

CREATE TABLE IF NOT EXISTS public.urunler (
  created_at timestamp with time zone DEFAULT now(), 
  fiyat numeric NOT NULL, 
  id integer NOT NULL DEFAULT nextval('urunler_id_seq'::regclass), 
  ad text NOT NULL, 
  kategori text NOT NULL, 
  image_url text, 
  mevcut boolean DEFAULT true, 
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_sessions (
  ip_address text, 
  last_activity timestamp with time zone DEFAULT now(), 
  expires_at timestamp with time zone DEFAULT (now() + '24:00:00'::interval), 
  restaurant_id uuid NOT NULL, 
  table_id uuid NOT NULL, 
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  session_id text NOT NULL, 
  created_at timestamp with time zone DEFAULT now(), 
  user_agent text
);

CREATE TABLE IF NOT EXISTS public.user_usage_limits (
  created_at timestamp with time zone DEFAULT now(), 
  last_action_date date DEFAULT CURRENT_DATE, 
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  daily_limit integer DEFAULT 5, 
  updated_at timestamp with time zone DEFAULT now(), 
  session_id text NOT NULL, 
  action_count integer DEFAULT 0, 
  action_type text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.users (
  full_name character varying(255) NOT NULL, 
  password text, 
  restaurant_id uuid, 
  is_active boolean DEFAULT true, 
  created_at timestamp with time zone DEFAULT now(), 
  id uuid NOT NULL DEFAULT gen_random_uuid(), 
  email character varying(255) NOT NULL, 
  password_hash character varying(255) NOT NULL, 
  role character varying(20), 
  phone character varying(20)
);

CREATE TABLE IF NOT EXISTS public.waiter_calls (
  updated_at timestamp with time zone NOT NULL DEFAULT now(), 
  table_number integer NOT NULL, 
  created_at timestamp with time zone NOT NULL DEFAULT now(), 
  table_id uuid NOT NULL, 
  restaurant_id uuid NOT NULL, 
  id uuid NOT NULL DEFAULT uuid_generate_v4(), 
  status text NOT NULL DEFAULT 'pending'::text, 
  call_type text NOT NULL DEFAULT 'garson'::text, 
  table_name text NOT NULL
);

-- INDEKSLER --

CREATE UNIQUE INDEX admin_users_email_key ON public.admin_users USING btree (email);
CREATE UNIQUE INDEX admin_users_pkey ON public.admin_users USING btree (id);
CREATE UNIQUE INDEX bank_transfer_payments_pkey ON public.bank_transfer_payments USING btree (id);
CREATE UNIQUE INDEX calls_pkey ON public.calls USING btree (id);
CREATE UNIQUE INDEX categories_pkey ON public.categories USING btree (id);
CREATE UNIQUE INDEX daily_revenues_pkey ON public.daily_revenues USING btree (id);
CREATE UNIQUE INDEX daily_revenues_restaurant_id_date_key ON public.daily_revenues USING btree (restaurant_id, date);
CREATE UNIQUE INDEX daily_sales_pkey ON public.daily_sales USING btree (id);
CREATE UNIQUE INDEX masa_categories_pkey ON public.masa_categories USING btree (id);
CREATE INDEX idx_notifications_created_at ON public.notifications USING btree (created_at);
CREATE INDEX idx_notifications_restaurant_id ON public.notifications USING btree (restaurant_id);
CREATE INDEX idx_notifications_target_role ON public.notifications USING btree (target_role);
CREATE INDEX idx_notifications_type ON public.notifications USING btree (type);
CREATE INDEX idx_notifications_unique_signature ON public.notifications USING btree (restaurant_id, type, table_number, created_at);
CREATE UNIQUE INDEX notifications_pkey ON public.notifications USING btree (id);
CREATE UNIQUE INDEX order_archives_pkey ON public.order_archives USING btree (id);
CREATE UNIQUE INDEX order_items_pkey ON public.order_items USING btree (id);
CREATE UNIQUE INDEX orders_pkey ON public.orders USING btree (id);
CREATE UNIQUE INDEX payments_pkey ON public.payments USING btree (id);
CREATE UNIQUE INDEX product_categories_pkey ON public.product_categories USING btree (id);
CREATE UNIQUE INDEX products_pkey ON public.products USING btree (id);
CREATE UNIQUE INDEX restaurants_email_key ON public.restaurants USING btree (email);
CREATE UNIQUE INDEX restaurants_pkey ON public.restaurants USING btree (id);
CREATE UNIQUE INDEX session_cleanup_logs_pkey ON public.session_cleanup_logs USING btree (id);
CREATE UNIQUE INDEX staff_pkey ON public.staff USING btree (id);
CREATE UNIQUE INDEX subscription_packages_pkey ON public.subscription_packages USING btree (id);
CREATE UNIQUE INDEX table_categories_pkey ON public.table_categories USING btree (id);
CREATE UNIQUE INDEX tables_pkey ON public.tables USING btree (id);
CREATE UNIQUE INDEX urunler_ad_key ON public.urunler USING btree (ad);
CREATE UNIQUE INDEX urunler_pkey ON public.urunler USING btree (id);
CREATE UNIQUE INDEX user_sessions_pkey ON public.user_sessions USING btree (id);
CREATE UNIQUE INDEX user_sessions_session_id_key ON public.user_sessions USING btree (session_id);
CREATE UNIQUE INDEX user_usage_limits_pkey ON public.user_usage_limits USING btree (id);
CREATE UNIQUE INDEX users_pkey ON public.users USING btree (id);
CREATE UNIQUE INDEX waiter_calls_pkey ON public.waiter_calls USING btree (id);

-- FOREIGN KEY İLİŞKİLERİ --

ALTER TABLE public.bank_transfer_payments ADD CONSTRAINT bank_transfer_payments_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id);
ALTER TABLE public.calls ADD CONSTRAINT calls_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id);
ALTER TABLE public.calls ADD CONSTRAINT calls_table_id_fkey FOREIGN KEY (table_id) REFERENCES public.tables(id);
ALTER TABLE public.categories ADD CONSTRAINT categories_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;
ALTER TABLE public.daily_sales ADD CONSTRAINT daily_sales_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id);
ALTER TABLE public.masa_categories ADD CONSTRAINT masa_categories_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id);
ALTER TABLE public.notifications ADD CONSTRAINT notifications_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;
ALTER TABLE public.order_archives ADD CONSTRAINT order_archives_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id);
ALTER TABLE public.order_archives ADD CONSTRAINT fk_restaurant FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;
ALTER TABLE public.order_items ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;
ALTER TABLE public.order_items ADD CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id);
ALTER TABLE public.order_items ADD CONSTRAINT order_items_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id);
ALTER TABLE public.orders ADD CONSTRAINT orders_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;
ALTER TABLE public.orders ADD CONSTRAINT orders_table_id_fkey FOREIGN KEY (table_id) REFERENCES public.tables(id);
ALTER TABLE public.orders ADD CONSTRAINT orders_waiter_id_fkey FOREIGN KEY (waiter_id) REFERENCES public.users(id);
ALTER TABLE public.payments ADD CONSTRAINT payments_cashier_id_fkey FOREIGN KEY (cashier_id) REFERENCES public.users(id);
ALTER TABLE public.payments ADD CONSTRAINT payments_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id);
ALTER TABLE public.payments ADD CONSTRAINT payments_package_id_fkey FOREIGN KEY (package_id) REFERENCES public.subscription_packages(id);
ALTER TABLE public.payments ADD CONSTRAINT payments_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;
ALTER TABLE public.payments ADD CONSTRAINT payments_table_id_fkey FOREIGN KEY (table_id) REFERENCES public.tables(id);
ALTER TABLE public.product_categories ADD CONSTRAINT product_categories_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id);
ALTER TABLE public.products ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id);
ALTER TABLE public.products ADD CONSTRAINT products_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;
ALTER TABLE public.restaurants ADD CONSTRAINT restaurants_subscription_package_id_fkey FOREIGN KEY (subscription_package_id) REFERENCES public.subscription_packages(id);
ALTER TABLE public.staff ADD CONSTRAINT staff_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id);
ALTER TABLE public.table_categories ADD CONSTRAINT table_categories_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id);
ALTER TABLE public.tables ADD CONSTRAINT tables_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id);
ALTER TABLE public.tables ADD CONSTRAINT tables_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;
ALTER TABLE public.user_sessions ADD CONSTRAINT user_sessions_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id);
ALTER TABLE public.user_sessions ADD CONSTRAINT user_sessions_table_id_fkey FOREIGN KEY (table_id) REFERENCES public.tables(id);
ALTER TABLE public.user_usage_limits ADD CONSTRAINT user_usage_limits_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.user_sessions(session_id);
ALTER TABLE public.users ADD CONSTRAINT users_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;
ALTER TABLE public.waiter_calls ADD CONSTRAINT waiter_calls_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id);
ALTER TABLE public.waiter_calls ADD CONSTRAINT waiter_calls_table_id_fkey FOREIGN KEY (table_id) REFERENCES public.tables(id);

-- SIRA (SEQUENCES) --

CREATE SEQUENCE public.session_cleanup_logs_id_seq;
CREATE SEQUENCE public.urunler_id_seq;

-- ROW LEVEL SECURITY POLİTİKALARI --

-- bank_transfer_payments tablosu politikaları
CREATE POLICY "Admin kullanıcısı için tam erişim" ON public.bank_transfer_payments FOR ALL TO authenticated USING (auth.email() = 'adistoww@gmail.com'::text);
CREATE POLICY "Tam erişim politikası" ON public.bank_transfer_payments FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Restoranlar ödeme oluşturabilir" ON public.bank_transfer_payments FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Açık erişim izni" ON public.bank_transfer_payments FOR SELECT TO public USING (true);
CREATE POLICY "Restoranlar kendi ödemelerini görebilir" ON public.bank_transfer_payments FOR SELECT TO authenticated USING (restaurant_id IN (SELECT id FROM restaurants WHERE id = bank_transfer_payments.restaurant_id));

-- calls tablosu politikaları
CREATE POLICY "Restaurant calls isolation" ON public.calls FOR ALL TO public USING ((restaurant_id)::text = (auth.jwt() ->> 'restaurant_id'::text));
CREATE POLICY "allow_anon_calls_insert" ON public.calls FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Restaurant staff can insert calls" ON public.calls FOR INSERT TO public WITH CHECK ((restaurant_id)::text = (auth.jwt() ->> 'restaurant_id'::text));
CREATE POLICY "Restaurant staff can see all calls" ON public.calls FOR SELECT TO public USING ((restaurant_id)::text = (auth.jwt() ->> 'restaurant_id'::text));
CREATE POLICY "Restaurant staff can update calls" ON public.calls FOR UPDATE TO public USING ((restaurant_id)::text = (auth.jwt() ->> 'restaurant_id'::text));

-- categories tablosu politikaları
CREATE POLICY "Categories full access" ON public.categories FOR ALL TO public USING (true);
CREATE POLICY "Everyone can view categories" ON public.categories FOR SELECT TO public USING (true);

-- daily_revenues tablosu politikaları
CREATE POLICY "Revenue view own restaurant" ON public.daily_revenues FOR ALL TO public USING (true) WITH CHECK (true);

-- notifications tablosu politikaları
CREATE POLICY "Kullanıcılar kendi restoranlarının bildirimlerini silebilir" ON public.notifications FOR DELETE TO public USING (true);
CREATE POLICY "Kullanıcılar kendi restoranlarına bildirim ekleyebilir" ON public.notifications FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Kullanıcılar kendi restoranlarının bildirimlerini görebili" ON public.notifications FOR SELECT TO public USING (true);
CREATE POLICY "Kullanıcılar kendi restoranlarının bildirimlerini güncelle" ON public.notifications FOR UPDATE TO public USING (true);

-- order_archives tablosu politikaları
CREATE POLICY "Restaurant users can delete their own archives" ON public.order_archives FOR DELETE TO public USING (auth.uid() IN (SELECT user_id FROM staff WHERE staff.restaurant_id = order_archives.restaurant_id));
CREATE POLICY "Restaurant users can insert their own archives" ON public.order_archives FOR INSERT TO public WITH CHECK (auth.uid() IN (SELECT user_id FROM staff WHERE staff.restaurant_id = order_archives.restaurant_id));
CREATE POLICY "Restaurant users can view their own archives" ON public.order_archives FOR SELECT TO public USING (auth.uid() IN (SELECT user_id FROM staff WHERE staff.restaurant_id = order_archives.restaurant_id));
CREATE POLICY "Restaurant users can update their own archives" ON public.order_archives FOR UPDATE TO public USING (auth.uid() IN (SELECT user_id FROM staff WHERE staff.restaurant_id = order_archives.restaurant_id));

-- order_items tablosu politikaları
CREATE POLICY "Staff can manage order items" ON public.order_items FOR ALL TO public USING (EXISTS (SELECT 1 FROM staff WHERE staff.user_id = auth.uid() AND staff.restaurant_id = order_items.restaurant_id)) WITH CHECK (EXISTS (SELECT 1 FROM staff WHERE staff.user_id = auth.uid() AND staff.restaurant_id = order_items.restaurant_id));
CREATE POLICY "Order items view own restaurant" ON public.order_items FOR SELECT TO public USING (restaurant_id IN (SELECT restaurant_id FROM staff WHERE staff.user_id = auth.uid()));

-- orders tablosu politikaları
CREATE POLICY "Staff can manage orders" ON public.orders FOR ALL TO public USING (EXISTS (SELECT 1 FROM staff WHERE staff.user_id = auth.uid() AND staff.restaurant_id = orders.restaurant_id)) WITH CHECK (EXISTS (SELECT 1 FROM staff WHERE staff.user_id = auth.uid() AND staff.restaurant_id = orders.restaurant_id));
CREATE POLICY "Orders view own restaurant" ON public.orders FOR SELECT TO public USING (restaurant_id IN (SELECT restaurant_id FROM staff WHERE staff.user_id = auth.uid()));

-- payments tablosu politikaları
CREATE POLICY "Staff can manage payments" ON public.payments FOR ALL TO public USING (EXISTS (SELECT 1 FROM staff WHERE staff.user_id = auth.uid() AND staff.restaurant_id = payments.restaurant_id)) WITH CHECK (EXISTS (SELECT 1 FROM staff WHERE staff.user_id = auth.uid() AND staff.restaurant_id = payments.restaurant_id));
CREATE POLICY "Payments view own restaurant" ON public.payments FOR SELECT TO public USING (restaurant_id IN (SELECT restaurant_id FROM staff WHERE staff.user_id = auth.uid()));

-- product_categories tablosu politikaları
CREATE POLICY "Everyone can view product categories" ON public.product_categories FOR SELECT TO public USING (true);

-- products tablosu politikaları
CREATE POLICY "Staff can manage products" ON public.products FOR ALL TO public USING (EXISTS (SELECT 1 FROM staff WHERE staff.user_id = auth.uid() AND staff.restaurant_id = products.restaurant_id)) WITH CHECK (EXISTS (SELECT 1 FROM staff WHERE staff.user_id = auth.uid() AND staff.restaurant_id = products.restaurant_id));
CREATE POLICY "Products view own restaurant" ON public.products FOR SELECT TO public USING (restaurant_id IN (SELECT restaurant_id FROM staff WHERE staff.user_id = auth.uid()));

-- restaurants tablosu politikaları
CREATE POLICY "Admin users can manage restaurants" ON public.restaurants FOR ALL TO public USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'));
CREATE POLICY "Anonymous can view all restaurants" ON public.restaurants FOR SELECT TO anon USING (true);
CREATE POLICY "Everyone can view restaurants" ON public.restaurants FOR SELECT TO public USING (true);
CREATE POLICY "Restaurant owners can update their restaurant" ON public.restaurants FOR UPDATE TO public USING (EXISTS (SELECT 1 FROM staff WHERE staff.restaurant_id = restaurants.id AND staff.user_id = auth.uid() AND staff.role = 'owner')) WITH CHECK (EXISTS (SELECT 1 FROM staff WHERE staff.restaurant_id = restaurants.id AND staff.user_id = auth.uid() AND staff.role = 'owner'));

-- staff tablosu politikaları
CREATE POLICY "Emergency full access policy" ON public.staff FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Staff full access for signup" ON public.staff FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Admin and owner can manage staff" ON public.staff FOR ALL TO public USING (EXISTS (SELECT 1 FROM staff s WHERE s.user_id = auth.uid() AND s.restaurant_id = staff.restaurant_id AND (s.role = 'owner' OR s.role = 'admin')));
CREATE POLICY "Anonymous can authenticate with staff" ON public.staff FOR SELECT TO anon USING (true);
CREATE POLICY "Allow staff auth by email and password" ON public.staff FOR SELECT TO anon USING (true);
CREATE POLICY "Users can view their own staff record" ON public.staff FOR SELECT TO public USING (user_id = auth.uid());
CREATE POLICY "Staff members can view their restaurant staff" ON public.staff FOR SELECT TO public USING (restaurant_id IN (SELECT restaurant_id FROM staff staff_1 WHERE staff_1.user_id = auth.uid()));
CREATE POLICY "Anonymous can view staff info" ON public.staff FOR SELECT TO anon USING (true);
CREATE POLICY "Allow staff login queries" ON public.staff FOR SELECT TO anon USING (true);

-- table_categories tablosu politikaları
CREATE POLICY "Everyone can view table categories" ON public.table_categories FOR SELECT TO public USING (true);

-- tables tablosu politikaları
CREATE POLICY "Staff can manage tables" ON public.tables FOR ALL TO public USING (EXISTS (SELECT 1 FROM staff WHERE staff.user_id = auth.uid() AND staff.restaurant_id = tables.restaurant_id)) WITH CHECK (EXISTS (SELECT 1 FROM staff WHERE staff.user_id = auth.uid() AND staff.restaurant_id = tables.restaurant_id));
CREATE POLICY "Tables view own restaurant" ON public.tables FOR SELECT TO public USING (restaurant_id IN (SELECT restaurant_id FROM staff WHERE staff.user_id = auth.uid()));

-- user_sessions tablosu politikaları
CREATE POLICY "Users can manage sessions" ON public.user_sessions FOR ALL TO public USING (true) WITH CHECK (true);
CREATE POLICY "Everyone can view user_sessions" ON public.user_sessions FOR SELECT TO public USING (true);

-- users tablosu politikaları
CREATE POLICY "Users can insert" ON public.users FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Users can read all users" ON public.users FOR SELECT TO public USING (true);
CREATE POLICY "Users can update their own record" ON public.users FOR UPDATE TO public USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- waiter_calls tablosu politikaları
CREATE POLICY "Manage waiter calls for restaurant staff" ON public.waiter_calls FOR ALL TO public USING (restaurant_id IN (SELECT restaurant_id FROM staff WHERE staff.user_id = auth.uid())) WITH CHECK (restaurant_id IN (SELECT restaurant_id FROM staff WHERE staff.user_id = auth.uid()));
CREATE POLICY "Anonymous can create waiter calls" ON public.waiter_calls FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "View waiter calls for restaurant staff" ON public.waiter_calls FOR SELECT TO public USING (restaurant_id IN (SELECT restaurant_id FROM staff WHERE staff.user_id = auth.uid()));

-- Acil durum düzeltmeleri
ALTER TABLE "staff" ALTER COLUMN email DROP NOT NULL;
ALTER TABLE staff DISABLE ROW LEVEL SECURITY;
ALTER TABLE "order_items" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "orders" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "products" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "tables" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "payments" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "waiter_calls" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "restaurants" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "users" DISABLE ROW LEVEL SECURITY;

-- Veritabanı oluşturulma script sonu
-- Tarih: 5 Ekim, 2025

