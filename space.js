/* კოსმოსის ხედი: მზე ცენტრში, დედამიწა ორბიტაზე, დახრილი ღერძი, მონიშნული ქვეყანა, მეზობელი პლანეტები და მთელი მზის სისტემა.
   ზომები და მანძილები პირობითია; მიმართულებები და ღერძების დახრა ნამდვილია. */
function makeSpace(images, labelBox) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), D = Math.PI / 180;
  const ORB = 7, ER = 1.7, SR = 1.15, MINI = .7, EPS = 23.44 * D, MO = 3.5, ME = .5, MR = ER * ME * .2725;          // მთვარის ხედი: ორბიტა, დედამიწის მასშტაბი და მთვარე (ზომები ნამდვილ პროპორციაშია, მანძილი არა)
  /* პლანეტების ადგილი და ზომა ორ მასშტაბში: ორბიტის ხედი (o) და მთელი სისტემა (s). ორბიტის ხედში პლანეტები პატარა დედამიწებთან ნამდვილ პროპორციაშია */
  const PLACE = { mercury: { o: 2.3, s: 1.7, r: .13 }, venus: { o: 4.15, s: 2.45, r: .2 }, earth: { o: ORB, s: 3.25, r: .21 }, mars: { o: 9.45, s: 4.0, r: .155 }, jupiter: { o: 13, s: 5.6, r: .62 }, saturn: { o: 17, s: 7.6, r: .5 }, uranus: { o: 21, s: 9.3, r: .35 }, neptune: { o: 25, s: 10.6, r: .34 } };
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 400), lab = U.labels(labelBox);
  scene.background = new THREE.Color('#070b1c');

  /* ვარსკვლავები */
  {
    const r = U.rng(11), n = 5200, p = [], c = [];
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
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), ringMat), ticks = new THREE.Group(), minis = new THREE.Group(), arrows = new THREE.Group(); scene.add(ring, ticks, minis, arrows);

  /* ბურთი რუკით: ყველა სხვა პლანეტა და პატარა დედამიწები */
  const plain = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); plain.needsUpdate = true;
  const RA = `float ra(float r){float w=fwidth(r),c=smoothstep(1.24,1.30,r)*(1.-smoothstep(1.50,1.53,r))*.24,b=smoothstep(1.52,1.57,r)*(1.-smoothstep(1.94,1.96,r))*.95,a=smoothstep(2.02,2.04,r)*(1.-smoothstep(2.25,2.27,r))*.74;
      float s=.5+.5*sin(r*150.)*sin(r*67.+1.3);return (c+b+a)*mix(.9,.78+.24*s,clamp(1.2-w*70.,0.,1.));}`;
  const BALL = new THREE.SphereGeometry(1, 64, 40);
  const ballMat = (color, rim, map, cloud = 0) => new THREE.ShaderMaterial({
    uniforms: { map: { value: map || plain }, tint: { value: new THREE.Color(map ? '#fff' : color) }, rim: { value: new THREE.Color(rim) }, sun: { value: V(1, 0, 0) }, amb: { value: .3 }, pole: { value: V(0, 1, 0) }, ringed: { value: 0 }, more: { value: cloud ? eu.more.value : plain }, cloud: { value: cloud } },
    vertexShader: 'varying vec2 u;varying vec3 n,w;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform sampler2D map,more;uniform vec3 tint,rim,sun,pole;uniform float amb,ringed,cloud;varying vec2 u;varying vec3 n,w;${RA}
      void main(){vec3 N=normalize(n),E=normalize(cameraPosition-w),c=texture2D(map,u).rgb*tint;if(cloud>0.)c=mix(c,vec3(1.),texture2D(more,u).r*cloud);float d=dot(N,sun),l=smoothstep(-.10,.24,d),k=l*(.36+.70*pow(max(d,0.),.7));
        float q=dot(sun,pole),t=-dot(N,pole)/(abs(q)<.02?.02:q),r=length(N+sun*t);k*=1.-.6*ringed*step(0.,t)*ra(r);          /* რგოლების ჩრდილი */
        vec3 o=c*(k+amb*(1.-l*.6));float f=1.-max(dot(N,E),0.);o+=rim*pow(f,2.8)*(.05+.7*l);gl_FragColor=vec4(o,1.);
        #include <colorspace_fragment>
      }` });
  const RIM = { mercury: '#1c1a18', venus: '#8a6a30', earth: '#2f74e0', mars: '#7a3418', jupiter: '#6b4a2a', saturn: '#7a6230', uranus: '#3f9ca6', neptune: '#2b5ec0' };
  /* ორბიტის ხაზი: ერთნაირი სისქე ყველა მანძილზე, პლანეტის უკან კვალი უფრო ნათელია და ჩანს, საით მიდის */
  const PATH = new THREE.RingGeometry(.93, 1.07, 200, 1), dpr = { value: 1 };
  const pathMat = color => new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(color) }, a: { value: 0 }, at: { value: 0 }, dpr }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 col;uniform float a,at,dpr;varying vec2 q;void main(){float r=length(q),l=1.-smoothstep(.45,1.25,abs(r-1.)/(fwidth(r)*dpr)),b=mod(at-atan(q.y,q.x),6.283185)/6.283185;gl_FragColor=vec4(col,l*a*(.34+.66*exp(-b*5.)));
      #include <colorspace_fragment>
    }` });
  const ringOf = kind => { const m = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.3, 128, 1), new THREE.ShaderMaterial({ uniforms: { sun: { value: V(1, 0, 0) }, c: { value: V() }, R: { value: 1 }, amb: { value: .2 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying float r;varying vec3 w;void main(){r=length(position.xy);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `uniform vec3 sun,c;uniform float R,amb;varying float r;varying vec3 w;${RA}
        void main(){vec3 v=(w-c)/R;float t=dot(v,sun),sh=t<0.?smoothstep(.96,1.04,length(v-sun*t)):1.;
          ${kind === 'saturn' ? 'float a=ra(r);vec3 k=mix(vec3(.46,.36,.22),vec3(.90,.78,.55),smoothstep(1.3,1.8,r)*(1.-.25*step(2.,r)));' : 'float f=fwidth(r),a=.62*(1.-smoothstep(.006,.014+f,abs(r-2.)))+.16*(1.-smoothstep(.05,.07+f,abs(r-1.70)));vec3 k=vec3(.62,.74,.78);'}
          gl_FragColor=vec4(k*(amb+(1.-amb)*sh),a);
          #include <colorspace_fragment>
        }` })); m.rotation.x = -Math.PI / 2; return m; };
  const stickMat = basic('#ffffff', { transparent: true, opacity: .92 }), pole3 = p => V(...Planets.pole(p));
  const pl = Planets.list.map(p => {
    const o = { p, id: p.id, at: PLACE[p.id], earth: p.id === 'earth', path: new THREE.Mesh(PATH, pathMat(p.color)), pos: V(), sun: V(1, 0, 0), pole: pole3(p), R: 1, side: 1, lon: 0, turn: .6 };
    o.path.rotation.x = -Math.PI / 2; scene.add(o.path); if (o.earth) return o;
    o.g = new THREE.Group(); o.ax = new THREE.Group(); o.mat = ballMat(p.color, RIM[p.id]); o.body = new THREE.Mesh(BALL, o.mat); o.ax.quaternion.setFromUnitVectors(Y, o.pole); o.ax.add(o.body); o.g.add(o.ax); scene.add(o.g); o.mat.uniforms.pole.value.copy(o.pole);
    o.axis = new THREE.Group(); for (const q of [1, -1]) { const a = stick(.017, .36, stickMat); a.position.y = q * 1.17; o.axis.add(a); } o.ax.add(o.axis);
    if (p.id === 'saturn' || p.id === 'uranus') { o.rings = ringOf(p.id); o.ax.add(o.rings); o.mat.uniforms.ringed.value = p.id === 'saturn' ? 1 : 0; } o.wide = p.id === 'saturn' ? 2.27 : p.id === 'uranus' ? 1.35 : 1;
    return o;
  }), byId = Object.fromEntries(pl.map(o => [o.id, o]));
  /* შესადარებელი დედამიწა: არჩეული პლანეტის გვერდით, ნამდვილ პროპორციაში */
  const cmp = { g: new THREE.Group(), t: new THREE.Group(), mat: ballMat('#fff', RIM.earth, eu.day.value, .75), pos: V(), R: 1 }; cmp.body = new THREE.Mesh(BALL, cmp.mat); cmp.t.rotation.x = -EPS; cmp.t.add(cmp.body); cmp.g.add(cmp.t); scene.add(cmp.g);
  /* ასტეროიდების სარტყელი მარსსა და იუპიტერს შორის */
  const belt = (() => { const r = U.rng(5), p = []; for (let i = 0; i < 900; i++) { const a = r() * 6.283, q = 4.42 + (r() + r()) * .19; p.push(Math.cos(a) * q, (r() - .5) * .1, Math.sin(a) * q); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, color: '#c9b79c', transparent: true, opacity: 0, depthWrite: false })); scene.add(m); return m; })();
  /* მთვარის ხედი: დედამიწა შუაში, მთვარე თავის გზაზე, ოთხი მთავარი ადგილი, მზის სინათლე და მზერის ხაზი */
  const mg = new THREE.Group(), mPath = new THREE.Mesh(PATH, pathMat('#cfdaf5')), ghosts = [], INC = 5.145, moonMat = ballMat('#b9b7b2', '#59607a'), moon = new THREE.Mesh(BALL, moonMat), mBeams = new THREE.Group(); scene.add(mg); mg.add(mPath, moon, mBeams); moonMat.uniforms.amb.value = .05; mPath.scale.setScalar(MO); mPath.renderOrder = 1;
  for (let i = 0; i < 4; i++) { const m = ballMat('#b9b7b2', '#59607a'), g = new THREE.Mesh(BALL, m); m.uniforms.amb.value = .07; g.userData = { m, r: 0 }; ghosts.push(g); mg.add(g); }
  const dash = (color, dir) => new THREE.ShaderMaterial({ uniforms: { t: time, a: { value: .6 }, col: { value: new THREE.Color(color) }, len: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float len;varying float y;void main(){y=(position.y+.5)*len;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,a,len;uniform vec3 col;varying float y;void main(){float s=fract(y*1.5${dir}t*.8),k=smoothstep(0.,.14,s)*smoothstep(.66,.42,s)*smoothstep(0.,.35,y)*smoothstep(0.,.35,len-y);gl_FragColor=vec4(col*k*a,1.);
      #include <colorspace_fragment>
    }` });
  const beamMat = dash('#ffbe45', '-'), lookMat = dash('#bcd0ff', '-'), tipMat = basic('#ffc14d', { transparent: true }), ROD = new THREE.CylinderGeometry(1, 1, 1, 6, 1), sight = new THREE.Mesh(ROD, lookMat); mg.add(sight);
  for (const z of [-3, -1.5, 0, 1.5, 3]) { const a = Math.sqrt(MO * MO - z * z) + .55, b = 6.45, m = new THREE.Mesh(ROD, beamMat); m.rotation.z = Math.PI / 2; m.scale.set(.019, b - a, .019); m.position.set((a + b) / 2, 0, z); const t = new THREE.Mesh(new THREE.ConeGeometry(.075, .24, 14), tipMat); t.rotation.z = Math.PI / 2; t.position.set(a - .02, 0, z); mBeams.add(m, t); }
  beamMat.uniforms.len.value = 2.6; const eyeScene = new THREE.Scene(), eyeCam = new THREE.OrthographicCamera(-1.3, 1.3, 1.3, -1.3, -1, 1), eye = U.moonDisc(1); eyeScene.add(eye.mesh);
  const toDir = (lon, lat) => V(Sun.cos(lat) * Sun.cos(lon), Sun.sin(lat), -Sun.cos(lat) * Sun.sin(lon));          // ეკლიპტიკური კუთხეები → მიმართულება სცენაში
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
    minis.clear(); keyLam = [0, 90, 180, 270];
    for (const l of keyLam) {                                     // ბუნიობისა და ნაბუნიობის დედამიწები: ღერძი ყველგან ერთსა და იმავე მხარეს იხრება
      const g = new THREE.Group(), t = new THREE.Group(), q = onOrbit(l), m = ballMat('#fff', RIM.earth, eu.day.value, .5), sun = q.clone().normalize().negate(); g.position.copy(q); g.userData = { lam: l, m, r: 1 };
      m.uniforms.sun.value.copy(sun); m.uniforms.amb.value = .16; t.rotation.x = -EPS; g.add(t);
      // ადგილი განათებულ მხარეს და შეძლებისდაგვარად ჩვენკენაა შებრუნებული
      const b = l === 180 ? V(.45, 0, -1) : sun.clone().add(V(1, 0, 0)).normalize(), body = new THREE.Mesh(BALL, m), dot = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 10), basic('#ff2f3d')); body.rotation.y = Math.atan2(-b.z, b.x) - p.lon * D;
      dot.position.set(Sun.cos(p.lat) * Sun.cos(p.lon), Sun.sin(p.lat), -Sun.cos(p.lat) * Sun.sin(p.lon)); body.add(dot); const a = stick(.034, 2.9, stickMat); t.add(body, a); minis.add(g);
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
    const b = BORDERS[p.land || p.id]; let a = [999, 999, -999, -999]; if (!b) { eu.box.value.set(0, 0, .001, .001); eu.fill.value = 0; return; }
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

  {                                                               // მოძრაობის მიმართულება: ისრები, რომლებიც ეკრანზე ყოველთვის მკაფიოა
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; g.lineCap = g.lineJoin = 'round'; for (const [col, lw] of [['#070b1c', 20], ['#ffffff', 10]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(22, 13); g.lineTo(43, 32); g.lineTo(22, 51); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; for (let i = 0; i < 8; i++) arrows.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })));
  }

  /* კამერა: system = მთელი სისტემა, planet:… = ერთი პლანეტა ახლოდან, orbit = დედამიწის გზა, side = დედამიწა გვერდიდან, above = ქვეყნის თავზე */
  let w = 1, h = 1, safe = { t: 0, r: 0, b: 0, l: 0 }, room1 = safe, room2 = safe, room3 = safe, room4 = safe, lens = 32, heads = [], mode = 'orbit', prev = 'orbit', k = 1, dur = 1.6, flip = 1, room = 1.12, es = 1, nb = 0;
  const user = { yaw: 0, pitch: 0, zoom: 1 }, E = V(), S = V(), P = V(), nW = V(), north = V(), east = V();
  const circle = (r, y) => { const o = []; for (let i = 0; i < 24; i++) { const q = onOrbit(i * 15, r); o.push(q.clone().setY(y), q.setY(-y)); } return o; };
  const ringPts = () => [...circle(ORB + ER * .95, ER * .8), ...circle(U.lerp(ORB + ER * .95, PLACE.mars.o + .4, nb), .3)], sysPts = circle(PLACE.neptune.s + .36, .34);
  const moonPts = () => { const o = []; for (let i = 0; i < 24; i++) o.push(E.clone().addScaledVector(toDir(i * 15, 0), MO + MR + .16)); o.push(E.clone().addScaledVector(S, 6.5)); return o; };
  const inSys = m => m === 'system' || m.startsWith('planet:'), faceOf = m => m.startsWith('planet:') ? byId[m.slice(7)] : null;
  function view(m) {
    let d, up = Y, tg, pts;
    if (m === 'orbit') {
      const q = (h - safe.t - safe.b) / (w - safe.l - safe.r); let el = 30; for (let i = 0; i < 4; i++) el = Math.asin(U.clamp(q * 1.145 - .158 * Sun.cos(el), .1, .95)) / D; el = U.clamp(el, 24, 56);
      d = V(Sun.cos(el), Sun.sin(el), 0); tg = V(0, 0, 0); pts = ringPts();
    } else if (m === 'system') {
      const el = U.clamp(Math.asin(U.clamp((h - safe.t - safe.b) / (w - safe.l - safe.r) * 1.02 - .04, .1, .92)) / D, 23, 64);
      d = V(Sun.cos(el), Sun.sin(el), 0); tg = V(0, 0, 0); pts = sysPts;
    } else if (faceOf(m)) {                                       // პლანეტა განათებული მხრიდან, გვერდით დედამიწა ზომის შესადარებლად
      const o = faceOf(m), c = o.pos, R = o.R; d = o.sun.clone().applyAxisAngle(Y, .7 * o.side).multiplyScalar(Math.cos(.2)).addScaledVector(Y, Math.sin(.2)).normalize(); tg = c.clone();
      const rt = new THREE.Vector3().crossVectors(Y, d).normalize(), wide = R * (o.wide || 1), top = R * (o.id === 'saturn' ? 1.74 : o.id === 'uranus' ? 2.34 : 1.64), box = (q, a, b) => [q.clone().addScaledVector(rt, a), q.clone().addScaledVector(rt, -a), q.clone().addScaledVector(Y, b), q.clone().addScaledVector(Y, -b)]; pts = box(c, wide, top);
      if (!o.earth) { const Re = R / o.p.size, x = wide + Re + Math.min(R, Re) * .3 + R * .14; pts.push(...box(c.clone().addScaledVector(rt, x), Re, Re * 1.12)); }
    } else if (m === 'moon') {                                      // მზე ყოველთვის მარჯვნივაა, ზემოდან ვუყურებთ
      const el = U.clamp(Math.asin(U.clamp(((h - safe.t - safe.b) / (w - safe.l - safe.r) * 10.3 - 1.5) / (2 * MO), .1, .93)) / D, 17, 60);
      d = new THREE.Vector3().crossVectors(S, Y).multiplyScalar(Sun.cos(el)).addScaledVector(Y, Sun.sin(el)); tg = E.clone(); pts = moonPts();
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
    k = Math.min(1, k + dt / dur); const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const wt = f => mode === prev || e >= 1 ? +f(mode) : (f(mode) ? e : 0) + (f(prev) ? 1 - e : 0);          // რამდენად ვართ ამ ხედში
    const O = wt(m => m === 'orbit'), A = wt(m => m === 'above'), Z = wt(inSys), F = wt(m => !!faceOf(m)), mo = wt(m => m === 'moon'), C = U.clamp(1 - O - Z - mo); nb = s.still ? +s.nb : U.damp(nb, +s.nb, 5, dt); const near3 = O * nb;          // near3: მეზობელი პლანეტები ორბიტაზე მხოლოდ მაშინ, როცა ჩართულია
    { const q = O + wt(m => m === 'system'), f = n => U.lerp(U.lerp(U.lerp(room2[n], room1[n], q), room3[n], F), room4[n], mo); safe = { t: f('t'), r: f('r'), b: f('b'), l: f('l') }; cam.fov = U.lerp(lens, 19, F); U.shift(cam, w, h, safe); cam.updateProjectionMatrix(); }          // ორბიტებს მეტი სივრცე აქვს, ვიდრე ახლო ხედს
    /* პლანეტების ადგილები: მასშტაბი ორბიტის ხედიდან სისტემისკენ იცვლება */
    es = U.lerp(1, PLACE.earth.r / ER, Z) * U.lerp(1, ME, mo); const eR0 = U.lerp(U.lerp(ORB, PLACE.earth.s, Z), 9.6, mo);
    E.copy(onOrbit(s.lam, eR0)); S.copy(E).normalize().negate(); earth.position.copy(E); { const o = faceOf(mode), q = 1 - F * +(!!o && !o.earth && (e >= 1 || faceOf(prev) !== byId.earth)); earth.visible = q > .02; earth.scale.setScalar(es * Math.max(.02, q)); } eu.sun.value.copy(S);
    for (const o of pl) {
      const far = o.at.o > 10, r = U.lerp(o.at.o, o.at.s, Z); o.lon = o.earth ? s.lam + 180 : Planets.at(o.id, s.ms).lon; o.pos.set(Sun.cos(o.lon) * r, 0, -Sun.sin(o.lon) * r); o.sun.copy(o.pos).normalize().negate(); o.R = o.earth ? ER * es : U.lerp(far ? .01 : o.p.size * MINI, o.at.r, Z);
      const mu = o.path.material.uniforms, hot = faceOf(mode) === o ? F : 0; o.path.scale.setScalar(r); mu.at.value = o.lon * D; mu.a.value = o.earth ? Z * .9 : (far ? 0 : near3 * .62) + Z * U.lerp(.72, .5 + .5 * hot, F); o.path.visible = mu.a.value > .02; if (o.earth) continue;
      const show = 1 - F * +(faceOf(mode) !== o && (e >= 1 || faceOf(prev) !== o)); o.g.visible = (far ? Z > .02 : near3 + Z > .02) && show > .02; if (!o.g.visible) continue; o.g.position.copy(o.pos); o.ax.scale.setScalar(o.R * show * (far ? 1 : U.smooth(0, .25, near3 + Z))); o.body.rotation.y = time.value * o.p.spin + o.turn; o.mat.uniforms.sun.value.copy(o.sun); o.mat.uniforms.amb.value = U.lerp(U.lerp(.2, .46, Z), .05, hot); o.axis.visible = hot > .3 && s.level > 1;
      if (o.rings) { const ru = o.rings.material.uniforms; ru.sun.value.copy(o.sun); ru.c.value.copy(o.pos); ru.R.value = o.R; ru.amb.value = U.lerp(.45, .12, hot); }
    }
    belt.visible = Z > .02; belt.material.opacity = .55 * Z * (1 - F * .5); belt.scale.setScalar(U.lerp(1.6, 1, Z)); belt.rotation.y = s.still ? 0 : time.value * .004;
    spin.rotation.y = s.gst * D; rays.position.copy(E); rays.rotation.y = Math.atan2(-S.z, S.x); rays.scale.setScalar(es); rays.visible = Z + mo < .5;
    { const q = Math.max(.001, U.lerp(1, .8, Z) * (1 - F) * U.lerp(1, 2.9, mo)); sun.scale.setScalar(q); halo.scale.setScalar(9 * q * U.lerp(1, .56, mo)); face.scale.setScalar(SR * 1.75 * q); }
    ring.scale.set(eR0 / ORB, 1, eR0 / ORB); for (const g of [ticks, minis, arrows]) g.scale.setScalar(eR0 / ORB);          // ორბიტასთან ერთად ყველაფერი ერთნაირად იცვლის ზომას
    eu.wN.value = .5 + .5 * Math.cos((s.day - 31) / 365 * 6.2832);
    /* მთვარე: ნამდვილი გრძედი და განედი; ოთხი მთავარი ადგილი მზის მიმართ 0°, 90°, 180° და 270°-ზეა */
    mg.visible = mo > .02 && !!s.moon; if (mg.visible) {
      const m = s.moon, grow = U.smooth(.15, .85, mo), lat = L => Math.asin(Sun.sin(INC) * Sun.sin(L - m.node)) / D, put = (g, L, B, r) => { g.position.copy(toDir(L, B)).multiplyScalar(MO); g.rotation.y = Math.atan2(g.position.z, -g.position.x); g.scale.setScalar(Math.max(.001, r)); };
      mg.position.copy(E); put(moon, m.lon, m.lat, MR * 1.12 * grow); moonMat.uniforms.sun.value.copy(S);
      ghosts.forEach((g, i) => { const L = s.lam + i * 90, r = MR * .9 * grow * U.smooth(9, 17, Math.abs(U.wrap(m.D - i * 90, 360))); g.userData.r = r; g.visible = r > .01; put(g, L, lat(L), r); g.userData.m.uniforms.sun.value.copy(S); });
      mPath.quaternion.setFromAxisAngle(toDir(m.node, 0), INC * D).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2)); mPath.material.uniforms.a.value = grow * .95; mPath.material.uniforms.at.value = m.lon * D; mBeams.rotation.y = Math.atan2(-S.z, S.x); beamMat.uniforms.a.value = .95 * grow; tipMat.opacity = .9 * grow;
    }
    scene.updateMatrixWorld(true);
    spot.getWorldPosition(P); nW.copy(P).sub(E).normalize(); east.set(1, 0, 0).applyQuaternion(spot.getWorldQuaternion(new THREE.Quaternion())); north.crossVectors(nW, east);
    const b = view(mode);
    if (e < 1) {
      const a = view(prev), hop = faceOf(mode) && faceOf(prev) ? a.tg.distanceTo(b.tg) * .8 * Math.sin(Math.PI * e) : 0; b.tg.lerpVectors(a.tg, b.tg, e); b.up = a.up.clone().lerp(b.up, e).normalize(); b.dist = Math.exp(U.lerp(Math.log(a.dist), Math.log(b.dist), e)) + hop;
      const q = new THREE.Quaternion().setFromUnitVectors(a.d.clone().normalize(), b.d.clone().normalize()); b.d = a.d.clone().normalize().applyQuaternion(new THREE.Quaternion().slerp(q, e));
    }
    cam.position.copy(b.tg).addScaledVector(b.d, b.dist); cam.up.copy(b.up); cam.lookAt(b.tg); cam.updateMatrixWorld();
    { const o = faceOf(mode); cmp.g.visible = !!o && !o.earth; if (cmp.g.visible) {
      const R = o.R, Re = R / o.p.size, dd = o.sun.clone().applyAxisAngle(Y, .7 * o.side), rt = new THREE.Vector3().crossVectors(Y, dd).normalize(); cmp.R = Re; cmp.pos.copy(o.pos).addScaledVector(rt, R * (o.wide || 1) + Re + Math.min(R, Re) * .3 + R * .14);
      cmp.g.position.copy(cmp.pos); cmp.g.scale.setScalar(Re * U.smooth(.55, 1, e)); cmp.mat.uniforms.sun.value.copy(o.sun); cmp.mat.uniforms.amb.value = .06; cmp.body.rotation.y = Math.atan2(-dd.z, dd.x) - s.place.lon * D + .35; } }

    const lv = s.level, hi = s.alt > -1.2;
    eu.latA.value = C * (1 - A * .6) * (lv > 1 ? .95 : .55); eu.eqA.value = lv === 3 ? C * .35 : 0; eu.term.value = U.lerp(.12, .95, Math.max(A, C * .55));
    eu.cloud.value = U.lerp(.78, .30, C) * U.lerp(1, .45, A); eu.pulse.value = s.still ? .5 : .5 + .5 * Math.sin(time.value * 3);
    pin.scale.setScalar(U.lerp(U.lerp(1.25, .8, C), 2, mo) * (1 - A) + .001); rose.visible = C > .02; roseMat.opacity = .9; rose.scale.setScalar(Math.max(.001, C)); rose.userData.tip.visible = A > .5;
    const q = s.still ? .5 : (time.value * .45) % 1; ripple.scale.setScalar(.12 + q * U.lerp(.62, .30, C)); ripple.material.opacity = (1 - q) * .9;
    ray.visible = hi && C > .05; ray.quaternion.setFromUnitVectors(Y, U.dir(s.az, Math.max(0, s.alt))); ray.scale.setScalar(Math.max(.001, C) * U.lerp(1.3, .54, A)); ray.position.y = .05;
    raysMat.uniforms.a.value = U.lerp(.30, .50, C) * (1 - A * .7) * (1 - mo);
    const big = w > 860 && O > .5;                                                    // დიდ ხედში ორბიტაზეც ჩანს დახრის კუთხე
    plumb.visible = lv > 1 && (C > .4 || big) && A < .5; minis.visible = O > .02; ticks.visible = O > .02; ringMat.uniforms.a.value = (U.lerp(.30, 1, O) * (1 - Z) + Z * .8 * (1 - F)) * (1 - A) * (1 - mo); ringMat.uniforms.E.value.copy(E); ringMat.uniforms.gap.value = ER * es * U.lerp(1.5, 1.02, O); axis.visible = A < .55;
    face.visible = lv === 1; face.position.copy(cam.position).normalize().multiplyScalar(SR * 1.02 * sun.scale.x);
    minis.children.forEach(g => { const r = MINI * U.smooth(16, 27, Math.abs(U.wrap(g.userData.lam - s.lam, 360))) * U.smooth(.05, .6, O); g.userData.r = r; g.visible = r > .02; g.scale.setScalar(Math.max(.001, r)); });
    arrows.visible = O > .02; arrows.children.forEach((g, i) => { const l = i * 45 + (s.still ? 22.5 : time.value * 2.6 % 45), q = onOrbit(l, eR0), c = 45 - Math.abs(l % 90 - 45), n = onOrbit(l + 1, eR0).project(cam), z = q.clone().project(cam); g.position.copy(q).multiplyScalar(ORB / eR0); g.material.rotation = Math.atan2((n.y - z.y) * h, (n.x - z.x) * w); g.scale.setScalar((w < 520 ? 15 : 20) * 2 * Math.tan(cam.fov * D / 2) * cam.position.distanceTo(q) / h * ORB / eR0); g.material.opacity = O * U.smooth(9, 16, c) * U.smooth(ER * es * 1.3, ER * es * 1.8, q.distanceTo(E)); });

    /* წარწერები */
    const short = w < 520, cm = s.month, ePx = E.clone().project(cam), eR = ER * es * h / (2 * Math.tan(cam.fov * D / 2) * cam.position.distanceTo(E));
    const pr = V();
    const facing = nW.dot(pr.copy(cam.position).sub(P).normalize()), tip = P.clone().addScaledVector(nW, U.lerp(.8, .55, C) * es);
    // წინა და უკანა მხარეს თარიღი დედამიწის გვერდით იწერება
    const sized = e => { if (!e.w) { e.w = e.el.offsetWidth; e.h = e.el.offsetHeight; } return e; }, boxes = [...heads], busy = b => boxes.some(o => o && Math.abs(o.x - b.x) < (o.w + b.w) / 2 + 2 && Math.abs(o.y - b.y) < (o.h + b.h) / 2 + 1);
    const rt = V(1, 0, 0).applyQuaternion(cam.quaternion), fw = V(0, 0, -1).applyQuaternion(cam.quaternion), px = q => ({ x: (q.x * .5 + .5) * w, y: (-q.y * .5 + .5) * h }), size = (q, r) => r * h / (2 * Math.tan(cam.fov * D / 2) * cam.position.distanceTo(q));
    const balls = [{ ...px(ePx), r: eR }, { ...px(pr.set(0, 0, 0).project(cam)), r: size(V(), SR * sun.scale.x) }]; for (const o of pl) if (!o.earth && o.g.visible) balls.push({ ...px(pr.copy(o.pos).project(cam)), r: size(o.pos, o.R), o }); if (O > .02) for (const g of minis.children) if (g.visible) { pr.copy(g.position).multiplyScalar(eR0 / ORB); const r = size(pr, g.userData.r * eR0 / ORB); balls.push({ ...px(pr.project(cam)), r, mini: true }); } if (mg.visible) for (const g of [moon, ...ghosts]) if (g.visible) { pr.copy(g.position).add(E); const r = size(pr, g.scale.x); balls.push({ ...px(pr.project(cam)), r, moon: g === moon }); } const named = new Set(), over = (b, own) => balls.some((o, i) => !(own && !i) && Math.hypot(Math.max(0, Math.abs(b.x - o.x) - b.w / 2), Math.max(0, Math.abs(b.y - o.y) - b.h / 2)) < o.r);
    // პირველი თავისუფალი ადგილი ჩამონათვალიდან; თუ ყველა დაკავებულია, პირველი. own: სხვა სხეულებსაც არ ეფარება და ახალ ადგილზე რბილად გადადის
    const lay = (id, p, tries, o = {}) => {
      const e = sized(lab.set(id, o.text, o.cls)), q = p.clone().project(cam), X = (q.x * .5 + .5) * w, Yy = (-q.y * .5 + .5) * h, t = tries.map(([dx, dy]) => ({ dx, dy, x: U.clamp(X + dx, e.w / 2 + 6, w - e.w / 2 - 6), y: U.clamp(Yy + dy, e.h / 2 + 6 + (o.top || 0), h - e.h / 2 - 6 - (o.bottom || 0)), w: e.w, h: e.h }));
      const ok = b => !busy(b) && !over(b, true); let i = !o.own ? -1 : !s.still && e.slot >= 0 && e.slot < t.length && ok(t[e.slot]) && e.age-- > 0 ? e.slot : t.findIndex(ok); if (i < 0) i = t.findIndex(b => !busy(b)); if (i < 0) { if (o.may) { lab.hide(id); e.slot = -1; return null; } i = 0; } if (i !== e.slot || !(e.age > 0)) { e.slot = i; e.age = 60; }
      const m = t[i]; let dx = m.x - X, dy = m.y - Yy; if (o.own && !s.still && e.on && e.ox !== undefined) { dx = U.damp(e.ox, dx, 9, dt); dy = U.damp(e.oy, dy, 9, dt); } e.ox = dx; e.oy = dy;
      const r = lab.put(id, p, cam, w, h, { a: o.a, dx, dy, top: o.top || 0, bottom: o.bottom || 0 }); if (r) boxes.push(m); return r;
    };
    const back = Math.abs(Sun.cos(s.lam) + .1) > .32, pin2 = { text: place.pin || place.name, cls: 'here' }, hw = sized(lab.set('here', pin2.text, 'here')).w / 2;
    const tp = px(pr.copy(tip).project(cam)), seen = facing > -.05 || Math.hypot(tp.x - balls[0].x, tp.y - balls[0].y) > eR;   // ქინძისთავის წვერი დედამიწის უკნიდანაც შეიძლება ჩანდეს
    if (A > .5) lay('here', P.clone().addScaledVector(north, -.11), [[0, 6]], { ...pin2, a: (A - .5) * 2 });
    else lay('here', tip, [[0, -16], [hw + 14, 2], [-hw - 14, 2], [0, 28], [hw + 14, 24], [-hw - 14, 24], [0, 48], [hw + 14, 46], [-hw - 14, 46], [0, 70]], { ...pin2, a: (seen ? 1 : U.lerp(.45, .75, mo)) * (1 - A * 2) * (1 - Z), top: safe.t * .3, own: O + mo > .5 });
    // ბუნიობასთან ან ნაბუნიობასთან ახლოს მისი სახელი თარიღის ქვეშ იწერება
    const by = s.turns.find(t => Math.abs(U.wrap(t.lam - s.lam, 360)) < 26), hit = by && by.day === Math.floor(s.day), tiny = w < 430;
    const chipText = by ? `${s.date}\n${hit ? (tiny ? by.word : w < 600 ? by.full.replace(' (', '\n(') : by.full) : `${by.word}: ${tiny ? by.date.replace(/([ა-ჰ]{3})[ა-ჰ]*$/, '$1') : by.date}`}` : s.date, chip = sized(lab.set('now', chipText, by ? 'now two' : 'now')), more = by ? chip.h - 25 : 0;
    const spots = c => { const more = by ? c.h - 25 : 0, cx = (ePx.x > .3 ? -1 : ePx.x < -.3 ? 1 : Sun.cos(s.lam) > 0 === ePx.x > .02 ? -1 : 1) * (eR + c.w / 2 + 6), cy = Sun.cos(s.lam) > 0 ? 2 : eR * .55, low = eR + (by ? 10 : 13) + more / 2, H = c.h;
      return back ? [[cx, cy], [cx, cy + H * .7], [cx, cy + H * 1.3], [cx, cy - H * .8], [-cx, cy], [0, low], [cx, cy + H * 1.7], [cx, cy - H * 1.2], [cx, cy - H * 1.7], [cx, cy + H * 2.4], [cx, cy - H * 2.4], [-cx, cy + H * 1.3], [-cx, cy - H * 1.3], [0, -low]] : [[0, low], [cx, eR * .5], [-cx, eR * .5], [cx, 0], [-cx, 0], [cx, eR], [-cx, eR]]; };
    const nowO = { a: U.clamp(O * 2 - 1), bottom: back ? safe.b * .8 : safe.b * .55, own: true }, low = eR + (by ? 10 : 13) + more / 2, cx = spots(chip)[1][0];
    if (lay('now', E, spots(chip), { ...nowO, text: chipText, cls: by ? 'now two' : 'now', may: !!by && tiny }) || !by || !tiny) lab.hide('now1'); else lay('now1', E, spots(sized(lab.set('now1', s.date, 'now'))), { ...nowO, text: s.date, cls: 'now' });          // პატარა ეკრანზე თუ ორი ხაზი არ ეტევა, მხოლოდ თარიღი
    if (s.tip && O > .9 && !back) lay('tip', E, [[0, low + chip.h / 2 + 16], [cx, eR * .5 + chip.h]], { text: s.touch ? 'გადამწიე თითით' : 'გადამწიე მაუსით', cls: 'tag', bottom: safe.b * .55 }); else lab.hide('tip');
    const free = (id, p, tries, o = {}) => {                                    // წარწერას იმ ადგილას სვამს, სადაც სხვას არ ეფარება
      for (const [dx, dy] of tries) { const r = lab.put(id, p, cam, w, h, { ...o, dx, dy }); if (!r) return; if (!boxes.some(b => b && Math.abs(b.x - r.x) < (b.w + r.w) / 2 + 2 && Math.abs(b.y - r.y) < (b.h + r.h) / 2 + 1)) { boxes.push(r); return; } }
      lab.hide(id);
    };
    // ორბიტის ოთხი მთავარი წერტილი: გვერდებზე წარწერა წრის შიგნითაა, წინ და უკან კი გარეთ. დედამიწას და მზეს შეძლებისდაგვარად არ ეფარება
    const ceil = tiny ? safe.t - 14 : safe.t;
    s.turns.forEach((t, i) => {
      const id = 't' + i, few = 'u' + i, p = onOrbit(t.lam, eR0), sx = p.dot(rt) / eR0, end = Math.abs(sx) > .72, two = '(მზებუდობა)'; if (O < .02 || t === by) { lab.hide(id); lab.hide(few); return; }
      const c = px(pr.copy(p).project(cam)), g = size(p, MINI * eR0 / ORB) + 6, v = p.dot(fw) < 0 ? 1 : -1, u = balls[0].y > c.y ? -1 : 1;
      const plan = (id, text) => {
        const e = sized(lab.set(id, text, text.includes('\n') ? 'key' : 'key one')), x = -Math.sign(sx) * (g + e.w / 2), y = v * (g + e.h / 2), z = u * (g + e.h / 2), side = (sx < 0 ? -1 : 1) * (g + e.w / 2);
        const at = (end ? [[x, 0], [0, z], [x, u * e.h * .9], [0, -z], [x, -u * e.h * .9], [x, u * e.h * 1.5], [x, -u * e.h * 1.5], [-x, 0], [-x, z], [-x, -z], [0, z * 1.8], [0, -z * 1.8], [x, z * 1.8], [x, -z * 1.8]] : [[0, y], [e.w * .6, y], [-e.w * .6, y], [0, y + v * e.h], [e.w * .6, y + v * e.h], [-e.w * .6, y + v * e.h], ...[0, -v * e.h * .7, v * e.h * .7, -v * e.h * 1.4].flatMap(q => [[side, q], [-side, q]]), [0, -y], [e.w * .6, -y], [-e.w * .6, -y]])
          .map(([dx, dy]) => ({ dx, dy, x: U.clamp(c.x + dx, e.w / 2 + 6, w - e.w / 2 - 6), y: U.clamp(c.y + dy, e.h / 2 + 6 + ceil, h - e.h / 2 - 6 - safe.b), w: e.w, h: e.h }));
        return { id, e, at, n: at.findIndex(b => !busy(b) && !over(b)) };
      };
      if (!tiny) named.add(2 + 3 * i);
      // ჯერ სრული სახელი, თუ არავის ეფარება; მერე მოკლე; ბოლოს ის, რაც სხვა წარწერას მაინც არ ეფარება
      const full = plan(id, tiny ? t.word : !end ? (t.solstice ? `${t.full}\n${t.date}` : `${t.name}, ${t.date}`) : w < 600 ? [t.word, t.solstice && two, t.date].filter(Boolean).join('\n') : `${t.name}\n${t.solstice ? two + ' ' : ''}${t.date}`);
      let best = full; const held = !tiny && !s.still && lab.hold?.[i] > 0; if (!tiny && (full.n < 0 || held)) { const brief = plan(few, `${t.word}\n${t.date}`); if (brief.n >= 0) { best = brief; (lab.hold ||= {})[i] = held ? lab.hold[i] - 1 : 60; } else for (const q of [full, brief]) if (best.n < 0) { q.n = q.at.findIndex(b => !busy(b)); best = q; } }
      if (tiny && full.n < 0) full.n = full.at.findIndex(b => !busy(b));
      const { e, n } = best, other = best === full ? few : id; lab.hide(other); const o2 = lab.get(other); if (o2) o2.slot = -1;
      if (n !== e.slot) { e.slot = n; e.wait = s.still ? 0 : .16; lab.hide(best.id); }             // ადგილს რომ იცვლის, ჯერ ქრება და მერე ჩნდება
      if (n < 0) return; boxes.push(best.at[n]); if (e.wait > 0) { e.wait -= dt; return; }
      lab.put(best.id, p, cam, w, h, { a: O, dx: best.at[n].dx, dy: best.at[n].dy, top: ceil, bottom: safe.b });
    });
    /* მთვარის ხედი: თარიღი მთვარესთან, ოთხი მთავარი ადგილი თავისი თარიღით, მზერის ხაზი ჩვენგან მთვარემდე */
    if (mg.visible) {
      const m = s.moon, a = U.smooth(.5, 1, mo), at3 = g => g.position.clone().add(E), Mw = at3(moon), mr = size(Mw, moon.scale.x), mid = px(ePx), way = (c, e, r) => {                  // წარწერა გზის გარეთა მხარეს
        const x = c.x - mid.x, y = c.y - mid.y, X = (r + e.w / 2 + 5) * (Math.sign(x) || 1), V2 = (r + e.h / 2 + 4) * (Math.sign(y) || 1), flat = Math.abs(y) < eR * .9; return flat ? [[0, V2], [0, -V2], [X, 0], [X, V2], [X, -V2], [-X, V2], [-X, -V2], [0, V2 * 2], [0, -V2 * 2], [-X, 0]] : [[0, V2], [X, V2 * .6], [-X, V2 * .6], [X, 0], [-X, 0], [X, -V2 * .6], [-X, -V2 * .6], [0, V2 * 1.9], [0, -V2]]; };
      const chipM = m.by != null ? `${s.date}\n${tiny ? m.q[m.by].short : m.word}` : tiny ? s.date : `${s.date}\n${m.word}`, two = chipM.includes('\n') ? 'now two' : 'now', ce = sized(lab.set('mn', chipM, two)); lay('mn', Mw, way(px(Mw.clone().project(cam)), ce, mr), { text: chipM, cls: two, a, own: true, bottom: safe.b * .6 });
      if (s.tip && mo > .95) { const t = s.touch ? 'გადამწიე თითით' : 'გადამწიე მაუსით', te = sized(lab.set('tip2', t, 'tag')); lay('tip2', Mw, way(px(Mw.clone().project(cam)), te, mr + ce.h + 6), { text: t, cls: 'tag', a, may: true }); } else lab.hide('tip2');
      ghosts.forEach((g, i) => {
        const id = 'g' + i, few = 'h' + i, q = m.q[i], c3 = at3(g), c = px(c3.clone().project(cam)), r = size(c3, MR * .9), o = { a, own: true, may: true, top: tiny ? safe.t * .5 : safe.t * .8, bottom: safe.b * .8 }; if (m.by === i || !g.visible) { lab.hide(id); lab.hide(few); return; }
        const text = tiny ? q.short : `${q.name}\n${q.date}`, cls = tiny ? 'key one' : 'key', e = sized(lab.set(id, text, cls)); if (lay(id, c3, way(c, e, r), { ...o, text, cls })) { lab.hide(few); return; }
        const e2 = sized(lab.set(few, q.short, 'key one')); lay(few, c3, way(c, e2, r), { ...o, text: q.short, cls: 'key one' });
      });
      if (w > 480 && lv > 1) { lab.set('light', 'მზის სინათლე', 'tag gold'); free('light', E.clone().addScaledVector(S, 5.1).add(new THREE.Vector3().crossVectors(S, Y).multiplyScalar(-2.3)), [[0, 0], [0, -18], [0, 18], [-30, -30], [0, -44]], { a, keep: false }); } else lab.hide('light');
      const top = P.clone().addScaledVector(nW, .5 * es * pin.scale.x), v = top.clone().sub(Mw), L = v.length() - moon.scale.x; sight.visible = m.up && facing > -1 && L > .1; lookMat.uniforms.a.value = 1.1 * U.smooth(.7, 1, mo); lookMat.uniforms.len.value = L; v.normalize(); sight.quaternion.setFromUnitVectors(Y, v); sight.scale.set(.016, L, .016); sight.position.copy(Mw).sub(E).addScaledVector(v, moon.scale.x + L / 2);
      eye.u.L.value.set(...m.L); eye.u.roll.value = m.roll; eye.u.a.value = U.smooth(.4, 1, mo); eye.u.dim.value = m.up ? 1 : .33;
    } else for (const id of ['mn', 'tip2', 'light', 'g0', 'g1', 'g2', 'g3', 'h0', 'h1', 'h2', 'h3']) lab.hide(id);
    // პლანეტების სახელები
    const near = faceOf(mode); if (near && !near.earth) { const c = px(pr.copy(cmp.pos).project(cam)), r = size(cmp.pos, cmp.R); boxes.push({ ...c, w: r * 1.8, h: r * 1.8 }); lay('cmp', cmp.pos, [[0, r + 15], [0, -r - 15]], { text: 'დედამიწა', cls: 'pl me', a: U.smooth(.75, 1, e), bottom: safe.b }); } else lab.hide('cmp');
    if (Z > .02 && !near && lv > 1) lay('sun', V(), [[0, 0]], { text: 'მზე', cls: 'pl sun', a: Z }); else lab.hide('sun');
    for (const o of near ? [near] : near3 > .02 || Z > .02 ? [byId.earth, ...pl.slice().reverse().filter(o => !o.earth)] : []) {
      const id = 'p' + o.id, a = near ? U.smooth(.6, 1, e) : o.earth ? Z : o.at.o > 10 ? U.smooth(.5, 1, Z) : Math.max(near3, Z), n = lab.set(id, o.p.name, o.earth && !near ? 'pl me' : 'pl'); n.el.style.color = o.earth && !near ? '' : o.p.color; sized(n); if (a < .02) { lab.hide(id); continue; }
      const r = size(o.pos, o.R), v = r * (near ? (o.id === 'uranus' ? 2.06 : lv > 1 ? 1.42 : 1.1) : o.id === 'saturn' ? 1.35 : 1) + n.h / 2 + 3, u = r * (o.id === 'saturn' ? 2.3 : 1) + n.w / 2 + 5, c = px(pr.copy(o.pos).project(cam));
      if (near) { lay(id, o.pos, [[0, -v], [0, -v + 14], [0, -v + 28], [u, -v * .6], [-u, -v * .6]], { text: o.p.name, cls: 'pl', a }); continue; }
      // ჯერ პლანეტასთან ახლოს, მერე უფრო შორს, წვრილი ხაზით; ერთხელ არჩეულ ადგილს ინარჩუნებს, სანამ თავისუფალია
      const t = [[0, v], [0, -v], [u, 0], [-u, 0], [u * .8, v], [-u * .8, v], [u * .8, -v], [-u * .8, -v]]; if (w > 430 || Z > .5) for (const g of w < 430 ? [16, 32, 50] : [18, 36, 56, 80]) for (let i = 0; i < 12; i++) { const ca = Math.cos(i * Math.PI / 6), sa = Math.sin(i * Math.PI / 6); t.push([ca * (r + g + n.w / 2), sa * (r + g + n.h / 2)]); }
      const at = i => { const [dx, dy] = t[i]; return { dx, dy, x: c.x + dx, y: c.y + dy, w: n.w, h: n.h }; }, fits = b => b.x > b.w / 2 + 4 && b.x < w - b.w / 2 - 4 && b.y > b.h / 2 + 4 && b.y < h - safe.b * .6 - b.h / 2 && !busy(b) && !over(b);
      let m = n.slot < t.length && n.slot >= 0 && n.slot !== undefined && e >= 1 && fits(at(n.slot)) && n.age-- > 0 ? n.slot : t.findIndex((_, i) => fits(at(i))); if (m !== n.slot || n.age < 0) { n.slot = m; n.age = m < 8 ? 90 : 24; } if (m < 0) { lab.hide(id); continue; }
      const q = at(m); boxes.push(q); if (s.still || !n.on || n.ox === undefined) { n.ox = q.dx; n.oy = q.dy; } else { n.ox = U.damp(n.ox, q.dx, 9, dt); n.oy = U.damp(n.oy, q.dy, 9, dt); }          // ახალ ადგილზე რბილად გადადის და არ ხტება
      const X = c.x + n.ox, Yy = c.y + n.oy; lab.put(id, o.pos, cam, w, h, { dx: n.ox, dy: n.oy, a, keep: false });
      const ex = U.clamp(c.x, X - n.w / 2, X + n.w / 2), ey = U.clamp(c.y, Yy - n.h / 2, Yy + n.h / 2), l = Math.hypot(ex - c.x, ey - c.y); if (l > r + 13) lab.wire(id, { x: c.x + (ex - c.x) * (r + 2) / l, y: c.y + (ey - c.y) * (r + 2) / l }, { x: ex, y: ey }, o.p.color, a * .8); else lab.wire(id);
    }
    for (const o of pl) if (near ? o !== near : near3 < .02 && Z < .02) lab.hide('p' + o.id);
    if (Z > .5 && !near && lv > 1) { lab.set('belt', 'ასტეროიდები', 'mon'); free('belt', V(Sun.cos(38) * 4.6, 0, Sun.sin(38) * 4.6), [[0, 0], [0, 12], [0, -12]], { a: (Z - .5) * 1.6 }); } else lab.hide('belt');
    for (let m = 0; m < 12; m++) {
      const id = 'm' + m, p = onOrbit(monthLam[m], (ORB - 1.42 - (short ? 1 : .15) * Sun.cos(monthLam[m]) ** 2) * eR0 / ORB), e = lab.set(id, short ? months[m].slice(0, 3) : months[m], 'mon'); pr.copy(p).project(cam); if (!e.w) { e.w = e.el.offsetWidth; e.h = e.el.offsetHeight; }
      const dx = (pr.x - ePx.x) * w / 2, dy = (pr.y - ePx.y) * h / 2, x = (pr.x * .5 + .5) * w, y = (-pr.y * .5 + .5) * h, a = m === cm || named.has(m) ? 0 : O * U.smooth(eR * .95, eR * 1.45, Math.hypot(dx, dy));
      const t = [0, -9, 9, -16, 16].find(d => !boxes.some(b => b && Math.abs(b.x - x) < (b.w + e.w) / 2 + 3 && Math.abs(b.y - y - d) < (b.h + e.h) / 2 - 2) && !balls.some((o, i) => i !== 1 && Math.hypot(Math.max(0, Math.abs(x - o.x) - e.w / 2), Math.max(0, Math.abs(y + d - o.y) - e.h / 2 + 3)) < o.r));
      if (a < .02 || t === undefined) lab.hide(id); else boxes.push(lab.put(id, p, cam, w, h, { a, dy: t, keep: false }));
    }
    [['ჩრდილოეთი', 0], ['აღმოსავლეთი', 90], ['სამხრეთი', 180], ['დასავლეთი', 270]].forEach(([t, az], i) => { lab.set('c' + i, t, 'car');
      free('c' + i, P.clone().addScaledVector(nW, .06).addScaledVector(north, Sun.cos(az) * (az ? .53 : .60)).addScaledVector(east, Sun.sin(az) * .54), az % 180 ? [[0, 17], [0, -17]] : [[0, 0], [0, 18]], { a: Math.max(0, A * 2 - 1), bottom: safe.b * .5 }); });
    // ღერძის დახრა: დედამიწასთან ან ახლოს მოყვანილ პლანეტასთან
    const dip = o => (o.p.tilt < 1 ? '0,03' : String(o.p.tilt).replace('.', ',')) + '°'; lab.set('axis', near ? `ღერძის დახრა: ${dip(near)}` : lv === 3 || big ? 'ღერძი: 23,4°' : 'დედამიწის ღერძი', 'tag');
    const pole = V(0, Math.cos(EPS), -Math.sin(EPS)), axA = lv > 1 ? near ? 0 : big ? O : C * (1 - A * 1.6) : 0, n0 = boxes.length;
    if (near && lv > 1) { const c = near.pos, up = (near.earth ? pole : near.pole).clone(), fr = pr.copy(cam.position).sub(c).dot(up) > 0 ? 1 : -1, q = c.clone().addScaledVector(up, fr * near.R * 1.36), f = px(q.clone().project(cam)), m = px(pr.copy(c).project(cam)), sx = Math.sign(f.x - m.x) || -1, r = size(c, near.R) * 1.5; boxes.push({ ...m, w: r, h: r }); free('axis', q, [[sx * 74, 4], [sx * 60, 16], [0, 16], [0, -16], [sx * 60, -16], [sx * 10, -30], [sx * 40, -44], [sx * 10, 34], [-sx * 74, 10], [0, 48]], { a: U.smooth(.8, 1, e), bottom: safe.b }); }
    if (axA > .02) free('axis', E.clone().addScaledVector(pole, ER + 1.02), big ? [[58, -4], [66, 14], [-58, -4], [0, -12], [66, 32], [58, -24]] : [[0, -8], [64, -8], [-64, -8]], { a: axA }); else if (!near) lab.hide('axis');
    if (boxes.length === n0 && axA > .02 && !big) free('axis', E.clone().addScaledVector(pole, -ER - .8), [[0, 12]], { a: axA, bottom: safe.b });
    const dusk = s.alt < 12 && s.alt > -8; lab.set('dawn', s.H < 0 ? 'გათენების ხაზი' : 'დაღამების ხაზი', 'tag gold');
    if (A > .5 && dusk) {                                                        // დღისა და ღამის საზღვარი, ქვეყნის სამხრეთით
      const o = new THREE.Vector3().crossVectors(S, nW).normalize(); if (o.dot(north) > 0) o.negate();
      const base = P.clone().sub(E).addScaledVector(S, -P.clone().sub(E).dot(S)).normalize(), at = r => base.clone().multiplyScalar(Math.cos(r)).addScaledVector(o, Math.sin(r)).multiplyScalar(ER).add(E);
      free('dawn', at(.34), [[78, 0], [-78, 0], [78, 26], [-78, 26], [78, -26]], { a: (A - .5) * 2, bottom: safe.b });
    } else lab.hide('dawn');
  }

  return {
    scene, cam, update, setPlace, eyeScene, eyeCam,
    get eye() { return mg.visible ? eye.u.a.value : 0; },
    // rooms = თავისუფალი ადგილი: ორბიტებისთვის, დედამიწის ახლო ხედებისთვის და ერთი პლანეტისთვის
    size(W, H, rooms, ratio, far) { w = W; h = H; [room1, room2, room3] = rooms; room4 = far || room2; dpr.value = ratio || 1; lens = U.lerp(32, 19, U.smooth(1.5, 2.2, W / H)); lab.stale(); },
    head(b) { heads = b; },
    go(m, t = 1.6) {
      if (m === mode) return; const o = byId[m.split(':')[1]];
      if (o) { const f = q => { const d = o.sun.clone().applyAxisAngle(Y, .7 * q); return Math.abs((o.earth ? pole3(o.p) : o.pole).dot(new THREE.Vector3().crossVectors(Y, d))); }; o.side = f(-1) > f(1) + .02 ? -1 : 1;
        if (!o.earth) { const d = o.sun.clone().applyAxisAngle(Y, .7 * o.side).applyQuaternion(o.ax.quaternion.clone().invert()), face = { jupiter: -108, mars: -70, neptune: -40 }[o.id] ?? 0; o.turn = Math.atan2(-d.z, d.x) - (face + 22) * D - time.value * o.p.spin; } }                    // იმ მხრიდან ვუყურებთ, საიდანაც ღერძის დახრა უკეთ ჩანს
      prev = mode; mode = m; k = 0; dur = t; user.yaw = user.pitch = 0; user.zoom = 1; },
    jump(m) { mode = prev = m; k = 1; },
    // ერთი სურათიდან ყველა რუკა: [ზედა ხაზი, სიმაღლე]
    moonMap(t) { for (const m of [moonMat, ...ghosts.map(g => g.userData.m)]) { m.uniforms.map.value = t; m.uniforms.tint.value.set('#fff'); } },
    maps(img) {
      const rows = { mercury: [0, 512], venus: [512, 256], mars: [768, 512], jupiter: [1280, 512], saturn: [1792, 256], uranus: [2048, 128], neptune: [2176, 256] };
      for (const [id, [y, n]] of Object.entries(rows)) { const c = document.createElement('canvas'); c.width = 1024; c.height = n; c.getContext('2d').drawImage(img, 0, y, 1024, n, 0, 0, 1024, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; const u = byId[id].mat.uniforms; u.map.value = t; u.tint.value.set('#fff'); }
    },
    // რა არის თითის ქვეშ: პატარა დედამიწა (დღეზე გადასვლა) ან პლანეტა
    pick(x, y) {
      if (k < 1 || (mode !== 'orbit' && mode !== 'system' && mode !== 'moon')) return null; const T = Math.tan(cam.fov * D / 2) * 2; let best = null, bd = 12;
      const see = (p, r, v) => { const R = Math.max(r * h / (T * cam.position.distanceTo(p)), 13), q = p.clone().project(cam), g = Math.hypot((q.x * .5 + .5) * w - x, (-q.y * .5 + .5) * h - y) - R; if (q.z < 1 && g < bd) { bd = g; best = v; } };
      if (mode === 'orbit') minis.children.forEach((g, i) => { if (g.visible) see(g.position, g.userData.r, { turn: i }); });
      if (mode === 'moon') { ghosts.forEach((g, i) => { if (g.visible) see(g.position.clone().add(E), g.userData.r, { phase: i }); }); return best; }
      for (const o of pl) if (o.earth ? mode === 'system' : o.g.visible) see(o.pos, o.R, { planet: o.id }); return best;
    },
    stale() { lab.stale(); },
    get mode() { return mode; },
    where(id) { return byId[id].lon; }, at(id) { return byId[id].pos; },
    turn(dx, dy) { user.yaw -= dx * .006; user.pitch += dy * .005; user.pitch = U.clamp(user.pitch, -1.2, 1.2); },
    zoom(f) { user.zoom = U.clamp(user.zoom * f, .6, 3); },
    reset() { user.yaw = user.pitch = 0; user.zoom = 1; },
    // თითი დედამიწას მოხვდა? (ორბიტაზე გადასაადგილებლად)
    hit(x, y) {
      if ((mode !== 'orbit' && mode !== 'moon') || k < 1) return false;
      const q = mode === 'moon' ? moon.position.clone().add(E) : E, p = q.clone().project(cam), r = (mode === 'moon' ? MR : ER) * h / (2 * Math.tan(cam.fov * D / 2) * cam.position.distanceTo(q));
      return Math.hypot((p.x * .5 + .5) * w - x, (-p.y * .5 + .5) * h - y) < Math.max(r * 1.15, 34);
    },
    // ეკრანის წერტილი → მთვარის კუთხე მზიდან (მთვარის გადასაადგილებლად)
    elongAt(x, y) {
      const c = new THREE.Raycaster(); c.setFromCamera(new THREE.Vector2(x / w * 2 - 1, 1 - y / h * 2), cam);
      const q = c.ray.intersectPlane(new THREE.Plane(Y, 0), V()); if (!q) return null; q.sub(E); return Sun.mod((Math.atan2(-q.z, q.x) - Math.atan2(-S.z, S.x)) / D, 360);
    },
    // ეკრანის წერტილი → ადგილი ორბიტაზე (მზის გრძედი)
    lamAt(x, y) {
      const c = new THREE.Raycaster(); c.setFromCamera(new THREE.Vector2(x / w * 2 - 1, 1 - y / h * 2), cam);
      const q = c.ray.intersectPlane(new THREE.Plane(Y, 0), V()); return q ? Sun.mod(Math.atan2(q.z, -q.x) / D, 360) : null;
    },
  };
}
