export interface LoyaltyReminderData {
  appUrl: string;
  firstName: string;
  email: string;
  pointsBalance: number;
  pointsValueLabel: string;
  referralCode?: string | null;
}

export const getLoyaltyReminderTemplate = (data: LoyaltyReminderData) => {
  const { firstName, pointsBalance, pointsValueLabel, referralCode } = data;
  const loyaltyUrl = `${data.appUrl}/account/loyalty`;
  const shopUrl = `${data.appUrl}/shop`;
  const referralLine = referralCode
    ? `Your referral code is ${referralCode}. Share it with a friend and you will both earn bonus points after their first paid order.`
    : "You can find your referral link on your loyalty page.";

  return {
    subject: `You have ${pointsBalance.toLocaleString()} Lily Waist Line points waiting`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Your points are waiting - Lily Waist Line</title>
      <style>body{font-family:'Montserrat',sans-serif;line-height:1.6;color:#000;background:#fff;margin:0;padding:20px}.container{max-width:600px;margin:0 auto;background:#fff;border:1px solid #e5e5e5}.header{background:#000;color:#fff;padding:30px;text-align:center}.logo{font-family:'Bodoni Moda',serif;font-size:24px;font-weight:600;letter-spacing:2px;margin-bottom:10px}.content{padding:40px 30px}.title{font-family:'Bodoni Moda',serif;font-size:28px;font-weight:600;margin:0 0 20px;color:#000}.badge{display:inline-block;background:#d4af37;color:#fff;padding:8px 20px;font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;margin-bottom:24px}.text{font-size:14px;color:#333;margin-bottom:16px;line-height:1.8}.cta{display:inline-block;background:#d4af37;color:#fff!important;padding:14px 32px;font-size:13px;font-weight:600;letter-spacing:1px;text-transform:uppercase;text-decoration:none;margin:20px 0}.footer{border-top:1px solid #e5e5e5;padding:20px 30px;text-align:center;font-size:12px;color:#999}.points{font-size:36px;font-weight:700;color:#8a6d1b}</style></head>
      <body>
        <div class="container">
          <div class="header"><div class="logo">LILY WAIST LINE</div><div style="font-size:12px;opacity:0.8;letter-spacing:1px">Waist Trainers &amp; Sculptwear</div></div>
          <div class="content">
            <h1 class="title">Your points are waiting</h1>
            <div class="badge">Loyalty balance</div>
            <p class="points">${pointsBalance.toLocaleString()} points</p>
            <p class="text">Dear ${firstName},</p>
            <p class="text">You currently have <strong>${pointsValueLabel}</strong> in loyalty value. At checkout, every 100 points takes $1.00 off merchandise. Points do not cover shipping.</p>
            <p><a href="${loyaltyUrl}" class="cta">View my points</a></p>
            <p class="text">${referralLine}</p>
            <p><a href="${shopUrl}">Browse trainers</a> whenever you are ready for your next fit.</p>
          </div>
          <div class="footer"><p>Lily Waist Line · Luxury Sculptwear</p></div>
        </div>
      </body>
      </html>`,
    text: `Your points are waiting\n\nDear ${firstName},\n\nYou have ${pointsBalance.toLocaleString()} loyalty points, worth ${pointsValueLabel} off merchandise at checkout. Every 100 points takes $1.00 off merchandise, and points do not cover shipping.\n\nView my points: ${loyaltyUrl}\nBrowse trainers: ${shopUrl}\n\n${referralLine}\n\nLily Waist Line`,
  };
};
