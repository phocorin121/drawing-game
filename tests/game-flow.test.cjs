const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const code=fs.readFileSync(require('node:path').join(__dirname,'../game-flow.js'),'utf8');
function fixture(mode='telephone',count=3){
  const nodes=new Map(),timers=new Map(),screens=[],calls={canvas:0,results:0,reveal:0,submit:0};
  let now=0,nextTimer=1,ctx;
  class Element {
    constructor(){this.children=[];this.hidden=false;this.disabled=false;this.value='';this.textContent='';this.style={};this.classes=new Set(['hide']);this.classList={contains:x=>this.classes.has(x),add:x=>this.classes.add(x),remove:x=>this.classes.delete(x),toggle:(x,on)=>on?this.classes.add(x):this.classes.delete(x)};this.queries=new Map();}
    set id(value){this._id=value;nodes.set(value,this)}get id(){return this._id}
    append(...values){this.children.push(...values)}prepend(...values){this.children.unshift(...values)}before(){}after(){}remove(){}
    setAttribute(key,value){this[key]=value}removeAttribute(key){delete this[key]}addEventListener(){}focus(){}
    showModal(){this.open=true}close(){this.open=false}
    querySelector(selector){if(selector===':scope > h3')return null;if(!this.queries.has(selector))this.queries.set(selector,new Element());return this.queries.get(selector)}querySelectorAll(){return []}
  }
  const $=key=>{if(!nodes.has(key))nodes.set(key,new Element());return nodes.get(key)};
  const screenIds=['home','settings','handoff','reveal','draw','textStage','results','memoryPreview','artDetail'];
  const baseShow=screen=>{screenIds.forEach(id=>$(id).classList.toggle('hide',id!==screen));screens.push(screen);if(screen!=='memoryPreview'){timers.delete(ctx.memoryPreviewTimer);ctx.memoryPreviewTimer=null;$('memoryExample').style.visibility='hidden';$('memoryDrawButton').disabled=true}};
  ctx=vm.createContext({mode,turn:0,players:Array.from({length:count},(_,i)=>'P'+(i+1)),steps:[],locale:'en',prompt:'猫',english:{猫:'Cat'},memoryExampleUrl:'same-reference',memoryPreviewTimer:null,promptVisible:false,
    ui:(_ja,en)=>en,$,canvas:new Element(),hold:new Element(),document:{createElement:()=>new Element(),body:new Element(),querySelector:selector=>$(selector)},Date:{now:()=>now},
    setInterval:callback=>{const id=nextTimer++;timers.set(id,callback);return id},clearInterval:id=>timers.delete(id),
    show:baseShow,start:()=>{ctx.turn=0;ctx.steps=[];ctx.handoff()},playAgain:()=>{ctx.turn=0;ctx.steps=[];ctx.handoff()},handoff:()=>ctx.show('handoff'),revealStage:()=>{calls.reveal++;ctx.show('reveal')},openCanvas:()=>{calls.canvas++;ctx.show('draw')},submitText:()=>calls.submit++,results:()=>{calls.results++;ctx.show('results')},memoryPreview:()=>{},beginMemoryPreview:()=>{},beginMemoryDrawing:()=>{},openArt:()=>ctx.show('artDetail'),getMuseum:()=>[],setup:()=>ctx.show('settings'),reveal:()=>{}});
  baseShow('settings');vm.runInContext(code,ctx);
  return {ctx,$,calls,screens,timers,pulse:ms=>{now+=ms;for(const callback of [...timers.values()])callback()},visible:id=>!$(id).classList.contains('hide')};
}
test('telephone has exactly one final guesser for 2, 3, 5 and 10 people',()=>{const {ctx}=fixture();for(const count of [2,3,5,10]){const roles=Array.from({length:count},(_,i)=>ctx.telephoneTurnRole(i,count));assert.equal(roles.at(-1),'guess');assert.equal(roles.filter(x=>x==='guess').length,1);assert.equal(roles[0],'prompt')}});
test('last telephone player receives an answer field instead of another canvas',()=>{const f=fixture();f.ctx.steps=[{type:'drawing',value:'last-picture'}];f.ctx.turn=2;f.ctx.revealStage();assert.equal(f.visible('textStage'),true);assert.equal(f.$('telephoneGuessImage').src,'last-picture');f.ctx.openCanvas();assert.equal(f.calls.canvas,0);assert.equal(f.$('response').value,'')});
test('empty final guesses stay in the answer stage; valid guesses submit once',()=>{const f=fixture();f.ctx.steps=[{type:'drawing',value:'picture'}];f.ctx.turn=2;f.ctx.revealStage();f.$('response').value='   ';f.ctx.submitText();assert.equal(f.calls.results,0);assert.equal(f.$('telephoneGuessError').hidden,false);f.$('response').value='  a cat  ';f.ctx.submitText();f.ctx.submitText();assert.equal(f.calls.results,1);assert.equal(f.ctx.steps.length,2);assert.equal(f.ctx.steps[1].value,'a cat');assert.equal(f.ctx.steps[1].role,'final-guess');assert.equal(f.ctx.turn,3)});
test('old drawing-only telephone histories remain readable without a fake answer',()=>{const {ctx}=fixture();assert.equal(ctx.finalTelephoneGuess([{type:'drawing',value:'old'}]),null)});
test('memory reference is shown once to the group, then hidden for all turns',()=>{const f=fixture('memory',5);f.ctx.start();assert.equal(f.visible('memoryPreview'),true);f.ctx.beginMemoryPreview();assert.equal(f.$('memoryExample').src,'same-reference');f.pulse(9000);assert.equal(f.$('memoryDrawButton').disabled,true);f.pulse(1000);assert.equal(f.$('memoryExample').src,undefined);assert.equal(f.$('memoryDrawButton').disabled,false);f.ctx.beginMemoryDrawing();for(let i=0;i<5;i++){f.ctx.turn=i;f.ctx.handoff();f.ctx.revealStage();assert.equal(f.visible('draw'),true);assert.equal(f.$('memoryExample').src,undefined)}assert.equal(f.screens.filter(x=>x==='memoryPreview').length,1);assert.equal(f.calls.canvas,5)});
test('double taps do not restart the memory timer or expose the reference again',()=>{const f=fixture('memory');f.ctx.start();f.ctx.beginMemoryPreview();f.ctx.beginMemoryPreview();assert.equal(f.timers.size,1);f.pulse(10000);f.ctx.beginMemoryPreview();assert.equal(f.timers.size,0);assert.equal(f.$('memoryExample').src,undefined)});
test('aborting shared preview cancels its timer; replay requires a new preview',()=>{const f=fixture('memory');f.ctx.start();f.ctx.beginMemoryPreview();f.ctx.show('home');assert.equal(f.timers.size,0);f.pulse(20000);f.ctx.show('settings');f.ctx.start();assert.equal(f.visible('memoryPreview'),true);assert.equal(f.$('memoryDrawButton').disabled,true);f.ctx.beginMemoryDrawing();assert.equal(f.calls.canvas,0);f.ctx.beginMemoryPreview();f.pulse(10000);f.ctx.beginMemoryDrawing();f.ctx.playAgain();assert.equal(f.visible('memoryPreview'),true);assert.equal(f.$('memoryDrawButton').disabled,true)});
test('quiz, relay and team keep their existing drawing and answer delegates',()=>{for(const mode of ['guess','relay','team']){const f=fixture(mode);f.ctx.start();assert.equal(f.visible('handoff'),true);f.ctx.revealStage();f.ctx.openCanvas();f.ctx.submitText();assert.equal(f.calls.reveal,1);assert.equal(f.calls.canvas,1);assert.equal(f.calls.submit,1);assert.equal(f.screens.includes('memoryPreview'),false)}});
