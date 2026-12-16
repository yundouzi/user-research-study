"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");
const dashboard = require("../dashboard/dashboard.js");
const source = fs.readFileSync(path.join(__dirname, "../pilot/lite/app.js"), "utf8");
const storage = new Map(), handlers = {}, elements = new Map();
let clock = 1000000;
function element() { return {style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},focus(){},showModal(){},close(){},scrollIntoView(){},click(){},innerHTML:"",textContent:"",value:"",querySelector(){return element()},querySelectorAll(){return []}} }
const ctx = {console,Date:class extends Date {static now(){return clock}},Math,JSON,crypto:webcrypto,TextEncoder,Blob,Uint8Array,CSS:{escape:String},URL,URLSearchParams,AbortSignal,
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
 document:{querySelector(s){if(!elements.has(s))elements.set(s,element());return elements.get(s)},querySelectorAll:()=>[],createElement:element,head:{appendChild(){}},addEventListener(t,cb){(handlers[t]||=[]).push(cb)}},
 setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},addEventListener(){},scrollTo(){},confirm:()=>true,
 location:{protocol:"https:",hostname:"yundouzi.github.io",pathname:"/user-research-study/pilot/lite/",hash:"",search:""},history:{replaceState(){}},navigator:{},YZH_STUDY_CONFIG:{staticHosting:true,pilotStorage:true,collectorUrl:"https://collector.example.test"},YZH_STUDY_MATERIALS:{audioSources:[]}
};
ctx.window=ctx; vm.createContext(ctx); vm.runInContext(source,ctx);
const run=code=>vm.runInContext(code,ctx);
const json=code=>JSON.parse(run("JSON.stringify("+code+")"));
assert.equal(run("STUDY_VERSION"),9);
assert.equal(run("state.task3Revision"),2);
assert.equal(run("REMOTE_COLLECTOR"),"https://collector.example.test");
run('render = () => {}; state.structureIndex=0; state.step="structureTrial"; state.answers.structureTrials={}; state.structureDeadlines={}');
assert.match(run("renderStructureIntro()"),/3 个选择/);
const html=run("renderStructureTrial()");
assert.match(html,/如果你有明确的主题或内容偏好/);assert.match(html,/如果没有明确的收听目标/);assert.match(html,/name="explorationChoice"/);
clock+=1000;
run('completeStructureTrial(false,{visualChoice:"A",understandingChoice:"B"})');
assert.equal(run("state.structureIndex"),0,"no incomplete early submit");
for(const cb of handlers.change)cb({target:{name:"explorationChoice",value:"B",matches:()=>false}});
assert.equal(run("state.structureDrafts[0].explorationChoice"),"B");
run("save({sync:false});state=loadState()");
assert.equal(run("state.structureDrafts[0].explorationChoice"),"B");
for(let i=0;i<12;i++){
 run("renderStructureTrial()");clock+=i===11?60000:1000;
 run(i===11?'completeStructureTrial(true,{visualChoice:"A"})':'completeStructureTrial(false,{visualChoice:"A",understandingChoice:"B",explorationChoice:"B"})');
}
assert.equal(run("state.step"),"complete");
const rows=json("answerRecords()").filter(r=>r.stage==="Task 3");assert.equal(rows.length,36);
assert.equal(rows.filter(r=>r.measure==="exploration_choice").length,12);
assert.equal(rows.filter(r=>r.measure==="exploration_choice"&&r.response==="B").length,11);
const timeout=rows.find(r=>r.measure==="exploration_choice"&&r.timed_out===true);assert.ok(timeout);assert.equal(timeout.response,null);
assert.ok(rows.every(r=>JSON.parse(r.metadata).task3Revision===2));
assert.ok(json("dataDictionaryRows()").some(r=>r[4]==="exploration_choice"));
const payload=json("syncPayload('test-request')");assert.equal(payload.studyVersion,9);assert.equal(payload.state.task3Revision,2);assert.equal(payload.answers.filter(r=>r.measure==="exploration_choice").length,12);
const newRows=payload.answers;
const newer=dashboard.normalize({participant_id:payload.participantId,study_version:9,status:"complete",state:{task3Revision:2},answers:newRows});
assert.equal(newer.task3Revision,2);assert.equal(newer.layout.filter(x=>x.dimension==="target").length,12);assert.equal(newer.layout.filter(x=>x.dimension==="explore").length,12);assert.equal(newer.layout.filter(x=>x.dimension==="find").length,0);
const oldRows=newRows.filter(r=>r.measure!=="exploration_choice").map(r=>{if(r.stage!=="Task 3")return r;const m=JSON.parse(r.metadata);delete m.task3Revision;delete m.task3Dimension;return {...r,metadata:JSON.stringify(m)}});
const older=dashboard.normalize({participant_id:"P-20261216-OLD",study_version:9,status:"complete",answers:oldRows});
assert.equal(older.task3Revision,1);assert.equal(older.layout.filter(x=>x.dimension==="find").length,12);assert.equal(older.layout.filter(x=>x.dimension==="explore").length,0);
assert.equal(dashboard.layoutStats([older],"explore").reduce((n,x)=>n+x.n,0),0);
run('state=newState();delete state.task3Revision;save({sync:false});state=loadState();state.step="structureTrial";state.structureIndex=0');
assert.equal(run("state.task3Revision"),1);assert.doesNotMatch(run("renderStructureTrial()"),/name="explorationChoice"/);
clock+=1000;run('completeStructureTrial(false,{visualChoice:"A",understandingChoice:"B"})');assert.equal(run("state.structureIndex"),1);assert.equal(json("answerRecords()").filter(r=>r.stage==="Task 3").length,2);
assert.ok(!json("dataDictionaryRows()").some(r=>r[4]==="exploration_choice"));
console.log("PASS: new and existing sessions, draft persistence, timeout, 36/24 row interpretation, dictionary, collector payload and dashboard dimension separation.");
