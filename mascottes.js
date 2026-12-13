/* ==========================================================================
   MASCOTTES VIVANTES — moteur commun, sans bibliothèque
   --------------------------------------------------------------------------
   Chaque mascotte animée est un <svg class="mascotte-vivante" data-perso="…">
   dont les calques portent un attribut data-mv :
     pup    pupilles : glissent à l'intérieur du contour exact de l'œil
     lid    paupières (data-oeil = g/d, data-ouvert = position œil ouvert)
     rot    main qui pivote autour du poignet (data-nom, data-pivot = "x y")
     pli    bout de chaussure plié (data-pli = x de la pliure)
   Éléments de la carte animés aussi : [data-mv-lumiere] (faisceau de la lampe).
   Mode horizontal : <svg … data-h> posé sur l'affiche 16:9 (dans <template id="mv-h">), invisible au repos :
   il n'apparaît que pendant un geste, avec le décor reconstitué derrière les parties qui bougent.
   Au repos, chaque mascotte est identique à son image d'origine.
   Les personnalités (gestes, durées, fréquences) sont dans PERSOS ci-dessous.
   ========================================================================== */
(()=>{
'use strict';
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const EASE={doux:t=>t<.5?2*t*t:1-(-2*t+2)**2/2,sort:t=>1-(1-t)**3,entre:t=>t*t*t};
const hasard=([a,b])=>a+Math.random()*(b-a);
const STOP=Symbol('stop');
const DEPART=[3000,3300];     // la mascotte bouge pour la première fois ~3 s après l'arrivée sur la slide

/* ---------- Bibliothèque de gestes, partagée par toutes les mascottes ---------- */
const G={
  async regard(m,nom,tenue=650){const [x,y]=m.p.regards[nom];await m.vers({px:x,py:y},180);await m.pause(tenue);await m.vers({px:0,py:0},240)},
  async cligne(m,double=Math.random()<.12){
    for(let i=0;i<(double?2:1);i++){if(i)await m.pause(120);await m.vers({'cl:g':1,'cl:d':1},60,'entre');await m.pause(40);await m.vers({'cl:g':0,'cl:d':0},90,'sort')}},
  async clin(m,oeil='d'){const k='cl:'+oeil;await m.vers({[k]:1},90,'entre');await m.pause(260);await m.vers({[k]:0},140,'sort')},
  async pied(m,deg=10){const n=Math.random()<.5?2:3;for(let i=0;i<n;i++){await m.vers({pli:deg},130,'sort');await m.vers({pli:0},90,'entre');await m.pause(110)}},
  async gratte(m,main,haut,bas,coups=2){const k='r:'+main;await m.vers({[k]:haut},280);await m.pause(160);
    for(let i=0;i<coups;i++){await m.vers({[k]:bas},140);await m.vers({[k]:haut},140)}
    await m.pause(200);await m.vers({[k]:0},340)},
  async agite(m,main,amp,fois=2){const k='r:'+main;await m.vers({[k]:amp},170);
    for(let i=0;i<fois;i++){await m.vers({[k]:-amp},260);await m.vers({[k]:amp},260)}
    await m.vers({[k]:0},220)},
  async tapote(m,main,amp,fois=2){const k='r:'+main;for(let i=0;i<fois;i++){await m.vers({[k]:amp},140,'sort');await m.vers({[k]:0},170);await m.pause(90)}},
  async lumiere(m){for(const [v,ms] of [[.55,70],[1,90],[.75,60],[1.08,140],[1,260]])await m.vers({lum:v},ms)},
  async hesite(m){await m.vers({px:m.p.regards.face[0],py:m.p.regards.face[1]},160);await m.pause(260);await m.vers({px:0,py:0},170);await m.pause(320);
    await m.vers({px:m.p.regards.face[0],py:m.p.regards.face[1]},160);await m.pause(500);await m.vers({px:0,py:0},220)}
};
/* raccourcis pour écrire les personnalités */
const regard=(nom,tenue)=>m=>G.regard(m,nom,tenue);
const unCote=(a,b,tenue)=>m=>G.regard(m,Math.random()<.5?a:b,tenue);

/* ---------- Personnalités : une par pose (tous = intervalle aléatoire entre deux fois le même geste, en ms) ---------- */
const PERSOS={
  salut:{ regards:{gauche:[-10,-6],droite:[6,-6],face:[-3,-9],haut:[-2,-14]},
    accueil:m=>G.agite(m,'coucou',10,3),          // coucou au lever du rideau
    gestes:[{nom:'cligne',tous:[8000,15000],joue:m=>G.cligne(m)},
      {nom:'cote',tous:[15000,30000],joue:unCote('gauche','droite')},
      {nom:'visiteur',tous:[20000,40000],joue:regard('face',1000)},
      {nom:'coucou',tous:[25000,50000],joue:m=>G.agite(m,'coucou',9,2)},
      {nom:'bonjour',tous:[90000,160000],apres:45000,joue:async m=>{await G.regard(m,'face',300);await G.agite(m,'coucou',10,3);await G.cligne(m,false)}}]},
  garde:{ regards:{droite:[24,3],face:[14,4],haut:[8,-8]},
    gestes:[{nom:'cligne',tous:[8000,15000],joue:m=>G.cligne(m)},
      {nom:'cote',tous:[15000,30000],joue:regard('droite',550)},
      {nom:'hesite',tous:[40000,80000],joue:m=>G.hesite(m)},
      {nom:'haut',tous:[30000,60000],joue:regard('haut',900)}]},
  flash:{ regards:{gauche:[-16,-3],face:[-10,-5],haut:[-6,-12]},
    gestes:[{nom:'cligne',tous:[8000,15000],joue:m=>G.cligne(m)},
      {nom:'cote',tous:[15000,30000],joue:regard('gauche',650)},
      {nom:'visiteur',tous:[20000,40000],joue:regard('face',900)},
      {nom:'haut',tous:[25000,45000],joue:regard('haut',900)}]},
  marche:{ regards:{droite:[24,-5],face:[13,-7],haut:[8,-16]},
    gestes:[{nom:'cligne',tous:[8000,15000],joue:m=>G.cligne(m)},
      {nom:'cote',tous:[15000,30000],joue:regard('droite',650)},
      {nom:'pouce',tous:[25000,50000],joue:m=>G.tapote(m,'pouce',-6,2)},
      {nom:'tete',tous:[45000,90000],joue:m=>G.gratte(m,'tete',-3.2,-0.6,2)},
      {nom:'reflexion',tous:[90000,160000],apres:60000,joue:async m=>{await G.regard(m,'haut',400);await G.gratte(m,'tete',-3.2,-0.6,2);await G.cligne(m,false)}}]},
  pensif:{ regards:{gauche:[-20,8],droite:[5,12],haut:[-10,-3]},
    gestes:[{nom:'cligne',tous:[8000,15000],joue:m=>G.cligne(m)},
      {nom:'cote',tous:[15000,30000],joue:unCote('gauche','droite')},
      {nom:'haut',tous:[20000,40000],joue:regard('haut',950)},
      {nom:'pied',tous:[30000,60000],joue:m=>G.pied(m,10)},
      {nom:'menton',tous:[45000,90000],joue:m=>G.gratte(m,'menton',-2.5,-.9,2)},
      {nom:'reflexion',tous:[90000,160000],apres:60000,joue:async m=>{const R=m.p.regards;   // regarde à gauche, lève les yeux, se gratte, cligne
        await m.vers({px:R.gauche[0],py:R.gauche[1]},180);await m.pause(450);await m.vers({px:R.haut[0],py:R.haut[1]},220);await m.pause(250);
        await G.gratte(m,'menton',-2.5,-.9,2);await m.vers({px:0,py:0},240);await G.cligne(m,false)}}]},
  lampe:{ regards:{face:[5.5,16],droite:[18,10],gauche:[-9,10]},
    gestes:[{nom:'cligne',tous:[8000,15000],joue:m=>G.cligne(m)},
      {nom:'visiteur',tous:[15000,30000],joue:regard('face',800)},   // regarde le visiteur, puis revient aux tarifs
      {nom:'lumiere',tous:[20000,40000],joue:m=>G.lumiere(m)},
      {nom:'doigt',tous:[25000,50000],joue:m=>G.tapote(m,'doigt',5,2)},
      {nom:'cote',tous:[30000,60000],joue:regard('droite',600)}]},
  lampeh:{ regards:{gauche:[-14,2],face:[-7,-5],haut:[-4,-12]},     // affiche 16:9 des tarifs : un œil ouvert, l'autre fait déjà un clin d'œil
    gestes:[{nom:'cligne',tous:[8000,15000],joue:m=>G.cligne(m)},
      {nom:'prix',tous:[15000,30000],joue:regard('gauche',800)},     // regarde le tableau des prix
      {nom:'visiteur',tous:[20000,40000],joue:regard('face',900)},
      {nom:'haut',tous:[25000,45000],joue:regard('haut',900)}]},
  saut:{ regards:{droite:[17,-3],face:[10,-5],haut:[6,-12]},
    gestes:[{nom:'cligne',tous:[8000,15000],joue:m=>G.cligne(m)},
      {nom:'cote',tous:[15000,30000],joue:regard('droite',650)},
      {nom:'visiteur',tous:[20000,40000],joue:regard('face',900)},
      {nom:'coucou',tous:[20000,40000],joue:m=>G.agite(m,'coucou',10,2)}]},
  logo:{ regards:{gauche:[-33,-5],face:[-19,-8],haut:[-12,-20]},
    gestes:[{nom:'cligne',tous:[8000,15000],joue:m=>G.cligne(m)},
      {nom:'clin',tous:[30000,60000],joue:m=>G.clin(m,'d')},
      {nom:'cote',tous:[15000,30000],joue:regard('gauche',650)},
      {nom:'visiteur',tous:[20000,40000],joue:regard('face',900)},
      {nom:'pouce',tous:[30000,60000],joue:m=>G.tapote(m,'pouce',-7,2)}]}
};

/* ---------- Une mascotte : calques, état, ordonnanceur unique ---------- */
class Mascotte{
  constructor(svg){
    this.svg=svg;this.p=PERSOS[svg.dataset.perso];
    const q=s=>[...svg.querySelectorAll(s)];
    this.pups=q('[data-mv=pup]');this.lids=q('[data-mv=lid]');this.rots=q('[data-mv=rot]');this.plis=q('[data-mv=pli]');
    this.h=svg.hasAttribute('data-h');            // calque posé sur une affiche 16:9 : invisible au repos
    const carte=svg.closest('.vframe');this.lums=carte?[...carte.querySelectorAll('[data-mv-lumiere]')]:[];
    this.gestes=this.p.gestes.filter(g=>g.nom!=='lumiere'||this.lums.length);
    this.zero={px:0,py:0,'cl:g':0,'cl:d':0,pli:0,lum:1};for(const r of this.rots)this.zero['r:'+r.dataset.nom]=0;
    this.st={...this.zero};this.gen=0;this.auto=true;this.dans=false;this.encours=null;this.du=null;
  }
  draw(){const s=this.st;
    for(const e of this.pups)e.setAttribute('transform',`translate(${s.px.toFixed(2)} ${s.py.toFixed(2)})`);
    for(const e of this.lids)e.setAttribute('transform',`translate(0 ${(+e.dataset.ouvert*(1-s['cl:'+e.dataset.oeil])).toFixed(2)})`);
    for(const e of this.rots){const a=s['r:'+e.dataset.nom];a?e.setAttribute('transform',`rotate(${a.toFixed(2)} ${e.dataset.pivot})`):e.removeAttribute('transform')}
    const k=s.pli/(this.plis.length||1);
    for(const e of this.plis){const x=e.dataset.pli;k?e.setAttribute('transform',`translate(${x} 0) skewY(${(-k).toFixed(3)}) translate(${-x} 0)`):e.removeAttribute('transform')}
    for(const e of this.lums)e.style.opacity=s.lum===1?'':s.lum.toFixed(3);
    if(this.h)this.svg.style.visibility=Object.keys(this.zero).every(k=>s[k]===this.zero[k])?'hidden':'visible';
  }
  vers(to,ms,e='doux'){const g=this.gen;return new Promise((ok,stop)=>{const from={...this.st},t0=performance.now();
    const pas=now=>{if(g!==this.gen)return stop(STOP);const k=Math.min(1,(now-t0)/ms),v=EASE[e](k);
      for(const c in to)this.st[c]=from[c]+(to[c]-from[c])*v;this.draw();k<1?requestAnimationFrame(pas):ok()};
    requestAnimationFrame(pas)})}
  pause(ms){const g=this.gen;return new Promise((ok,stop)=>setTimeout(()=>g===this.gen?ok():stop(STOP),ms))}
  repos(){this.gen++;clearTimeout(this.timer);this.encours=null;this.prochain=null;this.st={...this.zero};this.draw()}
  peut(){return this.auto&&this.dans&&!document.hidden&&!RM.matches}
  demarre(){this.repos();if(!this.peut())return;const t=performance.now(),gs=this.gestes;
    this.libre=t+hasard(DEPART);this.du={};this.dernier=null;
    const legers=gs.filter(g=>['cligne','cote','visiteur'].includes(g.nom)),premier=legers[Math.random()*legers.length|0];
    for(const g of gs)this.du[g.nom]=g===premier?this.libre:this.libre+1500+(g.apres||0)+hasard(g.tous)*.5;
    if(!rideauFerme())this.planifie()}           // rideau fermé : on attend qu'il s'ouvre
  planifie(){clearTimeout(this.timer);if(!this.du)return;const t=performance.now();
    const g=this.gestes.filter(x=>x.nom!==this.dernier).sort((a,b)=>this.du[a.nom]-this.du[b.nom])[0];
    const quand=Math.max(this.du[g.nom],this.libre);this.prochain={nom:g.nom,quand};
    this.timer=setTimeout(()=>this.lance(g),quand-t)}
  async lance(g){if(this.encours)return;this.encours=g.nom;this.prochain=null;const gen=this.gen;
    try{await g.joue(this)}catch(e){if(e===STOP)return;throw e}finally{if(gen===this.gen)this.encours=null}
    const t=performance.now();this.dernier=g.nom;
    if(this.du){if(g.tous)this.du[g.nom]=t+hasard(g.tous);this.libre=t+hasard([2200,4000])}
    if(this.peut())this.planifie()}
}

const th=document.getElementById('mv-h');      // calques des affiches 16:9 (téléphone couché, ordinateur)
if(th)for(const svg of [...th.content.children]){const f=document.querySelector('#'+svg.dataset.slide+' .frame');if(f)f.appendChild(svg)}
const intro=document.getElementById('intro');
const rideauFerme=()=>!!intro&&intro.isConnected&&!intro.classList.contains('open');
const liste=[...document.querySelectorAll('svg.mascotte-vivante')].filter(s=>PERSOS[s.dataset.perso]).map(s=>new Mascotte(s));
const io=new IntersectionObserver(es=>{for(const e of es){const m=liste.find(x=>x.svg===e.target);
  const v=e.isIntersecting;if(v===m.dans)continue;m.dans=v;v?m.demarre():m.repos()}},{threshold:.4});
liste.forEach(m=>io.observe(m.svg));
document.addEventListener('visibilitychange',()=>liste.forEach(m=>document.hidden?m.repos():m.dans&&m.demarre()));
RM.addEventListener?.('change',()=>liste.forEach(m=>RM.matches?m.repos():m.dans&&m.demarre()));
/* ---------- Lever de rideau : la mascotte à l'écran se réveille (la couverture fait coucou) ---------- */
if(intro){let fait=false;
  const leve=delai=>{if(fait)return;fait=true;
    for(const m of liste)if(m.dans&&!m.p.accueil)m.demarre();
    setTimeout(()=>{const m=liste.find(x=>x.dans&&x.p.accueil);if(!m||!m.auto||RM.matches||document.hidden)return;
      m.demarre();const c=m.gestes.find(x=>x.nom==='coucou');m.lance({nom:'coucou',tous:c&&c.tous,joue:m.p.accueil})},delai)};
  new MutationObserver(()=>{if(intro.classList.contains('open'))leve(650)}).observe(intro,{attributes:true,attributeFilter:['class']});
  new MutationObserver(()=>{if(!intro.isConnected)leve(250)}).observe(document.body,{childList:true});
}
/* ---------- Coulisses : rideau fermé, la mascotte passe la tête entre les rideaux ---------- */
PERSOS.coulisse={regards:{face:[-3,-9],gauche:[-10,-6],droite:[6,-6],haut:[-2,-14]},gestes:[]};
const cz=document.getElementById('coulisse');
if(cz&&intro){
  const corps=cz.querySelector('.pk'), m=new Mascotte(cz.querySelector('svg'));
  let gen=0, x=0, rot=0, anim=null, derniere=-1;
  const pos=(tx,r)=>`translateX(${(+tx).toFixed(1)}px) rotate(${r}deg)`;
  const place=cle=>+cz.dataset[cle]||0;
  const pret=()=>intro.isConnected&&cz.classList.contains('on')&&!intro.classList.contains('open')&&!intro.classList.contains('roule')&&!document.hidden&&!RM.matches;
  const bouge=(cle,r,ms,ease)=>new Promise((ok,ko)=>{const g=gen,to=place(cle);
    anim=corps.animate([{transform:pos(x,rot)},{transform:pos(to,r)}],{duration:ms,easing:ease});
    x=to;rot=r;corps.style.transform=pos(x,rot);cz.classList.toggle('dehors',cle!=='cache');
    anim.onfinish=()=>g===gen?ok():ko(STOP);anim.oncancel=()=>ko(STOP)});
  const attends=ms=>{const g=gen;return new Promise((ok,ko)=>setTimeout(()=>g===gen?ok():ko(STOP),ms))};
  const SORT='cubic-bezier(.22,.9,.35,1.18)', RENTRE='cubic-bezier(.55,0,.8,.2)';
  const face=()=>m.vers({px:-3,py:-9},170), yeux0=()=>m.vers({px:0,py:0},200);
  const SCENES=[
    async()=>{await bouge('demi',2,700,SORT);await m.pause(320);await G.regard(m,'gauche',520);await G.cligne(m,false);await m.pause(200);   // un œil… puis toute la tête, et coucou
      await bouge('sort',5,420,SORT);await face();await G.agite(m,'coucou',10,3);await m.pause(250);await G.cligne(m,false);await yeux0();await m.pause(180);await bouge('cache',0,520,RENTRE)},
    async()=>{await bouge('sort',4,620,SORT);await face();await m.pause(700);await G.cligne(m,true);await m.pause(250);await yeux0();await bouge('cache',0,480,RENTRE)},
    async()=>{await bouge('demi',2,640,SORT);await G.regard(m,'haut',650);await G.regard(m,'gauche',520);await bouge('cache',0,420,RENTRE)},
    async()=>{await bouge('sort',5,520,SORT);await face();await G.agite(m,'coucou',9,2);await yeux0();await bouge('cache',0,460,RENTRE)}];
  const arrete=vite=>{const cur=getComputedStyle(corps).transform;gen++;m.repos();if(anim)try{anim.cancel()}catch(e){}
    x=place('cache');rot=0;const fin=pos(x,0);corps.style.transform=fin;cz.classList.remove('dehors');
    if(vite&&cur&&cur!=='none')corps.animate([{transform:cur},{transform:fin}],{duration:260,easing:'ease-in'})};
  const boucle=async()=>{arrete(false);
    if(RM.matches){if(cz.classList.contains('on')){x=place('sort');rot=4;corps.style.transform=pos(x,rot);cz.classList.add('dehors')}return}
    if(!pret())return;let i=0;
    try{await attends(1100);
      while(pret()){let k=0;if(i){do k=1+(Math.random()*(SCENES.length-1)|0);while(k===derniere)}derniere=k;
        await SCENES[k]();i++;await attends(hasard([3200,6500]))}}
    catch(e){if(e!==STOP)throw e}};
  intro.addEventListener('scene',boucle);
  new MutationObserver(()=>{if(intro.classList.contains('roule')||intro.classList.contains('open'))arrete(true)}).observe(intro,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',()=>document.hidden?arrete(false):boucle());
  boucle();
}
window.MascottesVivantes={liste,G};   // utilisé seulement par le banc d'essai privé
})();
