// Gallery hover and entry effects.
(()=>{
 const gallery=document.querySelector('.bd-gallery');
 if(!gallery)return;
 const tiles=[...gallery.querySelectorAll('.bd-tile')];
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const reveal=new IntersectionObserver(entries=>{
   for(const entry of entries){
     if(!entry.isIntersecting||reduced.matches)continue;
     const tile=entry.target;
     tile.querySelector('.bd-print').animate(
       [{opacity:.3,transform:'translateY(12px)'},{opacity:1,transform:'none'}],
       {duration:470,delay:tiles.indexOf(tile)%3*55,easing:'cubic-bezier(.18,.8,.21,1)',fill:'backwards'});
     reveal.unobserve(tile);
   }
 });
 for(const tile of tiles){
   reveal.observe(tile);
   tile.addEventListener('pointermove',e=>{
     if(e.pointerType!=='mouse'||reduced.matches)return;
     const box=tile.getBoundingClientRect();
     tile.style.setProperty('--tilt',((e.clientX-box.left)/box.width*6-3).toFixed(2)+'deg');
   });
   tile.addEventListener('pointerleave',()=>tile.style.removeProperty('--tilt'));
 }
})();
