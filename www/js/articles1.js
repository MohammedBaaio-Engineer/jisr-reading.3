/* المقالات التقنية — المستويات وتعريفها، ومقالات المستوى 1 (الأسهل)
   الصيغة: { id, level, topic, title, ar, gist: [الإجابة الصحيحة، خطأ، خطأ], text }
   الفقرات يفصلها سطر فارغ. scripts/check-articles.mjs يحسب تغطية المقالات لكلمات التطبيق. */
window.ARTICLE_LEVELS = [
  { n: 1, title: "الأسهل", sub: "جمل قصيرة جداً عن جوالك وحاسوبك" },
  { n: 2, title: "سهل", sub: "فقرات قصيرة عن البرامج والملفات والإنترنت" },
  { n: 3, title: "عادي", sub: "مقالات قصيرة عن البرمجة والويب والشبكات" },
  { n: 4, title: "فوق العادي", sub: "شرح مفاهيم وأدلة استخدام كما في المواقع" },
  { n: 5, title: "متقدم", sub: "توثيق وتقارير ومقالات مدونات تقنية" },
  { n: 6, title: "احترافي", sub: "نصوص بأسلوب الكتب التقنية والتقارير الكاملة" }
];
window.ARTICLES = window.ARTICLES || [];
window.ARTICLES.push(
{ id: "a1-01", level: 1, topic: "الأجهزة", title: "My New Phone", ar: "جوالي الجديد",
  gist: ["شخص يصف جواله الجديد وكيف يستخدمه", "شخص يشتكي من جوال مكسور", "طريقة إصلاح البطارية"],
  text: `I have a new smartphone. It is small and light. The screen is big and clear.

I tap an icon to open an app. I swipe left to see more apps. I scroll down to read the news.

The battery is strong. It lasts the whole day. At night, I connect the charger and go to sleep. In the morning, the phone is full again. I love my new phone.` },

{ id: "a1-02", level: 1, topic: "الحاسوب", title: "My Desk", ar: "مكتبي",
  gist: ["وصف مكتب وحاسوب وأدواته", "قصة عن شراء طاولة", "شرح طريقة الطباعة"],
  text: `My desk is next to the window. On the table, there is a laptop, a keyboard, and a mouse. A small printer sits on the floor near the wall.

I use a USB cable to connect my phone to the laptop. The laptop has two ports on the left side.

I move the mouse, and the cursor moves on the screen. I right-click to open a menu. I double-click a file to open it. It is simple.` },

{ id: "a1-03", level: 1, topic: "الحسابات", title: "A Strong Password", ar: "كلمة مرور قوية",
  gist: ["أهمية كلمة المرور القوية وعدم مشاركتها", "طريقة إنشاء موقع إلكتروني", "قصة عن نسيان الجوال"],
  text: `Every account needs a username and a password. A weak password is easy to guess. A strong password is long. It has letters, numbers, and symbols.

Do not use your name or your birthday. Do not use the same password on every website.

Never share your password with a friend. A password manager can remember your passwords for you. Then you need to remember only one.` },

{ id: "a1-04", level: 1, topic: "الملفات", title: "Files and Folders", ar: "الملفات والمجلدات",
  gist: ["كيف ترتب ملفاتك داخل المجلدات", "كيف تشتري حاسوباً", "كيف تكتب رسالة"],
  text: `My computer has many files. I keep them in folders. One folder is for school, and one folder is for pictures.

I create a new folder and give it a name. I drag a file and drop it into the folder. I can rename a file at any time.

If I delete a file by mistake, I press undo. Then the file comes back. I always save my work before I close a program.` },

{ id: "a1-05", level: 1, topic: "الإنترنت", title: "Internet at Home", ar: "الإنترنت في البيت",
  gist: ["كيف يصل الإنترنت إلى البيت وماذا تفعل إذا انقطع", "طريقة طبخ القهوة", "شرح لعبة جديدة"],
  text: `At home, we have a router and a modem. The modem brings the internet into the house. The router sends a Wi-Fi signal to every room.

My phone is online when it connects to the Wi-Fi. When the signal is weak, the page is slow.

Sometimes the internet stops. First, I turn off the router. I wait one minute. Then I turn it on again. Usually, this fixes the problem.` },

{ id: "a1-06", level: 1, topic: "الإعدادات", title: "Change Your Settings", ar: "غيّر إعداداتك",
  gist: ["تغيير إعدادات التطبيق مثل الوضع الليلي والإشعارات", "طريقة حذف التطبيق", "شرح عن الطقس"],
  text: `Open the settings page. You can change many things here.

Do you like a dark screen at night? Tap the toggle to turn on dark mode. You can also choose a theme with a different color.

Too many notifications? Turn them off for some apps. Keep them on for messages from your family.

The default settings are fine for most people. But it is your phone. Customize it.` },

{ id: "a1-07", level: 1, topic: "التحديثات", title: "Update Time", ar: "وقت التحديث",
  gist: ["أهمية تحديث البرامج وكيف يتم", "طريقة شراء جوال", "قصة عن رحلة"],
  text: `My laptop shows an alert: "A new update is available."

I click "Download". The download takes ten minutes. Then I click "Install". The computer needs to restart. I save my files first.

After the reboot, the system is faster. The update fixes some bugs and closes security holes. Updates are important. Do not ignore them.` },

{ id: "a1-08", level: 1, topic: "الأمان", title: "A Fake Message", ar: "رسالة مزيفة",
  gist: ["كيف تعرف رسالة احتيال ولا تضغط رابطها", "رسالة من البنك عن جائزة حقيقية", "طريقة إرسال الرسائل"],
  text: `Yesterday, I got a strange message. It said: "Your bank account is locked. Click this link now."

The message looked real, but something was wrong. The link was strange, and the spelling was bad.

This is a scam. It is called phishing. The attacker wants your password. I did not click the link. I called my bank. They said the message was fake.` },

{ id: "a1-09", level: 1, topic: "التعلم", title: "My First Online Course", ar: "أول كورس لي على الإنترنت",
  gist: ["تجربة شخص مع كورس على الإنترنت", "مشكلة في الجامعة", "طريقة تصميم كورس"],
  text: `Today, I start my first online course. It is a beginner course about computers.

Each lesson has a short video. I turn on the subtitles because the teacher speaks fast. I can also change the playback speed.

After the lesson, there is a quiz with five questions. I get four right. My score is eighty percent. I am happy. Tomorrow I will watch the next lesson.` },

{ id: "a1-10", level: 1, topic: "البريد", title: "An Email to My Teacher", ar: "رسالة لمعلمي",
  gist: ["كتابة بريد للمعلم وإرفاق ملف الواجب", "شكوى من المعلم", "طريقة إنشاء حساب بريد"],
  text: `I need to send my homework to my teacher. I open my email and write a short message.

"Hello, Mr. Adam. Here is my homework. Thank you."

I click the attachment icon and choose the file. Then I click "Send". One hour later, I get a reply: "Thank you. I received your file." Good.` },

{ id: "a1-11", level: 1, topic: "التسوق", title: "Shopping Online", ar: "التسوق عبر الإنترنت",
  gist: ["شراء شيء من الإنترنت ثم طلب استرجاع المال", "زيارة سوق في المدينة", "بيع جوال قديم"],
  text: `I want a new bag for my laptop. I do not go to the shop. I buy it online.

I look at the price and the pictures. I read the reviews from other customers. The bag is cheap, and the rating is good.

I pay with my card. Three days later, the bag arrives. But it is too small! I ask for a refund. The shop sends my money back.` },

{ id: "a1-12", level: 1, topic: "الطباعة", title: "The Printer Does Not Work", ar: "الطابعة لا تعمل",
  gist: ["حل مشكلة طابعة لا تطبع", "شراء طابعة جديدة", "تعلم الرسم"],
  text: `I click "Print", but nothing happens. The printer does not work.

I check the screen on the printer. It says: "No paper." I put some paper in the box. I click "Print" again. Still nothing.

Then I see the problem. The cable is not in the port! I connect the cable, and the printer starts to print. Small problems can have simple solutions.` },

{ id: "a1-13", level: 1, topic: "التطبيقات", title: "A Weather App", ar: "تطبيق الطقس",
  gist: ["تطبيق الطقس وما يعرضه من معلومات", "رحلة إلى البحر", "طريقة الزراعة"],
  text: `I check the weather app every morning. It shows the temperature and the chance of rain.

Today, the sun is out, and it is warm. Tomorrow, the app says it will rain. I will take my umbrella.

The app uses my location. It also sends an alert when the weather is very bad. It is a small app, but it is useful every day.` },

{ id: "a1-14", level: 1, topic: "الدراسة", title: "A Student and a Laptop", ar: "طالب وحاسوب محمول",
  gist: ["كيف يستخدم طالب حاسوبه في الدراسة", "طالب يبيع حاسوبه", "طالب يصلح سيارة"],
  text: `Sara is a student. She is fifteen years old. She uses her laptop for school every day.

She reads books and articles online. She writes her homework in a text editor. She watches short lessons in English.

When she does not know a word, she looks it up in a dictionary. Little by little, her English is getting better.` },

{ id: "a1-15", level: 1, topic: "التخزين", title: "No Space Left", ar: "لا توجد مساحة",
  gist: ["امتلاء الذاكرة وكيف تفرغها", "شراء بطارية", "كتابة كلمة مرور"],
  text: `My phone shows a message: "Storage is full." I cannot take more pictures.

I open the storage page. Videos use most of the space. I delete some old videos. I also remove apps I never use.

Then I copy my photos to a USB drive. Now my phone has free space again. I make a backup every month, so I do not lose anything.` }
);
