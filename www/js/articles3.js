/* المقالات التقنية — المستوى 3 (عادي) */
window.ARTICLES = window.ARTICLES || [];
window.ARTICLES.push(
{ id: "a3-01", level: 3, topic: "البرمجة", title: "Your First Program", ar: "برنامجك الأول",
  gist: ["مقدمة بسيطة للمتغيرات والدوال والتكرار في البرمجة", "البرمجة تحتاج شهادة جامعية", "طريقة شراء حاسوب للبرمجة"],
  text: `Many people believe programming is only for geniuses. In fact, a program is simply a list of instructions, and the computer follows them one by one.

Let's begin with a variable. A variable is a name that holds a value. In the statement "age = 20", we assign the value 20 to the variable "age". Here, 20 is an integer. The value "Sara" is a string, because it is text inside quotes. A value that is only true or false is called a boolean.

A function is a small block of code that does one job. You give it some input, and it returns an output. For example, a function can take two numbers and return their total.

A loop repeats an action. Instead of writing the same line a thousand times, you write it once inside a loop. That is the real power of code: the computer does the boring work, and the developer does the thinking.` },

{ id: "a3-02", level: 3, topic: "التعلم", title: "Twelve Weeks at a Bootcamp", ar: "اثنا عشر أسبوعاً في معسكر تدريبي",
  gist: ["تجربة متعلمة في معسكر برمجة مكثف وما ساعدها على النجاح", "المعسكرات التدريبية مضيعة للوقت", "كيف تفتح معسكراً تدريبياً"],
  text: `Maryam joined a coding bootcamp after work. Her cohort had twenty learners from very different backgrounds: a nurse, a teacher, and even a retired engineer.

The curriculum was intense. Each week started with an introduction and a clear objective. Then came hands-on labs, where students built real projects instead of only watching videos. On Fridays, the instructor gave a recap of the week and shared extra resources, such as a cheat sheet and a short walkthrough video.

The hardest part was not the code. It was the pressure. Some nights Maryam felt so tired that she wanted to give up. However, she was determined. She built a simple habit: one hour of practice every morning, even on busy days.

Her final grade was not perfect, but the outcome was excellent. Peer review taught her to read other people's code, and that skill helped her get her first job.` },

{ id: "a3-03", level: 3, topic: "الويب", title: "What Happens When You Open a Website?", ar: "ماذا يحدث عندما تفتح موقعاً؟",
  gist: ["رحلة الطلب من المتصفح إلى الخادم حتى تظهر الصفحة", "المواقع مخزنة داخل المتصفح", "كيف تشتري اسم نطاق"],
  text: `You type a URL into your browser and press Enter. Less than a second later, a web page appears. Here is what happens in between.

First, the browser looks at the domain, like "example.com". Computers do not understand names; they use numbers. So the browser asks DNS, which works like a phone book, to find the IP address of the server.

Next, the browser sends a request to that server. The server sends back a response, usually an HTML file. HTML describes the content and structure of the page. CSS controls the layout, colors, and fonts. JavaScript adds behavior, such as menus that open when you click.

Then the browser has to render the page: it reads all these files and draws the result on your screen. It may also fetch images and other files at the same time.

A responsive website changes its layout to fit any screen, whether it is a phone or a large desktop monitor.` },

{ id: "a3-04", level: 3, topic: "رسائل الأخطاء", title: "Understanding Error Codes", ar: "فهم رموز الأخطاء",
  gist: ["معاني رموز الأخطاء الشائعة في المواقع وماذا تفعل معها", "كل الأخطاء سببها المستخدم", "رموز الأخطاء سرية ولا يمكن فهمها"],
  text: `When a website fails, it often shows a number. These status codes look technical, but they are easy to understand.

404 Not Found: the page does not exist. Perhaps the link is old, or there is a spelling mistake in the address.

401 Unauthorized: you need to log in first. This often happens when your session has expired and your token is no longer valid.

403 Forbidden: the server knows who you are, but access is denied. You do not have permission to see this page.

500 Internal Server Error: something unexpected happened on the server. It is not your fault.

503 Service Unavailable: the server is busy or under maintenance. Please wait and try again later.

A timeout means the server took too long to respond. Meanwhile, messages like "Pending", "Processing", or "In progress" simply mean your request has not completed yet. Do not click the button twice, or you may pay twice!` },

{ id: "a3-05", level: 3, topic: "الأمن", title: "A Zoo of Malware", ar: "حديقة البرمجيات الخبيثة",
  gist: ["أنواع البرمجيات الخبيثة وكيف تحمي نفسك منها", "كل البرامج المجانية خبيثة", "برامج الحماية تبطئ الجهاز فلا تستخدمها"],
  text: `Malware is any malicious software that is designed to cause damage or steal data. It comes in many forms.

A virus attaches itself to a normal file and spreads when you open that file. A worm is different: it can spread across a network on its own, without any help from the user. A trojan hides inside a program that looks useful, such as a free game. Once installed, it may open a backdoor, a secret way for attackers to enter your system later.

Spyware watches what you do. A keylogger, for instance, records every key you press, including your passwords. Adware fills your screen with ads. Ransomware is the most frightening: it locks your files and demands money to unlock them.

How do you protect yourself? Keep your system updated, avoid downloading software from unknown sites, and use antivirus software. A good scanner will scan new files and put anything suspicious in quarantine, so it cannot harm the rest of the computer.` },

{ id: "a3-06", level: 3, topic: "الشبكات", title: "Building a Home Network", ar: "بناء شبكة منزلية",
  gist: ["مكونات الشبكة المنزلية وكيف تحسن تغطيتها", "الشبكة المنزلية تحتاج شركة كبيرة", "الإنترنت اللاسلكي أسرع دائماً من السلكي"],
  text: `A network is simply a group of devices that can talk to each other. At home, this is called a LAN, a local area network. The internet itself is a huge WAN, a wide area network.

The router is the center of your home network. It acts as a gateway between your LAN and the internet. It also uses DHCP to give each device its own IP address automatically, so you do not have to do it by hand.

Is the Wi-Fi coverage poor in some rooms? Thick walls and other electronic devices cause interference and reduce the signal strength. You can add an access point or a repeater to extend the signal.

If you need many wired connections, add a switch. A switch is smarter than an old hub: a hub sends data to every device, while a switch sends it only to the right one.

Finally, check that each computer has a network adapter. Most laptops have a wireless adapter built in.` },

{ id: "a3-07", level: 3, topic: "أدوات المطورين", title: "A Time Machine for Your Code", ar: "آلة زمن لكودك",
  gist: ["نظام التحكم بالإصدارات يحفظ تاريخ الكود ويسهل العمل الجماعي", "يجب على كل مبرمج العمل وحده", "طريقة حذف الكود القديم"],
  text: `Imagine writing an essay with five friends, all editing the same file at once. It would be chaos. Programmers had this problem for years until version control became common.

With version control, your project lives in a repository. Every time you save a meaningful change, you make a commit with a short message, such as "Fix login bug". The repository remembers every commit, so you can go back in time whenever you want.

Want to try a new idea without breaking anything? Create a branch. You can work on your branch safely, and when the feature is ready, you merge it back into the main code. Sometimes two people change the same line, which causes a conflict. You have to decide which version to keep.

In open source projects, anyone can clone or fork the repository. A contributor sends a pull request, and a maintainer reviews it before accepting it. The changelog lists what changed in each version, and the license explains how others can use the code.` },

{ id: "a3-08", level: 3, topic: "البيانات", title: "Spreadsheets Made Simple", ar: "الجداول الإلكترونية ببساطة",
  gist: ["أساسيات الجداول الإلكترونية: الخلايا والصيغ والتصفية والرسوم", "الجداول الإلكترونية للمحاسبين فقط", "طريقة طباعة جدول"],
  text: `A spreadsheet is a grid of rows and columns. Each box in the grid is called a cell. You can put numbers, text, or a formula inside a cell.

A formula does the math for you. For example, "=SUM(B2:B10)" adds up all the numbers in that range and shows the total. Other formulas can count items, calculate an average, or show a percentage. When you change a number, the result updates instantly.

Imagine you track your monthly spending. You have a row for each item and a column for each month. With a filter, you can show only the rows you care about, such as food. You can also sort the list from the highest cost to the lowest.

Finally, turn your numbers into a chart. A picture often tells the story better than a table: you can see at once which month had the biggest loss and where the growth happened. Spreadsheets are one of the most useful tools you can learn, whatever your job is.` },

{ id: "a3-09", level: 3, topic: "العمل", title: "From Employee to Freelancer", ar: "من موظف إلى عمل حر",
  gist: ["تجربة الانتقال من الوظيفة إلى العمل الحر بمزاياه وصعوباته", "العمل الحر سهل ومريح دائماً", "كيف تطلب ترقية من مديرك"],
  text: `For six years, Tariq was an employee at a large company. His salary was good, and his colleagues were friendly. However, he wanted more freedom. After he was refused a promotion for the second time, he decided to resign and work as a freelance designer.

The first months were difficult. Without an employer, nobody paid him at the end of the month. His income went up and down. He had to find every client himself, negotiate every deal, and write every contract.

Slowly, things improved. He learned to say no to projects that did not fit his budget or his skills. Because he worked remotely, he could live anywhere and choose his own hours.

Nowadays, some companies even want to hire him back. He politely says no. "I have less security," he admits, "but my career is finally mine."` },

{ id: "a3-10", level: 3, topic: "تطبيقات الجوال", title: "How an App Is Born", ar: "كيف يولد التطبيق",
  gist: ["مراحل بناء تطبيق جوال من الفكرة إلى النشر", "التطبيقات تُبنى في يوم واحد", "طريقة حذف التطبيقات"],
  text: `Every mobile app starts as an idea. But the road from idea to store is long.

First, designers draw a wireframe, a simple sketch of each screen. Then they create a mockup that shows colors and images, and finally a prototype that users can click. This stage is all about the user experience: is the app easy and pleasant to use?

Next, developers build it. Some write separate apps for each platform. Others use a cross-platform framework, so one code base runs on both Android and iOS. Each platform has its own SDK, a set of tools for building apps. Developers test the app on an emulator or simulator before they try a real phone.

Small details matter: a nice splash screen, a smooth animation, a gesture that feels natural. A short onboarding helps new users understand the app.

Before the public launch, a beta version goes to a small group. Their feedback helps the team fix problems early. On Android, the final file is an APK.` },

{ id: "a3-11", level: 3, topic: "لينكس", title: "Your First Day in the Terminal", ar: "يومك الأول في الطرفية",
  gist: ["أوامر أساسية في طرفية لينكس وصلاحيات المستخدم الجذر", "الطرفية خطيرة ولا يجب استخدامها", "لينكس نظام للألعاب فقط"],
  text: `The terminal looks scary: a black screen and a blinking cursor. But it is just a different way to talk to your computer. Instead of clicking, you type a command and press Enter. The program that reads your command is called a shell.

When you open the terminal, you start in your home directory. Type "ls" to list the files. Add a flag, like "ls -a", and you will also see each hidden file, whose name begins with a dot.

Some commands need special power. The root user, also called the superuser, can do anything on the system. To run a single command as root, type "sudo" before it. Be careful: with great power comes great responsibility.

Do not know what a command does? Read its manual with "man". You can also connect commands with a pipe, so the output of one command becomes the input of the next.

To edit a file, open it in a text editor such as nano. Little by little, the command line will feel like home.` },

{ id: "a3-12", level: 3, topic: "الأمن", title: "The Phone Call", ar: "المكالمة الهاتفية",
  gist: ["قصة هندسة اجتماعية بالهاتف وكيف تتصرف معها", "قسم تقنية المعلومات يطلب كلمات المرور دائماً", "طريقة الرد على الهاتف بأدب"],
  text: `On a busy Monday morning, Huda received a phone call. The man was polite and sounded professional. "Hello, I am calling from the IT department. We detected a problem with your account. I need your password to fix it before your files are deleted."

Huda almost told him. The caller ID even showed the company's real number. But something felt wrong. The IT team had never called her before, and he was in a big hurry.

She said, "I will call you back," and phoned the IT department herself. Nobody there had called her. It was a social engineering attack. The attacker used spoofing to fake the phone number, and he used fear and pressure so she would not think clearly.

Huda reported the incident, and the company warned all staff. The lesson is simple: real IT staff will never ask for your credentials. When someone creates panic, slow down. Attackers often target people rather than machines, because humans are easier to trick than firewalls.` },

{ id: "a3-13", level: 3, topic: "السحابة", title: "Renting a Computer in the Sky", ar: "استئجار حاسوب في السماء",
  gist: ["فكرة الحوسبة السحابية واستئجار الموارد حسب الحاجة", "السحابة تعني تخزين الملفات في الطقس", "الشركات الكبيرة فقط تستخدم السحابة"],
  text: `Years ago, if a company needed a server, it had to buy one, find a room for it, and pay someone to keep it running. Cloud computing changed this.

With the cloud, you rent computers from a provider. The machines sit in a huge data center, and you control them over the internet. Each provider has data centers in many regions around the world, so you can choose one close to your users.

The pricing is flexible: you pay per hour or per request, and the billing page shows what you spent. Many providers offer a free tier for small projects, though each account has a quota, a limit on how much you can use.

The biggest advantage is scale. If your app suddenly becomes popular, you can add capacity in minutes. A scalable system grows when demand grows and shrinks when it falls.

Many tools you already use are SaaS, which means "software as a service". You do not install them; you just open a browser and pay a subscription.` },

{ id: "a3-14", level: 3, topic: "الذكاء الاصطناعي", title: "How Do Machines Learn?", ar: "كيف تتعلم الآلات؟",
  gist: ["تتعلم الآلات من الأمثلة والبيانات وقد ترث أخطاءها", "الآلات تفكر مثل البشر تماماً", "الذكاء الاصطناعي لا يحتاج بيانات"],
  text: `How does a child learn what a cat is? Nobody gives them a definition. They simply see many cats. Machine learning works in a similar way.

To train a model, you give it a large dataset full of examples. If you want it to recognize cats, the training data contains thousands of pictures labeled "cat" or "not cat". The model looks for patterns in the data. Later, when it sees a new picture, it makes a prediction.

Deep learning uses a neural network with many layers, loosely inspired by the human brain. These networks need a lot of computing power, which is why companies use GPUs to train them. A large language model, like the ones behind modern chatbots, learns from huge amounts of text.

But a model is only as good as its data. If the training data has bias, for example, if most of the pictures show only one kind of person, the model will learn that bias too. Accurate data is not a detail; it is everything.` },

{ id: "a3-15", level: 3, topic: "الصحة", title: "Screens and Sleep", ar: "الشاشات والنوم",
  gist: ["أثر الشاشات على النوم وعادات بسيطة لتحسينه", "النوم غير مهم للمبرمجين", "الشاشات تحسن جودة النوم"],
  text: `Do you check your phone in bed? You are not alone. But scientists say this habit may hurt your sleep.

In one experiment, researchers asked two groups of people to read before bed. One group read on a tablet, the other read a paper book. The tablet group took longer to fall asleep and felt more tired the next morning. The light from screens tells the brain that it is still daytime.

Bad sleep has a strong effect on your health. It affects your mood, your energy, and even your memory. Over time, it can increase stress and make it harder to focus.

The good news is that small changes help. Turn on night mode in the evening. Put your phone away one hour before sleep, or at least keep it outside the bedroom. Regular exercise and a healthy diet also improve sleep. Doctors agree on one simple rule: your bed is for sleeping, not for scrolling.` },

{ id: "a3-16", level: 3, topic: "تصميم التطبيقات", title: "An App for Everyone", ar: "تطبيق للجميع",
  gist: ["أهمية سهولة الوصول وتكييف التطبيق للغات والثقافات", "التطبيقات تصمم للشباب فقط", "اللغة العربية لا تدعمها التطبيقات"],
  text: `A good app works for everyone, not only for young people with perfect eyes. This is the idea behind accessibility.

Think about a user who cannot see well. They may need larger text, strong color contrast, or a screen reader that reads the interface out loud. Every button needs a clear label, not just an icon. Some users cannot use a mouse at all and depend on the keyboard.

Then there is language. Localization means adapting an app for each country: not just translating the words, but also changing date formats, currency, and even pictures. Arabic, for example, is written right-to-left, so the whole layout must flip. Many global companies forgot this at first, and their Arabic users noticed immediately.

Accessibility is not an extra feature for a small group. In fact, it helps all users. Captions help people in noisy places, and dark mode helps everyone at night. When you design for the edges, the middle benefits too.` },

{ id: "a3-17", level: 3, topic: "الشركات الناشئة", title: "The Startup That Almost Failed", ar: "الشركة الناشئة التي كادت تفشل",
  gist: ["شركة ناشئة غيرت منتجها بعد الاستماع لآراء العملاء فنجحت", "الشركات الناشئة تنجح دائماً من أول يوم", "التسويق أهم من المنتج"],
  text: `Three friends started a small company. Their product was an app that helped students plan their study time. They spent almost all their savings on marketing before the launch. They were sure it would be a great success.

It was not. After two months, sales were very low. The owners were disappointed, and one partner wanted to quit.

Instead of giving up, they talked to their customers. The feedback surprised them. Students did not care much about planning. What they really wanted was a simple way to share notes with classmates.

The team changed direction. They rebuilt the app around this one feature and kept their brand. Six months later, the number of users had doubled, and an investor offered them money. Their target market was the same, but now the product solved a real problem.

Their advice to other founders? "Listen to your users before you build, not after. Failure is painful, but it is also the best teacher."` },

{ id: "a3-18", level: 3, topic: "التعلم", title: "Learning with a Tutor Online", ar: "التعلم مع معلم خصوصي عبر الإنترنت",
  gist: ["تجربة متعلم مع معلم خصوصي وندوات عبر الإنترنت وكيف تقدم", "المعلم الخصوصي غير مفيد", "الندوات عبر الإنترنت تحتاج سفراً"],
  text: `After a year of studying alone, Bilal felt stuck. His level was intermediate, and he did not make progress anymore. So he decided to find a tutor online.

The enrollment was simple. He chose a teacher, picked a time, and paid for ten lessons. His tutor was a friendly guy from Canada who loved technology. In the first lesson, Bilal felt nervous, but soon he was comfortable. His tutor encouraged him to express his ideas, even with mistakes. He also gave him a new edition of a book about technical English.

Every week, the tutor gave him a short task: read an article and inform him about the main idea in five sentences. Bilal also joined a free webinar about cloud computing. Recently, he gave a short presentation to his team at work, and his manager said it was clear.

Bilal certainly appreciates his tutor's ability to explain hard ideas simply. Currently, he feels more motivated than ever. For him, education is not a race. The best reward is the moment when a difficult text suddenly makes sense.` }
);
