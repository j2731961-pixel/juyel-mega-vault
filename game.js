
import * as THREE from
'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 35, 100);

const camera = new THREE.PerspectiveCamera(70, innerWidth/innerHeight, .1, 150);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff,0x557744,2));
const sun = new THREE.DirectionalLight(0xffffff,2);
sun.position.set(10,20,10);
scene.add(sun);

const ground = new THREE.Mesh(
 new THREE.PlaneGeometry(150,150),
 new THREE.MeshStandardMaterial({color:0x398345})
);
ground.rotation.x=-Math.PI/2;
scene.add(ground);

function tree(x,z){
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.2,.3,2),
 new THREE.MeshStandardMaterial({color:0x654321}));
 trunk.position.set(x,1,z);scene.add(trunk);
 const top=new THREE.Mesh(new THREE.ConeGeometry(1.5,4,7),
 new THREE.MeshStandardMaterial({color:0x176b32}));
 top.position.set(x,3.5,z);scene.add(top);
}
for(let i=0;i<65;i++){
 let x=(Math.random()-.5)*110,z=(Math.random()-.5)*110;
 if(Math.hypot(x,z)>12)tree(x,z);
}

function person(color){
 const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.BoxGeometry(.8,1.2,.5),
 new THREE.MeshStandardMaterial({color}));
 body.position.y=1.2;g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.35,12,10),
 new THREE.MeshStandardMaterial({color:0xffc58b}));
 head.position.y=2.05;g.add(head);
 return g;
}

const player=person(0x1688ff);
scene.add(player);
let hp=100,score=0,shots=[],bots=[];
for(let i=0;i<50;i++){
 const b=person(0xe84b35);
 const a=Math.random()*Math.PI*2,r=12+Math.random()*38;
 b.position.set(Math.cos(a)*r,0,Math.sin(a)*r);
 scene.add(b);
 bots.push(b);
}

let moveX=0,moveY=0,yaw=0;
let lastX=0,lastY=0;
const stick=document.getElementById('stick');
const dot=document.getElementById('dot');

stick.addEventListener('pointermove',e=>{
 if(!e.buttons)return;
 const r=stick.getBoundingClientRect();
 let x=e.clientX-r.left-50,y=e.clientY-r.top-50;
 const d=Math.hypot(x,y),m=Math.min(32,d);
 if(d>0){x=x/d*m;y=y/d*m;}
 dot.style.left=(32+x)+'px';dot.style.top=(32+y)+'px';
 moveX=x/32;moveY=y/32;
});
stick.addEventListener('pointerup',()=>{
 moveX=0;moveY=0;dot.style.left='30px';dot.style.top='30px';
});
stick.addEventListener('pointerdown',e=>stick.setPointerCapture(e.pointerId));

renderer.domElement.addEventListener('pointerdown',e=>{
 if(e.clientX<140 && e.clientY>innerHeight-160)return;
 lastX=e.clientX;lastY=e.clientY;
});
renderer.domElement.addEventListener('pointermove',e=>{
 if(e.buttons && lastX){
 yaw-=(e.clientX-lastX)*.006;
 lastX=e.clientX;lastY=e.clientY;
 }
});

document.getElementById('fire').onclick=()=>{
 const ball=new THREE.Mesh(
 new THREE.SphereGeometry(.22,10,10),
 new THREE.MeshBasicMaterial({color:0x00ffff})
 );
 ball.position.set(player.position.x,1.5,player.position.z);
 const dir=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 shots.push({mesh:ball,dir:dir});
 scene.add(ball);
};

document.getElementById('jump').onclick=()=>{
 if(player.position.y<.1)player.userData.jump=0.18;
};

let zone=48;
const ring=new THREE.Mesh(
 new THREE.TorusGeometry(zone,.18,8,100),
 new THREE.MeshBasicMaterial({color:0x00ffff})
);
ring.rotation.x=Math.PI/2;
ring.position.y=.15;
scene.add(ring);

const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04);

 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const side=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 player.position.addScaledVector(forward,-moveY*dt*9);
 player.position.addScaledVector(side,moveX*dt*9);
 player.rotation.y=yaw;

 if(player.userData.jump){
  player.position.y+=player.userData.jump;
  player.userData.jump-=.012;
  if(player.position.y<0)player.position.y=0;
 }

 for(let i=shots.length-1;i>=0;i--){
  const s=shots[i];
  s.mesh.position.addScaledVector(s.dir,dt*24);
  let hit=-1;
  bots.forEach((b,j)=>{
   if(b.visible && s.mesh.position.distanceTo(
    b.position.clone().add(new THREE.Vector3(0,1,0)))<1.2)hit=j;
  });
  if(hit>=0){
   bots[hit].visible=false;
   score++;
   document.getElementById('score').textContent=score;
   document.getElementById('left').textContent=50-score;
   scene.remove(s.mesh);shots.splice(i,1);
  }else if(s.mesh.position.length()>100){
   scene.remove(s.mesh);shots.splice(i,1);
  }
 }

 zone=Math.max(12,zone-dt*.12);
 ring.geometry.dispose();
 ring.geometry=new THREE.TorusGeometry(zone,.18,8,100);

 const target=new THREE.Vector3(
 player.position.x+Math.sin(yaw)*9,7,
 player.position.z+Math.cos(yaw)*9
 );
 camera.position.lerp(target,.08);
 camera.lookAt(player.position.x,1,player.position.z);

 if(Math.hypot(player.position.x,player.position.z)>zone){
  hp=Math.max(0,hp-dt*2);
  document.getElementById('hp').textContent=Math.floor(hp);
 }
 renderer.render(scene,camera);
}
animate();

addEventListener('resize',()=>{
 camera.aspect=innerWidth/innerHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
});
