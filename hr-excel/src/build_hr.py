# -*- coding: utf-8 -*-
"""Build the HR management macro workbook (Arabic, RTL)."""
import os
import re
import sys
import random
import datetime as dt

import xlsxwriter
from xlsxwriter.utility import xl_rowcol_to_cell, xl_col_to_name

sys.path.insert(0, os.path.dirname(__file__))
import vbaproj

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'HR_Management_System.xlsm')
TODAY = dt.date(2026, 12, 10)
CUR_YEAR = 2026
PAY_MONTH = 12
random.seed(2026)

FONT = 'Arial'
NAVY = '#1F3864'
BLUE = '#2F5597'
MID = '#5B9BD5'
LIGHT = '#DDEBF7'
PALE = '#F3F6FB'
GOLD = '#C9A227'
GREY = '#F2F2F2'
DGREY = '#595959'
RED = '#C00000'
GREEN = '#548235'
PALETTE = ['#2F5597', '#ED7D31', '#5B9BD5', '#70AD47', '#FFC000', '#A5A5A5',
           '#264478', '#9E480E', '#43682B', '#997300']

# ------------------------------------------------------------------ VBA project
def ar_hex(m):
    s = m.group(1)
    if re.fullmatch(r'[0-9A-F]*', s) and len(s) % 4 == 0:
        return m.group(0)
    return 'AR("%s")' % ''.join('%04X' % ord(c) for c in s)


def load_vba(name):
    src = open(os.path.join(HERE, 'vba', name), encoding='utf-8').read()
    src = re.sub(r'AR\("([^"]*)"\)', ar_hex, src)
    bad = [c for c in src if ord(c) > 127]
    assert not bad, (name, bad[:10])
    return src


SHEETS = [  # (codename, title, tab colour)
    ('shHome', 'الرئيسية', NAVY),
    ('shDash', 'لوحة التحكم', GOLD),
    ('shEmp', 'الموظفين', BLUE),
    ('shForm', 'إدخال موظف', BLUE),
    ('shCard', 'ملف الموظف', BLUE),
    ('shLeave', 'الإجازات', '#70AD47'),
    ('shAtt', 'الحضور والجزاءات', '#70AD47'),
    ('shLoan', 'السلف', '#70AD47'),
    ('shPay', 'مسير الرواتب', '#ED7D31'),
    ('shSlip', 'قسيمة الراتب', '#ED7D31'),
    ('shArch', 'أرشيف الرواتب', '#ED7D31'),
    ('shPerf', 'تقييم الأداء', '#7030A0'),
    ('shAlert', 'التنبيهات', RED),
    ('shSet', 'الإعدادات', DGREY),
    ('shCalc', 'حسابات اللوحة', DGREY),
]
SN = {code: title for code, title, _ in SHEETS}


def q(code):
    return "'%s'" % SN[code]


def build_vba_bin(path):
    sheet_code = {}
    for code, _, _ in SHEETS:
        fn = os.path.join(HERE, 'vba', code + '.cls')
        sheet_code[code] = load_vba(code + '.cls') if os.path.exists(fn) else 'Option Explicit\r\n'
    std = [(n, load_vba(n + '.bas')) for n in
           ['modCore', 'modEmployee', 'modOps', 'modPayroll', 'modReports', 'modUI']]
    data = vbaproj.build_vba_project(load_vba('ThisWorkbook.cls'),
                                     [(c, sheet_code[c]) for c, _, _ in SHEETS], std)
    open(path, 'wb').write(data)

# ------------------------------------------------------------------ lists
DEPTS = [
    ('الإدارة العامة', 5, ['مدير عام', 'مساعد إداري', 'سكرتير تنفيذي']),
    ('الموارد البشرية', 8, ['مدير الموارد البشرية', 'أخصائي موارد بشرية', 'أخصائي رواتب', 'منسق توظيف']),
    ('المالية والمحاسبة', 12, ['مدير مالي', 'محاسب أول', 'محاسب', 'أمين صندوق']),
    ('المبيعات', 24, ['مدير مبيعات', 'مشرف مبيعات', 'مندوب مبيعات']),
    ('التسويق', 9, ['مدير تسويق', 'أخصائي تسويق رقمي', 'مصمم جرافيك']),
    ('تقنية المعلومات', 12, ['مدير تقنية المعلومات', 'مهندس شبكات', 'مطور برمجيات', 'فني دعم تقني']),
    ('العمليات', 22, ['مدير العمليات', 'مشرف عمليات', 'منسق عمليات', 'سائق']),
    ('خدمة العملاء', 16, ['مشرف خدمة العملاء', 'موظف خدمة عملاء']),
    ('المشتريات والمخازن', 9, ['مسؤول مشتريات', 'أمين مستودع', 'عامل مستودع']),
    ('الشؤون القانونية', 3, ['مستشار قانوني', 'باحث قانوني']),
]
JOBS = []
for _, _, js in DEPTS:
    for j in js:
        if j not in JOBS:
            JOBS.append(j)
NATS = ['سعودي', 'مصري', 'أردني', 'سوداني', 'هندي', 'باكستاني', 'فلبيني', 'يمني', 'سوري']
CONTRACTS = ['غير محدد المدة', 'محدد المدة', 'مؤقت']
STATUSES = ['على رأس العمل', 'في إجازة', 'موقوف عن العمل', 'منتهي الخدمة']
LEAVE_TYPES = ['سنوية', 'مرضية', 'اضطرارية', 'بدون راتب', 'أمومة', 'زواج', 'وفاة', 'حج']
REQ_STATUS = ['قيد المراجعة', 'معتمدة', 'مرفوضة']
ATT_TYPES = ['غياب', 'تأخير', 'عمل إضافي', 'مكافأة', 'جزاء']
BANKS = ['مصرف الراجحي', 'البنك الأهلي السعودي', 'بنك الرياض', 'البنك السعودي الفرنسي',
         'بنك البلاد', 'بنك الإنماء', 'البنك العربي الوطني']
GENDERS = ['ذكر', 'أنثى']
RATINGS = ['ممتاز', 'جيد جداً', 'جيد', 'مقبول', 'ضعيف']
MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس',
             'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
ALL = 'الكل'

# ------------------------------------------------------------------ sample data
M_FIRST = ['محمد', 'أحمد', 'عبدالله', 'خالد', 'فهد', 'سعد', 'عبدالرحمن', 'سلطان', 'ناصر', 'فيصل',
           'تركي', 'ماجد', 'بندر', 'يوسف', 'إبراهيم', 'عمر', 'علي', 'حسن', 'سامي', 'وليد',
           'هشام', 'طارق', 'زياد', 'مازن', 'راشد', 'نواف', 'بدر', 'عادل', 'كريم', 'مصطفى']
F_FIRST = ['نورة', 'سارة', 'ريم', 'هند', 'لمى', 'منى', 'أمل', 'دانة', 'شهد', 'جواهر',
           'العنود', 'رهف', 'ليلى', 'مها', 'أسماء', 'فاطمة', 'عائشة', 'هيفاء', 'غادة', 'نوف']
FATHERS = ['محمد', 'عبدالله', 'سعد', 'أحمد', 'علي', 'عبدالعزيز', 'صالح', 'حمد', 'سليمان', 'إبراهيم',
           'خالد', 'ناصر', 'عثمان', 'حسين', 'يوسف']
SA_FAM = ['العتيبي', 'القحطاني', 'الشهري', 'الدوسري', 'الغامدي', 'الزهراني', 'المطيري', 'الحربي',
          'السبيعي', 'العنزي', 'الشمري', 'الرشيدي', 'البقمي', 'السهلي', 'العمري', 'الأحمدي']
AR_FAM = ['حسنين', 'عبدالفتاح', 'النجار', 'الخطيب', 'المصري', 'حمدان', 'الحسيني', 'عثمان', 'صالح', 'الكردي']
ASIAN = {'هندي': ['راجيش كومار', 'سانجاي شارما', 'أنيل نير', 'ثوماس جورج', 'فينود مينون'],
         'باكستاني': ['عمران خان', 'آصف علي', 'طارق محمود', 'شاهد إقبال', 'نعيم أختر'],
         'فلبيني': ['مارك سانتوس', 'جوزيف رييس', 'ماريا كروز', 'آنا ريفيرا', 'جون باوتيستا']}


def rnd_date(a, b):
    return a + dt.timedelta(days=random.randint(0, (b - a).days))


def make_employees():
    emps = []
    eid = 1000
    nat_weights = [56, 9, 6, 5, 8, 6, 5, 3, 2]
    for dept, count, jobs in DEPTS:
        for i in range(count):
            eid += 1
            job = jobs[0] if i == 0 else random.choice(jobs[1:] or jobs)
            nat = 'سعودي' if i == 0 and dept in ('الإدارة العامة', 'الموارد البشرية') else \
                random.choices(NATS, nat_weights)[0]
            female_ok = dept not in ('العمليات', 'المشتريات والمخازن') and job not in ('سائق',)
            gender = 'أنثى' if (female_ok and nat in ('سعودي', 'فلبيني', 'مصري', 'أردني') and random.random() < 0.38) else 'ذكر'
            if nat in ASIAN:
                name = random.choice(ASIAN[nat])
                if gender == 'أنثى' and nat != 'فلبيني':
                    gender = 'ذكر'
                if nat == 'فلبيني':
                    gender = 'أنثى' if name.split()[0] in ('ماريا', 'آنا') else 'ذكر'
            else:
                first = random.choice(F_FIRST if gender == 'أنثى' else M_FIRST)
                fam = random.choice(SA_FAM if nat == 'سعودي' else AR_FAM)
                name = '%s %s %s' % (first, random.choice(FATHERS), fam)
            senior = (i == 0)
            age = random.randint(38, 56) if senior else random.randint(22, 52)
            dob = rnd_date(dt.date(CUR_YEAR - age - 1, 1, 1), dt.date(CUR_YEAR - age - 1, 12, 28))
            max_svc = max(0, min(age - 21, 18))
            svc = random.uniform(0.05, max_svc) if max_svc > 0 else 0.1
            hire = TODAY - dt.timedelta(days=int(svc * 365.25))
            if random.random() < 0.06:  # a few new hires on probation
                hire = TODAY - dt.timedelta(days=random.randint(35, 85))
            base = {'مدير': 16000, 'مستشار': 15000, 'مهندس': 11000, 'مطور': 11000, 'محاسب أول': 9500,
                    'أخصائي': 8500, 'مشرف': 8000, 'مسؤول': 7500, 'محاسب': 7500, 'باحث': 7000,
                    'مصمم': 7000, 'منسق': 6500, 'فني': 6000, 'سكرتير': 6500, 'مساعد': 5500,
                    'أمين': 5000, 'مندوب': 5000, 'موظف': 4800, 'سائق': 3500, 'عامل': 3000}
            b = 5000
            for k, v in base.items():
                if job.startswith(k):
                    b = v
                    break
            if job == 'مدير عام':
                b = 32000
            basic = round(b * random.uniform(0.9, 1.25) / 50) * 50
            house = round(basic * 0.25 / 50) * 50
            trans = round(basic * 0.10 / 50) * 50
            other = random.choice([0, 0, 0, 250, 500, 800, 1000]) if not senior else 1500
            contract = 'غير محدد المدة' if nat == 'سعودي' and random.random() < 0.7 else \
                random.choices(CONTRACTS, [20, 75, 5])[0]
            if contract == 'غير محدد المدة':
                cend = None
            else:
                cend = TODAY + dt.timedelta(days=random.randint(-20, 700))
            if nat == 'سعودي':
                nid = '1' + ''.join(random.choice('0123456789') for _ in range(9))
                idexp = TODAY + dt.timedelta(days=random.randint(60, 3000))
            else:
                nid = '2' + ''.join(random.choice('0123456789') for _ in range(9))
                idexp = TODAY + dt.timedelta(days=random.randint(-10, 400))
            status = 'على رأس العمل'
            emps.append(dict(id=eid, name=name, gender=gender, nat=nat, nid=nid, dob=dob, hire=hire,
                             dept=dept, job=job, mgr='', contract=contract, cend=cend, idexp=idexp,
                             status=status, mobile='05' + ''.join(random.choice('0123456789') for _ in range(8)),
                             email='emp%d@company.com' % eid, basic=basic, house=house, trans=trans,
                             other=other, bank=random.choice(BANKS),
                             iban='SA%02d%s' % (random.randint(10, 99), ''.join(random.choice('0123456789') for _ in range(20))),
                             notes=''))
    # managers
    heads = {}
    for e in emps:
        if e['dept'] not in heads:
            heads[e['dept']] = e['name']
    gm = emps[0]['name']
    for e in emps:
        e['mgr'] = gm if e['name'] == heads[e['dept']] else heads[e['dept']]
    emps[0]['mgr'] = '-'
    # statuses
    for idx in random.sample(range(5, len(emps)), 9):
        emps[idx]['status'] = 'في إجازة'
    for idx in random.sample([i for i in range(5, len(emps)) if emps[i]['status'] == 'على رأس العمل'], 1):
        emps[idx]['status'] = 'موقوف عن العمل'
    for idx in random.sample([i for i in range(5, len(emps)) if emps[i]['status'] == 'على رأس العمل'], 4):
        emps[idx]['status'] = 'منتهي الخدمة'
        emps[idx]['notes'] = 'انتهت الخدمة'
    return emps


EMPS = make_employees()
ACTIVE = [e for e in EMPS if e['status'] != 'منتهي الخدمة']


def make_leaves():
    rows = []
    no = 5000
    for e in EMPS:
        n = random.choices([0, 1, 2, 3], [25, 40, 25, 10])[0]
        if e['status'] == 'في إجازة':
            no += 1
            f = TODAY - dt.timedelta(days=random.randint(1, 10))
            rows.append([no, e['id'], 'سنوية', f, f + dt.timedelta(days=random.randint(12, 25)), 'معتمدة', ''])
        for _ in range(n):
            no += 1
            typ = random.choices(LEAVE_TYPES, [60, 18, 8, 4, 1, 2, 3, 1])[0]
            if typ == 'أمومة' and e['gender'] != 'أنثى':
                typ = 'سنوية'
            days = {'سنوية': random.randint(3, 15), 'مرضية': random.randint(1, 5), 'اضطرارية': random.randint(1, 3),
                    'بدون راتب': random.randint(1, 5), 'أمومة': 70, 'زواج': 5, 'وفاة': 5, 'حج': 10}[typ]
            f = rnd_date(dt.date(CUR_YEAR, 1, 5), dt.date(CUR_YEAR, 11, 25))
            rows.append([no, e['id'], typ, f, f + dt.timedelta(days=days - 1), 'معتمدة', ''])
    # upcoming / pending requests
    for e in random.sample(ACTIVE, 7):
        no += 1
        f = TODAY + dt.timedelta(days=random.randint(5, 40))
        rows.append([no, e['id'], random.choice(['سنوية', 'سنوية', 'اضطرارية']), f,
                     f + dt.timedelta(days=random.randint(2, 10)), 'قيد المراجعة', 'بانتظار اعتماد المدير'])
    for e in random.sample(ACTIVE, 2):
        no += 1
        f = TODAY + dt.timedelta(days=random.randint(5, 20))
        rows.append([no, e['id'], 'سنوية', f, f + dt.timedelta(days=20), 'مرفوضة', 'تعارض مع ذروة العمل'])
    # a couple of unpaid leaves inside the payroll month
    for e in random.sample(ACTIVE, 2):
        no += 1
        f = dt.date(CUR_YEAR, PAY_MONTH, random.randint(1, 6))
        rows.append([no, e['id'], 'بدون راتب', f, f + dt.timedelta(days=2), 'معتمدة', ''])
    rows.sort(key=lambda r: r[3])
    for i, r in enumerate(rows):
        r[0] = 5001 + i
    return rows


def make_attendance():
    rows = []
    for e in random.sample(ACTIVE, 60):
        for _ in range(random.randint(1, 3)):
            typ = random.choices(ATT_TYPES, [25, 35, 30, 6, 4])[0]
            d = rnd_date(dt.date(CUR_YEAR, 10, 1), dt.date(CUR_YEAR, 12, 9))
            if d.weekday() in (4, 5):
                d -= dt.timedelta(days=2)
            val = {'غياب': 1, 'تأخير': random.choice([1, 1, 2, 3]), 'عمل إضافي': random.choice([4, 6, 8, 10, 12]),
                   'مكافأة': random.choice([500, 750, 1000]), 'جزاء': random.choice([100, 200, 300])}[typ]
            note = {'غياب': 'غياب بدون عذر', 'تأخير': 'تأخر عن الدوام', 'عمل إضافي': 'إنجاز أعمال نهاية الربع',
                    'مكافأة': 'مكافأة تميز', 'جزاء': 'مخالفة لائحة تنظيم العمل'}[typ]
            rows.append([d, e['id'], typ, val, note])
    rows.sort(key=lambda r: r[0])
    return rows


def make_loans():
    rows = []
    no = 700
    for e in random.sample(ACTIVE, 16):
        no += 1
        amt = random.choice([3000, 5000, 6000, 8000, 10000, 12000])
        n = random.choice([4, 6, 10, 12])
        start = dt.date(CUR_YEAR, random.randint(1, 12), 1)
        paid = start - dt.timedelta(days=random.randint(5, 25))
        rows.append([no, e['id'], paid, amt, n, start, ''])
    return rows


def make_perf():
    rows = []
    for e in ACTIVE:
        base = random.uniform(2.6, 4.8)
        sc = [max(1, min(5, round(base + random.uniform(-0.8, 0.8)))) for _ in range(5)]
        rows.append([e['id'], str(CUR_YEAR), *sc, 'مدير القسم', ''])
    return rows


LEAVES = make_leaves()
ATT = make_attendance()
LOANS = make_loans()
PERF = make_perf()


def make_archive():
    rows = []
    for m in range(1, PAY_MONTH):
        ms = dt.date(CUR_YEAR, m, 1)
        posted = dt.datetime(CUR_YEAR, m, 27, 14, 30)
        for e in EMPS:
            if e['hire'] > dt.date(CUR_YEAR, m, 28):
                continue
            if e['status'] == 'منتهي الخدمة' and m > 9:
                continue
            gross = e['basic'] + e['house'] + e['trans'] + e['other']
            extra = random.choice([0, 0, 0, 0, 250, 400, 600])
            gosi = round(min(e['basic'] + e['house'], 45000) * (0.0975 if e['nat'] == 'سعودي' else 0), 2)
            ded = gosi + random.choice([0, 0, 0, 0, 0, 150, 300])
            rows.append([ms, CUR_YEAR, m, e['id'], e['name'], e['dept'], e['nat'], gross + extra,
                         round(ded, 2), round(gross + extra - ded, 2), posted])
    return rows


ARCH = make_archive()

# ------------------------------------------------------------------ workbook
wb = xlsxwriter.Workbook(OUT, {'default_date_format': 'yyyy/mm/dd'})
wb.set_size(1600, 1000)
wb.set_properties({'title': 'نظام شؤون الموظفين', 'subject': 'HR Management System',
                   'author': 'HR', 'comments': 'Excel macro-enabled HR system'})
vba_bin = os.path.join(HERE, 'vbaProject.bin')
build_vba_bin(vba_bin)
wb.add_vba_project(vba_bin)
wb.set_vba_name('ThisWorkbook')

F = {}


def fmt(key, **kw):
    if key not in F:
        base = {'font_name': FONT, 'font_size': 10, 'valign': 'vcenter', 'reading_order': 2}
        base.update(kw)
        F[key] = wb.add_format(base)
    return F[key]


title_f = fmt('title', bold=True, font_size=18, font_color='white', bg_color=NAVY, align='right', indent=1)
sub_f = fmt('sub', font_size=10, font_color='#D9E1F2', bg_color=NAVY, align='right', indent=1)
band_f = fmt('band', bg_color=NAVY)
hdr_f = fmt('hdr', bold=True, font_color='white', bg_color=BLUE, align='center', text_wrap=True, border=1, border_color='#BFBFBF')
lbl_f = fmt('lbl', bold=True, font_color=NAVY, align='right')
note_f = fmt('note', italic=True, font_color=DGREY, align='right')
inp_f = fmt('inp', bg_color='#FFF9E6', font_color='#0000FF', border=1, border_color='#BFBFBF', align='center', locked=False)
inp_date_f = fmt('inp_date', bg_color='#FFF9E6', font_color='#0000FF', border=1, border_color='#BFBFBF', align='center', num_format='yyyy/mm/dd', locked=False)
inp_num_f = fmt('inp_num', bg_color='#FFF9E6', font_color='#0000FF', border=1, border_color='#BFBFBF', align='center', num_format='#,##0', locked=False)
inp_pct_f = fmt('inp_pct', bg_color='#FFF9E6', font_color='#0000FF', border=1, border_color='#BFBFBF', align='center', num_format='0.00%', locked=False)
cell_f = fmt('cell', align='right')
date_f = fmt('date', num_format='yyyy/mm/dd', align='center')
num_f = fmt('num', num_format='#,##0', align='center')
money_f = fmt('money', num_format='#,##0.00', align='center')
dec_f = fmt('dec', num_format='0.0', align='center')
ctr_f = fmt('ctr', align='center')
txt_f = fmt('txt', align='center', num_format='@')
month_f = fmt('monthf', num_format='mm/yyyy', align='center')
pct_f = fmt('pct', num_format='0%', align='center')

BTN_W, BTN_H = 112, 28


def button(ws, row, col, caption, macro, width=BTN_W, height=BTN_H, x=2, y=2):
    ws.insert_button(row, col, {'macro': macro, 'caption': caption, 'width': width,
                                'height': height, 'x_offset': x, 'y_offset': y})


def button_row(ws, row, col, items, width=BTN_W, height=26, gap=6, y=2):
    for i, (cap, mac) in enumerate(items):
        button(ws, row, col, cap, mac, width=width, height=height, x=4 + i * (width + gap), y=y)


def header_band(ws, title, subtitle, last_col, sub_row=True):
    ws.set_row(0, 38)
    ws.merge_range(0, 0, 0, last_col, title, title_f)
    if sub_row:
        ws.set_row(1, 20)
        ws.merge_range(1, 0, 1, last_col, subtitle, sub_f)


WS = {}
for code, title, color in SHEETS:
    ws = wb.add_worksheet(title)
    ws.set_vba_name(code)
    ws.right_to_left()
    ws.set_tab_color(color)
    ws.hide_gridlines(2)
    WS[code] = ws


def dname(name, ref):
    wb.define_name(name, '=' + ref)


def col_ref(code, col, r1=5, r2=2000):
    c = xl_col_to_name(col)
    return "%s!$%s$%d:$%s$%d" % (q(code), c, r1, c, r2)

# ================================================================== SETTINGS
ws = WS['shSet']
header_band(ws, 'الإعدادات والقوائم', 'الخلايا الصفراء قابلة للتعديل — القوائم تُغذّي القوائم المنسدلة في جميع الأوراق', 18)
ws.set_column('A:A', 2)
ws.set_column('B:B', 38)
ws.set_column('C:C', 18)
ws.set_column('D:D', 2)
ws.set_column('E:R', 20)
ws.write('B4', 'الإعدادات العامة', hdr_f)
ws.write('C4', 'القيمة', hdr_f)
settings = [
    ('اسم المنشأة', 'CompanyName', 'شركة النخبة للتجارة والخدمات', inp_f),
    ('سنة احتساب الإجازات', 'CurYear', CUR_YEAR, inp_f),
    ('نسبة التأمينات - حصة الموظف السعودي', 'GosiSaudi', 0.0975, inp_pct_f),
    ('نسبة التأمينات - حصة الموظف غير السعودي', 'GosiNonSaudi', 0, inp_pct_f),
    ('الحد الأعلى لأجر الاشتراك في التأمينات', 'GosiCap', 45000, inp_num_f),
    ('معامل أجر العمل الإضافي', 'OTRate', 1.5, inp_f),
    ('ساعات العمل اليومية', 'WorkHours', 8, inp_f),
    ('أيام الشهر لاحتساب الأجر اليومي', 'MonthDays', 30, inp_f),
    ('مهلة التنبيه المسبق (بالأيام)', 'AlertDays', 60, inp_f),
    ('رصيد الإجازة السنوية (أقل من 5 سنوات خدمة)', 'LeaveBase', 21, inp_f),
    ('رصيد الإجازة السنوية (5 سنوات فأكثر)', 'LeaveSenior', 30, inp_f),
    ('العملة', 'Currency', 'ريال', inp_f),
]
for i, (lbl, nm, val, f) in enumerate(settings):
    r = 4 + i
    ws.write(r, 1, lbl, fmt('setlbl', align='right', border=1, border_color='#BFBFBF', bg_color=PALE))
    ws.write(r, 2, val, f)
    dname(nm, "%s!$C$%d" % (q('shSet'), r + 1))
r = 4 + len(settings)
ws.write(r, 1, 'بداية شهر المسير (تلقائي)', fmt('setlbl'))
ws.write_formula(r, 2, '=DATE(PayYear,PayMonth,1)', fmt('setcalc', num_format='yyyy/mm/dd', align='center', border=1, border_color='#BFBFBF', bg_color=GREY))
dname('MStart', "%s!$C$%d" % (q('shSet'), r + 1))
ws.write(r + 1, 1, 'نهاية شهر المسير (تلقائي)', fmt('setlbl'))
ws.write_formula(r + 1, 2, '=EOMONTH(MStart,0)', fmt('setcalc'))
dname('MEnd', "%s!$C$%d" % (q('shSet'), r + 2))
notes = [
    'ملاحظات:',
    '• نسبة التأمينات تُطبّق على (الأساسي + السكن) بحد أعلى قابل للتعديل.',
    '• أجر الساعة = إجمالي الراتب الثابت ÷ أيام الشهر ÷ ساعات العمل.',
    '• مكافأة نهاية الخدمة: نصف شهر عن كل سنة من الخمس الأولى وشهر كامل لما بعدها (حالة الاستحقاق الكامل).',
    '• يمكن إعادة تسمية عناصر القوائم، ويمكن إضافة عناصر جديدة أسفل كل قائمة.',
    '• العناصر الأساسية (أول عناصر الحالات والإجازات والحركات) مرتبطة بالمعادلات: عدّل نصها فقط ولا تحذفها.',
    '• كلمة مرور قفل الأوراق: 1234 (من زر القفل في الرئيسية).',
]
for i, n in enumerate(notes):
    ws.write(r + 4 + i, 1, n, note_f if i else lbl_f)

lists = [
    ('E', 'الأقسام', [d for d, _, _ in DEPTS], 'lstDept'),
    ('F', 'المسميات الوظيفية', JOBS, 'lstJob'),
    ('G', 'الجنسيات', NATS, 'lstNat'),
    ('H', 'أنواع العقود', CONTRACTS, 'lstContract'),
    ('I', 'حالات الموظف', STATUSES, 'lstStatus'),
    ('J', 'أنواع الإجازات', LEAVE_TYPES, 'lstLeaveType'),
    ('K', 'حالات الطلبات', REQ_STATUS, 'lstReq'),
    ('L', 'أنواع حركات الحضور', ATT_TYPES, 'lstAtt'),
    ('M', 'البنوك', BANKS, 'lstBank'),
    ('N', 'الجنس', GENDERS, 'lstGender'),
    ('O', 'التقديرات', RATINGS, 'lstRating'),
]
for col, head, items, nm in lists:
    ws.write('%s4' % col, head, hdr_f)
    for i, it in enumerate(items):
        ws.write('%s%d' % (col, 5 + i), it, inp_f)
    for i in range(len(items), 40):
        ws.write_blank('%s%d' % (col, 5 + i), None, inp_f)
    dname(nm, "OFFSET(%s!$%s$5,0,0,MAX(1,COUNTIF(%s!$%s$5:$%s$44,\"?*\")),1)" % (q('shSet'), col, q('shSet'), col, col))
# lists with "All"
ws.write('P4', 'فلتر الأقسام', hdr_f)
ws.write('P5', ALL, fmt('allf', align='center', bg_color=GREY, border=1, border_color='#BFBFBF'))
for i in range(40):
    ws.write_formula('P%d' % (6 + i), '=IF(E%d="","",E%d)' % (5 + i, 5 + i), fmt('setcalc2', align='center', bg_color=GREY))
dname('lstDeptAll', "OFFSET(%s!$P$5,0,0,1+COUNTIF(%s!$E$5:$E$44,\"?*\"),1)" % (q('shSet'), q('shSet')))
ws.write('Q4', 'فلتر الجنسية', hdr_f)
ws.write('Q5', ALL, F['allf'])
ws.write_formula('Q6', '=G5', F['setcalc2'])
ws.write('Q7', 'غير سعودي', F['allf'])
dname('lstNatAll', "%s!$Q$5:$Q$7" % q('shSet'))
ws.write('R4', 'فلتر الحالة', hdr_f)
ws.write('R5', ALL, F['allf'])
for i in range(4):
    ws.write_formula('R%d' % (6 + i), '=I%d' % (5 + i), F['setcalc2'])
dname('lstStatusAll', "%s!$R$5:$R$9" % q('shSet'))
dname('AllLabel', "%s!$P$5" % q('shSet'))
dname('NatOther', "%s!$Q$7" % q('shSet'))
# key list items used by formulas and macros
keys = {'StActive': 'I5', 'StLeave': 'I6', 'StSusp': 'I7', 'StTerm': 'I8',
        'LvAnnual': 'J5', 'LvSick': 'J6', 'LvUnpaid': 'J8',
        'ReqPending': 'K5', 'ReqApproved': 'K6', 'ReqRejected': 'K7',
        'AtAbs': 'L5', 'AtLate': 'L6', 'AtOT': 'L7', 'AtBonus': 'L8', 'AtPen': 'L9',
        'NatSaudi': 'G5'}
for nm, cell in keys.items():
    c = re.match(r'([A-Z]+)(\d+)', cell)
    dname(nm, "%s!$%s$%s" % (q('shSet'), c.group(1), c.group(2)))
ws.freeze_panes(4, 0)

# ================================================================== EMPLOYEES
ws = WS['shEmp']
EMP_COLS = [  # header, width, kind, data key / formula
    ('الرقم الوظيفي', 11, 'id', 'id'),
    ('الاسم الكامل', 26, 'txt', 'name'),
    ('الجنس', 8, 'ctr', 'gender'),
    ('الجنسية', 10, 'ctr', 'nat'),
    ('رقم الهوية أو الإقامة', 14, 'txtc', 'nid'),
    ('تاريخ الميلاد', 12, 'date', 'dob'),
    ('العمر', 7, 'f_num', '=IF(tblEmp[@[تاريخ الميلاد]]="","",DATEDIF(tblEmp[@[تاريخ الميلاد]],TODAY(),"y"))'),
    ('تاريخ التعيين', 12, 'date', 'hire'),
    ('سنوات الخدمة', 9, 'f_dec', '=IF(tblEmp[@[تاريخ التعيين]]="","",ROUND(YEARFRAC(tblEmp[@[تاريخ التعيين]],TODAY(),1),1))'),
    ('القسم', 17, 'ctr', 'dept'),
    ('المسمى الوظيفي', 20, 'ctr', 'job'),
    ('المدير المباشر', 22, 'txt', 'mgr'),
    ('نوع العقد', 13, 'ctr', 'contract'),
    ('تاريخ انتهاء العقد', 12, 'date', 'cend'),
    ('انتهاء الهوية أو الإقامة', 12, 'date', 'idexp'),
    ('الحالة', 13, 'ctr', 'status'),
    ('الجوال', 12, 'txtc', 'mobile'),
    ('البريد الإلكتروني', 22, 'txt', 'email'),
    ('الراتب الأساسي', 11, 'num', 'basic'),
    ('بدل السكن', 10, 'num', 'house'),
    ('بدل النقل', 10, 'num', 'trans'),
    ('بدلات أخرى', 10, 'num', 'other'),
    ('إجمالي الراتب', 12, 'f_num', '=N(tblEmp[@[الراتب الأساسي]])+N(tblEmp[@[بدل السكن]])+N(tblEmp[@[بدل النقل]])+N(tblEmp[@[بدلات أخرى]])'),
    ('البنك', 18, 'ctr', 'bank'),
    ('رقم الآيبان', 27, 'txtc', 'iban'),
    ('رصيد الإجازة المستحق', 10, 'f_num', '=IF(tblEmp[@[سنوات الخدمة]]="","",IF(tblEmp[@[سنوات الخدمة]]>=5,LeaveSenior,LeaveBase))'),
    ('الإجازات المستخدمة', 10, 'f_num', '=SUMIFS(L_Days,L_ID,tblEmp[@[الرقم الوظيفي]],L_Type,LvAnnual,L_Status,ReqApproved,L_Year,CurYear)'),
    ('رصيد الإجازة المتبقي', 10, 'f_num', '=IF(tblEmp[@[رصيد الإجازة المستحق]]="","",tblEmp[@[رصيد الإجازة المستحق]]-tblEmp[@[الإجازات المستخدمة]])'),
    ('مكافأة نهاية الخدمة', 13, 'f_num', '=IF(OR(tblEmp[@[سنوات الخدمة]]="",tblEmp[@[إجمالي الراتب]]=0),"",ROUND(IF(tblEmp[@[سنوات الخدمة]]<=5,tblEmp[@[إجمالي الراتب]]/2*tblEmp[@[سنوات الخدمة]],tblEmp[@[إجمالي الراتب]]/2*5+tblEmp[@[إجمالي الراتب]]*(tblEmp[@[سنوات الخدمة]]-5)),0))'),
    ('ملاحظات', 22, 'txt', 'notes'),
    ('ترتيب نشط', 6, 'f_hid', '=IF(OR(tblEmp[@[الرقم الوظيفي]]="",tblEmp[@[الحالة]]=StTerm),"",COUNTIF(OFFSET($P$4,1,0,ROW()-ROW($P$4),1),"<>"&StTerm))'),
]
assert EMP_COLS[15][0] == 'الحالة' and xl_col_to_name(15) == 'P'
NE = len(EMP_COLS)
last_col = NE - 1
header_band(ws, 'سجل الموظفين', '', last_col, sub_row=False)
ws.set_row(1, 30)
ws.set_row(2, 30)
ws.write('A2', 'بحث (اسم/رقم):', lbl_f)
ws.write('B2', '', inp_f)
dname('EmpSearch', "%s!$B$2" % q('shEmp'))
ws.write('C2', 'القسم:', lbl_f)
ws.merge_range('D2:E2', ALL, inp_f)
dname('EmpDeptFilter', "%s!$D$2" % q('shEmp'))
ws.data_validation('D2', {'validate': 'list', 'source': '=lstDeptAll'})
ws.write('F2', 'الحالة:', lbl_f)
ws.merge_range('G2:H2', ALL, inp_f)
dname('EmpStatusFilter', "%s!$G$2" % q('shEmp'))
ws.data_validation('G2', {'validate': 'list', 'source': '=lstStatusAll'})
ws.write('A3', 'انقر نقراً مزدوجاً على الرقم الوظيفي لفتح السجل في نموذج الإدخال', note_f)

kind_fmt = {'id': fmt('idf', align='center', bold=True, font_color=NAVY), 'txt': cell_f, 'ctr': ctr_f,
            'txtc': txt_f, 'date': date_f, 'num': num_f, 'f_num': fmt('fnum', num_format='#,##0', align='center', bg_color=PALE),
            'f_dec': fmt('fdec', num_format='0.0', align='center', bg_color=PALE), 'f_hid': ctr_f}
for i, (h, w, k, _) in enumerate(EMP_COLS):
    ws.set_column(i, i, w, kind_fmt[k], {'hidden': k == 'f_hid'})
data = []
for e in EMPS:
    row = []
    for h, w, k, key in EMP_COLS:
        if k.startswith('f_'):
            row.append(None)
        else:
            row.append(e[key])
    data.append(row)
cols = []
for h, w, k, key in EMP_COLS:
    c = {'header': h, 'header_format': hdr_f, 'format': kind_fmt[k]}
    if k.startswith('f_'):
        c['formula'] = key
    cols.append(c)
EMP_HDR = 3  # header row index (row 4)
emp_last = EMP_HDR + len(EMPS)
ws.add_table(EMP_HDR, 0, emp_last, last_col, {'name': 'tblEmp', 'columns': cols, 'data': data,
                                              'style': 'Table Style Medium 2', 'autofilter': True})
ws.set_row(EMP_HDR, 42)
ws.freeze_panes(EMP_HDR + 1, 2)
for r, e in enumerate(EMPS):
    for ci, (h, w, k, key) in enumerate(EMP_COLS):
        if k == 'date':
            v = e[key]
            if v:
                ws.write_datetime(EMP_HDR + 1 + r, ci, dt.datetime.combine(v, dt.time()), date_f)
            else:
                ws.write_blank(EMP_HDR + 1 + r, ci, None, date_f)
        elif k == 'txtc':
            ws.write_string(EMP_HDR + 1 + r, ci, e[key], txt_f)
# names for employee columns
EN = ['E_ID', 'E_Name', 'E_Gender', 'E_Nat', 'E_NID', 'E_DOB', 'E_Age', 'E_Hire', 'E_Svc', 'E_Dept', 'E_Job',
      'E_Mgr', 'E_Contract', 'E_CEnd', 'E_IDExp', 'E_Status', 'E_Mobile', 'E_Email', 'E_Basic', 'E_House',
      'E_Trans', 'E_Other', 'E_Total', 'E_Bank', 'E_IBAN', 'E_Ent', 'E_Used', 'E_Rem', 'E_EOS', 'E_Notes', 'E_Act']
assert len(EN) == NE
for i, nm in enumerate(EN):
    dname(nm, col_ref('shEmp', i))
dname('lstEmpID', "OFFSET(%s!$A$5,0,0,MAX(1,COUNT(E_ID)),1)" % q('shEmp'))
# validation inside the table
DV_ROWS = (EMP_HDR + 1, 1999)
for name, colidx in [('lstGender', 2), ('lstNat', 3), ('lstDept', 9), ('lstJob', 10), ('lstContract', 12),
                     ('lstStatus', 15), ('lstBank', 23)]:
    ws.data_validation(DV_ROWS[0], colidx, DV_ROWS[1], colidx, {'validate': 'list', 'source': '=' + name})
for colidx in (5, 7, 13, 14):
    ws.data_validation(DV_ROWS[0], colidx, DV_ROWS[1], colidx, {'validate': 'date', 'criteria': '>', 'value': dt.date(1940, 1, 1),
                                                                 'error_message': 'أدخل تاريخاً صحيحاً'})
for colidx in range(18, 22):
    ws.data_validation(DV_ROWS[0], colidx, DV_ROWS[1], colidx, {'validate': 'decimal', 'criteria': '>=', 'value': 0,
                                                                 'error_message': 'أدخل مبلغاً صحيحاً'})
ws.data_validation(DV_ROWS[0], 0, DV_ROWS[1], 0, {'validate': 'custom', 'value': '=COUNTIF($A:$A,A5)=1',
                                                   'error_title': 'رقم مكرر', 'error_message': 'الرقم الوظيفي مستخدم مسبقاً'})
# conditional formats
red_f = wb.add_format({'bg_color': '#F8CBAD', 'font_color': '#9C0006'})
amber_f = wb.add_format({'bg_color': '#FFE699', 'font_color': '#7F6000'})
green_f = wb.add_format({'bg_color': '#C6EFCE', 'font_color': '#006100'})
grey_f = wb.add_format({'font_color': '#808080', 'bg_color': '#EDEDED'})
blue_f = wb.add_format({'bg_color': '#DDEBF7', 'font_color': '#1F3864'})
rng_all = 'A5:%s2000' % xl_col_to_name(last_col)
ws.conditional_format(rng_all, {'type': 'formula', 'criteria': '=AND($A5<>"",$P5=StTerm)', 'format': grey_f})
ws.conditional_format('P5:P2000', {'type': 'formula', 'criteria': '=P5=StLeave', 'format': amber_f})
ws.conditional_format('P5:P2000', {'type': 'formula', 'criteria': '=P5=StSusp', 'format': red_f})
ws.conditional_format('P5:P2000', {'type': 'formula', 'criteria': '=P5=StActive', 'format': green_f})
for c in ('N', 'O'):
    ws.conditional_format('%s5:%s2000' % (c, c), {'type': 'formula', 'criteria': '=AND(%s5<>"",%s5<TODAY(),$P5<>StTerm)' % (c, c), 'format': red_f})
    ws.conditional_format('%s5:%s2000' % (c, c), {'type': 'formula', 'criteria': '=AND(%s5<>"",%s5<=TODAY()+AlertDays,$P5<>StTerm)' % (c, c), 'format': amber_f})
ws.conditional_format('AB5:AB2000', {'type': 'formula', 'criteria': '=AND(AB5<>"",AB5<0)', 'format': red_f})
btns = [('بحث وتصفية', 'EmpApplyFilter'), ('إلغاء التصفية', 'EmpClearFilter'), ('إضافة موظف', 'AddNewEmployee'),
        ('تعديل المحدد', 'EmpOpenSelected'), ('ترتيب حسب القسم', 'EmpSortByDept'), ('ترتيب حسب الرقم', 'EmpSortByID'),
        ('تصدير لملف جديد', 'ExportEmployees'), ('الرئيسية', 'GoHome')]
button_row(ws, 1, 9, btns[:4], width=130)
button_row(ws, 2, 9, btns[4:], width=130)

# ================================================================== LEAVES
def lookup(tbl, idcol, target):
    return '=IFERROR(INDEX(%s,MATCH(%s[@[%s]],E_ID,0))&"","")' % (target, tbl, idcol)


def simple_sheet(code, title, subtitle, tname, cols, rows, buttons_, widths, names, hdr=3):
    ws = WS[code]
    last = len(cols) - 1
    header_band(ws, title, subtitle, last)
    ws.set_row(2, 32)
    button_row(ws, 2, 0, buttons_, width=125)
    data = []
    for r in rows:
        it = iter(r)
        data.append([None if 'formula' in c else next(it) for c in cols])
    for c in cols:
        c.setdefault('header_format', hdr_f)
    ws.add_table(hdr, 0, hdr + max(1, len(rows)), last, {'name': tname, 'columns': cols, 'data': data,
                                                         'style': 'Table Style Medium 2'})
    ws.set_row(hdr, 36)
    for i, w in enumerate(widths):
        ws.set_column(i, i, abs(w), None, {'hidden': w < 0})
    ws.freeze_panes(hdr + 1, 0)
    for nm, ci in names.items():
        dname(nm, col_ref(code, ci, hdr + 2, 6000))
    return ws


def dated(rows, idxs):
    out = []
    for r in rows:
        r = list(r)
        for i in idxs:
            if isinstance(r[i], dt.date) and not isinstance(r[i], dt.datetime):
                r[i] = dt.datetime.combine(r[i], dt.time())
        out.append(r)
    return out


lv_cols = [
    {'header': 'رقم الطلب', 'format': ctr_f},
    {'header': 'الرقم الوظيفي', 'format': fmt('idf')},
    {'header': 'اسم الموظف', 'format': cell_f, 'formula': lookup('tblLeave', 'الرقم الوظيفي', 'E_Name')},
    {'header': 'القسم', 'format': ctr_f, 'formula': lookup('tblLeave', 'الرقم الوظيفي', 'E_Dept')},
    {'header': 'نوع الإجازة', 'format': ctr_f},
    {'header': 'من تاريخ', 'format': date_f},
    {'header': 'إلى تاريخ', 'format': date_f},
    {'header': 'عدد الأيام', 'format': F['fnum'], 'formula': '=IF(OR(tblLeave[@[من تاريخ]]="",tblLeave[@[إلى تاريخ]]=""),"",tblLeave[@[إلى تاريخ]]-tblLeave[@[من تاريخ]]+1)'},
    {'header': 'حالة الطلب', 'format': ctr_f},
    {'header': 'رصيد السنوية المتبقي', 'format': F['fnum'], 'formula': '=IFERROR(INDEX(E_Rem,MATCH(tblLeave[@[الرقم الوظيفي]],E_ID,0)),"")'},
    {'header': 'ملاحظات', 'format': cell_f},
    {'header': 'السنة', 'format': ctr_f, 'formula': '=IF(tblLeave[@[من تاريخ]]="","",YEAR(tblLeave[@[من تاريخ]]))'},
    {'header': 'أيام ضمن شهر المسير', 'format': ctr_f, 'formula': '=IF(OR(tblLeave[@[من تاريخ]]="",tblLeave[@[إلى تاريخ]]=""),0,MAX(0,MIN(tblLeave[@[إلى تاريخ]],MEnd)-MAX(tblLeave[@[من تاريخ]],MStart)+1))'},
]
ws = simple_sheet('shLeave', 'إدارة الإجازات', 'أضف الطلب ثم حدد صفه واضغط اعتماد أو رفض — الأرصدة تتحدث تلقائياً في سجل الموظفين',
                  'tblLeave', lv_cols, dated(LEAVES, [3, 4]),
                  [('طلب إجازة جديد', 'NewLeave'), ('اعتماد المحدد', 'ApproveLeave'), ('رفض المحدد', 'RejectLeave'),
                   ('تصدير PDF', 'ExportActivePDF'), ('الرئيسية', 'GoHome')],
                  [11, 12, 26, 17, 12, 12, 12, 9, 13, 12, 28, 8, 10],
                  {'L_No': 0, 'L_ID': 1, 'L_Dept': 3, 'L_Type': 4, 'L_From': 5, 'L_To': 6, 'L_Days': 7,
                   'L_Status': 8, 'L_Year': 11, 'L_InMonth': 12})
R0, R1 = 4, 5999
ws.data_validation(R0, 1, R1, 1, {'validate': 'list', 'source': '=lstEmpID'})
ws.data_validation(R0, 4, R1, 4, {'validate': 'list', 'source': '=lstLeaveType'})
ws.data_validation(R0, 8, R1, 8, {'validate': 'list', 'source': '=lstReq'})
ws.data_validation(R0, 6, R1, 6, {'validate': 'custom', 'value': '=OR(G5="",G5>=F5)', 'error_message': 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية'})
ws.conditional_format('I5:I6000', {'type': 'formula', 'criteria': '=I5=ReqApproved', 'format': green_f})
ws.conditional_format('I5:I6000', {'type': 'formula', 'criteria': '=I5=ReqPending', 'format': amber_f})
ws.conditional_format('I5:I6000', {'type': 'formula', 'criteria': '=I5=ReqRejected', 'format': red_f})
ws.conditional_format('J5:J6000', {'type': 'formula', 'criteria': '=AND(J5<>"",J5<0)', 'format': red_f})

# ================================================================== ATTENDANCE
at_cols = [
    {'header': 'التاريخ', 'format': date_f},
    {'header': 'الرقم الوظيفي', 'format': fmt('idf')},
    {'header': 'اسم الموظف', 'format': cell_f, 'formula': lookup('tblAtt', 'الرقم الوظيفي', 'E_Name')},
    {'header': 'القسم', 'format': ctr_f, 'formula': lookup('tblAtt', 'الرقم الوظيفي', 'E_Dept')},
    {'header': 'نوع الحركة', 'format': ctr_f},
    {'header': 'القيمة', 'format': fmt('num2', num_format='#,##0.##', align='center')},
    {'header': 'الوحدة', 'format': ctr_f, 'formula': '=IF(tblAtt[@[نوع الحركة]]="","",IF(tblAtt[@[نوع الحركة]]=AtAbs,"يوم",IF(OR(tblAtt[@[نوع الحركة]]=AtLate,tblAtt[@[نوع الحركة]]=AtOT),"ساعة",Currency)))'},
    {'header': 'ملاحظات', 'format': cell_f},
    {'header': 'شهر الحركة', 'format': month_f, 'formula': '=IF(tblAtt[@[التاريخ]]="","",DATE(YEAR(tblAtt[@[التاريخ]]),MONTH(tblAtt[@[التاريخ]]),1))'},
]
att_rows = [[r[0], r[1], r[2], r[3], r[4]] for r in ATT]
ws = simple_sheet('shAtt', 'الحضور والعمل الإضافي والجزاءات', 'الغياب بالأيام • التأخير والعمل الإضافي بالساعات • المكافأة والجزاء بالمبلغ — تُحتسب تلقائياً في مسير شهر الحركة',
                  'tblAtt', at_cols, dated(att_rows, [0]),
                  [('حركة جديدة', 'NewAttendance'), ('تصدير PDF', 'ExportActivePDF'), ('الرئيسية', 'GoHome')],
                  [12, 12, 26, 17, 12, 9, 8, 30, 11],
                  {'A_ID': 1, 'A_Dept': 3, 'A_Type': 4, 'A_Val': 5, 'A_Month': 8})
ws.data_validation(R0, 1, R1, 1, {'validate': 'list', 'source': '=lstEmpID'})
ws.data_validation(R0, 4, R1, 4, {'validate': 'list', 'source': '=lstAtt'})
ws.data_validation(R0, 5, R1, 5, {'validate': 'decimal', 'criteria': '>', 'value': 0})
ws.conditional_format('E5:E6000', {'type': 'formula', 'criteria': '=OR(E5=AtAbs,E5=AtPen)', 'format': red_f})
ws.conditional_format('E5:E6000', {'type': 'formula', 'criteria': '=E5=AtLate', 'format': amber_f})
ws.conditional_format('E5:E6000', {'type': 'formula', 'criteria': '=OR(E5=AtOT,E5=AtBonus)', 'format': green_f})

# ================================================================== LOANS
ln_cols = [
    {'header': 'رقم السلفة', 'format': ctr_f},
    {'header': 'الرقم الوظيفي', 'format': fmt('idf')},
    {'header': 'اسم الموظف', 'format': cell_f, 'formula': lookup('tblLoan', 'الرقم الوظيفي', 'E_Name')},
    {'header': 'تاريخ الصرف', 'format': date_f},
    {'header': 'مبلغ السلفة', 'format': num_f},
    {'header': 'عدد الأقساط', 'format': ctr_f},
    {'header': 'القسط الشهري', 'format': fmt('fmoney', num_format='#,##0.00', align='center', bg_color=PALE),
     'formula': '=IF(OR(tblLoan[@[مبلغ السلفة]]="",N(tblLoan[@[عدد الأقساط]])=0),"",ROUND(tblLoan[@[مبلغ السلفة]]/tblLoan[@[عدد الأقساط]],2))'},
    {'header': 'شهر بدء الخصم', 'format': month_f},
    {'header': 'شهر آخر قسط', 'format': fmt('fmonth', num_format='mm/yyyy', align='center', bg_color=PALE),
     'formula': '=IF(OR(tblLoan[@[شهر بدء الخصم]]="",N(tblLoan[@[عدد الأقساط]])=0),"",EDATE(DATE(YEAR(tblLoan[@[شهر بدء الخصم]]),MONTH(tblLoan[@[شهر بدء الخصم]]),1),tblLoan[@[عدد الأقساط]]-1))'},
    {'header': 'الأقساط المخصومة', 'format': F['fnum'],
     'formula': '=IF(tblLoan[@[شهر بدء الخصم]]="",0,MAX(0,MIN(tblLoan[@[عدد الأقساط]],(YEAR(MStart)-YEAR(tblLoan[@[شهر بدء الخصم]]))*12+MONTH(MStart)-MONTH(tblLoan[@[شهر بدء الخصم]])+1)))'},
    {'header': 'المبلغ المتبقي', 'format': F['fnum'],
     'formula': '=IF(tblLoan[@[مبلغ السلفة]]="","",IF(tblLoan[@[الأقساط المخصومة]]>=tblLoan[@[عدد الأقساط]],0,tblLoan[@[مبلغ السلفة]]-tblLoan[@[القسط الشهري]]*tblLoan[@[الأقساط المخصومة]]))'},
    {'header': 'الحالة', 'format': ctr_f,
     'formula': '=IF(tblLoan[@[مبلغ السلفة]]="","",IF(tblLoan[@[المبلغ المتبقي]]=0,"مسددة",IF(tblLoan[@[الأقساط المخصومة]]=0,"لم يبدأ الخصم","قائمة")))'},
    {'header': 'ملاحظات', 'format': cell_f},
    {'header': 'بداية الخصم', 'format': month_f,
     'formula': '=IF(tblLoan[@[شهر بدء الخصم]]="","",DATE(YEAR(tblLoan[@[شهر بدء الخصم]]),MONTH(tblLoan[@[شهر بدء الخصم]]),1))'},
]
ln_rows = [[r[0], r[1], r[2], r[3], r[4], r[5], r[6]] for r in LOANS]
ws = simple_sheet('shLoan', 'السلف والقروض', 'يُخصم القسط تلقائياً من مسير كل شهر يقع بين شهر بدء الخصم وشهر آخر قسط',
                  'tblLoan', ln_cols, dated(ln_rows, [2, 5]),
                  [('سلفة جديدة', 'NewLoan'), ('تصدير PDF', 'ExportActivePDF'), ('الرئيسية', 'GoHome')],
                  [10, 12, 26, 12, 12, 10, 12, 12, 12, 11, 12, 13, 24, -10],
                  {'Ln_ID': 1, 'Ln_Amt': 4, 'Ln_Inst': 6, 'Ln_End': 8, 'Ln_Rem': 10, 'Ln_Start': 13})
ws.data_validation(R0, 1, R1, 1, {'validate': 'list', 'source': '=lstEmpID'})
ws.data_validation(R0, 5, R1, 5, {'validate': 'integer', 'criteria': 'between', 'minimum': 1, 'maximum': 60})
ws.conditional_format('L5:L6000', {'type': 'cell', 'criteria': '==', 'value': '"مسددة"', 'format': green_f})
ws.conditional_format('L5:L6000', {'type': 'cell', 'criteria': '==', 'value': '"قائمة"', 'format': amber_f})

# ================================================================== PERFORMANCE
crit = ['الإنتاجية', 'جودة العمل', 'الالتزام والانضباط', 'العمل الجماعي', 'المبادرة والتطوير']
pf_cols = [
    {'header': 'الرقم الوظيفي', 'format': fmt('idf')},
    {'header': 'اسم الموظف', 'format': cell_f, 'formula': lookup('tblPerf', 'الرقم الوظيفي', 'E_Name')},
    {'header': 'القسم', 'format': ctr_f, 'formula': lookup('tblPerf', 'الرقم الوظيفي', 'E_Dept')},
    {'header': 'فترة التقييم', 'format': txt_f},
] + [{'header': c, 'format': ctr_f} for c in crit] + [
    {'header': 'المتوسط', 'format': fmt('fdec2', num_format='0.00', align='center', bg_color=PALE, bold=True),
     'formula': '=IF(COUNT(tblPerf[@[الإنتاجية]:[المبادرة والتطوير]])=0,"",ROUND(AVERAGE(tblPerf[@[الإنتاجية]:[المبادرة والتطوير]]),2))'},
    {'header': 'النسبة', 'format': pct_f, 'formula': '=IF(tblPerf[@[المتوسط]]="","",tblPerf[@[المتوسط]]/5)'},
    {'header': 'التقدير', 'format': ctr_f,
     'formula': '=IF(tblPerf[@[المتوسط]]="","",IF(tblPerf[@[المتوسط]]>=4.5,INDEX(lstRating,1),IF(tblPerf[@[المتوسط]]>=3.5,INDEX(lstRating,2),IF(tblPerf[@[المتوسط]]>=2.5,INDEX(lstRating,3),IF(tblPerf[@[المتوسط]]>=1.5,INDEX(lstRating,4),INDEX(lstRating,5))))))'},
    {'header': 'المقيّم', 'format': ctr_f},
    {'header': 'ملاحظات', 'format': cell_f},
]
ws = simple_sheet('shPerf', 'تقييم الأداء', 'المعايير من 1 (ضعيف) إلى 5 (ممتاز) — المتوسط والتقدير يُحسبان تلقائياً',
                  'tblPerf', pf_cols, PERF,
                  [('تقييم جديد', 'NewEvaluation'), ('تصدير PDF', 'ExportActivePDF'), ('الرئيسية', 'GoHome')],
                  [12, 26, 17, 10, 10, 10, 11, 10, 11, 9, 8, 11, 14, 22],
                  {'Pf_ID': 0, 'Pf_Dept': 2, 'Pf_Period': 3, 'Pf_Avg': 9, 'Pf_Rating': 11})
ws.data_validation(R0, 0, R1, 0, {'validate': 'list', 'source': '=lstEmpID'})
ws.data_validation(R0, 4, R1, 8, {'validate': 'integer', 'criteria': 'between', 'minimum': 1, 'maximum': 5,
                                  'input_message': 'من 1 إلى 5', 'error_message': 'أدخل رقماً من 1 إلى 5'})
ws.conditional_format('K5:K6000', {'type': 'data_bar', 'bar_color': MID, 'bar_solid': True, 'min_type': 'num', 'min_value': 0, 'max_type': 'num', 'max_value': 1})
ws.conditional_format('L5:L6000', {'type': 'formula', 'criteria': '=OR(L5=INDEX(lstRating,1),L5=INDEX(lstRating,2))', 'format': green_f})
ws.conditional_format('L5:L6000', {'type': 'formula', 'criteria': '=OR(L5=INDEX(lstRating,4),L5=INDEX(lstRating,5))', 'format': red_f})

# ================================================================== ARCHIVE
ar_cols = [{'header': h, 'format': f} for h, f in [
    ('شهر المسير', month_f), ('السنة', ctr_f), ('الشهر', ctr_f), ('الرقم الوظيفي', fmt('idf')),
    ('اسم الموظف', cell_f), ('القسم', ctr_f), ('الجنسية', ctr_f), ('إجمالي المستحقات', money_f),
    ('إجمالي الخصومات', money_f), ('صافي الراتب', fmt('netf', num_format='#,##0.00', align='center', bold=True)),
    ('تاريخ الترحيل', fmt('dtt', num_format='yyyy/mm/dd hh:mm', align='center'))]]
ws = simple_sheet('shArch', 'أرشيف الرواتب المعتمدة', 'يُضاف إليه المسير عند الضغط على "اعتماد وترحيل المسير" — يغذي اتجاه الرواتب في لوحة التحكم',
                  'tblArch', ar_cols, dated(ARCH, [0]),
                  [('مسير الرواتب', 'GoPay'), ('الرئيسية', 'GoHome')],
                  [11, 8, 7, 12, 26, 17, 10, 14, 14, 14, 17],
                  {'Ar_Month': 0, 'Ar_ID': 3, 'Ar_Dept': 5, 'Ar_Nat': 6, 'Ar_Gross': 7, 'Ar_Ded': 8, 'Ar_Net': 9})

# ================================================================== PAYROLL
ws = WS['shPay']
PAY_COLS = [
    ('م', 5, ctr_f), ('الرقم الوظيفي', 10, fmt('idf')), ('اسم الموظف', 24, cell_f), ('القسم', 16, ctr_f),
    ('الجنسية', 9, ctr_f), ('الراتب الأساسي', 11, money_f), ('بدل السكن', 10, money_f), ('بدل النقل', 10, money_f),
    ('بدلات أخرى', 10, money_f), ('ساعات إضافية', 8, ctr_f), ('قيمة الإضافي', 10, money_f), ('مكافآت', 10, money_f),
    ('إجمالي المستحقات', 12, fmt('grossf', num_format='#,##0.00', align='center', bold=True, bg_color='#E2EFDA')),
    ('أيام الغياب', 7, ctr_f), ('خصم الغياب', 10, money_f), ('ساعات التأخير', 7, ctr_f), ('خصم التأخير', 10, money_f),
    ('إجازة بدون راتب (يوم)', 8, ctr_f), ('خصم الإجازة', 10, money_f), ('التأمينات الاجتماعية', 11, money_f),
    ('قسط السلفة', 10, money_f), ('الجزاءات', 10, money_f),
    ('إجمالي الخصومات', 12, fmt('dedf', num_format='#,##0.00', align='center', bold=True, bg_color='#FCE4D6')),
    ('صافي الراتب', 13, fmt('netf2', num_format='#,##0.00', align='center', bold=True, bg_color=LIGHT, font_color=NAVY)),
    ('البنك', 18, ctr_f), ('رقم الآيبان', 27, txt_f), ('pos', 5, ctr_f)]
last = len(PAY_COLS) - 1
header_band(ws, 'مسير الرواتب الشهري', '', last, sub_row=False)
ws.set_row(1, 30)
ws.set_row(2, 30)
ws.write('A2', 'الشهر', lbl_f)
ws.write('B2', PAY_MONTH, inp_f)
ws.data_validation('B2', {'validate': 'integer', 'criteria': 'between', 'minimum': 1, 'maximum': 12})
dname('PayMonth', "%s!$B$2" % q('shPay'))
ws.write('C2', 'السنة', fmt('lblc', bold=True, font_color=NAVY, align='left'))
ws.write('D2', CUR_YEAR, inp_f)
ws.data_validation('D2', {'validate': 'integer', 'criteria': 'between', 'minimum': 2000, 'maximum': 2100})
dname('PayYear', "%s!$D$2" % q('shPay'))
month_name = 'CHOOSE(PayMonth,%s)' % ','.join('"%s"' % m for m in MONTHS_AR)
ws.merge_range('A3:D3', '', fmt('mon', bold=True, font_size=12, font_color='white', bg_color=GOLD, align='center'))
ws.write_formula('A3', '="مسير شهر "&%s&" "&PayYear' % month_name, F['mon'])
pay_btns = [('◄ الشهر السابق', 'PrevMonth'), ('الشهر التالي ►', 'NextMonth'), ('اعتماد وترحيل المسير', 'PostPayroll'),
            ('تصدير المسير PDF', 'ExportPayrollPDF'), ('قسائم الرواتب', 'GoSlip'), ('الأرشيف', 'GoArch'), ('الرئيسية', 'GoHome')]
button_row(ws, 1, 5, pay_btns, width=130)
ws.write('F3', 'المسير يُحسب تلقائياً من سجل الموظفين والحضور والإجازات والسلف لشهر المسير المحدد — الموظفون منتهو الخدمة لا يظهرون', note_f)
PH = 3
for i, (h, w, f) in enumerate(PAY_COLS):
    ws.write(PH, i, h, hdr_f)
    ws.set_column(i, i, w, None, {'hidden': h == 'pos'})
ws.set_row(PH, 44)
P_FIRST, P_LAST = 5, 204  # zero-based rows (Excel rows 6..205)
tot_f = fmt('tot', bold=True, num_format='#,##0.00', align='center', bg_color=GOLD, font_color='white', border=1, border_color='#BFBFBF')
ws.write(4, 0, '', tot_f)
ws.write_formula(4, 1, '=COUNT(B6:B205)', fmt('totn', bold=True, align='center', bg_color=GOLD, font_color='white', border=1, border_color='#BFBFBF'))
ws.write(4, 2, 'الإجمالي (عدد الموظفين ←)', fmt('totl', bold=True, align='right', bg_color=GOLD, font_color='white', border=1, border_color='#BFBFBF'))
ws.write(4, 3, '', tot_f)
ws.write(4, 4, '', tot_f)
for ci in range(5, 24):
    c = xl_col_to_name(ci)
    ws.write_formula(4, ci, '=SUBTOTAL(9,%s6:%s205)' % (c, c), tot_f)
for ci in (24, 25):
    ws.write(4, ci, '', tot_f)
sumf = 'SUMIFS(A_Val,A_ID,$B{r},A_Type,{t},A_Month,MStart)'
for r0 in range(P_FIRST, P_LAST + 1):
    r = r0 + 1
    pos = '$AA%d' % r
    fx = {
        0: r0 - P_FIRST + 1,
        26: '=IFERROR(MATCH(A%d,E_Act,0),"")' % r,
        1: '=IF(%s="","",INDEX(E_ID,%s))' % (pos, pos),
        2: '=IF(%s="","",INDEX(E_Name,%s)&"")' % (pos, pos),
        3: '=IF(%s="","",INDEX(E_Dept,%s)&"")' % (pos, pos),
        4: '=IF(%s="","",INDEX(E_Nat,%s)&"")' % (pos, pos),
        5: '=IF(%s="","",N(INDEX(E_Basic,%s)))' % (pos, pos),
        6: '=IF(%s="","",N(INDEX(E_House,%s)))' % (pos, pos),
        7: '=IF(%s="","",N(INDEX(E_Trans,%s)))' % (pos, pos),
        8: '=IF(%s="","",N(INDEX(E_Other,%s)))' % (pos, pos),
        9: '=IF($B{r}="","",%s)'.format(r=r) % sumf.format(r=r, t='AtOT'),
        10: '=IF($B{r}="","",ROUND(J{r}*SUM(F{r}:I{r})/MonthDays/WorkHours*OTRate,2))'.format(r=r),
        11: '=IF($B{r}="","",%s)'.format(r=r) % sumf.format(r=r, t='AtBonus'),
        12: '=IF($B{r}="","",SUM(F{r}:I{r})+K{r}+L{r})'.format(r=r),
        13: '=IF($B{r}="","",%s)'.format(r=r) % sumf.format(r=r, t='AtAbs'),
        14: '=IF($B{r}="","",ROUND(N{r}*SUM(F{r}:I{r})/MonthDays,2))'.format(r=r),
        15: '=IF($B{r}="","",%s)'.format(r=r) % sumf.format(r=r, t='AtLate'),
        16: '=IF($B{r}="","",ROUND(P{r}*SUM(F{r}:I{r})/MonthDays/WorkHours,2))'.format(r=r),
        17: '=IF($B{r}="","",SUMIFS(L_InMonth,L_ID,$B{r},L_Type,LvUnpaid,L_Status,ReqApproved))'.format(r=r),
        18: '=IF($B{r}="","",ROUND(R{r}*SUM(F{r}:I{r})/MonthDays,2))'.format(r=r),
        19: '=IF($B{r}="","",ROUND(MIN(F{r}+G{r},GosiCap)*IF(E{r}=NatSaudi,GosiSaudi,GosiNonSaudi),2))'.format(r=r),
        20: '=IF($B{r}="","",SUMIFS(Ln_Inst,Ln_ID,$B{r},Ln_Start,"<="&MStart,Ln_End,">="&MStart))'.format(r=r),
        21: '=IF($B{r}="","",%s)'.format(r=r) % sumf.format(r=r, t='AtPen'),
        22: '=IF($B{r}="","",O{r}+Q{r}+S{r}+T{r}+U{r}+V{r})'.format(r=r),
        23: '=IF($B{r}="","",M{r}-W{r})'.format(r=r),
        24: '=IF(%s="","",INDEX(E_Bank,%s)&"")' % (pos, pos),
        25: '=IF(%s="","",INDEX(E_IBAN,%s)&"")' % (pos, pos),
    }
    for ci, v in fx.items():
        f = PAY_COLS[ci][2]
        if isinstance(v, str):
            ws.write_formula(r0, ci, v, f)
        else:
            ws.write_number(r0, ci, v, f)
dname('P_Data', "%s!$A$6:$AA$205" % q('shPay'))
dname('P_ID', "%s!$B$6:$B$205" % q('shPay'))
dname('P_Dept', "%s!$D$6:$D$205" % q('shPay'))
dname('P_Nat', "%s!$E$6:$E$205" % q('shPay'))
dname('P_Gross', "%s!$M$6:$M$205" % q('shPay'))
dname('P_Ded', "%s!$W$6:$W$205" % q('shPay'))
dname('P_Net', "%s!$X$6:$X$205" % q('shPay'))
dname('lstPayID', "OFFSET(%s!$B$6,0,0,MAX(1,COUNT(P_ID)),1)" % q('shPay'))
zebra = wb.add_format({'bg_color': '#F7F9FC', 'border': 1, 'border_color': '#D9D9D9'})
plain = wb.add_format({'border': 1, 'border_color': '#D9D9D9'})
ws.conditional_format('A6:Z205', {'type': 'formula', 'criteria': '=AND($B6<>"",MOD(ROW(),2)=0)', 'format': zebra})
ws.conditional_format('A6:Z205', {'type': 'formula', 'criteria': '=$B6<>""', 'format': plain})
ws.conditional_format('X6:X205', {'type': 'data_bar', 'bar_color': '#9DC3E6', 'bar_solid': True})
ws.freeze_panes(5, 3)
ws.autofilter('A4:Z205')
ws.set_landscape()
ws.set_paper(9)
ws.fit_to_pages(1, 0)
ws.repeat_rows(3, 4)
ws.print_area('A1:Z205')

# ================================================================== PAYSLIP
ws = WS['shSlip']
ws.set_column('A:A', 2)
ws.set_column('B:B', 22)
ws.set_column('C:C', 16)
ws.set_column('D:D', 3)
ws.set_column('E:E', 22)
ws.set_column('F:F', 16)
ws.set_column('G:G', 3)
ws.set_column('H:H', 22)
ws.set_column('I:I', 3)
ws.set_column('J:J', 22)
ws.set_column('K:K', 6, None, {'hidden': True})
ws.set_row(1, 34)
ws.merge_range('B2:F2', '', fmt('slipco', bold=True, font_size=16, font_color='white', bg_color=NAVY, align='center'))
ws.write_formula('B2', '=CompanyName', F['slipco'])
ws.merge_range('B3:F3', '', fmt('sliptt', bold=True, font_size=12, font_color=NAVY, bg_color=LIGHT, align='center'))
ws.write_formula('B3', '="قسيمة راتب شهر "&%s&" "&PayYear' % month_name, F['sliptt'])
ws.write('B5', 'الرقم الوظيفي', lbl_f)
ws.write('C5', ACTIVE[0]['id'], fmt('slipid', bold=True, font_size=12, bg_color='#FFF9E6', font_color='#0000FF', border=2, border_color=GOLD, align='center', locked=False))
ws.data_validation('C5', {'validate': 'list', 'source': '=lstPayID', 'input_title': 'اختر الموظف', 'input_message': 'اختر الرقم الوظيفي من القائمة'})
dname('SlipID', "%s!$C$5" % q('shSlip'))
ws.write_formula('K5', '=IFERROR(MATCH(SlipID,P_ID,0),"")', ctr_f)
dname('SlipRow', "%s!$K$5" % q('shSlip'))
ws.write_formula('K6', '=IFERROR(MATCH(SlipID,E_ID,0),"")', ctr_f)
dname('SlipEmp', "%s!$K$6" % q('shSlip'))
kv_l = fmt('kvl', bold=True, font_color=DGREY, align='right', bottom=1, bottom_color='#D9D9D9')
kv_v = fmt('kvv', align='right', bottom=1, bottom_color='#D9D9D9')
kv_vd = fmt('kvvd', align='right', bottom=1, bottom_color='#D9D9D9', num_format='yyyy/mm/dd')
info = [('اسم الموظف', '=IF(SlipEmp="","",INDEX(E_Name,SlipEmp))', kv_v), ('القسم', '=IF(SlipEmp="","",INDEX(E_Dept,SlipEmp))', kv_v),
        ('المسمى الوظيفي', '=IF(SlipEmp="","",INDEX(E_Job,SlipEmp))', kv_v)]
info2 = [('تاريخ التعيين', '=IF(SlipEmp="","",INDEX(E_Hire,SlipEmp))', kv_vd), ('البنك', '=IF(SlipEmp="","",INDEX(E_Bank,SlipEmp))', kv_v),
         ('رقم الآيبان', '=IF(SlipEmp="","",INDEX(E_IBAN,SlipEmp))', kv_v)]
for i, (l, f, ff) in enumerate(info):
    ws.write(6 + i, 1, l, kv_l)
    ws.write_formula(6 + i, 2, f, ff)
for i, (l, f, ff) in enumerate(info2):
    ws.write(6 + i, 4, l, kv_l)
    ws.write_formula(6 + i, 5, f, ff)
sec_f = fmt('sec', bold=True, font_color='white', bg_color=BLUE, align='center')
ws.merge_range('B11:C11', 'المستحقات', fmt('secg', bold=True, font_color='white', bg_color=GREEN, align='center'))
ws.merge_range('E11:F11', 'الاستقطاعات', fmt('secr', bold=True, font_color='white', bg_color=RED, align='center'))
line_l = fmt('linel', align='right', border=1, border_color='#D9D9D9')
line_v = fmt('linev', align='center', border=1, border_color='#D9D9D9', num_format='#,##0.00')
earn = [('الراتب الأساسي', 6), ('بدل السكن', 7), ('بدل النقل', 8), ('بدلات أخرى', 9), ('العمل الإضافي', 11), ('المكافآت', 12)]
ded = [('الغياب', 15), ('التأخير', 17), ('إجازة بدون راتب', 19), ('التأمينات الاجتماعية', 20), ('قسط السلفة', 21), ('الجزاءات', 22)]
for i, (l, c) in enumerate(earn):
    ws.write(11 + i, 1, l, line_l)
    ws.write_formula(11 + i, 2, '=IF(SlipRow="",0,N(INDEX(P_Data,SlipRow,%d)))' % c, line_v)
for i, (l, c) in enumerate(ded):
    ws.write(11 + i, 4, l, line_l)
    ws.write_formula(11 + i, 5, '=IF(SlipRow="",0,N(INDEX(P_Data,SlipRow,%d)))' % c, line_v)
tl = fmt('tl', bold=True, align='right', bg_color='#E2EFDA', border=1, border_color='#BFBFBF')
tv = fmt('tv', bold=True, align='center', bg_color='#E2EFDA', border=1, border_color='#BFBFBF', num_format='#,##0.00')
tl2 = fmt('tl2', bold=True, align='right', bg_color='#FCE4D6', border=1, border_color='#BFBFBF')
tv2 = fmt('tv2', bold=True, align='center', bg_color='#FCE4D6', border=1, border_color='#BFBFBF', num_format='#,##0.00')
ws.write('B18', 'إجمالي المستحقات', tl)
ws.write_formula('C18', '=SUM(C12:C17)', tv)
ws.write('E18', 'إجمالي الاستقطاعات', tl2)
ws.write_formula('F18', '=SUM(F12:F17)', tv2)
ws.set_row(19, 34)
ws.merge_range('B20:E20', 'صافي الراتب المستحق', fmt('netl', bold=True, font_size=14, font_color='white', bg_color=NAVY, align='center'))
ws.write_formula('F20', '=C18-F18', fmt('netv', bold=True, font_size=14, font_color='white', bg_color=NAVY, align='center', num_format='#,##0.00'))
ws.write_formula('B21', '="العملة: "&Currency&"   •   ساعات إضافية: "&IF(SlipRow="",0,N(INDEX(P_Data,SlipRow,10)))&"   •   أيام غياب: "&IF(SlipRow="",0,N(INDEX(P_Data,SlipRow,14)))', note_f)
ws.write('B24', 'توقيع الموظف: ....................', cell_f)
ws.write('E24', 'اعتماد الموارد البشرية: ....................', cell_f)
ws.write_formula('B26', '="صدرت بتاريخ: "&TEXT(TODAY(),"yyyy/mm/dd")', note_f)
for i, (cap, mac) in enumerate([('تصدير القسيمة PDF', 'ExportSlipPDF'), ('قسائم جميع الموظفين PDF', 'ExportAllSlips'),
                                 ('معاينة الطباعة', 'PrintSlip'), ('مسير الرواتب', 'GoPay'), ('الرئيسية', 'GoHome')]):
    button(ws, 4 + i * 2, 7, cap, mac, width=150, height=28)
ws.print_area('B2:F26')
ws.set_paper(9)
ws.fit_to_pages(1, 1)
ws.center_horizontally()

# ================================================================== FORM
ws = WS['shForm']
header_band(ws, 'نموذج إدخال وتعديل بيانات الموظف', 'جديد ← أدخل البيانات ← حفظ   |   للتعديل: اكتب الرقم الوظيفي ← بحث ← عدّل ← حفظ', 7)
ws.set_column('A:A', 2)
ws.set_column('B:B', 24)
ws.set_column('C:C', 30)
ws.set_column('D:D', 3)
ws.set_column('E:E', 24)
ws.set_column('F:F', 30)
ws.set_column('G:G', 3)
ws.set_column('H:H', 26)
ws.set_column('J:K', 4, None, {'hidden': True})
ws.merge_range('B5:C5', 'البيانات الشخصية والوظيفية', sec_f)
ws.merge_range('E5:F5', 'العقد والبيانات المالية', sec_f)
fl = fmt('fl', bold=True, align='right', font_color=NAVY, bg_color=PALE, border=1, border_color='#D9D9D9')
fi = fmt('fi', align='center', border=1, border_color='#8EA9DB', locked=False)
fid = fmt('fid', align='center', border=1, border_color='#8EA9DB', locked=False, num_format='yyyy/mm/dd')
fin = fmt('fin', align='center', border=1, border_color='#8EA9DB', locked=False, num_format='#,##0')
fit = fmt('fit', align='center', border=1, border_color='#8EA9DB', locked=False, num_format='@')
right_fields = [('الرقم الوظيفي *', 1, fi, None), ('الاسم الكامل *', 2, fi, None), ('الجنس', 3, fi, 'lstGender'),
                ('الجنسية', 4, fi, 'lstNat'), ('رقم الهوية أو الإقامة', 5, fit, None), ('تاريخ الميلاد', 6, fid, 'date'),
                ('الجوال', 17, fit, None), ('البريد الإلكتروني', 18, fi, None), ('تاريخ التعيين *', 8, fid, 'date'),
                ('القسم *', 10, fi, 'lstDept'), ('المسمى الوظيفي', 11, fi, 'lstJob'), ('المدير المباشر', 12, fi, None)]
left_fields = [('نوع العقد', 13, fi, 'lstContract'), ('تاريخ انتهاء العقد', 14, fid, 'date'),
               ('انتهاء الهوية أو الإقامة', 15, fid, 'date'), ('الحالة', 16, fi, 'lstStatus'),
               ('الراتب الأساسي *', 19, fin, 'num'), ('بدل السكن', 20, fin, 'num'), ('بدل النقل', 21, fin, 'num'),
               ('بدلات أخرى', 22, fin, 'num'), ('البنك', 24, fi, 'lstBank'), ('رقم الآيبان', 25, fit, None),
               ('ملاحظات', 30, fi, None)]
FROW = 6  # zero-based row 6 = Excel row 7
for blk, (lc, ic, mc, fields) in enumerate([(1, 2, 9, right_fields), (4, 5, 10, left_fields)]):
    for i, (lbl, colno, f, dv) in enumerate(fields):
        r = FROW + i
        ws.set_row(r, 24)
        ws.write(r, lc, lbl, fl)
        ws.write_blank(r, ic, None, f)
        ws.write_number(r, mc, colno)
        if dv == 'date':
            ws.data_validation(r, ic, r, ic, {'validate': 'date', 'criteria': '>', 'value': dt.date(1940, 1, 1), 'error_message': 'أدخل تاريخاً صحيحاً (yyyy/mm/dd)'})
        elif dv == 'num':
            ws.data_validation(r, ic, r, ic, {'validate': 'decimal', 'criteria': '>=', 'value': 0, 'error_message': 'أدخل مبلغاً صحيحاً'})
        elif dv:
            ws.data_validation(r, ic, r, ic, {'validate': 'list', 'source': '=' + dv})
r = FROW + len(left_fields)
ws.set_row(r, 24)
ws.write(r, 4, 'إجمالي الراتب (تلقائي)', fl)
ws.write_formula(r, 5, '=SUM(F11:F14)', fmt('ftot', bold=True, align='center', border=1, border_color='#8EA9DB', bg_color='#E2EFDA', num_format='#,##0'))
dname('F_ID', "%s!$C$7" % q('shForm'))
ws.merge_range('B20:F20', '', fmt('fmsg', bold=True, font_color=GREEN, align='center', bg_color='#F2F8EE', border=1, border_color='#C6E0B4'))
dname('F_MSG', "%s!$B$20" % q('shForm'))
ws.write('B22', 'الحقول المعلّمة بـ * إلزامية. القوائم المنسدلة تأتي من ورقة الإعدادات. الأعمدة المحسوبة (العمر، الخدمة، الأرصدة، المكافأة) تُحدّث تلقائياً.', note_f)
for i, (cap, mac) in enumerate([('موظف جديد', 'FormNew'), ('بحث وتحميل', 'FormLoad'), ('حفظ', 'FormSave'),
                                 ('حذف الموظف', 'FormDelete'), ('مسح النموذج', 'FormClear'), ('عرض ملف الموظف', 'FormToCard'),
                                 ('سجل الموظفين', 'GoEmp'), ('الرئيسية', 'GoHome')]):
    button(ws, 4 + i * 2, 7, cap, mac, width=180, height=30)

# ================================================================== EMPLOYEE CARD
ws = WS['shCard']
header_band(ws, 'ملف الموظف', 'اختر الرقم الوظيفي لعرض الملف الكامل — انقر مرتين على الاسم للتعديل', 7)
ws.set_column('A:A', 2)
ws.set_column('B:B', 22)
ws.set_column('C:C', 26)
ws.set_column('D:D', 3)
ws.set_column('E:E', 22)
ws.set_column('F:F', 26)
ws.set_column('G:G', 3)
ws.set_column('H:H', 22)
ws.set_column('K:K', 5, None, {'hidden': True})
ws.write('B4', 'الرقم الوظيفي', lbl_f)
ws.write('C4', EMPS[3]['id'], F['slipid'])
ws.data_validation('C4', {'validate': 'list', 'source': '=lstEmpID'})
dname('CardID', "%s!$C$4" % q('shCard'))
ws.write_formula('K4', '=IFERROR(MATCH(CardID,E_ID,0),"")', ctr_f)
dname('CardRow', "%s!$K$4" % q('shCard'))
ws.set_row(5, 32)
ws.merge_range('B6:F6', '', fmt('cardname', bold=True, font_size=16, font_color='white', bg_color=NAVY, align='center'))
ws.write_formula('B6', '=IF(CardRow="","لا يوجد موظف بهذا الرقم",INDEX(E_Name,CardRow)&"  —  "&INDEX(E_Job,CardRow))', F['cardname'])
dname('CardName', "%s!$B$6:$F$6" % q('shCard'))


def cv(name, numfmt=None):
    return '=IF(CardRow="","",IF(INDEX(%s,CardRow)="","",INDEX(%s,CardRow)))' % (name, name)


card_l = [('البيانات الشخصية', [('الجنس', 'E_Gender', kv_v), ('الجنسية', 'E_Nat', kv_v), ('رقم الهوية أو الإقامة', 'E_NID', kv_v),
                               ('تاريخ الميلاد', 'E_DOB', kv_vd), ('العمر', 'E_Age', kv_v), ('الجوال', 'E_Mobile', kv_v),
                               ('البريد الإلكتروني', 'E_Email', kv_v)]),
          ('البيانات المالية', [('الراتب الأساسي', 'E_Basic', fmt('kvn', align='right', bottom=1, bottom_color='#D9D9D9', num_format='#,##0')),
                                ('بدل السكن', 'E_House', F['kvn']), ('بدل النقل', 'E_Trans', F['kvn']), ('بدلات أخرى', 'E_Other', F['kvn']),
                                ('إجمالي الراتب', 'E_Total', fmt('kvnb', bold=True, align='right', bottom=1, bottom_color='#D9D9D9', num_format='#,##0')),
                                ('البنك', 'E_Bank', kv_v), ('رقم الآيبان', 'E_IBAN', kv_v)])]
card_r = [('البيانات الوظيفية', [('القسم', 'E_Dept', kv_v), ('المدير المباشر', 'E_Mgr', kv_v), ('تاريخ التعيين', 'E_Hire', kv_vd),
                                 ('سنوات الخدمة', 'E_Svc', kv_v), ('نوع العقد', 'E_Contract', kv_v),
                                 ('تاريخ انتهاء العقد', 'E_CEnd', kv_vd), ('انتهاء الهوية أو الإقامة', 'E_IDExp', kv_vd)]),
          ('الإجازات والمستحقات', [('الحالة', 'E_Status', kv_v), ('رصيد الإجازة المستحق', 'E_Ent', kv_v),
                                    ('الإجازات السنوية المستخدمة', 'E_Used', kv_v), ('الرصيد المتبقي', 'E_Rem', F['kvnb']),
                                    ('مكافأة نهاية الخدمة التقديرية', 'E_EOS', F['kvnb'])])]
row = 7
for (t1, items1), (t2, items2) in zip(card_l, card_r):
    ws.merge_range(row, 1, row, 2, t1, sec_f)
    ws.merge_range(row, 4, row, 5, t2, sec_f)
    for i in range(max(len(items1), len(items2))):
        rr = row + 1 + i
        ws.set_row(rr, 20)
        if i < len(items1):
            l, n, f = items1[i]
            ws.write(rr, 1, l, kv_l)
            ws.write_formula(rr, 2, cv(n), f)
        if i < len(items2):
            l, n, f = items2[i]
            ws.write(rr, 4, l, kv_l)
            ws.write_formula(rr, 5, cv(n), f)
    row += max(len(items1), len(items2)) + 2
ws.merge_range(row, 1, row, 5, 'مؤشرات إضافية', sec_f)
extra = [('أيام الغياب هذا العام', '=IF(CardRow="","",SUMIFS(A_Val,A_ID,CardID,A_Type,AtAbs,A_Month,">="&DATE(CurYear,1,1)))', kv_v),
         ('أيام الإجازات المرضية هذا العام', '=IF(CardRow="","",SUMIFS(L_Days,L_ID,CardID,L_Type,LvSick,L_Status,ReqApproved,L_Year,CurYear))', kv_v),
         ('طلبات إجازة قيد المراجعة', '=IF(CardRow="","",COUNTIFS(L_ID,CardID,L_Status,ReqPending))', kv_v),
         ('المتبقي من السلف', '=IF(CardRow="","",SUMIFS(Ln_Rem,Ln_ID,CardID))', F['kvn']),
         ('آخر تقييم أداء', '=IF(CardRow="","",IFERROR(LOOKUP(2,1/(Pf_ID=CardID),Pf_Rating),"-"))', kv_v),
         ('صافي راتب الشهر الحالي', '=IF(CardRow="","",IFERROR(INDEX(P_Net,MATCH(CardID,P_ID,0)),"-"))', F['kvn'])]
for i, (l, f, ff) in enumerate(extra):
    rr = row + 1 + i // 2
    c = 1 if i % 2 == 0 else 4
    ws.write(rr, c, l, kv_l)
    ws.write_formula(rr, c + 1, f, ff)
for i, (cap, mac) in enumerate([('تعديل البيانات', 'CardEdit'), ('تصدير الملف PDF', 'ExportActivePDF'),
                                 ('سجل الموظفين', 'GoEmp'), ('الرئيسية', 'GoHome')]):
    button(ws, 3 + i * 2, 7, cap, mac, width=150, height=28)
ws.print_area('B1:F%d' % (row + 5))
ws.fit_to_pages(1, 1)
ws.set_paper(9)

# ================================================================== ALERTS
ws = WS['shAlert']
header_band(ws, 'التنبيهات', 'عقود وهويات وإقامات تنتهي خلال مهلة التنبيه، فترات التجربة، وطلبات الإجازة المعلّقة — تُحدّث عند فتح الملف', 8)
ws.set_column('A:A', 2)
ws.set_column('B:B', 28)
ws.set_column('C:C', 12)
ws.set_column('D:D', 28)
ws.set_column('E:E', 18)
ws.set_column('F:F', 13)
ws.set_column('G:G', 14)
ws.set_column('H:H', 12)
ws.set_column('I:I', 3)
ws.set_row(2, 30)
button(ws, 2, 1, 'تحديث التنبيهات', 'RefreshAlertsButton', width=160, height=26)
button(ws, 2, 3, 'الرئيسية', 'GoHome', width=160, height=26)
ws.write('E3', 'آخر تحديث:', lbl_f)
ws.write_datetime('F3', dt.datetime.combine(TODAY, dt.time(8, 0)), fmt('stamp', num_format='yyyy/mm/dd hh:mm', align='center'))
dname('AlertStamp', "%s!$F$3" % q('shAlert'))
for i, h in enumerate(['نوع التنبيه', 'الرقم الوظيفي', 'اسم الموظف', 'القسم', 'التاريخ', 'الأيام المتبقية', 'الأولوية']):
    ws.write(4, 1 + i, h, hdr_f)
ws.set_row(4, 30)
ws.write('B4', 'انقر مرتين على الرقم الوظيفي لعرض ملف الموظف', note_f)


def build_alerts():
    out = []
    for e in EMPS:
        if e['status'] == 'منتهي الخدمة':
            continue
        for kind, d in [('انتهاء العقد', e['cend']), ('انتهاء الهوية / الإقامة', e['idexp'])]:
            if d:
                left = (d - TODAY).days
                if left <= 60:
                    out.append([kind, e['id'], e['name'], e['dept'], d, left])
        pe = e['hire'] + dt.timedelta(days=90)
        left = (pe - TODAY).days
        if 0 <= left <= 60:
            out.append(['انتهاء فترة التجربة', e['id'], e['name'], e['dept'], pe, left])
    names = {e['id']: e for e in EMPS}
    for r in LEAVES:
        if r[5] == 'قيد المراجعة':
            e = names[r[1]]
            out.append(['طلب إجازة بانتظار الاعتماد', e['id'], e['name'], e['dept'], r[3], (r[3] - TODAY).days, 'عاجل'])
    res = []
    for o in out:
        if len(o) == 6:
            o.append('منتهي' if o[5] < 0 else 'عاجل' if o[5] <= 30 else 'متابعة')
        res.append(o)
    res.sort(key=lambda x: x[5])
    return res


ALERTS = build_alerts()
al_d = fmt('ald', num_format='yyyy/mm/dd', align='center')
for i, a in enumerate(ALERTS):
    r = 5 + i
    ws.write(r, 1, a[0], cell_f)
    ws.write(r, 2, a[1], F['idf'])
    ws.write(r, 3, a[2], cell_f)
    ws.write(r, 4, a[3], ctr_f)
    ws.write_datetime(r, 5, dt.datetime.combine(a[4], dt.time()), al_d)
    ws.write(r, 6, a[5], ctr_f)
    ws.write(r, 7, a[6], ctr_f)
ws.set_column('F:F', 13, al_d)
ws.set_column('B:B', 28, cell_f)
ws.set_column('C:C', 12, F['idf'])
ws.set_column('E:E', 18, ctr_f)
ws.set_column('G:H', 13, ctr_f)
ws.conditional_format('B6:H2005', {'type': 'formula', 'criteria': '=$B6<>""', 'format': plain})
ws.conditional_format('H6:H2005', {'type': 'cell', 'criteria': '==', 'value': '"منتهي"', 'format': wb.add_format({'bg_color': RED, 'font_color': 'white', 'bold': True})})
ws.conditional_format('H6:H2005', {'type': 'cell', 'criteria': '==', 'value': '"عاجل"', 'format': wb.add_format({'bg_color': '#F4B183', 'font_color': '#843C0C', 'bold': True})})
ws.conditional_format('H6:H2005', {'type': 'cell', 'criteria': '==', 'value': '"متابعة"', 'format': amber_f})
ws.conditional_format('G6:G2005', {'type': 'formula', 'criteria': '=AND(G6<>"",G6<0)', 'format': wb.add_format({'font_color': RED, 'bold': True})})
ws.freeze_panes(5, 0)

# ================================================================== CALC (dashboard helpers)
ws = WS['shCalc']
ws.set_column('A:A', 2)
ws.set_column('B:B', 24)
ws.set_column('C:H', 14)
ws.write('B1', 'حسابات لوحة التحكم (ورقة مساعدة - لا تعدّل)', lbl_f)
ws.write('B2', 'معيار القسم')
ws.write_formula('C2', '=IF(OR(DashDept="",DashDept=AllLabel),"*",DashDept)')
dname('DeptCrit', "%s!$C$2" % q('shCalc'))
ws.write('B3', 'معيار الجنسية')
ws.write_formula('C3', '=IF(OR(DashNat="",DashNat=AllLabel),"*",IF(DashNat=NatSaudi,NatSaudi,"<>"&NatSaudi))')
dname('NatCrit', "%s!$C$3" % q('shCalc'))
ws.write('B4', 'معيار الموظفين النشطين')
ws.write_formula('C4', '="<>"&StTerm')
dname('ActCrit', "%s!$C$4" % q('shCalc'))
FLT = 'E_Dept,DeptCrit,E_Nat,NatCrit,E_Status,ActCrit'
CALC = {}


def calc_block(row, title, headers, rows_):
    """rows_: list of lists (label/formula strings). returns (first_row, last_row) zero based"""
    ws.write(row, 1, title, lbl_f)
    for i, h in enumerate(headers):
        ws.write(row + 1, 1 + i, h, hdr_f)
    for j, rr in enumerate(rows_):
        for i, v in enumerate(rr):
            if isinstance(v, str) and v.startswith('='):
                ws.write_formula(row + 2 + j, 1 + i, v, num_f if i else None)
            else:
                ws.write(row + 2 + j, 1 + i, v)
    return row + 2, row + 1 + len(rows_)


ND = len(DEPTS)
r = 6
rows_ = []
for i in range(ND):
    rr = r + 2 + i + 1
    rows_.append(['=INDEX(lstDept,%d)' % (i + 1),
                  '=COUNTIFS(E_Dept,B%d,E_Nat,NatCrit,E_Status,ActCrit)' % rr,
                  '=SUMIFS(E_Total,E_Dept,B%d,E_Nat,NatCrit,E_Status,ActCrit)' % rr,
                  '=IFERROR(D%d/C%d,0)' % (rr, rr)])
CALC['dept'] = calc_block(r, 'الأقسام', ['القسم', 'عدد الموظفين', 'إجمالي الرواتب', 'متوسط الراتب'], rows_)
r = CALC['dept'][1] + 3
rows_ = []
for i, g in enumerate(GENDERS):
    rr = r + 3 + i
    rows_.append(['=INDEX(lstGender,%d)' % (i + 1), '=COUNTIFS(E_Gender,B%d,%s)' % (rr, FLT)])
CALC['gender'] = calc_block(r, 'الجنس', ['الجنس', 'العدد'], rows_)
r = CALC['gender'][1] + 3
rows_ = []
for i, n in enumerate(NATS):
    rr = r + 3 + i
    rows_.append(['=INDEX(lstNat,%d)' % (i + 1), '=COUNTIFS(E_Nat,B%d,E_Dept,DeptCrit,E_Status,ActCrit)' % rr])
CALC['nat'] = calc_block(r, 'الجنسيات', ['الجنسية', 'العدد'], rows_)
r = CALC['nat'][1] + 3
bands = [('أقل من 25', 0, 25), ('25 - 34', 25, 35), ('35 - 44', 35, 45), ('45 - 54', 45, 55), ('55 فأكثر', 55, 200)]
rows_ = [[b, '=COUNTIFS(E_Age,">=%d",E_Age,"<%d",%s)' % (lo, hi, FLT)] for b, lo, hi in bands]
CALC['age'] = calc_block(r, 'الفئات العمرية', ['الفئة', 'العدد'], rows_)
r = CALC['age'][1] + 3
sbands = [('أقل من سنة', 0, 1), ('1 - 3 سنوات', 1, 3), ('3 - 5 سنوات', 3, 5), ('5 - 10 سنوات', 5, 10), ('أكثر من 10', 10, 100)]
rows_ = [[b, '=COUNTIFS(E_Svc,">=%d",E_Svc,"<%d",%s)' % (lo, hi, FLT)] for b, lo, hi in sbands]
CALC['svc'] = calc_block(r, 'سنوات الخدمة', ['الفئة', 'العدد'], rows_)
r = CALC['svc'][1] + 3
rows_ = []
for i, t in enumerate(LEAVE_TYPES):
    rr = r + 3 + i
    rows_.append(['=INDEX(lstLeaveType,%d)' % (i + 1), '=SUMIFS(L_Days,L_Type,B%d,L_Status,ReqApproved,L_Year,CurYear,L_Dept,DeptCrit)' % rr])
CALC['leave'] = calc_block(r, 'أيام الإجازات المعتمدة حسب النوع', ['النوع', 'الأيام'], rows_)
r = CALC['leave'][1] + 3
rows_ = []
for m in range(12):
    rows_.append([MONTHS_AR[m],
                  '=SUMIFS(Ar_Net,Ar_Month,DATE(PayYear,%d,1),Ar_Dept,DeptCrit,Ar_Nat,NatCrit)' % (m + 1),
                  '=SUMIFS(Ar_Gross,Ar_Month,DATE(PayYear,%d,1),Ar_Dept,DeptCrit,Ar_Nat,NatCrit)' % (m + 1)])
CALC['trend'] = calc_block(r, 'صافي الرواتب المعتمدة شهرياً', ['الشهر', 'صافي الرواتب', 'إجمالي المستحقات'], rows_)
r = CALC['trend'][1] + 3
rows_ = []
for k in range(8):
    rr = r + 3 + k
    rows_.append(['=CurYear-%d' % (7 - k), '=COUNTIFS(E_Hire,">="&DATE(B%d,1,1),E_Hire,"<"&DATE(B%d+1,1,1),E_Dept,DeptCrit,E_Nat,NatCrit)' % (rr, rr)])
CALC['hire'] = calc_block(r, 'التعيينات حسب السنة', ['السنة', 'التعيينات'], rows_)
r = CALC['hire'][1] + 3
rows_ = []
for i in range(4):
    rr = r + 3 + i
    rows_.append(['=INDEX(lstStatus,%d)' % (i + 1), '=COUNTIFS(E_Status,B%d,E_Dept,DeptCrit,E_Nat,NatCrit)' % rr])
CALC['status'] = calc_block(r, 'حالات الموظفين', ['الحالة', 'العدد'], rows_)
r = CALC['status'][1] + 3
rows_ = []
for i in range(5):
    rr = r + 3 + i
    rows_.append(['=INDEX(lstRating,%d)' % (i + 1), '=COUNTIFS(Pf_Rating,B%d,Pf_Period,CurYear&"",Pf_Dept,DeptCrit)' % rr])
CALC['perf'] = calc_block(r, 'توزيع تقييمات الأداء', ['التقدير', 'العدد'], rows_)
ws.hide()

# ================================================================== DASHBOARD
ws = WS['shDash']
ws.set_column('A:A', 2)
ws.set_column('B:P', 10.5)
ws.set_column('Q:Q', 3)
ws.set_column('R:R', 20)
ws.set_column('S:U', 12)
ws.set_row(0, 40)
ws.merge_range('A1:U1', 'لوحة تحكم شؤون الموظفين', fmt('dtitle', bold=True, font_size=20, font_color='white', bg_color=NAVY, align='right', indent=1))
ws.merge_range('A2:U2', '', sub_f)
ws.write_formula('A2', '=CompanyName&"   •   تاريخ اليوم: "&TEXT(TODAY(),"yyyy/mm/dd")&"   •   مسير شهر: "&%s&" "&PayYear' % month_name, sub_f)
ws.set_row(2, 8)
ws.set_row(3, 30)
flt_l = fmt('fltl', bold=True, font_color=NAVY, align='left')
flt_i = fmt('flti', bold=True, font_size=11, bg_color='#FFF9E6', font_color='#0000FF', border=2, border_color=GOLD, align='center', locked=False)
ws.write('B4', 'القسم:', flt_l)
ws.merge_range('C4:E4', ALL, flt_i)
ws.data_validation('C4', {'validate': 'list', 'source': '=lstDeptAll', 'input_title': 'فلتر القسم', 'input_message': 'اختر قسماً لتحديث اللوحة'})
dname('DashDept', "%s!$C$4" % q('shDash'))
ws.write('F4', 'الجنسية:', flt_l)
ws.merge_range('G4:H4', ALL, flt_i)
ws.data_validation('G4', {'validate': 'list', 'source': '=lstNatAll'})
dname('DashNat', "%s!$G$4" % q('shDash'))
dash_btns = [('تحديث', 'RefreshDashboard'), ('إعادة الفلاتر', 'ResetDashFilters'), ('تصدير PDF', 'ExportDashPDF'),
             ('التنبيهات', 'GoAlert'), ('الرئيسية', 'GoHome')]
button_row(ws, 3, 9, dash_btns, width=120)

KPIS = [
    ('إجمالي الموظفين', '=COUNTIFS(%s)' % FLT, '#,##0', 'موظف نشط (غير منتهي الخدمة)', BLUE),
    ('على رأس العمل', '=COUNTIFS(E_Dept,DeptCrit,E_Nat,NatCrit,E_Status,StActive)', '#,##0', 'موظف حاضر للعمل', GREEN),
    ('في إجازة حالياً', '=COUNTIFS(E_Dept,DeptCrit,E_Nat,NatCrit,E_Status,StLeave)', '#,##0', 'حالة الموظف: في إجازة', '#ED7D31'),
    ('نسبة السعودة', '=IFERROR(COUNTIFS(E_Dept,DeptCrit,E_Status,ActCrit,E_Nat,NatSaudi)/COUNTIFS(E_Dept,DeptCrit,E_Status,ActCrit),0)', '0.0%', 'من الموظفين النشطين', GOLD),
    ('إجمالي الرواتب الشهرية', '=SUMIFS(E_Total,%s)' % FLT, '#,##0', 'الراتب الثابت الشهري', BLUE),
    ('متوسط الراتب', '=IFERROR(SUMIFS(E_Total,%s)/COUNTIFS(%s),0)' % (FLT, FLT), '#,##0', 'لكل موظف', BLUE),
    ('صافي مسير الشهر', '=SUMIFS(P_Net,P_Dept,DeptCrit,P_Nat,NatCrit)', '#,##0', 'من مسير الرواتب الحالي', '#ED7D31'),
    ('التزام نهاية الخدمة', '=SUMIFS(E_EOS,%s)' % FLT, '#,##0', 'مكافآت نهاية الخدمة التقديرية', '#7030A0'),
    ('متوسط العمر', '=IFERROR(AVERAGEIFS(E_Age,%s),0)' % FLT, '0.0', 'سنة', DGREY),
    ('متوسط سنوات الخدمة', '=IFERROR(AVERAGEIFS(E_Svc,%s),0)' % FLT, '0.0', 'سنة', DGREY),
    ('عقود/هويات تنتهي قريباً', '=COUNTIFS(E_CEnd,"<="&(TODAY()+AlertDays),%s)+COUNTIFS(E_IDExp,"<="&(TODAY()+AlertDays),%s)' % (FLT, FLT), '#,##0', 'خلال مهلة التنبيه أو منتهية', RED),
    ('طلبات إجازة معلّقة', '=COUNTIFS(L_Status,ReqPending,L_Dept,DeptCrit)', '#,##0', 'بانتظار الاعتماد', RED),
]
for k, (lbl, f, nf, subtxt, color) in enumerate(KPIS):
    rr = 5 + (k // 4) * 4
    cc = 1 + (k % 4) * 4
    lf = fmt('kl%d' % k, bold=True, font_color=DGREY, bg_color=PALE, align='center', top=5, top_color=color)
    vf = fmt('kv%d' % k, bold=True, font_size=22, font_color=color, bg_color=PALE, align='center', num_format=nf)
    sf = fmt('ks%d' % k, font_size=8, font_color='#7F7F7F', bg_color=PALE, align='center')
    ws.merge_range(rr, cc, rr, cc + 2, lbl, lf)
    ws.merge_range(rr + 1, cc, rr + 1, cc + 2, '', vf)
    ws.write_formula(rr + 1, cc, f, vf)
    ws.merge_range(rr + 2, cc, rr + 2, cc + 2, subtxt, sf)
    ws.set_row(rr + 1, 36)
    ws.set_row(rr, 22)
for rr in (8, 12):
    ws.set_row(rr, 8)
# department summary (double-click to filter)
ws.merge_range('R6:U6', 'ملخص الأقسام (انقر مرتين على القسم للتصفية)', fmt('dsh', bold=True, font_color='white', bg_color=NAVY, align='center'))
for i, h in enumerate(['القسم', 'الموظفون', 'الرواتب', 'المتوسط']):
    ws.write(6, 17 + i, h, hdr_f)
d0, d1 = CALC['dept']
dl_f = fmt('dl', align='right', border=1, border_color='#D9D9D9', font_color=NAVY, bold=True)
dn_f = fmt('dn', align='center', border=1, border_color='#D9D9D9', num_format='#,##0')
for i in range(ND):
    rr = 7 + i
    src = d0 + i + 1
    ws.write_formula(rr, 17, "=%s!B%d" % (q('shCalc'), src), dl_f)
    ws.write_formula(rr, 18, "=%s!C%d" % (q('shCalc'), src), dn_f)
    ws.write_formula(rr, 19, "=%s!D%d" % (q('shCalc'), src), dn_f)
    ws.write_formula(rr, 20, "=%s!E%d" % (q('shCalc'), src), dn_f)
dname('DashDeptList', "%s!$R$8:$R$%d" % (q('shDash'), 7 + ND))
ws.conditional_format('R8:U%d' % (7 + ND), {'type': 'formula', 'criteria': '=$R8=DashDept', 'format': wb.add_format({'bg_color': '#FFE699', 'bold': True})})
ws.conditional_format('S8:S%d' % (7 + ND), {'type': 'data_bar', 'bar_color': '#9DC3E6', 'bar_solid': True})
ws.write('R%d' % (9 + ND), 'تتأثر الأعداد بفلتر الجنسية', note_f)


def cref(key, col):
    a, b = CALC[key]
    return [SN['shCalc'], a, col, b, col]


def style_chart(ch, title, legend=False):
    ch.set_title({'name': title, 'name_font': {'name': FONT, 'size': 11, 'bold': True, 'color': NAVY}, 'overlay': False})
    ch.set_chartarea({'border': {'color': '#D9D9D9'}, 'fill': {'color': 'white'}})
    ch.set_plotarea({'fill': {'none': True}})
    if legend:
        ch.set_legend({'position': 'bottom', 'font': {'name': FONT, 'size': 9}, 'overlay': False})
    else:
        ch.set_legend({'none': True})


def axis(ch, numfmt='#,##0'):
    ch.set_x_axis({'num_font': {'name': FONT, 'size': 9}, 'line': {'color': '#BFBFBF'}, 'major_gridlines': {'visible': False}})
    ch.set_y_axis({'num_font': {'name': FONT, 'size': 9}, 'num_format': numfmt, 'line': {'none': True},
                   'major_gridlines': {'visible': True, 'line': {'color': '#EDEDED'}}})


labels_on = {'value': True, 'font': {'name': FONT, 'size': 9, 'color': '#404040'}}
CH_W, CH_H = 560, 300
charts = []
c = wb.add_chart({'type': 'bar'})
c.add_series({'name': 'عدد الموظفين', 'categories': cref('dept', 1), 'values': cref('dept', 2),
              'fill': {'color': BLUE}, 'gap': 60, 'data_labels': labels_on})
style_chart(c, 'القوى العاملة حسب القسم')
c.set_x_axis({'reverse': True, 'num_font': {'name': FONT, 'size': 9}, 'line': {'color': '#BFBFBF'}})
c.set_y_axis({'num_font': {'name': FONT, 'size': 9}, 'major_gridlines': {'visible': True, 'line': {'color': '#EDEDED'}}})
charts.append(c)
c = wb.add_chart({'type': 'doughnut'})
c.add_series({'name': 'الجنس', 'categories': cref('gender', 1), 'values': cref('gender', 2),
              'points': [{'fill': {'color': BLUE}}, {'fill': {'color': '#ED7D31'}}],
              'data_labels': {'percentage': True, 'category': True, 'separator': '\n', 'font': {'name': FONT, 'size': 10, 'bold': True, 'color': 'white'}}})
c.set_hole_size(55)
style_chart(c, 'توزيع الموظفين حسب الجنس', legend=True)
charts.append(c)
c = wb.add_chart({'type': 'column'})
c.add_series({'name': 'إجمالي الرواتب', 'categories': cref('dept', 1), 'values': cref('dept', 3),
              'fill': {'color': '#ED7D31'}, 'gap': 60})
style_chart(c, 'تكلفة الرواتب الشهرية حسب القسم')
axis(c)
charts.append(c)
c = wb.add_chart({'type': 'bar'})
c.add_series({'name': 'العدد', 'categories': cref('nat', 1), 'values': cref('nat', 2),
              'fill': {'color': '#70AD47'}, 'gap': 60, 'data_labels': labels_on})
style_chart(c, 'الموظفون حسب الجنسية')
c.set_x_axis({'reverse': True, 'num_font': {'name': FONT, 'size': 9}, 'line': {'color': '#BFBFBF'}})
c.set_y_axis({'num_font': {'name': FONT, 'size': 9}, 'major_gridlines': {'visible': True, 'line': {'color': '#EDEDED'}}})
charts.append(c)
c = wb.add_chart({'type': 'column'})
c.add_series({'name': 'إجمالي المستحقات', 'categories': cref('trend', 1), 'values': cref('trend', 3),
              'fill': {'color': '#BDD7EE'}, 'gap': 50})
ln = wb.add_chart({'type': 'line'})
ln.add_series({'name': 'صافي الرواتب', 'categories': cref('trend', 1), 'values': cref('trend', 2),
               'line': {'color': NAVY, 'width': 2.25}, 'marker': {'type': 'circle', 'size': 6, 'fill': {'color': NAVY}, 'border': {'color': NAVY}}})
c.combine(ln)
style_chart(c, 'اتجاه الرواتب المعتمدة خلال السنة', legend=True)
axis(c)
charts.append(c)
c = wb.add_chart({'type': 'column'})
c.add_series({'name': 'العدد', 'categories': cref('age', 1), 'values': cref('age', 2),
              'fill': {'color': MID}, 'gap': 40, 'data_labels': labels_on})
style_chart(c, 'الفئات العمرية')
axis(c)
charts.append(c)
c = wb.add_chart({'type': 'pie'})
c.add_series({'name': 'الإجازات', 'categories': cref('leave', 1), 'values': cref('leave', 2),
              'points': [{'fill': {'color': PALETTE[i]}} for i in range(len(LEAVE_TYPES))],
              'data_labels': {'percentage': True, 'leader_lines': True, 'font': {'name': FONT, 'size': 9}}})
style_chart(c, 'أيام الإجازات المعتمدة حسب النوع (السنة الحالية)', legend=True)
c.set_legend({'position': 'right', 'font': {'name': FONT, 'size': 9}, 'overlay': False})
charts.append(c)
c = wb.add_chart({'type': 'column'})
c.add_series({'name': 'التعيينات', 'categories': cref('hire', 1), 'values': cref('hire', 2),
              'fill': {'color': '#264478'}, 'gap': 40, 'data_labels': labels_on})
style_chart(c, 'التعيينات حسب السنة')
axis(c)
charts.append(c)
c = wb.add_chart({'type': 'column'})
c.add_series({'name': 'العدد', 'categories': cref('perf', 1), 'values': cref('perf', 2),
              'points': [{'fill': {'color': x}} for x in ['#548235', '#70AD47', '#5B9BD5', '#FFC000', '#C00000']],
              'gap': 40, 'data_labels': labels_on})
style_chart(c, 'توزيع تقييمات الأداء')
axis(c)
charts.append(c)
c = wb.add_chart({'type': 'column'})
c.add_series({'name': 'العدد', 'categories': cref('svc', 1), 'values': cref('svc', 2),
              'fill': {'color': GOLD}, 'gap': 40, 'data_labels': labels_on})
style_chart(c, 'الموظفون حسب سنوات الخدمة')
axis(c)
charts.append(c)
for k, ch in enumerate(charts):
    ch.set_size({'width': CH_W, 'height': CH_H})
    rr = 18 + (k // 2) * 16
    cc = 1 if k % 2 == 0 else 9
    ws.insert_chart(rr, cc, ch, {'x_offset': 4, 'y_offset': 4, 'object_position': 1})
ws.write('B17', 'الرسوم البيانية تتحدث تلقائياً حسب الفلاتر أعلاه', note_f)
ws.set_landscape()
ws.set_paper(9)
ws.fit_to_pages(1, 0)
ws.print_area('A1:U%d' % (18 + 5 * 16 + 2))

# ================================================================== HOME
ws = WS['shHome']
ws.set_column('A:A', 2)
ws.set_column('B:B', 26)
ws.set_column('C:C', 44)
ws.set_column('D:D', 3)
ws.set_column('E:E', 26)
ws.set_column('F:F', 44)
ws.set_row(0, 48)
ws.merge_range('A1:G1', 'نظام شؤون الموظفين المتكامل', fmt('htitle', bold=True, font_size=24, font_color='white', bg_color=NAVY, align='center'))
ws.merge_range('A2:G2', '', fmt('hsub', font_size=12, font_color=NAVY, bg_color=LIGHT, align='center', bold=True))
ws.write_formula('A2', '=CompanyName&"   •   "&TEXT(TODAY(),"yyyy/mm/dd")', F['hsub'])
ws.set_row(1, 26)
# quick stats
qs = [('الموظفون النشطون', '=COUNTIFS(E_ID,"<>",E_Status,"<>"&StTerm)', '#,##0'),
      ('إجمالي الرواتب الشهرية', '=SUMIFS(E_Total,E_Status,"<>"&StTerm)', '#,##0'),
      ('طلبات إجازة معلّقة', '=COUNTIF(L_Status,ReqPending)', '#,##0'),
      ('تنبيهات قائمة', '=COUNTA(%s!$B$6:$B$2005)' % q('shAlert'), '#,##0')]
ws.set_row(3, 20)
ws.set_row(4, 34)
for i, (l, f, nf) in enumerate(qs):
    c = [1, 2, 4, 5][i]
    ws.write(3, c, l, fmt('qsl', bold=True, font_color=DGREY, bg_color=PALE, align='center', top=5, top_color=GOLD))
    ws.write_formula(4, c, f, fmt('qsv%d' % i, bold=True, font_size=20, font_color=NAVY, bg_color=PALE, align='center', num_format=nf))
nav = [
    ('لوحة التحكم', 'GoDash', 'مؤشرات تفاعلية ورسوم بيانية مع فلاتر القسم والجنسية'),
    ('سجل الموظفين', 'GoEmp', 'قاعدة بيانات الموظفين مع البحث والتصفية والترتيب'),
    ('إدخال / تعديل موظف', 'GoForm', 'نموذج إضافة موظف جديد أو تعديل وحذف بيانات موظف'),
    ('ملف الموظف', 'GoCard', 'ملف شامل للموظف: بياناته ورصيد إجازاته وسلفه وتقييمه'),
    ('الإجازات', 'GoLeave', 'طلبات الإجازة والاعتماد واحتساب الأرصدة تلقائياً'),
    ('الحضور والجزاءات', 'GoAtt', 'الغياب والتأخير والعمل الإضافي والمكافآت والجزاءات'),
    ('السلف', 'GoLoan', 'السلف وأقساطها الشهرية وخصمها التلقائي من الراتب'),
    ('مسير الرواتب', 'GoPay', 'مسير شهري محسوب تلقائياً مع الترحيل للأرشيف'),
    ('قسيمة الراتب', 'GoSlip', 'قسيمة راتب لكل موظف وتصديرها PDF فردياً أو جماعياً'),
    ('أرشيف الرواتب', 'GoArch', 'سجل المسيرات المعتمدة للأشهر السابقة'),
    ('تقييم الأداء', 'GoPerf', 'تقييم سنوي بخمسة معايير وتقدير تلقائي'),
    ('التنبيهات', 'GoAlert', 'انتهاء العقود والهويات والإقامات وفترات التجربة'),
    ('الإعدادات', 'GoSet', 'بيانات المنشأة والنسب والقوائم المنسدلة'),
    ('نسخة احتياطية', 'BackupWorkbook', 'حفظ نسخة احتياطية مؤرخة في مجلد Backups'),
    ('قفل أوراق المعادلات', 'ProtectSheets', 'حماية المعادلات من التعديل غير المقصود'),
    ('فتح الأوراق', 'UnprotectSheets', 'إلغاء الحماية للتعديل على التصميم'),
    ('وضع البرنامج / Excel', 'ToggleAppMode', 'إظهار أو إخفاء أدوات Excel (الشريط والأعمدة والتبويبات) — اختصار: Ctrl+Shift+E'),
]
desc_f = fmt('desc', font_color=DGREY, align='right', text_wrap=True, bg_color='white', bottom=1, bottom_color='#EDEDED')
ws.merge_range('B7:F7', 'القائمة الرئيسية — اضغط على أي زر للانتقال', fmt('navh', bold=True, font_color='white', bg_color=BLUE, align='center'))
for i, (cap, mac, desc) in enumerate(nav):
    rr = 8 + (i // 2) * 2
    cc = 1 if i % 2 == 0 else 4
    ws.set_row(rr, 34)
    ws.set_row(rr + 1, 6)
    button(ws, rr, cc, cap, mac, width=180, height=30, x=4, y=2)
    ws.write(rr, cc + 1, desc, desc_f)
hr = 8 + ((len(nav) + 1) // 2) * 2 + 1
ws.merge_range(hr, 1, hr, 5, 'دليل الاستخدام السريع', F['navh'])
dname('HelpStart', "%s!$B$%d" % (q('shHome'), hr + 1))
guide = [
    '1) عند فتح الملف اضغط "تمكين المحتوى / Enable Content" لتفعيل الماكرو والأزرار.',
    '2) ابدأ من ورقة الإعدادات: اكتب اسم المنشأة وراجع نسب التأمينات والقوائم (الأقسام، المسميات، البنوك...).',
    '3) البيانات الموجودة بيانات تجريبية لـ 120 موظفاً لعرض الإمكانات — امسح صفوف الجداول وأدخل بياناتك الفعلية.',
    '4) إضافة موظف: "إدخال / تعديل موظف" ← موظف جديد ← تعبئة الحقول ← حفظ. أو اكتب مباشرة في جدول سجل الموظفين.',
    '5) الإجازات: "طلب إجازة جديد" ثم اختر الموظف والنوع والتاريخين، وحدد الصف واضغط "اعتماد المحدد".',
    '6) الحضور: سجّل الغياب (أيام) والتأخير والعمل الإضافي (ساعات) والمكافآت والجزاءات (مبلغ) بتاريخ الحركة.',
    '7) الرواتب: اختر الشهر في مسير الرواتب — كل شيء يُحسب تلقائياً — ثم "اعتماد وترحيل المسير" لحفظه في الأرشيف.',
    '8) القسائم: من "قسيمة الراتب" اختر الموظف أو صدّر قسائم جميع الموظفين PDF دفعة واحدة.',
    '9) لوحة التحكم: غيّر فلتر القسم أو الجنسية، أو انقر مرتين على اسم قسم في جدول الأقسام.',
    '10) الأعمدة الملوّنة بالأزرق الفاتح في الجداول محسوبة تلقائياً — لا تكتب فيها.',
    '11) الملف يعمل بوضع البرنامج (بدون شريط Excel). للرجوع لواجهة Excel العادية اضغط Ctrl+Shift+E أو زر "وضع البرنامج / Excel".',
]
for i, g in enumerate(guide):
    ws.merge_range(hr + 1 + i, 1, hr + 1 + i, 5, g, fmt('guide', align='right', font_color='#262626', text_wrap=True))
    ws.set_row(hr + 1 + i, 20)
ws.fit_to_pages(1, 1)
ws.set_paper(9)
ws.activate()
ws.set_first_sheet()

# settings sheet buttons
ws = WS['shSet']
ws.set_row(2, 30)
button(ws, 2, 1, 'الرئيسية', 'GoHome', width=140, height=26)

# ---- program look: hide headings everywhere, trim unused area on screen-style sheets
for code, ws_ in WS.items():
    ws_.hide_row_col_headers()
TRIM = {'shHome': (6, 45), 'shDash': (20, 102), 'shForm': (7, 26), 'shCard': (7, 45), 'shSlip': (7, 28)}
for code, (lastc, lastr) in TRIM.items():
    ws_ = WS[code]
    for r in range(lastr + 1):
        if r not in ws_.set_rows:
            ws_.set_row(r, 15)
    ws_.set_default_row(hide_unused_rows=True)
    first_hidden = lastc + 1
    if code in ('shForm', 'shCard', 'shSlip'):
        # keep helper columns (J/K) hidden but present
        ws_.set_column(first_hidden, 8, 3, None, {'hidden': True})
        ws_.set_column(11, 16383, None, None, {'hidden': True})
    else:
        ws_.set_column(first_hidden, 16383, None, None, {'hidden': True})

wb.close()
print('written', OUT)
print('employees', len(EMPS), 'leaves', len(LEAVES), 'att', len(ATT), 'loans', len(LOANS), 'perf', len(PERF), 'archive', len(ARCH), 'alerts', len(ALERTS))
