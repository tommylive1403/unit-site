(() => {
  'use strict';
  const themes = [ ['midnight-azure','Midnight Azure'], ['ocean-glass','Ocean Glass'], ['onyx-minimal','Onyx Minimal'], ['arctic-blue','Arctic Blue'], ['social-blue','Social Blue'], ['navy-frost','Navy Frost'], ['black-cyan','Black Cyan'] ];
  const defaultTheme = 'arctic-blue', themeKey = 'schedule-ui-theme', sizeKey = 'schedule-ui-text-size';
  const root = document.documentElement;
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, String(value)); } catch {} };
  const validTheme = value => themes.some(([key]) => key === value);
  const normalizeSize = value => { const n = Number(value ?? 100); return Number.isFinite(n) ? Math.max(80, Math.min(130, Math.round(n / 5) * 5)) : 100; };
  const comfortKey = 'schedule-ui-comfort', accentKey = 'schedule-ui-custom-accent';
  const defaults = {system:false,weekend:true,today:true,animations:true,hidePast:false};
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function readComfort(){ let raw; try {raw=JSON.parse(read(comfortKey));} catch {} return Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,typeof raw?.[k]==='boolean'?raw[k]:v])); }
  let comfort=readComfort();
  const normalizeAccent = value => /^#[0-9a-f]{6}$/i.test(String(value)) ? String(value).toUpperCase() : '';
  let customAccent=normalizeAccent(read(accentKey));
  const palette={'midnight-azure':'#499BED','ocean-glass':'#0077B5','onyx-minimal':'#E5E7EB','arctic-blue':'#0078C9','social-blue':'#1DA1F2','navy-frost':'#007AAD','black-cyan':'#0092BC'};
  const rgb=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16));
  const hex=values=>'#'+values.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
  const lum=h=>rgb(h).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
  const mix=(a,b,t)=>hex(rgb(a).map((v,i)=>v+(rgb(b)[i]-v)*t));
  function applyAccent(){
    for(const k of ['accent','button','button-text','hover','focus'])root.style.removeProperty('--gate-'+k);
    if(!customAccent)return;
    const style=getComputedStyle(root), bg=style.getPropertyValue('--gate-bg').trim(), panel=style.getPropertyValue('--gate-panel').trim(), sub=style.getPropertyValue('--gate-icon-bg').trim();
    const dark=style.getPropertyValue('--gate-scheme').trim()==='dark';
    let ink=customAccent;
    if([bg,panel,sub].every(v=>normalizeAccent(v))){for(let i=0;i<=100;i++){ink=mix(customAccent,dark?'#FFFFFF':'#000000',i/100);if([bg,panel,sub].every(v=>contrast(ink,v)>=4.5)&&contrast(ink,mix(panel,ink,.15))>=4.5)break;}}
    const buttonText=contrast(customAccent,'#FFFFFF')>=contrast(customAccent,'#000000')?'#FFFFFF':'#000000';
    root.style.setProperty('--gate-accent',ink);root.style.setProperty('--gate-button',customAccent);root.style.setProperty('--gate-button-text',buttonText);root.style.setProperty('--gate-hover',customAccent);root.style.setProperty('--gate-focus',ink+'55');
  }
  function dateKey(value){const m=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(String(value));if(!m)return null;const d=Number(m[1]),mo=Number(m[2]),y=Number(m[3]),dt=new Date(Date.UTC(y,mo-1,d));return dt.getUTCDate()===d&&dt.getUTCMonth()===mo-1&&dt.getUTCFullYear()===y?y*10000+mo*100+d:null;}
  function keepDate(date,today){const a=dateKey(date),b=dateKey(today);return a===null||b===null||a>=b;}
  let refreshDates=()=>{};
  const effectiveTheme = () => comfort.system ? (systemTheme.matches ? 'midnight-azure' : 'arctic-blue') : theme;
  function applyComfort(){ root.dataset.theme=effectiveTheme(); root.dataset.highlightWeekend=String(comfort.weekend); root.dataset.highlightToday=String(comfort.today); root.dataset.motion=String(comfort.animations&&!reducedMotion.matches); root.dataset.hidePast=String(comfort.hidePast); applyAccent(); }
  let theme = validTheme(read(themeKey)) ? read(themeKey) : defaultTheme;
  let size = normalizeSize(read(sizeKey));
  applyComfort();
  root.style.setProperty('--schedule-text-scale', String(size / 100));
  const cssURL = new URL('settings.css', document.currentScript.src).href;
  const gear = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="m9.1 3 .6 2.2a8 8 0 0 1 4.6 0L14.9 3l2.5 1.4-.6 2.2a8 8 0 0 1 2.3 4L21.4 11v2.8l-2.3.4a8 8 0 0 1-2.3 4l.6 2.2-2.5 1.4-.6-2.2a8 8 0 0 1-4.6 0l-.6 2.2-2.5-1.4.6-2.2a8 8 0 0 1-2.3-4L2.6 13.8V11l2.3-.4a8 8 0 0 1 2.3-4l-.6-2.2L9.1 3Z" transform="translate(0 -.4)"/></svg>';
  function calendarPositions(items){
    const dates=items.map(day=>{
      const match=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(String(day.date));if(!match)return null;
      const [,d,m,y]=match.map(Number),date=new Date(Date.UTC(y,m-1,d));
      if(date.getUTCFullYear()!==y||date.getUTCMonth()!==m-1||date.getUTCDate()!==d)return null;
      const column=(date.getUTCDay()+6)%7+1;
      return {column,week:date.getTime()-(column-1)*86400000};
    });
    const weeks=[...new Set(dates.filter(Boolean).map(p=>p.week))].sort((a,b)=>a-b);
    return dates.map(p=>p?{column:p.column,row:weeks.indexOf(p.week)+2}:null);
  }
  function start() {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = cssURL; document.head.append(css);
    const dialog = document.createElement('dialog');
    dialog.className = 'settings-dialog'; dialog.id = 'schedule-settings'; dialog.setAttribute('aria-labelledby','settings-title');
    dialog.innerHTML = `<div class="settings-heading"><span class="settings-gear">${gear}</span><h2 id="settings-title">Налаштування</h2><button type="button" class="settings-close" aria-label="Закрити налаштування">×</button></div>
      <div class="settings-content"><section class="settings-section"><label for="settings-theme">Тема оформлення</label><select id="settings-theme">${themes.map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select><div class="advanced-accent"><label for="settings-accent">Власний акцентний колір</label><div class="advanced-accent-row"><input type="color" id="settings-accent" aria-label="Вибрати акцентний колір"><input type="text" id="settings-accent-hex" maxlength="7" placeholder="#0078C9" aria-label="HEX-код кольору" autocomplete="off" spellcheck="false"><button type="button" id="settings-accent-reset" class="settings-reset">Колір теми</button></div><p id="settings-accent-status" class="comfort-status" role="status"></p></div><label class="comfort-toggle"><span>Системна тема<small>Світла або темна за налаштуванням пристрою</small></span><input type="checkbox" id="comfort-system"></label></section>
      <section class="settings-section"><div class="settings-scale-heading"><label for="settings-scale">Розмір тексту</label><output id="settings-scale-value" for="settings-scale">100%</output></div><input type="range" id="settings-scale" min="80" max="130" step="5" value="100"><div class="settings-range-labels"><span>80%</span><span>100%</span><span>130%</span></div>
      <div class="settings-preview"><div class="settings-preview-caption">ПОПЕРЕДНІЙ ПЕРЕГЛЯД</div><div class="settings-preview-date">01.12.2026</div><div class="settings-preview-label">СКЛАД ЗМІНИ</div><div class="settings-preview-person">Співробітник 01</div></div></section>
      <section class="settings-section"><h3 class="comfort-heading">Відображення</h3><label class="comfort-toggle"><span>Виділяти вихідні</span><input type="checkbox" id="comfort-weekend"></label><label class="comfort-toggle"><span>Виділяти поточну дату</span><input type="checkbox" id="comfort-today"></label><label class="comfort-toggle"><span>Приховувати минулі дати<small>Залишати сьогоднішню та наступні дати</small></span><input type="checkbox" id="comfort-hidePast"></label><label class="comfort-toggle"><span>Анімації інтерфейсу<small>Враховує системне зменшення руху</small></span><input type="checkbox" id="comfort-animations"></label><button type="button" id="comfort-fullscreen" class="settings-reset">Повноекранний режим</button><p id="comfort-fullscreen-status" role="status" class="comfort-status"></p></section><button type="button" class="settings-reset">Скинути налаштування</button></div>`;
    document.body.append(dialog);
    const accentPicker=dialog.querySelector('#settings-accent'), accentHex=dialog.querySelector('#settings-accent-hex'), accentStatus=dialog.querySelector('#settings-accent-status');
    function syncAccent(){const value=customAccent||palette[effectiveTheme()];accentPicker.value=value;accentHex.value=value;accentHex.removeAttribute('aria-invalid');accentStatus.textContent=customAccent?'Власний колір активний. Контраст тексту коригується автоматично.':'Використовується стандартний колір теми.';}
    function changeAccent(value){customAccent=normalizeAccent(value);applyAccent();syncAccent();write(accentKey,customAccent);}
    accentPicker.addEventListener('input',()=>changeAccent(accentPicker.value));
    accentHex.addEventListener('change',()=>{const value=normalizeAccent(accentHex.value.trim());if(!value){accentHex.setAttribute('aria-invalid','true');accentStatus.textContent='Введи HEX-код у форматі #RRGGBB.';return;}changeAccent(value);});
    accentHex.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();accentHex.dispatchEvent(new Event('change'));}});
    dialog.querySelector('#settings-accent-reset').addEventListener('click',()=>changeAccent(''));
    const select = dialog.querySelector('#settings-theme'), range = dialog.querySelector('#settings-scale'), output = dialog.querySelector('#settings-scale-value');
    function apply(nextTheme, nextSize, persist = true) {
      theme = validTheme(nextTheme) ? nextTheme : defaultTheme; size = normalizeSize(nextSize);
      applyComfort(); root.style.setProperty('--schedule-text-scale', String(size / 100));
      select.value = effectiveTheme(); select.disabled=comfort.system;
      for(const k of Object.keys(defaults)) dialog.querySelector('#comfort-'+k).checked=comfort[k];
      syncAccent(); range.value = String(size); output.value = `${size}%`;
      range.setAttribute('aria-valuetext', `${size}%`);
      const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = getComputedStyle(root).getPropertyValue('--gate-bg').trim();
      if (persist) { write(themeKey,theme); write(sizeKey,size); write(comfortKey,JSON.stringify(comfort)); write(accentKey,customAccent); }
    }
    select.addEventListener('change', () => apply(select.value,size));
    range.addEventListener('input', () => apply(theme,range.value));
    for (const k of Object.keys(defaults)) dialog.querySelector('#comfort-'+k).addEventListener('change',e=>{const prev=k==='hidePast'&&typeof getSelectedDay==='function'&&!document.body.classList.contains('locked')?getSelectedDay()?.date:null; comfort[k]=e.target.checked; apply(theme,size); if(k==='hidePast')refreshDates(prev);});
    dialog.querySelector('.settings-content > .settings-reset').addEventListener('click',()=>{const prev=typeof getSelectedDay==='function'&&!document.body.classList.contains('locked')?getSelectedDay()?.date:null; comfort={...defaults};customAccent='';apply(defaultTheme,100);refreshDates(prev);});
    systemTheme.addEventListener('change',()=>apply(theme,size,false));
    reducedMotion.addEventListener('change',()=>apply(theme,size,false));
    const full=dialog.querySelector('#comfort-fullscreen'), fullStatus=dialog.querySelector('#comfort-fullscreen-status');
    function updateFull(){full.disabled=!document.fullscreenEnabled||typeof root.requestFullscreen!=='function'||typeof document.exitFullscreen!=='function';full.textContent=document.fullscreenElement?'Вийти з повноекранного режиму':'Повноекранний режим';if(full.disabled)fullStatus.textContent='Браузер не підтримує цей режим.';}
    full.addEventListener('click',async()=>{try{fullStatus.textContent='';if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen();}catch{fullStatus.textContent='Не вдалося змінити повноекранний режим.';}updateFull();});
    document.addEventListener('fullscreenchange',updateFull);updateFull();
    // Prevent the legacy calendar Escape handler from resetting filters while settings are open.
    dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
    dialog.querySelector('.settings-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) { const r=dialog.getBoundingClientRect(); if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) dialog.close(); } });
    const triggers=[];
    for (const host of [document.querySelector('.header__actions'),document.querySelector('#gate')]) {
      if (!host) continue;
      const picker=host.querySelector('.theme-picker');
      const button=document.createElement('button');button.type='button';button.className='settings-trigger';button.title='Налаштування';button.setAttribute('aria-label','Налаштування');button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);button.innerHTML=gear;
      if(picker) picker.replaceWith(button); else host.append(button);
      button.addEventListener('click',()=>{ if(!dialog.open){dialog.showModal(); button.setAttribute('aria-expanded','true');} });
      button.setAttribute('aria-expanded','false');triggers.push(button);
    }
    dialog.addEventListener('close',()=>triggers.forEach(b=>b.setAttribute('aria-expanded','false')));
    window.addEventListener('storage',event=>{if(event.key===themeKey||event.key===sizeKey||event.key===comfortKey||event.key===accentKey||event.key===null){const prev=typeof getSelectedDay==='function'&&!document.body.classList.contains('locked')?getSelectedDay()?.date:null; const oldHide=comfort.hidePast;comfort=readComfort();customAccent=normalizeAccent(read(accentKey));apply(read(themeKey),read(sizeKey),false);if(oldHide!==comfort.hidePast)refreshDates(prev);}});
    // Filter only the view. Keep source dates and the existing data model untouched.
    if(typeof getVisibleDays==='function'&&typeof getTodayDate==='function'&&typeof render==='function'&&typeof state!=='undefined'){
      const originalVisible=getVisibleDays;
      getVisibleDays=function(){const visible=originalVisible();return comfort.hidePast?visible.filter(d=>keepDate(d.date,getTodayDate())):visible;};
      if(typeof detectCurrentDay==='function'){
        const originalDetect=detectCurrentDay;
        detectCurrentDay=function(){if(!comfort.hidePast)return originalDetect();const visible=getVisibleDays(),i=visible.findIndex(d=>d.date===getTodayDate());state.selectedDay=i<0?0:i;};
      }
      refreshDates=previous=>{if(document.body.classList.contains('locked'))return;const visible=getVisibleDays();let i=visible.findIndex(d=>d.date===previous);if(i<0)i=visible.findIndex(d=>d.date===getTodayDate());state.selectedDay=i<0?0:i;render();};
      let lastDate=getTodayDate();const refreshAtDateChange=()=>{const now=getTodayDate();if(now===lastDate)return;lastDate=now;if(document.body.classList.contains('locked'))return;refreshDates(comfort.hidePast?null:getSelectedDay()?.date);};
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAtDateChange();});window.setInterval(refreshAtDateChange,60000);
    }
    // UI-only integration; use real date columns rather than render indices.
    const calendar=document.querySelector('#calendar'), header=document.querySelector('.calendar-card .card__header');
    const toolbar=document.querySelector('.toolbar__right');
    if(calendar&&(toolbar||header)){
      const nav=document.createElement('div');nav.className='comfort-calendar-actions';
      const todayButton=document.createElement('button');todayButton.type='button';todayButton.id='comfort-today-button';todayButton.className='comfort-today-button';todayButton.textContent='Сьогодні';
      todayButton.title='Перейти до поточної дати';
      nav.append(todayButton);(toolbar||header).prepend(nav);
      const status=document.createElement('span');status.className='comfort-status comfort-calendar-status';status.setAttribute('role','status');(header||nav).append(status);
      const empty=document.createElement('p');empty.className='advanced-empty';empty.setAttribute('role','status');empty.hidden=true;calendar.after(empty);
      function markDates(){
        if(document.body.classList.contains('locked')||typeof getVisibleDays!=='function'||typeof getTodayDate!=='function')return;
        const visible=getVisibleDays(),today=getTodayDate(),positions=calendarPositions(visible);
        empty.hidden=!(comfort.hidePast&&visible.length===0);empty.textContent=empty.hidden?'':'Немає поточних або наступних дат за вибраними умовами. Вимкни приховування минулих дат, щоб переглянути архів.';
        for(const button of calendar.querySelectorAll('.day[data-index],.list-item[data-index]')){
          const index=Number(button.dataset.index),day=visible[index],pos=positions[index];if(!day||!pos)continue;
          button.classList.toggle('comfort-weekend',pos.column>=6);
          button.classList.toggle('comfort-current',day.date===today);
          if(button.classList.contains('day')){button.style.setProperty('--comfort-column',pos.column);button.style.setProperty('--comfort-row',pos.row);}
          if(day.date===today)button.setAttribute('aria-current','date');else button.removeAttribute('aria-current');
        }
      }
      new MutationObserver(markDates).observe(calendar,{childList:true,subtree:true});
      new MutationObserver(markDates).observe(document.body,{attributes:true,attributeFilter:['class']});
      todayButton.addEventListener('click',()=>{
        if(document.body.classList.contains('locked'))return;
        status.textContent='';markDates();let current=calendar.querySelector('.comfort-current');
        if(!current&&typeof days!=='undefined'&&Array.isArray(days)&&days.some(day=>day.date===getTodayDate())&&typeof resetFilters==='function'){
          resetFilters();markDates();current=calendar.querySelector('.comfort-current');
          if(current)status.textContent='Фільтр скинуто для переходу до сьогоднішньої дати.';
        }
        if(!current){status.textContent='Поточна дата відсутня у графіку.';return;}
        current.click();markDates();
        // Keep the toolbar visible on small screens; the selected details are above it.
        const target=matchMedia('(max-width: 900px)').matches?document.querySelector('#details'):calendar.querySelector('.comfort-current');
        target?.scrollIntoView({block:'nearest',inline:'nearest',behavior:root.dataset.motion==='false'?'instant':'smooth'});
      });
      markDates();
    }
    css.addEventListener('load',()=>apply(theme,size,false),{once:true});
    apply(theme,size,false);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
