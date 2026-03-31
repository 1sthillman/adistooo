import type { OrderItem } from '../types/order';

interface Restaurant {
  name: string;
  address?: string;
  phone?: string;
}

interface Order {
  id: string;
  table_id: string;
  table?: {
    table_number: number;
    name: string;
  };
  waiter?: {
    full_name?: string;
  };
  items: OrderItem[];
  created_at: string;
  total_amount: number;
}

interface ReceiptOptions {
  showLogo?: boolean;
  width?: number;
  fontSize?: number;
}

/**
 * Termal fiş yazdırma fonksiyonu
 * @param order Sipariş bilgileri
 * @param restaurant Restoran bilgileri
 * @param options Fiş yazdırma seçenekleri
 */
export const printThermalReceipt = (
  order: Order,
  restaurant: Restaurant,
  options: ReceiptOptions = {}
) => {
  const {
    showLogo = true,
    width = 40,
    fontSize = 14,
  } = options;

  try {
    // Fiş içeriğini oluştur
    const receiptContent = generateReceiptContent(order, restaurant, width);
    
    // Yazdırma işlemi için bir iframe oluştur
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    document.body.appendChild(iframe);
    
    // iframe içeriğini ayarla
    const iframeDoc = iframe.contentWindow?.document;
    if (!iframeDoc) {
      console.error('iframe document oluşturulamadı');
      return;
    }
    
    // Termal yazıcı için CSS
    iframeDoc.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>ADİSTOW Fiş</title>
        <style>
          @page {
            size: 80mm auto; /* Termal kağıt genişliği, yükseklik otomatik */
            margin: 0;
          }
          body {
            font-family: 'Courier New', monospace;
            font-size: ${fontSize}px;
            width: 72mm; /* Yazdırılabilir alan genişliği */
            margin: 0;
            padding: 2mm;
          }
          .receipt {
            width: 100%;
            text-align: center;
          }
          .logo {
            font-size: 18px;
            font-weight: bold;
            margin-bottom: 5px;
          }
          .header {
            margin-bottom: 5px;
            font-size: ${fontSize - 2}px;
          }
          .divider {
            border-top: 1px dashed #000;
            margin: 5px 0;
          }
          .item {
            text-align: left;
            margin: 3px 0;
            font-size: ${fontSize - 1}px;
          }
          .item-row {
            display: flex;
            justify-content: space-between;
          }
          .quantity {
            width: 20px;
            text-align: right;
            margin-right: 3px;
          }
          .item-name {
            flex-grow: 1;
            text-align: left;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .item-price {
            text-align: right;
            min-width: 60px;
          }
          .total {
            font-weight: bold;
            text-align: right;
            margin-top: 5px;
            font-size: ${fontSize + 1}px;
          }
          .footer {
            margin-top: 10px;
            font-size: ${fontSize - 3}px;
          }
          .qr-placeholder {
            margin: 5px auto;
            width: 50px;
            height: 50px;
            border: 1px solid #000;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: ${fontSize - 4}px;
          }
        </style>
      </head>
      <body>
        <div class="receipt">
          ${receiptContent}
        </div>
      </body>
      </html>
    `);
    
    // Yazdırma işlemini başlat
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    
    // Yazdırma işlemi tamamlandıktan sonra iframe'i kaldır
    setTimeout(() => {
      document.body.removeChild(iframe);
    }, 1000);
    
  } catch (error) {
    console.error('Fiş yazdırma hatası:', error);
  }
};

/**
 * Fiş içeriğini oluşturur
 */
const generateReceiptContent = (order: Order, restaurant: Restaurant, width: number): string => {
  const now = new Date();
  const dateStr = now.toLocaleDateString('tr-TR');
  const timeStr = now.toLocaleTimeString('tr-TR');
  
  // Başlık ve restoran bilgileri
  let content = `
    <div class="logo">ADİSTOW</div>
    <div class="header">
      <div>${restaurant.name || 'Restoran'}</div>
      ${restaurant.address ? `<div>${restaurant.address}</div>` : ''}
      ${restaurant.phone ? `<div>Tel: ${restaurant.phone}</div>` : ''}
      <div>Tarih: ${dateStr}</div>
      <div>Saat: ${timeStr}</div>
      <div>Fiş No: ${order.id.substring(0, 8)}</div>
      <div>Masa: ${order.table?.name || 'Masa'} (${order.table?.table_number || '?'})</div>
      <div>Garson: ${order.waiter?.full_name || 'Garson'}</div>
    </div>
    <div class="divider"></div>
  `;
  
  // Sipariş öğeleri
  content += '<div class="items">';
  order.items.forEach(item => {
    const itemPrice = item.price * item.quantity;
    content += `
      <div class="item">
        <div class="item-row">
          <div class="quantity">${item.quantity}x</div>
          <div class="item-name">${item.product?.name || 'Ürün'}</div>
          <div class="item-price">₺${itemPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</div>
        </div>
        <div class="item-row">
          <div class="quantity"></div>
          <div class="item-name" style="font-size: smaller;">₺${item.price.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} x ${item.quantity}</div>
          <div class="item-price"></div>
        </div>
        ${item.notes ? `<div class="item-row"><div class="quantity"></div><div class="item-name" style="font-style: italic; font-size: smaller;">Not: ${item.notes}</div><div class="item-price"></div></div>` : ''}
      </div>
    `;
  });
  content += '</div>';
  
  // Toplam tutar
  content += `
    <div class="divider"></div>
    <div class="total">
      Toplam: ₺${order.total_amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
    </div>
  `;
  
  // Alt bilgi
  content += `
    <div class="divider"></div>
    <div class="footer">
      <div>Bizi tercih ettiğiniz için teşekkür ederiz!</div>
      <div>sthillmanbusiness@gmail.com</div>
    </div>
  `;
  
  return content;
};

/**
 * Sipariş özetini oluşturur
 */
export const generateOrderSummary = (order: Order): string => {
  let summary = `Masa ${order.table?.table_number || '?'} - ${order.table?.name || 'Masa'}\n`;
  summary += `Tarih: ${new Date(order.created_at).toLocaleString('tr-TR')}\n`;
  summary += `Garson: ${order.waiter?.full_name || 'Garson'}\n\n`;
  
  // Sipariş öğeleri
  order.items.forEach(item => {
    const itemPrice = item.price * item.quantity;
    summary += `${item.quantity}x ${item.product?.name || 'Ürün'} - ₺${itemPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}\n`;
    if (item.notes) {
      summary += `   Not: ${item.notes}\n`;
    }
  });
  
  summary += `\nToplam: ₺${order.total_amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`;
  
  return summary;
};
