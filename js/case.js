(function(){
  const links=document.querySelectorAll('.sidebar-link');
  if(!links.length)return;
  const sectionIds=Array.from(links).map(l=>l.getAttribute('href').replace('#',''));
  const obs=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(e.isIntersecting){
        links.forEach(l=>l.classList.remove('active'));
        const l=document.querySelector(`.sidebar-link[href="#${e.target.id}"]`);
        if(l)l.classList.add('active');
      }
    });
  },{rootMargin:'-15% 0px -75% 0px'});
  sectionIds.forEach(id=>{const el=document.getElementById(id);if(el)obs.observe(el)});

  links.forEach(link=>{
    link.addEventListener('click',e=>{
      e.preventDefault();
      const id=link.getAttribute('href').replace('#','');
      const el=document.getElementById(id);
      if(el)el.scrollIntoView({behavior:'smooth'});
    });
  });
})();

// Mobile: floating section pill + bottom sheet
(function(){
  const links=Array.from(document.querySelectorAll('.sidebar-link'));
  if(!links.length)return;
  const mq=window.matchMedia('(max-width:900px)');
  const sections=links.map(l=>document.getElementById(l.getAttribute('href').slice(1)));
  const total=links.length;
  const en=()=>document.documentElement.lang==='en';
  const pad=n=>String(n).padStart(2,'0');

  const pill=document.createElement('button');
  pill.type='button';pill.className='sec-pill is-hidden';
  pill.setAttribute('aria-haspopup','dialog');pill.setAttribute('aria-expanded','false');
  pill.innerHTML='<svg class="sec-pill-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 5.5h8M8 10h8M8 14.5h8"/><circle cx="4" cy="5.5" r=".6" fill="currentColor"/><circle cx="4" cy="10" r=".6" fill="currentColor"/><circle cx="4" cy="14.5" r=".6" fill="currentColor"/></svg><span class="sec-pill-name"></span><span class="sec-pill-count"></span><svg class="sec-pill-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10l4-4 4 4"/></svg>';
  const scrim=document.createElement('div');scrim.className='sec-scrim';
  const sheet=document.createElement('div');
  sheet.className='sec-sheet';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');
  document.body.append(pill,scrim,sheet);

  let cur=0;
  function current(){
    const y=window.innerHeight*.3;let c=0;
    sections.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<=y)c=i});
    return c;
  }
  function renderPill(){
    pill.querySelector('.sec-pill-name').textContent=links[cur].textContent;
    pill.querySelector('.sec-pill-count').textContent=(cur+1)+'/'+total;
    pill.setAttribute('aria-label',(en()?'Sections: ':'Seções: ')+links[cur].textContent+', '+(cur+1)+'/'+total);
  }
  function renderSheet(){
    const title=en()?'In this case':'Neste case';
    sheet.setAttribute('aria-label',title);
    sheet.innerHTML='<div class="sec-sheet-grab" aria-hidden="true"></div><p class="sec-sheet-title">'+title+'</p>'+
      links.map((l,i)=>'<a href="'+l.getAttribute('href')+'" class="'+(i<cur?'done':i===cur?'cur':'')+'"'+(i===cur?' aria-current="true"':'')+'><span class="n">'+pad(i+1)+'</span>'+l.innerHTML+'</a>').join('');
    sheet.querySelectorAll('a').forEach(a=>a.addEventListener('click',e=>{
      e.preventDefault();close(false);
      const el=document.getElementById(a.getAttribute('href').slice(1));
      if(el)el.scrollIntoView({behavior:'smooth'});
    }));
  }
  function open(){
    renderSheet();document.documentElement.classList.add('sec-open');
    pill.setAttribute('aria-expanded','true');document.body.style.overflow='hidden';
    const c=sheet.querySelector('a.cur')||sheet.querySelector('a');if(c)c.focus({preventScroll:true});
  }
  function close(refocus){
    if(!document.documentElement.classList.contains('sec-open'))return;
    document.documentElement.classList.remove('sec-open');
    pill.setAttribute('aria-expanded','false');document.body.style.overflow='';
    if(refocus!==false)pill.focus({preventScroll:true});
  }
  pill.addEventListener('click',open);
  scrim.addEventListener('click',close);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  let y0=sheet.scrollTop,ty=null;
  sheet.addEventListener('touchstart',e=>{ty=e.touches[0].clientY;y0=sheet.scrollTop},{passive:true});
  sheet.addEventListener('touchend',e=>{if(ty!==null&&y0<=0&&e.changedTouches[0].clientY-ty>60)close();ty=null});

  // Visibility: after the first section starts, hidden while scrolling down, back on scroll up or pause
  const end=document.querySelector('.next-case')||document.querySelector('.site-footer');
  let lastY=window.scrollY,idle=null,ticking=false;
  function update(){
    ticking=false;
    const y=window.scrollY,down=y>lastY+4,up=y<lastY-4;
    const c=current();if(c!==cur){cur=c;renderPill()}
    const started=sections[0]&&sections[0].getBoundingClientRect().top<window.innerHeight*.6;
    const ended=end&&end.getBoundingClientRect().top<window.innerHeight;
    const show=mq.matches&&started&&!ended;
    if(!show)pill.classList.add('is-hidden');
    else if(down)pill.classList.add('is-hidden');
    else if(up)pill.classList.remove('is-hidden');
    clearTimeout(idle);
    if(show)idle=setTimeout(()=>pill.classList.remove('is-hidden'),700);
    if(down||up)lastY=y;
  }
  window.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(update)}},{passive:true});
  window.addEventListener('resize',()=>{if(!mq.matches)close(false);update()});
  document.querySelectorAll('.lang-option').forEach(b=>b.addEventListener('click',()=>setTimeout(renderPill,0)));
  renderPill();update();
})();

(function(){
  const root=document.querySelector('.hero-carousel');
  if(!root)return;
  const slides=root.querySelectorAll('.hero-slide');
  const dotsWrap=root.querySelector('.carousel-dots');
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DELAY=5000;
  let i=0,timer=null,paused=false;
  const dots=Array.from(slides).map((_,n)=>{
    const d=document.createElement('button');
    d.type='button';d.className='carousel-dot';d.setAttribute('aria-label',`${n+1} / ${slides.length}`);
    d.addEventListener('click',()=>{go(n);restart()});
    dotsWrap.appendChild(d);return d;
  });
  function go(n){
    slides[i].classList.remove('is-active');dots[i].classList.remove('is-active');
    i=(n+slides.length)%slides.length;
    slides[i].classList.add('is-active');dots[i].classList.add('is-active');
  }
  function start(){if(!reduce&&!paused&&!timer&&!document.hidden)timer=setInterval(()=>go(i+1),DELAY)}
  function stop(){clearInterval(timer);timer=null}
  function restart(){stop();start()}
  root.querySelector('.carousel-prev').addEventListener('click',()=>{go(i-1);restart()});
  root.querySelector('.carousel-next').addEventListener('click',()=>{go(i+1);restart()});
  root.addEventListener('mouseenter',()=>{paused=true;stop()});
  root.addEventListener('mouseleave',()=>{paused=false;start()});
  document.addEventListener('visibilitychange',()=>{document.hidden?stop():start()});
  let x0=null;
  root.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
  root.addEventListener('touchend',e=>{
    if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;
    if(Math.abs(dx)>40){go(dx<0?i+1:i-1);restart()}
  });
  go(0);start();
})();
