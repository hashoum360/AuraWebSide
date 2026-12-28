(()=>{
'use strict';
const $=id=>document.getElementById(id);
const tr=(ar,en)=>currentLang==='ar'?ar:en;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const hero=$('firstScene'), poster=$('nativeHero').querySelector('img'), button=$('liftHero');
let wardrobe=false;
const swap=$('heroChoice');
let first,angle=-.32,progress=0,target=0,frame,tracking,heroVisible=true;
function label(){
  button.textContent=target?tr('أعد الوسائد','Replace cushions'):tr('ارفع الوسائد','Lift cushions');
  if(wardrobe)button.textContent=target?tr('اقفل الأبواب','Close doors'):tr('افتح الأبواب','Open doors');
  swap.textContent=wardrobe?tr('الكنبة','Sofa'):tr('الدريسنج','Wardrobe');
  swap.setAttribute('aria-pressed',String(wardrobe));
  $('nativeHero').querySelector('.auraLabel').textContent=wardrobe?'AURA　/　DRESSING':'AURA　/　AN–01';
  button.setAttribute('aria-pressed',String(!!target));
  hero.setAttribute('aria-label',tr('كنبة أورا. الأسهم للتدوير، مسافة للوسائد، R لإعادة الضبط','Aura sofa. Arrows rotate, Space lifts cushions, R resets'));
  if(wardrobe)hero.setAttribute('aria-label',tr('خزانة أورا. الأسهم للتدوير ومسافة لفتح الأبواب','Wardrobe. Arrows rotate and Space toggles doors'));
  poster.alt=hero.getAttribute('aria-label');
  $('visualNotice').textContent=tr('المجسمات توضيحية. راجع المقاسات وتشطيبات الموديل مع المعرض قبل الطلب.','Illustrative models. Confirm dimensions and finishes with the showroom before ordering.');
}
function paint(){
  if(!first||!heroVisible)return;
  const aspect=hero.clientWidth/hero.clientHeight;
  first.draw({yaw:angle,pitch:wardrobe ? .09 : .245,distance:wardrobe?Math.max(4.47,4.9/aspect):Math.max(3.25,4.32/aspect),progress});
  poster.hidden=true;
}
function staticHero(){
  first=null;
  hero.hidden=true;poster.hidden=false;
  const name=wardrobe?(target?'wardrobe-open':'wardrobe'):(target?'an-01-open':'hero');
  poster.dataset.saqlView=name;
  poster.src='generated/'+name+'.png';
}
function move(next){
  cancelAnimationFrame(frame);
  target=next;label();
  if(!first){staticHero();return;}
  const from=progress,start=performance.now();
  function animate(time){
    const t=reduced.matches||!heroVisible?1:Math.min(1,(time-start)/480);
    progress=from+(target-from)*t*t*(3-2*t);
    paint();
    if(t<1)frame=requestAnimationFrame(animate);
  }
  animate(start);
}
button.onclick=()=>move(1-target);
hero.onkeydown=e=>{
  if(e.key===' ')move(1-target);
  else if(e.key.toLowerCase()==='r'){angle=-.32;move(0);}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){angle+=e.key==='ArrowRight' ? .23 : -.23;paint();}
  else return;
  e.preventDefault();
};
hero.onpointerdown=e=>{tracking=e.clientX;hero.setPointerCapture(e.pointerId);};
hero.onpointermove=e=>{
  if(tracking==null||Math.abs(e.clientX-tracking)<3)return;
  angle+=(e.clientX-tracking)/122;tracking=e.clientX;paint();
};
hero.onlostpointercapture=hero.onpointercancel=()=>tracking=null;
hero.addEventListener('webglcontextlost',staticHero);
try{first=window.saql(hero);paint();}catch(error){staticHero();}
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{heroVisible=e.isIntersecting;paint();}).observe(hero);
addEventListener('resize',paint);
const root=$('studio'),canvas=root.querySelector('canvas'),photo=root.querySelector('img'),stage=root.querySelector('.stage');
const model=$('modelRef'),width=$('spanPick'),lift=$('liftPick'),groups=['fabrics','woods'];
const items=ITEMS.filter(i=>['sofas','corners'].includes(i.category));
const item=()=>items.find(i=>i.id===model.value)||items[0];
const finish=k=>selectedPalette[k]||MATERIALS_DATA[k][0];
let manual=false,yaw=-.32,view,visible=false,failed=false,geometry='',drag;
const cache=window.auraScenes={'an-01':window.SAQL_SCENE};
const pending=new Map();
function switchHero(){
  first?.dispose();
  first=null;hero.hidden=false;
  try{
    first=window.saql(hero,cache[wardrobe?'wardrobe':'an-01']);
    paint();
  }catch{staticHero();}
}
swap.onclick=()=>{
  wardrobe=!wardrobe;
  cancelAnimationFrame(frame);
  angle=wardrobe?-.18:-.32;
  progress=target=0;
  label();
  if(wardrobe&&!cache.wardrobe){
    first?.dispose();staticHero();request('wardrobe');
  }else switchHero();
};
function request(id){
  if(cache[id]||pending.has(id))return;
  const script=document.createElement('script');
  script.src='generated/'+id+'.js?finish=2';
  pending.set(id,script);
  script.onload=()=>{
    pending.delete(id);
    if(id==='wardrobe'){if(wardrobe)switchHero();}
    else draw();
  };
  script.onerror=()=>{
    pending.delete(id);
    if(id===item().id||(id==='styling'&&$('roomPick').checked))fallback();
  };
  document.head.appendChild(script);
}
let activeParts=[];
function draw(){
  if(!visible||failed)return;
  const room=$('roomPick').checked,id=item().id,key=id+room;
  try{
    if(geometry!==key){
      if(!cache[id]||(room&&!cache.styling)){
        stage.setAttribute('aria-busy','true');
        photo.src=item().img;photo.alt=item()['title_'+currentLang];photo.hidden=false;
        canvas.hidden=true;
        request(id);if(room)request('styling');
        return;
      }
      view?.dispose();
      activeParts=room?cache[id].parts.concat(cache.styling.parts):cache[id].parts;
      view=window.saql(canvas,{build:cache[id].build,parts:activeParts});
      geometry=key;
    }
    stage.setAttribute('aria-busy','false');
    canvas.hidden=false;photo.hidden=true;
    const colors={}, cloth=parseInt(finish('fabrics').color.slice(1),16),wood=parseInt(finish('woods').color.slice(1),16);
    for(const p of cache[id].parts){
      if(p.id.startsWith('fabric_'))colors[p.id]=cloth;
      if(p.id.startsWith('wood_'))colors[p.id]=wood;
    }
    const ratio=canvas.clientWidth/canvas.clientHeight;
    const extent=Math.hypot(width.value/(room?155:200),room?1.56:id.startsWith('rk') ? .84 : .47);
    view.draw({yaw,pitch:room ? .46 : .26,spanScale:width.value/240,
      distance:Math.max(room?5.55:3.54,3.16*extent/ratio+.36),
      progress:lift.value/100,colors});
  }catch(error){console.warn('Aura 3D',error);fallback();}
}
function fallback(){
  failed=true;
  root.classList.add('static');
  canvas.hidden=true;
  photo.hidden=false;
  refresh();
}
function update(){
  root.style.setProperty('--sample',finish('fabrics').color+'55');
  const ref=item(), depth=ref.category==='corners'?163:93;
  const cm=tr(' سم',' cm'), dims=width.value+' × '+depth+cm;
  $('spanValue').textContent=width.value+cm;
  const w=$('calcWidth'), l=$('calcLength');
  const freeX=Math.round(w.value*100)-width.value,freeY=Math.round(l.value*100)-depth;
  const fit=!w.value||!l.value||!w.validity.valid||!l.validity.valid?tr('راجع أبعاد الغرفة','Check room dimensions'):
    freeX<0||freeY<0?tr('يتجاوز أبعاد الغرفة في هذا الاتجاه','Exceeds room dimensions in this orientation'):
    tr('للقطعة وحدها، المتبقي عرضًا وعمقًا قبل حساب الممرات','Seating only · Remaining width and depth before walkways')+' '+freeX+' × '+freeY+cm;
  $('checkRoom').textContent=dims+' · '+fit+' ↗';
  $('studioFit').textContent=$('checkRoom').textContent.replace(' ↗','');
  const message=[tr('ممكن تسعير تصميم مستوحى من ','Please quote a design inspired by ')+ref.code,dims,
    ...groups.map(k=>finish(k)['name_'+currentLang]+' '+finish(k).code)].join('\n');
  $('saveDesign').onclick=()=>{
    toggleQuoteItem(ref.id,[dims,...groups.map(k=>finish(k).code)].join(' · '));
    openQuoteDrawer();
  };
  $('studioWa').href='https://wa.me/201118388380?text='+encodeURIComponent(message);
  if(failed){photo.src=ref.img; photo.alt=ref['title_'+currentLang];}
  draw();
}
function refresh(){
  label();
  const selected=item().id;
  root.querySelectorAll('[data-copy]').forEach(el=>el.textContent=tr(...el.dataset.copy.split('|')));
  $('studio-note').textContent=failed?tr('صورة مرجعية ثابتة. المقاسات والخامات المقترحة تظهر في طلب التسعير.','Static reference photo. Your quote includes the proposed size and finishes.'):
    tr('اسحب للتدوير أو استخدم السهمين. الشكل والألوان تقريبية وقد تختلف عن الموديل.','Drag or use the arrow keys to rotate. Shape and colours are illustrative.');
  canvas.setAttribute('aria-label',$('studio-note').textContent);
  root.querySelectorAll('[data-turn]').forEach((b,i)=>b.setAttribute('aria-label',tr(['يسار','إعادة ضبط الزاوية','يمين'][i],['Left','Reset view','Right'][i])));
  model.replaceChildren(...items.map(i=>new Option(i['title_'+currentLang],i.id)));
  model.value=selected;
  for(const k of groups){
    const select=$(k+'Pick');
    select.replaceChildren(...MATERIALS_DATA[k].map(s=>new Option(s['name_'+currentLang],s.code)));
    select.value=finish(k).code;
  }
  for(const id of ['heroStudio','modalStudio','roomStudio','materialsStudio','planStudio']){
    $(id).textContent=tr('صمّم كنبتك 3D','Design your sofa in 3D');
  }
  update();
}
groups.forEach(k=>$(k+'Pick').onchange=e=>{
  selectedPalette[k]=MATERIALS_DATA[k].find(s=>s.code===e.target.value);
  renderMaterials();updateQuoteUI();refresh();
});
$('modalStudio').onclick=()=>{
  if(!activeModalItem)return;
  model.value=activeModalItem.id;
  for(const k of groups){
    const match=MATERIALS_DATA[k].find(s=>s.code===activeModalSwatch?.code);
    if(match)selectedPalette[k]=match;
  }
  closeModal();renderMaterials();updateQuoteUI();refresh();
};
$('refDetails').onclick=()=>openModal(item().id);
for(const input of [$('roomPick'),width,lift,model,$('calcLength'),$('calcWidth')])input.addEventListener('input',update);
function turn(step){manual=true;if(!step){lift.value=0;$('roomPick').checked=false;}yaw=step?yaw+step*.32:-.32;draw();}
root.querySelectorAll('[data-turn]').forEach(b=>b.onclick=()=>turn(+b.dataset.turn));
canvas.onkeydown=e=>{
  if(e.key===' '){e.preventDefault();lift.value=+lift.value?0:100;draw();}
  if(e.key.toLowerCase()==='r')turn(0);
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1);}
};
canvas.onpointerdown=e=>{manual=true;drag=e.clientX;canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{
  if(drag==null||Math.abs(e.clientX-drag)<3)return;
  yaw+=(e.clientX-drag)/110;drag=e.clientX;draw();
};
canvas.onlostpointercapture=canvas.onpointercancel=()=>drag=null;
canvas.addEventListener('webglcontextlost',fallback);
new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
new MutationObserver(refresh).observe($('selectedPaletteSummary'),{childList:true});
refresh();
window.addEventListener('resize',draw);
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
  document.body.classList.toggle('in-studio',entry.isIntersecting);
}).observe(root);
let queued=false;
window.addEventListener('scroll',()=>{
  if(queued||manual||!visible||failed||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  queued=true;
  requestAnimationFrame(()=>{
    queued=false;
    if(manual)return;
    yaw=-.32+.34*Math.max(-1,Math.min(1,canvas.getBoundingClientRect().top/innerHeight));
    draw();
  });
},{passive:true});
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;draw();},{rootMargin:'180px'}).observe(root);
else {visible=true;draw();}
})();