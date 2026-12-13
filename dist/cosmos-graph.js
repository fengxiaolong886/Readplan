import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const CYAN='#69deff',PURPLE='#aa91ff',GOLD='#ffd38c';
const clamp=THREE.MathUtils.clamp;
const ROOT_POS=[0,-.4,8];
const GROUP_POS={g1:[-9,3.4,0],g2:[-1,4.4,-12],g3:[9,-.8,-3.5]};
const vScratch=new THREE.Vector3();

export class BookGraph{
  constructor(container,labelContainer,onSelect,onEdgeSelect){
    this.container=container;this.labelContainer=labelContainer;this.onSelect=onSelect;this.onEdgeSelect=onEdgeSelect;
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.mobileLayout=container.clientWidth<560;this.nodes=[];this.edges=[];
    this.selected='root';this.flat=false;this.targetCamera=null;this.frame=0;this.ready=false;
    this.ownedGeometry=[];this.ownedMaterials=[];this.environmentResources=[];
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#040811');
    this.scene.fog=new THREE.FogExp2('#040811',.008);
    this.camera=new THREE.PerspectiveCamera(48,1,.1,260);
    this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.14;
    this.renderer.domElement.setAttribute('aria-label','立体书籍思路空间：拖动环绕，滚轮穿行，点击晶体节点聚焦');
    container.prepend(this.renderer.domElement);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);
    this.controls.enableDamping=true;this.controls.dampingFactor=.075;
    this.controls.minDistance=6;this.controls.maxDistance=70;this.controls.maxPolarAngle=Math.PI*.9;
    this.controls.autoRotate=false;this.controls.autoRotateSpeed=.3;
    this.controls.addEventListener('start',()=>{this.targetCamera=null;this.setCruise(false);});
    this.scene.add(new THREE.HemisphereLight(0x99d9ff,0x071329,2));
    const key=new THREE.DirectionalLight(0x9ee9ff,5);key.position.set(5,10,12);this.scene.add(key);
    const rim=new THREE.DirectionalLight(0xa68aff,4);rim.position.set(-12,-3,-9);this.scene.add(rim);
    this.root=new THREE.Group();this.scene.add(this.root);
    this.makeEnvironment();
    this.composer=new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene,this.camera));
    this.bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.59,.48,1.05);
    this.composer.addPass(this.bloom);this.composer.addPass(new OutputPass());
    this.ray=new THREE.Raycaster();this.pointer=new THREE.Vector2();this.pointerDown=null;
    this.renderer.domElement.addEventListener('pointerdown',e=>{this.pointerDown=[e.clientX,e.clientY];});
    this.renderer.domElement.addEventListener('pointerup',e=>{
      if(!this.pointerDown||Math.hypot(e.clientX-this.pointerDown[0],e.clientY-this.pointerDown[1])>5)return;
      const hit=this.pick(e);
      if(hit)this.onSelect(hit.id);
      else if(this.onEdgeSelect){
        const line=this.ray.intersectObjects(this.edges.map(edge=>edge.line),false)[0]?.object;
        if(line)this.onEdgeSelect(this.edges.find(edge=>edge.line===line).id);
      }
    });
    this.renderer.domElement.addEventListener('pointermove',e=>{this.renderer.domElement.style.cursor=this.pick(e)?'pointer':'grab';});
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(container);
    this.timer=new THREE.Timer();this.timer.connect(document);
    this.reset(true);this.renderer.setAnimationLoop(()=>this.render());
  }
  geometry(g){this.ownedGeometry.push(g);return g;}
  material(m){this.ownedMaterials.push(m);return m;}
  makeEnvironment(){
    let seed=3719;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
    const positions=[],colors=[];
    for(let i=0;i<1700;i++){
      const r=30+random()*95,theta=random()*Math.PI*2,phi=Math.acos(2*random()-1);
      positions.push(r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi)*.7,r*Math.sin(phi)*Math.sin(theta));
      const c=new THREE.Color(i%7===0?0x7d8cce:0x718fa5).multiplyScalar(.5+random()*.8);colors.push(c.r,c.g,c.b);
    }
    const starsGeo=new THREE.BufferGeometry();starsGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));starsGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const starsMat=new THREE.PointsMaterial({size:.065,vertexColors:true,transparent:true,opacity:.8,depthWrite:false});
    this.stars=new THREE.Points(starsGeo,starsMat);this.scene.add(this.stars);this.environmentResources.push(starsGeo,starsMat);
    const grid=new THREE.GridHelper(140,70,0x12445b,0x0a2234);grid.position.set(0,-9,-20);grid.material.transparent=true;grid.material.opacity=.22;this.scene.add(grid);this.environmentResources.push(grid.geometry,grid.material);
    const geo=new THREE.BufferGeometry();const points=[];
    for(let i=0;i<=160;i++){const t=i/160*Math.PI*2;points.push(new THREE.Vector3(Math.cos(t)*21,-5+Math.sin(t)*.8,-9+Math.sin(t)*16));}
    geo.setFromPoints(points);const mat=new THREE.LineDashedMaterial({color:0x21485e,transparent:true,opacity:.5,dashSize:.09,gapSize:.15});
    const orbit=new THREE.Line(geo,mat);orbit.computeLineDistances();this.scene.add(orbit);this.environmentResources.push(geo,mat);
    const glowCanvas=document.createElement('canvas');glowCanvas.width=128;glowCanvas.height=128;const ctx=glowCanvas.getContext('2d');
    const gradient=ctx.createRadialGradient(64,64,0,64,64,64);gradient.addColorStop(0,'rgba(255,255,255,0.24)');gradient.addColorStop(.35,'rgba(255,255,255,0.06)');gradient.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
    const texture=new THREE.CanvasTexture(glowCanvas);this.environmentResources.push(texture);
    for(const [color,pos,size] of [[0x144c70,[-13,5,-24],55],[0x332764,[18,-2,-35],65]]){
      const m=new THREE.SpriteMaterial({map:texture,color,transparent:true,opacity:.45,depthWrite:false,blending:THREE.AdditiveBlending});const sprite=new THREE.Sprite(m);sprite.position.fromArray(pos);sprite.scale.set(size,size,1);this.scene.add(sprite);this.environmentResources.push(m);
    }
  }
  positionFor(node,index){
    if(this.spec.spatial)return node.pos;
    const kind=this.spec.nodes.length;
    if(kind===14){
      if(node.id==='root')return ROOT_POS;
      if(GROUP_POS[node.id])return GROUP_POS[node.id];
      const number=Number(node.id.slice(2));const group=number<=3?'g1':number<=6?'g2':'g3';
      const k=number<=3?number-1:number<=6?number-4:number-7;
      const base=GROUP_POS[group];const offsets=[[-3,-2.3,2.6],[2,-3.4,1.8],[-.5,3.4,-2.7],[3.4,2.8,-3.5]][k];
      return[base[0]+offsets[0],base[1]+offsets[1],base[2]+offsets[2]];
    }
    if(kind===10){
      const angle=index*.72-1.9;const radius=6.6;
      return[Math.cos(angle)*radius,Math.sin(angle)*3.5,7-index*2.05];
    }
    return[[-7,2.1,5],[-1.9,.4,.5],[4.8,1.5,-5],[-5.8,-3,-2],[.5,3,-10],[7,-1.8,-11]][index];
  }
  setSpec(spec,selected){
    this.readingFocus=null;
    this.spec=spec;this.mobileLayout=this.container.clientWidth<560;this.container.dataset.compact=String(this.mobileLayout);
    for(const g of this.ownedGeometry)g.dispose();for(const m of this.ownedMaterials)m.dispose();
    this.ownedGeometry=[];this.ownedMaterials=[];this.root.clear();this.labelContainer.replaceChildren();this.nodes=[];this.edges=[];
    this.leaders=document.createElementNS('http://www.w3.org/2000/svg','svg');this.leaders.classList.add('label-tethers');this.leaders.setAttribute('aria-hidden','true');this.labelContainer.append(this.leaders);
    const crystal=this.geometry(new THREE.OctahedronGeometry(1,0));const poly=this.geometry(new THREE.IcosahedronGeometry(1,1));
    const coreGeo=this.geometry(new THREE.IcosahedronGeometry(1,3));
    spec.nodes.forEach((node,index)=>{
      const inferred=node.kind==='group'||node.kind==='inference';const color=inferred?PURPLE:node.id==='a4'?GOLD:CYAN;
      const size=node.kind==='root'?.84:node.kind==='group'?.50:node.kind==='chapter'?.33:.47;
      const anchor=new THREE.Group();anchor.position.fromArray(this.positionFor(node,index));this.root.add(anchor);
      const material=this.material(new THREE.MeshStandardMaterial({color:node.kind==='root'?'#89e9ff':color,emissive:color,emissiveIntensity:node.kind==='root'?1.25:.26,roughness:.18,metalness:.75,transparent:false}));
      const mesh=new THREE.Mesh(node.kind==='root'?coreGeo:inferred?poly:crystal,material);mesh.scale.setScalar(size);mesh.userData=node;anchor.add(mesh);
      const hullMat=this.material(new THREE.MeshBasicMaterial({color,wireframe:true,transparent:true,opacity:.40,blending:THREE.AdditiveBlending,depthWrite:false}));
      const hull=new THREE.Mesh(poly,hullMat);hull.scale.setScalar(size*1.45);anchor.add(hull);
      const rings=[];const count=node.kind==='root'?3:inferred?2:1;
      for(let i=0;i<count;i++){
        const rg=this.geometry(new THREE.TorusGeometry(size*(1.85+i*.35),node.kind==='root'?.014:.009,6,80));
        const rm=this.material(new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(node.kind==='root'?1.7:1.05),transparent:true,opacity:node.kind==='root'?.75:.4,blending:THREE.AdditiveBlending,depthWrite:false}));
        const ring=new THREE.Mesh(rg,rm);ring.rotation.set(.5+i*.8,index*.6+i,.2+i*.6);anchor.add(ring);rings.push(ring);
      }
      if(node.kind==='root'){
        const shellMat=this.material(new THREE.ShaderMaterial({uniforms:{tint:{value:new THREE.Color(CYAN)}},vertexShader:`varying vec3 n; varying vec3 viewDir; void main(){vec4 mv=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);viewDir=-mv.xyz;gl_Position=projectionMatrix*mv;}`,fragmentShader:`uniform vec3 tint; varying vec3 n; varying vec3 viewDir; void main(){float rim=pow(1.-max(dot(normalize(n),normalize(viewDir)),0.),3.);gl_FragColor=vec4(tint*1.8,rim*.65);}`,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
        const shell=new THREE.Mesh(coreGeo,shellMat);shell.scale.setScalar(size*1.27);anchor.add(shell);
      }
      const el=document.createElement('button');el.className='graph-label kind-'+node.kind;el.dataset.node=node.id;
      el.setAttribute('aria-label',(node.label?node.label+'：':'')+node.title);el.title=node.title;
      const strong=document.createElement('strong');strong.textContent=node.title;const small=document.createElement('small');small.textContent=node.label||'';
      el.append(small,strong);el.addEventListener('click',()=>this.onSelect(node.id));this.labelContainer.append(el);
      const tether=document.createElementNS('http://www.w3.org/2000/svg','line');this.leaders.append(tether);
      this.nodes.push({...node,index,anchor,mesh,hull,rings,el,tether,size,color,projected:new THREE.Vector3(),phase:index*.7});
    });
    const find=id=>this.nodes.find(n=>n.id===id);
    spec.edges.forEach((edge,index)=>{
      const a=find(edge.from),b=find(edge.to);const from=a.anchor.position.clone(),to=b.anchor.position.clone();
      const offset=(index%2?1:-1)*1.2;
      const c1=from.clone().lerp(to,.32).add(new THREE.Vector3(0,1.1,offset));const c2=from.clone().lerp(to,.70).add(new THREE.Vector3(0,-.65,offset));
      const curve=new THREE.CubicBezierCurve3(from,c1,c2,to);const geo=this.geometry(new THREE.BufferGeometry().setFromPoints(curve.getPoints(64)));
      const color=edge.verified?CYAN:PURPLE;
      const material=this.material(edge.verified?new THREE.LineBasicMaterial({color,transparent:true,opacity:.5}):new THREE.LineDashedMaterial({color,transparent:true,opacity:.42,dashSize:.12,gapSize:.09}));
      const line=new THREE.Line(geo,material);if(!edge.verified)line.computeLineDistances();this.root.add(line);
      const signalMaterial=this.material(new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(2.4),transparent:true,opacity:.85}));
      const signal=new THREE.Mesh(this.geometry(new THREE.SphereGeometry(.055,8,6)),signalMaterial);this.root.add(signal);
      this.edges.push({...edge,line,curve,signal,index});
    });
    this.select(selected||spec.nodes[0].id,false);this.ready=true;
    document.querySelector('#graph-loading').hidden=true;this.container.dataset.rendered='true';this.container.dataset.dimension='spatial';
    this.resize();
  }
  pick(event){
    const r=this.container.getBoundingClientRect();this.pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);
    this.ray.setFromCamera(this.pointer,this.camera);return this.ray.intersectObjects(this.nodes.map(n=>n.mesh),false)[0]?.object.userData;
  }
  select(id,move=true){
    this.selected=id;const connected=new Set([id]);for(const e of this.edges)if(e.from===id||e.to===id){connected.add(e.from);connected.add(e.to);}
    for(const n of this.nodes){const active=n.id===id,near=connected.has(n.id),rootSelected=id==='root'||id==='c1-root';n.el.classList.toggle('selected',active);n.el.classList.toggle('dimmed',!near&&!rootSelected);n.el.setAttribute('aria-pressed',String(active));n.mesh.material.emissiveIntensity=active?1.3:near?.6:.24;n.hull.material.opacity=active?.65:.25;n.rings.forEach(r=>r.material.opacity=active?.9:near?.55:.22);n.mesh.scale.setScalar(n.size*(active?1.12:1));}
    for(const e of this.edges){const active=e.from===id||e.to===id;e.line.material.opacity=active?.95:.23;e.signal.material.opacity=active?1:.36;}
    const node=this.nodes.find(n=>n.id===id);const status=document.querySelector('#scene-focus');if(status&&node)status.textContent=node.title;
    if(move&&node)this.focus(id);
  }
  focus(id){
    const node=this.nodes.find(n=>n.id===id);if(!node)return;this.setCruise(false);
    const target=node.anchor.position.clone();const oldDirection=this.camera.position.clone().sub(this.controls.target).normalize();
    const distance=this.mobileLayout?16:node.kind==='root'?21:15;
    const position=target.clone().addScaledVector(oldDirection,distance);
    this.flyTo(position,target);
  }
  setReadingFocus({nodeIds,edgeIndices}){
    if(!nodeIds.length||nodeIds.some(id=>!this.nodes.some(n=>n.id===id))||edgeIndices.some(i=>!Number.isInteger(i)||!this.edges[i]))return false;
    this.readingFocus={nodeIds:[...nodeIds],edgeIndices:[...edgeIndices]};
    const connected=new Set(nodeIds),edges=new Set(edgeIndices);
    for(const n of this.nodes){const active=connected.has(n.id);n.el.classList.toggle('dimmed',!active);n.mesh.material.emissiveIntensity=active?.9:.2;n.hull.material.opacity=active?.5:.15;}
    for(const e of this.edges){const active=edges.has(e.index);e.line.material.opacity=active?.95:.08;e.signal.material.opacity=active?.85:.08;}
    return true;
  }
  clearReadingFocus(){this.readingFocus=null;if(this.nodes.length)this.select(this.selected,false);}
  flyTo(position,target,immediate=false){
    if(immediate||this.reduced){this.camera.position.copy(position);this.controls.target.copy(target);this.controls.update();this.targetCamera=null;}
    else this.targetCamera={position,target};
  }
  reset(immediate=false){
    const aspect=this.container.clientWidth/Math.max(1,this.container.clientHeight);const distance=this.mobileLayout?Math.max(42,30/Math.max(.5,aspect)):Math.max(24,22/Math.max(.6,aspect));
    const target=new THREE.Vector3(0,.3,-3.5);const position=this.flat?new THREE.Vector3(0,.3,distance):new THREE.Vector3(6,6,distance);
    this.flyTo(position,target,immediate);
  }
  setFlat(value){
    this.flat=value;this.controls.enableRotate=!value;this.setCruise(false);this.reset();
    this.container.dataset.flat=String(value);
  }
  setCruise(value){this.controls.autoRotate=Boolean(value)&&!this.reduced&&!this.flat;document.querySelector('#cruise-button')?.setAttribute('aria-pressed',String(this.controls.autoRotate));}
  zoom(factor){this.targetCamera=null;const dir=vScratch.subVectors(this.camera.position,this.controls.target);const distance=clamp(dir.length()*factor,6,70);this.camera.position.copy(this.controls.target).add(dir.normalize().multiplyScalar(distance));this.controls.update();}
  resize(){
    const w=this.container.clientWidth,h=this.container.clientHeight;if(!w||!h)return;
    const compact=w<560,changedCompact=this.mobileLayout!==compact;this.mobileLayout=compact;this.container.dataset.compact=String(compact);
    this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);this.composer?.setSize(w,h);
    if(!this.lastWidth||Math.abs(this.lastWidth-w)>80||changedCompact){this.lastWidth=w;this.reset(true);}
  }
  render(){
    if(!this.container.clientWidth||!this.container.clientHeight)return;
    this.timer.update();const delta=Math.min(this.timer.getDelta(),.05),time=this.timer.getElapsed();this.frame++;
    if(this.targetCamera){const t=1-Math.exp(-delta*4.2);this.camera.position.lerp(this.targetCamera.position,t);this.controls.target.lerp(this.targetCamera.target,t);if(this.camera.position.distanceTo(this.targetCamera.position)<.025)this.targetCamera=null;}
    this.controls.update(delta);this.camera.updateMatrixWorld();
    if(!this.reduced){for(const n of this.nodes){n.mesh.rotation.y=time*.12+n.phase;n.hull.rotation.set(time*.045+n.phase,time*.08+n.phase,n.phase);n.rings.forEach((r,i)=>{r.rotation.z+=delta*.09*(i%2?-1:1);r.rotation.y+=delta*.04;});}for(const e of this.edges){e.curve.getPoint((time*.11+e.index*.23)%1,e.signal.position);}}
    const w=this.container.clientWidth,h=this.container.clientHeight;
    this.placeLabels(w,h);
    this.composer.render();
    if(this.frame%15===0){const el=document.querySelector('#space-distance');if(el)el.textContent=this.camera.position.distanceTo(this.controls.target).toFixed(1);}
  }
  placeLabels(w,h){
    const short=h<190;this.container.dataset.short=String(short);
    if(short){
      for(const n of this.nodes){
        const active=n.id===this.selected;n.el.style.visibility=active?'visible':'hidden';n.tether.style.visibility='hidden';
        if(active){n.el.style.transform='scale(1)';n.el.style.left=Math.max(8,(w-n.el.offsetWidth)/2)+'px';n.el.style.top=Math.max(6,(h-n.el.offsetHeight)/2)+'px';}
      }
      return;
    }
    const placed=[];const nodes=[...this.nodes].sort((a,b)=>this.labelPriority(b)-this.labelPriority(a));
    for(const n of nodes){
      const p=n.projected.copy(n.anchor.position).project(this.camera);const distance=this.camera.position.distanceTo(n.anchor.position);
      const scale=clamp(28/distance,.92,1.1),px=(p.x*.5+.5)*w,py=(-p.y*.5+.5)*h;
      const inReadingFocus=!this.readingFocus||this.readingFocus.nodeIds.includes(n.id);
      const visible=inReadingFocus&&p.z>-1&&p.z<1&&px>-30&&px<w+30&&py>20&&py<h-22;
      n.el.style.visibility=visible?'visible':'hidden';n.tether.style.visibility=visible?'visible':'hidden';if(!visible)continue;
      const width=n.el.offsetWidth*scale,height=n.el.offsetHeight*scale;
      const positions=[];
      const pad=this.mobileLayout?18:8;
      for(const dy of [0,-38,38,-76,76,-114,114,-152,152,-190,190])for(const side of [1,-1])positions.push({x:clamp(side===1?px+19:px-width-19,pad,w-width-pad),y:clamp(py-height/2+dy,30,h-height-37),score:Math.abs(dy)+(side===1?0:12)});
      if(this.spec.spatial){
        for(let y=35;y<h-height-37;y+=14)for(const x of [pad,Math.max(pad,(w-width)/2),Math.max(pad,w-width-pad)])positions.push({x,y,score:Math.hypot(x+width/2-px,y+height/2-py)+50});
      }
      positions.sort((a,b)=>a.score-b.score);
      const slot=this.nodes.indexOf(n);
      const best=this.spec.spatial&&this.mobileLayout?{x:slot%2===0?pad:w/2+6,y:35+Math.floor(slot/2)*(h-90)/Math.ceil(this.nodes.length/2)}:positions.find(pos=>placed.every(r=>pos.x+width+5<r.x||pos.x>r.x+r.width+5||pos.y+height+5<r.y||pos.y>r.y+r.height+5))||positions.at(-1);
      placed.push({...best,width,height});n.el.style.left=best.x+'px';n.el.style.top=best.y+'px';n.el.style.transform=`scale(${scale})`;n.el.style.zIndex=String(Math.round(200-distance));
      n.tether.setAttribute('x1',px);n.tether.setAttribute('y1',py);n.tether.setAttribute('x2',px<best.x?best.x:best.x+width);n.tether.setAttribute('y2',best.y+height/2);n.tether.classList.toggle('selected',n.id===this.selected);
    }
  }
  labelPriority(n){return n.id===this.selected?100:n.kind==='root'?80:n.kind==='group'?60:20;}
  dispose(){this.renderer.setAnimationLoop(null);this.resizeObserver.disconnect();this.controls.dispose();this.timer.dispose();for(const r of [...this.ownedGeometry,...this.ownedMaterials,...this.environmentResources])r.dispose();this.bloom.dispose();this.composer.dispose();this.renderer.dispose();}
}
