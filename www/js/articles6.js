/* المقالات التقنية — المستوى 6 (احترافي) */
window.ARTICLES = window.ARTICLES || [];
window.ARTICLES.push(
{ id: "a6-01", level: 6, topic: "تقرير حادثة", title: "Incident Report: Ransomware at a Regional Clinic", ar: "تقرير حادثة: فدية في عيادة إقليمية",
  gist: ["تقرير رسمي عن هجوم فدية: الجدول الزمني والسبب والتوصيات", "قصة خيالية عن قراصنة الأفلام", "إعلان عن منتج حماية جديد"],
  text: `Summary. On 14 March, the IT systems of a regional clinic were encrypted by ransomware. Appointment booking and access to medical records were unavailable for a total duration of 31 hours. No evidence indicates that confidential data was copied, although the investigation is ongoing. This report summarizes the timeline, the root cause, and our recommendations.

Timeline. The initial alert occurred at 06:40, when staff reported that files on a shared drive could not be opened. Upon confirming the attack, the IT lead decided to shut down all servers and disconnect the network from the internet in order to stop the spread. Patient care continued on paper. From that point, the team provided hourly updates to management via phone, since email was not available.

Root cause. Our analysis points to a phishing email received two weeks earlier by a former employee whose account had not been disabled. The attacker used the account to obtain access via an old remote-desktop service. This service was apparently forgotten after a project in the last quarter of the previous year. Due to a lack of monitoring, the intrusion went undetected for eleven days.

Recovery. The primary systems were restored from offline backups. Secondary systems, such as the internal website, were rebuilt from scratch. We did not pay the ransom, in line with the official advice of the national cybersecurity agency.

Recommendations. First, disable accounts immediately when employees leave. Second, carry out a quarterly review of all services that are reachable from the internet. Third, require two-factor authentication for every remote login. In terms of cost, these measures are minor compared with the direct and indirect losses of this incident, which were significant. Overall, the backups worked as intended. Without them, the result would have been far worse.` },

{ id: "a6-02", level: 6, topic: "ورقة بحثية", title: "Why Do Users Ignore Security Warnings? A Survey Study", ar: "لماذا يتجاهل المستخدمون تحذيرات الأمان؟ دراسة استقصائية",
  gist: ["ملخص بحث يبين أن تكرار التحذيرات يجعل المستخدمين يتجاهلونها", "بحث يثبت أن المستخدمين يقرؤون كل التحذيرات", "مقال رأي بلا بيانات"],
  text: `Abstract. Browsers and operating systems display numerous security warnings, yet users frequently ignore them. This study investigates why. We conducted an online survey of 1,240 adults and combined it with a laboratory experiment involving 96 participants.

Background. Previous research, as cited in Section 2, has established that warnings are effective only when users notice, understand, and trust them. Several authors have criticized modern designs for showing warnings too often. However, few studies have measured the relative influence of each factor.

Method. Participants were asked to recall the last warning they had seen and to classify it as "important", "annoying", or "unclear". In the experiment, they completed ordinary tasks while we showed warnings of two kinds: generic ones and specific ones that explained the actual risk.

Results. The share of users who clicked through warnings was significantly higher for generic warnings (71%) than for specific ones (38%). In absolute terms, the difference was 33 points. Users who had seen many false alarms were twice as likely to ignore real ones. Thus, frequency appears to reduce trust. Interestingly, technical knowledge did not predict safer behavior, whereas a recent negative experience, such as having an account stolen, did.

Discussion. These results imply that the problem is not simply careless users. Indeed, ignoring warnings is a reasonable response when most of them prove to be harmless. In contrast with the common belief that users must be "educated", our data suggest that designers should show fewer, clearer warnings.

Limitations. Our sample was drawn from one country, and the laboratory setting may not reflect real behavior. Further work should consult security teams and test the proposed designs in the field. We underline that our conclusions concern desktop browsers only.` },

{ id: "a6-03", level: 6, topic: "علم النفس الرقمي", title: "Designed to Hold Your Attention", ar: "مصمم ليستحوذ على انتباهك",
  gist: ["التطبيقات تستغل مشاعر المتعة والترقب لإبقائنا وكيف نستعيد السيطرة", "التطبيقات لا تؤثر على المشاعر", "الحل الوحيد هو رمي الجوال"],
  text: `Have you ever opened your phone to check the time and found yourself, twenty minutes later, still scrolling? It is not a lack of willpower. Many apps are carefully designed to capture and keep your attention, because attention is what they sell.

The mechanism is old and simple. Each time you pull down to refresh, you do not know what you will get: a funny video, a message from a friend, or nothing at all. This uncertainty creates a small sense of pleasure and expectation in the brain, similar to a game of luck. When you get something interesting, you feel lucky, so you try again. When you get nothing, you are eager to try once more.

Notifications work on our emotions too. A red number on an icon creates a small, uncomfortable feeling that something is waiting. Infinite feeds remove natural stopping points, so there is never a moment when your mind says, "That's enough."

We seek a small reward now, even when what we really want to pursue is something bigger: learning a skill, finishing a project, or simply resting. Over time, this gap between what we do and what we value can feel almost like a quiet pain.

None of this means that technology is evil. The same techniques that keep people on social media can also help them build healthy habits, such as daily exercise or language practice. The question is whose goals the design serves.

If you want to take back control, start small. Turn off all notifications except messages from real people. Move distracting apps away from the home screen. Keep your phone in another room while you work. Some people use a gray screen mode, which makes apps less attractive.

At first, you may feel bored, even a little sad. That is normal. Your brain is adjusting. After a few days, most people report that they feel more relaxed, think more clearly, and have more time for the things they actually wish to do. As usual with habits, the hardest part is the first week.` },

{ id: "a6-04", level: 6, topic: "المصادر المفتوحة", title: "Who Maintains the Foundations?", ar: "من يحافظ على الأساسات؟",
  gist: ["البرمجيات مفتوحة المصدر يعتمد عليها العالم بينما يحافظ عليها متطوعون قليلون", "المصادر المفتوحة تديرها شركة واحدة كبيرة", "المصادر المفتوحة غير مستخدمة في الشركات"],
  text: `Almost every app you use, from banking software to social networks, is built on open-source code. Its source code is public, anyone may read it, and most of it is written and maintained by volunteers. This shared infrastructure is one of the great achievements of the software community. It is also surprisingly fragile.

Consider a small library that formats dates. It may have been written ten years ago by one developer in their free time. Today, millions of projects depend on it, including those of major corporations. Yet its maintainer receives no salary for this work, only bug reports, feature requests, and, too often, angry comments when something breaks.

In 2014, a serious vulnerability was discovered in a library that secured a huge share of the world's websites. The project, it turned out, was maintained by a handful of people with almost no funding. The industry suddenly realized how much it relied on work that nobody was paying for.

Since then, things have improved somewhat. Some companies now pay employees to contribute to the projects they use. Foundations organize funding and promote good security practices. Platforms let users sponsor individual developers. Even so, many maintainers still struggle with burnout.

What can an individual developer do? Plenty. Take part in a project you use: fix a typo in the tutorial, answer a question from a newcomer, or test a new release. Share a useful snippet or template rather than keeping it private. Writing good documentation is often more valuable than writing more code.

Above all, remember that behind every free package there are people. A short "thank you" costs nothing. When the leader of a project asks for help, it is worth listening. The software world belongs to all of us, and so does the duty to maintain it.` },

{ id: "a6-05", level: 6, topic: "المدن الذكية", title: "Smart Cities: Promise and Concerns", ar: "المدن الذكية: الوعود والمخاوف",
  gist: ["المدن الذكية تحسن الخدمات بالبيانات لكنها تثير أسئلة عن الخصوصية والتحكم", "المدن الذكية مدن بلا سكان", "المدن الذكية لا تستخدم أي حساسات"],
  text: `Imagine a city where traffic lights adjust themselves to the flow of vehicles, where streetlights dim when nobody is around, and where bins report when they are full. This is the vision of the smart city, and parts of it already exist.

The core idea is to collect data from thousands of sensors and use it to manage public resources more efficiently. Sensors on roads measure the length of traffic queues and the distance between cars. Others monitor the quality of the air, the condition of bridges, and the level of water in rivers during the rainy season. With this information, a city can send fire services faster, repair equipment before it fails, and reduce energy consumption.

The potential benefits are considerable. Some cities report a gradual decrease in traffic delays of up to 20 percent. Smart water networks detect leaks that would otherwise waste millions of liters each year. Data on movement patterns helps planners decide where to build new stations and parks.

However, critics raise serious questions. Who owns the data, the public authorities or the private companies that install the systems? A network of cameras built for traffic management can easily become a tool for watching citizens. In some countries, such systems are already used to track political activity. Even in democratic states, the line between safety and surveillance can be narrow.

There is also the question of fairness. Smart services often reach rich neighborhoods first, while poorer areas wait. And because the systems are complex, a technical failure can affect a whole city at once.

The most successful projects share some features. They are transparent about which data they collect, they set clear rules about who may access it, and they involve residents in decisions from the start. Technology can make a city work better. But only the community can decide what "better" means.` },

{ id: "a6-06", level: 6, topic: "التعليم", title: "Should Every Child Learn to Code?", ar: "هل يجب أن يتعلم كل طفل البرمجة؟",
  gist: ["نقاش حول تعليم البرمجة للأطفال وأهمية التفكير الحاسوبي وتكافؤ الفرص", "البرمجة يجب أن تُمنع في المدارس", "الأطفال لا يستطيعون تعلم أي شيء تقني"],
  text: `In many countries, programming has become part of the national curriculum, sometimes from the age of seven. Supporters argue that coding is the new literacy. Critics reply that not every kid will become a software engineer, so why make it compulsory? Both sides raise valid points.

The strongest argument for teaching computing is not about jobs. It is about a way of thinking. When children program a simple game, they learn to break a big problem into small steps, to test their ideas, and to find mistakes. These skills are useful in science, in writing, and in daily life. A pupil who has never seen how software works may grow up to see technology as magic, something to use but never to question.

There is also a question of equal opportunity. Historically, girls and children from poorer families were much less likely to try programming, often because they had no computer at home or no role models. School is the one place where everyone can get the same start. One girl who won a national coding prize at twelve said in a speech that she had never touched a computer before her school offered a club. Her story has a clear similarity to many others. Several studies show that early positive experiences strongly influence which subjects students later choose at college.

On the other hand, the quality of teaching matters more than the policy. Many teachers were asked to teach computing with little training. A boring lecture about syntax can kill a child's interest faster than no lesson at all. The best programs use projects, games, and robots, and they connect coding to topics children already care about, such as music or art.

Assessment is another challenge. A traditional exam is a poor way to measure creative work. Some schools grade projects and teamwork instead of individual assignments.

So, should every child learn to code? Perhaps the better question is whether every child should understand the digital world they live in. Coding is one excellent way to achieve that, but not the only one.` },

{ id: "a6-07", level: 6, topic: "تصميم الواجهات", title: "Dark Patterns: When Design Works Against You", ar: "الأنماط المظلمة: عندما يعمل التصميم ضدك",
  gist: ["حيل تصميمية تدفع المستخدمين لقرارات لا يريدونها وكيف تكشفها", "كل تصميم جميل هو تصميم أخلاقي", "الأنماط المظلمة نوع من الألوان"],
  text: `Good design helps people do what they want. Some designs do the opposite: they push users toward choices that benefit the company. Designers call these tricks "dark patterns".

You have probably met many of them. A pop-up dialog offers a big, bright "Accept all" button, while the option to refuse is hidden in small gray text. A subscription is easy to start with one tap, but to cancel it you must call a phone number during office hours. A shopping site adds an extra item to your cart, and you only notice at checkout. A message tells you that "only 2 rooms are left" to create pressure, even when it is not true.

Other patterns are more subtle. A settings page enables data sharing by default, and the switch to disable it is placed in an inner menu, three levels deep inside the sidebar. A "custom" option exists, but its functionality is limited on purpose so that most users give up. The exit button of a free trial is shown only in the upper corner, in a narrow font that is hard to read.

Such designs work because they exploit predictable human behavior. We are busy, we trust interfaces, and we rarely read everything. They may increase sales in the short term, but they damage trust in the long term. In several regions, they are now illegal; regulators have fined companies for making it harder to refuse than to accept.

For designers and developers, the alternative is not complicated. Make the user interface honest. Give every option equal visibility. Respect the user's preference, and do not ask the same question again and again until they say yes. The implementation of a fair design is no more difficult than a deceptive one. The difference is a decision about whose side you are on.` },

{ id: "a6-08", level: 6, topic: "أنظمة التشغيل", title: "Automating the Boring Parts", ar: "أتمتة الأجزاء المملة",
  gist: ["أدوات النظام للأتمتة مثل المهام المجدولة والمتغيرات والروابط الرمزية", "الأتمتة تحتاج برامج مدفوعة غالية", "الحاسوب لا يستطيع تنفيذ أوامر بدون مستخدم"],
  text: `Every system administrator has the same goal: never do the same boring task twice. Operating systems offer powerful tools for this, if you know where to look.

The simplest is the cron job. Cron is a daemon that runs commands on a schedule. With a single line, you can tell it to back up a database every night at 2 a.m., delete old log files every Sunday, or check disk space every hour. On Windows, a similar tool exists, and both can be controlled from the command prompt.

Scripts become more flexible with variables. An environment variable stores a value that every program can read, such as the path to a folder or the name of the current server. This lets the same script behave differently on a test machine and on the real one, without changing a single line.

Inside a script, you will use loops to iterate over files, and expressions with operators such as "+", "==", or "&&" to calculate values and make decisions. Every file has attributes, such as its size, owner, and permissions, which scripts can read and change.

Another useful trick is the symbolic link, a special file that points to another file or folder. Instead of copying a large directory, you can create a link to it. Programs see the link as if it were the real folder.

Virtualization takes automation further. Instead of setting up a physical machine by hand, you describe it in a file and let a tool create it. When you no longer need it, you destroy it and create a fresh one in minutes.

Of course, automation needs care. A script that deletes files by mistake can do enormous damage at machine speed. Test every script on harmless data first, and make it write clear messages about what it is doing. The aim is to save time, not to create new problems faster.` },

{ id: "a6-09", level: 6, topic: "الكتابة التقنية", title: "The Art of Explaining Clearly", ar: "فن الشرح الواضح",
  gist: ["مبادئ الكتابة التقنية الواضحة: اعرف قارئك وابدأ بالأهم واستخدم أمثلة", "الكتابة التقنية يجب أن تكون معقدة لتبدو احترافية", "الأمثلة تضيع وقت القارئ"],
  text: `Many brilliant engineers struggle to explain their ideas. They understand the system perfectly, yet their documents confuse everyone else. Clear technical writing is a skill, almost an art, and like any skill, it can be learned.

The first principle is to know your reader. A guide for beginners and a specification for experts require different words, different levels of detail, and different examples. Before you write, ask: who will read this, what do they already know, and what do they need to do afterward?

The second principle is to put the most important information first. Readers are busy. If your main suggestion appears in the fifth paragraph, many of them will never reach it. Start with the conclusion, then explain how you got there.

Third, use concrete examples. Abstract explanations are hard to follow, while a single realistic example can illustrate a concept immediately. If you describe a function, show how to call it. If you announce a change, show what users will see before and after.

Fourth, choose simple words. Write "use" instead of "utilize" and "start" instead of "commence". Spell technical terms the same way everywhere, and define each one the first time you use it. If an acronym is hard to pronounce or remember, write it in full.

Fifth, respect the reader's time. Short sentences, clear headings, and numbered steps make a text easy to scan. Refer back to earlier sections instead of repeating them.

Finally, ask someone to read your draft before you publish it. A colleague will immediately notice the step you skipped because it seemed obvious to you. Good writing does not try to impress or persuade with complex language. It simply helps people understand, and people remember those who help them.` },

{ id: "a6-10", level: 6, topic: "إدارة المشاريع", title: "Why Software Projects Are Always Late", ar: "لماذا تتأخر المشاريع البرمجية دائماً",
  gist: ["أسباب تأخر المشاريع البرمجية وطرق واقعية للتقدير والتسليم في الموعد", "المشاريع البرمجية تتأخر بسبب كسل المبرمجين فقط", "إضافة مبرمجين تحل أي تأخير"],
  text: `Ask any developer how long a task will take, and you will probably get an answer that is quite optimistic. Then the project ends up taking twice as long. Why does this happen so consistently, and what can teams do about it?

The main reason is that software work is full of unknowns. When you estimate a task, you imagine the work you can see. You cannot see the strange bug that will show up on Thursday, the library that turns out to be incompatible, or the meeting that takes half a day. In general, the tasks we have never done before are the ones we estimate worst.

A second reason is pressure. Managers often want a date before anyone has worked out what the product should do. Developers, eager to please, give a number that sounds good rather than one that is realistic. By the time the truth comes up, the deadline has already been announced to customers.

There is also a famous observation: adding people to a late project makes it later. New team members need time to catch up, and someone must spend time training them. The more people involved, the more communication is required.

So what works? First, break the work into small pieces. Small tasks are easier to estimate, and progress becomes visible. Second, estimate with ranges instead of single numbers: "between three and six weeks" is more honest than "four weeks". Third, track how long similar tasks took in the past. On average, teams that measure their own history estimate much better.

Finally, protect what matters most. If you run out of time, it is usually better to deliver fewer features on time than all features late. Sort out the priorities early, check them regularly, and make the decision openly. From now on, when someone asks "How long will it take?", the most professional answer may be: "Let me figure it out, and I will come back to you with a range."` },

{ id: "a6-11", level: 6, topic: "اقتصاد التقنية", title: "The Fragile Chain Behind Every Chip", ar: "السلسلة الهشة خلف كل شريحة",
  gist: ["صناعة الرقائق تعتمد على سلسلة إمداد عالمية هشة أثرت أزمتها في صناعات كثيرة", "كل دولة تصنع رقائقها وحدها بسهولة", "الرقائق تستخدم في الحواسيب فقط"],
  text: `In 2021, car factories around the world stopped production. They had plenty of steel, glass, and workers. What they lacked were tiny computer chips, some costing less than a dollar. This shortage revealed how fragile the global supply chain for semiconductors really is.

Making a modern chip is one of the most complex processes humans have ever developed. The design may come from one country, the special machines from another, and the raw materials from a third. Most advanced chips are produced in a small number of factories, concentrated in East Asia. A single factory can cost more than twenty billion dollars and take years to build.

When the pandemic began, car makers cancelled their orders, expecting a long drop in demand. At the same time, people bought laptops, game consoles, and webcams for working from home. Chip makers shifted their capacity to these products. When car sales recovered faster than expected, there was simply no capacity left. A fire at one factory in Japan and a storm in the United States made things even worse.

Governments drew a clear lesson. Several major economies announced massive programs to establish chip factories on their own land, aiming to reduce their dependence on imports. Some also restricted exports of advanced chip technology to rival countries, turning trade into a question of national security.

Critics doubt that every country can become self-sufficient. The industry depends on deep cooperation; no nation can do everything alone. Companies cannot simply borrow a factory, or lend one, when demand changes.

For consumers, the effects are mostly indirect: higher prices and longer waiting times. But the episode showed that the digital world rests on very physical foundations, and that a problem in one corner of the earth can collapse supply chains everywhere.` },

{ id: "a6-12", level: 6, topic: "قصة مهنية", title: "From Teenage Hacker to Security Lead", ar: "من مخترق مراهق إلى قائد فريق أمني",
  gist: ["قصة شاب حوّل فضوله في الاختراق إلى مهنة في حماية الأنظمة", "قصة مجرم لم يتغير أبداً", "قصة لاعب كرة قدم مشهور"],
  text: `When Reem was fifteen, she spent her nights exploring how websites worked. Her family did not understand what she was doing in her room until midnight; to them, she was just a lazy teenager glued to a screen. In reality, she was teaching herself networking, reading forums, and taking part in online security competitions, where players attempt to break into practice systems built for that purpose.

One evening, she discovered a serious flaw in the website of her own school. By changing a single number in the address, she could see the grades of any student. She wondered what to do. She could tell her friends, keep the secret, or report it. She chose to report it, even though she was afraid of getting into trouble.

The head of the school was surprised, and at first not pleased. But the school's IT contractor understood the value of what she had done. He fixed the flaw, thanked her, and later offered her a summer internship. It was the first time anyone had treated her hobby as a talent rather than a problem.

Years later, Reem leads the security team of a large bank. Her daily work involves very different tasks: reviewing third-party software, training employees, and, when an alert arrives, deciding within minutes whether to kill a suspicious process or isolate a server. She speaks fluent English and travels to conferences to present her research.

She is often asked whether she sees herself as a hero. She laughs. "Not at all. I was lucky. Many curious young people end up on the wrong side of the law, not because they are bad, but because nobody shows them a legal path." Today she volunteers to teach security to teenagers. "The skills are the same," she tells them. "What matters is the permission you have and the purpose you serve."` },

{ id: "a6-13", level: 6, topic: "الأداء", title: "Fast Enough: The Science of Performance", ar: "سريع بما يكفي: علم الأداء",
  gist: ["تحسين الأداء يبدأ بالقياس ثم معالجة أبطأ جزء مثل الذاكرة المؤقتة", "يجب تحسين كل سطر في البرنامج", "الأداء لا يؤثر على المستخدمين"],
  text: `Users notice speed. Studies by large online stores have shown that even a delay of one tenth of a second can reduce sales. Yet many developers try to make programs faster in the wrong way, by guessing.

The first rule of performance work is to measure before you change anything. A profiler shows exactly where a program spends its time. The results are often surprising: the slow part is rarely where developers expected. Optimizing a function that represents one percent of the running time is wasted effort, however clever the change may be.

Once you know where the time goes, look for the largest win. In web applications, the most common cause of slowness is not the code itself but waiting: for the database, for the network, or for a remote service. A single page may make dozens of requests, each one adding latency.

Caching is the most effective tool here. When the requested data is already in the cache, it is called a cache hit, and the response is almost instant. When it is not, it is a miss, and the system must fetch it from the slower source. A well-designed cache can serve most requests without touching the database at all. Unless it is designed carefully, however, it may show outdated information, which is often worse than being slow.

Memory deserves attention as well. A program that eats more and more memory over time will eventually slow down the whole machine. Large images, unused objects, and forgotten data can quietly grow until the system starts to swap.

Finally, consider the user's point of view. Sometimes a task cannot be made faster, but it can feel faster. Showing results gradually, or a progress bar with an honest estimate, makes waiting easier. Performance is not only a number; it is an experience.` },

{ id: "a6-14", level: 6, topic: "الإدارة التقنية", title: "Choosing a Platform: A Decision Framework", ar: "اختيار منصة: إطار لاتخاذ القرار",
  gist: ["طريقة منظمة لمقارنة البدائل التقنية بالمعايير والأوزان قبل اتخاذ القرار", "يجب اختيار أحدث تقنية دائماً", "القرارات التقنية لا تحتاج تفكيراً"],
  text: `Sooner or later, every technical team must choose between several platforms: two databases, three cloud providers, or a set of frameworks. These decisions are difficult to reverse, so it is worth making them carefully rather than following the latest trend.

Start by writing down the requirements. Separate what is essential from what is merely nice to have. A requirement such as "must handle ten thousand users at the same time" is measurable; "must be modern" is not.

Next, list the realistic alternatives. Avoid comparing too many options; three or four are usually enough. For each one, collect evidence: official documentation, independent benchmarks, and, above all, the experience of teams who have used it in a similar context. Be careful with marketing material. Vendors naturally show the advantages and hide the disadvantages.

Then compare the options against your criteria. A simple table helps: list each criterion with a weight, give each option a score, and calculate the total. The numbers will not make the decision for you, but they make the reasoning visible and easier to discuss. Pay particular attention to factors that are easy to forget: the cost of training, the size of the community, the quality of support, and how difficult it would be to leave the platform later.

When two options seem similar, run a short experiment. Build the same small feature on both, using real data where possible. A few days of practical work often reveal problems that no article mentions.

Finally, record the decision and the reasons behind it. A year later, when someone asks why the team chose this platform, the document will provide the answer. Good decisions are not always the ones that turn out perfect. They are the ones that were made with the best information available at the time.` },

{ id: "a6-15", level: 6, topic: "العمل عن بعد", title: "Remote Work: What the Evidence Says", ar: "العمل عن بعد: ماذا تقول الأدلة",
  gist: ["الأدلة عن العمل عن بعد مختلطة: مزايا في التركيز والوقت وتحديات في التواصل", "العمل عن بعد فاشل في كل الحالات", "كل الشركات أعادت موظفيها للمكتب"],
  text: `Before 2020, remote work was a privilege for a minority of workers, mostly in technology. Within weeks, it became normal for millions. Years later, companies and researchers are still debating its effects. What does the evidence actually show?

On the positive side, many employees report better balance between work and personal life. Without a daily commute, which can take more than an hour each way in large cities, they gain time for family, sleep, and exercise. Some studies found that productivity stayed the same or even increased, especially for tasks that require long periods of concentration.

On the other hand, collaboration can suffer. Spontaneous conversations in the kitchen, where many good ideas come from, rarely happen on video calls. New employees, in particular, find it harder to learn from colleagues and build relationships. Some workers feel lonely, and for them the line between home and office disappears completely.

The research also shows large differences between people and jobs. Whereas an experienced developer may thrive at home, a young graduate may miss the guidance of senior staff. Results depend heavily on management: teams with clear goals and good communication tools do far better than teams that simply moved their old habits online.

Many organizations have therefore settled on hybrid models, with two or three days in the office. Even this compromise raises questions. Which days? Who decides? Should employees who never come in be paid the same as those who do?

In short, there is no single correct answer. Remote work is neither the end of the office nor a temporary trend. It is a tool that works well under certain conditions and poorly under others. The most successful companies treat it as an ongoing experiment, collecting feedback, adjusting their rules, and accepting that the best arrangement may change over time.` },

{ id: "a6-16", level: 6, topic: "النظم الموزعة", title: "When Two Servers Disagree", ar: "عندما يختلف خادمان",
  gist: ["في الأنظمة الموزعة يجب الاختيار بين الاتساق والإتاحة عند انقطاع الاتصال", "الأنظمة الموزعة لا تتعطل أبداً", "خادم واحد أفضل دائماً من عدة خوادم"],
  text: `A single server is simple: there is one copy of the data, and it is either correct or not. As soon as you add a second server, for speed or for safety, a difficult question appears. What happens when the two copies disagree?

Imagine an online shop with servers in two regions. A customer in one region buys the last item in stock. At nearly the same moment, a customer in the other region buys it too. If the two servers cannot communicate at that instant, perhaps because the link between them has failed, each one believes the item is still available. Now the shop has sold one item twice.

Engineers describe this situation with a well-known principle. When the network between servers breaks, a system must choose: either it keeps accepting requests and risks inconsistent data, or it refuses some requests until the servers can agree again. It cannot fully guarantee both. Neither option is wrong; the right choice depends on the business. A bank will usually prefer consistency, while a social network may accept that a "like" appears a few seconds late.

To manage this, distributed systems use various techniques. Some elect one server as the leader, and every change must pass through it. Others let each server accept changes and merge them later, using rules to resolve conflicts. Every change is often recorded with a timestamp or version number, so the system can determine which came last.

These problems are not merely theoretical. Clocks on different machines drift, messages arrive out of order, and servers fail in strange ways. Designing reliable systems therefore requires a certain humility. In a distributed world, you can never fully trust that the other side heard you. Good engineers assume that anything that can fail will fail, and they design for it from the first day.` },

{ id: "a6-17", level: 6, topic: "مقترح مشروع", title: "Proposal: An Automated Fraud Detection System", ar: "مقترح: نظام آلي لكشف الاحتيال",
  gist: ["مقترح رسمي لبناء نظام كشف احتيال مع الأسباب والتكلفة والمخاطر وخطة التنفيذ", "تقرير عن حادث سرقة بنك", "إعلان وظيفة في قسم الأمن"],
  text: `Purpose. This proposal recommends that the company build an automated system to detect payment fraud. We ask the executive committee to approve a six-month pilot. The final decision rests with the governing body, which is about to review next year's budget.

Background. Over the past year, losses from fraudulent transactions rose by 40 percent. Currently, every suspicious payment is checked by hand by a team of four analysts. As far as we can tell, they catch most cases, but the process is slow. Several reviews take more than two days, and many honest customers have complained that their payments were blocked without explanation. The president of the company has pointed out that this situation is damaging our reputation.

Proposed solution. We propose a system that assigns a risk score to each payment in real time. Payments with a low score proceed automatically; those with a high score are rejected or sent to an analyst. The system would operate alongside the current process during the pilot, so that we can compare both approaches before we get rid of any manual step.

Justification. Similar systems at comparable companies have reduced fraud losses by 25 to 50 percent. Even the lowest estimate would justify the investment within a year. In addition, faster decisions would satisfy customers who are currently left waiting.

Risks. The main risk is false alarms: honest customers wrongly flagged as fraudsters. To reduce this, analysts will review all rejected payments during the pilot. We also need to share data with an external party, a specialized vendor, which raises privacy questions. Legal review will be required before any contract is signed.

Next steps. If the committee approves, we will make a decision on the vendor within four weeks and deliver a presentation of the first results after three months. We should not put off this decision. Every month of delay results in further losses and leads to more frustrated customers. We are confident that the proposal can convince even the most careful reviewers, and we stand ready to answer any questions.` }
);
