"use strict";
const assert=require("node:assert/strict");
const d=require("../dashboard/dashboard.js");
function fixture(revision=1) {
 const id="P-20261216-TESTDATA",rows=[];
 const add=(q,m,response,stage,metadata={})=>rows.push({participant_id:id,study_version:9,question_id:q,measure:m,response,stage,metadata:JSON.stringify(metadata)});
 for(const [i,m] of ["gender","age","listening_frequency","platforms","podcast_types","listening_scenes","creation_experience","show_familiarity"].entries())add("P1-"+i,m,m==="age"?"22":"value","Pre-interview");
 for(const [i,m] of ["listening_preference","discovery_start","most_wanted_information","information_need","decision_time","mismatch_action","refind_frequency","after_listening"].entries())add("T1-"+i,m,"value","Task 1");
 add("T2-E01","information_ranking","podcast_title;hosts_guests;description;comments;duration;play_count;topic_tags;transcript;similar_recommendations","Task 2");
 add("T2-E02","selected_episode","S1E1","Task 2");
 for(let i=1;i<=5;i++){const m={experimentArm:"A",playbackCount:1,q1DurationMs:5000,q2DurationMs:8000,trialTotalDurationMs:10000};
 for(const [key,value] of [["q1_answer","A"],["q1_correct",true],["q2_answer","B"],["q2_correct",true],["q3_ease_rating","5"]])add("T2-D0"+i,key,value,"Task 2-D",m)}
 for(let i=1;i<=12;i++)for(const key of ["visual_comfort_choice","understanding_choice",...(revision===2?["exploration_choice"]:[])])add("T3-"+String(i).padStart(2,"0"),key,"A","Task 3",{displayAType:"list",displayACount:5,displayBType:"network",displayBCount:10,task3Revision:revision});
 return {participant_id:id,study_version:9,status:"complete",created_at:"2026-12-16T16:00:00Z",state:{task3Revision:revision},answers:rows};
}
for(const revision of [1,2]){const raw=fixture(revision),p=d.normalize(raw);assert.equal(p.complete,true);assert.equal(p.required.total,revision===1?57:69);assert.equal(p.required.answered,p.required.total);assert.equal(p.audio.count,5);assert.equal(p.flagged,false);assert.equal(d.qualityState(p),"通过初筛");const missing=d.normalize({...raw,answers:raw.answers.map(r=>r.question_id==="T2-D01"&&r.measure==="q3_ease_rating"?{...r,response:""}:r)});assert.equal(missing.flagged,true);assert.equal(missing.required.answered,missing.required.total-1);const muted=d.normalize({...raw,answers:raw.answers.map(r=>r.question_id==="T2-D01"?{...r,metadata:JSON.stringify({...JSON.parse(r.metadata),playbackCount:0})}:r)});assert.equal(muted.audio.count,4);assert.equal(muted.flagged,true);assert.equal(d.qualityState(muted),"排除");const unknown=d.normalize({...raw,answers:raw.answers.map(r=>r.question_id==="T2-D01"?{...r,metadata:"{}"}:r)});assert.equal(unknown.audio.unknown.length,1);assert.equal(unknown.flagged,true);}
assert.equal(d.beijingDate("2026-12-16T15:59:59Z"),"2026-12-16");
assert.equal(d.beijingDate("2026-12-16T16:00:00Z"),"2026-12-17");
assert.equal(d.dateMatches("2026-12-17","2026-12-17","2026-12-17"),true);
assert.equal(d.dateMatches("2026-12-16","2026-12-17","2026-12-17"),false);
assert.equal(d.dateMatches("","2026-12-17","",false),false);
assert.equal(d.dateMatches("","2026-12-17","",true),true);
const p=d.normalize(fixture()),settings={formalStart:"2026-12-17",phases:{},dates:{}};
assert.equal(d.classification(p,settings).phase,"formal");
assert.equal(d.classification(p,{...settings,formalStart:"2026-12-18"}).phase,"pilot");
assert.equal(d.classification(p,{...settings,phases:{[p.id]:"test"}}).phase,"test");
assert.equal(d.classification({...p,startedAt:""},settings).phase,"unknown");
assert.equal(d.classification({...p,startedAt:""},{...settings,dates:{[p.id]:"2026-12-17"}}).phase,"formal");
assert.equal(d.classification({...p,test:true},{...settings,phases:{[p.id]:"formal"}}).phase,"test");
console.log("PASS: quality screening, both Task 3 revisions, Beijing date boundaries, phase override and missing dates.");
const override=(state,reason='')=>({quality:{[p.id]:{state,reason}}});
const flaggedP={...p,flagged:true,flags:['录音未启动播放']};
assert.equal(d.analysisEligible(flaggedP),false);
assert.equal(d.analysisEligible(flaggedP,override('pass')),true);
assert.equal(d.qualityDecision(flaggedP,override('pass','人工核查确认')).automatic,'排除');
assert.equal(d.qualityDecision(flaggedP,override('pass','人工核查确认')).reason,'人工核查确认');
assert.equal(d.analysisEligible(p,override('exclude'),true,true),false);
assert.equal(d.analysisEligible(p,override('review')),false);
assert.equal(d.analysisEligible(p,override('review'),true),true);
assert.equal(d.analysisEligible({...p,complete:false,status:'complete',flagged:true},override('pass')),true);
assert.equal(d.analysisEligible({...p,complete:false,status:'in_progress'},override('pass')),false);
assert.equal(d.analysisEligible({...p,complete:false,status:'in_progress'},override('pass'),false,true),true);
assert.equal(d.analysisEligible({...p,test:true},override('pass'),true,true),false);
assert.equal(d.qualityDecision(p,override('invalid')).manual,null);
assert.equal(d.analysisEligible(flaggedP,{}),false);
console.log('PASS: manual quality decisions take precedence, review opt-in, explicit exclusion, synthetic and partial safeguards.');
