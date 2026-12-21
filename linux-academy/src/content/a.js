/* T(شرح, المطلوب, تلميح, الحل, الفحص, خيارات)
   خيارات: in = إجابات المطالبات، ed = تعديل المحرر، int = يُنهى بـ Ctrl+C، gui = حدث واجهة */
const T = (e, t, h, s, c, x = {}) => ({ e, t, h, s, c, ...x });
const X = (t, s, c, x = {}) => ({ t, s, c, ...x });
const STAGES = [];

STAGES.push({
  id: 's0', n: 'أول لقاء', goal: 'تتعامل مع سطح المكتب والتيرمنال، وتخرج من أي موقف عالق', win: 'لا شيء هنا يمكن أن يضر جهازك الحقيقي. جرّب بحرية.',
  lessons: [
    { id: '0.1', t: 'سطح المكتب', min: 6, intro: 'هذا سطح مكتب شبيه بـ Ubuntu. الفكرة نفسها التي تعرفها من ويندوز: نوافذ، ومدير ملفات، وإعدادات. الشريط الجانبي (Dock) يقابل شريط المهام.',
      map: [['File Explorer', 'Files'], ['Control Panel', 'Settings'], ['Task Manager', 'System Monitor'], ['Microsoft Store', 'Software'], ['CMD / PowerShell', 'Terminal'], ['C:\\Users\\name', '/home/name']],
      tasks: [
        T('مدير الملفات أول أيقونة في الشريط الجانبي.', 'افتح برنامج الملفات <b>Files</b>.', 'أيقونة المجلد في الشريط الجانبي.', '', C => C.gui('open', /files/), { gui: ['open', 'files'] }),
        T('مجلدك الشخصي اسمه Home، وفيه مجلدات جاهزة مثل Documents وDownloads.', 'ادخل إلى مجلد <b>Documents</b>.', 'انقر مرتين على Documents، أو اختره من القائمة الجانبية داخل النافذة.', '', C => C.gui('files.cd', /Documents$/), { gui: ['files.cd', '/home/student/Documents'] }),
        T('زر New Folder ينشئ مجلداً في المكان الذي تقف فيه الآن.', 'أنشئ داخل Documents مجلداً اسمه `work`.', 'اضغط New Folder في أعلى النافذة، ثم اكتب work.', 'mkdir ~/Documents/work', C => C.n('/home/student/Documents/work')?.t === 'd'),
        T('الملفات التي يبدأ اسمها بنقطة مخفية. فيها إعدادات البرامج.', 'اعرض الملفات المخفية من زر Show hidden في نافذة الملفات.', 'الزر في شريط الأدوات أعلى النافذة.', '', C => C.gui('files.hidden', /on/), { gui: ['files.hidden', 'on'] }),
        T('الإعدادات (Settings) تشبه لوحة التحكم.', 'افتح <b>Settings</b> وغيّر خلفية سطح المكتب من قسم Background.', 'أيقونة الترس، ثم Background، ثم اختر خلفية.', '', C => C.gui('settings.wallpaper', /./), { gui: ['settings.wallpaper', '2'] }),
        T('التيرمنال هو المكان الذي ستقضي فيه معظم وقت التدريب.', 'افتح <b>Terminal</b>.', 'أيقونة الشاشة السوداء في الشريط الجانبي.', '', C => C.gui('open', /terminal/), { gui: ['open', 'terminal'] }),
      ],
      quiz: [['أين توجد ملفاتك الشخصية في لينكس؟', ['`/home/اسمك`', 'C:\\Users', '/etc', '/bin'], 0, 'كل مستخدم له مجلد داخل /home، ويُختصر بالرمز ~.'], ['ملف اسمه `.config`، ما الذي يميزه؟', ['مخفي لأن اسمه يبدأ بنقطة', 'ملف تالف', 'فيروس', 'ملف للقراءة فقط'], 0, 'النقطة في أول الاسم تعني أنه مخفي، لا أكثر.']] },
    { id: '0.2', t: 'أول محادثة مع التيرمنال', min: 6, intro: 'التيرمنال محادثة: تكتب طلباً، تضغط Enter، فيرد النظام. السطر `student@laptop:~$` يخبرك من أنت (student)، وعلى أي جهاز (laptop)، وأين تقف (~ أي مجلدك). الرمز $ يعني أنك مستخدم عادي.',
      tasks: [
        T('الأمر `whoami` يسأل: من أنا؟', 'اكتب `whoami` ثم اضغط Enter.', 'انقر داخل التيرمنال أولاً، ثم اكتب.', 'whoami', C => C.ran('whoami')),
        T('الأمر `echo` يطبع ما تكتبه بعده. الكلمات التي تأتي بعد اسم الأمر تسمى arguments.', 'اطبع كلمة `hello` باستخدام `echo`.', 'اسم الأمر، ثم مسافة، ثم الكلمة.', 'echo hello', C => C.ran('echo', /hello/i)),
        T('الخطأ في الكتابة لا يكسر شيئاً. النظام يقول فقط إنه لا يعرف هذا الأمر.', 'جرّب الخطأ عمداً: اكتب `whoamii` واقرأ الرد.', 'اكتبها بحرف i زائد.', 'whoamii', C => C.fail(127)),
        T('السهم ↑ يعيد الأوامر السابقة، فلا تحتاج إلى كتابتها مرة أخرى.', 'استخدم السهم ↑ حتى يظهر `whoami` الصحيح، ثم نفّذه.', 'اضغط ↑ أكثر من مرة. على الموبايل استخدم زر ↑ أسفل التيرمنال.', 'whoami', C => C.ran('whoami')),
        T('الأوامر تأخذ خيارات تغيّر طريقة عملها.', 'اعرض التاريخ بصيغة سنة-شهر-يوم: `date +%F`', 'المسافة قبل علامة + مهمة.', 'date +%F', C => C.ran('date', /\+%F/)),
        T('الشاشة امتلأت؟ نظّفها. الأوامر السابقة تبقى محفوظة في السجل.', 'نظّف الشاشة بالأمر `clear` ثم اعرض سجل أوامرك بالأمر `history`.', 'أمران منفصلان، كل واحد في سطر.', 'clear\nhistory', C => C.ran('clear') && C.ran('history')),
      ],
      quiz: [['ماذا تعني علامة `$` في آخر سطر الأوامر؟', ['أنك مستخدم عادي', 'أن هناك خطأ', 'أن النظام مدفوع', 'أنك المدير root'], 0, 'العلامة $ للمستخدم العادي، و # للمدير root.'], ['ظهرت لك `command not found`. ما معناها غالباً؟', ['الاسم مكتوب خطأ أو البرنامج غير مثبت', 'النظام تعطل', 'فقدت ملفاتك', 'تحتاج إلى إعادة التشغيل'], 0, 'راجع الكتابة أولاً، ثم فكر في التثبيت.']] },
    { id: '0.3', t: 'كيف تخرج من أي ورطة', min: 8, intro: 'كثير من الرهبة سببها سؤال واحد: «علقت، ماذا أفعل؟». في هذا الدرس ستعلق عدة مرات عن قصد، وتخرج في كل مرة. قاعدة الخروج: جرّب <kbd>Ctrl</kbd>+<kbd>C</kbd>، ثم <kbd>q</kbd>، ثم اكتب <code>exit</code>.',
      tasks: [
        T('أمر `sleep 100` ينتظر 100 ثانية ولا يستجيب خلالها.', 'نفّذ `sleep 100` ثم أوقفه بـ <kbd>Ctrl</kbd>+<kbd>C</kbd>.', 'اضغط Ctrl+C. على الموبايل اضغط زر ^C.', 'sleep 100', C => C.int('sleep'), { int: 1 }),
        T('أمر `ping` في لينكس لا يتوقف وحده كما في ويندوز.', 'نفّذ `ping 192.168.1.20` واتركه قليلاً، ثم أوقفه.', 'Ctrl+C مرة أخرى.', 'ping 192.168.1.20', C => C.ran('ping'), { int: 1 }),
        T('بعض الأوامر تفتح شاشة قراءة كاملة. الخروج منها بحرف واحد: `q` من quit.', 'افتح الملف `less /etc/passwd`، ثم اخرج بحرف q.', 'اكتب الأمر، ثم اضغط q وحدها.', 'less /etc/passwd', C => C.ran('less')),
        T('برنامج `top` يعرض العمليات مباشرة، ويخرج بنفس الحرف.', 'افتح `top`، تأمله، ثم اخرج منه.', 'حرف q.', 'top', C => C.ran('top')),
        T('إذا نسيت إغلاق علامة تنصيص، ينتظرك النظام بعلامة `>`. لا شيء معطل، هو يظن أنك لم تكمل.', 'اكتب <code>echo "hello</code> بدون إغلاق التنصيص. ستظهر علامة > فاكتب <code>"</code> ثم Enter.', 'في السطر الذي يبدأ بـ > اكتب علامة تنصيص واحدة واضغط Enter.', 'echo "hello\n"', C => C.ran('echo', /hello\n/)),
        T('أمر `cat` بدون اسم ملف ينتظر منك الكتابة. <kbd>Ctrl</kbd>+<kbd>D</kbd> تعني «انتهيت من الإدخال».', 'نفّذ `cat` وحده، ثم اخرج منه بـ Ctrl+D أو Ctrl+C.', 'اكتب cat ثم Enter، ثم Ctrl+D.', 'cat', C => C.any('cat'), { in: [null] }),
      ],
      quiz: [['أمر يعمل ولا يتوقف. ما أول شيء تجربه؟', ['Ctrl+C', 'إغلاق الجهاز', 'Ctrl+Alt+Del', 'فصل الكهرباء'], 0, 'Ctrl+C يرسل إشارة توقف للأمر الحالي فقط.'], ['دخلت شاشة `less` أو `man`. كيف تخرج؟', ['q', 'Esc', 'exit', 'x'], 0, 'q من quit.'], ['ظهر سطر يبدأ بـ `>` فقط. ما السبب؟', ['الأمر ناقص، مثل علامة تنصيص غير مغلقة', 'النظام يطلب كلمة السر', 'التيرمنال تعطل', 'صلاحيات ناقصة'], 0, 'أكمل السطر أو ألغه بـ Ctrl+C.']] },
    { id: '0.4', t: 'النظام يساعدك', min: 6, intro: 'لا أحد يحفظ كل الأوامر. المهم أن تعرف أين تبحث، والمساعدة موجودة داخل النظام حتى بدون إنترنت.',
      tasks: [
        T('الأمر `man` من manual، أي الدليل. اكتب بعده اسم أي أمر.', 'افتح دليل الأمر `ls`، ثم اخرج.', 'man ثم اسم الأمر. الخروج بحرف q.', 'man ls', C => C.ran('man', /^ls$/)),
        T('معظم الأوامر تقبل `--help` لعرض ملخص سريع.', 'اعرض مساعدة الأمر `cp` باستخدام `--help`.', 'شرطتان قبل help.', 'cp --help', C => C.ran('cp', /--help/)),
        T('`whatis` يعطيك وصفاً في سطر واحد.', 'اسأل ما وظيفة `grep` باستخدام `whatis`.', 'whatis ثم grep.', 'whatis grep', C => C.ran('whatis', /grep/)),
        T('مفتاح <kbd>Tab</kbd> يكمل الأسماء بدلاً منك، ويمنع أخطاء الكتابة. إذا كان هناك أكثر من احتمال، سيعرضها لك.', 'اكتب `cat /etc/hostn` ثم اضغط Tab ليكتمل الاسم، ثم Enter.', 'يجب أن يصبح الأمر cat /etc/hostname.', 'cat /etc/hostname', C => C.ran('cat', /\/etc\/hostname/)),
        T('`which` يخبرك أين يوجد البرنامج، وهل هو مثبت أصلاً.', 'اعرف مكان برنامج `ls` باستخدام `which`.', 'which ثم ls.', 'which ls', C => C.ran('which', /ls/)),
      ],
      quiz: [['نسيت خيارات أمر `tar`. ما أسرع مصدر داخل الجهاز؟', ['man tar أو tar --help', 'إعادة تثبيت tar', 'sudo tar', 'cat tar'], 0, 'الدليل موجود داخل النظام حتى بدون إنترنت.'], ['ما فائدة مفتاح Tab الأهم؟', ['يكمل الأسماء ويقلل الأخطاء', 'يحذف السطر', 'ينفذ الأمر', 'يفتح نافذة'], 0, 'إذا لم يكتمل الاسم، فغالباً الاسم أو المسار خطأ.']] },
  ],
  exam: {
    q: [['أمر `ping` يعمل منذ دقيقة وتريد إيقافه', ['Ctrl+C', 'q', 'Tab', 'Ctrl+D'], 0, 'Ctrl+C يوقف الأمر الجاري.'], ['ما معنى `~`؟', ['مجلدك الشخصي', 'جذر النظام', 'المجلد السابق', 'سلة المهملات'], 0, '~ اختصار لمجلد المستخدم.'], ['سطر الأوامر `root@web01:/etc#` يعني أنك', ['المدير root على جهاز web01 داخل /etc', 'مستخدم عادي على جهاز root', 'في مجلدك الشخصي', 'غير متصل'], 0, 'الشكل: مستخدم@جهاز:المكان ثم # للمدير.'], ['كيف تعيد آخر أمر كتبته دون كتابته؟', ['السهم ↑', 'Ctrl+C', 'Esc', 'F5'], 0, 'السهم لأعلى يتنقل في السجل.']],
    tasks: [X('اعرض اسم المستخدم الحالي', 'whoami', C => C.ran('whoami') || C.ran('id')), X('شغّل `sleep 300` ثم أوقفه قبل أن ينتهي', 'sleep 300', C => C.int('sleep'), { int: 1 }), X('افتح دليل الأمر `mkdir` واخرج منه', 'man mkdir', C => C.ran('man', /mkdir/)), X('اطبع الجملة `I am ready` في التيرمنال', 'echo I am ready', C => C.ran('echo', /I am ready/i))],
  },
});

STAGES.push({
  id: 's1', n: 'التنقل', goal: 'تعرف أين تقف، وتتحرك في شجرة الملفات بثقة', win: 'أوامر هذه المرحلة للقراءة والحركة فقط، ولا تغيّر شيئاً في النظام.',
  lessons: [
    { id: '1.1', t: 'أين أنا؟ وماذا حولي؟', min: 6, intro: 'ثلاثة أوامر تكفي للتجول: `pwd` أين أنا، و`ls` ماذا هنا، و`cd` انتقل.',
      map: [['cd', 'pwd'], ['dir', 'ls'], ['cd folder', 'cd folder'], ['cd ..', 'cd ..']],
      tasks: [
        T('`pwd` من print working directory.', 'اعرف مكانك الحالي.', 'ثلاثة حروف: pwd', 'pwd', C => C.ran('pwd')),
        T('المجلدات تظهر باللون الأزرق.', 'اعرض محتويات المكان الذي تقف فيه.', 'ls', 'ls', C => C.ran('ls')),
        T('لاحظ كيف يتغير سطر الأوامر بعد الانتقال.', 'ادخل إلى `Documents`.', 'cd ثم اسم المجلد. الحرف D كبير، ولينكس يفرّق بين الحروف الكبيرة والصغيرة.', 'cd Documents', C => C.cwd() === '/home/student/Documents'),
        T('النقطتان `..` تعنيان المجلد الأعلى.', 'ادخل إلى `reports`، ثم ارجع خطوة واحدة إلى Documents.', 'cd reports ثم cd ..', 'cd reports\ncd ..', C => C.ran('cd', /reports/) && C.ran('cd', /^\.\.\/?$/) && C.cwd() === '/home/student/Documents'),
        T('`cd` وحدها ترجعك إلى مجلدك من أي مكان. هذا مخرجك إذا تهت.', 'ارجع إلى مجلدك الشخصي بأمر من حرفين.', 'cd فقط.', 'cd', C => C.cwd() === '/home/student'),
        T('`cd -` ترجعك إلى المكان السابق، مثل زر Back.', 'اذهب إلى `/var/log` ثم ارجع بـ `cd -`.', 'cd /var/log ثم cd -', 'cd /var/log\ncd -', C => C.ran('cd', /\/var\/log/) && C.ran('cd', /^-$/)),
      ],
      quiz: [['تهت في النظام وتريد العودة إلى مجلدك. ماذا تكتب؟', ['cd', 'pwd', 'ls ~', 'home'], 0, 'cd وحدها تعيدك إلى مجلدك.'], ['`cd documents` أعطت No such file رغم وجود Documents. لماذا؟', ['لينكس يفرّق بين الحروف الكبيرة والصغيرة', 'المجلد محمي', 'المجلد فارغ', 'يجب استخدام sudo'], 0, 'documents و Documents اسمان مختلفان.']] },
    { id: '1.2', t: 'المسار الكامل والمسار النسبي', min: 7, intro: 'المسار الذي يبدأ بـ `/` كامل، ويعمل من أي مكان. والمسار الذي لا يبدأ بها نسبي، ويُحسب من مكانك الحالي. الخلط بينهما سبب شائع لرسالة No such file.',
      tasks: [
        T('المسار الكامل لا يهتم بمكانك.', 'من مكانك، انتقل مباشرة إلى `/etc/ssh` بمسار كامل.', 'cd /etc/ssh', 'cd /etc/ssh', C => C.cwd() === '/etc/ssh'),
        T('`~` اختصار لمجلدك داخل أي مسار.', 'اعرض محتوى `Downloads` دون أن تنتقل إليه، باستخدام `~`.', 'ls ~/Downloads', 'ls ~/Downloads', C => C.ran('ls', /\/home\/student\/Downloads/) && C.cwd() !== '/home/student/Downloads'),
        T('يمكنك جمع `..` أكثر من مرة: `../..` ترفعك مستويين.', 'اصعد من `/etc/ssh` إلى الجذر `/` بأمر واحد نسبي.', 'مستويان: cd ../..', 'cd ../..', C => C.cwd() === '/' && C.ran('cd', /\.\./)),
        T('الجذر `/` هو أعلى نقطة. لا توجد أقراص C و D، بل شجرة واحدة.', 'اعرض محتويات الجذر.', 'أنت فيه الآن: ls', 'ls', C => (C.ran('ls') && C.cwd() === '/') || C.ran('ls', /^\/$/)),
        T('المسار النسبي ينطلق من مكانك.', 'أنت في `/`. ادخل إلى `home/student/Documents/reports` بمسار نسبي (بدون / في البداية). استعن بـ Tab.', 'cd home/student/Documents/reports', 'cd home/student/Documents/reports', C => C.cwd() === '/home/student/Documents/reports' && !C.ran('cd', /^\//)),
      ],
      quiz: [['أي هذه المسارات يعمل من أي مكان؟', ['/var/log/syslog', 'log/syslog', '../syslog', './syslog'], 0, 'لأنه يبدأ بـ / فهو كامل.'], ['أنت في `/var/log`. إلى أين تأخذك `cd ../www`؟', ['/var/www', '/www', '/var/log/www', '/home/www'], 0, '.. ترفعك إلى /var ثم تدخل www.']] },
    { id: '1.3', t: 'خريطة النظام والملفات المخفية', min: 8, intro: 'أجهزة لينكس تتشارك الخريطة نفسها تقريباً. احفظ هذه الأماكن وستعرف أين تبحث في أي جهاز.',
      map: [['Program Files', '/usr/bin'], ['Registry / ProgramData', '/etc'], ['Event Viewer', '/var/log'], ['C:\\Users', '/home'], ['Temp', '/tmp'], ['Administrator', '/root']],
      tasks: [
        T('`ls -l` تعرض التفاصيل: الصلاحيات، المالك، الحجم، والتاريخ.', 'اعرض محتويات `/etc` بالتفاصيل.', 'ls -l /etc', 'ls -l /etc', C => C.ran('ls', /-\w*l.*\/etc|\/etc.*-\w*l/)),
        T('`-a` من all: تعرض المخفي أيضاً.', 'اعرض كل ملفات مجلدك الشخصي بما فيها المخفية.', 'ls -a ~', 'ls -a ~', C => C.out(/\.bashrc/) && C.ran('ls')),
        T('الخيارات تُجمع في شرطة واحدة: `-lh` تعرض الحجم بصيغة مقروءة (K و M).', 'اعرض ملفات `~/Downloads` بالتفاصيل وأحجام مقروءة.', 'ls -lh ~/Downloads', 'ls -lh ~/Downloads', C => C.ran('ls', /-\w*h/) && C.out(/invoice\.pdf/)),
        T('ملف `/etc/os-release` يخبرك بالتوزيعة. ابدأ به على أي جهاز لا تعرفه.', 'اعرض محتواه بالأمر `cat`.', 'cat /etc/os-release', 'cat /etc/os-release', C => C.ran('cat', /os-release/)),
        T('السجلات تعيش في مكان واحد.', 'انتقل إلى مجلد السجلات واعرض محتوياته.', 'cd /var/log ثم ls', 'cd /var/log\nls', C => (C.cwd() === '/var/log' && C.ran('ls')) || C.ran('ls', /\/var\/log/)),
        T('ليس كل مكان مفتوحاً لك، وهذا طبيعي ومفيد.', 'حاول الدخول إلى `/root` واقرأ الرد.', 'cd /root. الرفض هو النتيجة المطلوبة.', 'cd /root', C => C.out(/Permission denied/)),
      ],
      quiz: [['أين تبحث عن ملف إعدادات خدمة مثل SSH؟', ['/etc', '/home', '/tmp', '/usr/bin'], 0, 'الإعدادات في /etc.'], ['خدمة تعطلت وتريد السجل. أين؟', ['/var/log', '/etc/log', '/bin', '/root'], 0, 'السجلات في /var/log.'], ['أي خيار يعرض الملفات المخفية؟', ['-a', '-h', '-l', '-r'], 0, 'a من all.']] },
  ],
  exam: {
    q: [['أنت في `/home/student`. ما نتيجة `cd ../../etc`؟', ['/etc', '/home/etc', '/home/student/etc', 'خطأ'], 0, 'مستويان للأعلى يصلان إلى / ثم etc.'], ['ما الفرق بين `/` و `/root`؟', ['/ أعلى الشجرة، و /root مجلد المدير', 'لا فرق', '/root أعلى الشجرة', '/ مجلد المدير'], 0, 'كلاهما يسمى root بالكلام، لكنهما مختلفان.'], ['أين تُحفظ إعدادات النظام؟', ['/etc', '/var', '/opt', '/tmp'], 0, '/etc للإعدادات.'], ['ماذا تعرض `ls -lh`؟', ['تفاصيل مع أحجام مقروءة', 'المخفي فقط', 'المساعدة', 'السجلات'], 0, 'l للتفاصيل و h لـ human-readable.']],
    tasks: [X('انتقل إلى `/etc/apt` بمسار كامل', 'cd /etc/apt', C => C.sawCwd('/etc/apt')), X('ارجع إلى مجلدك الشخصي', 'cd', C => C.sawCwd('/etc/apt') && C.sawCwdAfter('/etc/apt', '/home/student')), X('اعرض كل ملفات مجلدك الشخصي بما فيها المخفية', 'ls -la', C => C.out(/\.bashrc/)), X('اعرض اسم التوزيعة وإصدارها من ملفها في `/etc`', 'cat /etc/os-release', C => C.out(/PRETTY_NAME/) || C.ran('hostnamectl'))],
  },
});

STAGES.push({
  id: 's2', n: 'إدارة الملفات', goal: 'تنشئ وتنسخ وتنقل وتحذف بأمان، وتعدّل الملفات من التيرمنال', win: 'الحذف من التيرمنال نهائي، لذلك ستتعلم عادات تحميك منه.',
  lessons: [
    { id: '2.1', t: 'إنشاء ونسخ', min: 7, intro: 'عادة العمل: أنشئ مكاناً منظماً، وانسخ قبل أن تعدّل.', map: [['mkdir', 'mkdir'], ['copy', 'cp'], ['xcopy /s', 'cp -r'], ['type nul > file', 'touch file']],
      tasks: [
        T('`mkdir` تنشئ مجلداً.', 'أنشئ في مجلدك مجلداً اسمه `project`.', 'mkdir project', 'mkdir project', C => C.n('/home/student/project')),
        T('`-p` تنشئ السلسلة كاملة دفعة واحدة.', 'أنشئ `project/docs/2026` بأمر واحد.', 'mkdir -p project/docs/2026', 'mkdir -p project/docs/2026', C => C.n('/home/student/project/docs/2026')),
        T('`touch` تنشئ ملفاً فارغاً، أو تحدّث تاريخه إن كان موجوداً.', 'أنشئ ملفاً فارغاً `project/readme.txt`.', 'touch project/readme.txt', 'touch project/readme.txt', C => C.n('/home/student/project/readme.txt')),
        T('الترتيب دائماً: `cp المصدر الوجهة`.', 'انسخ `Documents/notes.txt` إلى مجلد `project`.', 'cp Documents/notes.txt project/', 'cp Documents/notes.txt project/', C => C.n('/home/student/project/notes.txt') && C.n('/home/student/Documents/notes.txt')),
        T('عادة مهمة: نسخة احتياطية باسم `.bak` قبل أي تعديل.', 'انسخ `project/notes.txt` إلى `project/notes.txt.bak`.', 'cp project/notes.txt project/notes.txt.bak', 'cp project/notes.txt project/notes.txt.bak', C => C.n('/home/student/project/notes.txt.bak')),
        T('المجلدات تحتاج إلى `-r` من recursive، وإلا سيرفض الأمر.', 'انسخ مجلد `Documents/reports` كاملاً إلى داخل `project`.', 'cp -r Documents/reports project/', 'cp -r Documents/reports project/', C => C.n('/home/student/project/reports/march.txt')),
      ],
      quiz: [['`cp folder backup` أعطت omitting directory. ما الناقص؟', ['-r', '-p', 'sudo', '-f'], 0, 'نسخ المجلدات يحتاج إلى -r.'], ['قبل تعديل ملف إعدادات مهم، ماذا تفعل؟', ['cp file file.bak', 'rm file', 'chmod 777 file', 'touch file'], 0, 'نسخة احتياطية تجعل التراجع سهلاً.']] },
    { id: '2.2', t: 'نقل وحذف بأمان', min: 8, intro: 'لا توجد سلة مهملات في التيرمنال، و`rm` تحذف نهائياً. قاعدة الأمان: نفّذ `ls` بنفس المسار أولاً، وتأكد من القائمة، ثم استبدل ls بـ rm.', map: [['move', 'mv'], ['ren', 'mv'], ['del', 'rm'], ['rmdir /s', 'rm -r']],
      setup: L => { L.file('/home/student/old/a.log', 'x\n'); L.file('/home/student/old/b.log', 'y\n'); L.file('/home/student/draft.txt', 'draft\n'); L.dir('/home/student/empty', 'student'); },
      tasks: [
        T('`mv` تنقل، وتعيد التسمية أيضاً. نفس الأمر للعمليتين.', 'غيّر اسم `draft.txt` إلى `final.txt`.', 'mv draft.txt final.txt', 'mv draft.txt final.txt', C => C.n('/home/student/final.txt') && !C.n('/home/student/draft.txt')),
        T('إذا كانت الوجهة مجلداً، يتم النقل إلى داخله.', 'انقل `final.txt` إلى `Documents`.', 'mv final.txt Documents/', 'mv final.txt Documents/', C => C.n('/home/student/Documents/final.txt')),
        T('`rm -i` تسألك قبل كل حذف. مناسبة عندما لا تكون متأكداً.', 'احذف `old/a.log` باستخدام `-i` ووافق بحرف y.', 'rm -i old/a.log ثم y', 'rm -i old/a.log', C => !C.n('/home/student/old/a.log') && C.ran('rm', /-i/), { in: ['y'] }),
        T('`rmdir` تحذف المجلد الفارغ فقط، فهي آمنة.', 'احذف المجلد الفارغ `empty` باستخدام `rmdir`.', 'rmdir empty', 'rmdir empty', C => !C.n('/home/student/empty')),
        T('طبّق قاعدة الأمان: انظر أولاً.', 'اعرض محتوى `old` بـ ls، ثم احذف المجلد كاملاً بـ `rm -r`.', 'ls old ثم rm -r old', 'ls old\nrm -r old', C => C.ran('ls', /old/) && !C.n('/home/student/old')),
        T('النظام يحميك من أخطر أمر. جرّبه هنا مرة واحدة لتطمئن.', 'نفّذ `rm -rf /` في هذا المحاكي واقرأ الرد. (لا تجرّبه على جهاز حقيقي)', 'سيرفض الأمر، وهذا هو المطلوب.', 'rm -rf /', C => C.out(/dangerous to operate/)),
      ],
      quiz: [['كيف تعيد تسمية ملف؟', ['mv old new', 'rename old', 'cp old new', 'touch new'], 0, 'mv للنقل ولإعادة التسمية.'], ['حذفت ملفاً بـ rm. أين تجده؟', ['لا تعتمد إلا على نسخة احتياطية', 'سلة المهملات', '/tmp', '/var/trash'], 0, 'لذلك ننسخ احتياطياً وننظر قبل الحذف.'], ['ما أأمن خطوة قبل `rm *.log`؟', ['ls *.log', 'sudo rm *.log', 'clear', 'cd /'], 0, 'سترى بالضبط ما سيُحذف.']] },
    { id: '2.3', t: 'التعامل مع مجموعة ملفات', min: 7, intro: 'النجمة `*` تعني أي شيء، و`?` تعني حرفاً واحداً. الشِل (البرنامج الذي يقرأ أوامرك) يستبدلها بالأسماء قبل تشغيل الأمر.',
      setup: L => { const h = '/home/student/inbox'; for (const f of ['photo1.jpg', 'photo2.jpg', 'photo10.jpg', 'log-jan.txt', 'log-feb.txt', 'plan.pdf', 'my report.txt']) L.file(`${h}/${f}`, f + '\n'); L.w.start = h; },
      tasks: [
        T('`*.jpg` تعني كل ما ينتهي بـ .jpg.', 'اعرض ملفات الصور فقط.', 'ls *.jpg', 'ls *.jpg', C => C.ran('ls', /photo10\.jpg/) && !C.last('ls').s.includes('plan')),
        T('`?` حرف واحد فقط، لذلك لن تطابق photo10.', 'اعرض `photo1.jpg` و`photo2.jpg` فقط باستخدام `?`.', 'ls photo?.jpg', 'ls photo?.jpg', C => C.ran('ls', /photo2\.jpg/) && !C.last('ls').s.includes('photo10')),
        T('الأقواس المعقوفة تولّد أسماء متعددة.', 'أنشئ ثلاثة مجلدات بأمر واحد: `mkdir {images,logs,docs}`', 'بدون مسافات داخل الأقواس.', 'mkdir {images,logs,docs}', C => ['images', 'logs', 'docs'].every(d => C.n('/home/student/inbox/' + d))),
        T('الآن نظّم المجلد.', 'انقل كل صور jpg إلى `images`، وكل ملفات `log-` إلى `logs`.', 'mv *.jpg images/ ثم mv log-* logs/', 'mv *.jpg images/\nmv log-* logs/', C => C.n('/home/student/inbox/images/photo10.jpg') && C.n('/home/student/inbox/logs/log-jan.txt') && !C.n('/home/student/inbox/photo1.jpg')),
        T('المسافة تفصل بين الكلمات، فالاسم الذي فيه مسافة يحتاج إلى علامات تنصيص.', 'انقل الملف `my report.txt` إلى `docs` باسم `my-report.txt`.', 'mv "my report.txt" docs/my-report.txt', 'mv "my report.txt" docs/my-report.txt', C => C.n('/home/student/inbox/docs/my-report.txt') && !C.n('/home/student/inbox/my report.txt')),
      ],
      quiz: [['ماذا يحذف `rm *.tmp`؟', ['كل ملف ينتهي بـ .tmp في المجلد الحالي', 'كل الملفات في النظام', 'ملفاً اسمه *.tmp فقط', 'لا شيء'], 0, 'النجمة تتوسع إلى الأسماء المطابقة هنا فقط.'], ['ما خطورة المسافة في `rm -r logs *`؟', ['تحذف logs وكل شيء آخر', 'لا خطورة', 'تعطي خطأ', 'تحذف logs فقط'], 0, 'المسافة جعلت * وحدها هدفاً. لذلك جرّب ls أولاً.']] },
    { id: '2.4', t: 'تعديل الملفات: nano والخروج من vim', min: 9, intro: '`nano` محرر بسيط يعمل داخل التيرمنال، وأوامره مكتوبة في أسفله: `^O` تعني Ctrl+O. أما `vim` فقد يفتح لك فجأة، ويكفيك الآن أن تعرف كيف تخرج منه.', map: [['Notepad', 'nano']],
      setup: L => L.file('/home/student/app.conf', 'port=8080\ndebug=true\nname=demo\n'),
      tasks: [
        T('في nano: اكتب، ثم `Ctrl+O` ثم Enter للحفظ، ثم `Ctrl+X` للخروج. يمكنك أيضاً الضغط على الأزرار أسفله.', 'أنشئ بـ nano ملفاً اسمه `hello.txt` واكتب فيه أي جملة واحفظه.', 'nano hello.txt، ثم اكتب، ثم Ctrl+O، ثم Enter، ثم Ctrl+X.', 'nano hello.txt', C => C.t('/home/student/hello.txt')?.trim(), { ed: () => 'my first file\n' }),
        T('نسخة احتياطية قبل التعديل، كما اتفقنا.', 'انسخ `app.conf` إلى `app.conf.bak`.', 'cp app.conf app.conf.bak', 'cp app.conf app.conf.bak', C => C.n('/home/student/app.conf.bak')),
        T('تعديل إعداد حقيقي.', 'افتح `app.conf` وغيّر `debug=true` إلى `debug=false` واحفظ.', 'nano app.conf', 'nano app.conf', C => /^debug=false$/m.test(C.t('/home/student/app.conf') || ''), { ed: s => s.replace('true', 'false') }),
        T('`diff` تعرض الفرق بين ملفين. تأكد من تعديلك بها.', 'قارن `app.conf.bak` مع `app.conf`.', 'diff app.conf.bak app.conf', 'diff app.conf.bak app.conf', C => C.any('diff')),
        T('في vim: اضغط <kbd>Esc</kbd> ثم اكتب `:q!` ثم Enter للخروج بدون حفظ.', 'افتح `vim app.conf` ثم اخرج بدون حفظ.', 'Esc ثم :q! ثم Enter', 'vim app.conf', C => C.ran('vim')),
        T('للكتابة في vim: اضغط `i`، اكتب، ثم Esc، ثم `:wq` للحفظ والخروج.', 'افتح `vim note.txt`، اكتب أي كلمة، واحفظ واخرج.', 'i ثم الكتابة ثم Esc ثم :wq ثم Enter', 'vim note.txt', C => C.t('/home/student/note.txt')?.trim(), { ed: () => 'vim works\n' }),
      ],
      quiz: [['فتح لك النظام vim فجأة. كيف تخرج بدون حفظ؟', ['Esc ثم :q!', 'Ctrl+X', 'q', 'exit'], 0, 'Esc أولاً لتعود إلى وضع الأوامر.'], ['ماذا تعني `^X` أسفل nano؟', ['Ctrl+X', 'Shift+X', 'Alt+X', 'السهم لأعلى ثم X'], 0, '^ ترمز إلى Ctrl.']] },
  ],
  exam: {
    q: [['أي أمر ينشئ `a/b/c` كاملة؟', ['mkdir -p a/b/c', 'mkdir a/b/c', 'touch a/b/c', 'cd a/b/c'], 0, '-p تنشئ الآباء الناقصة.'], ['`rm folder` أعطت Is a directory. ماذا تستخدم؟', ['rm -r folder', 'rm -i folder', 'mv folder', 'del folder'], 0, 'المجلدات تحتاج إلى -r.'], ['ما الذي تطابقه `file?.txt`؟', ['file1.txt', 'file10.txt', 'file.txt', 'كلها'], 0, '? حرف واحد بالضبط.'], ['كيف تحفظ وتخرج في vim؟', [':wq', ':q!', 'Ctrl+S', ':exit!'], 0, 'w للكتابة و q للخروج.'], ['ما ترتيب معاملات cp و mv؟', ['المصدر ثم الوجهة', 'الوجهة ثم المصدر', 'لا يهم', 'الوجهة فقط'], 0, 'من … إلى ….']],
    setup: L => { const h = '/home/student/desk'; for (const f of ['a.tmp', 'b.tmp', 'keep.txt', 'site.conf']) L.file(`${h}/${f}`, f === 'site.conf' ? 'mode=test\n' : f + '\n'); L.w.start = h; },
    tasks: [X('أنشئ المجلدات `archive/2026/december` بأمر واحد', 'mkdir -p archive/2026/december', C => C.n('/home/student/desk/archive/2026/december')), X('انسخ `site.conf` إلى `site.conf.bak` قبل تعديله', 'cp site.conf site.conf.bak', C => /mode=test/.test(C.t('/home/student/desk/site.conf.bak') || '')), X('غيّر `mode=test` إلى `mode=live` داخل `site.conf`', 'nano site.conf', C => /mode=live/.test(C.t('/home/student/desk/site.conf') || ''), { ed: s => s.replace('test', 'live') }), X('احذف كل ملفات `.tmp` وأبقِ `keep.txt`', 'rm *.tmp', C => !C.n('/home/student/desk/a.tmp') && !C.n('/home/student/desk/b.tmp') && C.n('/home/student/desk/keep.txt'))],
  },
});

STAGES.push({
  id: 's3', n: 'القراءة والبحث', goal: 'تجد أي معلومة داخل أي ملف بسرعة', win: 'هذه المهارة تنقلك من «أعرف أوامر» إلى «أحل مشاكل».',
  setup: L => {
    const s = [], u = ['ali', 'sara', 'omar', 'ali', 'mona', 'ali', 'sara']; for (let i = 0; i < 60; i++) s.push(`2026-12-${String(1 + Math.floor(i / 6)).padStart(2, '0')} 0${8 + i % 2}:${String(i).padStart(2, '0')} ${i % 9 === 4 ? 'ERROR' : i % 5 === 3 ? 'WARNING' : 'INFO'} user=${u[i % 7]} ${i % 9 === 4 ? 'connection to database failed' : i % 5 === 3 ? 'slow response' : 'login ok'}`); L.file('/home/student/logs/app.log', s.join('\n') + '\n');
    L.file('/home/student/logs/staff.csv', 'name,department,city,salary\nali,IT,Riyadh,9000\nsara,HR,Cairo,7500\nomar,IT,Amman,8200\nmona,Finance,Cairo,9800\nzaid,IT,Riyadh,7000\n'); L.w.start = '/home/student/logs';
  },
  lessons: [
    { id: '3.1', t: 'قراءة الملفات', min: 6, intro: 'اختر الأداة حسب حجم الملف: `cat` للقصير، و`less` للطويل، و`tail` لآخر ما حدث.', tasks: [
      T('`wc -l` تعدّ الأسطر، فتعرف حجم الملف قبل أن تفتحه.', 'كم سطراً في `app.log`؟', 'wc -l app.log', 'wc -l app.log', C => C.ran('wc', /app\.log/)),
      T('`head` تعرض البداية.', 'اعرض أول 5 أسطر من `app.log`.', 'head -n 5 app.log', 'head -n 5 app.log', C => C.ran('head', /5.*app|app.*5/)),
      T('آخر الأسطر هي الأحدث في السجلات، لذلك ستستخدم `tail` كثيراً.', 'اعرض آخر 3 أسطر من `app.log`.', 'tail -n 3 app.log', 'tail -n 3 app.log', C => C.ran('tail', /3.*app|app.*3/)),
      T('داخل `less`: الأسهم للحركة، و`/كلمة` للبحث، و`n` للنتيجة التالية، و`q` للخروج.', 'افتح `app.log` بـ less، ابحث عن ERROR، ثم اخرج.', 'less app.log ثم اكتب /ERROR ثم Enter ثم q', 'less app.log', C => C.ran('less', /app\.log/)),
      T('`tail -f` تتابع الملف مباشرة وهو يكبر. تتركها مفتوحة أثناء حل المشاكل.', 'تابع `app.log` بـ `tail -f` ثم أوقفها.', 'tail -f app.log ثم Ctrl+C', 'tail -f app.log', C => C.int('tail'), { int: 1 })],
      quiz: [['ملف سجل فيه مليون سطر وتريد آخر ما حدث', ['tail', 'cat', 'head', 'nano'], 0, 'الأحدث في النهاية.'], ['كيف تراقب السجل لحظة بلحظة؟', ['tail -f', 'cat -f', 'less -l', 'head -f'], 0, 'f من follow.']] },
    { id: '3.2', t: 'البحث داخل الملفات: grep', min: 8, intro: '`grep` يعرض الأسطر التي فيها الكلمة التي تبحث عنها. ستستخدمه يومياً.', map: [['findstr', 'grep'], ['Ctrl+F', 'less ثم /']], tasks: [
      T('الشكل: `grep كلمة ملف`.', 'اعرض أسطر `ERROR` من `app.log`.', 'grep ERROR app.log', 'grep ERROR app.log', C => C.ran('grep', /ERROR.*app\.log/)),
      T('`-c` تعطي العدد فقط.', 'كم سطراً فيه ERROR؟ استخدم `-c`.', 'grep -c ERROR app.log', 'grep -c ERROR app.log', C => C.ran('grep', /-\w*c/)),
      T('`-i` تتجاهل حالة الحروف.', 'ابحث عن `warning` بحروف صغيرة بحيث تجد WARNING.', 'grep -i warning app.log', 'grep -i warning app.log', C => C.ran('grep', /-\w*i/) && C.out(/WARNING/)),
      T('`-v` تعكس البحث: كل ما لا يحتوي على الكلمة.', 'اعرض الأسطر التي ليست INFO.', 'grep -v INFO app.log', 'grep -v INFO app.log', C => C.ran('grep', /-\w*v.*INFO/)),
      T('`-r` تبحث في مجلد كامل، و`-n` تعرض رقم السطر.', 'أين كُتبت كلمة `student` داخل `/etc`؟ استخدم `-rn`. قد ترى Permission denied لبعض الملفات، وهذا طبيعي.', 'grep -rn student /etc', 'grep -rn student /etc', C => C.any('grep', /-\w*r.*student.*\/etc/)),
      T('السياق مهم: `-A 2` تعرض سطرين بعد كل نتيجة.', 'اعرض كل ERROR مع سطر واحد بعده.', 'grep -A 1 ERROR app.log', 'grep -A 1 ERROR app.log', C => C.ran('grep', /-A ?1|-C ?1/))],
      quiz: [['تريد البحث في كل ملفات `/etc/nginx`', ['grep -r', 'grep -v', 'grep -c', 'grep -i'], 0, 'r من recursive.'], ['ماذا تعرض `grep -v "^#" file`؟', ['الأسطر التي لا تبدأ بـ #', 'التعليقات فقط', 'عدد الأسطر', 'أول سطر'], 0, 'مفيدة لقراءة الإعدادات بدون تعليقات.']] },
    { id: '3.3', t: 'الأنابيب وإعادة التوجيه', min: 10, intro: 'الرمز `|` يمرر ناتج أمر إلى أمر آخر. و`>` يكتب الناتج في ملف. بهذا تركّب أوامر صغيرة لتجيب عن أسئلة كبيرة.', tasks: [
      T('اقرأها هكذا: خذ أسطر ERROR، ثم عدّها.', 'عدّ أسطر ERROR باستخدام `grep` و`|` و`wc -l`.', 'grep ERROR app.log | wc -l', 'grep ERROR app.log | wc -l', C => C.line(/grep.*\|\s*wc/) && C.out(/^\s*7\s*$/m)),
      T('`>` تكتب في ملف، وتمسح محتواه القديم.', 'احفظ أسطر ERROR في ملف `errors.txt`.', 'grep ERROR app.log > errors.txt', 'grep ERROR app.log > errors.txt', C => lines(C.t('/home/student/logs/errors.txt') || '').length === 7),
      T('`>>` تضيف إلى النهاية ولا تمسح. الفرق بينهما حرف واحد قد يضيّع ملفاً.', 'أضف السطر `checked` إلى نهاية `errors.txt` دون مسحه.', 'echo checked >> errors.txt', 'echo checked >> errors.txt', C => { const t = C.t('/home/student/logs/errors.txt') || ''; return /ERROR/.test(t) && /checked/.test(t); }),
      T('`cut` تقطع عموداً: `-d,` الفاصل فاصلة، و`-f2` العمود الثاني.', 'اعرض عمود الأقسام (الثاني) من `staff.csv`.', 'cut -d, -f2 staff.csv', 'cut -d, -f2 staff.csv', C => C.out(/^Finance$/m)),
      T('`sort` ترتب، و`uniq -c` تعدّ المكرر المتجاور. تركيبة ستحتاجها كثيراً.', 'كم موظفاً في كل قسم؟ `cut -d, -f2 staff.csv | sort | uniq -c`', 'اكتبها كما هي.', 'cut -d, -f2 staff.csv | sort | uniq -c', C => C.out(/3 IT/)),
      T('`awk` تأخذ العمود رقم كذا عندما يكون الفاصل مسافات.', 'اعرض العمود الرابع (user=...) من `app.log` ثم رتّبه وعدّه، من الأكثر إلى الأقل.', "awk '{print $4}' app.log | sort | uniq -c | sort -rn", "awk '{print $4}' app.log | sort | uniq -c | sort -rn", C => C.line(/sort\s+-\w*[rn]/) && C.out(/\d+ user=ali/))],
      quiz: [['ما الفرق بين `>` و `>>`؟', ['الأولى تستبدل، والثانية تضيف', 'الأولى تضيف، والثانية تستبدل', 'لا فرق', 'الثانية أسرع'], 0, 'الخلط بينهما يمسح الملف.'], ['لماذا نكتب `sort` قبل `uniq -c`؟', ['لأن uniq تعدّ الأسطر المتجاورة فقط', 'لأنها أسرع', 'ليس ضرورياً', 'لتحذف الأخطاء'], 0, 'الترتيب يجمع المتشابه بجانب بعضه.'], ['ماذا تفعل `2>/dev/null`؟', ['تخفي رسائل الخطأ', 'تحذف الملف', 'تشغّل مرتين', 'تحفظ النتيجة'], 0, 'الرقم 2 هو قناة الأخطاء.']] },
    { id: '3.4', t: 'العثور على الملفات: find', min: 7, intro: '`grep` تبحث داخل الملفات، و`find` تبحث عن الملفات نفسها: بالاسم، أو الحجم، أو التاريخ.',
      setup: L => { L.file('/home/student/logs/old/big.iso', '\x00').sz = 7e8; L.file('/var/tmp/report-final.docx', 'found me\n'); },
      tasks: [
        T('الشكل: `find أين -name "ماذا"`.', 'ابحث في مجلدك `~` عن كل الملفات التي تنتهي بـ `.txt`.', 'find ~ -name "*.txt"', 'find ~ -name "*.txt"', C => C.any('find', /-i?name \*\.txt/)),
        T('`-type d` للمجلدات و`-type f` للملفات.', 'اعرض المجلدات فقط داخل `~/Documents`.', 'find ~/Documents -type d', 'find ~/Documents -type d', C => C.any('find', /-type d/)),
        T('سؤال متكرر: من أكل المساحة؟', 'ابحث في `~` عن الملفات الأكبر من 100 ميجا.', 'find ~ -size +100M', 'find ~ -size +100M', C => C.any('find', /-size \+\d+M/) && C.out(/big\.iso/)),
        T('ملف ضائع في النظام كله. رسائل Permission denied مزعجة، فأخفها بـ `2>/dev/null`.', 'أين الملف `report-final.docx`؟ ابحث من `/` وأخفِ الأخطاء.', 'find / -name "report-final.docx" 2>/dev/null', 'find / -name "report-final.docx" 2>/dev/null', C => C.out(/\/var\/tmp\/report-final\.docx/)),
        T('يمكن تنفيذ أمر على كل نتيجة بـ `-exec`. الرمز `{}` هو الملف.', 'اعرض أول سطر من كل تقرير: <code>find ~/Documents/reports -name "*.txt" -exec head -n 1 {} \\;</code>', 'انتبه إلى المسافة قبل \\;', 'find ~/Documents/reports -name "*.txt" -exec head -n 1 {} \\;', C => C.any('find', /-exec/) && C.out(/Sales: 1200/))],
      quiz: [['تعرف اسم الملف ولا تعرف مكانه', ['find', 'grep', 'cat', 'which'], 0, 'find تبحث عن الملفات.'], ['تعرف جملة داخل الملف ولا تعرف أي ملف', ['grep -r', 'find -name', 'ls -R', 'which'], 0, 'grep تبحث في المحتوى.']] },
  ],
  exam: {
    q: [['ما نتيجة `cat a.txt > b.txt`؟', ['نسخ محتوى a إلى b مع مسح القديم', 'إضافة a إلى b', 'عرض الملفين', 'خطأ'], 0, '> تستبدل.'], ['لعدّ الملفات في مجلد', ['ls | wc -l', 'ls -c', 'wc ls', 'count'], 0, 'مرر القائمة إلى wc.'], ['أي أمر يعرض أسطر error مهما كانت حالة الحروف؟', ['grep -i error', 'grep -v error', 'grep -e ERROR', 'find error'], 0, 'i من ignore-case.'], ['للبحث عن ملفات أكبر من 1 جيجا', ['find / -size +1G', 'grep +1G /', 'ls -1G', 'du 1G'], 0, '+ تعني أكبر من.']],
    tasks: [X('احفظ في `~/ali.txt` كل أسطر `app.log` التي فيها `user=ali`', 'grep user=ali app.log > ~/ali.txt', C => { const t = lines(C.t('/home/student/ali.txt') || ''); return t.length > 20 && t.every(l => l.includes('user=ali')); }), X('اعرض آخر 7 أسطر من `app.log`', 'tail -n 7 app.log', C => C.ran('tail', /7/)), X('اعرض عدد الموظفين في كل مدينة من `staff.csv` (العمود الثالث)', 'cut -d, -f3 staff.csv | sort | uniq -c', C => C.out(/2 Riyadh/) && C.out(/2 Cairo/)), X('أوجد مكان الملف `lost-key.pem` في أي مكان بالنظام', 'find / -name lost-key.pem 2>/dev/null', C => C.out(/\/srv\/share\/lost-key\.pem/))],
    setup: L => L.file('/srv/share/lost-key.pem', 'KEY\n', 'root'),
  },
});
