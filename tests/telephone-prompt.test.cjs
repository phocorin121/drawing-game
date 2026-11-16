const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../party.js'),'utf8');
const promptCode=source.slice(source.indexOf('const telephoneWordPrompt='));
function fixture(mode='telephone',turn=0,locale='ja'){let screen='handoff';const node={hidden:true,textContent:''};const ctx=vm.createContext({mode,turn,locale,prompt:'猫',english:{猫:'Cat'},ui:(ja,en)=>locale==='ja'?ja:en,document:{createElement:()=>node},canvas:{before:()=>{}},$:()=>({classList:{contains:()=>screen!=='draw'}}),openCanvas:()=>screen='draw',show:value=>screen=value});vm.runInContext(promptCode,ctx);return {ctx,node}}
test('first telephone artist can read the Japanese word while drawing',()=>{const {ctx,node}=fixture();ctx.openCanvas();assert.equal(node.hidden,false);assert.equal(node.textContent,'お題：猫')});
test('first telephone artist receives an English prompt in English mode',()=>{const {ctx,node}=fixture('telephone',0,'en');ctx.openCanvas();assert.equal(node.textContent,'Prompt: Cat')});
test('passing the phone clears the original word before the next player',()=>{const {ctx,node}=fixture();ctx.openCanvas();ctx.show('handoff');assert.equal(node.hidden,true);assert.equal(node.textContent,'');ctx.turn=1;ctx.openCanvas();assert.equal(node.hidden,true);assert.equal(node.textContent,'')});
test('the telephone prompt does not appear in the other four games',()=>{for(const mode of ['guess','relay','memory','team']){const {ctx,node}=fixture(mode);ctx.openCanvas();assert.equal(node.hidden,true);assert.equal(node.textContent,'')}});
