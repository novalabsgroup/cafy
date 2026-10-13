-- ============================================================================
-- Cafy — demo content
--
-- Everything here is sample data meant to be replaced from /admin.
-- Prices are in the currency's minor unit: 14000 = 140.00 TRY.
-- Photos are hot-linked from Unsplash (Unsplash License — free to use,
-- https://unsplash.com/license). Replace them with your own from the dashboard.
-- Safe to re-run: it only inserts rows that are missing.
-- ============================================================================

insert into public.site_settings (
  cafe_name, tagline, currency, theme,
  hero_eyebrow, hero_title, hero_subtitle, hero_image_path,
  about_title, about_body, about_image_path, about_highlights,
  phone, whatsapp, email, address, maps_url,
  footer_text, seo_title, seo_description
)
select
  'بُنّ وهيل',
  'قهوة مختصة وحلويات تُخبز كل صباح',
  'TRY',
  'espresso',
  'محمصة وكافيه',
  'قهوة تحضر على مهل',
  'حبوب مختارة تُحمّص على دفعات صغيرة، وحلويات طازجة، ومكان هادئ يليق بقهوتك. تصفّح المنيو واطلب على طاولتك.',
  'https://images.unsplash.com/photo-1495862433577-132cf20d7902',
  'حكاية بُنّ وهيل',
  E'بدأنا بفكرة بسيطة: أن يكون فنجان القهوة اليومي لحظة تستحق التوقف.\n\nنختار الحبوب بعناية، ونضبط كل وصفة حتى تخرج كما نحبها، ونخبز حلوياتنا في الصباح. هذا النص تجريبي ويمكن تعديله بالكامل من لوحة التحكم.',
  'https://images.unsplash.com/photo-1532713107108-dfb5d8d2fc42',
  '[
    {"title": "تحميص على دفعات صغيرة", "body": "نحمّص الكميات التي نحتاجها فقط ليبقى البُن طازجاً."},
    {"title": "حلويات تُخبز يومياً", "body": "كرواسون وكيك وحلويات تُحضَّر في مطبخنا كل صباح."},
    {"title": "مكان للعمل والجلسات", "body": "إنترنت سريع، وزوايا هادئة، وموسيقى على مستوى مريح."}
  ]'::jsonb,
  '+90 212 000 00 00',
  '+90 500 000 00 00',
  'hello@example.com',
  'عنوان تجريبي، إسطنبول، تركيا',
  'https://maps.google.com/?q=Istanbul',
  'جميع المحتويات والأسعار المعروضة تجريبية ويمكن تعديلها من لوحة التحكم.',
  'بُنّ وهيل | قهوة مختصة وحلويات',
  'منيو بُنّ وهيل: قهوة مختصة، مشروبات ساخنة وباردة، حلويات ووجبات خفيفة. اطلب من طاولتك بسهولة.'
where not exists (select 1 from public.site_settings);

insert into public.page_sections (key, title, subtitle, sort_order) values
  ('featured',     'المختارات',      'أكثر ما يطلبه ضيوفنا هذا الموسم', 10),
  ('about',        'من نحن',         null,                              20),
  ('gallery',      'من أجوائنا',     'لقطات من المكان والمطبخ والبار',  30),
  ('testimonials', 'آراء الضيوف',    null,                              40),
  ('contact',      'زورونا',         'نسعد باستقبالكم كل يوم',          50)
on conflict (key) do nothing;

insert into public.business_hours (day_of_week, is_closed, opens_at, closes_at) values
  (0, false, '09:00', '23:00'), -- الأحد
  (1, false, '08:00', '23:00'),
  (2, false, '08:00', '23:00'),
  (3, false, '08:00', '23:00'),
  (4, false, '08:00', '23:00'),
  (5, false, '08:00', '01:00'), -- الجمعة: حتى الواحدة بعد منتصف الليل
  (6, false, '08:00', '01:00')
on conflict (day_of_week) do nothing;

insert into public.categories (id, name, description, sort_order) values
  ('0a6b1f3e-1c1a-4a51-9a10-000000000001', 'مشروبات ساخنة', 'كلاسيكيات الإسبريسو والشاي والشوكولا الساخنة', 10),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000002', 'مشروبات باردة', 'منعشة ومحضّرة عند الطلب', 20),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000003', 'قهوة مختصة',    'طرق تحضير يدوية تُبرز نكهة كل محصول', 30),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000004', 'حلويات',        'تُخبز في مطبخنا كل صباح', 40),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000005', 'وجبات خفيفة',   'لقيمات طازجة تناسب الفطور وما بعده', 50)
on conflict (id) do nothing;

insert into public.products (
  category_id, name, short_description, description, image_path,
  price_minor, sale_price_minor, status, is_available, is_featured, sort_order
)
select * from (values
  -- مشروبات ساخنة
  ('0a6b1f3e-1c1a-4a51-9a10-000000000001'::uuid, 'كابتشينو',
   'إسبريسو مزدوج مع حليب مخفوق برغوة كثيفة',
   'جرعتان من إسبريسو الدار مع حليب مبخّر برغوة مخملية متوازنة. يُقدَّم بفنجان 240 مل.',
   'https://images.unsplash.com/photo-1563311977-d285756282dc', 14000, null, 'published', true, true, 10),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000001', 'لاتيه',
   'إسبريسو ناعم مع كمية أكبر من الحليب',
   'لاتيه كلاسيكي برغوة رقيقة ونكهة حليبية ناعمة. يمكن طلبه بحليب الشوفان أو اللوز.',
   'https://images.unsplash.com/photo-1531441802565-2948024f1b22', 15000, null, 'published', true, false, 20),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000001', 'موكا',
   'إسبريسو وشوكولا داكنة وحليب مخفوق',
   'مزيج غني من إسبريسو الدار وصلصة الشوكولا الداكنة والحليب المبخّر، مع رشة كاكاو.',
   'https://images.unsplash.com/photo-1618576230663-9714aecfb99a', 16500, 14500, 'published', true, false, 30),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000001', 'شوكولا ساخنة',
   'شوكولا بلجيكية مذابة مع حليب كامل الدسم',
   'شوكولا داكنة بنسبة كاكاو عالية تُذاب مع الحليب ببطء حتى قوام كريمي.',
   'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed', 15000, null, 'published', true, false, 40),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000001', 'شاي تركي',
   'شاي أسود مخمّر على الطريقة التقليدية',
   'يُقدَّم في كأس الإستكان التقليدي. اطلب إبريقاً للطاولة إن كنتم مجموعة.',
   'https://images.unsplash.com/photo-1546641555-20676239fb5d', 4000, null, 'published', true, false, 50),

  -- مشروبات باردة
  ('0a6b1f3e-1c1a-4a51-9a10-000000000002', 'آيس لاتيه',
   'إسبريسو مع حليب بارد ومكعبات ثلج',
   'إسبريسو مزدوج يُسكب فوق حليب بارد وثلج. أضف شراب الكراميل أو الفانيلا بحسب رغبتك.',
   'https://images.unsplash.com/photo-1461023058943-07fcbe16d735', 16500, null, 'published', true, true, 10),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000002', 'آيس ماتشا لاتيه',
   'ماتشا يابانية مخفوقة مع حليب بارد',
   'ماتشا بدرجة الطهي تُخفق يدوياً ثم تُسكب فوق حليب بارد وثلج.',
   'https://images.unsplash.com/photo-1717603545758-88cc454db69b', 19000, null, 'published', false, false, 20),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000002', 'ليموناضة بالنعناع',
   'ليمون طازج ونعناع وثلج مجروش',
   'ليمون يُعصر عند الطلب مع أوراق نعناع طازجة وقليل من السكر. يمكن طلبها بدون سكر.',
   'https://images.unsplash.com/photo-1523677011781-c91d1bbe2f9e', 13000, 11000, 'published', true, false, 30),

  -- قهوة مختصة
  ('0a6b1f3e-1c1a-4a51-9a10-000000000003', 'V60 بالتقطير',
   'قهوة مفلترة يدوياً تُبرز النكهات الفاكهية',
   'نحضّرها بالتقطير اليدوي من محصول الموسم. اسأل الباريستا عن المحصول المتوفر اليوم وملاحظات نكهته.',
   'https://images.unsplash.com/photo-1442512595331-e89e73853f31', 21000, null, 'published', true, true, 10),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000003', 'كولد برو',
   'قهوة مُنقوعة على البارد لمدة 18 ساعة',
   'نقع بطيء على البارد يعطي قهوة ناعمة قليلة الحموضة. تُقدَّم مع الثلج.',
   'https://images.unsplash.com/photo-1759259639356-6eee63241869', 18500, null, 'published', true, false, 20),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000003', 'إسبريسو مزدوج',
   'جرعتان مركّزتان من خلطة الدار',
   'خلطة متوازنة بنكهات الشوكولا والكراميل، تُستخلص في 28 ثانية تقريباً.',
   'https://images.unsplash.com/photo-1610632380989-680fe40816c6', 11000, null, 'published', true, false, 30),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000003', 'قهوة تركية',
   'تُطهى على مهل في الركوة مع الهيل حسب الرغبة',
   'بُن مطحون ناعماً جداً يُطهى في الركوة النحاسية. حدّد مستوى السكر في الملاحظات: سادة، وسط، أو حلوة.',
   'https://images.unsplash.com/photo-1774529233247-d3f34ed11994', 11000, null, 'published', true, false, 40),

  -- حلويات
  ('0a6b1f3e-1c1a-4a51-9a10-000000000004', 'تشيز كيك التوت',
   'قاعدة بسكويت مقرمشة وكريمة جبن ناعمة',
   'تشيز كيك مخبوز على طريقة نيويورك، مع صلصة توت أحمر تُحضَّر في مطبخنا.',
   'https://images.unsplash.com/photo-1676300185983-d5f242babe34', 22000, null, 'published', true, true, 10),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000004', 'تيراميسو',
   'بسكويت مشبع بالإسبريسو وكريمة الماسكاربوني',
   'طبقات من بسكويت السافوياردي المنقوع بإسبريسو الدار وكريمة الماسكاربوني، مع رشة كاكاو.',
   'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9', 21000, null, 'published', true, false, 20),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000004', 'براونيز',
   'براونيز طرية بقطع الشوكولا الداكنة',
   'قوام طري من الداخل وقشرة رقيقة من الأعلى. ألذ مع كرة آيس كريم فانيلا.',
   'https://images.unsplash.com/photo-1606313564200-e75d5e30476c', 16000, 13000, 'published', true, false, 30),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000004', 'كيكة الشوكولا',
   'طبقات من الكيك والموس وصلصة الغاناش',
   'كيك شوكولا رطب بطبقات موس خفيفة وغطاء من الغاناش اللامع.',
   'https://images.unsplash.com/photo-1602351447937-745cb720612f', 23000, null, 'published', false, false, 40),

  -- وجبات خفيفة
  ('0a6b1f3e-1c1a-4a51-9a10-000000000005', 'كرواسون بالزبدة',
   'عجينة مورّقة تُخبز صباحاً',
   'كرواسون فرنسي بزبدة طبيعية وطبقات هشة. يُقدَّم دافئاً مع مربى الدار عند الطلب.',
   'https://images.unsplash.com/photo-1623334044303-241021148842', 12000, null, 'published', true, true, 10),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000005', 'توست الأفوكادو',
   'خبز العجين المخمّر مع أفوكادو وطماطم كرزية',
   'شريحة خبز محمّصة مع أفوكادو مهروس بالليمون، وطماطم كرزية، وبذور، ورشة فلفل.',
   'https://images.unsplash.com/photo-1783307525039-b92506474dc8', 29000, null, 'published', true, false, 20),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000005', 'تشاباتا الحلوم',
   'حلوم مشوي وخضار ورقية وزيتون',
   'خبز تشاباتا محمّص مع حلوم مشوي، وخضار ورقية، وزيتون، وصلصة البيستو.',
   'https://images.unsplash.com/photo-1785960072671-adedfa5d9fc8', 27000, null, 'published', true, false, 30),
  ('0a6b1f3e-1c1a-4a51-9a10-000000000005', 'وافل بلجيكي',
   'وافل مقرمش مع شراب القيقب',
   'مسودة غير منشورة، تظهر في لوحة التحكم فقط حتى يتم نشرها.',
   'https://images.unsplash.com/photo-1562376552-0d160a2f238d', 24000, null, 'draft', true, false, 40)
) as v(category_id, name, short_description, description, image_path,
       price_minor, sale_price_minor, status, is_available, is_featured, sort_order)
where not exists (select 1 from public.products);

insert into public.gallery_images (image_path, alt_text, caption, sort_order)
select v.image_path, v.alt_text, v.caption, v.sort_order
from (values
  ('https://images.unsplash.com/photo-1511081692775-05d0f180a065', 'صالة الكافيه مع إضاءة معلقة دافئة', 'الصالة الرئيسية', 10),
  ('https://images.unsplash.com/photo-1563311977-d285756282dc',    'رسم لاتيه على كابتشينو',            'فن اللاتيه',      20),
  ('https://images.unsplash.com/photo-1567880905822-56f8e06fe630', 'بار القهوة بتصميم منحني',           'البار',           30),
  ('https://images.unsplash.com/photo-1553292218-4892c2e7e1ae',    'باريستا يحمل حاملَي إسبريسو بالبن المطحون', 'التحضير', 40),
  ('https://images.unsplash.com/photo-1447933601403-0c6688de566e', 'حبوب قهوة محمّصة',                  'محصول الموسم',    50),
  ('https://images.unsplash.com/photo-1453614512568-c4024d13c247', 'رفوف ومعدات القهوة خلف البار',       null,              60),
  ('https://images.unsplash.com/photo-1623334044303-241021148842', 'كرواسون طازج',                       'من فرن الصباح',   70),
  ('https://images.unsplash.com/photo-1542372147193-a7aca54189cd', 'لاتيه وكرواسون وكتاب على طاولة',     'زاوية القراءة',  80)
) as v(image_path, alt_text, caption, sort_order)
where not exists (select 1 from public.gallery_images);

insert into public.testimonials (author_name, body, rating, is_sample, sort_order)
select v.author_name, v.body, v.rating, true, v.sort_order
from (values
  ('سارة', 'الكابتشينو متوازن والرغوة ممتازة، والمكان هادئ ومناسب للعمل.', 5, 10),
  ('عمر',  'جربت V60 من محصول الموسم وكانت النكهة واضحة جداً. الخدمة سريعة.', 5, 20),
  ('ليلى', 'التشيز كيك رائع، وأتمنى لو كانت الجلسات الخارجية أكثر.', 4, 30),
  ('يوسف', 'الأسعار مناسبة للجودة، والمنيو عبر الهاتف سهل الاستخدام.', 5, 40)
) as v(author_name, body, rating, sort_order)
where not exists (select 1 from public.testimonials);
