/* Process map: curved links between design stages and the AI tools used in each */
(function(){
  const map=document.getElementById('process-map');
  if(!map)return;
  const svg=map.querySelector('.pm-lines');
  const NS='http://www.w3.org/2000/svg';
  const nodes={};
  map.querySelectorAll('.pm-node').forEach(n=>{nodes[n.dataset.node]=n});
  const edges=[];
  map.querySelectorAll('.pm-stage').forEach(st=>{
    st.dataset.links.split(' ').forEach(t=>edges.push([st.dataset.node,t]));
  });
  const paths=edges.map((e,i)=>{
    const p=document.createElementNS(NS,'path');
    p.setAttribute('class','pm-line');
    p.dataset.a=e[0];p.dataset.b=e[1];
    p.style.setProperty('--d',(i*.07)+'s');
    svg.appendChild(p);
    return p;
  });

  function center(el,box){
    const r=el.getBoundingClientRect();
    return [r.left+r.width/2-box.left,r.top+r.height/2-box.top];
  }
  function draw(){
    const box=map.getBoundingClientRect();
    svg.setAttribute('viewBox','0 0 '+box.width+' '+box.height);
    paths.forEach((p,i)=>{
      const [x1,y1]=center(nodes[p.dataset.a],box);
      const [x2,y2]=center(nodes[p.dataset.b],box);
      const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1;
      // bend perpendicular to the segment, alternating side for an organic look
      const k=(i%2?1:-1)*Math.min(.22*len,70);
      const nx=-dy/len*k,ny=dx/len*k;
      const c1x=x1+dx*.3+nx,c1y=y1+dy*.3+ny,c2x=x1+dx*.7+nx,c2y=y1+dy*.7+ny;
      p.setAttribute('d','M'+x1+' '+y1+'C'+c1x+' '+c1y+' '+c2x+' '+c2y+' '+x2+' '+y2);
      p.style.setProperty('--len',Math.ceil(p.getTotalLength()));
    });
  }

  let pinned=null;
  function highlight(id){
    if(!id){
      map.classList.remove('is-active');
      map.querySelectorAll('.is-on').forEach(el=>el.classList.remove('is-on'));
      return;
    }
    map.classList.add('is-active');
    const on=new Set([id]);
    paths.forEach(p=>{
      const hit=p.dataset.a===id||p.dataset.b===id;
      p.classList.toggle('is-on',hit);
      if(hit){on.add(p.dataset.a);on.add(p.dataset.b)}
    });
    Object.keys(nodes).forEach(k=>nodes[k].classList.toggle('is-on',on.has(k)));
  }
  const canHover=window.matchMedia('(hover:hover)').matches;
  Object.values(nodes).forEach(n=>{
    if(canHover){
      n.addEventListener('mouseenter',()=>highlight(n.dataset.node));
      n.addEventListener('mouseleave',()=>highlight(pinned));
    }
    n.addEventListener('focus',()=>highlight(n.dataset.node));
    n.addEventListener('blur',()=>highlight(pinned));
    n.addEventListener('click',e=>{
      e.stopPropagation();
      pinned=pinned===n.dataset.node?null:n.dataset.node;
      highlight(pinned);
      Object.values(nodes).forEach(m=>m.setAttribute('aria-pressed',pinned===m.dataset.node));
    });
  });
  document.addEventListener('click',e=>{
    if(pinned&&!map.contains(e.target)){pinned=null;highlight(null)}
  });

  draw();
  if('ResizeObserver' in window)new ResizeObserver(draw).observe(map);
  else window.addEventListener('resize',draw);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(draw);

  if('IntersectionObserver' in window){
    const io=new IntersectionObserver(es=>{
      if(es.some(e=>e.isIntersecting)){map.classList.add('is-drawn');io.disconnect()}
    },{threshold:.35});
    io.observe(map);
  }else map.classList.add('is-drawn');
})();
