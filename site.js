(function(){
  var b=document.querySelector('.menu-btn'),n=document.getElementById('nav');
  if(b&&n){
    b.addEventListener('click',function(){var o=n.classList.toggle('open');b.setAttribute('aria-expanded',o?'true':'false')});
    n.addEventListener('click',function(e){if(e.target.tagName==='A'){n.classList.remove('open');b.setAttribute('aria-expanded','false')}});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&n.classList.contains('open')){n.classList.remove('open');b.setAttribute('aria-expanded','false');b.focus()}});
  }
  if(document.querySelector('.hero-chart')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('js-anim');
  var y=document.getElementById('yr');if(y)y.textContent=new Date().getFullYear();
  /* hadith scroll reveal */
  var sec=document.querySelector('.hadith');
  if(sec&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    document.documentElement.classList.add('js');
    var words=[];
    sec.querySelectorAll('.reveal').forEach(function(p){
      var parts=p.textContent.trim().split(/\s+/);
      p.textContent='';
      parts.forEach(function(t,i){var s=document.createElement('span');s.className='w';s.textContent=t+(i<parts.length-1?' ':'');p.appendChild(s);words.push(s)});
    });
    var src=sec.querySelector('.hadith-src');
    var tick=false;
    function upd(){
      tick=false;
      var r=sec.getBoundingClientRect(),span=r.height-innerHeight;
      var p=Math.min(1,Math.max(0,(-r.top)/span*1.25));
      var n=Math.round(p*words.length);
      words.forEach(function(w,i){w.classList.toggle('on',i<n)});
      if(src)src.classList.toggle('on',n>=words.length);
    }
    addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(upd)}},{passive:true});
    addEventListener('resize',upd);upd();
  }
})();
