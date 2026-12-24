/* elibangoura.com · Fait main : la pièce se crochète sous le doigt, rang après rang, au fil du défilement. */
(function(){"use strict";
const S=document.querySelector('.au-crochet');if(!S||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
const H=S.querySelector('.objet'),I=H,C=S.querySelector('.geste'),L=new Image,W0=860,H0=760,N=18,Y0=6,PAS=43.5,HAUT=260;let c=C.getContext('2d'),bords=null,p=0,mu='';
// Un téléphone chargé peut effacer les dessins gardés en mémoire (carte graphique reprise par le système) : on les refait aussitôt
function oublie(){timbres.clear();reduites.clear();outil=null;mu=''}
function toile(){const o=document.createElement('canvas');o.addEventListener('contextlost',oublie);o.addEventListener('contextrestored',oublie);return o}
C.addEventListener('contextrestored',oublie);document.addEventListener('visibilitychange',()=>{if(!document.hidden)oublie()});
const arc=x=>-34*((x-430)/430)**2,rang=(r,x)=>Y0+r*PAS+arc(x);
// La main reste au même endroit, c'est l'ouvrage qui tourne : à gauche du crochet le rang est fait, à droite il reste à faire
const doux=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},mele=(a,b,u)=>a+(b-a)*u;
function largeur(y){let a=0,b=0,n=0;for(let i=-24;i<=24;i+=6){const q=bords[Math.max(0,Math.min(H0-1,Math.round(y+i)))];a+=q[0];b+=q[1];n++}return[a/n,b/n]}
function pointe(t){const[a,b]=largeur(Y0+(t-.5)*PAS);return mele(a,b,.5)}
function rangee(t,px,x){const l=x<px?t-.25*Math.min(1,(px-x)/400):t,r=x>px?t-1+.25*Math.min(1,(x-px)/400):t-1;return mele(r,l,doux((px+20-x)/40))}
function laine(q,l){// fil retors : âme, puis brins en biais
 c.lineCap='round';c.lineJoin='round';const tr=(w,s,dx=0,dy=0)=>{c.beginPath();q.forEach((a,i)=>i?c.lineTo(a[0]+dx,a[1]+dy):c.moveTo(a[0]+dx,a[1]+dy));c.lineWidth=w;c.strokeStyle=s;c.stroke()};
 tr(l*1.05,'rgba(70,35,20,.16)',l*.7,l*1.1);tr(l,'#5a241d');tr(l*.78,'#8b4238');
 const sombre=new Path2D,clair=new Path2D;for(let i=0;i<q.length-1;i++){const a=q[i],b=q[i+1],h=Math.atan2(b[1]-a[1],b[0]-a[0])-.75,s=l*.56,x=Math.cos(h)*s,y=Math.sin(h)*s;sombre.moveTo(a[0]-x,a[1]-y);sombre.lineTo(a[0]+x,a[1]+y);clair.moveTo(a[0]-x*.7+l*.16,a[1]-y*.7);clair.lineTo(a[0]+x*.7+l*.16,a[1]+y*.7)}
 c.lineWidth=l*.24;c.strokeStyle='rgba(74,26,20,.75)';c.stroke(sombre);c.lineWidth=l*.13;c.strokeStyle='rgba(205,132,115,.75)';c.stroke(clair)}
// le bord du travail : une chaînette de vraies mailles, chacune deux brins en V qui se chevauchent ; elle glisse d'une maille à chaque geste
const MAILLE=21,timbres=new Map;let echelle='';
function timbre(id,v,n,e){const d=Math.min(devicePixelRatio||1,3),ec=e.toFixed(3)+d;if(ec!==echelle){timbres.clear();echelle=ec}const g=((id%8)+8)%8,cl=g+'|'+v+'|'+Math.round(n*25);let o=timbres.get(cl);if(o)return o;
 const m=Math.ceil(26*e)+4;o=toile();o.width=o.height=2*m*d;o.m=m;const avant=c;c=o.getContext('2d');c.setTransform(d,0,0,d,m*d,m*d);brin(0,0,15.5*e,5.6*e,v*.5+.08,n,g*7+v);c=avant;timbres.set(cl,o);return o}
function maille(x0,y0,e,x,y,id,v){const n=1-.16*Math.abs(x-430)/430-(x>560?.12:0),o=timbre(id,v,n,e);c.drawImage(o,x0+(x+v)*e-o.m,y0+(y+v*4.6)*e-o.m,2*o.m,2*o.m)}
function lisiere(x0,y0,e,px,t,tours){const f=Math.floor(tours),g=tours-f;for(let i=Math.ceil(W0/MAILLE)+1;i>=-1;i--){const x=px+(Math.round(-px/MAILLE)+i-g)*MAILLE+10,y=rang(rangee(t,px,x),x)-9,[a,b]=bords[Math.max(0,Math.min(H0-1,Math.round(y-6)))];if(x<a-4||x>b+2)continue;for(const v of[-1,1])maille(x0,y0,e,x,y,i+f,v)}}
function brin(x,y,L,l,a,n,g){c.save();c.translate(x,y);c.rotate(a+Math.sin(g*2.7)*.09);const f=new Path2D;f.ellipse(0,0,L,l,0,0,7);c.shadowColor='rgba(45,14,10,.75)';c.shadowBlur=3*devicePixelRatio;c.shadowOffsetY=1.4*devicePixelRatio;
 const q=c.createLinearGradient(0,-l,0,l),t=(R,G,B)=>`rgb(${R*n|0},${G*n|0},${B*n|0})`;q.addColorStop(0,t(150,78,68));q.addColorStop(.35,t(139,69,60));q.addColorStop(.75,t(98,43,36));q.addColorStop(1,t(62,24,20));c.fillStyle=q;c.fill(f);c.shadowColor='transparent';c.clip(f);
 for(let i=-6;i<7;i++){const u=i/6*L+Math.sin(g+i)*.6;c.beginPath();c.moveTo(u-l*.9,l);c.quadraticCurveTo(u,0,u+l*.5,-l);c.lineWidth=l*.2;c.strokeStyle=i%2?'rgba(60,20,16,.42)':'rgba(214,142,124,.30)';c.stroke()}c.restore()}
function crochet(x,y,e,a){c.save();c.translate(x,y);c.rotate(a);c.scale(e,e);// l'axe du crochet part vers le haut (-y)
 const corps=new Path2D('M-9,-470 C-9,-478 9,-478 9,-470 L9,-64 C9,-48 5.4,-40 5.2,-30 L5.4,-17 C6.6,-8 5.4,4 -.6,8 C-7,4 -8.4,-4 -8,-12 L-3,-15.6 C-.6,-17.6 -1.6,-21 -4.8,-22.6 L-5.2,-30 C-5.4,-40 -9,-48 -9,-64 Z');
 c.shadowColor='rgba(60,30,20,.38)';c.shadowBlur=14*e*devicePixelRatio;c.shadowOffsetX=16*e*devicePixelRatio;c.shadowOffsetY=20*e*devicePixelRatio;
 const g=c.createLinearGradient(-9,0,9,0);[[0,'#6d5126'],[.12,'#b98f4b'],[.3,'#fff0c4'],[.4,'#f0d190'],[.62,'#bd9048'],[.86,'#7d5a26'],[1,'#a98347']].forEach(s=>g.addColorStop(...s));c.fillStyle=g;c.fill(corps);c.shadowColor='transparent';
 c.save();c.clip(corps);const pl=c.createLinearGradient(-9,0,9,0);[[0,'#4f3815'],[.3,'#ffe9b0'],[.55,'#cfa45c'],[1,'#5c4018']].forEach(s=>pl.addColorStop(...s));c.fillStyle=pl;c.fillRect(-9,-250,18,70);c.fillStyle='rgba(70,45,15,.55)';c.fillRect(-9,-251,18,1.6);c.fillRect(-9,-181,18,1.6);c.restore();c.restore()}
// photos mises une fois à la taille de l'écran : les redimensionner à chaque image coûte cher sur un téléphone
const reduites=new Map;function reduite(im,l,h,d){const cle=im.src+Math.ceil(l*d);let o=reduites.get(im);if(!o||o.cle!==cle){o=toile();o.width=Math.ceil(l*d);o.height=Math.ceil(h*d);o.cle=cle;const k=o.getContext('2d');k.imageSmoothingQuality='high';k.drawImage(im,0,0,o.width,o.height);reduites.set(im,o)}return o}
let outil=null;function pose_crochet(x,y,e,a){const d=Math.min(devicePixelRatio||1,3),cl=e.toFixed(3)+d,b=AXE-Math.PI/2;if(!outil||outil.cl!==cl){const m=Math.ceil(520*e);outil=toile();outil.width=outil.height=m*d;outil.cl=cl;outil.m=m;const avant=c;c=outil.getContext('2d');c.setTransform(d,0,0,d,0,0);crochet(m-34*e,34*e,e,b);c=avant}
 c.save();c.translate(x,y);c.rotate(a-b);c.drawImage(outil,-outil.m+34*e,-34*e,outil.m,outil.m);c.restore()}
// Le geste d'une maille serrée, relevé sur une vraie crocheteuse. [moment, avance de la pointe, écart, inclinaison]
//  piquer sous la maille · jeté · ramener la boucle (deux sur le crochet) · second jeté · glisser à travers les deux
const GESTE=[[0,20,0,0],[.1,2,7,.05],[.2,16,3,-.03],[.33,94,0,-.04],[.43,90,-3,.07],[.48,80,-1,.05],[.62,24,2,.02],[.72,44,-3,-.05],[.8,38,1,.12],[.93,0,5,.03],[1,20,0,0]];
function pose(u){let i=1;while(u>GESTE[i][0])i++;const a=GESTE[i-1],b=GESTE[i],f=doux((u-a[0])/(b[0]-a[0]));return[1,2,3].map(k=>mele(a[k],b[k],f))}
const AXE=-.72;// le crochet vient d'en bas à gauche, comme tenu de la main droite, l'ouvrage retourné
function courbe(P,pas){const q=[];for(let i=0;i<P.length-1;i++){const a=P[i-1]||P[i],b=P[i],d=P[i+1],f=P[i+2]||d,n=Math.max(3,Math.round(Math.hypot(d[0]-b[0],d[1]-b[1])/pas));for(let j=0;j<n;j++){const u=j/n,u2=u*u,u3=u2*u;q.push([0,1].map(k=>.5*(2*b[k]+(d[k]-a[k])*u+(2*a[k]-5*b[k]+4*d[k]-f[k])*u2+(3*b[k]-a[k]-3*d[k]+f[k])*u3)))}}q.push(P[P.length-1]);return q}
function dessine(p,tours){const d=Math.min(devicePixelRatio||1,3),w=C.clientWidth,h=C.clientHeight-HAUT;if(C.width!==Math.round(w*d)||C.height!==Math.round((h+HAUT)*d)){C.width=Math.round(w*d);C.height=Math.round((h+HAUT)*d)}
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h+HAUT);c.translate(0,HAUT);c.imageSmoothingQuality='high';
 const k=Math.min(1,p/.84),t=1.5+k*(N+1-1.5),lw=I.offsetWidth,e=lw/W0,fini=k>=1,px=pointe(Math.min(t,N)),u=tours-Math.floor(tours);
 // le travail suit la main : il cède un peu quand elle tire
 const tire=fini?0:Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,(u-.46)/.18))))+1.25*Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,(u-.79)/.17)))),x0=I.offsetLeft-tire*3.4*e,y0=I.offsetTop+tire*2.6*e;
 const v=c.createRadialGradient(0,0,0,0,0,1);v.addColorStop(0,'rgba(74,40,22,.42)');v.addColorStop(1,'rgba(74,40,22,0)');c.save();c.translate(w/2,I.offsetTop+756*e);c.scale(lw*.46*(.3+.7*k),lw*.055);c.globalAlpha=k;c.fillStyle=v;c.fillRect(-1,-1,2,2);c.restore();
 c.save();c.translate(x0,y0);c.scale(e,e);if(!fini){c.beginPath();c.moveTo(-20,-60);c.lineTo(W0+20,-60);for(let x=W0+20;x>=-20;x-=6)c.lineTo(x,rang(rangee(t,px,x),x)-11);c.closePath();c.clip()}
 c.drawImage(reduite(H,lw,H0*e,d),0,0,W0,H0);c.restore();
 const avance=doux((u-.9)/.1);// une fois la maille finie, l'ouvrage tourne d'un cran
 if(!fini)lisiere(x0,y0,e,px,t,Math.floor(tours)+avance);
 const s2=1-Math.max(0,(p-.84)/.06);if(s2<=0)return;c.globalAlpha=Math.min(1,s2);
 const z=Math.max(.5,e),ep=Math.max(5,11*e),X=x0+px*e,Y=y0+Math.min(rang(t-.12,px),736)*e,R=Math.min(w*.17,h*.105)*(1-.62*k),bx=w*.5+Math.min(w*.3,300),by=h*.875-R;
 const[av,ec,inc]=pose(u),ang=AXE+inc,D=[Math.cos(ang),Math.sin(ang)],Nn=[-D[1],D[0]],pt=[X+D[0]*av*z+Nn[0]*ec*z,Y+D[1]*av*z+Nn[1]*ec*z+3*z];
 const sur=(j,l)=>[pt[0]-D[0]*j*z+Nn[0]*l*z,pt[1]-D[1]*j*z+Nn[1]*l*z];// un point du crochet : à j de la pointe, à l de l'axe
 // la pelote donne du fil par à-coups, quand la main tire
 const donne=Math.floor(tours)+.45*doux((u-.45)/.17)+.55*doux((u-.79)/.14),rx=bx+tire*1.5;
 c.save();c.translate(rx+R*.12,by+R*.93);c.scale(R*1.25,R*.22);c.fillStyle=v;c.fillRect(-1,-1,2,2);c.restore();
 c.save();c.translate(rx,by);c.rotate(-k*7-donne*.3);{const G=Math.min(w*.17,h*.105);c.drawImage(reduite(L,2*G,2*G,d),-R,-R,2*R,2*R)};c.restore();
 // les boucles tenues par le crochet
 const B0=[X-2*z,Y-3*z],Q=[X+50*z,Y-42*z],boucle=(base,j,cote,l)=>{const g=13.5;return{derriere:courbe([base,sur(j-7,-5),sur(j-6,g*.75),sur(j,g+l)],3),devant:courbe([sur(j,g+l),sur(j+5,g*.5),sur(j+4,-7),[base[0]-5*z,base[1]+2*z]],3)}};
 const loin=j=>Math.max(17,j),bs=[],jA=loin(av+12);
 if(u<.9){const x=u>.82?mele(1,0,(u-.82)/.08):1;bs.push([boucle(B0,u>.8?mele(jA,4,doux((u-.8)/.1)):jA,1,0),x])}// la boucle de la maille d'avant
 if(u>.46&&u<.9){const x=u>.82?mele(1,0,(u-.82)/.08):1;bs.push([boucle(u<.54?Q:[mele(Q[0],X+9*z,doux((u-.54)/.12)),mele(Q[1],Y-5*z,doux((u-.54)/.12))],u<.63?18:u>.8?mele(loin(av-6),4,doux((u-.8)/.1)):loin(av-6),1,0),x])}// celle qu'on ramène
 if(u>.8)bs.push([boucle([mele(X+12*z,B0[0],avance),B0[1]],mele(18,32,doux((u-.92)/.08)),1,3*Math.sin(Math.PI*doux((u-.86)/.14))),doux((u-.8)/.06)]);// la nouvelle, passée à travers les deux
 // le fil : il quitte l'ouvrage, passe sur la gorge du crochet pendant les jetés, puis file à la pelote
 const j1=doux((u-.33)/.11)*(u<.48?1:0),j2=doux((u-.66)/.12)*(u<.84?1:0),jt=Math.max(j1,j2),ici=[mele(X+10*z,B0[0],avance),Y-4*z],depart=u>.46?[mele(Q[0],ici[0],doux((u-.54)/.12)),mele(Q[1],ici[1],doux((u-.54)/.12))]:B0,Z=[rx-R*.5,by-R*.74],tend=.55+.45*Math.min(1,tire+jt*.6);
 const pend=A=>{const M=[A[0]+(Z[0]-A[0])*mele(.16,.3,tend),A[1]+(Z[1]-A[1])*mele(.56,.46,tend)],M2=[mele(A[0],Z[0],mele(.58,.68,tend)),A[1]+(Z[1]-A[1])*mele(.9,.82,tend)];return[A,M,M2,Z]};
 let fil=null,dessous=null;if(jt>.02){// le jeté : le fil contourne la pointe, se pose sur la gorge
  const a=Math.PI*(1-jt),W=[sur(17,0)[0]+Math.sin(a)*24*z*D[0]+(1-jt)*20*z,sur(17,0)[1]+Math.sin(a)*24*z*D[1]+(1-jt)*26*z],h1=[W[0]-Nn[0]*12*z,W[1]-Nn[1]*12*z],h2=[W[0]+Nn[0]*13*z,W[1]+Nn[1]*13*z];dessous=courbe([depart,[mele(depart[0],h1[0],.55)+D[0]*6*z,mele(depart[1],h1[1],.55)-4*z],h1],3);const M=pend(h2)[1],g=Math.hypot(M[0]-h2[0],M[1]-h2[1])||1,h3=[h2[0]+(M[0]-h2[0])/g*9*z,h2[1]+(M[1]-h2[1])/g*9*z];fil=courbe([h1,W,h2,h3],3).concat(courbe(pend(h3),4.4))}
 else dessous=courbe(pend(depart),4.4);
 laine(dessous,ep);bs.forEach(([b,o])=>{c.globalAlpha=Math.min(1,s2)*o;laine(b.derriere,ep*.94)});c.globalAlpha=Math.min(1,s2);
 pose_crochet(pt[0],pt[1],z*1.02,ang-Math.PI/2);
 // quand la pointe est piquée, le brin de la maille passe devant le crochet
 if(u>.26&&u<.58&&!fini)for(const q of[62,41]){const x=px+q,yy=rang(rangee(t,px,x),x)-9;for(const s of[-1,1])maille(x0,y0,e,x,yy,Math.floor(tours)+q,s)}
 bs.forEach(([b,o])=>{c.globalAlpha=Math.min(1,s2)*o;laine(b.devant,ep*.94)});c.globalAlpha=Math.min(1,s2);
 if(fil)laine(fil,ep);c.globalAlpha=1}

function prepare(){const o=document.createElement('canvas');o.width=W0;o.height=H0;const k=o.getContext('2d',{willReadFrequently:true});k.drawImage(H,0,0,W0,H0);const d=k.getImageData(0,0,W0,H0).data;bords=[];
 for(let y=0;y<H0;y++){let a=-1,b=-1;for(let x=0;x<W0;x++)if(d[(y*W0+x)*4+3]>128){if(a<0)a=x;b=x}bords.push([a,b])}
 for(let y=1;y<H0;y++)if(bords[y][0]<0)bords[y]=bords[y-1];for(let y=H0-2;y>=0;y--)if(bords[y][0]<0)bords[y]=bords[y+1]}
// l'ouvrage avance avec le défilement ; la main, elle, garde un rythme humain, finit sa maille, puis se repose
let vu=true,tours=0,avantT=0,calme=0;function image(T){if(!vu)return;const dt=Math.min(.05,Math.max(0,(T-avantT)/1000||0));avantT=T;
 const r=S.getBoundingClientRect(),debut=Math.min(r.top+scrollY,innerHeight),m=r.height-innerHeight+debut,v=Math.max(0,Math.min(1,(debut-r.top)/m)),ecart=v-p;p+=ecart*(1-Math.pow(.84,dt*60));if(Math.abs(ecart)<.0006)p=v;
 if(p!==v)calme=0;else calme+=dt;const u=tours-Math.floor(tours),repos=calme>9&&u<.03;
 if(!repos&&p<.9)tours+=dt*(ecart<-.004?-1.5:.62+Math.min(1.1,Math.max(0,ecart)*36));if(tours<0)tours+=1e3;
 const cle=[p.toFixed(4),tours.toFixed(4),C.clientWidth,C.clientHeight,devicePixelRatio,H.offsetTop].join();if(cle!==mu){mu=cle;const fini=p>=.97;S.classList.toggle('fini',fini);if(!fini)dessine(p,tours);S.style.setProperty('--f',Math.max(0,Math.min(1,(p-.87)/.09)).toFixed(3))}
 requestAnimationFrame(image)}
const net=u=>new Promise((ok,non)=>{u.complete&&u.naturalWidth?ok():(u.onload=ok,u.onerror=non)});L.src='/crochet/pelote.webp';
Promise.all([net(H),net(L)]).then(()=>{prepare();S.classList.add('geste-la');new IntersectionObserver(e=>{const a=vu;vu=e[e.length-1].isIntersecting;if(vu&&!a)requestAnimationFrame(image)},{rootMargin:'60px'}).observe(S);requestAnimationFrame(image)}).catch(()=>{});
})();
