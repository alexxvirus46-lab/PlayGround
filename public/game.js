const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,DPR;function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();
const keys={},mouse={x:0,y:0,down:false};addEventListener('keydown',e=>{keys[e.key.toLower?e.key.toLowerCase():e.key]=true;if(e.key==' ')mouse.down=true});addEventListener('keyup',e=>{keys[e.key.toLower?e.key.toLowerCase():e.key]=false;if(e.key==' ')mouse.down=false});canvas.addEventListener('mousemove',e=>{mouse.x=e.clientX-W/2;mouse.y=e.clientY-H/2});canvas.addEventListener('mousedown',()=>mouse.down=true);addEventListener('mouseup',()=>mouse.down=false);
let started=false,paused=false,score=0,wave=1,gameOver=false,extracted=false;
const player={x:0,z:4,ang:0,hp:100,energy:100,fireCd:0,missCd:0,weapon:0,inv:0};
let enemies=[],bullets=[],particles=[],smoke=[],rails=[],pickup=[];
function spawnEnemy(z=-30){const a=Math.random()*6.28,r=18+Math.random()*20;enemies.push({x:Math.cos(a)*r,z:z||Math.sin(a)*r,hp:45+wave*8,max:45+wave*8,ang:0,cd:1+Math.random()*2,hit:0,type:Math.random()<.25?'hunter':'wolf',dead:false})}
for(let i=0;i<6;i++)spawnEnemy(-16-Math.random()*32);
function spawnEffects(x,z,color,n=8){for(let i=0;i<n;i++)particles.push({x,z,vx:(Math.random()-0.5)*8,vy:Math.random()*5,vz:(Math.random()-0.5)*8,life:.5+Math.random(),color})}
function notice(t){const n=document.getElementById('notice');n.textContent=t;n.classList.add('show');clearTimeout(notice.t);notice.t=setTimeout(()=>n.classList.remove('show'),1800)}
function project(x,y,z){const dx=x-player.x,dz=z-player.z,c=Math.cos(-player.ang),s=Math.sin(-player.ang),rx=dx*c-dz*s,rz=dx*s+dz*c;if(rz<1)return null;const f=Math.min(W,H)*.78;return{x:W/2+rx/rz*f,y:H*.58-y/rz*f,s:f/rz}}
function line(a,b,c='#fff'){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=c;ctx.stroke()}
function poly(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function drawGround(){let horizon=H*.58;ctx.fillStyle='#7d8275';ctx.fillRect(0,0,W,horizon);ctx.fillStyle='#303632';ctx.fillRect(0,horizon,W,H-horizon);ctx.strokeStyle='rgba(180,180,150,.12)';ctx.lineWidth=1;for(let z=-20;z<50;z+=4){const a=project(-70,horizon/1000,z),b=project(70,horizon/1000,z);if(a&&b)line(a,b,'rgba(180,190,155,.18)')}for(let x=-60;x<=60;x+=8){const a=project(x,0,-20),b=project(x,0,50);if(a&&b)line(a,b,'rgba(180,190,155,.12)')}
 // ridges
 for(let i=-8;i<9;i++){const p1=project(i*12,0,-10),p2=project(i*12+8,0,-10),q1=project(i*12,15,-10),q2=project(i*12+8,15,-10);if(p1&&p2&&q1&&q2)poly([p1,p2,q2,q1],i%2?'#5d6256':'#666b5e')}
 // rocks
 for(let i=0;i<28;i++){let x=((i*37)%120)-60,z=-((i*19)%85)-5,p=project(x,0,z);if(p){ctx.fillStyle=i%3?'#555a50':'#696d61';ctx.beginPath();ctx.arc(p.x,p.y,p.s*1.5,0,7);ctx.fill();}}
}
function drawMech(m,enemy=false){const p=project(m.x,0,m.z);if(!p)return;const s=p.s*1.15;if(s<2||s>700)return;let yaw=Math.atan2(player.x-m.x,player.z-m.z)-player.ang;m.hit=Math.max(0,(m.hit||0)-.016);
ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.rotate(Math.sin((performance.now()/500)+m.x)*.04);
// shadow
ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,0,14,5,0,0,7);ctx.fill();
// legs
ctx.fillStyle=m.hit?'#f1d2b4':(enemy?'#6d2d28':'#9da47d');ctx.beginPath();ctx.moveTo(-9,-13);ctx.lineTo(-5,-31);ctx.lineTo(-1,-31);ctx.lineTo(-2,-12);ctx.fill();ctx.beginPath();ctx.moveTo(9,-13);ctx.lineTo(5,-31);ctx.lineTo(1,-31);ctx.lineTo(2,-12);ctx.fill();ctx.fillStyle='#252b28';ctx.fillRect(-13,-14,7,4);ctx.fillRect(6,-14,7,4);
// body
ctx.fillStyle=m.hit?'#f3e5c9':(enemy?'#8f3b32':'#aeb98a');ctx.beginPath();ctx.moveTo(-13,-15);ctx.lineTo(-10,-38);ctx.lineTo(10,-38);ctx.lineTo(14,-15);ctx.closePath();ctx.fill();ctx.strokeStyle='#2d332f';ctx.lineWidth=1;ctx.stroke();
// cockpit
ctx.fillStyle=enemy?'#421f1d':'#263d3b';ctx.fillRect(-7,-35,14,9);ctx.fillStyle='#8da6a1';ctx.fillRect(-5,-33,10,4);
// head
ctx.fillStyle=enemy?'#5d2825':'#788063';ctx.beginPath();ctx.moveTo(-8,-38);ctx.lineTo(-5,-47);ctx.lineTo(6,-47);ctx.lineTo(9,-38);ctx.fill();
// horns/cannon
ctx.strokeStyle=enemy?'#3e2421':'#69715c';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-8,-42);ctx.lineTo(-15,-47);ctx.moveTo(8,-42);ctx.lineTo(15,-47);ctx.stroke();ctx.fillStyle='#252a27';ctx.fillRect(enemy?7:-15,-26,enemy?13:13,4);
// hp bar enemy
if(enemy){ctx.scale(1/s,1/s);ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(-25,-55,50,4);ctx.fillStyle='#c46a46';ctx.fillRect(-25,-55,50*(m.hp/m.max),4)}
ctx.restore();
}
function drawWeapon(){ // foreground HUD gun
ctx.save();ctx.translate(W/2,H*.72);ctx.fillStyle='#232a27';ctx.beginPath();ctx.moveTo(-110,100);ctx.lineTo(-75,20);ctx.lineTo(-35,-15);ctx.lineTo(35,-15);ctx.lineTo(75,20);ctx.lineTo(110,100);ctx.fill();ctx.fillStyle='#aeb98a';ctx.fillRect(-24,-10,48,65);ctx.fillStyle='#111615';ctx.fillRect(-12,-100,24,95);ctx.fillStyle='#69715c';ctx.fillRect(-15,-100,30,8);ctx.restore();}
function fire(){if(player.fireCd>0||gameOver)return;player.fireCd=player.weapon==1?.5:.09;if(player.weapon==1){if(player.missCd>0)return;player.missCd=1.8;player.weapon=1;addBullet(true)}else addBullet(false)}
function addBullet(big=false){bullets.push({x:player.x,z:player.z,dx:Math.sin(player.ang)*18,dz:Math.cos(player.ang)*18,life:1.4,big});}
function update(dt){if(!started||gameOver||extracted)return;
let turn=(keys['arrowright']||keys['d']?1:0)-(keys['arrowleft']||keys['a']?1:0);player.ang+=turn*dt*1.8;
let move=(keys['arrowup']||keys['w']?1:0)-(keys['arrowdown']||keys['s']?1:0);player.x+=Math.sin(player.ang)*move*dt*12;player.z+=Math.cos(player.ang)*move*dt*12;player.x=Math.max(-55,Math.min(55,player.x));player.z=Math.max(-58,Math.min(55,player.z));
player.fireCd-=dt;player.missCd-=dt;player.inv-=dt;player.energy=Math.min(100,player.energy+dt*12);if(keys[' ']||mouse.down)fire();
for(const b of bullets){b.x+=b.dx*dt;b.z+=b.dz*dt;b.life-=dt;if(b.life<0)b.dead=true;for(const e of enemies){if(!e.dead&&Math.hypot(e.x-b.x,e.z-b.z)<(b.big?3:2)){e.hp-=b.big?28:10;e.hit=.12;spawnEffects(e.x,e.z,'#d9c56a',b.big?12:5);b.dead=true;if(e.hp<=0){e.dead=true;score+=100;spawnEffects(e.x,e.z,'#dc6d42',18);if(Math.random()<.35)pickup.push({x:e.x,z:e.z,life:20})}}}}
for(const e of enemies){if(e.dead)continue;let dx=player.x-e.x,dz=player.z-e.z,d=Math.hypot(dx,dz);e.ang=Math.atan2(dx,dz);e.cd-=dt;if(d>9){e.x+=dx/d*dt*(e.type=='hunter'?4:2.8);e.z+=dz/d*dt*(e.type=='hunter'?4:2.8)}if(e.cd<0&&d<22){e.cd=1.2+Math.random();bullets.push({x:e.x,z:e.z,dx:dx/d*10,dz:dz/d*10,life:2,enemy:true})}e.hit=Math.max(0,e.hit-dt)}
for(const b of bullets){if(b.enemy&&Math.hypot(player.x-b.x,player.z-b.z)<2&&player.inv<=0){player.hp-=7;player.inv=.25;b.dead=true;spawnEffects(player.x,player.z,'#ea7f51',5)}}
bullets=bullets.filter(b=>!b.dead&&b.life>0);enemies=enemies.filter(e=>!e.dead||Math.random()<.995);
for(const p of pickup){p.life-=dt;if(Math.hypot(p.x-player.x,p.z-player.z)<3){player.hp=Math.min(100,player.hp+20);player.energy=100;p.dead=true;notice('SYSTEMS RESTORED')}}pickup=pickup.filter(p=>!p.dead);
for(const q of particles){q.x+=q.vx*dt;q.z+=q.vz*dt;q.vy-=10*dt;q.life-=dt}particles=particles.filter(p=>p.life>0);
if(player.hp<=0){gameOver=true;document.getElementById('notice').textContent='UNIT LOST';document.getElementById('notice').classList.add('show')}
if(enemies.length==0){score+=50;wave++;notice('WAVE '+wave+' // REINFORCEMENTS');for(let i=0;i<5+wave;i++)spawnEnemy(-20-Math.random()*25)}
document.getElementById('hp').style.width=Math.max(0,player.hp)+'%';document.getElementById('energy').style.width=player.energy+'%';document.getElementById('progress').style.width=Math.min(100,score/7)+'%';}
function render(){ctx.clearRect(0,0,W,H);drawGround();const objs=enemies.filter(e=>!e.dead).map(e=>({m:e,d:Math.hypot(e.x-player.x,e.z-player.z)})).sort((a,b)=>b.d-a.d);for(const o of objs)drawMech(o.m,true);drawMech(player,false);
for(const b of bullets){const p=project(b.x,1,b.z);if(p){ctx.fillStyle=b.enemy?'#e56a43':'#ebeb9b';ctx.beginPath();ctx.arc(p.x,p.y,b.big?p.s*2:Math.max(2,p.s*.8),0,7);ctx.fill()}}for(const p of particles){const q=project(p.x,p.life*3,p.z);if(q){ctx.fillStyle=p.color;ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillRect(q.x,q.y,q.s*1.5,q.s*1.5);ctx.globalAlpha=1}}drawWeapon();
// vignette
const g=ctx.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,H*.75);g.addColorStop(.55,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(10,15,13,.55)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
let last=performance.now();function loop(t){let dt=Math.min(.033,(t-last)/1000);last=t;update(dt);render();requestAnimationFrame(loop)}requestAnimationFrame(loop);
document.getElementById('startBtn').onclick=()=>{started=true;document.getElementById('start').style.display='none';notice('HOSTILES DETECTED')};
document.querySelectorAll('.weapon').forEach(w=>w.onclick=()=>{document.querySelectorAll('.weapon').forEach(a=>a.classList.remove('active'));w.classList.add('active');player.weapon=+w.dataset.i});
// touch
let stickId=null,sx=0,sy=0;const stick=document.getElementById('stick');stick.addEventListener('touchstart',e=>{stickId=e.changedTouches[0].identifier;let r=stick.getBoundingClientRect();sx=r.left+r.width/2;sy=r.top+r.height/2},{passive:false});stick.addEventListener('touchmove',e=>{for(const t of e.touches)if(t.identifier==stickId){let dx=t.clientX-sx,dy=t.clientY-sy;keys['w']=dy<-15;keys['s']=dy>15;keys['a']=dx<-15;keys['d']=dx>15}e.preventPreventDefault?.()},{passive:false});stick.addEventListener('touchend',()=>{keys.w=keys.s=keys.a=keys.d=false},{passive:true});document.getElementById('fireTouch').ontouchstart=e=>{e.preventDefault();mouse.down=true};document.getElementById('fireTouch').ontouchend=()=>mouse.down=false;document.getElementById('missileTouch').ontouchstart=()=>{player.weapon=1;fire()};
