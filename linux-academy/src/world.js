/* الأجهزة الافتراضية: laptop (Ubuntu) و web01 (Ubuntu Server) و db01 (Rocky) */
const PKGS = { // d: التوزيعة الوحيدة المتاحة فيها، svc: الخدمة، gui: برنامج رسومي
  tree: { v: '2.1.1', kb: 116, s: 'displays an indented directory tree, in color', ar: 'يعرض المجلدات على شكل شجرة' },
  htop: { v: '3.3.0', kb: 432, s: 'interactive processes viewer', ar: 'مراقب عمليات ملوّن' },
  git: { v: '2.43.0', kb: 21000, s: 'fast, scalable, distributed revision control system', ar: 'إدارة نسخ الأكواد' },
  curl: { v: '8.5.0', kb: 534, s: 'command line tool for transferring data with URL syntax', ar: 'التعامل مع الروابط من التيرمنال' },
  vim: { v: '9.1.0', kb: 4100, s: 'Vi IMproved - enhanced vi editor', ar: 'محرر نصوص متقدم' },
  nano: { v: '7.2', kb: 880, s: 'small, friendly text editor', ar: 'محرر نصوص بسيط' },
  zip: { v: '3.0', kb: 540, s: 'Archiver for .zip files', ar: 'ضغط ملفات zip' },
  unzip: { v: '6.0', kb: 380, s: 'De-archiver for .zip files', ar: 'فك ملفات zip' },
  rsync: { v: '3.2.7', kb: 790, s: 'fast, versatile, remote file-copying tool', ar: 'مزامنة ونسخ احتياطي' },
  ncdu: { v: '1.19', kb: 110, s: 'ncurses disk usage viewer', ar: 'تحليل مساحة القرص' },
  cowsay: { v: '3.03', kb: 93, s: 'configurable talking cow', ar: 'بقرة تتكلم (للتجربة)' },
  neofetch: { v: '7.1.0', kb: 350, s: 'Shows Linux System Information with Distribution Logo', ar: 'معلومات الجهاز بشكل أنيق' },
  'net-tools': { v: '2.10', kb: 800, s: 'NET-3 networking toolkit', ar: 'أدوات الشبكة القديمة' },
  nginx: { v: '1.24.0', kb: 1600, s: 'small, powerful, scalable web/proxy server', svc: 'nginx', ar: 'خادم ويب' },
  apache2: { v: '2.4.58', kb: 2400, s: 'Apache HTTP Server', svc: 'apache2', d: 'ubuntu', ar: 'خادم ويب Apache' },
  httpd: { v: '2.4.57', kb: 2400, s: 'Apache HTTP Server', svc: 'httpd', d: 'rocky', ar: 'خادم ويب Apache' },
  'mariadb-server': { v: '10.11.8', kb: 180000, s: 'MariaDB database server', svc: 'mariadb', ar: 'قاعدة بيانات' },
  ufw: { v: '0.36.2', kb: 860, s: 'program for managing a Netfilter firewall', d: 'ubuntu', ar: 'جدار ناري مبسّط' },
  'openssh-server': { v: '9.6p1', kb: 1500, s: 'secure shell (SSH) server', ar: 'خادم SSH' },
  vlc: { v: '3.0.20', kb: 65000, s: 'multimedia player and streamer', gui: 1, d: 'ubuntu', ar: 'مشغل فيديو وصوت' },
  gimp: { v: '2.10.36', kb: 98000, s: 'GNU Image Manipulation Program', gui: 1, d: 'ubuntu', ar: 'تحرير الصور' },
  libreoffice: { v: '24.2.3', kb: 320000, s: 'office productivity suite', gui: 1, d: 'ubuntu', ar: 'حزمة مكتبية' },
  firefox: { v: '128.0', kb: 260000, s: 'Safe and easy web browser from Mozilla', gui: 1, d: 'ubuntu', ar: 'متصفح إنترنت' },
};
const CMD_PKG = { tree: 'tree', htop: 'htop', git: 'git', curl: 'curl', vim: 'vim', vi: 'vim', nano: 'nano', zip: 'zip', unzip: 'unzip', rsync: 'rsync', ncdu: 'ncdu', cowsay: 'cowsay', neofetch: 'neofetch', ifconfig: 'net-tools', netstat: 'net-tools', nginx: 'nginx', apache2ctl: 'apache2', apachectl: 'httpd', mysql: 'mariadb-server', ufw: 'ufw', vlc: 'vlc', gimp: 'gimp', firefox: 'firefox', libreoffice: 'libreoffice' };
const CMD_DISTRO = { apt: 'ubuntu', 'apt-get': 'ubuntu', 'apt-cache': 'ubuntu', dpkg: 'ubuntu', snap: 'ubuntu', adduser: 'ubuntu', dnf: 'rocky', yum: 'rocky', rpm: 'rocky', 'firewall-cmd': 'rocky', getenforce: 'rocky', setenforce: 'rocky', sestatus: 'rocky', restorecon: 'rocky' };

const D = (c = {}, m = 0o755, o = 'root', g = o) => ({ t: 'd', m, o, g, mt: Date.now() - 864e5 * 9, c });
const F = (d = '', m = 0o644, o = 'root', g = o) => ({ t: 'f', m, o, g, mt: Date.now() - 864e5 * 3, d });
const L = to => ({ t: 'l', m: 0o777, o: 'root', g: 'root', mt: Date.now() - 864e5 * 9, to });
const stamp = (off = 0) => { const d = new Date(Date.now() - off * 1000); return `${MON[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${d.toTimeString().slice(0, 8)}`; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

let pidc = 3200;
function addProc(m, p) { const pid = p.pid || ++pidc; m.procs.push({ pid, ppid: 1, tty: '?', st: 'S', cpu: 0, mem: 0.1, start: Date.now(), ...p }); return pid; }
function killPid(m, pid) {
  const p = m.procs.find(x => x.pid === pid); if (!p) return false;
  m.procs = m.procs.filter(x => x.pid !== pid && !(p.svc && x.svc === p.svc));
  if (p.svc && m.svcs[p.svc]) { m.svcs[p.svc].st = 'failed'; jlog(m, p.svc, 'systemd', `${p.svc}.service: Main process exited, code=killed, status=9/KILL`, 3); }
  return true;
}
function jlog(m, unit, src, msg, pri = 6, off = 0) {
  m.journal.push({ ts: Date.now() - off * 1000, unit, src, msg, pri });
  const f = new FS(m).peek(m.distro === 'rocky' ? '/var/log/messages' : '/var/log/syslog');
  if (f) f.d += `${stamp(off)} ${m.name} ${src}[${unit === 'kernel' ? 0 : 1}]: ${msg}\n`;
}
function syncUsers(m) {
  const fs = new FS(m); if (!fs.peek('/etc')) return; const w = (p, d, mode, g) => { const n = fs.peek(p); if (n) n.d = d; else m.root.c.etc.c[baseOf(p)] = F(d, mode, 'root', g); };
  w('/etc/passwd', Object.entries(m.users).map(([n, u]) => `${n}:x:${u.uid}:${u.gid}:${u.gecos || ''}:${u.home}:${u.shell}\n`).join(''), 0o644);
  w('/etc/group', Object.entries(m.groups).map(([n, g]) => `${n}:x:${g.gid}:${g.mem.join(',')}\n`).join(''), 0o644);
  w('/etc/shadow', Object.entries(m.users).map(([n, u]) => `${n}:${u.pw ? (u.locked ? '!' : '') + '$y$j9T$' + btoa(n + 'salt').replace(/=/g, '') + '$fQ8b' : '*'}:20100:0:99999:7:::\n`).join(''), 0o640, m.distro === 'ubuntu' ? 'shadow' : 'root');
}
const NGINX_CONF = `user www-data;
worker_processes auto;

events {
    worker_connections 768;
}

http {
    access_log /var/log/nginx/access.log;
    error_log /var/log/nginx/error.log;
    include /etc/nginx/sites-enabled/*;
}
`;
const NGINX_SITE = `server {
    listen 80;
    server_name _;
    root /var/www/html;
    index index.html;
}
`;
const HTTPD_CONF = 'ServerRoot "/etc/httpd"\nListen 80\nDocumentRoot "/var/www/html"\nErrorLog "logs/error_log"\n';
const accessLog = () => {
  const ips = ['10.0.0.15', '10.0.0.22', '203.0.113.9', '10.0.0.15', '198.51.100.7', '203.0.113.9', '203.0.113.9'], pg = ['/', '/index.html', '/login', '/images/logo.png', '/reports', '/admin', '/old-page'], cd = [200, 200, 200, 200, 200, 403, 404];
  let s = ''; for (let i = 0; i < 42; i++) { const k = (i * 5 + (i % 3)) % 7; s += `${ips[(i * 3 + i % 4) % 7]} - - [21/Dec/2026:0${8 + (i > 20 ? 1 : 0)}:${String(i % 60).padStart(2, '0')}:1${i % 10} +0000] "GET ${pg[k]} HTTP/1.1" ${i % 13 === 12 ? 500 : cd[k]} ${300 + i * 37}\n`; } return s;
};
/* إعدادات تُضاف عند تثبيت حزمة */
const PKG_INSTALL = {
  nginx(m) {
    const e = m.root.c.etc.c, v = m.root.c.var.c;
    e.nginx = D({ 'nginx.conf': F(NGINX_CONF), 'sites-available': D({ default: F(NGINX_SITE) }), 'sites-enabled': D({ default: L('/etc/nginx/sites-available/default') }) });
    v.www ??= D({ html: D() }); v.www.c.html.c['index.html'] ??= F('<h1>Welcome to nginx!</h1>\n');
    v.log.c.nginx = D({ 'access.log': F(accessLog(), 0o640, 'www-data', 'adm'), 'error.log': F('', 0o640, 'www-data', 'adm') }, 0o755, 'root', 'adm');
    m.svcs.nginx = { d: 'A high performance web server and a reverse proxy server', port: 80, user: 'www-data', cmd: 'nginx: master process /usr/sbin/nginx', cfg: 'nginx', st: 'inactive', en: false };
  },
  apache2(m) { const v = m.root.c.var.c; m.root.c.etc.c.apache2 = D({ 'apache2.conf': F('# Apache config\n') }); v.www ??= D({ html: D() }); v.www.c.html.c['index.html'] ??= F('<h1>Apache2 Default Page</h1>\n'); m.svcs.apache2 = { d: 'The Apache HTTP Server', port: 80, user: 'www-data', cmd: '/usr/sbin/apache2 -k start', st: 'inactive', en: false }; },
  httpd(m) {
    const v = m.root.c.var.c; m.root.c.etc.c.httpd = D({ conf: D({ 'httpd.conf': F(HTTPD_CONF) }), 'conf.d': D() });
    v.www ??= D({ html: D() }); v.log.c.httpd = D({ access_log: F(''), error_log: F('') }, 0o700);
    m.svcs.httpd = { d: 'The Apache HTTP Server', port: 80, user: 'apache', cmd: '/usr/sbin/httpd -DFOREGROUND', st: 'inactive', en: false };
  },
  'mariadb-server'(m) { m.root.c.etc.c.mysql ??= D({ 'my.cnf': F('[mysqld]\nport = 3306\nbind-address = 127.0.0.1\n') }); m.svcs.mariadb = { d: 'MariaDB database server', port: 3306, local: 1, user: 'mysql', cmd: '/usr/sbin/mariadbd', st: 'inactive', en: false }; },
  'openssh-server'(m) { const n = m.distro === 'ubuntu' ? 'ssh' : 'sshd'; m.root.c.etc.c.ssh ??= D(); m.root.c.etc.c.ssh.c.sshd_config ??= F('#Port 22\nPermitRootLogin prohibit-password\nPasswordAuthentication yes\nPubkeyAuthentication yes\n'); m.svcs[n] = { d: n === 'ssh' ? 'OpenBSD Secure Shell server' : 'OpenSSH server daemon', port: 22, user: 'root', cmd: 'sshd: /usr/sbin/sshd -D [listener]', cfg: 'sshd', st: 'inactive', en: false }; },
};
const cfgErr = { // فحص ملفات الإعداد كما تفعل الخدمة نفسها
  nginx(m) {
    const fs = new FS(m); const files = ['/etc/nginx/nginx.conf']; const e = fs.peek('/etc/nginx/sites-enabled'); if (e) for (const k in e.c) files.push('/etc/nginx/sites-enabled/' + k);
    for (const p of files) {
      const n = fs.peek(p); if (!n) return `open() "${p}" failed (2: No such file or directory)`; let d = 0;
      const ls = n.d.split('\n');
      for (let i = 0; i < ls.length; i++) {
        const l = ls[i].replace(/#.*/, '').trim(); if (!l) continue;
        if (l.endsWith('{')) d++; else if (l === '}') { if (--d < 0) return `unexpected "}" in ${p}:${i + 1}`; }
        else if (!l.endsWith(';')) return ls.slice(i + 1).some(x => x.trim()) ? `invalid number of arguments in "${l.split(/\s+/)[0]}" directive in ${p}:${i + 1}` : `unexpected end of file, expecting ";" or "}" in ${p}:${i + 1}`;
        else if (!/^(user|worker_processes|worker_connections|access_log|error_log|include|listen|server_name|root|index|return|try_files|proxy_pass|gzip|sendfile|error_page|add_header|client_max_body_size|autoindex|keepalive_timeout|default_type|pid)\s/.test(l)) return `unknown directive "${l.split(/\s+/)[0].replace(';', '')}" in ${p}:${i + 1}`;
      }
      if (d) return `unexpected end of file, expecting "}" in ${p}:${ls.length}`;
    }
  },
  sshd(m) { const n = new FS(m).peek('/etc/ssh/sshd_config'); if (!n) return '/etc/ssh/sshd_config: No such file or directory'; const b = n.d.split('\n').findIndex(l => l.trim() && !/^\s*(#|(Port|PermitRootLogin|PasswordAuthentication|PubkeyAuthentication|AllowUsers|AllowGroups|MaxAuthTries|X11Forwarding|UsePAM|Subsystem|ListenAddress|ClientAliveInterval|Banner)\s)/i.test(l)); if (b >= 0) return `/etc/ssh/sshd_config: line ${b + 1}: Bad configuration option: ${n.d.split('\n')[b].trim().split(/\s+/)[0]}`; },
};
const nginxRoot = m => { const s = new FS(m).peek('/etc/nginx/sites-enabled/default') || Object.values(new FS(m).peek('/etc/nginx/sites-enabled')?.c || {})[0]; return /^\s*root\s+([^;]+);/m.exec(s?.d || '')?.[1].trim() || '/var/www/html'; };
const svcPort = (m, n) => { const s = m.svcs[n]; if (n === 'nginx') { const f = new FS(m).peek('/etc/nginx/sites-enabled/default'); const p = /^\s*listen\s+(\d+)/m.exec(f?.d || ''); if (p) return +p[1]; } if (s.cfg === 'sshd') { const p = /^\s*Port\s+(\d+)/m.exec(new FS(m).peek('/etc/ssh/sshd_config')?.d || ''); if (p) return +p[1]; } return s.port; };
function svcStart(m, n) { // يعيد true عند النجاح
  const s = m.svcs[n], fs = new FS(m); if (s.st === 'active') return true;
  let why = s.cfg && cfgErr[s.cfg](m); const port = svcPort(m, n);
  if (why) why = s.cfg === 'nginx' ? `nginx: [emerg] ${why}` : why;
  if (!why && port) { const o = Object.keys(m.svcs).find(k => k !== n && m.svcs[k].st === 'active' && svcPort(m, k) === port); if (o) why = `${n}: bind() to 0.0.0.0:${port} failed (98: Address already in use)`; }
  for (const r of s.need || []) if (!why) {
    const x = fs.peek(r.p); if (!x) why = `${r.p}: No such file or directory`;
    else if (r.x && !fs.can(x, s.user, 1)) why = `${n}.service: Failed to execute ${r.p}: Permission denied`;
    else if (r.r && !fs.can(x, s.user, 4)) why = `${baseOf(r.p)}: cannot open ${r.p}: Permission denied`;
    else if (r.has && !new RegExp(r.has, 'm').test(x.d)) why = r.msg;
  }
  if (!why && s.writes && diskUse(m).pct >= 100) why = `${n}: write failed: No space left on device`;
  jlog(m, n, 'systemd', `Starting ${n}.service - ${s.d}...`);
  if (why) { s.st = 'failed'; jlog(m, n, n, why, 3); jlog(m, n, 'systemd', `${n}.service: Main process exited, code=exited, status=1/FAILURE`, 5); jlog(m, n, 'systemd', `${n}.service: Failed with result 'exit-code'.`, 4); jlog(m, n, 'systemd', `Failed to start ${n}.service - ${s.d}.`, 3); return false; }
  s.st = 'active'; s.since = Date.now(); s.pid = addProc(m, { user: 'root', cmd: s.cmd, svc: n, cpu: 0.1, mem: 0.6 });
  if (s.user !== 'root') addProc(m, { user: s.user, ppid: s.pid, cmd: s.cmd.replace('master process /usr/sbin/nginx', 'worker process'), svc: n, cpu: 0.0, mem: 0.9 });
  jlog(m, n, 'systemd', `Started ${n}.service - ${s.d}.`); return true;
}
function svcStop(m, n) { const s = m.svcs[n]; if (s.st === 'active') { jlog(m, n, 'systemd', `Stopping ${n}.service - ${s.d}...`); jlog(m, n, 'systemd', `Stopped ${n}.service - ${s.d}.`); } s.st = 'inactive'; m.procs = m.procs.filter(p => p.svc !== n); }
function installPkg(m, p) {
  m.pkgs[p] = { v: PKGS[p].v }; if (PKG_INSTALL[p]) PKG_INSTALL[p](m); linkBins(m);
  const s = PKGS[p].svc || (p === 'openssh-server' ? (m.distro === 'ubuntu' ? 'ssh' : 'sshd') : null);
  if (s && m.distro === 'ubuntu') { m.svcs[s].en = true; svcStart(m, s); } // ديبيان يشغّل الخدمة تلقائياً، وريدهات لا
}
function removePkg(m, p) { delete m.pkgs[p]; const s = PKGS[p].svc; if (s && m.svcs[s]) { svcStop(m, s); delete m.svcs[s]; } linkBins(m); }
function linkBins(m) {
  const b = new FS(m).peek('/usr/bin'); if (!b) return;
  for (const c in CMDS) if (!BUILTINS.has(c) || c === 'echo' || c === 'pwd') {
    const pk = CMD_PKG[c], d = CMD_DISTRO[c]; const on = (!pk || [].concat(pk).some(k => m.pkgs[k])) && (!d || d === m.distro);
    if (on) b.c[c] ??= { t: 'f', m: ['sudo', 'su', 'passwd'].includes(c) ? 0o4755 : 0o755, o: 'root', g: 'root', mt: Date.now() - 864e5 * 90, d: '\x7fELF', sz: 30000 + c.length * 7919 }; else delete b.c[c];
  }
}
const SKEL = (u, g = u) => ({ '.bashrc': F('# ~/.bashrc\nexport EDITOR=nano\nalias ll="ls -alF"\n', 0o644, u, g), '.profile': F('# ~/.profile\n', 0o644, u, g) });

function makeMachine(name, distro, { ip, desktop = false, pkgs = [] }) {
  const ub = distro === 'ubuntu', adm = ub ? 'sudo' : 'wheel';
  const m = {
    name, distro, desktop, ip, up: true, boot: Date.now() - 36e5 * 27, disk: { size: 50e9, base: 11.2e9 }, ram: desktop ? 7900 : 3900,
    users: { root: { uid: 0, gid: 0, home: '/root', shell: '/bin/bash', gecos: 'root' }, daemon: { uid: 1, gid: 1, home: '/usr/sbin', shell: '/usr/sbin/nologin', gecos: 'daemon' }, [ub ? 'www-data' : 'apache']: { uid: 33, gid: 33, home: '/var/www', shell: '/usr/sbin/nologin' }, mysql: { uid: 112, gid: 112, home: '/var/lib/mysql', shell: '/usr/sbin/nologin' }, sshd: { uid: 105, gid: 65534, home: '/run/sshd', shell: '/usr/sbin/nologin' }, student: { uid: 1000, gid: 1000, home: '/home/student', shell: '/bin/bash', gecos: 'Student', pw: 'linux' } },
    groups: { root: { gid: 0, mem: [] }, daemon: { gid: 1, mem: [] }, adm: { gid: 4, mem: ['student'] }, [adm]: { gid: ub ? 27 : 10, mem: ['student'] }, shadow: { gid: 42, mem: [] }, [ub ? 'www-data' : 'apache']: { gid: 33, mem: [] }, mysql: { gid: 112, mem: [] }, users: { gid: 100, mem: [] }, student: { gid: 1000, mem: [] } },
    pkgs: {}, fresh: false, svcs: {}, procs: [], journal: [], cron: {}, jobs: [],
    fw: { on: !ub, rules: ub ? [] : ['ssh'], perm: ub ? [] : ['ssh'] }, se: ub ? null : 'Enforcing',
    root: D({
      bin: L('/usr/bin'), sbin: L('/usr/sbin'), boot: D({ grub: D() }), dev: D({ null: { t: 'c', m: 0o666, o: 'root', g: 'root', mt: Date.now() }, sda: { t: 'c', m: 0o660, o: 'root', g: 'root', mt: Date.now() } }),
      etc: D({
        hostname: F(name + '\n'), 'os-release': F(ub ? 'PRETTY_NAME="Ubuntu 24.04 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nID=ubuntu\nID_LIKE=debian\n' : 'NAME="Rocky Linux"\nVERSION="9.4 (Blue Onyx)"\nID="rocky"\nID_LIKE="rhel centos fedora"\nPRETTY_NAME="Rocky Linux 9.4 (Blue Onyx)"\n'),
        hosts: F(`127.0.0.1 localhost\n${ip} ${name}\n192.168.1.20 web01\n192.168.1.30 db01\n`), 'resolv.conf': F('nameserver 192.168.1.1\n'), fstab: F('UUID=8f2c-11 / ext4 defaults 0 1\n'),
        crontab: F('SHELL=/bin/sh\n17 * * * * root run-parts /etc/cron.hourly\n'), systemd: D({ system: D() }), ssh: D(), 'cron.daily': D(), motd: F(''),
        [ub ? 'apt' : 'yum.repos.d']: D(ub ? { 'sources.list': F('deb http://archive.ubuntu.com/ubuntu noble main universe\n') } : { 'rocky.repo': F('[baseos]\nname=Rocky Linux 9 - BaseOS\nenabled=1\n') }), sudoers: F(`root ALL=(ALL:ALL) ALL\n%${adm} ALL=(ALL:ALL) ALL\n`, 0o440),
      }),
      home: D({ student: D(SKEL('student'), 0o750, 'student') }), lib: L('/usr/lib'), media: D(), mnt: D(), opt: D(), proc: D({ cpuinfo: F('processor : 0\nmodel name : Virtual CPU @ 2.60GHz\n'), meminfo: F('MemTotal: 8089600 kB\n'), version: F('Linux version 6.8.0-45-generic\n') }, 0o555),
      root: D(SKEL('root'), 0o700), run: D(), srv: D(), sys: D({}, 0o555), tmp: D({}, 0o1777),
      usr: D({ bin: D(), sbin: D(), lib: D(), local: D({ bin: D(), sbin: D() }), share: D() }),
      var: D({ backups: D(), cache: D({ apt: D() }), lib: D(), log: D(ub ? { syslog: F('', 0o640, 'root', 'adm'), 'auth.log': F('', 0o640, 'root', 'adm'), 'dpkg.log': F('') } : { messages: F('', 0o600), secure: F('', 0o600) }), spool: D(), tmp: D({}, 0o1777), www: D({ html: D() }) }),
    }),
  };
  [['/sbin/init', 'root'], ['/usr/lib/systemd/systemd-journald', 'root'], ['/usr/sbin/NetworkManager --no-daemon', 'root'], ['/usr/sbin/cron -f', 'root']].forEach(([cmd, user], i) => addProc(m, { pid: [1, 312, 640, 702][i], user, cmd, ppid: i ? 1 : 0, mem: 0.2, start: m.boot }));
  if (desktop) [['/usr/bin/gnome-shell', 2.1, 4.6, 1650], ['/usr/libexec/gnome-terminal-server', 0.4, 0.9, 2098]].forEach(([cmd, cpu, mem, pid]) => addProc(m, { pid, user: 'student', cmd, cpu, mem, tty: 'tty2', start: m.boot }));
  addProc(m, { pid: 2140, user: 'student', cmd: '-bash', tty: 'pts/0', mem: 0.1 });
  m.svcs.cron = { d: 'Regular background program processing daemon', user: 'root', cmd: '/usr/sbin/cron -f', st: 'active', en: true, pid: 702, since: m.boot };
  if (!ub) { m.svcs.crond = m.svcs.cron; delete m.svcs.cron; m.svcs.crond.d = 'Command Scheduler'; m.svcs.firewalld = { d: 'firewalld - dynamic firewall daemon', user: 'root', cmd: '/usr/sbin/firewalld --nofork', st: 'inactive', en: true }; svcStart(m, 'firewalld'); }
  jlog(m, 'kernel', 'kernel', 'Linux version 6.8.0-45-generic (buildd@lcy02)', 6, 3600); jlog(m, 'systemd', 'systemd', 'Reached target multi-user.target - Multi-User System.', 6, 3590);
  for (const p of pkgs) installPkg(m, p);
  linkBins(m); syncUsers(m); return m;
}
function makeWorld() {
  const w = { hosts: {} };
  w.hosts.laptop = makeMachine('laptop', 'ubuntu', { ip: '192.168.1.10', desktop: true, pkgs: ['nano', 'vim', 'curl', 'ufw', 'zip', 'unzip', 'rsync', 'firefox'] });
  w.hosts.web01 = makeMachine('web01', 'ubuntu', { ip: '192.168.1.20', pkgs: ['nano', 'vim', 'curl', 'ufw', 'rsync', 'zip', 'unzip', 'openssh-server'] });
  w.hosts.db01 = makeMachine('db01', 'rocky', { ip: '192.168.1.30', pkgs: ['nano', 'vim', 'curl', 'rsync', 'zip', 'unzip', 'openssh-server'] });
  w.hosts.db01.svcs.sshd.en = true; svcStart(w.hosts.db01, 'sshd');
  w.hosts.web01.fresh = w.hosts.db01.fresh = true;
  const h = w.hosts.laptop.root.c.home.c.student.c, u = 'student';
  const d = (c = {}) => D(c, 0o755, u), f = t => F(t, 0o644, u);
  Object.assign(h, {
    Desktop: d(), Documents: d({
      'welcome.txt': f('Welcome to Linux!\nThis is your home directory.\nNothing you do here can hurt your real computer.\n'),
      'notes.txt': f('Meeting on Sunday 10:00\nCall the vendor\nRenew the server license\nBackup the web server\n'),
      reports: d({ 'january.txt': f('Sales: 1200\nCost: 800\n'), 'february.txt': f('Sales: 1500\nCost: 950\n'), 'march.txt': f('Sales: 1100\nCost: 700\n') }),
    }),
    Downloads: d({ 'photo1.jpg': { ...f('\xff\xd8JFIF'), sz: 2400000 }, 'photo2.jpg': { ...f('\xff\xd8JFIF'), sz: 3100000 }, 'invoice.pdf': { ...f('%PDF-1.7'), sz: 184000 }, 'setup.log': f('starting setup\nchecking disk\nWARNING: low battery\nsetup finished\n') }),
    Music: d(), Pictures: d({ 'wallpaper.png': { ...f('\x89PNG'), sz: 1800000 } }), Videos: d(),
    '.config': d({ 'app.conf': f('theme=dark\nlanguage=en\n') }),
  });
  return w;
}
/* كتابة ملفات وبيئات الدروس */
class Lab {
  constructor(w) { this.w = w; }
  m(h = 'laptop') { return this.w.hosts[h]; }
  fs(h) { return new FS(this.m(h)); }
  node(p, h = 'laptop', follow = true) { return this.fs(h).peek(p, follow); }
  dir(p, o = 'root', mode = 0o755, h = 'laptop', g) { const fs = this.fs(h); let c = ''; for (const s of p.split('/').filter(Boolean)) { c += '/' + s; if (!fs.peek(c)) fs.put(c, D({}, mode, o, g)); } const n = fs.peek(p); n.m = mode; n.o = o; n.g = g || o; return n; }
  file(p, d, o = 'student', mode = 0o644, h = 'laptop', g) { const fs = this.fs(h); if (!fs.peek(dirOf(p))) this.dir(dirOf(p), o, 0o755, h); const n = F(d, mode, o, g || o); fs.put(p, n); return n; }
  user(n, { h = 'laptop', groups = [], pw = 'pass123' } = {}) { const m = this.m(h), id = Math.max(1000, ...Object.values(m.users).map(u => u.uid).filter(x => x < 60000)) + 1; m.users[n] = { uid: id, gid: id, home: '/home/' + n, shell: '/bin/bash', pw, gecos: n }; m.groups[n] = { gid: id, mem: [] }; m.root.c.home.c[n] = D(SKEL(n), 0o750, n); for (const g of groups) this.group(g, h).mem.push(n); syncUsers(m); }
  group(g, h = 'laptop') { const m = this.m(h); if (!m.groups[g]) { m.groups[g] = { gid: Math.max(1000, ...Object.values(m.groups).map(x => x.gid).filter(x => x < 60000)) + 1, mem: [] }; syncUsers(m); } return m.groups[g]; }
}
