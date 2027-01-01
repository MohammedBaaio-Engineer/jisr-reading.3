const add=e=>{G.ents.push(e);return e},del=e=>{G.ents=G.ents.filter(x=>x!==e)};
const T=()=>G.t;
// The thief shows up, taunts, then runs away.
function thief(x,y,lines,done){const e=add({x,y,draw:c=>shadowMan(c,e.x,e.y,T())});talk(lines,()=>{boom(e.x,e.y,['#2b1a4d','#5a3a9a']);del(e);done?.()})}
const P=(shirt,sh2,o={})=>({skin:'#e8b48c',hair:'#4a2a20',shirt,sh2,pants:'#3b3f8f',...o});

const SP=[
/* 1. networks */
{name:'حي العناوين',field:'الشبكات',col:['#7fd08a','#74c680','#4a8fd0','#3a9a62'],at:[300,610],
 fact:'كل جهاز له عنوان رقمي اسمه IP. والأسماء يترجمها إلى أرقام دليل اسمه DNS.',
 more:'عندما تفتح موقعًا، يسأل جهازك خادم DNS عن رقمه، ثم تُرسل البيانات في حزم مثل الطرود. وإن كان الجهاز في شبكة أخرى، مرّت الحزم عبر الراوتر، مثل الجسر. الأرقام <bdi dir="ltr">10.0.0.x</bdi> هنا شبكة، و<bdi dir="ltr">10.0.1.x</bdi> شبكة ثانية.',
 paint(c){c.fillStyle='#3fb4ea';c.fillRect(18,330,W-36,66);c.fillStyle='#8fdcff';for(let x=40;x<W-60;x+=90)box(c,x,346+(x/90|0)%2*22,44,5,3,'#a8e6ff');box(c,400,318,100,90,6,'#b9793f');for(let y=322;y<404;y+=14)box(c,404,y,92,10,3,'#d99a58');box(c,60,590,W-120,46,20,'#f0d9a0')},
 block:(x,y)=>y>322&&y<408&&!(x>412&&x<488&&G.room.s.open),
 start(s){s.n=0;
  const hs=[[120,540,'#ff7a5c',1],[290,500,'#9b6bff',2],[610,500,'#2fa8ff',3],[780,540,'#ffb02e',4]].map(h=>[...h,'10.0.0.'+h[3]]).concat([[230,280,'#ff5d8f',1,'10.0.1.1'],[670,280,'#2ec4a0',2,'10.0.1.2']]);
  const want=()=>['10.0.0.3','10.0.1.2'][s.n];
  const H_=hs.map(([x,y,r,_,a])=>add({x,y,w:100,h:50,r:70,a,draw:c=>house(c,x,y,r,a),label:'سلّم الطرد هنا',can:()=>s.has,act(){
   if(a!==want()){snd('bad');float('العنوان مختلف!',x,y,'#ff9ab5');return}
   G.pl.carry=null;s.has=false;s.know=false;s.n++;boom(x,y);snd('ok');
   if(s.n===2)finish();else talk([['sj','وصل الطرد الأول! بقي طرد واحد عند الروبوت.']],()=>goal('خذ الطرد الثاني من الروبوت'))}}));
  const rb=add({x:450,y:600,w:44,h:20,draw:c=>{bot(c,450,600,'#ffb02e',T());if(!s.has)parcel(c,490,602)},label:'خذ الطرد',can:()=>!s.has,act(){s.has=true;G.pl.carry=parcel;const n=['المحاسبة','المخازن'][s.n];talk([['rb',`هذا الطرد إلى: ${n}.`],['sj','نعرف الاسم، لكن المباني عليها أرقام! لنسأل دليل الأسماء.']],()=>goal(`اسأل دليل الأسماء: أين ${n}؟`))}});
  const dns=add({x:130,y:440,w:84,h:34,draw:c=>{kiosk(c,130,440,'#9b6bff','DNS',T());tag(c,'دليل الأسماء',130,340+4,INK,'#fff',16)},label:'اسأل الدليل',can:()=>s.has,act(){s.know=true;const n=['المحاسبة','المخازن'][s.n];talk([['sj',`الدليل يقول: ${n} = ${want()}`]].concat(s.n?[['sj','هذا الرقم خلف النهر، في شبكة أخرى. حارس الجسر اسمه الراوتر.']]:[]),()=>goal(`سلّم الطرد إلى المبنى ${want()}`))}});
  const ro=add({x:540,y:440,w:40,h:18,draw:c=>{bot(c,540,440,'#2ec4a0',T());tag(c,'الراوتر',540,345,INK);if(!s.open){for(let i=0;i<4;i++)box(c,404+i*26,376,10,36,4,'#ff5d8f');box(c,400,386,100,8,4,'#ff5d8f')}},label:'كلّم الراوتر',can:()=>!s.open,act(){if(s.n===1&&s.know)talk([['rb','وجهتك 10.0.1.2؟ أنا أوصل الشبكات ببعضها. تفضل، الجسر مفتوح!']],()=>{s.open=true;snd('ok')});else talk([['rb','أفتح الجسر فقط لمن معه طرد إلى الشبكة الأخرى.']])}});
  add({x:50,y:490,w:20,h:10,draw:c=>tree(c,50,490)});add({x:850,y:450,w:20,h:10,draw:c=>tree(c,850,450)});add({x:450,y:240,w:20,h:10,draw:c=>tree(c,450,240)});
  G.arrow=()=>!s.has?rb:!s.know?dns:s.n&&!s.open?ro:null;goal('خذ الطرد من الروبوت');
  if(G.on)thief(450,480,[['sh','ها ها! موظف جديد؟ خلطت كل العناوين. لن يصل طرد إلى أحد!'],['sj','لا عليك. طرود الشركة تشبه بيانات الشبكة: كل مبنى له عنوان رقمي.']]);
 }},
/* 2. operating systems */
{name:'مصنع العمليات',field:'أنظمة التشغيل',col:['#f2b36b','#eaa75b','#b5484f','#8a3a4a'],
 fact:'كل برنامج يعمل في جهازك اسمه «عملية». وعملية واحدة جشعة قد تُبطئ الجهاز كله.',
 more:'نظام التشغيل يوزع وقت المعالج على العمليات. في ويندوز تراها في «مدير المهام»، وفي لينكس بالأمر ps أو top. والبرامج الخبيثة تزرع مشغّلًا تلقائيًا يعيدها بعد إيقافها، لذلك نوقف المشغّل أولًا ثم العملية.',
 start(s){s.hatch=true;
  add({x:450,y:250,w:150,h:60,draw(c){shade(c,450,250,90);box(c,375,140,150,110,14,'#7a6ae0');box(c,490,140,35,110,[0,14,14,0],'#0002');box(c,395,158,110,54,8,INK);txt(c,'المعالج',450,172,17,'#fff');const v=s.done?28:s.out?96:60;box(c,405,188,90,14,6,'#5a4a94');box(c,405,188,90*v/100,14,6,v>90?'#ff3d6e':v>50?'#ffd23f':'#7cffb2')}});
  const ho=add({x:760,y:300,w:96,h:44,draw(c){shade(c,760,300,56);box(c,712,210,96,90,12,'#5a4a94');dot(c,760,262,30,s.hatch?'#ff3d6e':'#3a2a6b');dot(c,760,262,20,'#1c1440');box(c,750,196,20,18,4,s.hatch?'#7cffb2':'#ff5d8f');tag(c,'المشغّل التلقائي',760,180,INK,'#fff',16)},label:'أطفئ المشغّل',can:()=>s.hatch&&s.seen,act(){s.hatch=false;float('توقف المشغّل',760,290);snd('ok');goal('الآن أمسك العملية الحمراء الجشعة');G.arrow=()=>s.out}});
  const mk=(n,x,y,r,col,cpu,bad)=>{const e=add({x,y,r:bad?74:58,tall:110,vx:60,vy:40,tx:x,ty:y,wait:0,draw(c){blob(c,e.x,e.y,r,col,T(),bad);tag(c,`${n} ${cpu}%`,e.x,e.y-r*2.1-8,INK,bad?'#ff9ab5':'#fff',15)},label:'أوقف العملية',act(){
    if(!bad){snd('bad');talk([['sj',`لا! «${n}» عملية مفيدة وتستهلك ${cpu}% فقط. ابحث عن الجشعة.`]]);return}
    boom(e.x,e.y,['#ff3d6e','#ff9ab5']);del(e);s.out=null;
    if(!s.hatch){s.done=true;finish();return}
    G.arrow=null;talk([['sj','أمسكناها! ولكن... ما هذا الصوت؟']],()=>{spawn();s.seen=true;talk([['sj','عادت من جديد! هناك آلة تعيد تشغيلها. لنطفئ الآلة أولًا.']],()=>{goal('أطفئ المشغّل التلقائي');G.arrow=ho})})},
   tick(_,dt){const d=dist(e,G.pl);if(bad&&d<170&&!G.lock){const k=150*dt/d;const X=e.x+(e.x-G.pl.x)*k,Y=e.y+(e.y-G.pl.y)*k;e.x=Math.max(70,Math.min(W-70,X));e.y=Math.max(320,Math.min(H-50,Y));e.tx=e.x;e.ty=e.y;return}
    const q=Math.hypot(e.tx-e.x,e.ty-e.y);if(q<6){e.wait-=dt;if(e.wait<0){e.wait=.5+Math.random();e.tx=90+Math.random()*(W-180);e.ty=340+Math.random()*(H-400)}}else{e.x+=(e.tx-e.x)/q*55*dt;e.y+=(e.ty-e.y)/q*55*dt}}});return e};
  const spawn=()=>s.out=mk('مجهول',s.seen===undefined?560:760,s.seen===undefined?440:360,34,'#ff3d6e',92,true);
  mk('الإضاءة',220,420,20,'#ffd23f',3);mk('الساعة',330,560,18,'#7ee0ff',1);mk('الموسيقى',640,590,22,'#7cffb2',4);spawn();
  add({x:130,y:270,w:60,h:30,draw:c=>rack(c,130,270,true,T())});add({x:230,y:250,w:60,h:30,draw:c=>rack(c,230,250,true,T())});
  goal('أمسك العملية التي تلتهم المعالج');G.arrow=()=>s.out;
  talk([['sj','خادم الشركة بطيء جدًا، والموظفون يشتكون! هذه المخلوقات اسمها «عمليات»، والرقم فوقها هو ما تأكله من قوة المعالج.'],['sj','واحدة منها جشعة جدًا. الحق بها!']])}},
/* 3. databases */
{name:'ساحة السجلات',field:'قواعد البيانات',col:['#b9a4f0','#ae98e8','#5b3fb0','#46308a'],
 fact:'بدل البحث واحدًا واحدًا، نعطي قاعدة البيانات شروطًا فتُخرج لنا المطلوب فورًا.',
 more:'اللغة المستخدمة اسمها SQL. ما فعلته يُكتب هكذا: <bdi dir="ltr" style="display:block;margin:6px 0">SELECT * FROM people WHERE hat = \'red\' AND bag = true AND glasses = false;</bdi> كلمة WHERE تعني «حيث»، وAND تعني «و». وبالطريقة نفسها يجد المتجر طلبك بين ملايين الطلبات.',
 start(s){s.f={hat:null,bag:null,glass:null};const R='#ff4d5e',B='#2f8fff';
  const all=[];for(const hat of[R,B])for(const bag of[true,false])for(const glass of[true,false])all.push({hat,bag,glass});all.push({hat:R,bag:true,glass:true},{hat:B,bag:true,glass:false},{hat:R,bag:false,glass:false},{hat:B,bag:false,glass:true});
  const ord=[5,1,8,3,11,7,2,9,0,10,4,6],pass=o=>Object.entries(s.f).every(([k,v])=>v===null||o[k]===v),sh=[['#37b98a','#25956c'],['#ff9f45','#d97e25'],['#e86bd0','#c048a8'],['#5bb6e8','#3a93c6']];
  ord.forEach((n,i)=>{const o=all[n],lk=P(...sh[i%4],{...o,skin:['#f3c49b','#d99c6c','#b87a50'][i%3]}),e=add({x:150+(i%6)*120,y:470+(i/6|0)*130,o,k:1,tick(_,dt){e.k+=((pass(o)?1:0)-e.k)*dt*7},draw(c){c.globalAlpha=Math.max(.13,e.k);person(c,e.x,e.y,lk,0,T()*3+i);c.globalAlpha=1},label:'هذا هو اللص!',can:()=>pass(o)&&s.w,act(){const left=all.filter(pass).length;if(left>1){snd('bad');talk([['sj',`بقي ${left} أشخاص. استخدم لوحات الشروط أكثر حتى يبقى واحد.`]]);return}
    if(o.hat===R&&o.bag&&!o.glass){talk([['sh','كيف وجدتني بين كل هؤلاء؟!']],()=>{boom(e.x,e.y,['#2b1a4d','#5a3a9a']);del(e);finish()})}else{snd('bad');talk([['sj','لا يطابق كلام الشاهدة. غيّر الشروط.']])}}})});
  const st=(x,k,t,opts,col)=>add({x,y:300,w:90,h:16,draw(c){const v=opts.find(q=>q[1]===s.f[k]);stand(c,x,300,s.f[k]===null?'#fff':col,t,v[0]);},label:'غيّر الشرط',act(){const i=opts.findIndex(q=>q[1]===s.f[k]);s.f[k]=opts[(i+1)%opts.length][1];const n=all.filter(pass).length;float(`بقي ${n}`,x,290,'#ffd23f');if(n===1&&s.w)goal('بقي شخص واحد! اذهب إليه')}});
  st(330,'hat','القبعة',[['الكل',null],['حمراء',R],['زرقاء',B]],'#ffd23f');const g2=st(450,'bag','الحقيبة',[['الكل',null],['معه',true],['بدون',false]],'#ffd23f');st(570,'glass','النظارة',[['الكل',null],['يلبس',true],['بدون',false]],'#ffd23f');
  const wi=add({x:140,y:300,w:36,h:14,draw(c){person(c,140,300,P('#9b6bff','#7a4ad8',{long:1,hair:'#7a4a2a'}),0,T()*3);if(!s.w)tag(c,'رأيته!',140,212,'#fff',INK)},label:'كلّم الشاهدة',act(){s.w=true;talk([['wi','اللص يلبس قبعة حمراء، ومعه حقيبة، وبدون نظارة!']],()=>{goal('قبعة حمراء + حقيبة + بدون نظارة');G.arrow=null})}});
  add({x:770,y:280,w:60,h:30,draw:c=>rack(c,770,280,true,T(),'#e86bd0')});
  goal('كلّم الشاهدة');G.arrow=wi;talk([['sj','الظل دخل الشركة متنكرًا بين الزوار! لا وقت لفحصهم واحدًا واحدًا.'],['sj','لوحات الشروط تُخفي من لا يطابق. لنسمع الشاهدة أولًا.']])}},
/* 5. cloud */
{name:'محطة الغيوم',field:'الكلاود',col:['#dff3ff','#d0ebfb','#4aa8e8','#6fb8e0'],
 fact:'في الكلاود تستأجر خوادم وقت الزحام، وتطفئها وقت الهدوء، فلا يتوقف موقعك ولا تدفع زيادة.',
 more:'الخادم جهاز قوي يخدم الزوار. شركات مثل AWS وAzure وGoogle Cloud تؤجّره بالساعة أو بالثانية. وزيادة العدد وإنقاصه آليًا اسمه «التوسع التلقائي» أو Auto Scaling. ونوزع الخوادم على أكثر من موقع، حتى إذا تعطل واحد بقي الباقي.',
 start(s){s.on=[true,false,false,false];s.bar=0;s.k=0;s.tm=0;s.need=[8,26,38,17,29,9];
  [170,350,550,730].forEach((x,i)=>add({x,y:400,w:64,h:30,draw(c){dot(c,x-24,412,26,'#fff',16);dot(c,x+24,412,28,'#fff',17);dot(c,x,418,30,'#fff',17);rack(c,x,400,s.on[i],T(),s.on[i]?'#2fa8ff':'#8a86a8');if(s.broke===i)tag(c,'تعطّل!',x,290,'#ff3d6e')},label:()=>s.on[i]?'أطفئ الخادم':'شغّل الخادم',can:()=>s.broke!==i,act(){s.on[i]=!s.on[i];snd(s.on[i]?'ok':'pop')}}));
  goal('شغّل خوادم تكفي الزوار. كل خادم يخدم 10');
  talk([['sj','بدأت تخفيضات متجر الشركة! كل خادم يخدم 10 زوار. لو جاء 26 زائرًا نحتاج 3 خوادم.'],['sj','القليل يُغضب الزوار، والكثير يضيع المال. املأ الشريط الأخضر!']])},
 tick(s,dt){const n=s.need[s.k%6],r=Math.ceil(n/10),o=s.on.filter(Boolean).length;s.tm+=dt;s.st=Math.sign(o-r);if(!s.st)s.bar+=dt*5.5;
  if(s.tm>9&&!s.st||s.tm>22){s.tm=0;s.k++;snd('pop');if(s.k===3&&s.broke==null){s.broke=s.on.findIndex(Boolean);s.on[s.broke]=false;talk([['sj','الظل عطّل خادمًا! نستخدم الباقي.']])}if(s.k===4)s.broke=null}
  if(s.bar>=100)finish()},
 under(c,s){const n=s.need[s.k%6];for(let i=0;i<n;i++){const x=110+(i%20)*36,y=560+(i/20|0)*44,b=Math.abs(Math.sin(T()*(s.st<0?9:4)+i))*(s.st<0?7:3);shade(c,x,y,10);box(c,x-8,y-24-b,16,24,8,s.st<0?'#ff5d6e':['#ff9f45','#9b6bff','#2ec4a0','#2fa8ff'][i%4]);dot(c,x,y-29-b,8,'#f3c49b')}},
 over(c,s){const n=s.need[s.k%6],vw=innerWidth/G.s;c.save();c.translate(Math.max(170,Math.min(W-170,G.cam.x+vw/2))-450,Math.max(0,G.cam.y+(innerWidth<600?118:96)/G.s-150));tag(c,`الزوار الآن: ${n}`,450,170,INK,'#ffd23f',26);tag(c,s.st<0?'الزوار غاضبون: خوادم أكثر!':s.st>0?'خوادم زائدة: مال ضائع!':'ممتاز! العدد مناسب',450,212,s.st<0?'#d1264f':s.st>0?'#b5651d':'#1d8a55','#fff',18);box(c,300,236,300,20,10,INK);box(c,304,240,292*Math.min(1,s.bar/100),12,6,'#7cffb2');c.restore()}},
/* 6. AI */
{name:'مدرسة الآلة',field:'الذكاء الاصطناعي',col:['#9fe3d8','#92d9cd','#1f8a8a','#176a70'],
 fact:'الآلة لا تفهم وحدها. تتعلم من الأمثلة، فإن كانت الأمثلة خاطئة تعلمت الخطأ.',
 more:'هذا اسمه «تعلم الآلة» أو Machine Learning. الأمثلة هي «بيانات التدريب»، والبطاقة على كل مثال هي «التصنيف». بعد التدريب نختبر النموذج على صور لم يرها من قبل. وإفساد الأمثلة عمدًا هجوم حقيقي اسمه «تسميم البيانات».',
 start(s){s.n=0;const big=add({x:450,y:270,w:130,h:50,r:84,draw(c){shade(c,450,270,80);box(c,385,160,130,110,22,s.n>=4?'#7cffb2':'#fff');box(c,400,176,100,58,14,INK);const k=s.sad>0;dot(c,430,204,8,k?'#ff5d8f':'#7ee0ff');dot(c,470,204,8,k?'#ff5d8f':'#7ee0ff');box(c,402,246,96,12,6,'#c9c0ea');box(c,402,246,24*s.n,12,6,'#ff5d8f');if(s.test)tag(c,s.test,450,140,INK,'#7cffb2',20)},tick(_,dt){s.sad=(s.sad||0)-dt},label:'علّم الآلة بهذا المثال',can:()=>!!s.it,act(){const e=s.it;s.it=null;G.pl.carry=null;if(e.ok){s.n++;snd('ok');float('تعلّمت!',450,240);if(s.n===4)exam()}else{s.sad=2;s.n=Math.max(0,s.n-1);snd('bad');const nm=e.v?'فيروس':'قطة';talk([['sj',`البطاقة خاطئة! هذا ${nm}، فتعلمت الآلة شيئًا غير صحيح.`]])}G.arrow=null}});
  const pic=e=>(c,x,y)=>{box(c,x-30,y-52,60,58,10,'#fff');e.v?virus(c,x,y,T()):cat(c,x,y);tag(c,e.t,x,y+16,e.t==='قطة'?'#ff9f45':'#4fbf3f',INK,16)};
  [[130,420,0,1],[290,390,1,1],[610,390,0,0],[770,420,1,1],[180,570,1,0],[340,540,0,1],[560,540,1,1],[720,570,0,0]].forEach(([x,y,v,ok])=>{const e=add({x,y,v,ok,t:(v?ok:!ok)?'فيروس':'قطة',draw(c){if(!e.gone){shade(c,x,y+20,32);pic(e)(c,x,y)}},label:()=>`خذ المثال: ${e.t}`,can:()=>!e.gone&&!s.it&&s.n<4,act(){e.gone=true;s.it=e;G.pl.carry=pic(e);G.arrow=big}})});
  const exam=()=>{G.lock=true;G.arrow=null;goal('اختبار: هل تعرف الآلة صورًا جديدة؟');[[0,'قطة'],[1,'فيروس'],[0,'قطة']].forEach(([v,t],i)=>{const e={v};setTimeout(()=>{if(G.room.s!==s)return;G.pl.carry=(c)=>{box(c,320,180,56,58,10,'#fff');v?virus(c,348,234,T()):cat(c,348,234)};s.test='؟'},i*1300);setTimeout(()=>{if(G.room.s!==s)return;s.test=t+' ✓';snd('ok')},i*1300+700)});setTimeout(()=>{if(G.room.s!==s)return;G.pl.carry=null;G.lock=false;finish()},4300)};
  goal('علّم الآلة بـ 4 أمثلة بطاقتها صحيحة');
  talk([['sj','الشركة تبني كاشف فيروسات ذكيًا، لكنه لا يفرّق بين القطة والفيروس. سنعلّمها بالأمثلة.'],['sj','انتبه! الظل بدّل بعض البطاقات. خذ الأمثلة الصحيحة فقط.']])}},
];
