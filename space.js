/* კოსმოსის ხედი: მზე ცენტრში, დედამიწა ორბიტაზე, დახრილი ღერძი, მონიშნული ქვეყანა.
   ზომები და მანძილები პირობითია; მიმართულებები, ღერძის დახრა და ბრუნვა ნამდვილია. */
function makeSpace(images, labelBox) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), D = Math.PI / 180;
  const ORB = 7, ER = 1.7, SR = 1.15, EPS = 23.44 * D;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 400), lab = U.labels(labelBox);
  scene.background = new THREE.Color('#070b1c');

  /* ვარსკვლავები */
  {
    const r = U.rng(11), n = 2200, p = [], c = [];
    for (let i = 0; i < n; i++) {
      const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z), b = .25 + .75 * Math.pow(r(), 3), t = r();
      p.push(150 * q * Math.cos(a), 150 * z, 150 * q * Math.sin(a)); c.push(b * (t > .7 ? 1 : .8), b * .88, b * (t < .5 ? 1 : .78));
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false })));
  }

  /* მზე */
  const time = { value: 0 };
  const sun = new THREE.Mesh(new THREE.SphereGeometry(SR, 48, 32), new THREE.ShaderMaterial({
    uniforms: { t: time },
    vertexShader: 'varying vec3 p;varying float f;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);f=dot(normalize(normalMatrix*normal),normalize(-m.xyz));gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform float t;varying vec3 p;varying float f;
      float h(vec3 q){return fract(sin(dot(q,vec3(12.98,78.23,37.72)))*43758.5);}
      float n(vec3 q){vec3 i=floor(q),u=fract(q);u=u*u*(3.-2.*u);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),u.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),u.x),u.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),u.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),u.x),u.y),u.z);}
      void main(){float a=n(p*3.+t*.12)*.6+n(p*7.-t*.18)*.4;vec3 c=mix(vec3(1.,.52,.06),vec3(1.,.86,.30),smoothstep(.2,.8,a));
        c=mix(vec3(1.,.42,.04),c,smoothstep(0.,.55,f));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` }));
  scene.add(sun);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: U.glow([[0, 'rgba(255,214,110,.95)'], [.16, 'rgba(255,186,70,.62)'], [.38, 'rgba(255,150,50,.17)'], [1, 'rgba(255,120,40,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  halo.scale.setScalar(9); scene.add(halo);
  const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: U.face(), transparent: true, depthWrite: false }));
  face.scale.setScalar(SR * 1.75); scene.add(face);

  /* დედამიწა */
  const tex = (img, srgb) => { const t = new THREE.Texture(img); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const eu = {
    day: { value: tex(images.day, true) }, more: { value: tex(images.more, false) }, mask: { value: blank }, box: { value: new THREE.Vector4(0, 0, 1, 1) },
    sun: { value: V(1, 0, 0) }, wN: { value: 1 }, t: time, lat: { value: 0 }, latA: { value: 0 }, eqA: { value: 0 }, term: { value: .5 }, cloud: { value: .8 }, pulse: { value: 0 }, fill: { value: .9 },
  };
  const earthMat = new THREE.ShaderMaterial({
    uniforms: eu,
    vertexShader: 'varying vec2 u;varying vec3 n,w;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform sampler2D day,more,mask;uniform vec4 box;uniform vec3 sun;uniform float wN,t,lat,latA,eqA,term,cloud,pulse,fill;varying vec2 u;varying vec3 n,w;
      float line(float x,float k){return 1.-smoothstep(0.,fwidth(x)*k,abs(x));}
      void main(){
        vec3 N=normalize(n),E=normalize(cameraPosition-w);float la=u.y*180.-90.,lo=u.x*360.-180.;
        vec3 c=texture2D(day,u).rgb,m=texture2D(more,u).rgb;float cl=texture2D(more,u+vec2(t*.0004,0.)).r;
        float sea=smoothstep(1.5,2.6,c.b/(c.r+.02));
        float win=la>=0.?wN:1.-wN;                                       /* 1 = შუა ზამთარი */
        float green=clamp((c.g-max(c.r,c.b))*6.,0.,1.)*smoothstep(24.,42.,abs(la));
        c=mix(c,vec3(dot(c,vec3(.4,.45,.15)))*vec3(1.22,1.02,.70),green*win*.55);
        float sn=smoothstep(-.03,.08,m.b-(1.-win))*step(.018,m.b);c=mix(c,vec3(.90,.95,1.),sn*.96);
        float d=dot(N,sun),lit=smoothstep(-.12,.20,d),k=lit*(.42+.78*pow(max(d,0.),.65));
        c=mix(c,vec3(1.),cl*cloud*(1.-.3*sn));
        vec3 o=c*k*vec3(1.10,1.05,.98);
        o+=c*vec3(.050,.075,.150)*(1.-lit)+m.g*m.g*vec3(1.5,1.02,.45)*(1.-smoothstep(-.10,.06,d))*(1.-cl*.6);
        o+=vec3(1.,.42,.16)*exp(-pow((d-.02)/.07,2.))*.16;               /* ცისკარი */
        o+=vec3(1.,.93,.75)*pow(max(dot(reflect(-sun,N),E),0.),46.)*sea*lit*.45*(1.-cl);
        vec2 q=(vec2(lo,la)-box.xy)/box.zw;
        if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec2 g=texture2D(mask,q).rg;
          o=mix(o,vec3(.95,.02,.045)*(.72+.28*lit+.30*pulse),g.r*fill);o=mix(o,vec3(1.),g.g*.90);}
        if(latA>0.){float g=line(la-lat,2.2);o=mix(o,d>0.?vec3(1.,.72,.10):vec3(.34,.42,.95),g*latA);}
        if(eqA>0.)o=mix(o,vec3(1.),line(la,1.2)*eqA);
        o=mix(o,vec3(1.,.60,.22),line(d,2.4)*term);
        float f=1.-max(dot(N,E),0.);o+=vec3(.22,.50,1.)*pow(f,3.2)*(.10+.95*lit);
        gl_FragColor=vec4(o,1.);
        #include <colorspace_fragment>
      }` });
  const earth = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group(), spot = new THREE.Group(); earth.name = 'earth'; spot.name = 'spot';
  tilt.rotation.x = -EPS; scene.add(earth); earth.add(tilt); tilt.add(spin);
  spin.add(new THREE.Mesh(new THREE.SphereGeometry(ER, 96, 64), earthMat), spot);
  earth.add(new THREE.Mesh(new THREE.SphereGeometry(ER * 1.16, 64, 48), new THREE.ShaderMaterial({
    uniforms: { sun: eu.sun }, side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 n,w;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform vec3 sun;varying vec3 n,w;void main(){vec3 N=normalize(n);float e=max(dot(N,normalize(w-cameraPosition)),0.);
      float a=pow(e,2.6)*2.1*smoothstep(-.45,.55,dot(N,sun));gl_FragColor=vec4(vec3(.25,.55,1.)*a,1.);
      #include <colorspace_fragment>
    }` })));
  const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
  const stick = (r, h, m, seg = 10) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);

  /* ღერძი */
  const axisMat = basic('#ffffff', { transparent: true, opacity: .92 }), axis = new THREE.Group(); tilt.add(axis);
  for (const s of [1, -1]) { const a = stick(.022, .75, axisMat); a.position.y = s * (ER + .34); axis.add(a); }
  { const b = new THREE.Mesh(new THREE.ConeGeometry(.075, .2, 14), axisMat); b.position.y = ER + .78; axis.add(b); }
  // ვერტიკალი, რომლის მიმართაც ღერძი 23,4°-ითაა დახრილი
  const plumb = new THREE.Group(); earth.add(plumb);
  const plumbMat = basic('#9fc4ff', { transparent: true, opacity: .8 });
  for (let i = 0; i < 5; i++) { const s = stick(.014, .09, plumbMat); s.position.y = ER + .1 + i * .17; plumb.add(s); }
  const arcPts = []; for (let i = 0; i <= 16; i++) { const a = EPS * i / 16; arcPts.push(V(0, Math.cos(a), -Math.sin(a)).multiplyScalar(ER + .62)); }
  plumb.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 16, .014, 6), plumbMat));

  /* მონიშნული ადგილი: ქინძისთავი, კომპასი და მზის სხივი. აქაც x = აღმოსავლეთი, y = ზევით, z = სამხრეთი */
  const pin = new THREE.Group(), rose = new THREE.Group(), ray = new THREE.Group(); spot.add(pin, rose, ray);
  { const red = basic('#ff2f3d'), p = stick(.018, .44, basic('#ffffff')); p.position.y = .22;
    const h = new THREE.Mesh(new THREE.SphereGeometry(.115, 20, 14), red); h.position.y = .5;
    const s = new THREE.Mesh(new THREE.SphereGeometry(.04, 10, 8), basic('#ffffff')); s.position.set(-.04, .54, .08); pin.add(p, h, s); }
  const ripple = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 48), basic('#ff5a66', { transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  ripple.rotation.x = -Math.PI / 2; ripple.position.y = .02; spot.add(ripple);
  const roseMat = basic('#ffffff', { transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false });
  { const R = .37, ring = new THREE.Mesh(new THREE.RingGeometry(R - .009, R + .009, 72), roseMat); ring.rotation.x = -Math.PI / 2; rose.add(ring);
    for (let a = 0; a < 360; a += 45) { const L = a % 90 ? .035 : .075, q = new THREE.Mesh(new THREE.PlaneGeometry(.013, L), roseMat); q.rotation.set(-Math.PI / 2, 0, 0); const g = new THREE.Group(); q.position.z = -(R + L / 2 - .02); g.rotation.y = -a * D; g.add(q); rose.add(g); }
    const t = new THREE.Mesh(new THREE.CircleGeometry(.048, 3), basic('#ff2f3d', { side: THREE.DoubleSide, transparent: true })); t.rotation.set(-Math.PI / 2, 0, Math.PI / 2); t.position.z = -R - .105; rose.add(t); rose.position.y = .06; rose.userData.tip = t; }
  const rayMat = basic('#ffc928', { transparent: true });
  { const L = 1.1, b = stick(.028, L, rayMat, 12); b.position.y = .30 + L / 2; const c = new THREE.Mesh(new THREE.ConeGeometry(.092, .22, 18), rayMat); c.rotation.x = Math.PI; c.position.y = .20; ray.add(b, c); }

  /* მზის სხივები დედამიწისკენ */
  const rays = new THREE.Group(), raysMat = new THREE.ShaderMaterial({
    uniforms: { t: time, a: { value: .6 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float y;void main(){y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t,a;varying float y;void main(){float s=fract(y*.9-t*.55);float k=smoothstep(0.,.12,s)*smoothstep(.62,.38,s);gl_FragColor=vec4(vec3(1.,.74,.25)*k*a,1.);\n#include <colorspace_fragment>\n}' });
  scene.add(rays);
  for (const [y, z] of [[0, 0], [.95, 0], [-.95, 0], [.48, 1.15], [.48, -1.15], [-.48, 1.15], [-.48, -1.15]]) {
    const near = Math.sqrt(ER * ER - y * y - z * z), L = ORB - SR * .6 - near, m = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, L, 6, 1), raysMat);
    m.rotation.z = Math.PI / 2; m.position.set(near + L / 2, y, z); rays.add(m);
  }

  /* ორბიტა: სეზონების ფერები, თვეები და ოთხი მთავარი წერტილი */
  const onOrbit = (lam, r = ORB) => V(-Sun.cos(lam) * r, 0, Sun.sin(lam) * r);
  const ringMat = new THREE.ShaderMaterial({ uniforms: { E: { value: V() }, a: { value: 1 }, gap: { value: 1 } }, vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 c,w;void main(){c=color;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: 'uniform vec3 E;uniform float a,gap;varying vec3 c,w;void main(){gl_FragColor=vec4(c,a*smoothstep(gap,gap+.9,distance(w,E)));\n#include <colorspace_fragment>\n}' });
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), ringMat), ticks = new THREE.Group(), ghosts = new THREE.Group(); scene.add(ring, ticks, ghosts);
  const ghostMat = new THREE.MeshBasicMaterial({ color: '#7fb4ff', transparent: true, opacity: .20, depthWrite: false });
  let year = null, place = null, keyLam = [];
  const months = ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'];
  let monthLam = [];

  function setPlace(p, y, seasonColor) {
    place = p; year = y;
    const n = Sun.daysIn(y), pos = [], col = [], idx = [], c = new THREE.Color();
    for (let d = 0; d <= n; d++) {
      const lam = Sun.ecl(Sun_ms(p, y, d)).lam; c.set(seasonColor(Math.min(d, n - 1)));
      for (const r of [ORB - .085, ORB + .085]) { const q = onOrbit(lam, r); pos.push(q.x, 0, q.z); col.push(c.r, c.g, c.b); }
      if (d < n) { const i = d * 2; idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
    }
    ring.geometry.dispose(); ring.geometry = new THREE.BufferGeometry();
    ring.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ring.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ring.geometry.setIndex(idx);
    ticks.clear(); monthLam = [];
    for (let m = 0; m < 12; m++) {
      const d0 = (Date.UTC(y, m, 1) - Date.UTC(y, 0, 1)) / Sun.DAY, d1 = (Date.UTC(y, m + 1, 1) - Date.UTC(y, 0, 1)) / Sun.DAY;
      monthLam.push(Sun.ecl(Sun_ms(p, y, (d0 + d1) / 2)).lam);
      const lam = Sun.ecl(Sun_ms(p, y, d0)).lam, t = new THREE.Mesh(new THREE.PlaneGeometry(.045, .5), roseMat);
      t.rotation.x = -Math.PI / 2; const g = new THREE.Group(); g.position.copy(onOrbit(lam)); g.rotation.y = Math.atan2(g.position.x, g.position.z); g.add(t); ticks.add(g);
    }
    ghosts.clear(); keyLam = [0, 90, 180, 270];
    for (const l of keyLam) {
      const g = new THREE.Group(); g.position.copy(onOrbit(l)); g.userData.lam = l;
      g.add(new THREE.Mesh(new THREE.SphereGeometry(.52, 24, 16), ghostMat.clone()));
      const a = stick(.02, 1.75, basic('#dbe9ff', { transparent: true, opacity: .75, depthWrite: false })); a.rotation.x = -EPS; g.add(a); ghosts.add(g);
    }
    // ადგილის ლოკალური ღერძები გლობუსზე
    const n0 = V(Sun.cos(p.lat) * Sun.cos(p.lon), Sun.sin(p.lat), -Sun.cos(p.lat) * Sun.sin(p.lon));
    const e = V(-Sun.sin(p.lon), 0, -Sun.cos(p.lon)), s = new THREE.Vector3().crossVectors(e, n0);
    spot.position.copy(n0).multiplyScalar(ER); spot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(e, n0, s));
    eu.lat.value = p.lat; drawMask(p);
  }
  const Sun_ms = (p, y, d) => Date.UTC(y, 0, 1) + d * Sun.DAY + 12 * 3600000 - p.off[Math.min(p.off.length - 1, Math.max(0, Math.floor(d)))] * 3600000;

  // ქვეყნის კონტური ცალკე, მაღალი სიზუსტის სურათად
  function drawMask(p) {
    const b = BORDERS[p.id]; let a = [999, 999, -999, -999];
    b.polys.forEach(q => { for (let i = 0; i < q.length; i += 2) { a[0] = Math.min(a[0], q[i] / b.k); a[2] = Math.max(a[2], q[i] / b.k); a[1] = Math.min(a[1], q[i + 1] / b.k); a[3] = Math.max(a[3], q[i + 1] / b.k); } });
    const px = (a[2] - a[0]) * .06, py = (a[3] - a[1]) * .06; a = [a[0] - px, a[1] - py, a[2] + px, a[3] + py];
    const sx = a[2] - a[0], sy = a[3] - a[1], k = Math.max(.2, Sun.cos((a[1] + a[3]) / 2)), W = 1024, H = Math.round(U.clamp(W * sy / (sx * k), 256, 1024));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
    g.beginPath(); b.polys.forEach(q => { for (let i = 0; i < q.length; i += 2) { const x = (q[i] / b.k - a[0]) / sx * W, y = (a[3] - q[i + 1] / b.k) / sy * H; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); });
    g.fillStyle = '#f00'; g.fill(); g.strokeStyle = '#0f0'; g.lineWidth = 10; g.stroke();
    if (eu.mask.value !== blank) eu.mask.value.dispose();
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; eu.mask.value = t; eu.box.value.set(a[0], a[1], sx, sy); eu.fill.value = U.lerp(.92, .42, U.smooth(8, 34, Math.sqrt(sx * sy)));
  }

  /* კამერა: orbit = მთელი გზა, side = დედამიწა გვერდიდან, above = ქვეყნის თავზე */
  let w = 1, h = 1, safe = { t: 0, r: 0, b: 0, l: 0 }, mode = 'orbit', prev = 'orbit', k = 1, dur = 1.6, flip = 1, room = 1.12;
  const user = { yaw: 0, pitch: 0, zoom: 1 }, E = V(), S = V(), P = V(), nW = V(), north = V(), east = V();
  const ringPts = []; for (let i = 0; i < 24; i++) { const q = onOrbit(i * 15, ORB + ER * .95); ringPts.push(q.clone().setY(ER * .8), q.clone().setY(-ER * .8)); }
  function view(m) {
    let d, up = Y, tg, pts;
    if (m === 'orbit') {
      const q = (h - safe.t - safe.b) / (w - safe.l - safe.r); let el = 30; for (let i = 0; i < 4; i++) el = Math.asin(U.clamp(q - .146 * Sun.cos(el), .1, .95)) / D; el = U.clamp(el, 24, 56);
      d = V(Sun.cos(el), Sun.sin(el), 0); tg = V(0, 0, 0); pts = ringPts;
    } else if (m === 'side') {
      const q = new THREE.Vector3().crossVectors(S, Y); d = q.multiplyScalar(Math.cos(.2) * flip).addScaledVector(S, Math.sin(.2) + (1 - flip * flip) * .8).normalize().multiplyScalar(Math.cos(.22)).addScaledVector(Y, Math.sin(.22));      // flip: ლაივში კამერა იმ მხარესაა, საიდანაც ქვეყანა ჩანს
      tg = E.clone().addScaledVector(S, 1.0); const a = V(0, Math.cos(EPS), -Math.sin(EPS)).multiplyScalar(ER * 1.5);
      pts = [E.clone().addScaledVector(a, 1.24), E.clone().sub(a), E.clone().addScaledVector(S, -ER * room), E.clone().addScaledVector(S, ER * 2.5), E.clone().addScaledVector(Y, ER * 1.45), E.clone().addScaledVector(Y, -ER * 1.45)];
    } else {
      d = nW.clone().multiplyScalar(Math.cos(.26)).addScaledVector(north, -Math.sin(.26)); up = north; tg = P.clone();
      pts = []; for (let i = 0; i < 12; i++) pts.push(P.clone().addScaledVector(north, .63 * Math.cos(i * Math.PI / 6)).addScaledVector(east, .63 * Math.sin(i * Math.PI / 6)));
    }
    if (user.yaw || user.pitch) {
      const r = new THREE.Vector3().crossVectors(up, d).normalize(), el = Math.asin(U.clamp(d.dot(up), -1, 1));
      const p = U.clamp(el + user.pitch, m === 'above' ? -.2 : -1.2, 1.45) - el;
      d = d.clone().applyAxisAngle(r, -p).applyAxisAngle(up, user.yaw);
    }
    const f = U.fit(cam, w, h, safe, pts, tg, d, up);
    return { d, up, tg: f.target, dist: f.dist * (m === 'orbit' ? 1.0 : 1.03) / user.zoom };
  }

  function update(s, dt) {
    time.value += s.still ? 0 : dt; flip = s.still || mode !== 'side' ? (s.flip ? -1 : 1) : U.damp(flip, s.flip ? -1 : 1, 3, dt); room = s.still ? (s.live ? 1.36 : 1.12) : U.damp(room, s.live ? 1.36 : 1.12, 3, dt);      // ლაივში ღამის მხარესაც უნდა დაეტიოს ქვეყნის ნიშანი
    E.copy(onOrbit(s.lam)); S.copy(E).multiplyScalar(-1 / ORB); earth.position.copy(E); eu.sun.value.copy(S);
    spin.rotation.y = s.gst * D; rays.position.copy(E); rays.rotation.y = Math.atan2(-S.z, S.x);
    eu.wN.value = .5 + .5 * Math.cos((s.day - 31) / 365 * 6.2832);
    scene.updateMatrixWorld(true);
    spot.getWorldPosition(P); nW.copy(P).sub(E).normalize(); east.set(1, 0, 0).applyQuaternion(spot.getWorldQuaternion(new THREE.Quaternion())); north.crossVectors(nW, east);
    k = Math.min(1, k + dt / dur);
    const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, b = view(mode);
    if (e < 1) {
      const a = view(prev); b.tg.lerpVectors(a.tg, b.tg, e); b.up = a.up.clone().lerp(b.up, e).normalize(); b.dist = Math.exp(U.lerp(Math.log(a.dist), Math.log(b.dist), e));
      const q = new THREE.Quaternion().setFromUnitVectors(a.d.clone().normalize(), b.d.clone().normalize()); b.d = a.d.clone().normalize().applyQuaternion(new THREE.Quaternion().slerp(q, e));
    }
    cam.position.copy(b.tg).addScaledVector(b.d, b.dist); cam.up.copy(b.up); cam.lookAt(b.tg); cam.updateMatrixWorld();

    const wt = m => (mode === m ? e : 0) + (prev === m && e < 1 ? 1 - e : 0);          // რამდენად ვართ ამ ხედში
    const O = mode === prev ? +(mode === 'orbit') : wt('orbit'), A = mode === prev ? +(mode === 'above') : wt('above'), C = 1 - O;
    const lv = s.level, hi = s.alt > -1.2;
    eu.latA.value = C * (1 - A * .6) * (lv > 1 ? .95 : .55); eu.eqA.value = lv === 3 ? C * .35 : 0; eu.term.value = U.lerp(.12, .95, Math.max(A, C * .55));
    eu.cloud.value = U.lerp(.78, .30, C) * U.lerp(1, .45, A); eu.pulse.value = s.still ? .5 : .5 + .5 * Math.sin(time.value * 3);
    pin.scale.setScalar(U.lerp(1.25, .8, C) * (1 - A) + .001); rose.visible = C > .02; roseMat.opacity = .9; rose.scale.setScalar(Math.max(.001, C)); rose.userData.tip.visible = A > .5;
    const q = s.still ? .5 : (time.value * .45) % 1; ripple.scale.setScalar(.12 + q * U.lerp(.62, .30, C)); ripple.material.opacity = (1 - q) * .9;
    ray.visible = hi && C > .05; ray.quaternion.setFromUnitVectors(Y, U.dir(s.az, Math.max(0, s.alt))); ray.scale.setScalar(Math.max(.001, C) * U.lerp(1.3, .54, A)); ray.position.y = .05;
    raysMat.uniforms.a.value = U.lerp(.30, .50, C) * (1 - A * .7);
    plumb.visible = lv > 1 && C > .4 && A < .5; ghosts.visible = O > .05; ticks.visible = O > .02; ringMat.uniforms.a.value = U.lerp(.30, 1, O) * (1 - A); ringMat.uniforms.E.value.copy(E); ringMat.uniforms.gap.value = ER * U.lerp(1.5, 1.02, O); axis.visible = A < .55;
    face.visible = lv === 1; face.position.copy(cam.position).normalize().multiplyScalar(SR * 1.02);
    ghosts.children.forEach(g => { const near = U.smooth(14, 30, Math.abs(U.wrap(g.userData.lam - s.lam, 360))) * O; g.children[0].material.opacity = .20 * near; g.children[1].material.opacity = .75 * near; });

    /* წარწერები */
    const short = w < 520, cm = s.month, ePx = E.clone().project(cam), eR = ER * h / (2 * Math.tan(cam.fov * D / 2) * cam.position.distanceTo(E));
    const pr = V();
    const facing = nW.dot(pr.copy(cam.position).sub(P).normalize()), tip = P.clone().addScaledVector(nW, U.lerp(.8, .55, C));
    lab.set('here', place.name, 'here');
    // წინა და უკანა მხარეს თარიღი დედამიწის გვერდით იწერება
    const back = Math.abs(Sun.cos(s.lam) + .1) > .32, boxes = []; if (A > .5) boxes.push(lab.put('here', P.clone().addScaledVector(north, -.11), cam, w, h, { a: (A - .5) * 2, dy: 6 }));
    else boxes.push(lab.put('here', tip, cam, w, h, { a: (facing > -.05 ? 1 : .45) * (1 - A * 2), dy: -16, top: safe.t * .6 }));
    // ბუნიობასთან ან ნაბუნიობასთან ახლოს მისი სახელი თარიღის ქვეშ იწერება
    const sized = e => { if (!e.w) { e.w = e.el.offsetWidth; e.h = e.el.offsetHeight; } return e; };
    const by = s.turns.find(t => Math.abs(U.wrap(t.lam - s.lam, 360)) < 20), hit = by && by.day === Math.floor(s.day), tiny = w < 430;
    const chip = sized(lab.set('now', by ? `${s.date}\n${hit ? (tiny ? by.word : w < 600 ? by.full.replace(' (', '\n(') : by.full) : `${by.word}: ${tiny ? by.date.replace(/([ა-ჰ]{3})[ა-ჰ]*$/, '$1') : by.date}`}` : s.date, by ? 'now two' : 'now')), more = by ? chip.h - 25 : 0;
    const cx = (ePx.x > .3 ? -1 : ePx.x < -.3 ? 1 : Sun.cos(s.lam) > 0 === ePx.x > .02 ? -1 : 1) * (eR + chip.w / 2 + 6), nm = boxes[0], ex = (ePx.x * .5 + .5) * w, ey = (-ePx.y * .5 + .5) * h; let cy = Sun.cos(s.lam) > 0 ? 2 : eR * .55;
    if (nm && Math.abs(nm.x - ex - cx) < (nm.w + chip.w) / 2 + 2 && Math.abs(nm.y - ey - cy) < (nm.h + chip.h) / 2 + 2) cy = nm.y - ey + (nm.h + chip.h) / 2 + 3;          // თარიღი ქვეყნის სახელს არ უნდა ფარავდეს
    boxes.push(back ? lab.put('now', E, cam, w, h, { a: U.clamp(O * 2 - 1), dx: cx, dy: cy, bottom: safe.b }) : lab.put('now', E, cam, w, h, { a: U.clamp(O * 2 - 1), dy: eR + (by ? 10 : 13) + more / 2, bottom: safe.b * .55 }));
    if (s.tip && O > .9 && !back) { lab.set('tip', s.touch ? 'გადამწიე თითით' : 'გადამწიე მაუსით', 'tag'); boxes.push(lab.put('tip', E, cam, w, h, { dy: eR + (by ? 37 : 41) + more, bottom: safe.b * .55 })); } else lab.hide('tip');
    const free = (id, p, tries, o = {}) => {                                    // წარწერას იმ ადგილას სვამს, სადაც სხვას არ ეფარება
      for (const [dx, dy] of tries) { const r = lab.put(id, p, cam, w, h, { ...o, dx, dy }); if (!r) return; if (!boxes.some(b => b && Math.abs(b.x - r.x) < (b.w + r.w) / 2 + 2 && Math.abs(b.y - r.y) < (b.h + r.h) / 2 + 1)) { boxes.push(r); return; } }
      lab.hide(id);
    };
    // ორბიტის ოთხი მთავარი წერტილი: გვერდებზე წარწერა წრის შიგნითაა, წინ და უკან კი გარეთ. დედამიწას და მზეს შეძლებისდაგვარად არ ეფარება
    const rt = V(1, 0, 0).applyQuaternion(cam.quaternion), fw = V(0, 0, -1).applyQuaternion(cam.quaternion), px = q => ({ x: (q.x * .5 + .5) * w, y: (-q.y * .5 + .5) * h }), size = (q, r) => r * h / (2 * Math.tan(cam.fov * D / 2) * cam.position.distanceTo(q));
    const balls = [{ ...px(ePx), r: eR }, { ...px(pr.set(0, 0, 0).project(cam)), r: size(V(), SR) }], over = b => balls.some(o => Math.hypot(Math.max(0, Math.abs(b.x - o.x) - b.w / 2), Math.max(0, Math.abs(b.y - o.y) - b.h / 2)) < o.r);
    const busy = b => boxes.some(o => o && Math.abs(o.x - b.x) < (o.w + b.w) / 2 + 2 && Math.abs(o.y - b.y) < (o.h + b.h) / 2 + 1), ceil = tiny ? safe.t - 14 : safe.t;
    s.turns.forEach((t, i) => {
      const id = 't' + i, p = onOrbit(t.lam), sx = p.dot(rt) / ORB, end = Math.abs(sx) > .72, two = '(მზებუდობა)'; if (O < .02 || t === by) { lab.hide(id); return; }
      const text = tiny ? t.word : !end ? (t.solstice ? `${t.full}\n${t.date}` : `${t.name}, ${t.date}`) : w < 600 ? [t.word, t.solstice && two, t.date].filter(Boolean).join('\n') : `${t.name}\n${t.solstice ? two + ' ' : ''}${t.date}`;
      const e = sized(lab.set(id, text, text.includes('\n') ? 'key' : 'key one')), g = size(p, .52) + 6, c = px(pr.copy(p).project(cam)), x = -Math.sign(sx) * (g + e.w / 2), v = p.dot(fw) < 0 ? 1 : -1, y = v * (g + e.h / 2), u = balls[0].y > c.y ? -1 : 1, z = u * (g + e.h / 2);
      const tries = (end ? [[x, 0], [0, z], [x, u * e.h * .9], [0, -z], [x, -u * e.h * .9]] : [[0, y], [e.w * .6, y], [-e.w * .6, y], [0, y + v * e.h], [e.w * .6, y + v * e.h], [-e.w * .6, y + v * e.h]])
        .map(([dx, dy]) => ({ dx, dy, x: U.clamp(c.x + dx, e.w / 2 + 6, w - e.w / 2 - 6), y: U.clamp(c.y + dy, e.h / 2 + 6 + ceil, h - e.h / 2 - 6 - safe.b), w: e.w, h: e.h }));
      let n = tries.findIndex(b => !busy(b) && !over(b)); if (n < 0) n = tries.findIndex(b => !busy(b));
      if (n !== e.slot) { e.slot = n; e.wait = s.still ? 0 : .16; lab.hide(id); }                 // ადგილს რომ იცვლის, ჯერ ქრება და მერე ჩნდება
      if (n < 0) return; boxes.push(tries[n]); if (e.wait > 0) { e.wait -= dt; return; }
      lab.put(id, p, cam, w, h, { a: O, dx: tries[n].dx, dy: tries[n].dy, top: ceil, bottom: safe.b });
    });
    for (let m = 0; m < 12; m++) {
      const id = 'm' + m, p = onOrbit(monthLam[m], ORB - 2.95 + .7 * Math.abs(Sun.cos(monthLam[m]))), e = lab.set(id, short ? months[m].slice(0, 3) : months[m], 'mon'); pr.copy(p).project(cam); if (!e.w) { e.w = e.el.offsetWidth; e.h = e.el.offsetHeight; }
      const dx = (pr.x - ePx.x) * w / 2, dy = (pr.y - ePx.y) * h / 2, x = (pr.x * .5 + .5) * w, y = (-pr.y * .5 + .5) * h, a = m === cm ? 0 : O * U.smooth(eR * .95, eR * 1.45, Math.hypot(dx, dy));
      const t = [0, -9, 9, -16, 16].find(d => !boxes.some(b => b && Math.abs(b.x - x) < (b.w + e.w) / 2 + 3 && Math.abs(b.y - y - d) < (b.h + e.h) / 2 - 2));
      if (a < .02 || t === undefined) lab.hide(id); else boxes.push(lab.put(id, p, cam, w, h, { a, dy: t, keep: false }));
    }
    [['ჩრდილოეთი', 0], ['აღმოსავლეთი', 90], ['სამხრეთი', 180], ['დასავლეთი', 270]].forEach(([t, az], i) => { lab.set('c' + i, t, 'car');
      free('c' + i, P.clone().addScaledVector(nW, .06).addScaledVector(north, Sun.cos(az) * (az ? .53 : .60)).addScaledVector(east, Sun.sin(az) * .54), az % 180 ? [[0, 17], [0, -17]] : [[0, 0], [0, 18]], { a: Math.max(0, A * 2 - 1), bottom: safe.b * .5 }); });
    lab.set('axis', lv === 3 ? 'ღერძი: 23,4°' : 'დედამიწის ღერძი', 'tag');
    const pole = V(0, Math.cos(EPS), -Math.sin(EPS)), axA = lv > 1 ? C * (1 - A * 1.6) : 0, n0 = boxes.length;
    free('axis', E.clone().addScaledVector(pole, ER + 1.02), [[0, -8], [64, -8], [-64, -8]], { a: axA });
    if (boxes.length === n0 && axA > .02) free('axis', E.clone().addScaledVector(pole, -ER - .8), [[0, 12]], { a: axA, bottom: safe.b });
    const dusk = s.alt < 12 && s.alt > -8; lab.set('dawn', s.H < 0 ? 'გათენების ხაზი' : 'დაღამების ხაზი', 'tag gold');
    if (A > .5 && dusk) {                                                        // დღისა და ღამის საზღვარი, ქვეყნის სამხრეთით
      const o = new THREE.Vector3().crossVectors(S, nW).normalize(); if (o.dot(north) > 0) o.negate();
      const base = P.clone().sub(E).addScaledVector(S, -P.clone().sub(E).dot(S)).normalize(), at = r => base.clone().multiplyScalar(Math.cos(r)).addScaledVector(o, Math.sin(r)).multiplyScalar(ER).add(E);
      free('dawn', at(.34), [[78, 0], [-78, 0], [78, 26], [-78, 26], [78, -26]], { a: (A - .5) * 2, bottom: safe.b });
    } else lab.hide('dawn');
  }

  return {
    scene, cam, update, setPlace,
    size(W, H, s) { w = W; h = H; safe = s; U.shift(cam, W, H, s); cam.updateProjectionMatrix(); lab.stale(); },
    go(m, t = 1.6) { if (m === mode) return; prev = mode; mode = m; k = 0; dur = t; user.yaw = user.pitch = 0; user.zoom = 1; },
    jump(m) { mode = prev = m; k = 1; },
    stale() { lab.stale(); },
    get mode() { return mode; },
    turn(dx, dy) { user.yaw -= dx * .006; user.pitch += dy * .005; user.pitch = U.clamp(user.pitch, -1.2, 1.2); },
    zoom(f) { user.zoom = U.clamp(user.zoom * f, .6, 3); },
    reset() { user.yaw = user.pitch = 0; user.zoom = 1; },
    // თითი დედამიწას მოხვდა? (ორბიტაზე გადასაადგილებლად)
    hit(x, y) {
      if (mode !== 'orbit' || k < 1) return false;
      const p = E.clone().project(cam), r = ER * h / (2 * Math.tan(cam.fov * D / 2) * cam.position.distanceTo(E));
      return Math.hypot((p.x * .5 + .5) * w - x, (-p.y * .5 + .5) * h - y) < Math.max(r * 1.15, 34);
    },
    // ეკრანის წერტილი → ადგილი ორბიტაზე (მზის გრძედი)
    lamAt(x, y) {
      const c = new THREE.Raycaster(); c.setFromCamera(new THREE.Vector2(x / w * 2 - 1, 1 - y / h * 2), cam);
      const q = c.ray.intersectPlane(new THREE.Plane(Y, 0), V()); return q ? Sun.mod(Math.atan2(q.z, -q.x) / D, 360) : null;
    },
  };
}
