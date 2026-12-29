export interface BackInStockData {
  appUrl: string;
  email: string;
  productName: string;
  productUrl: string;
  /** e.g. "M · HIGH · Black" when the alert is for one variant. */
  variantLabel?: string | null;
}

export const getBackInStockTemplate = (data: BackInStockData) => {
  const { productName, productUrl, variantLabel } = data;
  const variantLine = variantLabel
    ? `Your size and compression (${variantLabel}) just came back.`
    : "It just came back in stock.";

  return {
    subject: `Good news: ${productName} is back in stock`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Back in stock - Lily Waist Line</title>
      <style>body{font-family:'Montserrat',sans-serif;line-height:1.6;color:#000;background:#fff;margin:0;padding:20px}.container{max-width:600px;margin:0 auto;background:#fff;border:1px solid #e5e5e5}.header{background:#000;color:#fff;padding:30px;text-align:center}.logo{font-family:'Bodoni Moda',serif;font-size:24px;font-weight:600;letter-spacing:2px;margin-bottom:10px}.content{padding:40px 30px}.title{font-family:'Bodoni Moda',serif;font-size:28px;font-weight:600;margin:0 0 20px;color:#000}.badge{display:inline-block;background:#d4af37;color:#fff;padding:8px 20px;font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;margin-bottom:24px}.text{font-size:14px;color:#333;margin-bottom:16px;line-height:1.8}.cta{display:inline-block;background:#d4af37;color:#fff!important;padding:14px 32px;font-size:13px;font-weight:600;letter-spacing:1px;text-transform:uppercase;text-decoration:none;margin:20px 0}.footer{border-top:1px solid #e5e5e5;padding:20px 30px;text-align:center;font-size:12px;color:#999}</style></head>
      <body>
        <div class="container">
          <div class="header"><div class="logo">LILY WAIST LINE</div><div style="font-size:12px;opacity:0.8;letter-spacing:1px">Waist Trainers & Sculptwear</div></div>
          <div class="content">
            <h1 class="title">Good news, it is back</h1>
            <div class="badge">Back in Stock</div>
            <p class="text">You asked us to tell you when <strong>${productName}</strong> returned. ${variantLine}</p>
            <p class="text">Stock in popular sizes moves quickly, so if this is the one you have been waiting for, now is a good moment to order. Shipping is a flat $10 with tracking, and returns are free within 30 days when unworn with tags.</p>
            <p><a href="${productUrl}" class="cta">Shop ${productName}</a></p>
            <p class="text" style="color:#d4af37;font-weight:600">Size guidance lives on the product page if you need a second look before ordering.</p>
          </div>
          <div class="footer"><p>You're getting this because you asked for a back-in-stock alert at Lily Waist Line.</p></div>
        </div>
      </body>
      </html>`,
    text: `Back in stock: ${productName}\n\nYou asked us to tell you when ${productName} returned. ${variantLine}\n\nShop it here: ${productUrl}\n\nShipping is a flat $10 with tracking, and returns are free within 30 days when unworn with tags.\n\nLily Waist Line`,
  };
};
