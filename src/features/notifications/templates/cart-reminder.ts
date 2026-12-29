export interface CartReminderItem {
  name: string;
  variantLabel: string;
  quantity: number;
  lineLabel: string;
}

export interface CartReminderData {
  appUrl: string;
  firstName: string;
  email: string;
  cartUrl: string;
  items: CartReminderItem[];
  subtotalLabel: string;
}

export const getCartReminderTemplate = (data: CartReminderData) => {
  const { firstName, cartUrl, items, subtotalLabel } = data;

  const itemRows = items
    .map(
      (item) => `
            <tr>
              <td style="padding:12px 0;border-bottom:1px solid #eeeeee">
                <div style="font-size:14px;font-weight:600;color:#000">${item.name}</div>
                <div style="font-size:12px;color:#777">${item.variantLabel} · Qty ${item.quantity}</div>
              </td>
              <td style="padding:12px 0;border-bottom:1px solid #eeeeee;text-align:right;font-size:14px;color:#000;white-space:nowrap">${item.lineLabel}</td>
            </tr>`,
    )
    .join("");

  return {
    subject: "You left something behind at Lily Waist Line",
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Your cart is waiting - Lily Waist Line</title>
      <style>body{font-family:'Montserrat',sans-serif;line-height:1.6;color:#000;background:#fff;margin:0;padding:20px}.container{max-width:600px;margin:0 auto;background:#fff;border:1px solid #e5e5e5}.header{background:#000;color:#fff;padding:30px;text-align:center}.logo{font-family:'Bodoni Moda',serif;font-size:24px;font-weight:600;letter-spacing:2px;margin-bottom:10px}.content{padding:40px 30px}.title{font-family:'Bodoni Moda',serif;font-size:28px;font-weight:600;margin:0 0 20px;color:#000}.badge{display:inline-block;background:#d4af37;color:#fff;padding:8px 20px;font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;margin-bottom:24px}.text{font-size:14px;color:#333;margin-bottom:16px;line-height:1.8}.cta{display:inline-block;background:#d4af37;color:#fff!important;padding:14px 32px;font-size:13px;font-weight:600;letter-spacing:1px;text-transform:uppercase;text-decoration:none;margin:20px 0}.footer{border-top:1px solid #e5e5e5;padding:20px 30px;text-align:center;font-size:12px;color:#999}</style></head>
      <body>
        <div class="container">
          <div class="header"><div class="logo">LILY WAIST LINE</div><div style="font-size:12px;opacity:0.8;letter-spacing:1px">Waist Trainers & Sculptwear</div></div>
          <div class="content">
            <h1 class="title">Your cart is waiting</h1>
            <div class="badge">Almost There</div>
            <p class="text">Dear ${firstName},</p>
            <p class="text">You left a few things in your cart. They are still saved under your account whenever you are ready, and checkout takes a minute with Cash App or PayPal. Here is what is waiting:</p>
            <table style="width:100%;border-collapse:collapse;margin:8px 0 4px">
              <tbody>${itemRows}
                <tr>
                  <td style="padding:14px 0 0;font-size:14px;font-weight:600;color:#000">Subtotal</td>
                  <td style="padding:14px 0 0;text-align:right;font-size:14px;font-weight:600;color:#000">${subtotalLabel}</td>
                </tr>
              </tbody>
            </table>
            <p style="font-size:12px;color:#999;margin:0 0 8px">Shipping is a flat $10.00 at checkout. Stock is only reserved once an order is placed.</p>
            <p><a href="${cartUrl}" class="cta">Return to my cart</a></p>
            <p class="text">Changed your mind or sizing? No pressure at all. Your cart items stay saved, and if anything sells out we will show it clearly before you pay.</p>
            <p class="text" style="color:#d4af37;font-weight:600">Sizing questions? The product pages and size guide can help, or just reply to this email.</p>
          </div>
          <div class="footer"><p>Lily Waist Line · Luxury Sculptwear</p></div>
        </div>
      </body>
      </html>`,
    text: `Your cart is waiting\n\nDear ${firstName},\n\nYou left a few things in your cart. Here is what is waiting:\n\n${items.map((item) => `- ${item.name} (${item.variantLabel}) x${item.quantity} · ${item.lineLabel}`).join("\n")}\n\nSubtotal: ${subtotalLabel} (shipping is a flat $10.00 at checkout)\n\nReturn to your cart: ${cartUrl}\n\nChanged your mind? No pressure. Your items stay saved under your account.\n\nLily Waist Line`,
  };
};
