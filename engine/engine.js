/* Fikra Quiz Engine - standalone, offline, no external deps */
(function(){
"use strict";
var L = DATA.lang === 'ar';
var STR = {
  home: L? 'الرئيسية':'Home', start: L? 'ابدأ':'Start', modes: L? 'اختر نوع التدريب':'Choose a mode',
  training: L? 'وضع التدريب':'Training', trainingD: L? 'تعرف الإجابة الصحيحة بعد كل سؤال':'Instant feedback after every question',
  exam: L? 'وضع الامتحان':'Exam', examD: L? 'الإجابات تظهر بعد التسليم':'Answers shown only at the end',
  review: L? 'مراجعة الأخطاء':'Review mistakes', reviewD: L? 'أسئلة أخطأت فيها فقط':'Only the questions you got wrong',
  challenge: L? 'وضع التحدي':'Challenge', challengeD: L? '20 سؤالاً عشوائياً بمؤقت':'20 random questions against the clock',
  sections: L? 'اختر الوحدة أو الدرس':'Choose a unit or lesson', all: L? 'المذكرة كاملة':'Whole booklet',
  points: L? 'نقاط':'Points', next: L? 'التالي':'Next', prev: L? 'السابق':'Back', submit: L? 'تسليم':'Submit',
  finish: L? 'إنهاء وعرض النتيجة':'Finish & see result', correct: L? 'إجابة صحيحة':'Correct', wrong: L? 'إجابة خاطئة':'Wrong answer',
  model: L? 'الإجابة النموذجية':'Model answer', your: L? 'إجابتك':'Your answer', skip: L? 'تخطي':'Skip',
  time: L? 'الوقت':'Time', score: L? 'الدرجة':'Score', pct: L? 'النسبة':'Percentage', level: L? 'المستوى':'Level',
  retry: L? 'إعادة الاختبار':'Retake', retryWrong: L? 'إعادة اختبار الأخطاء':'Retest mistakes', homeBtn: L? 'القائمة الرئيسية':'Main menu',
  report: L? 'تقرير ولي الأمر':'Parent report', reviewList: L? 'الأسئلة التي أخطأت فيها':'Questions you got wrong',
  selfGrade: L? 'قيّم إجابتك بنفسك':'Grade your own answer', yes: L? 'إجابتي مطابقة':'My answer matches',
  partial: L? 'قريبة من الصحيحة':'Partly right', no: L? 'إجابتي خاطئة':'Wrong',
  answered: L? 'تمت الإجابة':'Answered', unanswered: L? 'بدون إجابة':'Not answered',
  of: L? 'من':'of', q: L? 'سؤال':'Q', true_: L? 'صح':'True', false_: L? 'خطأ':'False',
  hist: L? 'أفضل نتيجة':'Best score', nq: L? 'عدد الأسئلة':'Questions', weak: L? 'نقاط تحتاج مراجعة':'Areas to review',
  emptyReview: L? 'لا توجد أخطاء محفوظة بعد. ابدأ اختباراً أولاً.':'No saved mistakes yet. Take a quiz first.',
  goodluck: L? 'بالتوفيق!':'Good luck!', confirm: L? 'هل أنت متأكد؟':'Are you sure?'
};
var BADGES = [
  {id:'first', ar:'أول اختبار', en:'First quiz', em:'◎'},
  {id:'pass', ar:'نجحت 60%+', en:'Passed 60%+', em:'✔'},
  {id:'good', ar:'80% أو أكثر', en:'80% or more', em:'✦'},
  {id:'perfect', ar:'درجة كاملة', en:'Full marks', em:'★'},
  {id:'ten', ar:'10 اختبارات', en:'10 quizzes', em:'✚'},
  {id:'challenger', ar:'تحدي مكتمل', en:'Challenge done', em:'⚡'}
];
var MOTIV = L? ['أحسنت! استمر.','رائع جداً!','ممتاز، أنت تتقدم!','إجابة موفقة!','مذهل!','أنت بطل!']
              : ['Well done! Keep going.','Excellent!','Great progress!','Nice one!','Brilliant!','You are on fire!'];
var K = 'fikra_quiz_' + DATA.slug;
var P = {points:0, best:0, runs:0, wrong:[], badges:[], mute:false, hist:[]};
function saveP(){ try{ localStorage.setItem(K, JSON.stringify(P)); }catch(e){} }
function loadP(){ try{ var s = localStorage.getItem(K); if(s) P = Object.assign(P, JSON.parse(s)); }catch(e){} }
function $(s){ return document.querySelector(s); }
function el(t,c,h){ var d=document.createElement(t); if(c)d.className=c; if(h!=null)d.innerHTML=h; return d; }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i];a[i]=a[j];a[j]=t; } return a; }
var AC = null;
function beep(kind){
  if(P.mute) return;
  try{
    AC = AC || new (window.AudioContext||window.webkitAudioContext)();
    var o = AC.createOscillator(), g = AC.createGain();
    o.connect(g); g.connect(AC.destination);
    var f = kind==='ok'? 740 : kind==='bad'? 190 : 520;
    o.type = kind==='bad'?'sawtooth':'sine';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.16, AC.currentTime+0.02);
    if(kind==='ok'){ o.frequency.setValueAtTime(740,AC.currentTime); o.frequency.setValueAtTime(988,AC.currentTime+0.09); }
    g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime+0.28);
    o.start(); o.stop(AC.currentTime+0.3);
  }catch(e){}
}
function confetti(){
  var box = el('div','celebration'); document.body.appendChild(box);
  var cols = ['#22c55e','#0ea5e9','#f59e0b','#ef4444','#a855f7'];
  for(var i=0;i<36;i++){
    var c = el('div','conf'); c.style.left = Math.random()*100+'vw'; c.style.top = '-20px';
    c.style.background = cols[i%cols.length]; c.style.animationDelay = (Math.random()*0.5)+'s';
    box.appendChild(c);
  }
  setTimeout(function(){ box.remove(); }, 2400);
}
function fmt(t){ var m = Math.floor(t/60), s = t%60; return (m<10?'0':'')+m+':'+(s<10?'0':'')+s; }

var S = null, timerId = null;
function allQ(){ var out=[]; DATA.sections.forEach(function(sec){ sec.items.forEach(function(it){ it.sec = sec.title; out.push(it); }); }); return out; }
var INDEX = allQ();

function home(){
  clearInterval(timerId); timerId=null;
  $('#screen').innerHTML = '';
  var hero = el('div','card hero');
  hero.appendChild(el('h1',null,esc(DATA.title)));
  hero.appendChild(el('div','sub',esc(DATA.subtitle)));
  var st = el('div','sub'); st.style.marginTop='8px';
  st.innerHTML = '<b>'+STR.nq+':</b> '+INDEX.length+' &nbsp;|&nbsp; <b>'+STR.points+':</b> '+P.points+' &nbsp;|&nbsp; <b>'+STR.hist+':</b> '+(P.best||0)+'%';
  hero.appendChild(st);
  $('#screen').appendChild(hero);

  var m = el('div','card');
  m.appendChild(el('h2',null,STR.modes));
  var modes = [
    ['training','◎',STR.training,STR.trainingD],
    ['exam','✎',STR.exam,STR.examD],
    ['review','↻',STR.review,STR.reviewD],
    ['challenge','⚡',STR.challenge,STR.challengeD]
  ];
  modes.forEach(function(mo){
    var b = el('div','mode'); b.setAttribute('role','button'); b.tabIndex=0;
    b.innerHTML = '<div class="em">'+mo[1]+'</div><div><b>'+mo[2]+'</b><span>'+mo[3]+'</span></div>';
    b.onclick = function(){ pickSection(mo[0]); };
    m.appendChild(b);
    m.appendChild(el('div',null,'')).style.height='8px';
  });
  $('#screen').appendChild(m);

  var bd = el('div','card');
  bd.appendChild(el('h2',null,L?'شاراتك':'Your badges'));
  var wrap = el('div','badges');
  BADGES.forEach(function(b){
    var on = P.badges.indexOf(b.id)>=0;
    wrap.appendChild(el('span','badge'+(on?'':' off'), b.em+' '+(L?b.ar:b.en)));
  });
  bd.appendChild(wrap);
  var btnRow = el('div','grid');
  var rb = el('button','btn ghost',STR.report); rb.onclick=function(){ parentReport(null); };
  btnRow.appendChild(rb);
  var rs = el('button','btn ghost', L?'تصفير التقدم':'Reset progress');
  rs.onclick=function(){ if(confirm(STR.confirm)){ P={points:0,best:0,runs:0,wrong:[],badges:[],mute:P.mute,hist:[]}; saveP(); home(); } };
  btnRow.appendChild(rs);
  bd.appendChild(btnRow);
  $('#screen').appendChild(bd);
}

function pickSection(mode){
  if(mode==='review'){
    if(!P.wrong.length){ alert(STR.emptyReview); return; }
    startQuiz(mode, P.wrong.slice()); return;
  }
  $('#screen').innerHTML='';
  var c = el('div','card');
  c.appendChild(el('h2',null,STR.sections));
  var mk = function(label, n, ids){
    var b = el('button','btn ghost', label + ' <span class="pill">'+n+'</span>');
    b.style.marginTop='8px'; b.style.textAlign = L?'right':'left';
    b.onclick = function(){ startQuiz(mode, ids); };
    c.appendChild(b);
  };
  mk(STR.all, INDEX.length, null);
  DATA.sections.forEach(function(sec){ mk(sec.title, sec.items.length, sec.items.map(function(x){ return x.id; })); });
  var back = el('button','btn', STR.homeBtn); back.style.marginTop='14px'; back.onclick=home;
  c.appendChild(back);
  $('#screen').appendChild(c);
}

function startQuiz(mode, ids){
  var pool = INDEX.filter(function(q){ return !ids || ids.indexOf(q.id)>=0; });
  if(mode==='challenge'){ pool = shuffle(pool.slice()).slice(0, Math.min(20,pool.length)); }
  else if(mode!=='review'){ pool = shuffle(pool.slice()); }
  S = {mode:mode, qs:pool, i:0, ans:{}, t0:Date.now(), left: mode==='challenge'? 600 : 0, done:false};
  clearInterval(timerId);
  if(mode==='challenge'){
    timerId = setInterval(function(){
      if(!S||S.done) return;
      S.left--; var tl=$('#timer'); if(tl) tl.textContent = '⏱ '+fmt(Math.max(0,S.left));
      if(S.left<=0){ finish(true); }
    },1000);
  }
  renderQ();
}

function renderQ(){
  var q = S.qs[S.i], sc = $('#screen');
  sc.innerHTML='';
  var c = el('div','card');
  var pctv = Math.round(((S.i+1)/S.qs.length)*100);
  var meta = el('div','qmeta');
  meta.innerHTML = '<span>'+(L?'سؤال':'Q')+' '+(S.i+1)+' '+STR.of+' '+S.qs.length+'</span><span id="timer">'+(S.mode==='challenge'?'⏱ '+fmt(S.left):'')+'</span>';
  c.appendChild(meta);
  var bar = el('div','bar'); var fill = el('i'); fill.style.width = pctv+'%'; bar.appendChild(fill); c.appendChild(bar);
  var tag = el('div','sub');
  tag.innerHTML = esc(q.sec) + (q.ref? ' &middot; '+esc(q.ref):'');
  c.appendChild(tag);
  c.appendChild(el('div','qtext', esc(q.q)));

  var ans = S.ans[q.id];
  var locked = S.mode==='exam' ? false : (ans!==undefined && S.mode==='training');

  if(q.t==='mcq' || q.t==='tf'){
    var opts = q.t==='tf' ? [STR.true_, STR.false_] : q.opts;
    var box = el('div','opts');
    opts.forEach(function(o, idx){
      var val = q.t==='tf' ? (idx===0) : idx;
      var b = el('div','opt');
      b.innerHTML = '<div class="ltr">'+(q.t==='tf'? (idx===0?'✓':'✗') : String.fromCharCode(97+idx))+ '</div><div>'+esc(o)+'</div>';
      if(ans!==undefined && ans===val) b.classList.add('sel');
      if(S.mode==='training' && ans!==undefined){
        if(val===q.a) b.classList.add('ok');
        else if(val===ans) b.classList.add('bad');
      }
      b.onclick = function(){
        if(S.mode==='training' && S.ans[q.id]!==undefined) return;
        S.ans[q.id] = val;
        if(S.mode==='training'){ beep(val===q.a?'ok':'bad'); }
        renderQ();
      };
      box.appendChild(b);
    });
    c.appendChild(box);
  } else {
    var ta = el('textarea');
    ta.placeholder = L?'اكتب إجابتك هنا...':'Type your answer here...';
    ta.value = (ans && ans.text) || '';
    ta.oninput = function(){ S.ans[q.id] = {text:ta.value, grade:(S.ans[q.id]||{}).grade}; };
    c.appendChild(ta);

  }

  if(S.mode==='training' && S.ans[q.id]!==undefined){
    var ok = (q.t==='short') ? (S.ans[q.id].grade===1) : (S.ans[q.id]===q.a);
    var fb = el('div','fb '+(ok?'ok':'bad'));
    fb.innerHTML = '<b>'+(ok?('✔ '+STR.correct):('✘ '+STR.wrong))+'</b>'+
      (q.t==='short'? '<div><b style="display:inline">'+STR.model+': </b>'+esc(q.a)+'</div>' :
        (ok? esc(MOTIV[Math.floor(Math.random()*MOTIV.length)]) : '<div><b style="display:inline">'+STR.model+': </b>'+esc(answerText(q))+'</div>'));
    if(q.hint) fb.innerHTML += '<div class="sub" style="margin-top:6px">'+esc(q.hint)+'</div>';
    c.appendChild(fb);
    if(q.t==='short'){
      var g = el('div','grid');
      [['✓ '+STR.yes,1],['≈ '+STR.partial,0.5],['✗ '+STR.no,0]].forEach(function(pair){
        var b2 = el('button','btn '+(pair[1]===1?'ok':pair[1]===0.5?'warn':'bad'), pair[0]);
        b2.onclick = function(){ var cur = S.ans[q.id]||{text:ta.value}; cur.grade = pair[1]; S.ans[q.id]=cur; beep(pair[1]===1?'ok':'bad'); renderQ(); };
        g.appendChild(b2);
      });
      c.appendChild(el('div','sub', STR.selfGrade)); c.appendChild(g);
    }
  }

  var nav = el('div','nav');
  var pv = el('button','btn ghost', STR.prev); pv.disabled = S.i===0; pv.onclick=function(){ if(S.i>0){S.i--;renderQ();} };
  nav.appendChild(pv);
  if(S.i < S.qs.length-1){
    var nx = el('button','btn', STR.next); nx.onclick=function(){ S.i++; renderQ(); }; nav.appendChild(nx);
  } else {
    var fn = el('button','btn ok', STR.finish); fn.onclick=function(){ finish(false); }; nav.appendChild(fn);
  }
  c.appendChild(nav);
  var hb = el('button','btn ghost', STR.homeBtn); hb.style.marginTop='8px'; hb.onclick=function(){ if(confirm(STR.confirm)){ home(); } };
  c.appendChild(hb);
  sc.appendChild(c);
  window.scrollTo(0,0);
}

function answerText(q){
  if(q.t==='tf') return q.a? STR.true_:STR.false_;
  return (q.opts && q.opts[q.a]!=null)? q.opts[q.a] : String(q.a);
}
function isRight(q, a){
  if(a===undefined) return false;
  if(q.t==='short') return a.grade===1;
  return a===q.a;
}
function pts(q, a){
  if(a===undefined) return 0;
  if(q.t==='short') return a.grade||0;
  return a===q.a?1:0;
}

function finish(byTime){
  if(!S || S.done) return;
  S.done = true; clearInterval(timerId); timerId=null;
  var total = S.qs.length, got = 0, right=0, wrong=0, skipped=0, perSec = {};
  S.qs.forEach(function(q){
    var a = S.ans[q.id];
    if(a===undefined) skipped++;
    var p = pts(q,a); got += p;
    if(isRight(q,a)) right++; else if(a!==undefined) wrong++;
    var s = q.sec||''; perSec[s] = perSec[s]||{n:0,r:0}; perSec[s].n++; if(isRight(q,a)) perSec[s].r++;
  });
  var pct = total? Math.round(got/total*100) : 0;
  var secs = Math.round((Date.now()-S.t0)/1000);
  P.runs++; P.points += right*10; P.best = Math.max(P.best, pct);
  var wrongIds = S.qs.filter(function(q){ return !isRight(q, S.ans[q.id]); }).map(function(q){ return q.id; });
  P.wrong = wrongIds.slice();
  var nb = [];
  if(P.runs>=1) nb.push('first');
  if(pct>=60) nb.push('pass');
  if(pct>=80) nb.push('good');
  if(pct===100) nb.push('perfect');
  if(P.runs>=10) nb.push('ten');
  if(S.mode==='challenge') nb.push('challenger');
  var newly = nb.filter(function(b){ return P.badges.indexOf(b)<0; });
  P.badges = Array.from(new Set(P.badges.concat(nb)));
  P.hist = P.hist.concat([{d:new Date().toISOString().slice(0,10), p:pct, m:S.mode}]).slice(-30);
  saveP();
  if(pct>=60){ confetti(); beep('ok'); }
  var res = {total:total, got:got, right:right, wrong:wrong, skipped:skipped, pct:pct, secs:secs, perSec:perSec, byTime:!!byTime, mode:S.mode, wrongIds:wrongIds, newly:newly};
  showResult(res);
}

function levelName(p){
  if(p>=90) return L?'ممتاز':'Excellent';
  if(p>=75) return L?'جيد جداً':'Very good';
  if(p>=60) return L?'جيد':'Good';
  if(p>=40) return L?'يحتاج مراجعة':'Needs review';
  return L?'يحتاج مراجعة كثيرة':'Needs a lot of review';
}
function showResult(r){
  var sc = $('#screen'); sc.innerHTML='';
  var c = el('div','card hero');
  c.appendChild(el('h1',null, r.pct+'%'));
  c.appendChild(el('div','sub', (r.byTime? (L?'انتهى وقت التحدي':'Challenge time is up') : STR.finish) + ' &middot; '+levelName(r.pct)));
  sc.appendChild(c);
  var s = el('div','card');
  var st = el('div','stat');
  st.innerHTML = '<div><b>'+r.got+'/'+r.total+'</b><span>'+STR.score+'</span></div>'+
                 '<div><b>'+r.pct+'%</b><span>'+STR.pct+'</span></div>'+
                 '<div><b style="color:#16a34a">'+r.right+'</b><span>'+(L?'صحيحة':'Correct')+'</span></div>'+
                 '<div><b style="color:#dc2626">'+r.wrong+'</b><span>'+(L?'خاطئة':'Wrong')+'</span></div>'+
                 '<div><b>'+r.skipped+'</b><span>'+STR.unanswered+'</span></div>'+
                 '<div><b>'+fmt(r.secs)+'</b><span>'+STR.time+'</span></div>';
  s.appendChild(st);
  if(r.newly.length){
    var bw = el('div','badges');
    r.newly.forEach(function(id){ var b = BADGES.filter(function(x){return x.id===id;})[0]; if(b) bw.appendChild(el('span','badge', b.em+' '+(L?b.ar:b.en))); });
    s.appendChild(el('h2',null,L?'شارات جديدة!':'New badges!')); s.appendChild(bw);
  }
  var weak = Object.keys(r.perSec).filter(function(k){ return r.perSec[k].r/r.perSec[k].n < 0.6; });
  if(weak.length){
    s.appendChild(el('h2',null,STR.weak));
    s.appendChild(el('div','sub', weak.map(function(k){ return esc(k)+' ('+r.perSec[k].r+'/'+r.perSec[k].n+')'; }).join(' &middot; ')));
  }
  var g = el('div','grid');
  if(r.wrongIds.length){ var b1 = el('button','btn', STR.reviewList); b1.onclick=function(){ showReview(r); }; g.appendChild(b1); }
  if(r.wrongIds.length){ var b2 = el('button','btn warn', STR.retryWrong); b2.onclick=function(){ startQuiz('review', r.wrongIds); }; g.appendChild(b2); }
  var b3 = el('button','btn ghost', STR.retry); b3.onclick=function(){ pickSection(r.mode==='review'?'exam':r.mode); }; g.appendChild(b3);
  var b4 = el('button','btn ghost', STR.report); b4.onclick=function(){ parentReport(r); }; g.appendChild(b4);
  var b5 = el('button','btn ghost', STR.homeBtn); b5.onclick=home; g.appendChild(b5);
  s.appendChild(g);
  sc.appendChild(s);
  window.scrollTo(0,0);
}

function showReview(r){
  var sc = $('#screen'); sc.innerHTML='';
  var c = el('div','card');
  c.appendChild(el('h1',null,STR.reviewList));
  if(!r.wrongIds.length) c.appendChild(el('div','sub', L?'ما شاء الله، لا توجد أخطاء.':'No mistakes. Well done!'));
  r.wrongIds.forEach(function(id, k){
    var q = INDEX.filter(function(x){return x.id===id;})[0]; if(!q) return;
    var a = S.ans[q.id];
    var w = el('div','wrongitem');
    var yours = a===undefined? '—' : (q.t==='short'? esc(a.text||'') : esc(answerTextOf(q,a)));
    w.innerHTML = '<div class="qq">'+(k+1)+'. '+esc(q.q)+'</div>'+
      '<div class="yy">'+STR.your+': '+yours+'</div>'+
      '<div class="aa">'+STR.model+': '+esc(q.t==='short'? q.a : answerText(q))+'</div>'+
      (q.hint? '<div class="sub">'+esc(q.hint)+'</div>':'');
    c.appendChild(w);
  });
  var g = el('div','grid');
  if(r.wrongIds.length){ var b2 = el('button','btn warn', STR.retryWrong); b2.onclick=function(){ startQuiz('review', r.wrongIds); }; g.appendChild(b2); }
  var b5 = el('button','btn ghost', STR.homeBtn); b5.onclick=home; g.appendChild(b5);
  c.appendChild(g);
  sc.appendChild(c); window.scrollTo(0,0);
}
function answerTextOf(q, a){
  if(q.t==='tf') return a? STR.true_:STR.false_;
  return (q.opts && q.opts[a]!=null)? q.opts[a] : String(a);
}

function parentReport(r){
  var sc = $('#screen'); sc.innerHTML='';
  var c = el('div','card report');
  var today = new Date().toLocaleDateString('ar-EG');
  var html = '<h1 style="direction:rtl">تقرير ولي الأمر</h1>'+
    '<div>المادة: '+esc(DATA.subject_ar||DATA.subject)+' &middot; الصف: الرابع الابتدائي &middot; الترم الأول &middot; التاريخ: '+today+'</div>'+
    '<div>المذكرة: '+esc(DATA.title_ar||DATA.title)+'</div>';
  if(r){
    html += '<table><tr><th>البند</th><th>القيمة</th></tr>'+
      '<tr><td>الدرجة</td><td>'+r.got+' من '+r.total+'</td></tr>'+
      '<tr><td>النسبة</td><td>'+r.pct+'%</td></tr>'+
      '<tr><td>صحيحة / خاطئة / بدون إجابة</td><td>'+r.right+' / '+r.wrong+' / '+r.skipped+'</td></tr>'+
      '<tr><td>الوقت المستغرق</td><td>'+fmt(r.secs)+'</td></tr>'+
      '<tr><td>وضع الاختبار</td><td>'+({training:'تدريب',exam:'امتحان',review:'مراجعة أخطاء',challenge:'تحدي'}[r.mode]||r.mode)+'</td></tr>'+
      '<tr><td>تقييم المستوى</td><td>'+levelName(r.pct)+'</td></tr></table>';
    html += '<h3>الأداء حسب الوحدات</h3><table><tr><th>الوحدة / الدرس</th><th>صحيحة</th><th>الإجمالي</th><th>النسبة</th></tr>';
    Object.keys(r.perSec).forEach(function(k){ var o=r.perSec[k]; html += '<tr><td>'+esc(k)+'</td><td>'+o.r+'</td><td>'+o.n+'</td><td>'+Math.round(o.r/o.n*100)+'%</td></tr>'; });
    html += '</table>';
    var weak = Object.keys(r.perSec).filter(function(k){ return r.perSec[k].r/r.perSec[k].n < 0.6; });
    html += '<h3>نقاط تحتاج مراجعة</h3><div>'+(weak.length? weak.map(esc).join(' &middot; ') : 'لا شيء — أداء متوازن')+'</div>';
    html += '<h3>الأسئلة التي أخطأ فيها</h3><ol>';
    r.wrongIds.forEach(function(id){ var q = INDEX.filter(function(x){return x.id===id;})[0]; if(q) html += '<li>'+esc(q.q)+' — <b>'+esc(q.t==='short'? q.a : answerText(q))+'</b></li>'; });
    html += '</ol>';
  } else {
    html += '<table><tr><th>عدد الاختبارات</th><td>'+P.runs+'</td></tr><tr><th>أفضل نسبة</th><td>'+P.best+'%</td></tr><tr><th>النقاط</th><td>'+P.points+'</td></tr><tr><th>عدد الأسئلة المحفوظة للمراجعة</th><td>'+P.wrong.length+'</td></tr></table>';
  }
  html += '<div style="margin-top:10px;font-size:12px;color:#666">هذا التقرير يُنشأ على الجهاز نفسه ويُحفظ محلياً. لا يُرسل أي شيء إلى الإنترنت.</div>';
  c.innerHTML = html;
  var g = el('div','grid');
  var b1 = el('button','btn', 'طباعة / حفظ PDF'); b1.onclick=function(){ window.print(); }; g.appendChild(b1);
  var b2 = el('button','btn ghost', STR.homeBtn); b2.onclick=home; g.appendChild(b2);
  c.appendChild(g);
  sc.appendChild(c); window.scrollTo(0,0);
}

function topbar(){
  var tb = el('div','topbar');
  tb.innerHTML = '<button class="iconbtn" id="hm">⌂</button><div class="ttl">'+esc(DATA.short||DATA.title)+'</div>'+
    '<span class="pill" id="pts">⭐ '+P.points+'</span>'+
    '<button class="iconbtn" id="mute">'+(P.mute?'✕':'♪')+'</button>';
  document.body.insertBefore(tb, document.body.firstChild);
  $('#hm').onclick = function(){ if(!S||S.done||confirm(STR.confirm)) home(); };
  $('#mute').onclick = function(){ P.mute = !P.mute; saveP(); $('#mute').textContent = P.mute?'✕':'♪'; };
}
function refreshPts(){ var p=$('#pts'); if(p) p.textContent='★ '+P.points; }

/* ---- self test ---- */
function selftest(){
  var out = [];
  var n = INDEX.length;
  out.push('items='+n);
  var byType = {}; INDEX.forEach(function(q){ byType[q.t]=(byType[q.t]||0)+1; });
  out.push('types='+JSON.stringify(byType));
  var bad = INDEX.filter(function(q){
    if(q.t==='mcq') return !(q.opts && q.opts.length>=2 && q.a>=0 && q.a<q.opts.length);
    if(q.t==='tf') return !(q.a===true||q.a===false);
    if(q.t==='short') return !(typeof q.a==='string' && q.a.length>0);
    return true;
  });
  out.push('invalid='+bad.length + (bad.length? ' first='+JSON.stringify(bad[0]).slice(0,160):''));
  var ids = {}; var dup = 0; INDEX.forEach(function(q){ if(ids[q.id]) dup++; ids[q.id]=1; });
  out.push('dupIds='+dup);
  // simulate a perfect exam
  startQuiz('exam', null);
  out.push('started='+S.qs.length);
  S.qs.forEach(function(q, i){
    S.i = i;
    if(q.t==='short'){ S.ans[q.id] = {text:q.a, grade:1}; }
    else { S.ans[q.id] = q.a; }
  });
  var got=0; S.qs.forEach(function(q){ got += pts(q,S.ans[q.id]); });
  out.push('perfectScore='+got+'/'+S.qs.length);
  // render every question once to catch UI errors
  var errs = 0;
  for(var i=0;i<S.qs.length;i++){ S.i=i; try{ renderQ(); }catch(e){ errs++; } }
  out.push('renderErrors='+errs);
  finish(false);
  out.push('resultPct='+ (document.querySelector('.card.hero h1')? document.querySelector('.card.hero h1').textContent : 'NA'));
  out.push('badges='+P.badges.join(','));
  var d = el('div'); d.id='selftest'; d.style.cssText='position:fixed;bottom:0;left:0;background:#000;color:#0f0;font:11px monospace;padding:4px;z-index:999';
  d.textContent = out.join(' | '); document.body.appendChild(d);
  document.title = 'SELFTEST ' + (errs===0 && got===S.qs.length ? 'PASS' : 'FAIL');
  try{ localStorage.removeItem(K); }catch(e){}
}
document.addEventListener('DOMContentLoaded', function(){
  document.documentElement.lang = L?'ar':'en';
  if(L) document.body.classList.add('ar');
  document.body.setAttribute('dir', L?'rtl':'ltr');
  loadP(); topbar();
  var scr = el('div'); scr.id='screen'; document.body.appendChild(scr);
  home();
  setInterval(refreshPts, 800);
  if(location.search.indexOf('demosection=')>=0){ var sid=location.search.split('demosection=')[1].split('&')[0];
    var sec=DATA.sections.filter(function(x){return x.id===sid;})[0];
    if(sec){ startQuiz('training', sec.items.map(function(x){return x.id;}));
      if(location.search.indexOf('answered')>=0){ var q1=S.qs[0]; S.ans[q1.id]= q1.t==='short'?{text:'demo',grade:1}: q1.a; renderQ(); } } }
  if(location.search.indexOf('demo')>=0 && location.search.indexOf('demosection')<0){ startQuiz('training', null);
    if(location.search.indexOf('answered')>=0){ var q0=S.qs[0]; S.ans[q0.id]= q0.t==='short'?{text:'demo',grade:1}: q0.a; renderQ(); } }
  if(location.search.indexOf('report=1')>=0){ parentReport(null); }
  if(location.search.indexOf('selftest')>=0){ selftest(); }
});
})();
