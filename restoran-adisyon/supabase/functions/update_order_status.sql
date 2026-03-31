-- update_order_status.sql
-- Sipariş durumunu güncelleyen güvenli bir RPC fonksiyonu

CREATE OR REPLACE FUNCTION update_order_status(order_id UUID, new_status TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  valid_status BOOLEAN;
  order_exists BOOLEAN;
BEGIN
  -- Geçerli durumları kontrol et
  valid_status := new_status IN ('pending', 'preparing', 'ready', 'delivered', 'served', 'paid');
  
  IF NOT valid_status THEN
    RAISE EXCEPTION 'Geçersiz sipariş durumu: %', new_status;
  END IF;
  
  -- Sipariş var mı kontrol et
  SELECT EXISTS (
    SELECT 1 FROM orders WHERE id = order_id
  ) INTO order_exists;
  
  IF NOT order_exists THEN
    RAISE EXCEPTION 'Sipariş bulunamadı: %', order_id;
  END IF;
  
  -- Siparişi güncelle
  UPDATE orders 
  SET 
    status = new_status,
    updated_at = NOW()
  WHERE id = order_id;
  
  RETURN TRUE;
END;
$$;








