(function(){
  if (window.RADA_BUS && window.RADA_BUS._v2) return;

  var listeners = {};
  var bodies = [];
  var ticks = [];

  window.RADA_BUS = {
    _v2: true,
    theme: {
      particleColor: '#eaf4ff',
      coreAccent: '#6ef3ff',
      alertColor: '#ff4d5e',
      particleScale: 1.0,
      energyState: 'calm'
    },
    bodies: bodies,
    on: function(ev, fn){
      if (!listeners[ev]) listeners[ev] = [];
      listeners[ev].push(fn);
    },
    emit: function(ev, payload){
      var list = listeners[ev] || [];
      for (var i = 0; i < list.length; i++) {
        try { list[i](payload); } catch(e){ console.error('[RADA_BUS]', ev, e); }
      }
    },
    setTheme: function(patch){
      Object.assign(this.theme, patch || {});
      this.emit('theme:changed', this.theme);
    },
    registerBody: function(cfg){
      // cfg: { id, name, category, mesh, pos, radius, minMult, title, desc }
      for (var i = 0; i < bodies.length; i++) {
        if (bodies[i].id === cfg.id) { bodies[i] = cfg; this.emit('bodies:updated', bodies); return cfg; }
      }
      bodies.push(cfg);
      this.emit('bodies:updated', bodies);
      return cfg;
    },
    getBody: function(id){
      for (var i = 0; i < bodies.length; i++) {
        if (bodies[i].id === id) return bodies[i];
      }
      return null;
    },
    onTick: function(fn){
      ticks.push(fn);
    },
    runTicks: function(dt, now){
      for (var i = 0; i < ticks.length; i++) {
        try { ticks[i](dt, now); } catch(e){}
      }
    }
  };
})();

window.RADA_BUS.utils = {
  loadTex: function(u){ var t = new THREE.TextureLoader().load(u); if(window.renderer&&window.renderer.capabilities) t.anisotropy=Math.min(8,window.renderer.capabilities.getMaxAnisotropy()); return t; },
  addAtmo: function(p, r, col, pow){
    var m = new THREE.ShaderMaterial({
      uniforms:{ uCol:{value:new THREE.Color(col)}, uPow:{value:pow||3.2} },
      vertexShader:'varying vec3 vN,vV;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
      fragmentShader:'varying vec3 vN,vV;uniform vec3 uCol;uniform float uPow;void main(){float f=pow(1.0-abs(dot(vN,vV)),uPow);gl_FragColor=vec4(uCol,f*0.85);}',
      transparent:true, blending:THREE.AdditiveBlending, side:THREE.BackSide, depthWrite:false
    });
    p.add(new THREE.Mesh(new THREE.SphereGeometry(r*1.045, 48, 48), m));
  }
};
