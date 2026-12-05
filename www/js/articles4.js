/* المقالات التقنية — المستوى 4 (فوق العادي) */
window.ARTICLES = window.ARTICLES || [];
window.ARTICLES.push(
{ id: "a4-01", level: 4, topic: "البرمجة", title: "Debugging Is Detective Work", ar: "تصحيح الأخطاء عمل تحقيق",
  gist: ["تصحيح الأخطاء يشبه عمل المحقق: جمع الأدلة واختبار الافتراضات", "الأخطاء البرمجية تختفي وحدها مع الوقت", "يجب إعادة كتابة البرنامج عند كل خطأ"],
  text: `Every developer knows the feeling: the program crashes, and you have no idea why. Good debugging is like detective work. You collect evidence, form a theory, and test it.

Start with the error message. When an exception is thrown, the program usually prints a stack trace: a list of the functions that were running at the moment of the crash. Read it from the top. It often points directly to the file and line where things went wrong.

Next, add a log. A simple line that prints a value to the console can reveal a lot. Is the variable null? Is it undefined? Does the loop reach an index that is outside the array? Many bugs hide in places where we assume something is true without checking.

For harder problems, use a debugger. Set a breakpoint, and the program will pause at that line. Then you can go through the code step by step and watch each element change.

Sometimes the app does not crash at all; it simply freezes or hangs. That usually means it is stuck waiting for something. Be patient, stay curious, and eventually you will find out what is going on. The bug is a mystery, and you are the one who will solve it.` },

{ id: "a4-02", level: 4, topic: "الشبكات", title: "The Journey of a Packet", ar: "رحلة الحزمة",
  gist: ["كيف تُقسم البيانات إلى حزم تنتقل عبر الشبكات حتى تصل وتُجمع", "البيانات تنتقل كملف واحد كبير", "الإنترنت يعمل بدون بروتوكولات"],
  text: `When you send a photo to a friend, it does not travel as one big file. It is cut into thousands of small pieces called packets. Each packet has a header and a payload. The payload is a piece of your photo; the header works like an envelope, holding the source and destination address.

The rules for this process are called protocols. Two of the most important are TCP and UDP. TCP is careful: it begins with a handshake, numbers every packet, and resends any that get lost. UDP is faster but does not check, so it is used for live video and games, where speed matters more than perfection.

On their journey, packets jump from router to router. Each jump is called a hop, and the path they take is a route. Routing decisions happen in milliseconds. You can see these hops yourself with a tool called traceroute.

The time a packet takes to arrive is called latency. Bandwidth is the maximum amount of data a link can carry, while throughput is what you actually get. When too much traffic uses the same link, congestion happens, and you may notice packet loss or jitter, that annoying change in delay that makes voice calls sound broken.` },

{ id: "a4-03", level: 4, topic: "الأمن", title: "What Does the Lock Icon Mean?", ar: "ماذا تعني أيقونة القفل؟",
  gist: ["كيف يحمي HTTPS البيانات بالتشفير والشهادات من التنصت", "القفل يعني أن الموقع لا يمكن اختراقه أبداً", "التشفير يجعل الإنترنت أبطأ فلا داعي له"],
  text: `Look at the address bar in your browser. Next to most website addresses, you will see a small lock. It means the site uses HTTPS instead of plain HTTP.

With plain HTTP, data travels as readable text. Anyone between you and the server, such as someone on the same public Wi-Fi, could eavesdrop on it. This is known as sniffing. Even worse, in a man-in-the-middle attack, the attacker secretly sits between you and the site and can change what you see.

HTTPS solves this with encryption. Your browser and the server agree on a secret key, and from then on, everything is scrambled. Only the two sides can decrypt it. The system uses a pair of keys: a public key that anyone can see, and a private key that the server keeps secret. Data encrypted with one can only be decrypted with the other.

But how do you know you are talking to the real bank and not a fake? The site shows a certificate with a digital signature from a trusted authority. If something is wrong, your browser shows a warning that the connection is insecure.

Note that the lock protects the connection, not the site itself. A scam website can have a lock too. Encryption keeps sensitive data secret on the way; it does not prove the site is honest.` },

{ id: "a4-04", level: 4, topic: "الأمن", title: "How Websites Should Store Your Password", ar: "كيف يجب أن تحفظ المواقع كلمة مرورك",
  gist: ["يجب حفظ كلمات المرور كبصمات مملحة لا كنص صريح", "يجب على المواقع حفظ كلمات المرور كما هي", "لا يمكن أبداً سرقة قواعد البيانات"],
  text: `Imagine a hacker breaks into a company's database. If the passwords are stored as plain text, the attacker can read every single one. Because many people reuse passwords, a single breach can compromise thousands of other accounts. This is why a password leak is so dangerous.

A responsible website never stores your actual password. Instead, it stores a hash. A hash function turns any input into a fixed string of characters, and it only works in one direction: you cannot turn the hash back into the password. When you log in, the site hashes what you typed and compares the two hashes. If they match, you are in.

However, hashing alone is not sufficient. Attackers have huge lists of common passwords with their hashes ready. To stop this, sites add a salt, a random value unique to each user, before hashing. As a result, two users with the same password get completely different hashes.

Attackers can still try a brute force attack, guessing millions of passwords per second. That is why good systems use slow hash functions on purpose. For a user, the lesson is obvious: a long, unique password makes a successful attack extremely unlikely.` },

{ id: "a4-05", level: 4, topic: "الويب", title: "APIs: The Waiters of the Internet", ar: "واجهات البرمجة: نُدُل الإنترنت",
  gist: ["واجهة البرمجة وسيط يطلب منه التطبيق البيانات بقواعد محددة", "واجهات البرمجة مطاعم حقيقية", "كل تطبيق يجب أن يملك قاعدة بيانات العالم"],
  text: `Think about a restaurant. You do not walk into the kitchen to cook your own food. You give your order to a waiter, who brings it to the kitchen and returns with your meal. An API works in the same way.

An API, or application programming interface, lets one program request data or services from another. A weather app, for example, does not own any weather stations. It sends a request to a weather service's API and receives the forecast.

Each API has endpoints, specific addresses for specific tasks, such as "/forecast" or "/users". The app sends a query, often with parameters like the city name. The server answers, usually in JSON, a simple text format that both humans and machines can read. The app must parse this JSON and then display the result.

Most APIs require an API key, a secret code that identifies the client. Many also set a rate limit, such as one hundred requests per minute, to protect the server.

Good documentation is essential. It explains every endpoint, what to send, and what you will get back. In modern apps, the frontend, the part you see, constantly talks to the backend through APIs. Every screen and component may depend on several of them.` },

{ id: "a4-06", level: 4, topic: "قواعد البيانات", title: "Databases Without the Headache", ar: "قواعد البيانات بلا صداع",
  gist: ["أساسيات قواعد البيانات: الجداول والسجلات والمفتاح الأساسي والهجرة", "قواعد البيانات مجرد ملفات نصية عشوائية", "قواعد البيانات لا تحتاج نسخاً احتياطياً"],
  text: `Almost every app you use stores its data in a database. Your messages, your orders, and your profile are all records in a database somewhere.

In a relational database, data lives in tables. Each table has columns that define what kind of data it holds, and each row is one record. A users table, for example, might have columns for the name, email, and date of birth. Each column has a data type, such as text, number, or date.

Every record needs a primary key, a value that is unique to that row, usually an ID number. This key lets other tables refer to it. An orders table, for instance, stores the user's ID instead of copying their name. This relation between tables avoids duplicate data and keeps everything consistent.

To insert, update, or find records, you write a query. A well-designed index makes queries much faster, just like the index at the back of a book.

The schema describes the whole structure: tables, columns, and relations. When the app grows, the schema must change. A migration is a script that applies such a change safely. Above all, make regular backups. If something goes wrong, you can restore your data and sleep well at night.` },

{ id: "a4-07", level: 4, topic: "الويب", title: "Cookies, Cache, and Sessions", ar: "الكوكيز والذاكرة المؤقتة والجلسات",
  gist: ["كيف تتذكر المواقع المستخدم وتسرع التحميل وما أثر ذلك على الخصوصية", "الكوكيز فيروسات خطيرة دائماً", "مسح الذاكرة المؤقتة يحذف ملفاتك الشخصية"],
  text: `Have you ever noticed that a website remembers you? You close the browser, come back the next day, and you are still logged in. That is the work of cookies.

A cookie is a small piece of text that a website stores in your browser. When you log in, the server creates a session and gives your browser a token inside a cookie. On every new request, the browser sends that cookie back, so the server knows it is still you. When you click "Logout", the session ends.

Cookies also save your preferences, such as language or dark mode. However, some cookies are used for tracking. Advertising companies follow you from site to site to learn about your interests and show you targeted ads. That is why many websites now ask for your permission before they use them.

The cache is different. To load pages faster, the browser keeps copies of images and files it has already downloaded. Next time, it uses the local copy instead of downloading everything again.

If a website looks broken after an update, clearing the cache often fixes it. If you are worried about privacy, you can delete cookies too, but be ready to log in again everywhere.` },

{ id: "a4-08", level: 4, topic: "لينكس", title: "What Happens When Linux Boots", ar: "ماذا يحدث عندما يقلع لينكس",
  gist: ["مراحل إقلاع النظام من البرنامج الثابت إلى النواة والخدمات", "لينكس يعمل بدون نواة", "الإقلاع يحذف الملفات المؤقتة فقط"],
  text: `You press the power button, and a minute later you see a login screen. A lot happens in between.

First, the firmware runs. On older computers it is called BIOS; on newer ones, UEFI. It checks the hardware and then looks for a bootloader on the disk. The bootloader's job is to load the kernel, the core of the operating system. The kernel talks directly to the hardware, the CPU, memory, and devices, through drivers.

Next, the kernel mounts the file system. A disk is often divided into several partitions, for example one for the system and one for your files. Linux uses one tree of directories, and each partition is attached somewhere on that tree.

Then the system starts its services. Many of them are daemons, programs that run in the background without a window. A program you run directly in the terminal runs in the foreground. Each running program gets a process ID, a unique number used to manage it.

Once the system is up, you can check how it is doing: the uptime shows how long it has been running, and tools show memory usage and free disk space. When memory is full, Linux uses swap, a part of the disk that acts as slow extra memory. Problems are recorded in log files, and settings live in config files.

Different distributions, such as Ubuntu or Fedora, package all of this in different ways, but the basic steps are the same.` },

{ id: "a4-09", level: 4, topic: "البرمجة", title: "Write Code for Humans", ar: "اكتب الكود للبشر",
  gist: ["الكود الجيد واضح ومنظم ليفهمه الآخرون ويسهل تعديله", "الكود القصير جداً هو الأفضل دائماً", "التعليقات في الكود ممنوعة"],
  text: `A computer will run messy code without any complaint. Your colleagues, however, will complain. Code is read far more often than it is written, so good developers write code for humans first.

Start with names. A variable called "x" tells the reader nothing. A name like "totalPrice" explains itself. The same applies to functions: a function name should describe what it does, and each parameter name should make the expected argument clear.

Next, structure. Keep functions short and focused on a single task. Group related functions into a module, and related modules into a package. Pay attention to scope: a variable should be visible only where it is needed.

Then, style. Use consistent indentation so the reader can see the shape of the logic. Every language has its own syntax, its keywords, brackets, and semicolons, and most teams agree on a style guide. Tools can format the code automatically, so nobody has to argue about it.

Comments should explain why, not what. If the code needs a long comment to explain what it does, it probably needs to be rewritten instead.

Finally, refactor regularly. Refactoring means improving the structure of existing code without changing what it does. Legacy code that nobody dares to touch is often code that was never cleaned up. A few minutes of cleaning today saves hours of confusion later.` },

{ id: "a4-10", level: 4, topic: "النشر", title: "From Your Laptop to the World", ar: "من حاسوبك إلى العالم",
  gist: ["كيف ينتقل الكود من جهاز المطور إلى المستخدمين بخطوات آلية آمنة", "الكود يُرفع يدوياً إلى الخادم في كل مرة", "لا داعي لبيئة اختبار قبل النشر"],
  text: `"It works on my machine!" Every developer has said this at least once. The code runs perfectly on their laptop, but fails on the server. Modern deployment tools exist to solve exactly this problem.

The first step is to control the environment. Your app depends on many other libraries; these are its dependencies, and a package manager installs the exact versions you need. Settings that change between machines, such as database passwords, are kept in environment variables, not in the code.

Containers go one step further. A container packs your app together with everything it needs, so it runs the same way on any host. It is lighter than a full virtual machine because it shares the host's operating system.

Then comes automation. In a CI/CD pipeline, every change triggers a series of steps: a script builds the app, runs the tests, and, if everything passes, deploys it. Deployment usually happens in stages. First, the app goes to staging, a copy of the real system used for final checks. Only then does it reach the real users.

And if something goes wrong anyway? A good pipeline supports a rollback: with one command, you return to the previous version while you study the logs and fix the problem.` },

{ id: "a4-11", level: 4, topic: "البنية التحتية", title: "The Night the Website Went Down", ar: "الليلة التي توقف فيها الموقع",
  gist: ["قصة انقطاع خدمة وكيف ساعدت المراقبة والتكرار على التعافي", "الانقطاعات لا تحدث للشركات الكبيرة", "يجب إخفاء الانقطاع عن العملاء"],
  text: `At 2:13 a.m., Faisal's phone woke him up. The alerting system had detected a problem: the online store was down. Customers could not complete their orders, and every minute of downtime cost the company money.

He opened the monitoring dashboard. The metrics told a clear story. Traffic had suddenly tripled after a famous singer shared a link to one of their products. The single database server could not handle the load and had crashed.

The rest of the system was built well. A load balancer was spreading requests across a cluster of web servers, so they survived. But the database had no redundancy. There was no second copy ready to take over, so the automatic failover could not work.

Faisal and the support team worked through the night. They brought the database back, added capacity, and the store recovered after forty minutes. In the morning, the company posted an announcement apologizing to customers and explaining what had happened.

A week later, the team wrote a full report. Their decision was clear: every critical part must have high availability, with no single point of failure. They also tested their disaster recovery plan for the first time. "An outage is painful," Faisal said, "but it is also the best teacher we have."` },

{ id: "a4-12", level: 4, topic: "الشبكات", title: "Dividing a Network", ar: "تقسيم الشبكة",
  gist: ["تقسيم الشبكات إلى أجزاء وشبكات افتراضية يحسن الأمان والأداء", "الشبكة الواحدة الكبيرة أكثر أماناً", "الشبكة الافتراضية الخاصة تبطئ الإنترنت فقط"],
  text: `In a small office, every device can sit on one flat network. As a company grows, this becomes a problem. Every broadcast message reaches every device, performance drops, and if one computer is infected, the malware can reach everything else.

The solution is to divide the network into segments. One common method is subnetting. A subnet mask defines which part of an IP address identifies the network and which part identifies the device. With it, engineers can split one large address range into several smaller subnets.

A VLAN, or virtual LAN, achieves something similar in software. Even if the accounting team and the guests use the same physical switch, they can be placed on separate VLANs, as if they were on different networks. A firewall between segments decides what traffic may pass.

The design of the whole network, how nodes connect to each other, is its topology. In a data center, servers sit in racks, each rack connected by an uplink to faster switches, and those connect to the backbone, often built from fiber.

Employees working from home connect through a VPN, which creates an encrypted tunnel to the office network. Some companies also send web traffic through a proxy, which filters requests before they leave. When something breaks, engineers must troubleshoot step by step: diagnose the problem, check the configuration, and test whether each device is reachable.` },

{ id: "a4-13", level: 4, topic: "البيانات", title: "Statistics Without Fear", ar: "الإحصاء بلا خوف",
  gist: ["مفاهيم إحصائية أساسية وتحذير من خلط الارتباط بالسببية", "المتوسط هو المقياس الوحيد المفيد", "الإحصاء يثبت أي شيء تريده"],
  text: `You do not need to be a mathematician to understand basic statistics. A few ideas are enough to read most reports with confidence.

Start with the average, also called the mean. It is useful, but a few extreme values can distort it. Imagine ten people in a room earning a normal salary; then a billionaire walks in. The average income jumps to millions, yet nobody became richer. The median, the middle value when you sort the list, does not change much. This is why reports on income usually use the median.

Variance measures how spread out the data is. Low variance means the values are close together; high variance means they are far apart. Probability is the chance that something happens, measured from zero to one.

Correlation shows whether two things move together. Ice cream sales and swimming accidents both increase in summer, but ice cream does not cause accidents. Heat affects both. Always remember: correlation is not causation.

In practice, raw data is messy. Analysts first clean it, removing errors and duplicates, then aggregate it into totals or averages. A good visualization can reveal a trend that a table hides. With big data, these steps are automated, and analytics tools turn millions of records into a single insight.` },

{ id: "a4-14", level: 4, topic: "الأمن", title: "An Army of Zombie Devices", ar: "جيش من الأجهزة المسيطر عليها",
  gist: ["كيف تُستخدم الأجهزة المخترقة في هجمات حجب الخدمة وكيف نصد ذلك", "الكاميرات الذكية لا يمكن اختراقها", "هجمات حجب الخدمة تسرق كلمات المرور"],
  text: `In 2016, some of the world's most popular websites became unreachable for hours. The cause was not a genius hacker. It was an army of cheap cameras, baby monitors, and home routers.

These were IoT devices, the "Internet of Things". Many were sold with weak default passwords that nobody changed. Malware scanned the internet, found them, and took control of them. Together, the infected devices formed a botnet, a network of machines that obey one attacker.

The attacker then used the botnet for a DDoS attack, a distributed denial of service. Millions of devices sent requests to the same target at the same time. No server can handle such a flood, so real users could not get through. The attack did not steal any data; it simply destroyed availability.

How do companies defend themselves? Many use a CDN, a network of servers around the world that absorbs and filters traffic before it reaches the main server. Special systems detect attack patterns in real-time and block them.

For users, the defense starts at home. Change default passwords, update the firmware of your devices, and disable features you do not use. A smart sensor in your kitchen should not become a soldier in someone else's war.` },

{ id: "a4-15", level: 4, topic: "الأمن", title: "Never Trust User Input", ar: "لا تثق أبداً بمدخلات المستخدم",
  gist: ["هجمات الحقن تحدث عندما يعامل البرنامج مدخلات المستخدم كأوامر", "المستخدمون لا يكتبون إلا بيانات صحيحة", "ثغرات الويب تصيب المتصفحات القديمة فقط"],
  text: `There is one golden rule in web security: never trust user input. Whatever a user types into a form, a search box, or a URL may be an attack.

Consider injection. Suppose a login page builds its database query by gluing the username directly into the code. An attacker can type a strange username that contains part of a query. The database executes it as a command, and the attacker may log in without a password or read the entire database. This is called SQL injection, and it has caused some of the largest breaches in history.

Cross-site scripting is a similar problem in the browser. If a website displays user comments without checking them, an attacker can post a comment that contains a malicious script. Every visitor who views the page will run it, and the script may steal their session cookies.

The defense is the same in both cases: always validate and clean input, and keep data separate from code. Modern frameworks do much of this automatically, if developers use them properly.

When a new vulnerability is found, the vendor releases a patch. The most dangerous case is a zero-day: a flaw that attackers know about before the developers do, so no fix exists yet.` },

{ id: "a4-16", level: 4, topic: "الأمن", title: "Hackers Who Are Paid to Break In", ar: "مخترقون يُدفع لهم ليقتحموا",
  gist: ["المخترقون الأخلاقيون يختبرون الأنظمة بإذن لاكتشاف الثغرات قبل المهاجمين", "كل اختراق مخالف للقانون حتى بإذن", "الفريق الأزرق يهاجم والأحمر يدافع"],
  text: `Some hackers are paid to break into companies, and it is completely legal. They are ethical hackers, and their job is to find weaknesses before criminals do.

The key difference is authorization. Before any test starts, the company signs an agreement that defines exactly what the testers may attack and when. Without written permission, the same actions would break the law.

In penetration testing, experts attack a system the way a real attacker would. In larger exercises, a red team plays the attacker for weeks, while a blue team defends. The blue team watches the IDS, an intrusion detection system, looking for signs of an intrusion. Both sides learn a great deal.

After a successful attack, there is forensics: experts carefully examine logs and disks to understand what happened, like detectives at a crime scene. Suspicious files are often opened inside a sandbox, an isolated environment where they cannot harm anything.

Companies also run regular audits to check compliance with security standards and laws. Older defenses relied on a blacklist of known bad addresses; many now prefer a whitelist that allows only approved programs.

Cybersecurity is one of the fastest-growing careers in the world. A degree helps, but practical training, certifications, and curiosity matter even more.` },

{ id: "a4-17", level: 4, topic: "تطبيقات الجوال", title: "Publishing Your First App", ar: "نشر تطبيقك الأول",
  gist: ["الخطوات النهائية لنشر تطبيق في المتجر من التوقيع حتى المراجعة", "المتاجر تنشر أي تطبيق فوراً", "نسخة التصحيح هي التي تُنشر للمستخدمين"],
  text: `Your app works on your phone. Now you want to share it with the world. The last steps are often harder than people expect.

During development, you use a debug build. It is slow and full of extra information for developers. For the store, you need a release build, which is optimized and smaller. Before you upload it, you must sign it. Signing proves the app comes from you; every future update must be signed with the same key, so keep that key safe.

Check the manifest, the file that describes your app to the system: its name, version, and the permissions it needs. Make sure all assets, such as icons and images, look sharp at every screen resolution and pixel density. Test both portrait and landscape orientation.

Then prepare the store listing: a short description, screenshots, and a category. Many users decide in a few seconds, so the first screenshot matters.

After you submit, the app goes through a review process. The store checks for security problems and broken rules. If you use in-app purchases or push notifications, explain them clearly.

Once the app is live, read every rating and comment. Users will tell you what to fix, and each update is a chance to improve the navigation, add a home screen widget, or simply make the app faster.` },

{ id: "a4-18", level: 4, topic: "إدارة المشاريع", title: "Working in Sprints", ar: "العمل على دفعات قصيرة",
  gist: ["طريقة العمل المرنة بتقسيم المشروع إلى دورات قصيرة مع مراجعة مستمرة", "يجب التخطيط للمشروع كاملاً قبل كتابة أي سطر", "الاجتماعات اليومية تستمر ساعات"],
  text: `In the past, software teams often planned an entire project for months, built it for a year, and then discovered that customers wanted something different. Agile methods were created to avoid this.

Instead of one huge plan, the work is divided into short cycles called sprints, usually two weeks long. Each sprint is one iteration: the team builds a small piece, shows it, collects feedback, and improves.

All possible work lives in the backlog, a list of tasks ordered by priority. Each item is often written as a user story, such as: "As a student, I want to save my notes offline, so that I can study without the internet." This format keeps the focus on the user's real needs.

At the start of each sprint, the team chooses stories from the backlog and estimates the effort. Every morning there is a short meeting, about fifteen minutes, where each member says what they did, what they will do, and what is blocking them. At the end, there is a demonstration and a discussion about how to work better.

Larger goals are marked as milestones, like the first public release. Agile is not perfect, and some teams turn it into endless meetings. But the main principle is strong: build a little, learn a little, and adjust.` },

{ id: "a4-19", level: 4, topic: "البرمجة", title: "Compiled or Interpreted?", ar: "مترجَمة أم مفسَّرة؟",
  gist: ["الفرق بين اللغات المترجمة والمفسرة ومفاهيم مثل الأنواع والتزامن", "كل لغات البرمجة تعمل بنفس الطريقة", "المترجم يصحح أخطاء المنطق تلقائياً"],
  text: `Computers only understand machine code, long lists of ones and zeros. So how do they run code written in a human-friendly language? There are two main approaches.

A compiler translates the whole program into machine code before it runs. The result is an executable binary file. Languages like C and Rust work this way. Because the translation happens in advance, compiled programs usually execute very fast, and the compiler catches many mistakes before the program ever runs.

An interpreter, on the other hand, reads the code and executes it line by line at runtime. Python and JavaScript are typically interpreted. This makes them flexible and easy to experiment with, but often slower.

Languages also differ in their type systems. In a static language, you declare each variable's data type in advance: an integer, a float, or an array of strings. In a dynamic language, the type is decided while the program runs.

Many modern languages support objects. A class describes properties and methods, and each object created from it is an instance. With inheritance, one class can extend another. An abstract class or an interface defines what methods must exist without implementing them.

Finally, there is concurrency. A program can run several threads at once, or use async functions and the await keyword to wait for slow tasks, like network calls, without freezing. Callbacks were the older way to do this. Be careful with memory, too: a memory leak or endless recursion can make a program run out of memory and crash.` },

{ id: "a4-20", level: 4, topic: "الويب", title: "Starting a Web Project the Smart Way", ar: "ابدأ مشروع الويب بالطريقة الذكية",
  gist: ["البدء من قالب جاهز وفهم أجزائه يسرع بناء موقع الويب", "يجب كتابة كل مشروع من الصفر", "القوالب الجاهزة ممنوعة في الشركات"],
  text: `Starting a new website from an empty folder can feel overwhelming. Which files do you need? How should you arrange them? Fortunately, you rarely have to start from zero.

Most developers begin with boilerplate: a ready-made project that consists of the basic files every site needs. Many open-source frameworks provide one with a single command. Open it in your IDE, a full development environment that combines an editor, a debugger, and other tools, and you can see the whole structure at once.

A typical project consists of a few main parts. The HTML files describe the page using tags, such as a tag for a heading or a link. A style folder holds the design, and a script folder holds the logic. Look at each part carefully before you change anything. A wonderful habit is to bring up the project, change one small thing, and see what happens.

Some features are useful as well as tricky. A redirect sends visitors from an old address to a new one, which is important when you rename pages. A popup can show a message or a form, but too many popups annoy users. As long as you use them sparingly, they can help.

Despite all the tools, you will hit problems. An error such as "quota exceeded" means you used more than your plan allows. When this happens, read the message, figure out what it means, and look up the documentation. If a page takes too long, you may need to shut down the local server and start it again; the boot only takes a few seconds, and so does the shutdown.

Beyond the technical side, think about your users. Wherever possible, come up with a simple design that makes the important things stand out. Regarding colors and fonts, less is usually more. Besides, a simple site is easier to maintain. In spite of what many people think, good websites are not built in one big step but in many small ones. A good boilerplate simply helps you demonstrate a working first version in a single afternoon.` }
);
