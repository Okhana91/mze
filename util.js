/* პატარა დამხმარე ფუნქციები, რომლებსაც ორივე 3D ხედი იყენებს */
const U = (() => {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
  const wrap = (x, n) => ((x + n / 2) % n + n) % n - n / 2;          // უმოკლესი სხვაობა წრეზე
  const rng = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  // აზიმუტი/სიმაღლე → წერტილი: x = აღმოსავლეთი, y = ზევით, z = სამხრეთი
  const dir = (az, alt = 0, r = 1) => new THREE.Vector3(r * Sun.cos(alt) * Sun.sin(az), r * Sun.sin(alt), -r * Sun.cos(alt) * Sun.cos(az));

  // კამერას ისე აშორებს, რომ მოცემული წერტილები ეკრანის თავისუფალ ნაწილში ჩაეტიოს
  function fit(cam, w, h, safe, pts, target, d, up) {
    const f = d.clone().negate().normalize(), r = new THREE.Vector3().crossVectors(f, up).normalize(), u = new THREE.Vector3().crossVectors(r, f);
    const t = Math.tan(cam.fov * Math.PI / 360), ty = t * (h - safe.t - safe.b) / h, tx = t * (w - safe.l - safe.r) / h;
    const c = target.clone(), v = new THREE.Vector3();
    let dist = 1;
    for (let k = 0; k < 4; k++) {
      dist = 0.1;
      for (const p of pts) { v.subVectors(p, c); const z = v.dot(f); dist = Math.max(dist, Math.abs(v.dot(r)) / tx - z, Math.abs(v.dot(u)) / ty - z); }
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const p of pts) { v.subVectors(p, c); const z = v.dot(f) + dist, x = v.dot(r) / z, y = v.dot(u) / z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      c.addScaledVector(r, (x0 + x1) / 2 * dist).addScaledVector(u, (y0 + y1) / 2 * dist);
    }
    return { target: c, dist };
  }
  const shift = (cam, w, h, s) => { cam.aspect = w / h; cam.setViewOffset(w, h, -(s.l - s.r) / 2, -(s.t - s.b) / 2, w, h); };

  // წარწერები 3D წერტილებზე (ჩვეულებრივი ტექსტი, ამიტომ ყოველთვის მკაფიოა)
  function labels(box) {
    const all = new Map(), v = new THREE.Vector3(), NS = 'http://www.w3.org/2000/svg', wires = new Map(); let svg = null;
    // რამდენიმე ხაზის დროს პირველი ხაზი მსხვილია
    const paint = (el, text) => { const [a, ...more] = text.split('\n'); if (!more.length) { el.textContent = a; return; } const b = document.createElement('b'); b.textContent = a; el.replaceChildren(b, ...more.flatMap((t, i) => i ? [document.createElement('br'), t] : [t])); };
    return {
      set(id, text, cls) {
        let e = all.get(id);
        if (!e) { const el = document.createElement('span'); box.append(el); e = { el, w: 0, h: 0, on: false }; all.set(id, e); }
        if (e.text !== text || e.cls !== cls) { e.text = text; e.cls = cls; paint(e.el, text); e.el.className = cls || ''; e.w = 0; }
        return e;
      },
      // p: წერტილი; dx, dy: წანაცვლება პიქსელებში; a: გამჭვირვალობა
      put(id, p, cam, w, h, { dx = 0, dy = 0, a = 1, keep = true, pad = 6, top = 0, bottom = 0 } = {}) {
        const e = all.get(id); if (!e) return null;
        v.copy(p).project(cam);
        let x = (v.x * .5 + .5) * w + dx, y = (-v.y * .5 + .5) * h + dy;
        if (v.z > 1 || a < .02) { if (e.on) { e.el.style.opacity = 0; e.on = false; } return null; }
        if (!e.w) { e.w = e.el.offsetWidth; e.h = e.el.offsetHeight; }
        if (keep) { x = clamp(x, e.w / 2 + pad, w - e.w / 2 - pad); y = clamp(y, e.h / 2 + pad + top, h - e.h / 2 - pad - bottom); }
        e.el.style.transform = `translate(${(x - e.w / 2).toFixed(1)}px,${(y - e.h / 2).toFixed(1)}px)`;
        e.el.style.opacity = a.toFixed(2); e.on = true;
        return { x, y, w: e.w, h: e.h };
      },
      hide(id) { const e = all.get(id); if (e && e.on) { e.el.style.opacity = 0; e.on = false; } this.wire(id); },
      // წვრილი ხაზი საგნიდან წარწერამდე, როცა წარწერა შორს დაიწერა: a, b = წერტილები, უმათოდ ხაზი ქრება
      wire(id, a, b, color, o = 1) {
        let l = wires.get(id); if (!a) { if (l?.on) { l.style.opacity = 0; l.on = false; } return; }
        if (!svg) { svg = document.createElementNS(NS, 'svg'); box.prepend(svg); } if (!l) { l = document.createElementNS(NS, 'line'); svg.append(l); wires.set(id, l); }
        l.setAttribute('x1', a.x.toFixed(1)); l.setAttribute('y1', a.y.toFixed(1)); l.setAttribute('x2', b.x.toFixed(1)); l.setAttribute('y2', b.y.toFixed(1)); l.style.stroke = color; l.style.opacity = o.toFixed(2); l.on = true;
      },
      get(id) { return all.get(id); },
      stale() { all.forEach(e => { e.w = 0; }); },
    };
  }

  // რბილი მრგვალი ნათება
  function glow(stops) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([o, s]) => r.addColorStop(o, s)); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  /* მთვარის ბადრო ისე, როგორც დედამიწიდან ჩანს. L = მზის მხარე (მარჯვნივ, ზევით, ჩვენკენ), roll = მთვარის ჩრდილოეთის დახრა ვერტიკალიდან,
     day = დღის ცა (ბნელი ნაწილი აღარ ჩანს), back = მუქი წრე უკან, rim = კონტური. რუკა ორივე ხედისთვის საერთოა */
  const moonMap = { value: null };
  function moonDisc(back = 0) {
    if (!moonMap.value) { moonMap.value = new THREE.DataTexture(new Uint8Array([176, 174, 170, 255]), 1, 1); moonMap.value.needsUpdate = true; }
    const u = { map: moonMap, L: { value: new THREE.Vector3(0, 0, 1) }, roll: { value: 0 }, day: { value: 0 }, a: { value: 1 }, back: { value: back }, rim: { value: .3 }, see: { value: 0 }, dim: { value: 1 } };          // see: დღისით ბნელი ნაწილიც ოდნავ ჩანდეს, რომ ნამგალი გაირჩეს
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D map;uniform vec3 L;uniform float roll,day,a,back,rim,see,dim;varying vec2 q;
        void main(){float r=length(q),w=fwidth(r)*1.1,disc=1.-smoothstep(1.-w,1.+w*.2,r),z=sqrt(max(0.,1.-min(r*r,1.))),c=cos(roll),s=sin(roll);
          vec2 k=vec2(c*q.x-s*q.y,s*q.x+c*q.y)/max(1.,r);vec3 m=texture2D(map,vec2(atan(k.x,max(z,1e-3))/6.283185+.5,asin(clamp(k.y,-1.,1.))/3.141593+.5)).rgb;
          float d=dot(vec3(q/max(1.,r),z),L),lit=smoothstep(-.035,.11,d);
          vec3 o=m*lit*(1.45+.25*sqrt(max(d,0.)))+m*vec3(.020,.027,.046)*(1.-lit)*(1.-day);o=mix(o,vec3(1.)*(.80+.30*m.r),day*mix(.62,.85,see)*lit);
          o=mix(o,vec3(.035,.12,.34),day*see*(1.-lit));float A=disc*mix(1.,mix(see*.55,1.,lit),day),e=(1.-smoothstep(w,w*2.4,abs(r-1.+w)))*rim*(1.-lit);o=mix(o,vec3(.72,.80,1.),e*(1.-A*.35));A=max(A,e);
          float b=back*(1.-smoothstep(1.24-w,1.24,r)),g=back*(1.-smoothstep(w,w*2.2,abs(r-1.24+w)))*.55;vec3 B=mix(vec3(.0018,.0028,.0085),vec3(.55,.66,1.),g);
          gl_FragColor=vec4(mix(B,o,A)*dim,max(A,b*.94)*a);
          #include <colorspace_fragment>
        }` })); return { mesh: m, u };
  }
  function moonPic(img) { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; moonMap.value.dispose(); moonMap.value = t; return t; }
  // მზის სახე პატარებისთვის
  function face() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.lineCap = 'round'; g.strokeStyle = g.fillStyle = '#7a3300';
    for (const x of [88, 168]) { g.beginPath(); g.ellipse(x, 108, 11, 17, 0, 0, 7); g.fill(); }
    g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 44, .35, Math.PI - .35); g.stroke();
    g.fillStyle = 'rgba(255,96,64,.55)'; for (const x of [58, 198]) { g.beginPath(); g.arc(x, 146, 18, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; for (const x of [92, 172]) { g.beginPath(); g.arc(x, 101, 5, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  return { clamp, lerp, smooth, damp, wrap, rng, dir, fit, shift, labels, glow, face, moonDisc, moonPic };
})();
