(()=>{
function seating(width,corner,room){
  const parts=[], half=width/200;
  // Rounded cuboids with a shared radius along all three axes.
  function box(id,x,y,z,w,h,d,r,lift=0){
    const vertices=[], indices=[], size=[w/2,h/2,d/2], center=[x,y,z];
    const steps=a=>[-a,-a+r*.42,-a+r,0,a-r,a-r*.42,a];
    for(let i=0;i<3;i++) for(const sign of [-1,1]){
      const j=(i+1)%3,k=(i+2)%3, start=vertices.length/6;
      for(const v of steps(size[k])) for(const u of steps(size[j])){
        const p=[];
        p[i]=size[i]*sign; p[j]=u*sign; p[k]=v;
        const core=p.map((a,b)=>Math.sign(a)*Math.min(Math.abs(a),size[b]-r));
        const delta=p.map((a,b)=>a-core[b]),len=Math.hypot(...delta);
        const n=delta.map(a=>a/len);
        vertices.push(...core.map((a,b)=>center[b]+a+r*n[b]),...n);
      }
      for(let row=0;row<6;row++) for(let col=0;col<6;col++){
        const a=start+7*row+col;
        indices.push(a,a+1,a+7,a+1,a+8,a+7);
      }
    }
    parts.push({id,vertices,indices,axis:[0,1,0],travel:[0,lift,0],pivot:[0,0,0],angle:0,rough:id==='wood' ? .48 : .92,metal:0,color:0xb5a28a});
  }
  const z=corner?-.36:0;
  for(const side of [-1,1]){
    for(const end of [-1,1]) box('wood',side*(half-.12),-.377,z+end*.34,.085,.15,.085,.009);
    box('cloth',side*(half-.095),-.05,z,.19,.48,.92,.068,.07);
  }
  box('wood',0,-.28,z,half*2-.04,.085,.88,.022);
  box('cloth',0,-.19,z,half*2-.36,.14,.88,.042);
  box('cloth',0,.092,z-.36,half*2-.34,.6,.18,.064);
  const count=width<215?2:3, span=(2*half-.38)/count;
  for(let i=0;i<count;i++){
    const x=(i-(count-1)/2)*span, extra=corner&&i===0?.72:0;
    if(extra){
      box('wood',x,-.28,z+.8,span,.085,.74,.02);
      box('cloth',x,-.19,z+.8,span,.14,.74,.04);
      for(const side of [-1,1]) box('wood',x+side*(span/2-.08),-.377,z+1.08,.085,.15,.085,.009);
    }
    box('cloth',x,-.032,z+.09+extra/2,span-.009,.19,.75+extra,.074,.16);
    box('cloth',x,.255,z-.165,span-.012,.413,.218,.089,.33);
  }
  if(room){
    box('rug',0,-.485,.38,2*half+.72,.045,2.46,.018);
    const x=corner ? .42 : 0;
    box('wood',x,-.085,1.04,.94,.055,.49,.024);
    for(const side of [-1,1]) box('wood',x+side*.32,-.285,1.04,.07,.35,.37,.018);
    box('paper',x-.19,-.031,1.04,.30,.045,.21,.01);
    box('cover',x-.16,.01,1.04,.26,.035,.18,.008);
    box('clay',half+.44,-.18,-.13,.39,.55,.39,.085);
    box('wood',half+.44,.112,-.13,.32,.04,.32,.015);
  }
  return {build:'aura-1',parts};
}
const $=id=>document.getElementById(id), root=$('studio'), canvas=root.querySelector('canvas'), photo=root.querySelector('img');
const model=$('modelRef'), width=$('spanPick'), lift=$('liftPick'), groups=['fabrics','woods'];
const items=ITEMS.filter(i=>['sofas','corners'].includes(i.category));
const tr=(ar,en)=>currentLang==='ar'?ar:en;
const item=()=>items.find(i=>i.id===model.value)||items[0];
const finish=k=>selectedPalette[k]||MATERIALS_DATA[k][0];
let manual=false,yaw=-.32,view,visible=false,failed=false,geometry='',drag;
function draw(){
  if(!visible||failed)return;
  try{
    const room=$('roomPick').checked, corner=item().category==='corners', key=width.value+corner+room;
    if(key!==geometry){
      view?.dispose();
      view=window.saql(canvas,seating(+width.value,corner,room));
      geometry=key;
    }
    const ratio=canvas.clientWidth/canvas.clientHeight;
    const extent=room?Math.hypot(width.value/200+.67,1.62):Math.hypot(width.value/200,corner ? .85 : .48);
    view.draw({yaw,pitch:room ? .46 : .29,distance:1+Math.max(3.1+extent*.74,3.18*extent/ratio),
      progress:lift.value/100,colors:{rug:0xb79f81,paper:0xf8efdb,cover:0x20493c,clay:0x9e5941,cloth:parseInt(finish('fabrics').color.slice(1),16),wood:parseInt(finish('woods').color.slice(1),16)}});
  }catch(error){
    console.warn('Aura 3D',error);
    fallback();
  }
}
function fallback(){
  failed=true;
  root.classList.add('static');
  canvas.hidden=true;
  photo.hidden=false;
  refresh();
}
function update(){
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
  $('studioWa').href='https://wa.me/201118388380?text='+encodeURIComponent(message);
  if(failed){photo.src=ref.img; photo.alt=ref['title_'+currentLang];}
  draw();
}
function refresh(){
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
function turn(step){manual=true;yaw=step?yaw+step*.32:-.32;draw();}
root.querySelectorAll('[data-turn]').forEach(b=>b.onclick=()=>turn(+b.dataset.turn));
canvas.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1);}
};
canvas.onpointerdown=e=>{manual=true;drag=e.clientX;canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{
  if(drag==null)return;
  yaw+=(e.clientX-drag)/110;drag=e.clientX;draw();
};
canvas.onlostpointercapture=canvas.onpointercancel=()=>drag=null;
canvas.addEventListener('webglcontextlost',fallback);
new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
new MutationObserver(refresh).observe($('selectedPaletteSummary'),{childList:true});
refresh();
window.addEventListener('resize',draw);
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