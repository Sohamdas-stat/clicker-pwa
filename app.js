'use strict';
const $=s=>document.querySelector(s), main=$('main'), dialog=$('dialog'), body=$('section');
const colors={
 teal:'#007971',green:'#227346',ocean:'#076489',
 blue:'#3459c9',indigo:'#4338a4',purple:'#783fa9',
 plum:'#973972',rose:'#bc3255',brick:'#ad4034',
 amber:'#995508',slate:'#485e76',navy:'#1e3558'
};
const pad=x=>String(x).padStart(2,'0');
const day=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>day(new Date());
function stamp(d){
 const z=-d.getTimezoneOffset(), a=Math.abs(z);
 return day(d)+'T'+d.toTimeString().slice(0,8)+(z<0?'-':'+')+pad(Math.floor(a/60))+':'+pad(a%60);
}
const longDate=k=>new Date(k+'T12:00:00').toLocaleDateString('en-US',{dateStyle:'full'});
const signed=x=>BigInt(x)>0n?'+'+x:String(x);
function number(x){
 if(!/^-?\d{1,20}$/.test(x))throw Error('Invalid whole number.');
 const n=BigInt(x);
 if(BigInt.asIntN(64,n)!==n)throw Error('Number out of range.');
 return String(n);
}
function el(tag,text,cls){
 const e=document.createElement(tag);
 if(text!=null)e.textContent=text;
 if(cls)e.className=cls;
 return e;
}
function button(text,fn,cls,label){
 const b=el('button',text,cls);b.onclick=fn;
 if(label)b.setAttribute('aria-label',label);
 return b;
}
function icon(id,label,fn){
 const b=button('',fn,'',label);
 b.innerHTML=`<svg><use href="#${id}"/></svg>`;
 return b;
}
let timer;
function notify(text){
 clearTimeout(timer);$('[role=status]').textContent=text;
 timer=setTimeout(()=>$('[role=status]').textContent='',4500);
}
const key='clicker-pwa-v1';
function read(){
 const raw=localStorage.getItem(key);
 return raw?JSON.parse(raw):{start:today(),next:1,cards:[]};
}
let state;
function commit(fn){
 try{
 const data=read();
 fn(data);
 localStorage.setItem(key,JSON.stringify(data));
 state=data;
 dialog.close();render();
 return true;
 }catch(e){dialog.close();notify(e.name==='QuotaExceededError'?'Storage full. Export a backup. Change not saved.':e.message);return false}
}
function add(){
 if(commit(data=>{
 const used=new Set(data.cards.map(c=>c.name.trim().toLowerCase()));
 let n=1;
 while(used.has('counter '+n))n++;
 data.cards.push({id:data.next++,name:'Counter '+n,value:'0',color:'blue',advanced:false,step:'5',days:{},edits:[]});
 }))main.lastElementChild.scrollIntoView({block:'nearest'});
}
function show(title,...items){
 $('h2.title').textContent=title;
 body.replaceChildren(...items);
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function line(name,value){
 const row=el('div',null,'line');row.append(el('span',name),el('strong',value));return row;
}
function card(c){
 const box=el('article'),info=el('div',null,'info'),controls=el('div',null,'controls');
 box.style.setProperty('--fill',colors[c.color]);
 const value=el('output',c.value);
 if(c.value.length>5)value.style.fontSize=Math.max(15,65/Math.max(1,c.value.length)*3.3)+'px';
 info.append(el('h3',c.name),value);
 const edit=fn=>commit(data=>fn(data.cards.find(x=>x.id===c.id)));
 const tools=el('div',null,'tools');
 tools.append(icon('hist','History of '+c.name,()=>historyView(c)),icon('dots','Options for '+c.name,()=>menu(c,edit)));
 const row=el('div',null,'adjust'),input=el('input');
 input.inputMode='numeric';input.value=c.step;input.setAttribute('aria-label','Amount for '+c.name);
 input.onfocus=()=>input.select();
 function adjust(sign){
 edit(item=>{
 const step=c.advanced?number(input.value):'1';
 if(BigInt(step)<1n)throw Error('Enter a positive whole number.');
 if(c.advanced)item.step=step;
 const delta=sign*BigInt(step),date=new Date(),k=day(date);
 const record=item.days[k]??={net:'0',count:0};
 item.value=number(BigInt(item.value)+delta);
 record.net=number(BigInt(record.net)+delta);record.count++;
 item.edits.push([stamp(date),String(delta)]);
 });
 }
 row.append(button('−',()=>adjust(-1n),'','Decrease '+c.name));
 if(c.advanced)row.append(input);
 row.append(button('+',()=>adjust(1n),'','Increase '+c.name));
 const toggle=button('Advanced',()=>edit(item=>{
 if(c.advanced && /^\d+$/.test(input.value) && BigInt(input.value)>0n)item.step=number(input.value);
 item.advanced=!item.advanced;
 }),'toggle');
 toggle.setAttribute('aria-pressed',c.advanced);toggle.append(el('i'));
 controls.append(tools,row,toggle);box.append(info,controls);return box;
}
function menu(c,edit){
 show(c.name,
 button('Rename counter',()=>{
 const form=el('form'),input=el('input');
 input.maxLength=60;input.value=c.name;input.required=true;input.setAttribute('aria-label','New name');
 form.append(input,button('Save',null,'primary'));
 form.onsubmit=e=>{e.preventDefault();if(input.value.trim())edit(x=>x.name=input.value.trim())};
 show('Rename counter',form);input.focus();input.select();
 }),
 button('Change color',()=>{
 const palette=el('div',null,'palette');
 for(const [name,color] of Object.entries(colors)){
 const b=button('',()=>edit(x=>x.color=name),'swatch',name[0].toUpperCase()+name.slice(1));
 b.style.background=color;
 b.setAttribute('aria-pressed',String(c.color===name));
 palette.append(b);
 }
 show('Change color',palette);
 }),
 button('Delete counter',()=>show('Delete counter?',el('p',c.name),button('Delete',()=>commit(d=>d.cards=d.cards.filter(x=>x.id!==c.id)),'danger'),button('Cancel',()=>dialog.close())),'danger'));
}
function render(){
 if(state.cards.length){main.replaceChildren(...state.cards.map(card));return}
 const empty=el('div',null,'empty'),art=el('div',null,'art');
 art.append(el('span','−'),el('span','+'));art.setAttribute('aria-hidden','true');
 empty.append(art,el('h2','No counters yet.'),el('p','Add your first counter.'),button('+  Add counter',add,'primary'));
 main.replaceChildren(empty);
}
function historyView(c){
 const groups=new Map(),items=[];
 for(const e of c.edits){
 const k=e[0].slice(0,10);
 if(!groups.has(k))groups.set(k,[]);
 groups.get(k).push(e);
 }
 for(const k of Object.keys(c.days).sort().reverse()){
 const entries=groups.get(k)||[],record=c.days[k];
 items.push(el('h3',longDate(k)));
 let sum=0n;
 for(const [time,delta] of entries.reverse()){
 sum+=BigInt(delta);items.push(line(time.slice(11,19),signed(delta)));
 }
 if(record.count>entries.length)items.push(line('Earlier daily total',signed(BigInt(record.net)-sum)));
 }
 show(c.name+' · History',...(items.length?items:[el('p','No changes yet.')]));
}
function calendar(date=new Date()){
 const y=date.getFullYear(),m=date.getMonth(),key=day(date);
 const nav=el('div',null,'nav'),grid=el('div',null,'days');
 nav.append(button('‹',()=>calendar(new Date(y,m-1,1)),'','Previous month'),el('strong',date.toLocaleDateString('en-US',{month:'long',year:'numeric'})),button('›',()=>calendar(new Date(y,m+1,1)),'','Next month'));
 for(const s of 'MTWTFSS')grid.append(el('small',s));
 for(let i=0;i<(new Date(y,m,1).getDay()+6)%7;i++)grid.append(el('span'));
 for(let i=1;i<=new Date(y,m+1,0).getDate();i++){
 const d=new Date(y,m,i),k=day(d),b=button(i,()=>calendar(d),key===k?'primary':'',k);
 if(state.cards.some(c=>c.days[k]))b.classList.add('mark');
 grid.append(b);
 }
 const records=key<state.start||key>today()||!state.cards.length?[el('p','No record.')]:
 [line('Counter','Net change'),...state.cards.map(c=>line(c.name,signed(c.days[key]?.net??'0')))];
 show('Calendar',nav,grid,el('h3',longDate(key)),...records);
}
function exportFile(){
 const rows=['meta.format=clicker-android-1','meta.nextId='+state.next,'meta.historyStarted='+state.start];
 for(const c of state.cards){
 const id=c.id;rows.push(id+'='+c.value);
 for(const field of ['name','color','step','advanced'])rows.push(field+'.'+id+'='+String(c[field]).replace(/\\/g,'\\\\'));
 for(const [date,r] of Object.entries(c.days))rows.push(`daily.${id}.${date}=${r.net},${r.count}`);
 c.edits.forEach((e,i)=>rows.push(`change.${id}.${i}=${e.join(',')}`));
 }
 const a=el('a');a.download='Clicker-'+today()+'.properties';
 a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'application/octet-stream'}));
 document.body.append(a);a.click();a.remove();dialog.close();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function parse(text){
 const fields=new Map(),groups=new Map();
 const check=ok=>{if(!ok)throw Error('Invalid Clicker backup.')};
 const date=k=>{check(/^\d{4}-\d\d-\d\d$/.test(k)&&day(new Date(k+'T12:00:00'))===k);return k};
 for(const raw of text.split(/\r?\n/)){
 if(!raw.trim()||/^[#!]/.test(raw))continue;
 const i=raw.indexOf('=');check(i>0);
 const k=raw.slice(0,i),v=raw.slice(i+1).replace(/\\(u[0-9a-fA-F]{4}|.)/g,(_,s)=>s.length===5?String.fromCharCode(parseInt(s.slice(1),16)):s);
 fields.set(k,v);
 const parts=k.split('.');
 if(parts.length===3){
 const id=parts[1];if(!groups.has(id))groups.set(id,[]);
 groups.get(id).push([parts[0],parts[2],v]);
 }
 }
 const start=date(fields.get('meta.historyStarted')||today());
 const ids=[...fields.keys()].filter(k=>/^[1-9]\d*$/.test(k)).sort((a,b)=>a-b);
 check(ids.length||fields.get('meta.format')==='clicker-android-1');
 const cards=ids.map(id=>{
 const get=k=>fields.get(k+'.'+id);
 const c={name:get('name')??'Counter '+id,value:number(fields.get(id)),color:Object.hasOwn(colors,get('color'))?get('color'):'blue',advanced:get('advanced')==='true',step:number(get('step')??'5'),days:{},edits:[]};
 check(c.name.trim()&&c.name.length<=60&&BigInt(c.step)>0n);
 const entries=[];
 for(const [type,k,v] of groups.get(id)||[]){
 const a=v.split(',');
 if(type==='change'){
 check(/^\d+$/.test(k)&&a.length===2&&Number.isFinite(Date.parse(a[0])));
 date(a[0].slice(0,10));entries.push([Number(k),a[0],number(a[1])]);
 }else if(type==='daily'||type==='history'){
 const count=Number(a.pop());check(Number.isSafeInteger(count)&&count>=0&&a.length===(type==='daily'?1:2));
 c.days[date(k)]={net:number(BigInt(number(a[0]))-BigInt(number(a[1]??'0'))),count};
 }
 }
 c.edits=entries.sort((a,b)=>a[0]-b[0]).map(([,t,v])=>[t,v]);
 return c;
 });
 return {start,cards};
}
$('#backup').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{
 if(file.size>10485760)throw Error('Backup exceeds 10 MB.');
 const incoming=parse(await file.text());
 show('Import counters?',el('p','Add '+incoming.cards.length+' counters alongside your current ones. Importing twice creates copies.'),
 button('Import',()=>commit(data=>{
 if(incoming.start<data.start)data.start=incoming.start;
 for(const c of incoming.cards)data.cards.push({...c,id:data.next++});
 }),'primary'),button('Cancel',()=>dialog.close()));
 }catch(error){notify(error.message)}
};
$('#options').onclick=()=>{
 const standalone=navigator.standalone===true || matchMedia('(display-mode: standalone)').matches;
 const items=[
  button('Import counters',()=>{dialog.close();$('#backup').click()}),
  button('Export backup',exportFile)
 ];
 if(!standalone)items.push(button('Install on iPhone',()=>show('Install on iPhone',
  el('p','In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add. Open Clicker from your Home Screen before adding or importing counters.'))));
 show('Clicker',...items,el('h3','Version 1.1.0'),el('p','Saved on this device. Export a backup before clearing website data or removing Clicker.'));
};
$('#close').onclick=()=>dialog.close();
$('#add').onclick=add;
$('#calendar').onclick=()=>calendar();
function reload(){
 try{state=read();render()}catch{main.textContent='Could not open saved counters. Check that website storage is enabled.'}
}
window.addEventListener('storage',e=>{if(e.key===key){dialog.close();reload()}});
reload();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>notify('Offline setup failed. Reopen while online.'));
