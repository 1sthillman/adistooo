export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price: number;
  status: 'pending' | 'preparing' | 'ready' | 'delivered' | 'paid';
  notes?: string | null;
  options?: string[];
  product?: {
    name: string;
    description?: string | null;
    price: number;
    image_url?: string | null;
    options?: string[] | null;
  };
}

export interface Order {
  id: string;
  restaurant_id: string;
  table_id: string;
  waiter_id: string;
  status: 'pending' | 'preparing' | 'ready' | 'delivered' | 'paid';
  created_at: string;
  items: OrderItem[];
  total_amount: number;
  notes?: string | null;
  table?: {
    id: string;
    table_number: number;
    name: string;
    status: 'empty' | 'active' | 'ready' | 'delivered' | 'served';
  };
  waiter?: {
    full_name?: string;
  };
}

