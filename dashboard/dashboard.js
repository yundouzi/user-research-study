'use strict';
const REPO='yundouzi/user-research-pilot-data', API='https://api.github.com/repos/'+REPO;
const TYPES={list:'列表',network:'网络',tree:'树状',cluster:'聚类'}, COUNTS=[5,10,15];
const FEATURES=['主题关键词时间轴','转写文本','时间戳评论','情感分析','音频分析特征'];
const LABELS={male:'男',female:'女',almostDaily:'几乎每天',weekly3to5:'每周3–5次',weekly1to2:'每周1–2次',monthly1to3:'每月1–3次',rarely:'很少',ximalaya:'喜马拉雅',xiaoyuzhou:'小宇宙',apple:'Apple 播客',youtube:'YouTube',other:'其他',business:'商业',growthCareer:'自我成长与职业探索',society:'社会',stories:'故事奇谈',humanitiesHistory:'人文历史',technology:'科技',health:'医疗健康',foodLife:'饮食生活',art:'艺术',music:'音乐',casualTalk:'趣味闲谈',commute:'通勤',housework:'家务',exercise:'运动',walking:'散步',workStudy:'工作或学习',beforeSleep:'睡前',dedicated:'专门收听',yes:'是',no:'否',never:'从未',twoToFive:'2–5次',everyEpisode:'每期',subscribedNew:'订阅节目的新内容',heardOld:'听过的旧内容',newInteresting:'感兴趣的新内容',home:'首页或排行榜',search:'关键词搜索',subscriptions:'订阅列表',social:'社交媒体',friends:'朋友',ai:'AI 推荐',what:'内容主题',depth:'讨论深度',guest:'嘉宾观点',context:'当前场景',interest:'个人兴趣',blind:'盲选',type:'节目类型',topicGuest:'主题与嘉宾',summary:'内容简介',reviews:'评论评价',transcript:'转写文本',under1:'1分钟内',oneToThree:'1–3分钟',threeToTen:'3–10分钟',tenToThirty:'10–30分钟',overThirty:'30分钟以上',exit:'立即退出',seek:'跳转',speed:'加速收听',finish:'继续听完',rare:'很少遇到',often:'经常',sometimes:'偶尔',nextShow:'同栏目下一期',system:'系统推荐',similar:'相似主题',stop:'不再收听',podcast_title:'播客标题',hosts_guests:'主持人与嘉宾',description:'播客简介',comments:'评论区',duration:'时长',play_count:'播放量',topic_tags:'主题标签',similar_recommendations:'相似播客推荐'};
const lab=v=>LABELS[v]??v;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);
const bool=v=>v===true||v==='true';
const fm=(v,d=1)=>v==null?'—':Number(v).toFixed(d);
const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
const median=a=>{const b=[...a].sort((x,y)=>x-y),n=b.length;return n?(b[(n-1)>>1]+b[n>>1])/2:null};
const percent=(a,b)=>b?fm(100*a/b,1)+'%':'—';
const vals=(a,k)=>a.map(x=>x[k]).filter(v=>v!=null);
const parseMeta=v=>{if(typeof v==='object'&&v)return v;try{return JSON.parse(v)||{}}catch{return {}}};
const PHASES={formal:'正式实验',pilot:'预测试',test:'系统测试',unknown:'待分类'};
const SETTINGS_KEY='yzh-dashboard-research-classification-v1';
function beijingDate(ts){
 if(!ts||!Number.isFinite(Date.parse(ts)))return '';
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(ts));
 const get=k=>parts.find(p=>p.type===k)?.value;
 return get('year')+'-'+get('month')+'-'+get('day');
}
function validDate(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return '';const d=new Date(v+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v?v:''}
function classification(p,settings){
 const day=validDate(settings.dates?.[p.id])||beijingDate(p.startedAt);
 const manual=Object.hasOwn(PHASES,settings.phases?.[p.id])?settings.phases[p.id]:null;
 const phase=p.test?'test':manual??(day&&validDate(settings.formalStart)?day>=settings.formalStart?'formal':'pilot':'unknown');
 return {day,phase,manual:!p.test&&!!manual,dateManual:!!validDate(settings.dates?.[p.id])};
}
function dateMatches(day,start,end,includeUnknown=false){
 if(!start&&!end)return true;
 return day?(!start||day>=start)&&(!end||day<=end):includeUnknown;
}
const REQUIRED_PROFILE=['gender','age','listening_frequency','platforms','podcast_types','listening_scenes','creation_experience','show_familiarity'];
const REQUIRED_NEEDS=['listening_preference','discovery_start','most_wanted_information','information_need','decision_time','mismatch_action','refind_frequency','after_listening'];
const RANK_FIELDS=['podcast_title','hosts_guests','description','comments','duration','play_count','topic_tags','transcript','similar_recommendations'];
const nonempty=v=>v!=null&&String(v).trim()!=='';
function requiredAnswers(p){
 const checks=[],response=m=>p.rows.find(r=>r.measure===m)?.response;
 const add=(name,ok)=>checks.push({name,ok:!!ok});
 for(const m of [...REQUIRED_PROFILE,...REQUIRED_NEEDS]){const v=response(m);add(m,m==='age'?num(v)>0:nonempty(v))}
 const ranking=String(response('information_ranking')??'').split(';');add('信息排序',ranking.length===9&&new Set(ranking).size===9&&RANK_FIELDS.every(x=>ranking.includes(x)));
 add('播客选择',nonempty(response('selected_episode')));
 for(let i=1;i<=5;i++){const id='T2-D0'+i;for(const m of ['q1_answer','q2_answer','q3_ease_rating']){const r=p.by.get(id+'|'+m);const v=r?.response;add(id+' '+m,m==='q3_ease_rating'?Number.isInteger(num(v))&&num(v)>=1&&num(v)<=7:/^[ABCD]$/.test(String(v??'')))}}
 for(let i=1;i<=12;i++){const id='T3-'+String(i).padStart(2,'0');for(const m of ['visual_comfort_choice','understanding_choice',...(p.task3Revision===2?['exploration_choice']:[])]){const r=p.by.get(id+'|'+m);add(id+' '+m,['A','B'].includes(r?.response))}}
 return {answered:checks.filter(c=>c.ok).length,total:checks.length,missing:checks.filter(c=>!c.ok).map(c=>c.name)};
}
function playbackCoverage(p){
 const played=[],missing=[],unknown=[];
 for(let i=1;i<=5;i++){const t=p.trials.find(t=>t.trial===i);if(t?.play>0)played.push(i);else if(t?.play===0)missing.push(i);else unknown.push(i)}
 return {count:played.length,played,missing,unknown};
}
function normalize(j,source='GitHub'){
 const rows=Array.isArray(j.answers)?j.answers:[], id=j.participant_id??j.participantId??rows[0]?.participant_id;
 if(!id)return null;
 const p={id:String(id),source,version:num(j.study_version??rows[0]?.study_version),status:j.status??'unknown',step:j.current_step??'',startedAt:j.created_at??j.createdAt??j.state?.createdAt??'',date:j.completed_at??j.submitted_at??'',rows,by:new Map(),trials:[],layout:[],flags:[]};
 for(const r of rows)p.by.set(r.question_id+'|'+r.measure,r);
 const get=(q,m)=>p.by.get(q+'|'+m);
 const task3Rows=rows.filter(r=>r.stage==='Task 3');
 p.task3Revision=num(j.state?.task3Revision??j.task3Revision)===2||task3Rows.some(r=>r.measure==='exploration_choice'||num(parseMeta(r.metadata).task3Revision)===2)?2:1;

 for(let i=1;i<=5;i++){
  const q='T2-D0'+i,a=get(q,'q1_answer'),b=get(q,'q2_answer'),c=get(q,'q3_ease_rating');if(!a&&!b&&!c)continue;
  const md=parseMeta((a??b??c).metadata),arm=['A','B'].includes(md.experimentArm)?md.experimentArm:null;
  const t={trial:i,arm,enabled:typeof md.featureEnabled==='boolean'?md.featureEnabled:null,opened:typeof md.featureOpened==='boolean'?md.featureOpened:null,ready:md.featureMaterialReady,configured:md.audioConfigured,play:num(md.playbackCount),start:md.audioStartTime,timedOut:bool(md.timedOut)||bool(a?.timed_out)||bool(b?.timed_out)||bool(c?.timed_out),q1:num(md.q1DurationMs??a?.duration_ms),q2:num(md.q2DurationMs??b?.duration_ms),total:num(md.trialTotalDurationMs??c?.duration_ms),ease:num(c?.response),answers:[1,2].map(n=>{const answer=get(q,'q'+n+'_answer'),correct=get(q,'q'+n+'_correct');return {given:!!answer?.response,correct:correct?.response==='true'||correct?.response===true,known:correct?.response==='true'||correct?.response==='false'||typeof correct?.response==='boolean'}})};
  if(t.ease!=null&&(t.ease<1||t.ease>7))t.ease=null;
  if([t.q1,t.q2,t.total].some(v=>v!=null&&v<0)||t.q1!=null&&t.q2!=null&&t.q2<t.q1)t.timingFlag=true;
  if(t.total!=null&&[t.q1,t.q2].some(v=>v!=null&&v>t.total))t.timingFlag=true;
  p.trials.push(t);
 }
 for(let i=1;i<=12;i++){
  const q='T3-'+String(i).padStart(2,'0');
  for(const [measure,dimension] of [['visual_comfort_choice','visual'],['understanding_choice','find'],['exploration_choice','explore']]){
   const r=get(q,measure);if(!r)continue;const m=parseMeta(r.metadata);
   const actualDimension=dimension==='find'&&(num(m.task3Revision)===2||m.task3Dimension==='goal_directed'||p.task3Revision===2&&num(m.task3Revision)!==1)?'target':dimension;
   const a={type:m.displayAType,count:num(m.displayACount)},b={type:m.displayBType,count:num(m.displayBCount)};
   if(!TYPES[a.type]||!TYPES[b.type]||!COUNTS.includes(a.count)||!COUNTS.includes(b.count))continue;
   p.layout.push({i,dimension:actualDimension,a,b,choice:r.response==='A'?a:r.response==='B'?b:null,timeout:bool(r.timed_out),duration:num(r.duration_ms)});
  }
 }
 const synthetic=bool(j.syntheticTest)||bool(j.state?.syntheticPilot)||/^TEST[-_]/i.test(p.id)||rows.some(r=>/^synthetic_/i.test(r.measure??'')||/^PILOT-/.test(r.question_id??''));
 p.test=synthetic;
 if(synthetic)p.flags.push('明确系统测试记录');
 p.complete=p.status==='complete'&&p.trials.length===5&&p.layout.length===(p.task3Revision===2?36:24);
 p.required=requiredAnswers(p);p.audio=playbackCoverage(p);
 const submitted=p.status==='complete';
 p.flagged=!p.test&&submitted&&(!p.complete||p.required.answered!==p.required.total||p.audio.count!==5);
 if(submitted&&!p.test&&p.required.answered!==p.required.total)p.flags.push('必答题缺失 '+(p.required.total-p.required.answered)+' 项');
 if(submitted&&!p.test&&p.audio.missing.length)p.flags.push('录音未启动播放：'+p.audio.missing.map(i=>'第'+i+'段').join('、'));
 if(submitted&&!p.test&&p.audio.unknown.length)p.flags.push('播放记录缺失：'+p.audio.unknown.map(i=>'第'+i+'段').join('、'));
 p.arm=p.trials.find(t=>t.arm)?.arm??(j.content_arm===0?'A':j.content_arm===1?'B':null);
 if(p.trials.some(t=>t.arm&&t.arm!==p.arm))p.flags.push('实验分组不一致');
 const badTiming=p.trials.filter(t=>t.timingFlag).length;
 if(badTiming)p.flags.push(badTiming+'项音频任务计时异常（耗时已排除）');
 const timeout=p.trials.filter(t=>t.timedOut).length;
 if(timeout)p.flags.push(timeout+'项音频任务超时（保留有效客观题）');
 if(p.complete&&p.trials.some(t=>t.answers.some(a=>!a.given||!a.known)))p.flags.push('部分客观题缺少有效答案或正确标记');
 if(p.complete&&!p.arm)p.flags.push('实验分组缺失');
 if(p.layout.some(x=>x.dimension==='find')&&p.layout.some(x=>x.dimension==='target'||x.dimension==='explore'))p.flags.push('Task 3 新旧题意混合，请核查');
 if(!p.complete&&!p.test)p.flags.push(p.status==='complete'?'记录完整性异常':'问卷尚未完成');
 return p;
}
function distribution(ps,measure){const out=new Map();let n=0;for(const p of ps){const row=p.rows.find(r=>r.measure===measure);if(!row||row.response==null||row.response==='')continue;n++;for(const code of new Set(String(row.response).split(';').filter(Boolean)))out.set(code,(out.get(code)||0)+1)}return {n,items:[...out].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0])))}}
function qualityState(p){return p.test||p.flagged?'排除':p.flags.length?'待核查':'通过初筛'}
const QUALITY_OPTIONS={pass:'有效',review:'待核查',exclude:'排除'};
function qualityDecision(p,settings={}){
 const automatic=qualityState(p),raw=settings.quality?.[p.id],manual=!p.test&&Object.hasOwn(QUALITY_OPTIONS,raw?.state)?raw.state:null;
 return {automatic,manual,state:manual?QUALITY_OPTIONS[manual]:automatic,reason:manual?String(raw.reason??''):'',blocked:p.test||manual==='exclude'||manual==='review'||(!manual&&p.flagged)};
}
function analysisEligible(p,settings={},includeFlagged=false,includePartial=false){
 if(p.test||p.version!==9)return false;
 const q=qualityDecision(p,settings);
 if(q.manual==='exclude')return false;
 if(q.blocked&&!includeFlagged)return false;
 return p.complete||includePartial||p.status==='complete'&&(q.manual==='pass'||includeFlagged&&q.blocked);
}
function questionStats(ts,q){
 const answers=ts.map(t=>t.answers[q]).filter(a=>a.given&&a.known);
 const field=q===0?'q1':'q2';
 const times=ts.filter(t=>t.answers[q].given&&!t.timingFlag).map(t=>t[field]).filter(v=>v!=null&&v>=0);
 return {correct:answers.filter(a=>a.correct).length,den:answers.length,accuracy:answers.length?answers.filter(a=>a.correct).length/answers.length:null,mean:mean(times),median:median(times),timeN:times.length};
}
function questionComparisons(ts){return FEATURES.flatMap((name,i)=>[0,1].map(q=>{
 const trials=ts.filter(t=>t.trial===i+1);
 return {name,q:q+1,A:questionStats(trials.filter(t=>t.arm==='A'),q),B:questionStats(trials.filter(t=>t.arm==='B'),q)};
}))}
function trialStats(ts){const answers=ts.flatMap(t=>t.answers).filter(a=>a.known&&a.given);const valid=ts.filter(t=>!t.timingFlag);return {n:ts.length,correct:answers.filter(a=>a.correct).length,den:answers.length,q1:mean(vals(valid,'q1')),q2:mean(vals(valid,'q2')),q2median:median(vals(valid,'q2')),total:mean(vals(valid.filter(t=>!t.timedOut),'total')),ease:mean(vals(ts,'ease')),open:ts.filter(t=>t.opened).length,enabled:ts.filter(t=>t.enabled).length,timeout:ts.filter(t=>t.timedOut).length}}
const key=x=>x.type+':'+x.count;
function layoutStats(ps,dim){const out=new Map(Object.keys(TYPES).flatMap(type=>COUNTS.map(count=>[key({type,count}),{type,count,wins:0,n:0}])));for(const x of ps.flatMap(p=>p.layout).filter(x=>x.dimension===dim&&x.choice)){out.get(key(x.a)).n++;out.get(key(x.b)).n++;out.get(key(x.choice)).wins++}return [...out.values()]}
function winners(xs){const v=xs.filter(x=>x.n);if(!v.length)return [];const best=Math.max(...v.map(x=>x.wins/x.n));return v.filter(x=>Math.abs(x.wins/x.n-best)<1e-10)}
const combination=x=>TYPES[x.type]+' × '+x.count;
function csvParse(s){const result=[];let row=[],cell='',quote=false;s=s.replace(/^\uFEFF/,'');for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(quote&&s[i+1]==='"'){cell+='"';i++}else quote=!quote}else if(c===','&&!quote){row.push(cell);cell=''}else if((c==='\n'||c==='\r')&&!quote){if(c==='\r'&&s[i+1]==='\n')i++;row.push(cell);if(row.some(v=>v!==''))result.push(row);row=[];cell=''}else cell+=c}if(cell||row.length){row.push(cell);result.push(row)}const head=result.shift()??[];return result.map(r=>Object.fromEntries(head.map((k,i)=>[k,r[i]??''])))}
function fromCSV(s){const groups=new Map();for(const r of csvParse(s)){if(!r.participant_id)continue;if(!groups.has(r.participant_id))groups.set(r.participant_id,[]);groups.get(r.participant_id).push(r)}return [...groups].map(([id,answers])=>({participant_id:id,study_version:answers[0].study_version,status:answers.filter(x=>x.measure==='visual_comfort_choice').length===12?'complete':'in_progress',answers}))}
if(typeof module!=='undefined')module.exports={normalize,qualityState,qualityDecision,analysisEligible,classification,dateMatches,beijingDate,requiredAnswers,playbackCoverage,questionStats,questionComparisons,distribution,trialStats,layoutStats,winners,fromCSV};
if(typeof document!=='undefined')init();
function init(){
 const $=id=>document.getElementById(id);let token='',remote=new Map(),local=new Map(),cache=new Map(),timer=null,busy=false,epoch=0,controller=null,mode='offline',last='';let tab='one';
 let settings={formalStart:'',from:'',to:'',phase:'all',includeUndated:false,phases:{},dates:{},quality:{}};
 try{const saved=JSON.parse(localStorage.getItem(SETTINGS_KEY)||'null');if(saved&&typeof saved==='object')settings={...settings,...saved,phases:saved.phases||{},dates:saved.dates||{},quality:saved.quality||{}}}catch{}
 const saveSettings=()=>{try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings))}catch{setStatus('分类设置无法保存，将仅在当前页面生效',true)}};
 const setStatus=(s,error=false)=>{$('status').textContent=s;$('status').classList.toggle('error',error)};
 const show=()=>{$('connect').hidden=true;$('dashboard').hidden=false;$('logout').hidden=false;$('refresh').hidden=mode!=='live'};
 const table=(headers,rows)=>'<div class="tablewrap"><table><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const card=(title,body)=>'<section class="card"><h3>'+esc(title)+'</h3>'+body+'</section>';
 const kpi=(title,val,sub)=>'<div class="card kpi"><div class="muted">'+esc(title)+'</div><div class="value">'+esc(val)+'</div><div class="muted">'+esc(sub)+'</div></div>';
 const barrow=(title,v,n,cls='')=>'<div class="barrow"><span>'+esc(title)+'</span><div class="track"><div class="bar '+cls+'" style="width:'+Math.min(100,n?100*v/n:0)+'%"></div></div><span class="right">'+esc(v)+' / '+esc(n)+'</span></div>';
 const dist=(ps,m,title)=>{const d=distribution(ps,m);return card(title,'<p class="muted">有效回答 '+d.n+' 人 · 多选题比例可超过100%</p>'+ (d.items.map(([k,v])=>barrow(lab(k),v,d.n)).join('')||'<p class="muted">暂无数据</p>'))};
 const genderDonut=(ps)=>{const d=distribution(ps,'gender'),order=['female','male'];const colors={'female':'#c8727d','male':'#2f706c'};const items=[...order.map(k=>[k,d.items.find(x=>x[0]===k)?.[1]??0]),...d.items.filter(([k])=>!order.includes(k))];const total=items.reduce((sum,[,n])=>sum+n,0);let at=0;const segments=items.filter(([,n])=>n>0).map(([k,n])=>{const from=at;at+=100*n/total;return (colors[k]??'#d99056')+' '+from+'% '+at+'%'});return card('性别分布','<div class="gender-viz"><div class="donut" role="img" aria-label="'+esc(items.map(([k,n])=>lab(k)+' '+n+'人').join('，'))+'" style="background:'+(total?'conic-gradient('+segments.join(',')+')':'#e8dfd2')+'"><div class="donut-hole"><strong>'+d.n+'</strong><span>有效回答</span></div></div><div class="gender-legend">'+items.map(([k,n])=>'<div class="gender-item"><span><i class="swatch" style="background:'+(colors[k]??'#d99056')+'"></i>'+esc(lab(k))+'</span><b>'+n+' 人</b><span class="muted">'+percent(n,d.n)+'</span></div>').join('')+'</div></div>')};
 const comparisonChart=(rows,metric)=>{const isTime=metric==='mean',max=isTime?Math.max(1,...rows.flatMap(r=>['A','B'].map(g=>r[g].mean??0))):1;const niceMax=isTime?Math.ceil(max/10000)*10000:1;const title=isTime?'平均答题耗时（秒）':'正确率';const description=isTime?'Q1/Q2 均为页面展示至首次选择的累计耗时，不能相加；两组使用同一时间刻度。':'分母为有有效答案且有正确标记的客观题；两组使用同一百分比刻度。';return card(title,'<p class="muted">'+description+'</p><div class="legend"><span><i class="swatch" style="background:var(--green)"></i>A 组</span><span><i class="swatch" style="background:var(--orange)"></i>B 组</span></div><div class="ab-axis"><span>0</span><span>'+ (isTime?fm(niceMax/2000,0)+' s':'50%')+'</span><span>'+(isTime?fm(niceMax/1000,0)+' s':'100%')+'</span></div>'+rows.map(r=>'<div class="ab-question"><div class="ab-label">'+esc(r.name)+' <b>Q'+r.q+'</b></div>'+['A','B'].map(g=>{const v=isTime?r[g].mean:r[g].accuracy,n=isTime?r[g].timeN:r[g].den;const val=v==null?'—':isTime?fm(v/1000)+' s':percent(r[g].correct,n);const sub=isTime?'n='+n:r[g].correct+'/'+n;return '<div class="ab-bar-row"><span class="ab-group">'+g+'</span><div class="track ab-track"><div class="bar '+(g==='B'?'orange':'')+'" style="width:'+(v==null?0:Math.min(100,v/niceMax*100))+'%"></div></div><span class="ab-value">'+val+' <small>'+sub+'</small></span></div>'}).join('')+'</div>').join(''))};
 const turn=()=>{for(const t of ['one','two','three','records'])$(t).hidden=t!==tab;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab))};
 function render(){
  const inventory=[...new Map([...local,...remote]).values()].sort((a,b)=>a.id.localeCompare(b.id));
  const classMap=new Map(inventory.map(p=>[p.id,classification(p,settings)]));
  const all=inventory.filter(p=>{const c=classMap.get(p.id);return (settings.phase==='all'||c.phase===settings.phase)&&dateMatches(c.day,settings.from,settings.to,settings.includeUndated)});
  const qualityMap=new Map(all.map(p=>[p.id,qualityDecision(p,settings)]));
  const tests=all.filter(p=>classMap.get(p.id).phase==='test'),flagged=all.filter(p=>qualityMap.get(p.id).blocked&&!p.test),complete=all.filter(p=>p.status==='complete'&&analysisEligible(p,settings)&&classMap.get(p.id).phase!=='test'),partial=all.filter(p=>!p.test&&p.status!=='complete'&&classMap.get(p.id).phase!=='test');
  const ps=all.filter(p=>(classMap.get(p.id).phase!=='test'||settings.phase==='test')&&analysisEligible(p,settings,$('includeFlagged').checked,$('includePartial').checked));
  const target=Math.max(1,num($('target').value)||60),ts=ps.flatMap(p=>p.trials),stats=trialStats(ts),a=ps.filter(p=>p.arm==='A'),b=ps.filter(p=>p.arm==='B');
  const totals=Object.fromEntries(Object.keys(PHASES).map(k=>[k,inventory.filter(p=>classMap.get(p.id).phase===k).length]));
  const formalValid=complete.filter(p=>p.version===9&&classMap.get(p.id).phase==='formal').length;
  $('source').textContent=(mode==='live'?'私有仓库 · 每60秒同步':'本地导入 · 未连接 GitHub')+' · 当前仅分析版本 9 · '+ps.length+' 位纳入'+(last?' · '+last:'');
  $('phaseSummary').textContent='全部记录：'+inventory.length+' · 正式 '+totals.formal+' · 预测试 '+totals.pilot+' · 系统测试 '+totals.test+' · 待分类 '+totals.unknown;
  const dateUnknown=inventory.filter(p=>!classMap.get(p.id).day).length;
  $('dateInfo').textContent='按参与者开始日期（北京时间 UTC+8）筛选，含首尾日期。'+(dateUnknown?' '+dateUnknown+' 份无准确开始日期，可在记录表手动补录。':'');
  $('kpis').innerHTML=kpi('正式有效完成',formalValid+'/'+target,'当前筛选 · 招募进度 '+percent(formalValid,target))+kpi('有效完成（当前范围）',complete.filter(p=>p.version===9).length,'未完成 '+partial.length+' 人')+kpi('A 组 / B 组',a.length+' / '+b.length,'当前纳入样本')+kpi('客观题正确率',percent(stats.correct,stats.den),stats.correct+' / '+stats.den+' 道有效客观题')+kpi('范围内记录',all.length,tests.length+' 系统测试 / '+flagged.length+' 质量待核查/排除');
  $('quality').innerHTML='<div class="notice">默认按自动初筛纳入 v9 已完成问卷；人工判定优先。手动有效的已提交问卷纳入统计，手动待核查需勾选核查选项，手动排除始终不纳入。系统测试不纳入全部/正式分析；未完成问卷仍需单独勾选。自动异常备注及原始数据保留。'+(ps.length<10?' 样本较小，仅供描述性观察。':'')+'</div>';
  $('one').innerHTML='<div class="section-title"><h2>用户画像</h2><span class="muted">n = '+ps.length+'</span></div><div class="grid three">'+[['age','年龄分布'],['gender','性别分布'],['listening_frequency','收听频率'],['platforms','常用平台'],['podcast_types','内容偏好'],['listening_scenes','收听场景'],['creation_experience','创作经验'],['show_familiarity','节目熟悉程度']].map(([m,t])=>m==='gender'?genderDonut(ps):dist(ps,m,t)).join('')+'</div><div class="section-title"><h2>Task 1 · 收听决策</h2></div><div class="grid three">'+[['listening_preference','内容发现偏好'],['discovery_start','发现入口'],['most_wanted_information','最想了解的信息'],['information_need','信息需要'],['decision_time','判断时间（自报）'],['mismatch_action','不符预期时'],['refind_frequency','回找频率'],['after_listening','收听后行为']].map(([m,t])=>dist(ps,m,t)).join('')+'</div>';
  const rank=new Map(),view=new Map();let rankN=0,viewN=0;for(const p of ps){const r=p.rows.find(x=>x.measure==='information_ranking');if(r?.response){rankN++;String(r.response).split(';').forEach((x,i)=>{if(!rank.has(x))rank.set(x,[]);rank.get(x).push(i+1)})}const v=p.rows.find(x=>x.measure==='selected_episode');if(v){viewN++;for(const x of new Set(parseMeta(v.metadata).viewedFieldIds??[]))view.set(x,(view.get(x)||0)+1)}}
  const groupRows=[];const compareCards=[];const questions=questionComparisons(ts);for(let i=1;i<=5;i++){const trials=ts.filter(t=>t.trial===i);for(const arm of ['A','B']){const t=trials.filter(t=>t.arm===arm),s=trialStats(t);groupRows.push([FEATURES[i-1],arm,t.length,t.length?(t.every(x=>x.enabled===true)?'开启':t.every(x=>x.enabled===false)?'关闭':'混合/未知'):'—',s.correct+'/'+s.den+' · '+percent(s.correct,s.den),fm(s.q1==null?null:s.q1/1000),fm(s.q2==null?null:s.q2/1000),fm(s.q2median==null?null:s.q2median/1000),fm(s.total==null?null:s.total/1000),fm(s.ease,2),s.timeout]);}
   const on=trialStats(trials.filter(t=>t.enabled===true)),off=trialStats(trials.filter(t=>t.enabled===false));const max=Math.max(on.q2??0,off.q2??0,1);const value=s=>s.q2==null?'—':fm(s.q2/1000)+'秒';compareCards.push(card(FEATURES[i-1],'<div class="muted">Q2 累计耗时均值 · 开启 n='+on.n+' / 关闭 n='+off.n+'</div>'+[['开启',on,''],['关闭',off,'orange']].map(([l,s,c])=>'<div class="barrow"><span>'+l+'</span><div class="track"><div class="bar '+c+'" style="width:'+((s.q2??0)/max*100)+'%"></div></div><span class="right">'+value(s)+'</span></div>').join('')+'<p class="detail">正确率 '+percent(on.correct,on.den)+' / '+percent(off.correct,off.den)+' · 实际打开 '+on.open+'/'+on.enabled+'</p>'));
  }
  $('two').innerHTML='<div class="section-title"><h2>Task 2 · 信息价值</h2></div><div class="grid">'+card('信息重要性（平均名次越小越重要）',table(['信息','平均名次','实际查看人数'],[...rank].sort((a,b)=>mean(a[1])-mean(b[1])).map(([k,v])=>[lab(k),fm(mean(v),2),(view.get(k)||0)+'/'+viewN]))+'<p class="muted">完整排序 n='+rankN+'；选集行为 n='+viewN+'</p>')+card('辅助功能实际打开',FEATURES.map((f,i)=>{const t=ts.filter(t=>t.trial===i+1&&t.enabled===true);return barrow(f,t.filter(x=>x.opened).length,t.length)}).join(''))+'</div><div class="section-title"><h2>Task 2-D · 听力理解与效率</h2><span class="muted">A/B 同题对比</span></div><div class="grid">'+comparisonChart(questions,'accuracy')+comparisonChart(questions,'mean')+'</div><div class="card" style="margin-top:14px"><h3>逐题 A/B 组数据</h3>'+table(['题目','A组正确率','B组正确率','A组平均(s)','B组平均(s)','A组计时n','B组计时n','A组中位数(s)','B组中位数(s)'],questions.map(r=>[r.name+' Q'+r.q,percent(r.A.correct,r.A.den)+' ('+r.A.correct+'/'+r.A.den+')',percent(r.B.correct,r.B.den)+' ('+r.B.correct+'/'+r.B.den+')',fm(r.A.mean==null?null:r.A.mean/1000),fm(r.B.mean==null?null:r.B.mean/1000),r.A.timeN,r.B.timeN,fm(r.A.median==null?null:r.A.median/1000),fm(r.B.median==null?null:r.B.median/1000)]))+'<p class="muted">仅比较同一道题。无数据用 — 表示，不将其视为 0；样本量较小不代表统计显著差异。</p></div><div class="section-title"><h2>辅助信息开启 / 关闭</h2></div><div class="grid three">'+compareCards.join('')+'</div><div class="card" style="margin-top:14px"><h3>A/B 分组明细</h3>'+table(['任务','组别','人数','条件','正确率','Q1均值(s)','Q2均值(s)','Q2中位数(s)','试次总时长(s)','容易度(1–7)','超时'],groupRows)+'<p class="muted">Q1/Q2是页面展示至首次选择的累计耗时，不能相加。试次总时长均值不含超时；正确率以有有效答案且有正确标记的客观题为分母。</p></div><div class="card" style="margin-top:14px"><h3>参与者 × 任务（Q2 累计时间，秒）</h3>'+table(['参与者','实验组',...FEATURES],ps.map(p=>[p.id,p.arm??'—',...FEATURES.map((_,i)=>{const t=p.trials.find(t=>t.trial===i+1);return t?fm(t.q2==null?null:t.q2/1000)+(t.timedOut?' ⏱':''):'—'})]))+'</div>';
  const drawHeat=(d,title,cohort=ps)=>{const rows=layoutStats(cohort,d),best=winners(rows),n=cohort.filter(p=>p.layout.some(x=>x.dimension===d&&x.choice)).length;return card(title,'<p class="muted">有效参与者 '+n+' 人 · 当前最高：'+esc(best.map(x=>combination(x)+'（'+x.wins+'/'+x.n+'）').join('、')||'暂无')+'</p><div class="heat"><span></span>'+COUNTS.map(c=>'<b>'+c+' 期</b>').join('')+Object.keys(TYPES).map(t=>'<b>'+TYPES[t]+'</b>'+COUNTS.map(c=>{const x=rows.find(v=>v.type===t&&v.count===c);const rate=x.n?x.wins/x.n:0;return '<div class="cell" style="background:rgba(47,112,108,'+(x.n?0.08+.87*rate:.04)+');color:'+(rate>.63?'white':'#2f706c')+'"><strong>'+percent(x.wins,x.n)+'</strong><small>'+x.wins+'/'+x.n+'</small></div>'}).join('')).join('')+'</div>')};
  const old=ps.filter(p=>p.task3Revision===1),revised=ps.filter(p=>p.task3Revision===2);
  const fmtRevision=p=>p.task3Revision===2?'新版 R2':'旧版 R1';
  const layoutSummary=ps.map(p=>{const fmt=dim=>winners(layoutStats([p],dim)).map(x=>combination(x)+' '+x.wins+'/'+x.n).join('、')||'—';const count=dim=>p.layout.filter(x=>x.dimension===dim&&x.choice).length;return [p.id,fmtRevision(p),fmt('visual'),fmt('target'),fmt('explore'),fmt('find'),count('visual')+'/12',count('target')+'/'+(p.task3Revision===2?12:0),count('explore')+'/'+(p.task3Revision===2?12:0),count('find')+'/'+(p.task3Revision===1?12:0)]});
  $('three').innerHTML='<div class="section-title"><h2>Task 3 · 布局 × 信息数量</h2><span class="muted">新版 R2：'+revised.length+' 人 · 旧版 R1：'+old.length+' 人（当前纳入）</span></div><div class="grid">'+drawHeat('visual','视觉舒适度（Q1，新旧合并）')+drawHeat('target','目标导向式检索（新版 Q2）',revised)+drawHeat('explore','探索式检索（新版 Q3）',revised)+drawHeat('find','更容易找到喜欢的播客（旧版 Q2）',old)+'</div><div class="notice">新版 Q2 与旧版 Q2 的题意不同，独立统计；新版 Q3 仅统计新增回答，旧版未询问不计为未选或错误。Q1 文案不变，合并展示为描述性偏好。选择率 = 被选次数 ÷ 在有有效选择的比较中出现次数。并列第一完整保留；不同组合的对手不完全一致。</div><div class="card"><h3>每位参与者的最高选择率组合（含并列）</h3>'+table(['参与者','Task 3 修订','视觉舒适 Q1','目标查找 Q2（新）','探索 Q3（新）','找喜欢播客 Q2（旧）','视觉有效题','目标有效题','探索有效题','旧 Q2 有效题'],layoutSummary)+'</div><div class="card" style="margin-top:14px"><h3>各题选择明细（真实显示组合，非固定 A/B）</h3>'+table(['参与者','修订','题号','视觉舒适','目标查找（新）','探索（新）','找喜欢播客（旧）','整组用时(s)'],ps.flatMap(p=>Array.from({length:12},(_,i)=>{const pick=dim=>p.layout.find(x=>x.i===i+1&&x.dimension===dim);const v=x=>x?.choice?combination(x.choice):'—';const a=pick('visual');return [p.id,fmtRevision(p),i+1,v(a),v(pick('target')),v(pick('explore')),v(pick('find')),fm(a?.duration==null?null:a.duration/1000)]})))+'</div>';
  const recordHeaders=['参与者 ID','来源','北京时间开始日期','实验分类','版本','Task 3 修订','状态','组别','必答题','录音播放','质量状态（可编辑）','自动质量备注','人工备注','纳入'];
  const records=all.map(p=>{const q=qualityMap.get(p.id),state=q.state,cls=state==='通过初筛'||state==='有效'?'':state==='排除'?' danger':' warn',c=classMap.get(p.id),source=p.source==='GitHub'&&local.has(p.id)?'GitHub（本地亦已导入）':p.source;const dayHint=c.day?c.dateManual?'手动补录':'原始记录':'未记录';const choices='<select class="phase-edit" data-participant="'+esc(p.id)+'" aria-label="实验分类"'+(p.test?' disabled':'')+'><option value=""'+(!c.manual?' selected':'')+'>自动：'+PHASES[classification(p,{...settings,phases:{}}).phase]+'</option>'+Object.entries(PHASES).map(([v,l])=>'<option value="'+v+'"'+(c.manual&&c.phase===v?' selected':'')+'>'+l+'</option>').join('')+'</select>';const dateInput='<input type="date" class="date-edit" data-participant="'+esc(p.id)+'" value="'+esc(c.day)+'" aria-label="北京时间开始日期"><small class="muted">'+dayHint+'</small>';const cells=[p.version??'—',p.task3Revision===2?'R2 · 三维':'R1 · 两维',p.test?'测试':p.complete?'已完成':p.status==='complete'?'完整性异常':'进行中',p.arm??'—'];return '<tr><td>'+esc(p.id)+'</td><td>'+esc(source)+'</td><td>'+dateInput+'</td><td>'+choices+'</td>'+cells.map(v=>'<td>'+esc(v)+'</td>').join('')+'<td title="'+esc(p.required.missing.join('、'))+'">'+p.required.answered+'/'+p.required.total+'</td><td title="'+esc('未播放：'+p.audio.missing.join('、')+'；无记录：'+p.audio.unknown.join('、'))+'">'+p.audio.count+'/5</td><td><span class="tag'+cls+'">'+state+(q.manual?' · 人工':'')+'</span><select class="quality-edit" data-participant="'+esc(p.id)+'" aria-label="质量状态"'+(p.test?' disabled':'')+'><option value=""'+(!q.manual?' selected':'')+'>自动：'+esc(q.automatic)+'</option>'+Object.entries(QUALITY_OPTIONS).map(([v,l])=>'<option value="'+v+'"'+(q.manual===v?' selected':'')+'>人工：'+l+'</option>').join('')+'</select></td><td class="quality-remark">'+esc(p.flags.join('；')||'未发现已配置的异常')+'</td><td><input class="quality-reason" data-participant="'+esc(p.id)+'" aria-label="人工质量备注" placeholder="可记录理由" value="'+esc(q.reason)+'"'+(!q.manual?' disabled':'')+'></td><td>'+ (ps.includes(p)?'是':'否')+'</td></tr>'}).join('');
  $('records').innerHTML='<div class="section-title"><h2>参与者记录</h2><label>补充本地 CSV/JSON <input id="importMore" type="file" accept=".csv,.json" multiple></label></div><div class="card"><div class="legend"><span class="tag">通过初筛</span><span class="tag warn">待核查</span><span class="tag danger">排除</span><span class="muted">悬停必答题及录音列可查看缺失项目；人工质量状态优先，自动质量备注始终保留。手动分类、质量判定及日期补录仅存本机，不修改问卷原件。</span></div><div class="tablewrap"><table><thead><tr>'+recordHeaders.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+records+'</tbody></table></div></div><p class="muted" style="margin-top:12px">本地和 GitHub 文件均自动筛查。导入文件仅在当前浏览器内存内合并，按参与者 ID 去重，仓库版本优先。恢复自动分类或质量判定可选择对应下拉框中的自动项；清空补录日期可恢复原始日期。</p>';
  $('records').querySelectorAll('.phase-edit').forEach(el=>el.addEventListener('change',()=>{const id=el.dataset.participant;if(el.value&&Object.hasOwn(PHASES,el.value))settings.phases[id]=el.value;else delete settings.phases[id];saveSettings();render()}));
  $('records').querySelectorAll('.quality-edit').forEach(el=>el.addEventListener('change',()=>{const id=el.dataset.participant;if(Object.hasOwn(QUALITY_OPTIONS,el.value))settings.quality[id]={state:el.value,reason:settings.quality[id]?.reason||''};else delete settings.quality[id];saveSettings();render()}));
  $('records').querySelectorAll('.quality-reason').forEach(el=>el.addEventListener('change',()=>{const id=el.dataset.participant;if(settings.quality[id]){settings.quality[id].reason=el.value.trim();saveSettings()}}));
  $('records').querySelectorAll('.date-edit').forEach(el=>el.addEventListener('change',()=>{const id=el.dataset.participant,day=validDate(el.value);if(day)settings.dates[id]=day;else delete settings.dates[id];saveSettings();render()}));

  $('importMore').addEventListener('change',e=>importFiles(e.target.files));turn();
 }
 async function request(url,signal){const res=await fetch(url,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},cache:'no-store',signal});if(!res.ok)throw new Error('GitHub 请求失败（'+res.status+'）'+(res.status===401?'：令牌无效或过期':res.status===403||res.status===404?'：请检查令牌的仓库读取权限':'') );return res.json()}
 async function sync(){if(busy||!token)return;busy=true;const e=epoch;controller=new AbortController();const signal=controller.signal;$('refresh').disabled=true;setStatus('正在读取…');try{
 const root=await request(API+'/git/trees/main?recursive=1',signal);if(root.truncated)throw new Error('目录过大，无法完整读取；未更新旧数据');
 const files=root.tree.filter(x=>x.type==='blob'&&/^responses\/[^/]+\.json$/.test(x.path));const fresh=new Map(),nextCache=new Map();
 for(let i=0;i<files.length;i+=6){await Promise.all(files.slice(i,i+6).map(async f=>{let p=cache.get(f.sha);if(!p){const blob=await request(API+'/git/blobs/'+f.sha,signal);if(blob.encoding!=='base64')throw new Error('文件编码不支持：'+f.path);const bytes=Uint8Array.from(atob(blob.content.replace(/\s/g,'')),c=>c.charCodeAt(0));p=normalize(JSON.parse(new TextDecoder().decode(bytes)));if(!p)throw new Error('缺少参与者编号：'+f.path)}nextCache.set(f.sha,p);fresh.set(p.id,p)}))}
 if(e!==epoch)return;remote=fresh;cache=nextCache;mode='live';last='更新于 '+new Date().toLocaleTimeString();show();render();setStatus('已连接 · '+last);$('loginError').textContent='';if(!timer)timer=setInterval(sync,60000);
 }catch(err){if(e!==epoch||err.name==='AbortError')return;setStatus(err.message,true);$('loginError').textContent=err.message;if(timer&&/401|403|404/.test(err.message)){clearInterval(timer);timer=null}}finally{if(e===epoch){busy=false;$('refresh').disabled=false}}}
 async function importFiles(files){let count=0;try{for(const file of files){const s=await file.text();const js=file.name.toLowerCase().endsWith('.csv')?fromCSV(s):[JSON.parse(s)].flat();for(const j of js){const p=normalize(j,'本地文件');if(p){local.set(p.id,p);count++}}}if(count){show();render();if(mode!=='live')setStatus('本地模式 · '+local.size+' 条记录')}}catch(err){setStatus('导入失败：'+err.message,true)}}
 $('login').addEventListener('submit',e=>{e.preventDefault();token=$('token').value.trim();$('token').value='';sync()});$('offline').addEventListener('change',e=>importFiles(e.target.files));$('refresh').addEventListener('click',sync);$('logout').addEventListener('click',()=>{epoch++;controller?.abort();clearInterval(timer);timer=null;busy=false;token='';remote.clear();local.clear();cache.clear();mode='offline';last='';$('dashboard').hidden=true;$('connect').hidden=false;$('logout').hidden=true;$('refresh').hidden=true;$('refresh').disabled=false;$('token').value='';$('offline').value='';$('loginError').textContent='';for(const id of ['one','two','three','records','kpis','quality'])$(id).replaceChildren();setStatus('未连接')});
 $('formalStart').value=validDate(settings.formalStart);$('rangeFrom').value=validDate(settings.from);$('rangeTo').value=validDate(settings.to);$('phaseFilter').value=settings.phase;$('includeUndated').checked=!!settings.includeUndated;
 $('formalStart').addEventListener('change',()=>{settings.formalStart=validDate($('formalStart').value);saveSettings();render()});
 for(const id of ['rangeFrom','rangeTo'])$(id).addEventListener('change',()=>{const from=validDate($('rangeFrom').value),to=validDate($('rangeTo').value);if(from&&to&&from>to){$('rangeFrom').value=settings.from;$('rangeTo').value=settings.to;setStatus('开始日期不能晚于结束日期',true);return}settings.from=from;settings.to=to;saveSettings();render()});
 $('clearRange').addEventListener('click',()=>{settings.from=settings.to='';$('rangeFrom').value=$('rangeTo').value='';saveSettings();render()});
 $('phaseFilter').addEventListener('change',()=>{settings.phase=$('phaseFilter').value;saveSettings();render()});
 $('includeUndated').addEventListener('change',()=>{settings.includeUndated=$('includeUndated').checked;saveSettings();render()});
 for(const id of ['target','includeFlagged','includePartial'])$(id).addEventListener('change',render);document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{tab=b.dataset.tab;turn()}));
}



