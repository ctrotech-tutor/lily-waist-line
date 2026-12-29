-- Rich demo catalog seed (dev/preview/demo only, wipe before launch).
-- Adds 6 products with full variant matrices and gallery images, 3 journal
-- posts, 10 published reviews, 4 published customer photos, a second bundle,
-- and a second coupon. Idempotent by slug / author+product / code.
-- Applied to project ojtflycdjysarebfjitd on 2026-12-28.
-- Remove ALL demo rows before launch (Admin → Settings → Danger zone),
-- together with the original demo-catalog.sql rows.

insert into public."Product" (id, name, slug, "shortDescription", description, "basePrice", "compareAtPrice", currency, status, "createdAt", "updatedAt")
select gen_random_uuid()::text, v.name, v.slug, v.short_description, v.description, v.base_price, v.compare_at_price, 'USD', 'ACTIVE'::"ProductStatus", now() - v.age, now()
from (values
  ('Zip-Front Sculpt Trainer','zip-front-sculpt-trainer','Firm sculpting with an easy zip front and smooth all-day hold.','All the sculpting power of our classic trainer with a front zip closure that makes getting dressed simple. Structured panels shape the waist and back, while flexible boning keeps everything smooth and supported under clothing.', 64.99, 84.99, interval '1 day'),
  ('Thermal Workout Waist Trainer','thermal-workout-waist-trainer','A flexible workout trainer built for training days.','Made for workouts and active days, this trainer wraps your core with supportive, flexible compression that moves with you. Breathable panels help you stay comfortable through warm-ups, lifts, and cool-downs.', 49.99, 64.99, interval '3 days'),
  ('Seamless Sculpt Camisole','seamless-sculpt-camisole','Everyday smoothing camisole you can wear under anything.','A soft, seamless camisole with gentle all-over smoothing. The knit contours your waist and back without hooks or closures, so it disappears under dresses, tops, and workwear.', 46.99, 59.99, interval '4 days'),
  ('Seamless Sculpt Shorts','seamless-sculpt-shorts','High-waist smoothing shorts with no roll-down waistband.','High-waist seamless shorts that smooth the tummy, waist, and hips. The wide stay-put band keeps them in place from morning to night, with no visible lines under fitted pants or dresses.', 39.99, 49.99, interval '6 days'),
  ('Cotton Comfort Cincher','cotton-comfort-cincher','Soft cotton shaping for gentle everyday wear.','Our gentlest trainer, cut from soft breathable cotton with flexible boning and triple hook-and-eye rows. Light shaping that feels like a supportive layer, ideal for long days and first-time wearers.', 42.99, 54.99, interval '7 days'),
  ('Underbust Support Trainer','underbust-support-trainer','Structured longline support that leaves room to breathe.','A structured underbust trainer that shapes the waist and supports the back while leaving your bust free. Smooth panels and adjustable closures make it a favorite under fitted tops and dresses.', 47.99, 62.99, interval '9 days')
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
join (values ('ZIP','zip-front-sculpt-trainer'),('THM','thermal-workout-waist-trainer'),('CAM','seamless-sculpt-camisole'),('SHT','seamless-sculpt-shorts'),('CTN','cotton-comfort-cincher'),('UND','underbust-support-trainer')) as prefix(code, slug) on prefix.slug = p.slug
cross join (values ('S'),('M'),('L'),('XL')) as sz(size)
cross join (values ('LIGHT'),('MEDIUM'),('HIGH')) as comp(compression_level)
cross join (values ('Black'),('Nude'),('Grey'),('Blush')) as col(color)
cross join lateral (select sz.size as size, comp.compression_level as compression_level, col.color as color) combo
where not exists (select 1 from public."ProductVariant" pv where pv."productId" = p.id)
and (
  (prefix.code='ZIP' and comp.compression_level in ('MEDIUM','HIGH') and col.color in ('Black','Nude')) or
  (prefix.code='THM' and comp.compression_level in ('MEDIUM','HIGH') and col.color in ('Black','Grey')) or
  (prefix.code='CAM' and comp.compression_level in ('LIGHT','MEDIUM') and col.color in ('Nude','Black')) or
  (prefix.code='SHT' and comp.compression_level in ('LIGHT','MEDIUM') and col.color in ('Black','Nude')) or
  (prefix.code='CTN' and comp.compression_level = 'LIGHT' and col.color in ('Blush','Black')) or
  (prefix.code='UND' and comp.compression_level in ('LIGHT','MEDIUM') and col.color in ('Nude','Black'))
);

insert into public."ProductImage" (id, "productId", url, "storagePath", "altText", "imageType", "isDefault", "sortOrder", "createdAt", "updatedAt")
select gen_random_uuid()::text, p.id, img.url, img.url, img.alt, 'gallery', true, 0, now(), now()
from public."Product" p
join (values
  ('zip-front-sculpt-trainer', '/images/brand/product-zipfront.jpg', 'Black zip-front waist trainer with structured panels laid flat on cream'), 
  ('thermal-workout-waist-trainer', '/images/brand/product-thermal.jpg', 'Charcoal thermal workout waist trainer with hook-and-eye closure laid flat on cream'),
  ('seamless-sculpt-camisole', '/images/brand/product-camisole.jpg', 'Nude seamless sculpting camisole laid flat on blush'),
  ('seamless-sculpt-shorts', '/images/brand/product-shorts.jpg', 'Black high-waist seamless sculpting shorts laid flat on cream'),
  ('cotton-comfort-cincher', '/images/brand/product-cincher.jpg', 'Blush pink cotton waist cincher with hook-and-eye closure laid flat on cream'),
  ('underbust-support-trainer', '/images/brand/product-underbust.jpg', 'Cream underbust waist trainer with structured panels laid flat on cream')
) as img(slug, url, alt) on img.slug = p.slug
where not exists (select 1 from public."ProductImage" pi where pi."productId" = p.id and pi."isDefault" = true);

insert into public."ProductImage" (id, "productId", url, "storagePath", "altText", "imageType", "isDefault", "sortOrder", "createdAt", "updatedAt")
select gen_random_uuid()::text, p.id, '/images/brand/detail-fabric.jpg', '/images/brand/detail-fabric.jpg',
  'Close-up of breathable mesh compression fabric and panel stitching', 'gallery', false, 1, now(), now()
from public."Product" p
where p.slug in ('zip-front-sculpt-trainer','thermal-workout-waist-trainer','seamless-sculpt-camisole','seamless-sculpt-shorts','cotton-comfort-cincher','underbust-support-trainer')
and not exists (select 1 from public."ProductImage" pi where pi."productId" = p.id and pi.url = '/images/brand/detail-fabric.jpg');

insert into public."Post" (id, slug, title, excerpt, body, "coverImageUrl", status, "publishedAt", "createdAt", "updatedAt")
select gen_random_uuid()::text, v.slug, v.title, v.excerpt, v.body, v.cover, 'PUBLISHED', now() - v.age, now() - v.age, now()
from (values
  ('waist-training-and-workouts', 'Waist training while you work out: what actually helps', 'A trainer will not melt fat, but the right support can change how a workout feels. Here is how to wear one safely and sensibly.', 'Short answer: a waist trainer does not burn fat, spot-reduce your stomach, or replace training. What supportive compression can do is help you feel held and aware of your core while you move.\n\nWear it for the warmup and the main set, not for the entire gym session. Most people do best with 30 to 90 minutes of training wear, then change into regular clothes. If you feel dizzy, numb, or short of breath, take it off.\n\nSkip high compression for heavy overhead lifts and deep twists. Choose a flexible trainer, like our thermal workout style, and save the firmest corset-style trainers for all-day shaping instead.\n\nAfter training, note how your waist felt hour by hour. That feedback tells you more about your perfect level than any chart: supported and comfortable wins over tight and punishing every time.', '/images/brand/product-thermal.jpg', interval '1 day'),
  ('bodysuit-camisole-or-trainer', 'Shapewear camisole, trainer, or shorts: how to choose', 'Three different jobs, three different days. A quick guide to matching the garment to your outfit and your comfort level.', 'They all smooth, but they do not do the same job. Pick by outfit first and compression second.\n\nChoose a seamless camisole when you want invisible smoothing under dresses and soft tops. There are no hooks, no boning, and nothing to dig in during a long day.\n\nChoose a waist trainer when you want a visibly cinched waist and firmer structure, especially for events, photos, and fitted outfits. Start with medium compression if it is your first trainer.\n\nChoose sculpt shorts when the outfit is fitted through the hips and thighs, like a bodycon dress or tailored trousers. The high waistband smooths the tummy without adding bulk at the top.\n\nStill deciding? Order your usual outfit-day garment first, wear it at home for an hour, and only then judge the fit. Shapewear should feel like a firm hug, never a struggle.', '/images/brand/product-camisole.jpg', interval '3 days'),
  ('zip-front-trainer-fit-tips', 'Getting the zip-front fit right', 'Zip-front trainers dress fast, but fit still matters. Three small checks that make the difference between snug and uncomfortable.', 'A zip closes in seconds, which is exactly why people skip the fit checks they would do with hooks. Take the extra minute.\n\nCheck one: the zip sits flat. If the fabric ripples beside the teeth, you are between sizes. Size up rather than forcing the zip closed.\n\nCheck two: you can take a full breath. Deep, easy breathing means the compression is working with you. Shallow breathing means go up a size or choose a softer level.\n\nCheck three: sit down in it. A trainer that looks perfect standing but digs when you sit will spend the day in a drawer. Bend, sit, reach, then decide.\n\nIf two checks fail, exchange before wearing it out. The right size should feel snug from the first minute, not something you hope to grow into.', '/images/brand/product-zipfront.jpg', interval '6 days')
) as v(slug, title, excerpt, body, cover, age)
where not exists (select 1 from public."Post" post where post.slug = v.slug);

insert into public."Review" (id, "productId", "userId", "orderId", "authorName", rating, title, body, "sizePurchased", "verifiedPurchase", "isPublished", "createdAt", "updatedAt")
select gen_random_uuid()::text, p.id, null, null, v.author, v.rating, v.title, v.body, v.size_purchased, true, true, now() - v.age, now() - v.age
from public."Product" p
join (values
  ('sculpting-classic-waist-trainer','Maya R.',5,'Snatched but still comfortable','Wore it for a full work day and forgot it was on by lunch. The shape under my dress was exactly what I wanted.','M', interval '20 days'),
  ('sculpting-classic-waist-trainer','Jordan T.',5,'Second one already ordered','I bought a second in nude after the first washed so well. Firm without feeling like a costume.','L', interval '9 days'),
  ('everyday-comfort-waist-trainer','Alicia G.',5,'Like a soft hug','Gentle shaping that never digs in when I sit at my desk. Perfect first trainer.','S', interval '14 days'),
  ('everyday-comfort-waist-trainer','Priya S.',4,'Great for errands and long days','Comfortable enough for all day. I sized up from my usual and the fit is spot on.','M', interval '6 days'),
  ('postpartum-recovery-trainer','Danielle M.',5,'Support without squeezing','Felt held and supported in the early weeks without any pinching. The extended back panel really helps.','L', interval '11 days'),
  ('zip-front-sculpt-trainer','Kayla B.',5,'The zip makes mornings easy','On in ten seconds and smooth under everything. No helper needed to hook rows anymore.','M', interval '2 days'),
  ('seamless-sculpt-camisole','Renee W.',4,'Smooth under dresses','Disappears under my wrap dresses and the knit feels nice against skin. Would love more colors.','M', interval '3 days'),
  ('thermal-workout-waist-trainer','Tasha H.',5,'Gym sessions feel different','Supported through my whole workout and it rinses clean easily. Great with the flexible boning.','L', interval '1 day'),
  ('cotton-comfort-cincher','Brooke L.',5,'Gentle everyday shaping','Soft cotton, no itching, and just enough shaping for my normal tops. A lovely starter cincher.','S', interval '4 days'),
  ('seamless-sculpt-shorts','Vanessa P.',4,'No rolling down','Stayed put through a wedding day. Smoothing without feeling like a second skin of rubber.','M', interval '5 days')
) as v(slug, author, rating, title, body, size_purchased, age) on v.slug = p.slug
where not exists (select 1 from public."Review" r where r."authorName" = v.author and r."productId" = p.id);

insert into public."CustomerPhoto" (id, "userId", "productId", "orderId", "authorName", "imageUrl", "storagePath", caption, "isPublished", "createdAt")
select gen_random_uuid()::text, null, p.id, null, v.author, v.url, v.url, v.caption, true, now() - v.age
from public."Product" p
join (values
  ('sculpting-classic-waist-trainer','Maya R.','/images/brand/lifestyle-fit.jpg','Three weeks in and the fit is still snug in the best way.', interval '8 days'),
  ('everyday-comfort-waist-trainer','Alicia G.','/images/brand/product-everyday.jpg','Errand day uniform, all day comfort.', interval '5 days'),
  ('postpartum-recovery-trainer','Danielle M.','/images/brand/product-postpartum.jpg','Feeling supported again, one day at a time.', interval '10 days'),
  ('zip-front-sculpt-trainer','Kayla B.','/images/brand/product-zipfront.jpg','Zip front is a game changer for busy mornings.', interval '1 day')
) as v(slug, author, url, caption, age) on v.slug = p.slug
where not exists (select 1 from public."CustomerPhoto" cp where cp."authorName" = v.author and cp."productId" = p.id);

insert into public."Bundle" (id, name, slug, description, "discountPercent", "isActive", "sortOrder", "createdAt", "updatedAt")
values (
  gen_random_uuid()::text,
  'Sculpt and Smooth Set',
  'sculpt-and-smooth-set',
  'The zip-front trainer for events, the seamless camisole for every day, and sculpt shorts for fitted outfits. One of each, with the set discount applied automatically in your cart.',
  15,
  true,
  1,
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
join public."Product" p on p.slug in ('zip-front-sculpt-trainer','seamless-sculpt-camisole','seamless-sculpt-shorts')
where b.slug = 'sculpt-and-smooth-set'
on conflict ("bundleId", "productId") do nothing;

insert into public."Coupon" (id, code, type, value, "minSubtotal", "maxDiscount", "expiresAt", "usageLimit", "usedCount", active, "createdAt", "updatedAt")
values (gen_random_uuid()::text, 'SELFCARE15', 'PERCENT'::"CouponType", 15, 75, 30, now() + interval '90 days', null, 0, true, now(), now())
on conflict (code) do nothing;
