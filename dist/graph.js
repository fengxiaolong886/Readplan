import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class BookGraph {
  constructor(container, labelContainer, onSelect) {
    this.container=container;this.labelContainer=labelContainer;this.onSelect=onSelect;
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#ffffff');
    this.camera=new THREE.PerspectiveCamera(39,1,0.1,150);
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    this.renderer.setClearColor(0xffffff);
    this.renderer.domElement.setAttribute('aria-label','三维书籍图谱，亦可使用节点文字按钮访问');
    this.container.prepend(this.renderer.domElement);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);
    this.controls.enableDamping=true;this.controls.dampingFactor=.08;
    this.controls.enablePan=true;this.controls.minDistance=9;this.controls.maxDistance=45;
    this.controls.minPolarAngle=.15;this.controls.maxPolarAngle=Math.PI-.15;
    this.scene.add(new THREE.HemisphereLight(0xffffff,0xb7c7b9,2.5));
    const light=new THREE.DirectionalLight(0xffffff,4);light.position.set(-3,7,10);this.scene.add(light);
    const fill=new THREE.DirectionalLight(0xdfe8dc,2);fill.position.set(6,-2,3);this.scene.add(fill);
    this.root=new THREE.Group();this.scene.add(this.root);
    this.nodes=[];this.edges=[];this.flat=false;this.selected='root';this.ray=new THREE.Raycaster();
    this.pointer=new THREE.Vector2();this.pointerDown=null;this.ready=false;this.time=0;
    this.targetCamera=null;this.ownedGeometry=[];this.ownedMaterials=[];
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(container);
    this.renderer.domElement.addEventListener('pointerdown',e=>{this.pointerDown=[e.clientX,e.clientY];});
    this.renderer.domElement.addEventListener('pointerup',e=>{
      if(!this.pointerDown||Math.hypot(e.clientX-this.pointerDown[0],e.clientY-this.pointerDown[1])>5)return;
      const hit=this.pick(e);if(hit)this.onSelect(hit.id);
    });
    this.renderer.domElement.addEventListener('pointermove',e=>{this.renderer.domElement.style.cursor=this.pick(e)?'pointer':'grab';});
    this.controls.addEventListener('start',()=>{this.targetCamera=null;});
    this.timer=new THREE.Timer();this.timer.connect(document);
    this.renderer.setAnimationLoop(()=>this.render());
    this.reset(true);
  }
  pick(e){
    const r=this.container.getBoundingClientRect();
    this.pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
    this.ray.setFromCamera(this.pointer,this.camera);
    return this.ray.intersectObjects(this.nodes.map(n=>n.mesh),false)[0]?.object.userData;
  }
  setSpec(spec, selected){
    this.spec=spec;
    this.mobileLayout=this.container.clientWidth<500;
    this.container.dataset.compact=String(this.mobileLayout);
    for(const g of this.ownedGeometry)g.dispose();for(const m of this.ownedMaterials)m.dispose();
    this.ownedGeometry=[];this.ownedMaterials=[];this.root.clear();this.labelContainer.replaceChildren();
    this.nodes=[];this.edges=[];
    const sphere=this.geometry(new THREE.SphereGeometry(1,36,24));
    for(const [nodeIndex,node] of spec.nodes.entries()){
      const size=node.kind==='root'?.37:node.kind==='group'?.24:node.kind==='chapter'?.18:.23;
      const c=node.kind==='root'?'#2e6650':node.kind==='group'?'#71966e':node.kind==='inference'?'#bdc4b9':'#7d9d80';
      const mat=this.material(new THREE.MeshStandardMaterial({color:c,roughness:.64,metalness:.12}));
      const mesh=new THREE.Mesh(sphere,mat);mesh.scale.setScalar(size);mesh.position.fromArray(this.layoutPosition(node,nodeIndex));mesh.position.x*=this.horizontalScale();mesh.userData=node;
      this.root.add(mesh);
      const ringGeo=this.geometry(new THREE.TorusGeometry(size*1.52,.009,8,64));
      const ringMat=this.material(new THREE.MeshBasicMaterial({color:node.kind==='inference'?'#acb9a6':'#9fb49b',transparent:true,opacity:.8}));
      const ring=new THREE.Mesh(ringGeo,ringMat);ring.position.copy(mesh.position);this.root.add(ring);
      const el=document.createElement('button');el.className='graph-label kind-'+node.kind;
      el.dataset.node=node.id;el.setAttribute('aria-label',(node.label?node.label+'：':'')+node.title);
      const strong=document.createElement('strong');strong.textContent=this.mobileLayout&&node.kind!=='root'&&node.title.length>5?node.title.slice(0,5)+'…':node.title;
      const small=document.createElement('small');small.textContent=node.label||'';
      if(node.kind==='chapter'){el.append(small,strong);}else el.append(strong,small);
      el.addEventListener('click',()=>this.onSelect(node.id));this.labelContainer.append(el);
      this.nodes.push({...node,mesh,ring,el,size});
    }
    const find=id=>this.nodes.find(n=>n.id===id);
    for(const edge of spec.edges){
      const a=find(edge.from),b=find(edge.to);const from=a.mesh.position.clone(),to=b.mesh.position.clone();
      const mid=from.clone().lerp(to,.5);mid.z-=.45;
      const curve=new THREE.QuadraticBezierCurve3(from,mid,to);
      const geo=this.geometry(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)));
      const mat=this.material(edge.verified?new THREE.LineBasicMaterial({color:'#a8bb9f',transparent:true,opacity:.8}):new THREE.LineDashedMaterial({color:'#b7c6ae',transparent:true,opacity:.75,dashSize:.055,gapSize:.045}));
      const line=new THREE.Line(geo,mat);if(!edge.verified)line.computeLineDistances();this.root.add(line);
      // Direction markers have semantic meaning; their relation label is in the detail panel.
      if(edge.verified){const end=curve.getPoint(.88),dir=curve.getTangent(.88).normalize();const arrow=new THREE.ArrowHelper(dir,end,.14,0x94ab89,.10,.07);this.root.add(arrow);this.ownedGeometry.push(arrow.line.geometry,arrow.cone.geometry);this.ownedMaterials.push(arrow.line.material,arrow.cone.material);}
      this.edges.push({...edge,line});
    }
    this.select(selected||spec.nodes[0].id);
    this.ready=true;document.querySelector('#graph-loading').hidden=true;
    this.container.dataset.rendered='true';this.resize();
  }
  geometry(g){this.ownedGeometry.push(g);return g;}
  material(m){this.ownedMaterials.push(m);return m;}
  layoutPosition(node,index){
    if(this.mobileLayout&&this.spec.nodes.length===10)return [(index%2?2.8:-3.8),3.5-Math.floor(index/2)*1.65,index%2?.2:0];
    if(this.mobileLayout&&this.spec.nodes.length===6)return [(index%2?2.8:-3.8),2.8-Math.floor(index/2)*2.6,index%2?.2:0];
    return node.pos;
  }
  horizontalScale(){return THREE.MathUtils.clamp(this.container.clientWidth/Math.max(1,this.container.clientHeight)/1.25,1,1.65);}
  select(id){
    this.selected=id;const related=new Set([id]);
    for(const e of this.edges)if(e.from===id||e.to===id){related.add(e.from);related.add(e.to);}
    for(const n of this.nodes){const active=n.id===id;n.el.classList.toggle('selected',active);n.el.setAttribute('aria-pressed',String(active));n.mesh.material.color.set(active?'#295f48':n.kind==='inference'?'#b8c1b2':n.kind==='root'?'#39694f':n.kind==='group'?'#73976f':'#86a581');n.ring.material.opacity=active?1:.5;n.ring.material.color.set(active?'#3a6e4b':'#acbda4');n.mesh.scale.setScalar(n.size*(active?1.22:1));}
    for(const e of this.edges){const active=e.from===id||e.to===id;e.line.material.color.set(active?'#5c895b':'#c2ccbb');e.line.material.opacity=active?1:.65;}
  }
  reset(immediate=false){
    const aspect=this.container.clientWidth/Math.max(1,this.container.clientHeight);
    // Horizontal fit preserves the widest chapter labels on small screens.
    const distance=Math.max(15.8,(this.horizontalScale()*12.8)/(2*Math.tan(THREE.MathUtils.degToRad(39/2))*aspect));
    const position=new THREE.Vector3(0,this.flat?.3:2.6,distance);
    const target=new THREE.Vector3(0,.55,0);
    if(immediate||this.reduced){this.camera.position.copy(position);this.controls.target.copy(target);this.controls.update();}
    else this.targetCamera={position,target};
  }
  setFlat(value){this.flat=value;this.controls.enableRotate=!value;this.reset();}
  zoom(factor){this.targetCamera=null;const dir=this.camera.position.clone().sub(this.controls.target);const length=THREE.MathUtils.clamp(dir.length()*factor,9,45);this.camera.position.copy(this.controls.target).add(dir.normalize().multiplyScalar(length));this.controls.update();}
  resize(){
    const w=this.container.clientWidth,h=this.container.clientHeight;if(!w||!h)return;
    const oldWidth=this.lastWidth;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);
    if(!oldWidth||Math.abs(oldWidth-w)>80){
      this.lastWidth=w;
      if(oldWidth&&this.ready&&this.spec){this.setSpec(this.spec,this.selected);}
      this.reset(true);
    }
  }
  render(){
    this.timer.update();const delta=Math.min(this.timer.getDelta(),.05);
    if(this.targetCamera){this.camera.position.lerp(this.targetCamera.position,this.reduced?1:.12);this.controls.target.lerp(this.targetCamera.target,.12);if(this.camera.position.distanceTo(this.targetCamera.position)<.015)this.targetCamera=null;}
    this.controls.update(delta);this.camera.updateMatrixWorld();
    const w=this.container.clientWidth,h=this.container.clientHeight;
    for(const n of this.nodes){
      const p=n.mesh.position.clone().project(this.camera);
      let x=(p.x*.5+.5)*w,y=(-p.y*.5+.5)*h;
      // Root labels sit above their sphere; all others sit beside their evidence-bearing point.
      if(n.kind==='root'){y=Math.max(n.el.offsetHeight+5,y-28);n.el.style.transform='translate(-50%,-100%)';}
      else {x+=13;y-=1;n.el.style.transform='translate(0,-50%)';}
      const ew=n.el.offsetWidth;const isRoot=n.kind==='root';
      if(!isRoot)x=Math.max(3,Math.min(w-ew-3,x));else x=Math.max(ew/2,Math.min(w-ew/2,x));
      n.el.style.left=x+'px';n.el.style.top=y+'px';n.el.style.visibility=p.z>-1&&p.z<1&&y>-20&&y<h+20?'visible':'hidden';
      n.ring.quaternion.copy(this.camera.quaternion);
    }
    this.renderer.render(this.scene,this.camera);
  }
  dispose(){this.renderer.setAnimationLoop(null);this.resizeObserver.disconnect();this.controls.dispose();this.timer.dispose();for(const g of this.ownedGeometry)g.dispose();for(const m of this.ownedMaterials)m.dispose();this.renderer.dispose();}
}
