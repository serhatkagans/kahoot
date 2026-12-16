// Kahoot sesleri: arka plan müzikleri dışında ses dosyası yoktur, notalar Web Audio ile üretilir. Sessize alma tercihi bu tarayıcıda saklanır.
import {base} from './client';
const key='kahoot-ses';
let ctx:AudioContext|undefined,mode:string|null=null,muted=false;
try{muted=localStorage.getItem(key)==='0';}catch{}
// Tarayıcı, kullanıcı sayfaya dokunmadan ses başlatmaz: bağlam askıdaysa nota atlanır (biriken notalar sonradan üst üste çalmasın).
function audio(){if(muted||typeof AudioContext==='undefined')return undefined;ctx??=new AudioContext();if(ctx.state!=='running'){void ctx.resume();return undefined;}return ctx;}
function note(f:number,at=0,dur=.18,vol=.1,type:OscillatorType='triangle'){const c=audio();if(!c)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+at;o.type=type;o.frequency.value=f;
g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(c.destination);o.start(t);o.stop(t+dur+.02);}
const seq=(fs:number[],step:number,dur?:number,vol?:number,type?:OscillatorType)=>fs.forEach((f,i)=>note(f,i*step,dur,vol,type));
export const sfx={join:()=>seq([660,880],.07,.12,.08),start:()=>seq([392,523,659,784],.09,.2),open:()=>seq([784,1047],.08,.15),correct:()=>seq([523,659,784,1047],.08,.25,.12),wrong:()=>seq([311,233],.16,.3,.1,'sawtooth'),reveal:()=>seq([784,988,1175],.1,.3),board:()=>seq([440,554,659],.08,.2),
// Podyum: üçüncü ve ikinci için birer nota, davul, sonra birinciyle fanfar (ekrandaki açılış süreleriyle aynı).
fanfare:()=>{note(523,.6,.3);note(659,2.2,.3);for(let t=3;t<4.15;t+=.07)note(180,t,.06,.06,'square');[523,523,523,659,784,659,784,1047].forEach((f,i)=>note(f,4.2+i*.14,.4,.13));}};
// Arka plan müziği (yalnız tahtada): bekleme salonunda lobi.mp3, soru sırasında soru.mp3 döngüde çalar;
// sorunun son 10 saniyesinde geri-sayim.mp3 çalar. O parçada gong 10.15. saniyede vurur: parça, gong süre bitiminde vuracak yerden başlatılır.
const tracks={lobby:{src:base+'/muzik/lobi.mp3',loop:true},think:{src:base+'/muzik/soru.mp3',loop:true},count:{src:base+'/muzik/geri-sayim.mp3',loop:false}};
type Track=keyof typeof tracks;
const GONG=10.15,players:Partial<Record<Track,HTMLAudioElement>>={};
let retry:(()=>void)|undefined,countStart=0;
const player=(m:Track)=>players[m]??=Object.assign(new Audio(tracks[m].src),{loop:tracks[m].loop,volume:.5});
function stopRetry(){if(retry){removeEventListener('pointerdown',retry);removeEventListener('keydown',retry);retry=undefined;}}
// Tarayıcı dokunmadan çalmaya izin vermezse ilk tıklamada yeniden denenir.
function playTrack(){const m=mode as Track|null;if(muted||!m||typeof Audio==='undefined')return;const a=player(m);
if(m==='count'){const at=(performance.now()-countStart)/1000;if(at>=a.duration)return;a.currentTime=Math.max(0,at);}
a.play().then(stopRetry,()=>{if(!retry){retry=()=>{stopRetry();playTrack();};addEventListener('pointerdown',retry);addEventListener('keydown',retry);}});}
// Gong çalıyorsa (süre doğal olarak bittiyse) o parça kesilmez, sonuna kadar çalar.
const ringing=()=>{const c=players.count;return !!c&&!c.paused&&c.currentTime>=GONG-.3;};
function stopTracks(){stopRetry();const keep=ringing();for(const [k,a] of Object.entries(players)){if(keep&&k==='count')continue;a.pause();a.currentTime=0;}}
export function music(m:'lobby'|'think'|null){if(m===mode)return;mode=m;stopTracks();playTrack();}
// Son 10 saniye: kalan saniyeye göre geri sayım parçası, gong süre bitiminde vuracak şekilde başlatılır.
export function countdown(left:number){if(mode==='count')return;mode='count';countStart=performance.now()-(GONG-left)*1000;stopTracks();playTrack();}
// Soru erken kapandıysa (öğretmen bitirdi ya da herkes cevapladı) gong yine de vurur.
export function gong(){if(muted||typeof Audio==='undefined'||ringing())return;const a=player('count');a.currentTime=GONG;a.play().catch(()=>{});}
export const isMuted=()=>muted;
export function setMuted(v:boolean){muted=v;try{localStorage.setItem(key,v?'0':'1');}catch{}if(v){void ctx?.suspend();for(const a of Object.values(players))a.pause();}else{audio();playTrack();}}
