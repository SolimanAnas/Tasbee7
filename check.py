import concurrent.futures as cf, hashlib, json, os, re, subprocess, tempfile, time, urllib.parse, urllib.request
from bs4 import BeautifulSoup
B = 'https://risala.prh.gov.sa'
AR = [489,234,381,107,235,247,251,1,106,262,342,174,209,66,63,51,70,208,57]
LANGS = {'en':'en','tr':'tr','ku':'ckb','ur':'ur','hi':'hi','bn':'bn','id':'id','fr':'fr','es':'es','ml':'ml','fa':'fa'}
os.makedirs('out/covers', exist_ok=True); os.makedirs('out/page1', exist_ok=True)

def get(url, path=None, tries=4):
    url = urllib.parse.quote(url, safe=":/?&=%#+,()!'~@")
    for i in range(tries):
        try:
            rq = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (book check)', 'Origin': 'https://solimananas.github.io'})
            with urllib.request.urlopen(rq, timeout=120) as r:
                data = r.read(); return r.status, dict((k.lower(), v) for k, v in r.headers.items()), data
        except Exception as e:
            err = e; time.sleep(3 * (i + 1))
    raise err

def page(lang, cid):
    _, _, h = get(f'{B}/{lang}/content/{cid}')
    s = BeautifulSoup(h, 'html.parser')
    main = s.find('main') or s
    art = main.find('article')
    body_chars = len(art.get_text(' ', strip=True)) if art else 0
    if art: art.extract()
    pdfs = []
    for a in main.find_all('a', href=True):
        if re.search(r'\.pdf($|\?)', a['href'], re.I) and a['href'] not in pdfs: pdfs.append(a['href'])
    img = None
    for a in main.find_all('a', href=True):
        if '.pdf' in a['href'].lower() and a.find('img'): img = a.find('img').get('src'); break
    h3 = main.find('h3'); desc = h3.find_next('p') if h3 else None
    rows = [li.get_text(' | ', strip=True) for li in main.find_all('li')]
    links = {}
    for a in main.find_all('a', href=True):
        m = re.fullmatch(r'(?:https://risala\.prh\.gov\.sa)?/([a-z]+)/contents?/(\d+)(?:\?.*)?', a['href'])
        if m: links.setdefault(m[1], []).append(int(m[2]))
    return dict(id=cid, site_lang=lang, title=h3.get_text(' ', strip=True) if h3 else None, desc=desc.get_text(' ', strip=True) if desc else None,
                rows=rows, pdfs=pdfs, img=img, links=links, body_chars=body_chars)

def check(e):
    cid = e['id']
    try:
        u = e['pdfs'][0]
        st, hd, data = get(u)
        e['pdf'] = dict(url=u, status=st, type=hd.get('content-type'), cors=hd.get('access-control-allow-origin'), size=len(data), sha256=hashlib.sha256(data).hexdigest(), head=data[:8].decode('latin1'))
        with tempfile.TemporaryDirectory() as t:
            p = t + '/a.pdf'; open(p, 'wb').write(data)
            info = subprocess.run(['pdfinfo', p], capture_output=True, text=True).stdout
            m = re.search(r'^Pages:\s+(\d+)', info, re.M); e['pdf']['pages'] = int(m[1]) if m else None
            e['pdf']['encrypted'] = 'Encrypted:       yes' in info
            e['pdf']['text'] = subprocess.run(['pdftotext', '-l', '4', p, '-'], capture_output=True, text=True).stdout[:1500]
            subprocess.run(['pdftoppm', '-f', '1', '-l', '1', '-scale-to', '560', '-png', p, t + '/c'])
            for f in os.listdir(t):
                if f.endswith('.png'): subprocess.run(['cwebp', '-quiet', '-q', '55', f'{t}/{f}', '-o', f'out/page1/{cid}.webp'])
    except Exception as x: e['pdf_error'] = repr(x)
    try:
        st, hd, data = get(urllib.parse.urljoin(B, e['img']))
        e['cover'] = dict(url=urllib.parse.urljoin(B, e['img']), type=hd.get('content-type'), size=len(data), cors=hd.get('access-control-allow-origin'), cache=hd.get('cache-control'))
        with tempfile.TemporaryDirectory() as t:
            open(t + '/i', 'wb').write(data)
            subprocess.run(['convert', t + '/i[0]', '-resize', '240x340!', t + '/o.png'])
            subprocess.run(['cwebp', '-quiet', '-q', '78', t + '/o.png', '-o', f'out/covers/{cid}.webp'])
            e['cover']['dim'] = subprocess.run(['identify', '-format', '%wx%h', t + '/i[0]'], capture_output=True, text=True).stdout
    except Exception as x: e['cover_error'] = repr(x)
    return e

res = {}
with cf.ThreadPoolExecutor(4) as ex:
    ar = dict(zip(AR, ex.map(lambda i: page('ar', i), AR)))
    jobs = {}
    for i in AR:
        check_ar = ex.submit(check, dict(ar[i], lang='ar', ar=i)); jobs[(i, 'ar')] = check_ar
        for sl, code in LANGS.items():
            for cid in ar[i]['links'].get(sl, [])[:3]:
                jobs[(i, code, cid)] = ex.submit(lambda sl=sl, cid=cid, code=code, i=i: check(dict(page(sl, cid), lang=code, ar=i)))
    out = []
    for k, f in jobs.items():
        try: r = f.result(); r.pop('links', None) if r['lang'] != 'ar' else None; out.append(r)
        except Exception as x: out.append(dict(key=list(k), error=repr(x)))
json.dump(out, open('out/editions.json', 'w'), ensure_ascii=False, indent=1)
print(len(out), 'editions;', sum('pdf_error' in e or 'error' in e for e in out), 'errors')
