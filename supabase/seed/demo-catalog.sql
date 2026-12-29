-- Demo catalog seed for the NEW Supabase project (dev/preview only).
-- Inserts 3 sample products with full variant matrices (sizes x compression
-- x colors) and gallery images, idempotently by slug. Product management UI
-- arrives in Phase 7; remove these rows before launch if not wanted.
-- Applied to project ojtflycdjysarebfjitd on 2026-12-28.

insert into public."Product" (id, name, slug, "shortDescription", description, "basePrice", "compareAtPrice", currency, status, "createdAt", "updatedAt")
select gen_random_uuid()::text, v.name, v.slug, v.short_description, v.description, v.base_price, v.compare_at_price, 'USD', 'ACTIVE'::"ProductStatus", now() - v.age, now()
from (values
  ('Sculpting Classic Waist Trainer','sculpting-classic-waist-trainer','Our signature firm-control trainer for an instantly sculpted silhouette.','Engineered with breathable latex-free compression panels and flexible steel boning that supports your core without restricting movement. Wear it for workouts, errands, or all day under your favorite outfits. Features adjustable hook-and-eye closures, anti-roll grip lining, and a smooth, invisible finish under clothing.', 59.99, 79.99, interval '12 days'),
  ('Everyday Comfort Waist Trainer','everyday-comfort-waist-trainer','Light, breathable everyday shaping with gentle support.','A softer take on shaping: lightweight, moisture-wicking fabric with moderate compression that smooths your waistline comfortably from morning to night. Ideal first-time trainer or all-day wear.', 44.99, 59.99, interval '5 days'),
  ('Postpartum Recovery Trainer','postpartum-recovery-trainer','Supportive recovery trainer designed for new mothers.','Designed with obstetrician-informed abdominal support, an extended back panel, and gentle, adjustable compression. Helps you feel supported and confident as your body recovers. Please consult your physician before use.', 69.99, 89.99, interval '2 days')
) as v(name, slug, short_description, description, base_price, compare_at_price, age)
where not exists (select 1 from public."Product" p where p.slug = v.slug);

insert into public."ProductVariant" (id, "productId", size, "compressionLevel", color, sku, price, "stockQuantity", "lowStockThreshold", position, "createdAt", "updatedAt")
select gen_random_uuid()::text, p.id, combo.size, combo.compression_level, combo.color,
  'LWL-' || prefix.code || '-' || combo.size || '-' || upper(left(combo.color,3)) || '-' || upper(left(combo.compression_level,3)),
  case when combo.compression_level='MEDIUM' and combo.size='S' then null else p."basePrice" + (case when combo.compression_level='HIGH' then 5 else 0 end) + (case when combo.size='XL' then 3 else 0 end) end,
  case when combo.size='S' and combo.color='Nude' then 3 when combo.size='XL' and combo.compression_level='HIGH' then 0 else (abs(hashtext(prefix.code || combo.size || combo.color || combo.compression_level)) % 18) + 4 end,
  5,
  row_number() over (partition by p.slug order by combo.size, combo.compression_level, combo.color),
  now(), now()
from public."Product" p
join (values ('CLS','sculpting-classic-waist-trainer'),('EVR','everyday-comfort-waist-trainer'),('REC','postpartum-recovery-trainer')) as prefix(code, slug) on prefix.slug = p.slug
cross join (values ('S'),('M'),('L'),('XL')) as sz(size)
cross join (values ('LIGHT'),('MEDIUM'),('HIGH')) as comp(compression_level)
cross join (values ('Black'),('Nude')) as col(color)
cross join lateral (select sz.size as size, comp.compression_level as compression_level, col.color as color) combo
where not exists (select 1 from public."ProductVariant" pv where pv."productId" = p.id)
and (
  (prefix.code='CLS' and comp.compression_level in ('MEDIUM','HIGH')) or
  (prefix.code='EVR' and comp.compression_level in ('LIGHT','MEDIUM')) or
  (prefix.code='REC' and comp.compression_level in ('MEDIUM','HIGH'))
);

insert into public."ProductImage" (id, "productId", url, "storagePath", "altText", "imageType", "isDefault", "sortOrder", "createdAt", "updatedAt")
select gen_random_uuid()::text, p.id, img.url, img.url, p.name, 'gallery', true, 0, now(), now()
from public."Product" p
join (values
  ('sculpting-classic-waist-trainer', '/images/brand/product-sculpt.jpg'),
  ('everyday-comfort-waist-trainer', '/images/brand/product-everyday.jpg'),
  ('postpartum-recovery-trainer', '/images/brand/product-postpartum.jpg')
) as img(slug, url) on img.slug = p.slug
where not exists (select 1 from public."ProductImage" pi where pi."productId" = p.id);

insert into public."ProductImage" (id, "productId", url, "storagePath", "altText", "imageType", "isDefault", "sortOrder", "createdAt", "updatedAt")
select gen_random_uuid()::text, p.id, '/images/brand/detail-fabric.jpg', '/images/brand/detail-fabric.jpg',
  'Close-up of breathable mesh compression fabric and panel stitching', 'gallery', false, 1, now(), now()
from public."Product" p
where exists (select 1 from public."ProductImage" pi where pi."productId" = p.id and pi."isDefault" = true)
and not exists (select 1 from public."ProductImage" pi where pi."productId" = p.id and pi."sortOrder" = 1);

-- Demo payment recipients + welcome coupon (dev/preview only).
update public."PaymentConfiguration" set "cashAppHandle" = '$LilyWaistLineDemo', enabled = true, "updatedAt" = now() where "paymentMethod" = 'CASH_APP';
update public."PaymentConfiguration" set "paypalHandle" = 'lilywaistline-demo', "paypalEmail" = 'payments-demo@lilywaistline.com', enabled = true, "updatedAt" = now() where "paymentMethod" = 'PAYPAL';
insert into public."Coupon" (id, code, type, value, "minSubtotal", "maxDiscount", "usageLimit", "usedCount", active, "createdAt", "updatedAt")
values (gen_random_uuid()::text, 'WELCOME10', 'PERCENT'::"CouponType", 10, 0, 25, null, 0, true, now(), now())
on conflict (code) do nothing;

-- First bundle activation (idempotent by slug). Discount applies in cart,
-- checkout, and order placement automatically.
insert into public."Bundle" (id, name, slug, description, "discountPercent", "isActive", "sortOrder", "createdAt", "updatedAt")
values (
  gen_random_uuid()::text,
  'Complete the set',
  'complete-the-set',
  'One of each trainer, so you can match compression and comfort to the day. The discount applies automatically when all three styles are in your cart.',
  10,
  true,
  0,
  now(),
  now()
)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  "discountPercent" = excluded."discountPercent",
  "isActive" = excluded."isActive",
  "sortOrder" = excluded."sortOrder",
  "updatedAt" = now();

insert into public."BundleProduct" ("bundleId", "productId")
select b.id, p.id
from public."Bundle" b
join public."Product" p on p.slug in ('postpartum-recovery-trainer','everyday-comfort-waist-trainer','sculpting-classic-waist-trainer')
where b.slug = 'complete-the-set'
on conflict ("bundleId", "productId") do nothing;
