"""Build a vbaProject.bin (MS-OVBA + MS-CFB) from VBA source text.

The project is written with a version-independent _VBA_PROJECT stream
(version 0xFFFF), so Excel compiles the source code when it opens the file.
"""
import struct
import random
import uuid

# ---------------------------------------------------------------- compression
def _compress_chunk(data):
    out = bytearray()
    pos = 0
    n = len(data)
    table = {}
    while pos < n:
        flag_pos = len(out)
        out.append(0)
        flags = 0
        for bit in range(8):
            if pos >= n:
                break
            # bit count for this position
            diff = pos  # pos is relative to chunk start
            bitcount = 4
            while (1 << bitcount) < diff:
                bitcount += 1
            max_len = (0xFFFF >> bitcount) + 3
            max_off = 1 << bitcount
            best_len = 0
            best_off = 0
            if pos + 3 <= n and diff > 0:
                key = bytes(data[pos:pos + 3])
                for cand in reversed(table.get(key, [])):
                    off = pos - cand
                    if off > max_off:
                        break
                    l = 0
                    while l < max_len and pos + l < n and data[cand + l] == data[pos + l]:
                        l += 1
                    if l > best_len:
                        best_len, best_off = l, off
                        if l == max_len:
                            break
            if best_len >= 3:
                token = ((best_off - 1) << (16 - bitcount)) | (best_len - 3)
                out += struct.pack('<H', token)
                flags |= (1 << bit)
                step = best_len
            else:
                out.append(data[pos])
                step = 1
            for p in range(pos, pos + step):
                if p + 3 <= n:
                    table.setdefault(bytes(data[p:p + 3]), []).append(p)
            pos += step
        out[flag_pos] = flags
    return bytes(out)


def compress(data):
    out = bytearray(b'\x01')
    for start in range(0, len(data), 4096):
        chunk = data[start:start + 4096]
        comp = _compress_chunk(chunk)
        if len(comp) < 4096:
            header = 0xB000 | (len(comp) + 2 - 3)
            out += struct.pack('<H', header) + comp
        else:
            raw = chunk + b'\x00' * (4096 - len(chunk))
            out += struct.pack('<H', 0x3000 | 0x0FFF) + raw
    return bytes(out)


def decompress(data):
    assert data[0] == 1
    out = bytearray()
    pos = 1
    while pos < len(data):
        header = struct.unpack('<H', data[pos:pos + 2])[0]
        size = (header & 0x0FFF) + 3
        flag = header >> 15
        assert (header >> 12) & 7 == 3, 'bad chunk signature'
        chunk_end = pos + size
        pos += 2
        dstart = len(out)
        if not flag:
            out += data[pos:pos + 4096]
            pos += 4096
            continue
        while pos < chunk_end:
            flags = data[pos]
            pos += 1
            for bit in range(8):
                if pos >= chunk_end:
                    break
                if flags & (1 << bit):
                    token = struct.unpack('<H', data[pos:pos + 2])[0]
                    pos += 2
                    diff = len(out) - dstart
                    bitcount = 4
                    while (1 << bitcount) < diff:
                        bitcount += 1
                    length = (token & (0xFFFF >> bitcount)) + 3
                    off = (token >> (16 - bitcount)) + 1
                    for _ in range(length):
                        out.append(out[-off])
                else:
                    out.append(data[pos])
                    pos += 1
    return bytes(out)

# ---------------------------------------------------------------- encryption
def _encrypt(project_id, data, seed=None):
    if seed is None:
        seed = random.randint(0, 255)
    version = 2
    proj_key = sum(ord(c) for c in project_id) & 0xFF
    out = bytearray([seed, seed ^ version, seed ^ proj_key])
    unenc1 = proj_key
    enc1 = seed ^ proj_key
    enc2 = seed ^ version
    ignored_len = (seed & 6) // 2
    payload = bytes([7] * ignored_len) + struct.pack('<I', len(data)) + data
    for b in payload:
        be = b ^ ((enc2 + unenc1) & 0xFF)
        out.append(be)
        enc2 = enc1
        enc1 = be
        unenc1 = b
    return out.hex().upper()

# ---------------------------------------------------------------- records
def _rec(rid, payload):
    return struct.pack('<HI', rid, len(payload)) + payload


def build_dir(modules, codepage=1252):
    """modules: list of (name, is_document)"""
    enc = 'cp1252'
    d = bytearray()
    d += _rec(0x0001, struct.pack('<I', 1))            # SYSKIND win32
    d += _rec(0x0002, struct.pack('<I', 0x409))        # LCID
    d += _rec(0x0014, struct.pack('<I', 0x409))        # LCIDINVOKE
    d += _rec(0x0003, struct.pack('<H', codepage))     # CODEPAGE
    d += _rec(0x0004, b'VBAProject')                   # NAME
    d += _rec(0x0005, b'') + _rec(0x0040, b'')         # DOCSTRING
    d += _rec(0x0006, b'') + _rec(0x003D, b'')         # HELPFILE
    d += _rec(0x0007, struct.pack('<I', 0))            # HELPCONTEXT
    d += _rec(0x0008, struct.pack('<I', 0))            # LIBFLAGS
    d += struct.pack('<HIIH', 0x0009, 4, 0x5B4C0A1F, 0x0011)  # VERSION
    d += _rec(0x000C, b'') + _rec(0x003C, b'')         # CONSTANTS
    # reference: OLE Automation (stdole)
    libid = b'*\\G{00020430-0000-0000-C000-000000000046}#2.0#0#C:\\Windows\\System32\\stdole2.tlb#OLE Automation'
    d += _rec(0x0016, b'stdole') + _rec(0x003E, 'stdole'.encode('utf-16-le'))
    d += _rec(0x000D, struct.pack('<I', len(libid)) + libid + struct.pack('<IH', 0, 0))
    d += _rec(0x000F, struct.pack('<H', len(modules)))
    d += _rec(0x0013, struct.pack('<H', 0xFFFF))
    for name, is_doc in modules:
        nb = name.encode(enc)
        nu = name.encode('utf-16-le')
        d += _rec(0x0019, nb)
        d += _rec(0x0047, nu)
        d += _rec(0x001A, nb) + _rec(0x0032, nu)
        d += _rec(0x001C, b'') + _rec(0x0048, b'')
        d += _rec(0x0031, struct.pack('<I', 0))
        d += _rec(0x001E, struct.pack('<I', 0))
        d += _rec(0x002C, struct.pack('<H', 0xFFFF))
        d += _rec(0x0022 if is_doc else 0x0021, b'')
        d += _rec(0x002B, b'')
    d += _rec(0x0010, b'')
    return bytes(d)


def build_project_stream(modules, project_id):
    lines = ['ID="%s"' % project_id]
    for name, is_doc in modules:
        if is_doc:
            lines.append('Document=%s/&H00000000' % name)
        else:
            lines.append('Module=%s' % name)
    lines += [
        'Name="VBAProject"',
        'HelpContextID="0"',
        'VersionCompatible32="393222000"',
        'CMG="%s"' % _encrypt(project_id, struct.pack('<I', 0)),
        'DPB="%s"' % _encrypt(project_id, b'\x00'),
        'GC="%s"' % _encrypt(project_id, b'\xFF'),
        '',
        '[Host Extender Info]',
        '&H00000001={3832D640-CF90-11CF-8E43-00A0C911005A};VBE;&H00000000',
        '',
        '[Workspace]',
    ]
    for name, _ in modules:
        lines.append('%s=0, 0, 0, 0, C' % name)
    return ('\r\n'.join(lines) + '\r\n').encode('cp1252')


def build_projectwm(modules):
    out = bytearray()
    for name, _ in modules:
        out += name.encode('cp1252') + b'\x00' + name.encode('utf-16-le') + b'\x00\x00'
    out += b'\x00\x00'
    return bytes(out)

# ---------------------------------------------------------------- CFB writer
ENDOFCHAIN = 0xFFFFFFFE
FREESECT = 0xFFFFFFFF
FATSECT = 0xFFFFFFFD
NOSTREAM = 0xFFFFFFFF


class _Entry:
    def __init__(self, name, kind, data=b''):
        self.name = name
        self.kind = kind  # 1 storage, 2 stream, 5 root
        self.data = data
        self.children = []
        self.left = self.right = self.child = NOSTREAM
        self.color = 1
        self.start = ENDOFCHAIN
        self.size = 0
        self.sid = None


def _key(e):
    return (len(e.name), e.name.upper())


def _build_tree(entries):
    """Return root sid of balanced red-black tree of sibling entries."""
    entries = sorted(entries, key=_key)
    if not entries:
        return NOSTREAM
    depths = {}

    def rec(lo, hi, depth):
        if lo > hi:
            return NOSTREAM
        mid = (lo + hi) // 2
        e = entries[mid]
        depths[id(e)] = depth
        e.left = rec(lo, mid - 1, depth + 1)
        e.right = rec(mid + 1, hi, depth + 1)
        return e.sid
    root = rec(0, len(entries) - 1, 0)
    maxd = max(depths.values())
    full = (len(entries) == (1 << (maxd + 1)) - 1)
    for e in entries:
        e.color = 0 if (not full and depths[id(e)] == maxd and maxd > 0) else 1
    return root


def write_cfb(root):
    # assign sids (pre-order)
    order = []

    def walk(e):
        e.sid = len(order)
        order.append(e)
        for c in e.children:
            walk(c)
    walk(root)
    for e in order:
        if e.kind in (1, 5):
            e.child = _build_tree(e.children)
    root.color = 1

    SS, MSS = 512, 64
    big, small = [], []
    for e in order:
        if e.kind == 2:
            e.size = len(e.data)
            (big if e.size >= 4096 else small).append(e)

    # mini stream
    mini = bytearray()
    minifat = []
    for e in small:
        if e.size == 0:
            e.start = ENDOFCHAIN
            continue
        nsec = (e.size + MSS - 1) // MSS
        first = len(mini) // MSS
        e.start = first
        mini += e.data + b'\x00' * (nsec * MSS - e.size)
        for i in range(nsec):
            minifat.append(first + i + 1 if i < nsec - 1 else ENDOFCHAIN)

    sectors = []  # list of 512-byte blocks
    fat = []

    def alloc(data):
        if not data:
            return ENDOFCHAIN
        nsec = (len(data) + SS - 1) // SS
        first = len(sectors)
        padded = data + b'\x00' * (nsec * SS - len(data))
        for i in range(nsec):
            sectors.append(padded[i * SS:(i + 1) * SS])
            fat.append(first + i + 1 if i < nsec - 1 else ENDOFCHAIN)
        return first

    for e in big:
        e.start = alloc(e.data)
    root.start = alloc(bytes(mini)) if mini else ENDOFCHAIN
    root.size = len(mini)
    mf = b''.join(struct.pack('<I', x) for x in minifat)
    if mf:
        # pad minifat with FREESECT to full sector
        nmf = (len(mf) + SS - 1) // SS
        mf += struct.pack('<I', FREESECT) * ((nmf * SS - len(mf)) // 4)
    minifat_start = alloc(mf) if mf else ENDOFCHAIN
    n_minifat = (len(mf) // SS) if mf else 0

    # directory
    dirdata = bytearray()
    for e in order:
        nm = e.name.encode('utf-16-le') + b'\x00\x00'
        ent = nm + b'\x00' * (64 - len(nm))
        ent += struct.pack('<HBB', len(nm), e.kind, e.color)
        ent += struct.pack('<III', e.left, e.right, e.child)
        ent += b'\x00' * 16 + struct.pack('<I', 0) + b'\x00' * 16
        ent += struct.pack('<IQ', e.start, e.size if e.kind != 1 else 0)
        dirdata += ent
    while len(dirdata) % SS:
        ent = b'\x00' * 64 + struct.pack('<HBB', 0, 0, 0) + struct.pack('<III', NOSTREAM, NOSTREAM, NOSTREAM)
        ent += b'\x00' * 36 + struct.pack('<IQ', 0, 0)
        dirdata += ent
    dir_start = alloc(bytes(dirdata))

    # FAT sectors
    nfat = 1
    while True:
        total = len(sectors) + nfat
        if total <= nfat * (SS // 4):
            break
        nfat += 1
    fat_start = len(sectors)
    for i in range(nfat):
        fat.append(FATSECT)
    fat += [FREESECT] * (nfat * (SS // 4) - len(fat))
    fatbytes = b''.join(struct.pack('<I', x) for x in fat)
    for i in range(nfat):
        sectors.append(fatbytes[i * SS:(i + 1) * SS])
    assert nfat <= 109

    hdr = bytearray()
    hdr += bytes.fromhex('D0CF11E0A1B11AE1') + b'\x00' * 16
    hdr += struct.pack('<HHHHH', 0x3E, 3, 0xFFFE, 9, 6)
    hdr += b'\x00' * 6
    hdr += struct.pack('<IIIIIIIII', 0, nfat, dir_start, 0, 4096,
                       minifat_start, n_minifat, ENDOFCHAIN, 0)
    difat = [fat_start + i for i in range(nfat)] + [FREESECT] * (109 - nfat)
    hdr += b''.join(struct.pack('<I', x) for x in difat)
    assert len(hdr) == 512
    return bytes(hdr) + b''.join(sectors)

# ---------------------------------------------------------------- public API
DOC_ATTRS = ('Attribute VB_Name = "{name}"\r\n'
             'Attribute VB_Base = "0{{{base}}}"\r\n'
             'Attribute VB_GlobalNameSpace = False\r\n'
             'Attribute VB_Creatable = False\r\n'
             'Attribute VB_PredeclaredId = True\r\n'
             'Attribute VB_Exposed = True\r\n'
             'Attribute VB_TemplateDerived = False\r\n'
             'Attribute VB_Customizable = True\r\n')
WB_BASE = '00020819-0000-0000-C000-000000000046'
WS_BASE = '00020820-0000-0000-C000-000000000046'


def build_vba_project(workbook_code, sheets, std_modules):
    """workbook_code: VBA for ThisWorkbook.
    sheets: list of (codename, code) for worksheet document modules.
    std_modules: list of (name, code)."""
    modules = []
    sources = []
    modules.append(('ThisWorkbook', True))
    sources.append(DOC_ATTRS.format(name='ThisWorkbook', base=WB_BASE) + workbook_code)
    for name, code in sheets:
        modules.append((name, True))
        sources.append(DOC_ATTRS.format(name=name, base=WS_BASE) + code)
    for name, code in std_modules:
        modules.append((name, False))
        sources.append('Attribute VB_Name = "%s"\r\n' % name + code)

    project_id = '{%s}' % str(uuid.uuid4()).upper()
    root = _Entry('Root Entry', 5)
    vba = _Entry('VBA', 1)
    root.children = [vba,
                     _Entry('PROJECT', 2, build_project_stream(modules, project_id)),
                     _Entry('PROJECTwm', 2, build_projectwm(modules))]
    vba.children.append(_Entry('_VBA_PROJECT', 2, b'\xCC\x61\xFF\xFF\x00\x00\x00'))
    vba.children.append(_Entry('dir', 2, compress(build_dir(modules))))
    for (name, _), src in zip(modules, sources):
        src = src.replace('\r\n', '\n').replace('\n', '\r\n')
        data = src.encode('cp1252')  # raises if any non-ASCII/cp1252 char slipped in
        vba.children.append(_Entry(name, 2, compress(data)))
    return write_cfb(root)
