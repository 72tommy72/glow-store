# نشر متجر Glow

دليل من الصفر، لمن لم ينشر موقعاً من قبل. النسخة المطبوعة للقراءة: `Glow-Deploy-Runbook.pdf` في نفس المجلد. المحتوى واحد، وهذا الملف هو المصدر.

هذا دليل Glow وحده: خدمة API خاصة، وقاعدة بيانات خاصة، و٦٧ منتجاً بالعربية، ولوحة تحكم خاصة.

**القاعدة:** لا بطاقة، ولا لمس لحساب GitHub الخاص بك. أنت تنشئ الحسابات وتنفّذ الأوامر.

---

## ما يختلف في Glow

| الموضوع | في Glow |
| --- | --- |
| العملة | الجنيه المصري، والأسعار في قاعدة البيانات نفسها |
| تحميل المنتجات | بسكربت داخل `glow-storefront`، وليس بسكربت الـ API، وهو نفسه الذي ينشئ حساب المالك |
| اللغة | عربي أولاً واتجاه RTL، والخطوط داخل `public/fonts` بلا Google |
| البريد | يعمل على الخطة المجانية عبر HTTPS (Brevo)، لا يحتاج ترقية ٧ دولارات |
| الصور والفواتير | الصور داخل الموقع (١٢ ميجابايت)، والفواتير تُولَّد من الطلب لأن قرص Render مؤقت |
| لوحة التحكم | على `/admin` داخل الموقع، بحساب المالك من سكربت التحميل |
| المستودع | مجلدان: `glow-storefront` و `ecommerce-glow`، وكل خدمة تختار مجلداً مختلفاً |

---

## الحسابات المطلوبة

| الحساب | لماذا | التكلفة |
| --- | --- | --- |
| MongoDB Atlas | قاعدة البيانات | مجاني |
| GitHub | الكود | مجاني |
| Render | الموقع والـ API معاً | مجاني |

وعلى الجهاز: Node.js LTS، وGit.

```bash
node -v
git --version
```

---

## ١. Render وما يفعله المجاني فعلاً

خدمتان على نفس الحساب: **glow-api** (خدمة ويب) و **glow-store** (موقع ساكن).

| البند | الحقيقة |
| --- | --- |
| الساعات | ٧٥٠ ساعة خدمة لكل حساب شهرياً؛ النائمة لا تستهلك منها |
| النوم | نوم بعد ١٥ دقيقة خمول، واستيقاظ في نحو دقيقة مع صفحة تحميل |
| الذاكرة | ٥١٢ ميجابايت |
| القرص | مؤقت، يُمسح عند النوم أو إعادة النشر |
| البريد | المنافذ ٢٥ و٤٦٥ و٥٨٧ محجوبة؛ HTTPS غير محجوب |
| الباندويدث | ٥ جيجابايت شهرياً للحساب المجاني |
| الشهادة والنطاق | HTTPS تلقائي ونطاق `onrender.com` مجاني |
| الصلاحيات | لا SSH ولا أوامر لمرة واحدة، والخدمة قد تُعاد تشغيلها من عند Render |

> لا تشغّل خدمة إبقاء يقظة. خدمة واحدة مستيقظة دائماً تستهلك نحو ٧٤٤ من ٧٥٠ ساعة، وأي خدمة ثانية مستيقظة على نفس الحساب توقف الاثنتين.

---

## ٢. قاعدة البيانات وقاعدة الشبكة

1. `https://www.mongodb.com/cloud/atlas/register` ← أنشئ حساباً.
2. **Create a project**، الاسم `Glow`.
3. **Build a Database** ← **M0 / Free**، المزوّد **AWS**، المنطقة **Frankfurt (eu-central-1)**.
4. **Security → Database Access → Add New Database User**: المستخدم `glow`، واضغط **Autogenerate Secure Password** وانسخ كلمة المرور. الصلاحيات: **Read and write to any database**.
5. **Overview → Connect → Drivers**، وانسخ رابط `mongodb+srv://`، واستبدل `<password>`، وأضف `/glow` قبل علامة الاستفهام:

```
mongodb+srv://glow:PASSWORD@glow.xxxxx.mongodb.net/glow?retryWrites=true&w=majority
```

هذا هو `MONGODB_URI`.

### قاعدة الشبكة

لا تفتح القاعدة للعالم. Render ينشر لكل خدمة نطاقات خروج ثابتة بحسب المنطقة:

1. أنشئ خدمة `glow-api` أولاً (القسم ٤).
2. من صفحتها: **Connect → Outbound**، وانسخ كل النطاقات.
3. في Atlas: **Security → Network Access → Add IP Address**، والصق كل نطاق في خانة **CIDR**، ثم **Confirm**.

الموقع الساكن لا يظهر له تبويب Outbound لأنه لا يتصل بقاعدة البيانات. لا يمكن معرفة النطاقات قبل إنشاء الخدمة، والخدمة لا تتصل قبل إضافتها، فالترتيب: قاعدة، ثم خدمة API، ثم نطاقات، ثم إعادة نشر.

---

## ٣. متغيرات البيئة بترتيب الإنشاء

| # | المتغيّر | أين | من أين |
| --- | --- | --- | --- |
| ١ | `MONGODB_URI` | جهازك ثم Render (API) | رابط Atlas |
| ٢ | `SECRET_KEY` | Render (API) | الأمر أدناه، ٣٢ حرفاً على الأقل |
| ٣ | `NODE_ENV` | Render (API) | `production` |
| ٤ | `FRONTEND_URL` | Render (API) | رابط الموقع الساكن |
| ٥ | `ALLOWED_ORIGINS` | Render (API) | نفس رابط الموقع، بلا `/` في آخره |
| ٦ | `APP_BASE_URL` | Render (API) | رابط الـ API |
| ٧ | `CONFIRM_EMAIL_REDIRECT_URL` | Render (API) | رابط الموقع + `/confirm-email` |
| ٨ | `VITE_API_URL` | Render (الموقع) | رابط الـ API، بلا `/` في آخره |
| ٩ | `VITE_CONTACT_EMAIL` / `VITE_CONTACT_PHONE` | Render (الموقع) | اختياري |

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### البريد (اختياري، ويعمل على المجاني)

1. حساب مجاني على `https://www.brevo.com` (٣٠٠ رسالة يومياً، بلا بطاقة).
2. **Senders & IPs → Senders → Add a sender** وأكّد البريد.
3. **SMTP & API → API Keys → Generate a new API key**.
4. في Render: `MAIL_API_KEY`، `MAIL_FROM` (البريد المؤكَّد)، `MAIL_FROM_NAME` = `Glow`.

بدون ذلك يحمل كل طلب `mailStatus: "skipped"`، ومعه `sent` أو `failed`.

### لو رفض الـ API أن يشتغل

كل سبب مكتوب في السجل، وهو إعداد ناقص لا عطل:

- `SECRET_KEY must be at least 32 characters`
- `ALLOWED_ORIGINS must be set explicitly` أو `may not contain *`
- `FRONTEND_URL is required in production`
- `MONGODB_URI points at localhost`

---

## ٤. الخطوات بالأوامر

### الخطوة ١: تحميل المنتجات

```bash
cd glow-storefront
npm install
```

**PowerShell:**

```powershell
$env:MONGODB_URI="mongodb+srv://glow:PASSWORD@glow.xxxxx.mongodb.net/glow?retryWrites=true&w=majority"
npm run seed -- --reset --owner=you@example.com --owner-password="YOUR-STRONG-PASSWORD"
```

**Terminal:**

```bash
MONGODB_URI="mongodb+srv://glow:PASSWORD@glow.xxxxx.mongodb.net/glow?retryWrites=true&w=majority" \
  npm run seed -- --reset --owner=you@example.com --owner-password="YOUR-STRONG-PASSWORD"
```

علامة النجاح:

```
seeded 11 categories, 3 brands and 67 products into glow

owner account:
   email:    you@example.com
   password: the one passed in --owner-password
```

بدون `--reset` تتكرر المنتجات. وبدون `--owner-password` يطبع السكربت كلمة مرور عشوائية مرة واحدة.

### الخطوة ٢: الكود على GitHub

```bash
git init
git add .
git commit -m "Glow store"
git branch -M main
git remote add origin https://github.com/USERNAME/glow.git
git push -u origin main
```

عند طلب كلمة المرور استخدم **Personal Access Token** بصلاحية `repo`، لا كلمة مرور الحساب.

### الخطوة ٣: الموقع الساكن أولاً

**New → Static Site**، المستودع `glow`، ثم:

| الحقل | القيمة |
| --- | --- |
| Name | `glow-store` |
| Branch | `main` |
| Root Directory | `glow-storefront` |
| Build Command | `npm run build` |
| Publish Directory | `dist` |

أضف `NODE_VERSION` = `20`. واترك `VITE_API_URL` حتى تنشئ الـ API.

ثم من **Redirects/Rewrites** أضف: Source `/*` ← Destination `/index.html` ← Action **Rewrite**. بدونها تحديث أي صفحة داخلية يعطي 404.

### الخطوة ٤: خدمة الـ API

**New → Web Service**، نفس المستودع، ثم:

| الحقل | القيمة |
| --- | --- |
| Name | `glow-api` |
| Region | `Frankfurt` |
| Root Directory | `ecommerce-glow/backend` |
| Runtime | `Node` |
| Build Command | `npm ci --include=dev && npm run build` |
| Start Command | `npm start` |
| Instance Type | `Free` |

أضف متغيرات القسم ٣، ثم انسخ نطاقات **Connect → Outbound** إلى Atlas، ثم **Manual Deploy → Deploy latest commit**.

`--include=dev` ضروري لأن Render يضبط `NODE_ENV=production` أثناء البناء، فتسقط حزم التطوير ومنها `typescript` و`tsx`، ويفشل البناء بـ `tsc: not found`.

علامة النجاح: رابط الـ API مع `/product?limit=1` يعيد `{"success":true,...}`.

### الخطوة ٥: ربط الاثنين

1. في `glow-store` ← **Environment** ← أضف `VITE_API_URL` = رابط الـ API بلا `/` في آخره.
2. **Save Changes**، وستعيد Render البناء. ضروري لأن Vite يخزّن القيمة وقت البناء.
3. تأكد أن `FRONTEND_URL` و `ALLOWED_ORIGINS` في `glow-api` يحملان رابط الموقع بالضبط.

---

## ٥. ماذا ترى صفحة بصفحة

| الصفحة | عند النجاح | لو لم تره |
| --- | --- | --- |
| `/` | صور المنتجات وشريط الأقسام والتذييل | خطأ ٢ |
| `/products` | العدد **٦٧** وفلاتر على اليمين | أعد التحميل بالخطوة ١ |
| صفحة منتج | الاسم والسعر بالجنيه والوصف والأكورديونات | لم تُحمَّل المنتجات |
| السلة ثم الطلب | صفحة تأكيد برقم طلب وزر الفاتورة | خطأ ٢ |
| `/admin` | دخول بحساب المالك ثم الطلبات والكتالوج والرسائل | كلمة مرور أخرى |
| `/contact` | رسالة تظهر في `/admin` | خطأ ٢ |

### الخطأ الأول: `tsc: not found` أو `tsx: not found`

السبب: البناء يثبّت حزم الإنتاج فقط. الإصلاح: أمر البناء `npm ci --include=dev && npm run build`.

### الخطأ الثاني: لا منتجات أو «تعذّر الاتصال»

1. `VITE_API_URL` غير مضبوط، أو ضُبط بعد البناء بلا إعادة نشر.
2. الرابط ينتهي بـ `/`.
3. `ALLOWED_ORIGINS` لا يطابق رابط الموقع حرفياً، فتظهر رسالة CORS في الـ Console.
4. الـ API نائم، وأول طلب يأخذ نحو دقيقة.

### الخطأ الثالث: تحديث صفحة داخلية يعطي 404

الإصلاح: قاعدة **Rewrite** من `/*` إلى `/index.html` على الموقع الساكن.

---

## ٦. التكلفة بعد المجاني

الآن صفر: Render للخدمتين، وAtlas، وBrevo، وGitHub، ونطاق `onrender.com`.

| البند | الحد المجاني | بعده |
| --- | --- | --- |
| ساعات Render | ٧٥٠ شهرياً | خدمة مستيقظة دائماً ≈ ٧٤٤؛ خدمة ثانية مستيقظة توقف الجميع حتى أول الشهر |
| ترقية خدمة | لا | **٧ دولارات شهرياً** للـ API: بلا نوم، ومعها SMTP |
| الباندويدث | ٥ جيجابايت | نحو ٢٥٠٠ إلى ٣٠٠٠ زيارة؛ بعده تُحاسب على الزيادة أو تتوقف الخدمات حتى أول الشهر |
| Atlas | ٠.٥ جيجابايت و١٠٠ عملية/ثانية | قاعدة مدفوعة بعشرات الدولارات شهرياً، غير مطلوبة الآن |
| البريد | ٣٠٠ رسالة يومياً | Brevo من ٩ دولارات شهرياً |
| النطاق الخاص | لا | ١٠ إلى ١٥ دولاراً في السنة، اختياري |
| الدفع | لا | Paymob يحتاج الرقم القومي وموقعاً حياً، خطوة منفصلة بعد الفتح |

---

## قائمة الفحص

1. Atlas ← `products` فيها ٦٧ منتجاً.
2. `/product?limit=1` يعيد JSON.
3. الصفحة الرئيسية تعرض الصور.
4. تحديث `/products` لا يعطي 404.
5. طلب كامل ينتهي برقم طلب، والفاتورة تُحمَّل.
6. `/admin` يفتح ويعرض الطلب الجديد.
7. سجل الـ API بلا أخطاء متكررة.
