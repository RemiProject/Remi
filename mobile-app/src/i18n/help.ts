export type HelpLanguage = 'en' | 'ar';
export type HelpArticle = { id: string; title: string; description: string; keywords: string[]; content: string };
export type HelpFaq = { id: string; category: string; question: string; answer: string };

export const helpArticles: Record<HelpLanguage, HelpArticle[]> = {
  en: [
    { id: 'account', title: 'Your account', description: 'Sign in, profile, security and account controls.', keywords: ['login','password','profile','privacy'], content: 'Open your account card in More to edit your profile. Account security lets you change your password and review connected sessions. Privacy & account provides data export and account deletion.' },
    { id: 'kitchen', title: 'Kitchen inventory', description: 'Add food, quantities and storage locations.', keywords: ['food','fridge','freezer','pantry','stock'], content: 'Use Add to scan a product barcode, review a receipt, add quickly, or enter food manually. Receipt photo reading requires a supported native build; manual receipt text remains available. Open a food item to review its quantity and storage.' },
    { id: 'shopping', title: 'Shopping lists', description: 'Create and maintain household shopping lists.', keywords: ['buy','list','purchased'], content: 'Open Shopping from More. Add items, update quantities, and mark purchases as you shop.' },
    { id: 'planning', title: 'Meal planning', description: 'Plan meals with recipes already available to you.', keywords: ['plan','calendar','recipe'], content: 'Open Meal plan from More, select a day and meal, then choose an available recipe.' },
    { id: 'recipes', title: 'Recipes & cooking', description: 'Browse recipes and follow available cooking steps.', keywords: ['recipe','cook','steps'], content: 'Browse available recipes from Home or Recipes. Open a recipe to review its ingredients and steps, then start Cooking Mode when that recipe supports it.' },
    { id: 'household', title: 'Your household', description: 'Manage the shared kitchen and invitations.', keywords: ['family','member','invite'], content: 'Household owners can invite members. Members share supported kitchen, recipe, plan and shopping data.' },
    { id: 'preferences', title: 'Profile and preferences', description: 'Change language, appearance and personal settings.', keywords: ['arabic','dark','theme','settings'], content: 'Open Settings from More to change language and appearance. Profile settings are available from the account card.' },
  ],
  ar: [
    { id: 'account', title: 'حسابك', description: 'تسجيل الدخول والملف الشخصي والأمان وإدارة الحساب.', keywords: ['دخول','كلمة المرور','الملف','الخصوصية'], content: 'استخدم بطاقة الحساب في «المزيد» لإدارة ملفك الشخصي. تتضمن شاشة أمان الحساب كلمة المرور والجلسات، وتحتوي الخصوصية والحساب على التصدير والحذف.' },
    { id: 'kitchen', title: 'مخزون المطبخ', description: 'إضافة الطعام والكميات ومواقع التخزين.', keywords: ['طعام','ثلاجة','فريزر','خزانة'], content: 'استخدم «إضافة» لمسح رمز أو مراجعة إيصال أو الإضافة السريعة أو الإدخال اليدوي. افتح عنصر الطعام لمراجعة الكمية والتخزين.' },
    { id: 'shopping', title: 'قوائم التسوق', description: 'إنشاء قوائم التسوق المنزلية وإدارتها.', keywords: ['شراء','قائمة','مشتريات'], content: 'افتح «قائمة التسوق» من «المزيد». أضف العناصر وحدّث الكميات وحدد ما تم شراؤه.' },
    { id: 'planning', title: 'تخطيط الوجبات', description: 'خطط للوجبات باستخدام الوصفات المتاحة.', keywords: ['خطة','تقويم','وصفة'], content: 'افتح «خطة الوجبات» من «المزيد»، ثم اختر يوماً ووجبة ووصفة متاحة.' },
    { id: 'recipes', title: 'الوصفات والطهي', description: 'تصفح الوصفات واتبع خطوات الطهي المتاحة.', keywords: ['وصفة','طهي','خطوات'], content: 'تصفح الوصفات المتاحة من الرئيسية أو الوصفات. افتح وصفة لمراجعة المكونات والخطوات، ثم ابدأ وضع الطهي عندما تدعمه الوصفة.' },
    { id: 'household', title: 'أسرتك', description: 'إدارة المطبخ المشترك والدعوات.', keywords: ['أسرة','عضو','دعوة'], content: 'يمكن لمالك الأسرة دعوة الأعضاء. يتشارك الأعضاء البيانات المدعومة للمطبخ والوصفات والخطط والتسوق.' },
    { id: 'preferences', title: 'الملف والتفضيلات', description: 'غيّر اللغة والمظهر وإعداداتك.', keywords: ['العربية','داكن','مظهر','إعدادات'], content: 'افتح «الإعدادات» من «المزيد» لتغيير اللغة والمظهر. تتوفر إعدادات الملف من بطاقة الحساب.' },
  ],
};

export const helpFaqs: Record<HelpLanguage, HelpFaq[]> = {
  en: [
    { id:'account', category:'Account & security', question:'How do I manage my account?', answer:'Open More and select your account card. Security and privacy actions are available from the account pages.' },
    { id:'food', category:'Kitchen & inventory', question:'How do I add food?', answer:'Use Add, then choose barcode, receipt, quick add, or manual entry. Available choices depend on the device and build.' },
    { id:'shopping', category:'Shopping & meal planning', question:'Where are shopping and meal planning?', answer:'Both destinations are available from More. They use the active household.' },
    { id:'language', category:'Application settings', question:'How do I change language or appearance?', answer:'Open More, then Settings. Language and appearance are stored on this device.' },
    { id:'feedback', category:'Privacy & data', question:'What is included in a problem report?', answer:'Only what you enter and attach. App version and platform are included only when you explicitly enable diagnostics.' },
    { id:'loading', category:'Troubleshooting', question:'What should I do when something will not load?', answer:'Check the connection and try again. If it continues, submit a problem report with the steps that caused it.' },
  ],
  ar: [
    { id:'account', category:'الحساب والأمان', question:'كيف أدير حسابي؟', answer:'افتح «المزيد» واختر بطاقة حسابك. تتوفر إجراءات الأمان والخصوصية في صفحات الحساب.' },
    { id:'food', category:'المطبخ والمخزون', question:'كيف أضيف طعاماً؟', answer:'استخدم «إضافة»، ثم اختر الرمز أو الإيصال أو الإضافة السريعة أو الإدخال اليدوي. تعتمد الخيارات على الجهاز والإصدار.' },
    { id:'shopping', category:'التسوق وتخطيط الوجبات', question:'أين التسوق وتخطيط الوجبات؟', answer:'تتوفر الوجهتان من «المزيد»، وتستخدمان الأسرة النشطة.' },
    { id:'language', category:'إعدادات التطبيق', question:'كيف أغير اللغة أو المظهر؟', answer:'افتح «المزيد» ثم «الإعدادات». تُحفظ اللغة والمظهر على هذا الجهاز.' },
    { id:'feedback', category:'الخصوصية والبيانات', question:'ما الذي يتضمنه بلاغ المشكلة؟', answer:'فقط ما تكتبه أو ترفقه. لا يُضاف إصدار التطبيق والمنصة إلا بعد موافقتك الصريحة.' },
    { id:'loading', category:'استكشاف الأخطاء', question:'ماذا أفعل إذا لم يتم تحميل شيء؟', answer:'تحقق من الاتصال وحاول مجدداً. إذا استمرت المشكلة، أرسل بلاغاً مع خطوات حدوثها.' },
  ],
};

export const supportCategories = {
  en: [{id:'ACCOUNT',label:'Account & login'},{id:'KITCHEN',label:'Kitchen & inventory'},{id:'FOOD',label:'Adding food'},{id:'RECIPES',label:'Recipes'},{id:'SHOPPING',label:'Shopping list'},{id:'PLANNING',label:'Meal planning'},{id:'SETTINGS',label:'Profile & settings'},{id:'PERFORMANCE',label:'Performance & crashes'},{id:'OTHER',label:'Other'}],
  ar: [{id:'ACCOUNT',label:'الحساب وتسجيل الدخول'},{id:'KITCHEN',label:'المطبخ والمخزون'},{id:'FOOD',label:'إضافة الطعام'},{id:'RECIPES',label:'الوصفات'},{id:'SHOPPING',label:'قائمة التسوق'},{id:'PLANNING',label:'تخطيط الوجبات'},{id:'SETTINGS',label:'الملف والإعدادات'},{id:'PERFORMANCE',label:'الأداء والتوقف'},{id:'OTHER',label:'أخرى'}],
};
