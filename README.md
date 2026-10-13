# Cafy: موقع كافيه مع منيو وسلة ولوحة تحكم

موقع كافيه عربي (RTL) بأولوية للهاتف، فيه:

- **صفحة رئيسية** بأقسام قابلة للترتيب والإخفاء: الواجهة، المختارات، من نحن، المعرض، آراء العملاء، التواصل وساعات العمل.
- **منيو تفاعلي** على `/menu`، مناسب للوصول من QR Code: أقسام، بحث عربي ذكي، تفاصيل المنتج، ملاحظات.
- **سلة بدون تسجيل** محفوظة في المتصفح، و**ملخص طلب** على `/order` يعرضه الزبون للموظف، مع وضع عرض بملء الشاشة وطباعة.
- **لوحة تحكم** على `/admin`: الأقسام، المنتجات، المعرض، الآراء، وكل إعدادات الموقع، مع حفظ فعلي في Supabase.

> ملخص الطلب **ليس** دفعاً إلكترونياً ولا فاتورة ضريبية ولا يرسل الطلب. لا تُحفظ طلبات الزوار أو بياناتهم في قاعدة البيانات.

## التقنيات

| الطبقة | الأداة |
| --- | --- |
| الواجهة | Next.js 16 (App Router، Cache Components) + React 19 + TypeScript |
| التصميم | Tailwind CSS 4، خطوط Reem Kufi وIBM Plex Sans Arabic |
| الحركة | Motion، وحركات CSS للعناصر الأساسية (تعمل قبل تحميل JavaScript) |
| المكونات | Base UI (النوافذ والأدراج)، dnd-kit (الترتيب)، Sonner (الإشعارات)، Phosphor (الأيقونات) |
| البيانات | Supabase: PostgreSQL + Auth + Storage، والتحقق بـ Zod |
| السلة | Zustand مع localStorage |

## التشغيل محلياً

يتطلب Node.js 20.9 أو أحدث.

```bash
npm install
cp .env.example .env.local   # ثم املأ القيم (انظر القسم التالي)
npm run dev
```

بدون متغيرات Supabase يعرض الموقع صفحة تشرح ما ينقص بدلاً من الانهيار.

## ربط Supabase

### 1. إنشاء المشروع

أنشئ مشروعاً جديداً من [supabase.com](https://supabase.com/dashboard). من **Project Settings → API Keys** انسخ:

| القيمة | أين تضعها |
| --- | --- |
| Project URL | `NEXT_PUBLIC_SUPABASE_URL` |
| Publishable key (`sb_publishable_…`) أو anon key | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| Secret key (`sb_secret_…`) أو service_role | `SUPABASE_SECRET_KEY`، **في `.env.local` فقط** |

المفتاح السري يُستخدم فقط في سكربتات تشغّلها على جهازك. لا تضعه في Vercel، ولا في أي متغير يبدأ بـ `NEXT_PUBLIC_`.

### 2. إنشاء الجداول والسياسات والبيانات الأولية

**الطريقة الأسهل (SQL Editor):**

```bash
npm run sql:bundle
```

ينتج الملف `supabase/dist/setup.sql` الذي يجمع كل ملفات الترحيل ثم البيانات الأولية. افتح **SQL Editor** في لوحة Supabase، الصق محتواه، ثم شغّله مرة واحدة.

**أو عبر Supabase CLI:**

```bash
npx supabase login
npx supabase init            # مرة واحدة، ينشئ supabase/config.toml فقط
npx supabase link --project-ref <project-ref>
npx supabase db push         # يطبّق supabase/migrations
```

بعدها شغّل `supabase/seed.sql` من SQL Editor. يمكن تشغيله أكثر من مرة دون تكرار البيانات.

الملفات بالترتيب:

| الملف | المحتوى |
| --- | --- |
| `20261013000100_schema.sql` | الجداول والقيود والفهارس |
| `20261013000200_security.sql` | RLS والصلاحيات ودالة `private.is_admin()` |
| `20261013000300_admin_functions.sql` | دوال الترتيب، والحذف الآمن للأقسام، وفحص استخدام الصور |
| `20261013000400_storage.sql` | bucket الصور `site-media` وسياساته |
| `20261013000500_service_role_grants.sql` | صلاحيات تحتاجها سكربتات الإدارة المحلية |
| `seed.sql` | 5 أقسام، 20 منتجاً (منها مسودة)، إعدادات، ساعات عمل، معرض، آراء تجريبية |

### 3. إعدادات المصادقة في Supabase

في **Authentication**:

1. **Sign In / Providers → Email:** أوقف **Allow new users to sign up**. لا يوجد تسجيل عام، والحسابات تُنشأ بالسكربت فقط.
2. **URL Configuration:**
   - **Site URL:** عنوان موقعك، مثل `https://cafe.example.com`.
   - **Redirect URLs:** أضف `https://cafe.example.com/auth/confirm` و`http://localhost:3000/auth/confirm`.
3. **Emails → Reset Password** (مستحسن): ليعمل رابط الاستعادة حتى لو فُتح من جهاز آخر، غيّر رابط القالب إلى:

   ```
   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/admin/reset-password
   ```

   القالب الافتراضي يعمل أيضاً، لكن بشرط فتح الرابط في نفس المتصفح الذي طلب الاستعادة.

بريد Supabase المدمج محدود العدد ومخصص للتجربة. للاستخدام الفعلي اربط مزود SMTP من **Authentication → Emails → SMTP Settings**.

### 4. تجهيز أول مدير

```bash
npm run admin:create -- owner@example.com
```

يطلب كلمة مرور (لا تظهر أثناء الكتابة)، وينشئ الحساب، ويضيفه إلى `admin_members`. إذا كان الحساب موجوداً يمنحه الصلاحية فقط.

- `npm run admin:create -- owner@example.com --invite` يرسل دعوة بالبريد ليختار المدير كلمة مروره بنفسه.
- `npm run admin:create -- someone@example.com --remove` يسحب صلاحية الإدارة.

**بديل يدوي من SQL Editor:** أنشئ المستخدم من **Authentication → Users → Add user**، ثم:

```sql
insert into public.admin_members (user_id, role)
select id, 'owner' from auth.users where email = 'owner@example.com';
```

مجرد وجود حساب لا يعطي أي صلاحية. الصلاحية تأتي من `admin_members` فقط، ولا يستطيع أي مستخدم الكتابة في هذا الجدول عبر الـ API، ولا حتى المدير نفسه.

## النشر (Vercel)

1. ارفع المشروع إلى GitHub واستورده في Vercel.
2. أضف المتغيرات: `NEXT_PUBLIC_SUPABASE_URL`، `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`، `NEXT_PUBLIC_SITE_URL` (عنوان الموقع النهائي).
3. **لا تضف** `SUPABASE_SECRET_KEY`، فالموقع لا يحتاجه.
4. المتغيرات تُقرأ وقت البناء. بعد أي تعديل عليها أعد النشر (Redeploy).
5. حدّث **Site URL** و**Redirect URLs** في Supabase بعنوان الموقع النهائي.

أي استضافة تدعم Next.js 16 تعمل بنفس الطريقة (`npm run build` ثم `npm start`).

## التحديث والتخزين المؤقت

الصفحات العامة مخزنة مؤقتاً لتكون سريعة. كل حفظ في لوحة التحكم يبطل هذا التخزين فوراً عبر `updateTag`، فتظهر التعديلات مباشرة. التعديلات التي تتم من خارج اللوحة (مثل SQL Editor) تظهر خلال ساعة كحد أقصى، أو فوراً بعد أول حفظ من اللوحة.

عند طلب ملخص الطلب تُعاد قراءة الأسعار والتوفر من قاعدة البيانات مباشرة، دون أي تخزين مؤقت.

## الأسعار والعملة

- تُخزَّن الأسعار أعداداً صحيحة بأصغر وحدة للعملة: `14000` تعني 140.00 ليرة، و`1250` بالدينار الكويتي تعني 1.250.
- كل الحسابات تتم بأعداد صحيحة، ولا يُحوَّل الرقم إلى كسر عشري إلا عند العرض (`src/lib/money.ts`).
- **تغيير العملة لا يحوّل الأسعار.** الرقم المخزن يبقى كما هو، فراجع الأسعار بعد تغيير العملة.

## الأمان باختصار

- RLS مفعّل على كل الجداول. الزائر يقرأ المحتوى المنشور والظاهر فقط، ولا يملك أي صلاحية كتابة.
- عمليات الإدارة تتحقق من العضوية ثلاث مرات: في الصفحة، وفي كل server action، وفي سياسات قاعدة البيانات.
- `private.is_admin()` من نوع `SECURITY DEFINER`، و`search_path` فيها مثبت، ولا يستطيع الزوار استدعاءها، وهي في مخطط غير مكشوف عبر الـ API.
- لا تُقرأ الصلاحيات من `user_metadata`.
- روابط التواصل والخرائط تُقبل فقط إذا بدأت بـ `http(s)`، ويتحقق من ذلك الخادم وقاعدة البيانات معاً.
- الصور: bucket عام للقراءة، والرفع والتعديل والحذف للمدير فقط، بحد 5MB وبأنواع JPG وPNG وWebP وAVIF. أسماء الملفات عشوائية. الصورة القديمة لا تُحذف إلا بعد حفظ الجديدة، وبشرط ألا تكون مستخدمة في مكان آخر.

## الاختبارات

```bash
npm test             # كل ما يلي
npm run test:pricing # حساب السلة والخصومات وتحويل الأسعار
npm run test:contrast # تباين ألوان الأنماط الخمسة (WCAG AA)
npm run test:db      # يشغّل كل migrations وseed على PostgreSQL محلي (PGlite) ويختبر RLS
npm run verify:supabase # يختبر الحماية على مشروع Supabase الحقيقي بحسابات مؤقتة تُحذف بعدها
npm run lint
npm run build
```

`test:db` يحاكي أدوار Supabase ويختبر: إخفاء المحتوى عن الزائر، ومنع الكتابة العامة، ومنع المستخدم غير المدير، ومنع الترقية الذاتية، والقيود، ودوال الإدارة. هذا يختبر SQL نفسه، **ولا يغني عن التحقق على مشروع Supabase الحقيقي** (انظر قائمة التحقق أدناه).

## النسخ الاحتياطي والاستعادة

لا تفترض وجود نسخ احتياطي تلقائي. الخطة المجانية في Supabase لا تتيح تنزيل نسخ من اللوحة، والخطط المدفوعة تختلف في مدة الاحتفاظ وفي توفر الاستعادة لنقطة زمنية (PITR). راجع صفحة [الأسعار](https://supabase.com/pricing) و[وثائق النسخ الاحتياطي](https://supabase.com/docs/guides/platform/backups) لخطتك.

**نسخ يدوي، مستحسن أسبوعياً وقبل أي تعديل كبير:**

```bash
# رابط الاتصال: Project Settings → Database → Connection string (Session pooler)
npx supabase db dump --db-url "postgresql://postgres.<ref>:<password>@<host>:5432/postgres" -f backups/schema.sql
npx supabase db dump --db-url "..." --data-only -f backups/data.sql

# صور الموقع: نسخة الـ SQL لا تتضمن ملفات Storage
npm run backup:storage
```

احفظ مجلد `backups/` خارج الجهاز (مستثنى من git).

**الاستعادة إلى مشروع جديد أو فارغ:**

```bash
psql "postgresql://...:5432/postgres" -f backups/schema.sql
psql "postgresql://...:5432/postgres" -f backups/data.sql
node --env-file=.env.local scripts/storage-backup.mjs restore backups/storage/<التاريخ>
```

ثم أعد إضافة المدير إذا لزم، وحدّث متغيرات البيئة إن تغيّر المشروع.

## هيكل المشروع

```
supabase/
  migrations/            الجداول، RLS، الدوال، Storage
  seed.sql               بيانات تجريبية قابلة للاستبدال
scripts/                 أول مدير، نسخ الصور، اختبارات
src/
  app/(site)/            الموقع العام: / و/menu و/order
  app/admin/             تسجيل الدخول والاستعادة ولوحة التحكم
  app/auth/confirm/      استقبال روابط البريد
  components/site|menu|cart|admin|ui
  lib/
    data/                القراءة (عامة مخزنة مؤقتاً، وإدارية بجلسة المدير)
    actions/             server actions (السلة، المصادقة، الإدارة)
    validation/          مخططات Zod مشتركة بين الواجهة والخادم
    cart/                منطق السلة والتسعير
    supabase/            عملاء Supabase (متصفح، خادم، عام، proxy)
    money.ts theme.ts hours.ts urls.ts media.ts
  proxy.ts               تحديث جلسة الإدارة وتحويل غير المسجلين
```

بيانات الكافيه كلها في قاعدة البيانات، والهوية البصرية في `src/lib/theme.ts`. لاستخدام المشروع لكافيه آخر: مشروع Supabase جديد، ثم migrations وseed، ثم التعديل من اللوحة. لا حاجة لتعديل الكود.

## قائمة التحقق بعد الربط

- [ ] إضافة قسم ومنتج من اللوحة، وظهورهما بعد إعادة تحميل `/menu`.
- [ ] رفع صورة لمنتج ثم استبدالها، والتأكد من حذف القديمة من Storage.
- [ ] تغيير الهاتف أو رابط Instagram وظهوره في الصفحة الرئيسية.
- [ ] ترتيب الأقسام والمنتجات وبقاء الترتيب بعد التحديث.
- [ ] إخفاء قسم، والتأكد من أن `GET /rest/v1/products` بالمفتاح العام لا يعيد منتجاته.
- [ ] محاولة `POST /rest/v1/products` بالمفتاح العام، يجب أن تُرفض.
- [ ] تسجيل الدخول بحساب غير مدير (أُنشئ يدوياً)، والتأكد من رفض التعديل عبر الـ API.
- [ ] تغيير سعر منتج في السلة من اللوحة، ثم فتح `/order` وظهور طلب التأكيد.
- [ ] طباعة الملخص ومعاينته على الهاتف.

## ما تم تنفيذه وما يحتاج إعداداً خارجياً

**منفّذ في الكود:** كل ما سبق من الموقع العام والمنيو والسلة والملخص والطباعة ولوحة التحكم، وكل عمليات CRUD الفعلية، ورفع الصور مع ضغطها، والترتيب بالسحب وبالأزرار، والمصادقة واستعادة كلمة المرور، وملفات SQL كاملة، والاختبارات.

**يحتاج إعداداً منك:**

1. مشروع Supabase وتشغيل SQL كما في الأعلى.
2. متغيرات البيئة محلياً وعلى الاستضافة.
3. إعدادات Auth: إيقاف التسجيل العام، وروابط التحويل، وقالب الاستعادة.
4. SMTP خاص لإرسال البريد بشكل موثوق.
5. إنشاء أول مدير بالسكربت.
6. استبدال المحتوى التجريبي: الاسم، والشعار، والصور، والأسعار، والآراء المعلّمة «مثال»، وبيانات التواصل الوهمية (`+90 … 000`، `example.com`).
7. خطة نسخ احتياطي حسب اشتراكك في Supabase.

صور البيانات الأولية مأخوذة من Unsplash برخصة [Unsplash License](https://unsplash.com/license) ومحمّلة من روابطها الأصلية. يُفضّل استبدالها بصور الكافيه الحقيقية.
