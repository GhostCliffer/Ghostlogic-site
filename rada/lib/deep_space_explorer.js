(function(){
  if (window._dsOk) return; window._dsOk = true;
  var sg = new THREE.Group(); if (window.scene) window.scene.add(sg);
  var bz = (typeof CAMZ !== 'undefined') ? CAMZ : 3.83;
  var camT = new THREE.Vector3(0, 0, bz), camC = new THREE.Vector3(0, 0, bz);
  var drag = false, mx = 0, my = 0, coreVis = true, sCore = [], sCam = [];
  window.addEventListener('wheel', function(e){ if (!window._isWarping) camT.z += (e.deltaY < 0 ? -1 : 1) * Math.max(0.55, Math.min(9, Math.abs(camT.z)*0.16+0.65)); }, {passive:true});
  window.addEventListener('mousedown', function(e){ if (e.button===0 && !window._isWarping && e.target.tagName==='CANVAS'){ drag=true; mx=e.clientX; my=e.clientY; } });
  window.addEventListener('mousemove', function(e){ if (drag && !window._isWarping){ var s=0.0085*Math.max(0.85,Math.min(7.5,Math.abs(camC.z)*0.22+0.85)); camT.x-=(e.clientX-mx)*s; camT.y+=(e.clientY-my)*s; mx=e.clientX; my=e.clientY; } });
  window.addEventListener('mouseup', function(){ drag=false; });
  var tl = document.getElementById('top-left'), nh = document.createElement('div');
  nh.style.cssText = 'display:inline-flex;align-items:center;gap:8px;margin-left:10px;padding:4px 10px;border:1px solid rgba(255,212,121,0.4);background:rgba(10,16,28,0.85);font-size:10px;letter-spacing:1.5px;color:#ffe4a8;';
  var sl = document.createElement('span'); sl.textContent = 'СЕКТОР [0:0:0]';
  var hb = document.createElement('button'); hb.textContent = 'СКРЫТЬ ЯДРО';
  hb.style.cssText = 'pointer-events:auto;position:relative;z-index:20;background:rgba(255,212,121,0.2);border:1px solid rgba(255,212,121,0.55);color:#fff;font-family:inherit;font-size:9px;padding:2px 7px;cursor:pointer;';
  nh.appendChild(sl); nh.appendChild(hb); if (tl) tl.appendChild(nh);
  function setVis(v){
    if (!v && sCore.length===0 && window.scene){
      window.scene.children.forEach(function(ch){ if(ch!==sg && ch!==window.camera && !(ch.type==='Points'&&(ch.geometry.computeBoundingSphere(),ch.geometry.boundingSphere&&ch.geometry.boundingSphere.radius>10.0))) sCore.push(ch); });
      if (window.camera) window.camera.children.forEach(function(k){ sCam.push(k); });
    }
    coreVis = v; hb.textContent = v ? 'СКРЫТЬ ЯДРО' : 'ПОКАЗАТЬ ЯДРО';
    for(var i=0;i<sCore.length;i++) sCore[i].visible = v;
    for(var j=0;j<sCam.length;j++) sCam[j].visible = v;
    var ez = document.getElementById('top-ether-zone');
    if (ez) ez.style.display = coreVis ? 'flex' : 'none';
  }
  hb.onclick = function(e){ if(e) e.stopPropagation(); setVis(!coreVis); };
  window.addEventListener('dblclick', function(e){ if(e.target.tagName==='CANVAS'&&!window._isWarping){ camT.set(0,0,bz); if(!coreVis) setVis(true); } });
  function h3(x,y,z){ var n=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453; return n-Math.floor(n); }
  function mkObj(cls, seed, pos){
    var g = new THREE.Group(); g.position.copy(pos); g.scale.setScalar(2.4 + h3(seed,1,2)*2.2);
    g.rotation.set((h3(seed,3,4)-0.5)*0.7, (h3(seed,5,6)-0.5)*0.9, (h3(seed,7,8)-0.5)*0.8);
    var u = { uT: { value: h3(seed,9,10)*100 }, uH: { value: h3(seed,11,12) } };
    var vtx = 'varying vec2 vUv; void main(){ vUv=uv*2.0-1.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }';
    if (cls === 'QUASAR') {
      var m1 = new THREE.ShaderMaterial({ uniforms:u, vertexShader:vtx, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide,
        fragmentShader:'varying vec2 vUv; uniform float uT,uH; void main(){ vec2 p=vec2(vUv.x,vUv.y*2.7); float r=length(p); if(r>1.0)discard; float a=atan(p.y,p.x); float rg=0.5+0.5*sin(r*24.0-uT*2.2+sin(a*3.0+r*6.0)*2.5); float cr=exp(-r*7.5)*1.4; float dk=smoothstep(1.0,0.06,r)*(0.35+0.65*rg); vec3 c=mix(vec3(1.0,0.68,0.3),vec3(0.42,0.82,1.0),uH); gl_FragColor=vec4(mix(c,vec3(1.0),clamp(cr+dk*0.4,0.0,1.0)),clamp(dk*0.9+cr,0.0,1.0)); }' });
      var m2 = new THREE.ShaderMaterial({ uniforms:u, vertexShader:vtx, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide,
        fragmentShader:'varying vec2 vUv; uniform float uT,uH; void main(){ float y=abs(vUv.y),x=abs(vUv.x),w=mix(0.02,0.22,pow(y,0.85)); if(x>w)discard; float bm=smoothstep(w,0.0,x)*smoothstep(1.0,0.0,y)*(0.7+0.3*sin(y*18.0-uT*4.5)); vec3 c=mix(vec3(0.5,0.84,1.0),vec3(0.95,0.72,1.0),uH); gl_FragColor=vec4(c*1.25,bm*0.85); }' });
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(4.2,4.2), m1)); g.add(new THREE.Mesh(new THREE.PlaneGeometry(1.6,6.8), m2));
    } else if (cls === 'BH') {
      var mb = new THREE.ShaderMaterial({ uniforms:u, vertexShader:vtx, transparent:true, depthWrite:false, side:THREE.DoubleSide,
        fragmentShader:'varying vec2 vUv; uniform float uT,uH; void main(){ float r=length(vUv); if(r>1.0)discard; float sh=smoothstep(0.20,0.23,r); float pr=exp(-pow((r-0.235)*38.0,2.0))*1.5; vec2 d=vec2(vUv.x,vUv.y*3.6); float dr=length(d),a=atan(d.y,d.x); float dp=mix(1.35,0.45,smoothstep(-0.7,0.7,vUv.x)); float dk=smoothstep(0.98,0.21,dr)*smoothstep(0.18,0.25,dr)*(0.5+0.5*sin(dr*28.0-uT*2.5+sin(a*4.0+dr*7.0)*2.0))*dp; vec3 cw=mix(vec3(1.0,0.72,0.34),vec3(0.65,0.88,1.0),uH); gl_FragColor=vec4(cw*(dk+pr)*sh,clamp((dk+pr)*sh+(1.0-sh)*0.96,0.0,1.0)); }' });
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(4.6,4.6), mb));
    } else {
      var ms = new THREE.ShaderMaterial({ uniforms:u, vertexShader:vtx, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide,
        fragmentShader:'varying vec2 vUv; uniform float uT,uH; void main(){ float r=length(vUv); if(r>1.0)discard; float a=atan(vUv.y,vUv.x); float ry=0.8+0.2*sin(a*6.0+uT*1.5); float cr=smoothstep(0.28,0.0,r); float co=exp(-r*4.2)*ry; vec3 c=mix(vec3(0.45,0.82,1.0),vec3(1.0,0.82,0.48),uH); gl_FragColor=vec4(mix(c,vec3(1.0),cr),clamp(cr+co,0.0,1.0)); }' });
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(3.8,3.8), ms));
    }
    return { g: g, u: u };
  }
  var CH = 58.0, chks = {}, clsArr = ['QUASAR','BH','STAR'], lKey = '', pt = performance.now();
  function mkChunk(cx,cy,cz){
    var k = cx+','+cy+','+cz; if (chks[k]) return;
    var cg = new THREE.Group(), objs = [], disp = [];
    var g = new THREE.BufferGeometry(), pos = new Float32Array(1260);
    for(var i=0;i<420;i++){ pos[i*3]=(cx+h3(cx*13+i,cy,cz)-0.5)*CH; pos[i*3+1]=(cy+h3(cx,cy*17+i,cz)-0.5)*CH; pos[i*3+2]=(cz+h3(cx,cy,cz*19+i)-0.5)*CH; }
    g.setAttribute('position', new THREE.BufferAttribute(pos,3));
    var m = new THREE.PointsMaterial({color:0xdbeeff,size:0.08,transparent:true,opacity:0.75,blending:THREE.AdditiveBlending,depthWrite:false});
    cg.add(new THREE.Points(g,m)); disp.push(g,m);
    if (!(cx===0&&cy===0&&cz===0) && h3(cx,cy,cz)>0.76){
      var sd = cx*73+cy*151+cz*283, cl = clsArr[Math.abs(sd)%3];
      var op = new THREE.Vector3((cx+(h3(sd,1,5)-0.5)*0.55)*CH,(cy+(h3(sd,2,6)-0.5)*0.55)*CH,(cz+(h3(sd,3,7)-0.5)*0.55)*CH);
      if (op.length()>38){ var b=mkObj(cl,sd,op); cg.add(b.g); b.g.traverse(function(x){if(x.geometry)disp.push(x.geometry);if(x.material)disp.push(x.material);}); objs.push({u:b.u}); }
    }
    sg.add(cg); chks[k] = {g:cg, objs:objs, disp:disp};
  }
  function tickDS(){
    var now = performance.now(), dt = Math.min(0.05,(now-pt)*0.001); pt = now;
    if (!coreVis){ for(var i=0;i<sCore.length;i++) sCore[i].visible=false; for(var j=0;j<sCam.length;j++) sCam[j].visible=false; }
    if (!window._isWarping && window.camera) {
      camC.lerp(camT, Math.min(1,dt*6.5));
      sg.position.set(-camC.x,-camC.y,-(camC.z-bz));
      sl.textContent = 'СЕКТОР ['+Math.round(camC.x/10)+':'+Math.round(camC.y/10)+':'+Math.round(camC.z/10)+']';

    }
    var x0=Math.round(camC.x/CH), y0=Math.round(camC.y/CH), z0=Math.round(camC.z/CH), ck=x0+','+y0+','+z0;
    if (ck!==lKey){ lKey=ck; var nd={}; for(var dx=-1;dx<=1;dx++)for(var dy=-1;dy<=1;dy++)for(var dz=-1;dz<=1;dz++){ var k=(x0+dx)+','+(y0+dy)+','+(z0+dz); nd[k]=true; mkChunk(x0+dx,y0+dy,z0+dz); }
      Object.keys(chks).forEach(function(k){ if(!nd[k]){ sg.remove(chks[k].g); chks[k].disp.forEach(function(d){if(d&&d.dispose)d.dispose();}); delete chks[k]; } }); }
    Object.keys(chks).forEach(function(k){ chks[k].objs.forEach(function(o){ o.u.uT.value += dt; }); });
    requestAnimationFrame(tickDS);
  }
  requestAnimationFrame(tickDS);

  // Автозатухание текста на экране через 15 секунд после завершения ответа (история остаётся в ЧАТ)
  var etherOutEl = document.getElementById('ether-out');
  var echoEl = document.getElementById('echo');
  var lastEtherText = '', etherTimer = null;
  setInterval(function(){
    if (!etherOutEl) return;
    var cur = (etherOutEl.textContent || '').trim();
    if (cur && cur !== lastEtherText) {
      lastEtherText = cur;
      etherOutEl.style.transition = 'opacity 1.2s ease';
      etherOutEl.style.opacity = '1';
      if (echoEl) { echoEl.style.transition = 'opacity 1.2s ease'; echoEl.style.opacity = '1'; }
      clearTimeout(etherTimer);
      etherTimer = setTimeout(function(){
        etherOutEl.style.opacity = '0';
        if (echoEl) echoEl.style.opacity = '0';
        setTimeout(function(){ etherOutEl.textContent = ''; if (echoEl) echoEl.textContent = ''; lastEtherText = ''; }, 1250);
      }, 15000);
    }
  }, 500);
})();