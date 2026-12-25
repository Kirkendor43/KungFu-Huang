'use strict';
const canvas=document.querySelector('#game'), ctx=canvas.getContext('2d'); ctx.imageSmoothingEnabled=false;
const W=480,H=270,FLOOR=224, keys=new Set(), sprites={};
const assetData={
  "jensen": "assets/sprites/jensen.png",
  "alice": "assets/sprites/alice.png",
  "lori": "assets/sprites/lori.png"
}, rects={"jensen": [[48, 140, 281, 497], [385, 140, 257, 497], [701, 141, 243, 496], [1005, 147, 369, 490], [1423, 140, 347, 497], [1791, 148, 333, 489]], "alice": [[51, 146, 275, 488], [399, 145, 243, 488], [709, 145, 235, 488], [1012, 150, 353, 484], [1404, 143, 358, 491], [1793, 152, 324, 483]], "lori": [[40, 136, 295, 511], [385, 138, 257, 508], [693, 138, 256, 509], [1000, 144, 369, 503], [1423, 139, 346, 508], [1781, 145, 344, 502]]};
let credits=0; let mode='title',stage=0,score=0,player,enemies=[],spawned=0,nextSpawn=0,cleared=0,transition=0,shake=0,time=0,sound=true,audio=null,particles=[],camera=0,stageAge=0,pausedFrom='play';
const levels=[{name:'LANTERN STREET',count:5,hp:38,speed:30,colors:['#30223e','#56324d','#d28060']},{name:'NEON ROOFTOP',count:7,hp:46,speed:37,colors:['#171f42','#29496b','#4bc7bb']},{name:'JADE COURT',count:1,boss:true,hp:220,speed:33,colors:['#21392e','#39584c','#ddbd72']}];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
for(const [name,src] of Object.entries(assetData)){const im=new Image();im.src=src;sprites[name]=im;}
// Original 1980s-inspired chiptune score synthesized offline with Web Audio.
const tunes={
 title:{bpm:112,roots:[45,41,48,43],quality:[0,0,1,1],lead:[69,0,72,76,74,72,0,67,65,0,69,72,71,69,0,65,67,0,72,76,79,76,0,72,71,0,74,77,76,74,72,0]},
 street:{bpm:132,roots:[45,43,41,40],quality:[0,1,1,1],lead:[69,69,72,0,76,72,69,67,67,0,71,74,76,74,71,0,65,65,69,0,72,69,65,64,64,0,68,71,74,71,68,0]},
 roof:{bpm:144,roots:[50,46,48,45],quality:[0,1,1,1],lead:[74,77,81,0,79,77,74,72,70,74,77,0,79,77,74,70,72,76,79,0,84,79,76,72,76,0,73,69,73,76,79,0]},
 boss:{bpm:168,roots:[40,41,38,35],quality:[0,1,0,1],lead:[64,67,71,67,76,71,67,64,65,69,72,69,77,72,69,65,62,65,69,65,74,69,65,62,59,63,66,69,71,69,66,63]},
 win:{bpm:110,roots:[48,53,55,48],quality:[1,1,1,1],lead:[72,0,76,79,84,0,79,0,77,0,81,84,89,0,84,0,79,0,83,86,91,0,86,0,84,0,79,76,72,0,0,0]},
 over:{bpm:88,roots:[45,41,43,45],quality:[0,1,1,0],lead:[76,0,72,0,69,0,0,0,72,0,69,0,65,0,0,0,71,0,67,0,62,0,0,0,69,0,64,0,57,0,0,0]}
};
let musicBus=null,musicTrack=null,musicStep=0,nextMusicTime=0,noiseBuffer=null;
function unlockAudio(){if(!sound)return;try{if(!audio){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio=new AC();}if(audio.state!=='running')audio.resume().catch(()=>{});}catch(e){}}
function stopMusic(){if(musicBus){try{musicBus.disconnect();}catch(e){}musicBus=null;}musicTrack=null;musicStep=0;}
function midi(n){return 440*Math.pow(2,(n-69)/12);}
function pulse(hz,at,duration,volume,wave,bus,slide=0){if(!audio||!bus)return;const o=audio.createOscillator(),g=audio.createGain();o.type=wave;o.frequency.setValueAtTime(hz,at);if(slide)o.frequency.exponentialRampToValueAtTime(slide,at+duration*.7);g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(volume,at+.006);g.gain.exponentialRampToValueAtTime(.0001,at+duration);o.connect(g);g.connect(bus);o.start(at);o.stop(at+duration+.01);}
function drum(at,vol,duration,bus){if(!noiseBuffer){noiseBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.12),audio.sampleRate);const b=noiseBuffer.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1;}const n=audio.createBufferSource(),g=audio.createGain(),f=audio.createBiquadFilter();n.buffer=noiseBuffer;f.type='highpass';f.frequency.value=1800;g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.0001,at+duration);n.connect(f);f.connect(g);g.connect(bus);n.start(at);n.stop(at+duration);}
function theme(){if(mode==='paused')return null;if(mode==='title')return 'title';if(mode==='win')return 'win';if(mode==='over')return 'over';return stage===2?'boss':stage===1?'roof':'street';}
function updateMusic(){if(!sound||!audio||audio.state!=='running'){if(musicBus)stopMusic();return;}const desired=theme();if(!desired){if(musicBus)stopMusic();return;}if(desired!==musicTrack){stopMusic();musicTrack=desired;musicBus=audio.createGain();musicBus.gain.value=.52;musicBus.connect(audio.destination);nextMusicTime=audio.currentTime+.025;}
 const tune=tunes[musicTrack],stepTime=60/tune.bpm/4;if(nextMusicTime<audio.currentTime-.05)nextMusicTime=audio.currentTime+.02;
 while(nextMusicTime<audio.currentTime+.10){let i=musicStep%32,bar=Math.floor(i/8),beat=i%8,root=tune.roots[bar],third=tune.quality[bar]?4:3,lead=tune.lead[i],t=nextMusicTime;
 if(lead)pulse(midi(lead),t,stepTime*.82,.085,'square',musicBus);
 if(beat%2===0){let bass=[root,root+12,root+7,root+12][beat/2];pulse(midi(bass-12),t,stepTime*1.75,.14,'triangle',musicBus);}
 let chord=[root+12,root+12+third,root+19,root+12+third][beat%4];if(musicTrack!=='over'||beat%2===0)pulse(midi(chord),t,stepTime*.52,.035,'square',musicBus);
 if(beat===0||beat===4)pulse(105,t,.085,.10,'sine',musicBus,42);if(beat===2||beat===6)drum(t,.09,.055,musicBus);else if(beat%2===1&&musicTrack!=='over')drum(t,.022,.024,musicBus);
 musicStep++;nextMusicTime+=stepTime;
 }}
function tone(freq,duration=.075,vol=.035){if(!sound||!audio||audio.state!=='running')return;try{pulse(freq,audio.currentTime+.005,duration,vol,'square',audio.destination);}catch(e){}}
function newGame(){score=0;stage=0;player={x:97,y:FLOOR,vy:0,hp:100,max:100,face:1,attack:null,guard:false,hit:0,walk:0,kind:'jensen'};startStage();}
function startStage(){enemies=[];spawned=0;cleared=0;nextSpawn=.9;stageAge=0;camera=0;particles=[];player.x=97;player.y=FLOOR;player.vy=0;player.attack=null;player.hit=0;player.guard=false;player.face=1;player.hp=Math.min(100,player.hp+(stage?25:0));mode='intro';transition=1.55;tone(440,.13);}
function control(key){unlockAudio();key=key.length===1?key.toLowerCase():key;if(mode==='title'||mode==='over'||mode==='win'){if(key==='5'){credits=Math.min(9,credits+1);tone(720,.1);return;}if(key==='Enter'||key===' '){if(!credits){credits=1;tone(720,.1);return;}credits--;newGame();}return;}if(mode==='paused'){mode=pausedFrom;return;}if(mode!=='play')return;keys.add(key);if(key==='ArrowUp'&&player.y>=FLOOR-.5){player.vy=-235;tone(370,.06);}if((key==='z'||key==='x')&&!player.attack){player.attack={type:key==='z'?'punch':'kick',left:key==='z'?.25:.39,used:false};tone(key==='z'?160:115,.06);}}
function pause(){if(mode==='play'||mode==='intro'){pausedFrom=mode;mode='paused';keys.clear();}else if(mode==='paused')mode=pausedFrom;}
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','z','x','c','Z','X','C','5','Enter','Escape','p','P'].includes(e.key)){e.preventDefault();if(e.key==='Escape'||e.key.toLowerCase()==='p'){if(!e.repeat)pause();return;}if(!e.repeat)control(e.key);}});window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));window.addEventListener('blur',()=>{keys.clear();if(mode==='play'||mode==='intro')pause();});
document.querySelectorAll('[data-key]').forEach(b=>{let k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('down');control(k);};const release=()=>{keys.delete(k);b.classList.remove('down');};b.onpointerup=release;b.onpointercancel=release;b.onlostpointercapture=release;});
const coinBtn=document.querySelector('#coin');coinBtn.onclick=()=>control('Enter');document.querySelector('#pause').onclick=pause;document.querySelector('#sound').onclick=e=>{sound=!sound;e.target.textContent=sound?'SOUND ON':'SOUND OFF';if(sound)unlockAudio();else stopMusic();};canvas.onpointerdown=()=>{if(mode!=='play'&&mode!=='intro')control('Enter');};
function spawn(){let l=levels[stage],boss=!!l.boss,side=boss?1:(spawned%3===2?-1:1);enemies.push({kind:boss?'lori':'alice',boss,x:side>0?448:28,y:FLOOR,hp:l.hp,max:l.hp,face:-side,attack:null,hit:0,walk:0,wait:boss?.8:1.1,guard:false,dead:0});spawned++;}
function impact(x,y,color){for(let i=0;i<9;i++)particles.push({x,y,vx:(Math.random()-.5)*145,vy:-Math.random()*85-10,t:.18+Math.random()*.2,color});shake=3;}
function damage(target,amount,from){if(target.hit>0||target.dead)return false;if(target.guard){amount=Math.ceil(amount*.25);impact(target.x,target.y-35,'#62e2d8');tone(260);}else{impact(target.x,target.y-37,'#ffd45e');tone(75,.09);}target.hp=Math.max(0,target.hp-amount);target.hit=.32;target.x=clamp(target.x+Math.sign(target.x-from.x)*9,14,W-14);if(target.hp===0&&target!==player){target.dead=.3;score+=target.boss?1500:150;cleared++;}return true;}
function update(dt){time+=dt;shake=Math.max(0,shake-dt*28);for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=220*dt;p.t-=dt;}particles=particles.filter(p=>p.t>0);
 if(mode==='intro'){transition-=dt;if(transition<=0)mode='play';return;}
 if(mode==='clear'){transition-=dt;if(transition<=0){stage++;if(stage>=levels.length){mode='win';tone(660,.25);}else startStage();}return;}
 if(mode!=='play')return;
 stageAge+=dt;let l=levels[stage];nextSpawn-=dt;if(spawned<l.count&&nextSpawn<=0&&enemies.filter(e=>!e.dead).length<(l.boss?1:2)){spawn();nextSpawn=l.boss?99:2.3;}
 let p=player;p.hit=Math.max(0,p.hit-dt);p.guard=keys.has('c')&&!p.attack;let dir=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0);
 if(!p.attack&&!p.guard&&dir){p.face=dir;p.x=clamp(p.x+dir*104*dt,17,W-17);p.walk+=dt*9;camera+=dir*dt*11;}else p.walk=0;
 p.vy+=620*dt;p.y=Math.min(FLOOR,p.y+p.vy*dt);if(p.y===FLOOR)p.vy=0;
 if(p.attack){let a=p.attack;a.left-=dt;if(!a.used&&a.left<(a.type==='kick'?.29:.18)){a.used=true;for(const e of enemies){let dx=(e.x-p.x)*p.face;if(dx>-8&&dx<(a.type==='kick'?62:46)&&Math.abs(e.y-p.y)<45)damage(e,a.type==='kick'?30:21,p);}}if(a.left<=0)p.attack=null;}
 for(const e of enemies){if(e.dead){e.dead-=dt;if(e.dead<=0)e.remove=true;continue;}e.hit=Math.max(0,e.hit-dt);e.wait-=dt;let dx=p.x-e.x,d=Math.abs(dx);e.face=dx<0?-1:1;e.guard=e.boss&&e.wait>.22&&e.wait<.53&&!e.attack&&d<63;
 if(e.attack){let a=e.attack;a.left-=dt;if(!a.used&&a.left<.22){a.used=true;if(Math.abs(p.x-e.x)<(a.type==='kick'?59:46)&&Math.abs(p.y-e.y)<37)damage(p,e.boss?17:9,e);}if(a.left<=0){e.attack=null;e.wait=e.boss?.65:1.05;}}else if(!e.hit&&!e.guard){if(d>36){e.x+=Math.sign(dx)*l.speed*dt;e.walk+=dt*8;}else if(e.wait<=0){e.attack={type:e.boss&&Math.random()<.55?'kick':'punch',left:.42,used:false};e.walk=0;}}
 }
 enemies=enemies.filter(e=>!e.remove);
 if(p.hp<=0){mode='over';keys.clear();tone(60,.35);}else if(cleared===l.count&&enemies.length===0){score+=stage===2?500:250;mode='clear';transition=1.6;keys.clear();tone(590,.16);}
}
function fill(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function txt(s,x,y,size=10,color='#fff1d5',align='left'){ctx.fillStyle=color;ctx.font='bold '+size+'px monospace';ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(s,x,y);}
function background(){let l=levels[Math.min(stage,2)], [a,b,c]=l.colors;fill(a,0,0,W,H);fill(b,0,95,W,129);fill(c,0,130,W,4);
 if(stage===0){for(let i=0;i<6;i++){let x=i*94-15;fill('#201a2b',x,62,64,160);fill('#6c434b',x+5,86,54,130);fill('#e5a55c',x+11,104,16,49);fill('#503342',x+16,104,2,49);fill('#503342',x+11,121,16,3);fill('#34253a',x-6,75,78,8);fill('#e17050',x+45,98,13,23);fill('#fbbe6e',x+48,101,7,17);}}
 else if(stage===1){for(let i=0;i<13;i++){let x=i*43-9;let h=34+(i*23%66);fill('#111a34',x,145-h,34,h);for(let j=0;j<4;j++)fill(i%2?'#4984a1':'#b88388',x+6+(j%2)*12,150-h+Math.floor(j/2)*11,5,5);}fill('#171c35',0,155,W,52);for(let i=0;i<9;i++){fill('#47657a',i*58,157,3,51);fill('#47657a',i*58,173,58,2);}fill('#28405a',0,211,W,13);}
 else{for(let i=0;i<5;i++){let x=i*117;fill('#243b31',x+5,49,13,170);fill('#bfa56e',x+5,57,13,5);fill('#bfa56e',x+5,197,13,5);fill('#60796a',x+24,82,78,112);fill('#344e42',x+30,88,66,100);for(let j=0;j<4;j++){fill('#597568',x+34+j*15,90,2,96);}fill('#bfa56e',x+28,126,70,3);}fill('#172b24',0,51,W,9);fill('#a88b5a',0,65,W,3);}
 fill('#1a1729',0,FLOOR,W,H-FLOOR);fill(c,0,FLOOR,W,3);fill('#424050',0,228,W,2);for(let i=-1;i<13;i++){let x=i*44-(camera%44);fill('#332e43',x,232,2,38);fill('#241f31',x+22,250,24,2);} }
function frameFor(e){if(e.attack)return e.attack.type==='kick'?4:3;if(e.guard)return 5;if(e.walk)return 1+Math.floor(e.walk)%2;return 0;}
function drawSprite(e){let im=sprites[e.kind];if(!im.complete||!im.naturalWidth)return;let f=frameFor(e),r=rects[e.kind][f],h=e.boss?92:77,w=r[2]/r[3]*h;let foot=e.y;if(e.dead)ctx.globalAlpha=Math.max(.1,e.dead/.3);if(e.hit>0&&Math.floor(e.hit*24)%2)ctx.globalAlpha=.45;fill('#100f1a',e.x-15,FLOOR-2,30,3);ctx.save();ctx.translate(Math.round(e.x),Math.round(foot));ctx.scale(e.face,1);ctx.drawImage(im,...r,Math.round(-w*.45),-h,Math.round(w),h);ctx.restore();ctx.globalAlpha=1;if(e!==player&&!e.dead){fill('#291b2c',e.x-17,foot-h-8,34,3);fill(e.boss?'#f6cd75':'#d76a73',e.x-17,foot-h-8,34*e.hp/e.max,3);}}
function bar(x,y,w,value,max,color){fill('#181522',x,y,w,8);fill('#5a4b63',x,y,w,1);fill(color,x+1,y+1,Math.max(0,(w-2)*value/max),6);}
function panel(title,sub,foot){fill('rgba(10,9,18,.86)',31,55,418,153);fill('#dcb65f',31,55,418,2);fill('#dcb65f',31,206,418,2);txt(title,240,75,24,'#ffd06b','center');txt(sub,240,112,11,'#f2e7d5','center');txt(foot,240,169,10,'#78e1c9','center');}
function render(){ctx.save();if(shake>0)ctx.translate(Math.round((Math.random()-.5)*shake),0);background();if(player&&mode!=='title'){drawSprite(player);for(const e of enemies)drawSprite(e);for(const p of particles)fill(p.color,p.x,p.y,3,3);
 fill('#171322',0,0,W,41);txt('JENSEN',9,5,10);bar(9,18,132,player.hp,100,'#68d5a0');txt('STAGE '+(stage+1)+' / 3',240,5,10,'#ffd377','center');txt(levels[Math.min(stage,2)].name,240,21,10,'#e9e2ce','center');txt('SCORE '+String(score).padStart(6,'0'),471,5,10,'#ffd377','right');txt('LEFT '+Math.max(0,levels[Math.min(stage,2)].count-cleared),471,21,10,'#e9e2ce','right');
 if(stage===2&&enemies.length){txt('LORI · BOSS',240,43,9,'#f4d78b','center');bar(173,54,134,enemies[0].hp,enemies[0].max,'#c99a4c');}
 for(const e of enemies){if(!e.boss&&!e.dead)txt('ALICE',e.x,e.y-94,8,'#fa9b99','center');}}
 if(mode==='title'){
 fill('#0c1020',0,0,W,H);
 // Pixel-art arcade marquee and glowing horizon, composed from original game art.
 for(let i=0;i<8;i++){let yy=125+i*11;fill(i%2?'#1d1830':'#241a33',0,yy,W,10);}
 for(let i=0;i<9;i++){let x=i*63-15;fill('#2b2038',x,138,35,78);fill('#48304c',x+4,145,27,2);}
 fill('#15121e',0,216,W,54);fill('#bc814c',0,216,W,3);
 fill('#613e37',9,12,462,105);fill('#150f22',11,14,458,101);
 fill('#e1ab56',12,15,456,2);fill('#e1ab56',12,111,456,2);
 txt('KUNGFU',242,19,37,'#6b2a31','center');txt('KUNGFU',240,16,37,'#ffc45e','center');
 txt('HUANG',242,54,40,'#6b2a31','center');txt('HUANG',240,51,40,'#ef6549','center');
 txt('THE LAST FIST OF SILLICON',240,95,12,'#ffdf96','center');
 let a={kind:'jensen',x:240,y:213,face:1,hit:0},b={kind:'alice',x:105,y:213,face:1,hit:0},c={kind:'lori',x:375,y:213,face:-1,hit:0};
 drawSprite(b);drawSprite(c);drawSprite(a);
 txt('ALICE',105,223,9,'#f19d93','center');txt('JENSEN',240,223,9,'#ffd58a','center');txt('LORI',375,223,9,'#a3dfae','center');
 if(Math.sin(time*5)>-.35)txt(credits?'PRESS START':'INSERT COIN',240,237,14,'#ffe49b','center');
 txt('CREDITS '+String(credits).padStart(2,'0'),12,255,9,'#d5bf96');txt('1 PLAYER',468,255,9,'#d5bf96','right');
 txt(credits?'ENTER / TAP TO START':'5 / ENTER / TAP',240,255,8,'#97cabc','center');
}
 if(mode==='intro')panel('STAGE '+(stage+1),levels[stage].name,stage===2?'FINAL BOSS · LORI':'DEFEAT THE ALICE FIGHTERS');if(mode==='clear')panel('STAGE CLEAR','SCORE '+score,'GET READY');if(mode==='over')panel('GAME OVER','FINAL SCORE '+score,credits?'PRESS START TO RETRY':'INSERT COIN TO RETRY');if(mode==='win')panel('DOJO CLEARED!','FINAL SCORE '+score,credits?'PRESS START TO PLAY AGAIN':'INSERT COIN TO PLAY AGAIN');if(mode==='paused')panel('PAUSED','TAKE A BREATHER','PRESS P OR TAP TO RESUME');ctx.restore();}
let last=performance.now();function loop(now){const menu=mode==='title'||mode==='win'||mode==='over';coinBtn.hidden=!menu;coinBtn.textContent=credits?'START':'INSERT COIN';let dt=Math.min(.034,Math.max(0,(now-last)/1000));last=now;update(dt);updateMusic();render();requestAnimationFrame(loop);}requestAnimationFrame(loop);
