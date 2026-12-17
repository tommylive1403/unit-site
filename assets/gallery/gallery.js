(() => {
  'use strict';
  const section=document.querySelector('#public-gallery');
  if(!section)return;
  const base=new URL('.',document.currentScript.src);
  const track=section.querySelector('.rc4-photo-track'), controls=section.querySelector('.pressCarousel__controls');
  const left=section.querySelector('[data-rail-prev]'),right=section.querySelector('[data-rail-next]');
  const dlg=section.querySelector('dialog'), full=dlg.querySelector('img'), close=dlg.querySelector('[data-close]');
  const prev=dlg.querySelector('[data-prev]'),next=dlg.querySelector('[data-next]');
  let files=[],index=0,opener=null,overflow='';
  const src=i=>new URL(files[i],base).href;
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sync(){const max=Math.max(0,track.scrollWidth-track.clientWidth);controls.hidden=max<2;left.disabled=track.scrollLeft<2;right.disabled=track.scrollLeft>=max-2;}
  function move(dir){const card=track.firstElementChild;if(!card)return;const gap=parseFloat(getComputedStyle(track).columnGap)||0;track.scrollBy({left:dir*(card.getBoundingClientRect().width+gap),behavior:reduced()?'instant':'smooth'});}
  left.addEventListener('click',()=>move(-1));right.addEventListener('click',()=>move(1));
  track.addEventListener('scroll',sync,{passive:true});window.addEventListener('resize',sync);
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(sync).observe(track);
  track.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}});
  function show(i){if(!files.length)return;index=(i+files.length)%files.length;full.src=src(index);full.alt=`Фото ${index+1}`;prev.disabled=next.disabled=files.length<2;}
  function open(i,b){if(!dlg.showModal||dlg.open)return;opener=b;overflow=document.body.style.overflow;show(i);dlg.showModal();document.dispatchEvent(new Event('unit:gallery-open'));document.body.style.overflow='hidden';close.focus();}
  close.addEventListener('click',()=>dlg.close());prev.addEventListener('click',()=>show(index-1));next.addEventListener('click',()=>show(index+1));
  dlg.addEventListener('close',()=>{document.body.style.overflow=overflow;full.removeAttribute('src');opener?.focus({preventScroll:true});});
  dlg.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1));}});
  let start=null;const stage=dlg.querySelector('.rc4-view-stage');
  stage.addEventListener('touchstart',e=>{start=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null;},{passive:true});
  stage.addEventListener('touchcancel',()=>{start=null;},{passive:true});
  stage.addEventListener('touchend',e=>{if(!start||!e.changedTouches.length)return;const t=e.changedTouches[0],dx=t.clientX-start[0],dy=t.clientY-start[1];start=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)show(index+(dx<0?1:-1));},{passive:true});
  fetch(new URL('photos.json',base),{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('gallery unavailable');return r.json();}).then(data=>{
    if(!Array.isArray(data))return;files=[...new Set(data.filter(x=>typeof x==='string'&&/^photos\/[a-zA-Z0-9_-]+\.webp$/.test(x)))];if(!files.length)return;
    files.forEach((file,i)=>{const b=document.createElement('button');b.type='button';b.className='mediaCard rc4-photo-card';b.setAttribute('aria-label',`Відкрити фото ${i+1}`);const img=document.createElement('img');img.src=src(i);img.alt='';img.loading='lazy';img.decoding='async';b.append(img);b.addEventListener('click',()=>open(i,b));track.append(b);});
    section.hidden=false;requestAnimationFrame(sync);
  }).catch(()=>{});
})();
