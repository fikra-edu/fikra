#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the Fikra exam app site: 6 subject apps + hub, from our own exam papers.
All questions come from /workspace/fikra/papers/*.json (Fikra's own exams, written to
the ministry paper specification). No teacher-memo content is used here.
"""
import json, os, re, html

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)                       # /workspace/fikra
APPS = os.path.join(BASE, 'apps')
ENG  = os.path.join(BASE, 'engine')
for d in (APPS, ENG, os.path.join(ENG, 'datasets')):
    os.makedirs(d, exist_ok=True)

CSS = open(os.path.join(ROOT, 'apps', 'style.css'), encoding='utf-8').read()
JS  = open(os.path.join(ROOT, 'apps', 'engine.js'), encoding='utf-8').read()

SUBJECTS = [
    ('math',          'الرياضيات',              'Mathematics',                      'en'),
    ('science',       'العلوم',                 'Science',                          'en'),
    ('arabic',        'اللغة العربية',          'Arabic',                           'ar'),
    ('social',        'الدراسات الاجتماعية',    'Social Studies',                   'ar'),
    ('religion',      'التربية الدينية الإسلامية','Islamic Religion',                'ar'),
    ('ict',           'تكنولوجيا المعلومات',    'Information and Communication Technology', 'en'),
]

LETTERS_EN = {'a': 0, 'b': 1, 'c': 2, 'd': 3}
LETTERS_AR = {'أ': 0, 'ا': 0, 'ب': 1, 'ج': 2, 'د': 3}

TRUES  = {'true', 'صح', 'صحيح', 'True', 'TRUE'}
FALSES = {'false', 'خطأ', 'خطا', 'False', 'FALSE'}


def mcq_index(item):
    """Return option index for an mcq answer string, or None when it cannot be read."""
    ans = (item.get('ans') or '').strip()
    opts = item.get('opts') or []
    head = re.split(r'\s*[—\-–]\s*', ans, 1)
    letter = head[0].strip().rstrip(').').lower()
    rest = head[1].strip() if len(head) > 1 else ''
    idx = None
    if letter in LETTERS_EN:
        idx = LETTERS_EN[letter]
    elif letter in LETTERS_AR or head[0].strip().rstrip(').') in LETTERS_AR:
        idx = LETTERS_AR.get(head[0].strip().rstrip(').'), LETTERS_AR.get(letter))
    if idx is not None and idx < len(opts):
        # cross-check with the printed option text when we have it
        if rest and rest[:18].strip() and rest[:18].strip() not in opts[idx]:
            if rest[:18].strip().lower() not in opts[idx].lower():
                idx = None
    if idx is None and rest:
        for i, o in enumerate(opts):
            if o.strip() == rest or o.strip().lower() == rest.lower():
                idx = i
                break
    return idx


def convert(slug, ar_name, en_name, lang):
    paper = json.load(open(os.path.join(ROOT, 'papers', slug + '.json'), encoding='utf-8'))
    secs, dropped, n = [], [], 0
    for si, s in enumerate(paper['sections'], 1):
        items = s.get('items') or s.get('questions') or []
        out = []
        for it in items:
            t = s.get('type')
            q = (it.get('text') or it.get('left') or '').strip()
            a = (it.get('ans') or '').strip()
            n += 1
            rec = None
            if t == 'mcq':
                idx = mcq_index(it)
                if idx is not None and it.get('opts'):
                    rec = {'id': '%s_%d' % (slug, n), 'n': n, 't': 'mcq', 'q': q,
                           'opts': it['opts'], 'a': idx}
            elif t == 'match':
                left, right = it.get('left', ''), it.get('right', '')
                rec = {'id': '%s_%d' % (slug, n), 'n': n, 't': 'short',
                       'q': left,
                       'a': right,
                       'hint': ('العمود (ب) اللي يتوصل بيه' if lang == 'ar'
                                else 'What it matches in column (B)')}
            elif t == 'correct':
                base = a.split('—', 1)[0].strip()
                if base in TRUES or base in FALSES:
                    rec = {'id': '%s_%d' % (slug, n), 'n': n, 't': 'tf', 'q': q,
                           'a': base in TRUES}
                elif a:
                    rec = {'id': '%s_%d' % (slug, n), 'n': n, 't': 'short', 'q': q, 'a': a}
            else:  # complete / short / essay
                if a:
                    rec = {'id': '%s_%d' % (slug, n), 'n': n, 't': 'short', 'q': q, 'a': a}
            if rec:
                out.append(rec)
            else:
                dropped.append((s.get('title'), it.get('n'), q[:70]))
        if out:
            secs.append({'id': 's%d' % si, 'title': s['title'], 'items': out})

    counts = {'mcq': 0, 'tf': 0, 'short': 0}
    for s in secs:
        for it in s['items']:
            counts[it['t']] += 1

    if lang == 'ar':
        title    = 'امتحان فكرة — %s — الصف الرابع — الترم الأول' % ar_name
        title_ar = title
        subject  = ar_name
        sub = ('تطبيق اختبارات على امتحان فكرة لمادة %s، مبني على مواصفات ورقة الامتحان: '
               '%d سؤالًا مع نموذج الإجابة الرسمي.' % (ar_name, len(secs) and counts['mcq'] + counts['tf'] + counts['short']))
    else:
        title    = 'Fikra Exam — %s — Grade 4, Term 1' % en_name
        title_ar = 'امتحان فكرة — %s' % ar_name
        subject  = en_name
        sub = ("Quiz app built on Fikra's own %s exam paper (ministry paper specification): "
               "%d questions with the official model answers." % (en_name, counts['mcq'] + counts['tf'] + counts['short']))

    data = {
        'slug': 'fikra-exam-' + slug, 'lang': lang,
        'subject': subject, 'subject_ar': ar_name,
        'title': title, 'title_ar': title_ar, 'subtitle': sub,
        'short': (ar_name + ' · رابعة ابتدائي') if lang == 'ar' else (en_name + ' · G4 T1'),
        'sections': secs,
    }
    return data, counts, dropped


OFFLINE_BAR = '''<div id="offlinebar"><button id="dlbtn" type="button">%(label)s</button></div>
<script>
(function(){
  var b=document.getElementById('dlbtn'); if(!b) return;
  b.addEventListener('click',function(){
    try{
      var cl=document.documentElement.cloneNode(true);
      var rm=function(root,sel){var n=root.querySelectorAll(sel);for(var i=0;i<n.length;i++){n[i].parentNode.removeChild(n[i]);}};
      rm(cl,'.topbar'); rm(cl,'#screen'); rm(cl,'.celebration');
      var html='<!doctype html>\\n'+cl.outerHTML;
      var blob=new Blob([html],{type:'text/html;charset=utf-8'});
      var a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download=((window.DATA&&DATA.slug)||'fikra-exam')+'.html';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function(){URL.revokeObjectURL(a.href);},5000);
      b.textContent='%(done)s';
    }catch(e){ b.textContent='%(fail)s'; }
  });
})();
</script>
<style>#offlinebar{position:fixed;left:0;right:0;bottom:0;z-index:99999;text-align:center;
  padding:6px;background:rgba(18,32,58,.94);border-top:1px solid rgba(212,165,72,.5)}
#offlinebar button{background:#d4a548;color:#0c1729;border:0;border-radius:8px;padding:8px 16px;
  font:700 .82rem "Cairo","Segoe UI",Tahoma,Arial,sans-serif;cursor:pointer}
body{padding-bottom:48px}</style>
'''


def build_app(data, outpath):
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    payload = payload.replace('</', '<\\/')
    lang = 'ar' if data['lang'] == 'ar' else 'en'
    bar = OFFLINE_BAR % ({
        'label': '⤓ تنزيل نسخة أوفلاين' if lang == 'ar' else '⤓ Download offline copy',
        'done': '✓ اتخزنت النسخة الأوفلاين' if lang == 'ar' else '✓ Offline copy saved',
        'fail': 'فشل التنزيل' if lang == 'ar' else 'Download failed'})
    doc = ('<!doctype html>\n<html lang="%s">\n<head>\n<meta charset="utf-8">\n'
           '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
           '<meta name="theme-color" content="#2563eb">\n<title>%s</title>\n<style>%s</style>\n</head>\n<body>\n'
           '<noscript>هذا التطبيق يحتاج تشغيل الجافاسكربت. / This app needs JavaScript.</noscript>\n'
           '<script>const DATA=%s;</script>\n%s\n<script>%s</script>\n</body>\n</html>\n'
           ) % (lang, html.escape(data['title']), CSS, payload, bar, JS)
    open(outpath, 'w', encoding='utf-8').write(doc)
    return len(doc)


HUB = '''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>تطبيق الاختبارات — فكرة | الصف الرابع الابتدائي الترم الأول</title>
<meta name="description" content="تطبيق اختبارات فكرة التفاعلي للصف الرابع الابتدائي الترم الأول — ستة امتحانات كاملة بنموذج الإجابة، تدريب وامتحان ومراجعة أخطاء وتحدي بمؤقت، يفتح من الموبايل والكمبيوتر من غير تحميل ولا تسجيل، وفيه نسخة أوفلاين.">
<style>
  :root{--navy:#12203a;--navy-deep:#0c1729;--cream:#f7f1e3;--gold:#d4a548;--gold-soft:#e8c77d}
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:var(--navy);background-image:radial-gradient(circle at 15% -10%,rgba(212,165,72,.18),transparent 55%),radial-gradient(circle at 90% 0%,rgba(212,165,72,.10),transparent 45%);
    color:var(--cream);font-family:"Cairo","Segoe UI",Tahoma,Arial,sans-serif;line-height:1.7;min-height:100vh}
  .wrap{max-width:1040px;margin:0 auto;padding:0 18px 48px}
  header{padding:40px 0 20px;text-align:center}
  .logo{display:inline-block;font-size:clamp(2.2rem,9vw,3.2rem);font-weight:900;color:var(--gold);line-height:1.15}
  .logo span{color:var(--cream)}
  .rule{width:76px;height:4px;border-radius:4px;margin:14px auto 18px;background:linear-gradient(90deg,transparent,var(--gold),transparent)}
  .tagline{max-width:660px;margin:0 auto;color:#e9e0c8;font-size:1.02rem}
  .tagline strong{color:var(--gold-soft)}
  h2.section-title{font-size:1.35rem;color:var(--gold);margin:26px 0 14px;font-weight:800}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}
  .card{background:var(--cream);color:var(--navy);border-radius:16px;padding:18px;display:flex;flex-direction:column;gap:10px;
    border:1px solid rgba(212,165,72,.45);box-shadow:0 10px 26px rgba(0,0,0,.22)}
  .card h3{font-size:1.18rem;line-height:1.4}
  .card .subject{align-self:flex-start;font-size:.75rem;font-weight:700;background:var(--gold-soft);color:var(--navy-deep);border-radius:999px;padding:2px 12px}
  .card p{font-size:.93rem;color:#3a4560;flex:1}
  .btn{display:block;text-align:center;text-decoration:none;background:var(--navy);color:var(--cream);font-weight:700;
    padding:13px 16px;border-radius:12px;border:1px solid var(--navy)}
  .btn:hover,.btn:focus{background:var(--gold);color:var(--navy-deep);border-color:var(--gold)}
  .btn.ghost{background:transparent;color:var(--navy);border:1px solid rgba(18,32,58,.35)}
  .note{background:rgba(247,241,227,.08);border:1px solid rgba(212,165,72,.35);border-radius:14px;padding:14px 16px;
    margin:22px 0 0;font-size:.94rem;color:#e9e0c8}
  .note b{color:var(--gold-soft)}
  footer{margin-top:34px;padding-top:20px;border-top:1px solid rgba(247,241,227,.18);text-align:center;font-size:.88rem;color:rgba(247,241,227,.65)}
  footer a{color:var(--gold-soft)}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="logo">فكرة<span>.</span></div>
    <div class="rule"></div>
    <p class="tagline">تطبيق الاختبارات — <strong>ستة امتحانات كاملة</strong> للصف الرابع الابتدائي الترم الأول،
    بنموذج الإجابة، تفتح من أي موبايل أو كمبيوتر من غير تحميل ولا تسجيل.</p>
  </header>

  <main>
    <h2 class="section-title">اختر المادة</h2>
    <div class="grid">@@CARDS@@</div>

    <div class="note">
      <b>إيه اللي جوه التطبيق؟</b> كل امتحان من امتحانات فكرة الستة (ورقة + نموذج إجابة) بنفس مواصفات ورقة الامتحان الرسمية:
      اختر الإجابة الصحيحة، أكمل، صح/خطأ وصحّح الخطأ، وصّل، أجب، وموضوع تعبيري.
      وفي كل تطبيق أربع طرق للتدريب: <b>تدريب</b> (تصحيح بعد كل سؤال)، <b>امتحان</b> (الإجابات في الآخر)،
      <b>مراجعة الأخطاء</b> (الأسئلة اللي غلطت فيها بس)، و<b>تحدي بمؤقت</b>. النتيجة بتتحسب من درجات الامتحان نفسه،
      والتقدم بيتحفظ على جهازك، وفي آخر كل اختبار <b>تقرير لولي الأمر</b> بالعربي يوضح نقاط الضعف.
      وزرار «تنزيل نسخة أوفلاين» بيحمّل التطبيق كملف واحد يشتغل من غير نت.
    </div>
  </main>

  <footer>
    فكرة — محتوى تعليمي مجاني للصف الرابع الابتدائي ·
    <a href="../">الصفحة الرئيسية</a>
  </footer>
</div>
</body>
</html>
'''

CARD = '''<article class="card">
  <span class="subject">%(tag)s</span>
  <h3>%(name)s</h3>
  <p>%(desc)s</p>
  <a class="btn" href="%(file)s">افتح التطبيق</a>
</article>'''


def main():
    cards, summary = [], []
    for slug, ar_name, en_name, lang in SUBJECTS:
        data, counts, dropped = convert(slug, ar_name, en_name, lang)
        fname = '%s.html' % ('social-studies' if slug == 'social' else slug)
        size = build_app(data, os.path.join(APPS, fname))
        json.dump(data, open(os.path.join(ENG, 'datasets', 'fikra-exam-%s.json' % slug), 'w', encoding='utf-8'),
                  ensure_ascii=False, indent=1)
        total = counts['mcq'] + counts['tf'] + counts['short']
        parts = []
        if counts['mcq']:
            parts.append('%d اختيار من متعدد' % counts['mcq'])
        if counts['tf']:
            parts.append('%d صح/خطأ' % counts['tf'])
        if counts['short']:
            parts.append('%d إجابة قصيرة' % counts['short'])
        desc = '%d سؤالًا: %s — مع نموذج إجابة الامتحان.' % (total, '، '.join(parts))
        cards.append(CARD % {'tag': 'إنجليزي' if lang == 'en' else 'عربي',
                             'name': ar_name, 'desc': desc, 'file': fname})
        summary.append((fname, total, counts, size, dropped))

    open(os.path.join(APPS, 'index.html'), 'w', encoding='utf-8').write(HUB.replace('@@CARDS@@', '\n    '.join(cards)))

    for fname, total, counts, size, dropped in summary:
        print('%-22s %3d items  mcq=%-3d tf=%-3d short=%-3d  %6.1f KB' %
              (fname, total, counts['mcq'], counts['tf'], counts['short'], size / 1024))
        for d in dropped:
            print('   DROPPED', d)

    # engine bundle for the repo
    for src, dst in ((os.path.join(ROOT, 'apps', 'engine.js'), 'engine.js'),
                     (os.path.join(ROOT, 'apps', 'style.css'), 'style.css'),
                     (os.path.abspath(__file__), 'build_site.py')):
        open(os.path.join(ENG, dst), 'w', encoding='utf-8').write(open(src, encoding='utf-8').read())
    print('hub + engine bundle written')


if __name__ == '__main__':
    main()
