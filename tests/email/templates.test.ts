import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  getLoginAlertTemplate,
  getOrderCancelledTemplate,
  getOrderConfirmationTemplate,
  getOrderDeliveredTemplate,
  getOrderProcessingTemplate,
  getOrderShippedTemplate,
  getPasswordResetEmailTemplate,
  getPasswordResetSuccessEmailTemplate,
  getPaymentInstructionsTemplate,
  getPaymentReminderTemplate,
  getBackInStockTemplate,
  getCartReminderTemplate,
  getPaymentReceivedTemplate,
  getPaymentProofReceivedTemplate,
  getPostDeliveryPromptTemplate,
  getLoyaltyReminderTemplate,
  getPaymentRejectedTemplate,
  getShippingUpdateTemplate,
  getVerificationEmailTemplate,
  getWelcomeEmailTemplate,
} from '../../src/features/notifications/templates'

const base = {
  appUrl: 'https://www.lilywaistline.com',
  firstName: 'Amina',
  email: 'amina@example.com',
}

function assertRendered(
  label: string,
  rendered: { subject: string; html: string; text: string },
  mustInclude: string[],
) {
  assert.ok(rendered.subject.length > 0, `${label}: subject`)
  assert.ok(rendered.html.includes('<html'), `${label}: html doctype`)
  assert.ok(rendered.text.length > 20, `${label}: text body`)
  for (const needle of mustInclude) {
    assert.ok(rendered.html.includes(needle), `${label}: html includes ${needle}`)
    assert.ok(rendered.text.includes(needle), `${label}: text includes ${needle}`)
  }
}

describe('account email templates', () => {
  it('welcome renders', () => {
    assertRendered('welcome', getWelcomeEmailTemplate(base), ['Amina'])
  })

  it('verification renders with its action link', () => {
    assertRendered(
      'verification',
      getVerificationEmailTemplate({ ...base, verificationLink: 'https://example.com/verify?t=1' }),
      ['https://example.com/verify?t=1'],
    )
  })

  it('password reset renders with its reset link', () => {
    assertRendered(
      'password reset',
      getPasswordResetEmailTemplate({ ...base, resetLink: 'https://example.com/reset?t=2' }),
      ['https://example.com/reset?t=2'],
    )
  })

  it('password reset success renders', () => {
    assertRendered('reset success', getPasswordResetSuccessEmailTemplate(base), ['Amina'])
  })

  it('login alert renders time/device when provided', () => {
    assertRendered(
      'login alert',
      getLoginAlertTemplate({ ...base, loginTime: 'Jan 1, 2026, 12:00 PM', device: 'Chrome on Windows' }),
      ['Amina'],
    )
  })
})

describe('order email templates', () => {
  const items = [{ name: 'Sculpting Trainer', quantity: 2 }]

  it('order confirmation renders totals and address', () => {
    assertRendered(
      'confirmation',
      getOrderConfirmationTemplate({
        ...base,
        orderNumber: 'LWL-2026-ABC123',
        items: [{ name: 'Sculpting Trainer', quantity: 1, price: '$59.99', size: 'M', compression: 'HIGH' }],
        subtotal: '$59.99',
        shipping: '$10.00',
        total: '$69.99',
        shippingAddress: {
          name: 'Amina Okafor',
          address: '14 Broad Street',
          city: 'Lagos',
          state: 'Lagos',
          country: 'Nigeria',
          postalCode: '101001',
        },
      }),
      ['LWL-2026-ABC123', '$69.99'],
    )
  })

  it('payment instructions render destination and amount', () => {
    assertRendered(
      'payment instructions',
      getPaymentInstructionsTemplate({
        ...base,
        orderNumber: 'LWL-2026-ABC123',
        orderId: 'order-1',
        paymentMethod: 'Cash App',
        paymentLink: 'https://cash.app/$LilyWaistLine',
        paymentLabel: '$LilyWaistLine',
        amount: '$69.99',
        items,
      }),
      ['LWL-2026-ABC123', '$LilyWaistLine'],
    )
  })

  it('payment received renders', () => {
    assertRendered(
      'payment received',
      getPaymentReceivedTemplate({
        ...base,
        orderNumber: 'LWL-2026-ABC123',
        paymentMethod: 'Cash App',
        amount: '$69.99',
        items,
      }),
      ['LWL-2026-ABC123'],
    )
  })

  it('payment received renders loyalty earnings when supplied', () => {
    assertRendered(
      'payment received loyalty',
      getPaymentReceivedTemplate({
        ...base,
        orderNumber: 'LWL-2026-ABC123',
        paymentMethod: 'Cash App',
        amount: '$69.99',
        pointsEarned: 69,
        pointsBalance: 119,
        loyaltyUrl: 'https://www.lilywaistline.com/account/loyalty',
        items,
      }),
      ['69', '/account/loyalty'],
    )
  })

  it('payment proof received renders order tracking link', () => {
    const rendered = getPaymentProofReceivedTemplate({
      ...base,
      orderNumber: 'LWL-2026-ABC123',
      orderId: 'order-1',
      fileName: 'cashapp-proof.png',
    })
    assertRendered('payment proof received', rendered, ['LWL-2026-ABC123', '/orders/order-1', 'cashapp-proof.png'])
    assert.ok(rendered.subject.includes('received your payment proof'))
  })

  it('post-delivery prompt renders review, photo, and referral actions', () => {
    const rendered = getPostDeliveryPromptTemplate({
      ...base,
      orderNumber: 'LWL-2026-ABC123',
      orderId: 'order-1',
      productName: 'Sculpting Classic Waist Trainer',
      reviewUrl: 'https://www.lilywaistline.com/product/p1/sculpting#reviews',
      referralCode: 'ABCD2345',
    })
    assertRendered('post delivery prompt', rendered, ['Sculpting Classic Waist Trainer', '#reviews', '/orders/order-1', 'ABCD2345'])
  })

  it('loyalty reminder renders balance and referral code', () => {
    const rendered = getLoyaltyReminderTemplate({
      ...base,
      pointsBalance: 250,
      pointsValueLabel: '$2.50',
      referralCode: 'ABCD2345',
    })
    assertRendered('loyalty reminder', rendered, ['$2.50', '/account/loyalty', 'ABCD2345'])
  })

  it('payment rejected renders the reason', () => {
    assertRendered(
      'payment rejected',
      getPaymentRejectedTemplate({
        ...base,
        orderNumber: 'LWL-2026-ABC123',
        orderId: 'order-1',
        paymentMethod: 'PayPal',
        amount: '$69.99',
        reason: 'Amount does not match',
        items,
      }),
      ['Amount does not match'],
    )
  })

  it('processing renders', () => {
    assertRendered(
      'processing',
      getOrderProcessingTemplate({ ...base, orderNumber: 'LWL-2026-ABC123', items }),
      ['LWL-2026-ABC123'],
    )
  })

  it('shipped renders', () => {
    assertRendered(
      'shipped',
      getOrderShippedTemplate({ ...base, orderNumber: 'LWL-2026-ABC123', items }),
      ['LWL-2026-ABC123'],
    )
  })

  it('delivered renders', () => {
    assertRendered(
      'delivered',
      getOrderDeliveredTemplate({ ...base, orderNumber: 'LWL-2026-ABC123' }),
      ['LWL-2026-ABC123'],
    )
  })

  it('cancelled renders the reason when provided', () => {
    assertRendered(
      'cancelled',
      getOrderCancelledTemplate({ ...base, orderNumber: 'LWL-2026-ABC123', reason: 'Payment window ended' }),
      ['Payment window ended'],
    )
  })

  it('shipping update renders carrier and tracking number', () => {
    assertRendered(
      'shipping update',
      getShippingUpdateTemplate({
        ...base,
        orderNumber: 'LWL-2026-ABC123',
        carrier: 'USPS',
        trackingNumber: '9400111899560334421234',
        estimatedDelivery: '2026-01-05',
        items,
      }),
      ['USPS', '9400111899560334421234'],
    )
  })
})

describe('payment reminder email template', () => {
  const reminderBase = {
    ...base,
    orderNumber: 'LWL-2026-TEST01',
    orderId: 'order-1',
    deadlineLabel: 'Jan 2, 2026, 9:00 AM',
    paymentMethodLabel: 'Cash App',
  }

  it('early reminder renders deadline and order link', () => {
    const rendered = getPaymentReminderTemplate({ ...reminderBase, stage: 'EARLY' })
    assertRendered('payment reminder early', rendered, ['LWL-2026-TEST01', '/orders/order-1'])
    assert.ok(rendered.subject.includes('Payment reminder'))
  })

  it('final reminder renders an urgent subject', () => {
    const rendered = getPaymentReminderTemplate({ ...reminderBase, stage: 'FINAL' })
    assertRendered('payment reminder final', rendered, ['LWL-2026-TEST01'])
    assert.ok(rendered.subject.includes('Final reminder'))
  })
})

describe('back in stock email template', () => {
  it('renders product, variant, and shop link', () => {
    const rendered = getBackInStockTemplate({
      ...base,
      productName: 'Sculpting Classic Waist Trainer',
      productUrl: 'https://lilywaistline.com/product/p1/sculpting-classic',
      variantLabel: 'M · HIGH',
    })
    assertRendered('back in stock', rendered, ['Sculpting Classic Waist Trainer', 'M · HIGH', '/product/p1/'])
    assert.ok(rendered.subject.includes('back in stock'))
  })

  it('renders without a variant label', () => {
    const rendered = getBackInStockTemplate({
      ...base,
      productName: 'Everyday Comfort Waist Trainer',
      productUrl: 'https://lilywaistline.com/product/p2/everyday-comfort',
      variantLabel: null,
    })
    assertRendered('back in stock product-wide', rendered, ['Everyday Comfort Waist Trainer'])
  })
})

describe('cart reminder email template', () => {
  const cartBase = {
    ...base,
    cartUrl: 'https://lilywaistline.com/cart',
    items: [
      { name: 'Everyday Comfort Waist Trainer', variantLabel: 'M · MEDIUM', quantity: 1, lineLabel: '$44.99' },
      { name: 'Postpartum Recovery Trainer', variantLabel: 'L · LIGHT', quantity: 2, lineLabel: '$139.98' },
    ],
    subtotalLabel: '$184.97',
  }

  it('renders items, subtotal, and cart link', () => {
    const rendered = getCartReminderTemplate(cartBase)
    assertRendered('cart reminder', rendered, ['Everyday Comfort Waist Trainer', 'L · LIGHT', '$184.97', '/cart'])
    assert.ok(rendered.subject.includes('left something'))
  })
})
