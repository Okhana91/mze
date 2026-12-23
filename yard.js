/* ეზოს ხედი: მინის გუმბათი, რომლის კიდეც ჰორიზონტია, და მასზე მზის გზა მოცემულ დღეს.
   x = აღმოსავლეთი, y = ზევით, z = სამხრეთი. მზის ყველა მდებარეობა sun.js-იდან მოდის. */
function makeYard(labelBox) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), D = Math.PI / 180, R = 9.85, TAU = 6.2832;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .5, 300), lab = U.labels(labelBox), C = c => new THREE.Color(c);
  const snow = { value: 0 }, time = { value: 0 };

  /* მასალა, რომელსაც ზამთარში ზემოდან თოვლი ედება */
  const noise = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
  function mat(color, o = {}) {
    const { grain = 0, cover = 1, ...rest } = o, m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...rest });
    m.onBeforeCompile = s => {
      s.uniforms.uSnow = snow;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp;
        #endif
        vW=(modelMatrix*wp).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;varying vec3 vW;' + noise).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        float gn=n2(vW.xz*.55)*.6+n2(vW.xz*2.1)*.4;
        diffuseColor.rgb*=1.+${grain.toFixed(2)}*(gn-.5);
        float upw=inverseTransformDirection(normal,viewMatrix).y;
        float sn=smoothstep(.25,.62,upw)*smoothstep(gn-.13,gn+.13,uSnow*1.36-.18)*${cover.toFixed(2)};
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,.97),sn);`);
    };
    m.customProgramCacheKey = () => 'snow' + grain + '_' + cover;
    return m;
  }
  const mesh = (g, m, x = 0, y = 0, z = 0, sh = true) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = sh; return q; };
  const box = (a, b, c, m, x, y, z) => mesh(new THREE.BoxGeometry(a, b, c), m, x, y, z);
  const cyl = (r0, r1, h, m, x, y, z, n = 8) => mesh(new THREE.CylinderGeometry(r0, r1, h, n), m, x, y, z);
  const ball = (r, m, x, y, z, d = 1) => mesh(new THREE.IcosahedronGeometry(r, d), m, x, y, z);

  /* ცა: ფერი მზის სიმაღლეზეა დამოკიდებული */
  const sky = { top: { value: C('#4aa3ea') }, low: { value: C('#cfeaff') }, warm: { value: C('#ffb070') }, sunAt: { value: new THREE.Vector2(.5, .7) }, glow: { value: 0 }, warmA: { value: 0 }, stars: { value: 0 }, asp: { value: 1 }, edge: { value: new THREE.Vector2(0, 0) }, t: time };
  {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: sky, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `uniform vec3 top,low,warm;uniform vec2 sunAt,edge;uniform float glow,warmA,stars,asp,t;varying vec2 u;${noise}
        void main(){vec3 c=mix(low,top,smoothstep(.12,1.,u.y));vec2 d=(u-sunAt)*vec2(asp,1.);float r=length(d);
          c=mix(c,warm,warmA*exp(-pow(d.y/.30,2.))*(.42+.58*exp(-pow(d.x/.75,2.))));
          c+=glow*vec3(1.,.90,.66)*(exp(-r*4.6)*.42);
          vec2 g=u*vec2(asp,1.)*46.,i=floor(g);float s=h2(i);vec2 o=vec2(h2(i+3.1),h2(i+7.7))*.7+.15;
          c+=stars*step(.86,s)*smoothstep(.10,.0,length(fract(g)-o))*(.55+.45*sin(t*1.5+s*90.))*smoothstep(.25,.5,u.y);
          vec3 sp=vec3(.0021,.0033,.0116);
          c=mix(c,sp,edge.x*smoothstep(.030,0.,u.x)*.75);c=mix(c,sp,edge.y*smoothstep(.955,1.01,u.y));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }` }));
    m.frustumCulled = false; m.renderOrder = -10; scene.add(m);
  }

  /* განათება */
  const hemi = new THREE.HemisphereLight('#cfe6ff', '#8a7a5a', 1.4), key = new THREE.DirectionalLight('#fff3d8', 2.6); scene.add(hemi, key, key.target);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .04; key.shadow.radius = 3;
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 });

  /* კუნძული */
  const grass = mat('#6cc04a', { grain: .34 }), soil = mat('#8a6444', { cover: 0 }), stone = mat('#a9a39a'), wood = mat('#8d5b36'), dark = mat('#5a3a24');
  { const g = mesh(new THREE.CircleGeometry(R - .5, 72), grass); g.rotation.x = -Math.PI / 2; g.castShadow = false; scene.add(g);
    const u = new THREE.CylinderGeometry(R + .28, R * .62, 1.7, 36, 2), p = u.attributes.position, r = U.rng(5);
    for (let i = 0; i < p.count; i++) if (p.getY(i) < .8) { const f = 1 + (Math.sin(i * 12.9) * .5) * .10; p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); p.setY(i, p.getY(i) + Math.sin(i * 7.7) * .18); }
    u.computeVertexNormals(); const s = mesh(u, soil, 0, -.87, 0); s.receiveShadow = false; scene.add(s); }

  /* ჰორიზონტის რგოლი: კომპასი + სად ამოდის და ჩადის მზე წლის განმავლობაში */
  const ringCv = document.createElement('canvas'); ringCv.width = 4096; ringCv.height = 64;
  const ringTex = new THREE.CanvasTexture(ringCv); ringTex.colorSpace = THREE.SRGBColorSpace; ringTex.anisotropy = 8; ringTex.wrapS = THREE.RepeatWrapping;
  { const n = 180, p = [], uv = [], ix = [];
    for (let i = 0; i <= n; i++) { const a = i / n * 360; for (const [r, v] of [[R - .52, 0], [R + .30, 1]]) { const q = U.dir(a, 0, r); p.push(q.x, .05, q.z); uv.push(i / n, v); } if (i < n) { const j = i * 2; ix.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: ringTex, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m); }

  function drawRing(p, info) {
    const g = ringCv.getContext('2d'), W = ringCv.width, H = ringCv.height, x = a => a / 360 * W, warm = C('#ffcf2e'), mid = C('#fff3d6'), cold = C('#6fbcf5');
    g.fillStyle = '#fff8ea'; g.fillRect(0, 0, W, H);
    for (const k of ['riseAz', 'setAz']) for (let d = 0; d < info.length; d++) {            // სად ამოდის და ჩადის მზე: ყვითელი = ზაფხული, ლურჯი = ზამთარი
      const a = info[d][k], b = info[(d + 1) % info.length][k]; if (a == null || b == null || Math.abs(a - b) > 20) continue;
      const v = info[d].dec / 23.44 * (p.lat < 0 ? -1 : 1), c = mid.clone().lerp(v > 0 ? warm : cold, Math.abs(v)); g.fillStyle = '#' + c.getHexString(); g.fillRect(x(Math.min(a, b)) - 2, 0, x(Math.abs(b - a)) + 4, H);
    }
    g.fillStyle = '#5b4a35';
    for (let a = 0; a < 360; a += 5) { const big = a % 90 === 0, mid = a % 45 === 0, t = big ? 20 : mid ? 10 : 4, l = big ? H : mid ? H * .7 : a % 15 ? H * .22 : H * .38; g.fillRect(x(a) - t / 2, 0, t, l); if (!a) g.fillRect(W - t / 2, 0, t, l); }
    ringTex.needsUpdate = true;
  }

  /* მინის გუმბათი */
  { const g = new THREE.SphereGeometry(R + .28, 64, 32, 0, TAU, 0, Math.PI / 2);
    for (const side of [THREE.BackSide, THREE.FrontSide]) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 n,w;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 n,w;void main(){vec3 E=normalize(cameraPosition-w);float f=pow(1.-abs(dot(normalize(n),E)),${side === THREE.FrontSide ? '3.4' : '5.'});
        gl_FragColor=vec4(vec3(.62,.82,1.)*f*.42,1.);}` })); m.renderOrder = 6; scene.add(m); } }

  /* მზის დღიური გზა: ერთი ფორმულა ნებისმიერი დღისა და განედისთვის */
  const pathGeo = (() => { const n = 220, k = 7, p = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j < k; j++) p.push((i / n * 2 - 1) * 180, j / k * TAU, 0);
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * k + j, b = i * k + (j + 1) % k; ix.push(a, b, a + k, b, b + k, a + k); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; })();
  const lat = { value: 41.7 };
  function path(color, tube, alpha, under) {
    const u = { dec: { value: 0 }, lat, tube: { value: tube }, col: { value: C(color) }, a: { value: alpha }, now: { value: 999 }, und: { value: under }, drift: { value: 0 } };
    const m = new THREE.Mesh(pathGeo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
      vertexShader: `uniform float dec,lat,tube,drift,now;varying float y,H;void main(){float h=radians(position.x),d=radians(dec+drift*(position.x-now)),f=radians(lat);
        vec3 E=vec3(1,0,0),M=vec3(0,cos(f),sin(f)),P=vec3(0,sin(f),-cos(f));
        vec3 c=cos(d)*(-sin(h)*E+cos(h)*M)+sin(d)*P,T=normalize(-cos(h)*E-sin(h)*M),q=cross(T,c);
        vec3 p=c*${R.toFixed(2)}+tube*(cos(position.y)*c+sin(position.y)*q);y=c.y*${R.toFixed(2)};H=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform vec3 col;uniform float a,now,und;varying float y,H;void main(){float k=a;if(y<-.05){k=und*step(.5,fract(H/6.));}else if(now<900.&&H>now)k*=.72;if(k<.01)discard;gl_FragColor=vec4(col,k);
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return { m, u };
  }
  const pJun = path('#ffd84a', .035, .85, 0), pEq = path('#ffffff', .035, .85, 0), pDec = path('#9fdcff', .035, .85, 0), pNow = path('#ffb300', .10, 1, .5);

  /* მზე */
  const sunG = new THREE.Group(); scene.add(sunG);
  const sunMat = new THREE.MeshBasicMaterial({ color: '#ffd23c' }), sunBall = new THREE.Mesh(new THREE.SphereGeometry(.74, 32, 20), sunMat); sunG.add(sunBall);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: U.glow([[0, 'rgba(255,236,170,1)'], [.2, 'rgba(255,214,110,.6)'], [.5, 'rgba(255,190,80,.16)'], [1, 'rgba(255,170,60,0)']]), transparent: true, depthWrite: false })); halo.scale.setScalar(5.4); halo.renderOrder = 4; sunG.add(halo);
  const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: U.face(), transparent: true, depthWrite: false })); face.renderOrder = 5; face.scale.setScalar(1.35); sunG.add(face);
  const rays = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({ color: '#ffc21a' }); for (let i = 0; i < 12; i++) { const q = new THREE.Mesh(new THREE.ConeGeometry(.11, .42, 6), m), g = new THREE.Group(); q.position.y = 1.12; g.rotation.z = i / 12 * TAU; g.add(q); rays.add(g); } } sunG.add(rays);

  /* მთვარე: ბადრო ყოველთვის ჩვენკენაა მობრუნებული და ისეთი ფაზა აქვს, როგორსაც ბავშვი ხედავს */
  const pMoon = path('#dfe8ff', .075, 0, .3), moonD = U.moonDisc(), moonB = moonD.mesh, moonH = new THREE.Sprite(new THREE.SpriteMaterial({ map: U.glow([[0, 'rgba(214,226,255,.75)'], [.25, 'rgba(178,200,255,.26)'], [.6, 'rgba(150,180,255,.07)'], [1, 'rgba(140,170,255,0)']]), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); scene.add(moonH, moonB); moonB.renderOrder = 4; moonH.renderOrder = 3; let ml = 0;

  /* მიმართულების ხაზები მიწაზე: ბავშვიდან ამოსვლისა და ჩასვლის წერტილამდე */
  const flat = (color, a = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: a, side: THREE.DoubleSide, depthWrite: false });
  function pointer(color) {
    const g = new THREE.Group(), m = flat(color, .95), b = new THREE.Mesh(new THREE.PlaneGeometry(.16, 6.6), m), t = new THREE.Mesh(new THREE.CircleGeometry(.42, 3), m);
    b.rotation.x = t.rotation.x = -Math.PI / 2; b.position.set(0, .07, -4.5); t.rotation.z = Math.PI / 2; t.position.set(0, .075, -8.05); g.add(b, t);
    const peg = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color })); peg.position.set(0, .06, -R + .05); g.add(peg); scene.add(g); return { g, m, peg };
  }
  const riseP = pointer('#ff9d00'), setP = pointer('#e8502e'), mRise = pointer('#a9c0ff'), mSet = pointer('#7f93d8');
  const cross = new THREE.Group(); { const m = flat('#ffffff', .55); for (const a of [0, 90]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(.05, (R - .55) * 2), m); q.rotation.set(-Math.PI / 2, 0, a * D); q.position.y = .045; cross.add(q); } } scene.add(cross);

  /* სიმაღლის კუთხე და ზენიტი */
  const altG = new THREE.Group(); scene.add(altG);
  const altMat = flat('#ffffff', .95), altArc = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95 })), altFan = new THREE.Mesh(new THREE.BufferGeometry(), flat('#fff0a8', .42)); altG.add(altFan, altArc);
  const edges = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 8), altArc.material); altG.add(m); return m; }); [altFan, altArc, ...edges].forEach((m, i) => { m.material.depthTest = false; m.renderOrder = 7 + (i > 0); });
  const zen = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9 }); for (let i = 0; i < 12; i++) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .42, 6), m); q.position.y = 2.6 + i * .62; zen.add(q); } const s = new THREE.Mesh(new THREE.TorusGeometry(.42, .05, 8, 28), m); s.rotation.x = Math.PI / 2; s.position.y = R; zen.add(s); } scene.add(zen);
  let fanKey = '';
  function fan(az, alt) {
    const key2 = az.toFixed(1) + alt.toFixed(1); if (key2 === fanKey) return; fanKey = key2;
    const r = 5.2, pts = [], n = 24, p = [0, .05, 0], ix = []; for (let i = 0; i <= n; i++) { const q = U.dir(az, alt * i / n, r); pts.push(q); p.push(q.x, q.y + .05, q.z); if (i) ix.push(0, i, i + 1); }
    [[0, r], [alt, R - .8]].forEach(([a, l], i) => { const d = U.dir(az, a), m = edges[i]; m.scale.y = l; m.position.copy(d).multiplyScalar(l / 2).add(V(0, .05, 0)); m.quaternion.setFromUnitVectors(V(0, 1, 0), d); });
    altArc.geometry.dispose(); altArc.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, .045, 6);
    altFan.geometry.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); altFan.geometry = g;
  }

  /* სინათლის კონა: ერთი და იგივე სხივი ზაფხულში პატარა ლაქაა, ზამთარში გაწელილი */
  const beamG = new THREE.Group(); scene.add(beamG);
  const BR = 1.25, BZ = -5, spotM = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: .82, depthWrite: false })); spotM.rotation.x = -Math.PI / 2; spotM.renderOrder = 2;
  const spotG = new THREE.Group(); spotG.add(spotM); spotG.position.set(0, .08, BZ); beamG.add(spotG);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(BR, BR, 26, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 w,n;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w,n;void main(){if(w.y<.06||length(w)>${R.toFixed(2)})discard;float f=1.-abs(dot(normalize(n),normalize(cameraPosition-w)));gl_FragColor=vec4(1.,.80,.22,.16+.34*f);
      #include <colorspace_fragment>
    }` })); beam.renderOrder = 3; beamG.add(beam);

  /* ---------- ეზო ---------- */
  const decor = new THREE.Group(); scene.add(decor);
  const at = (az, r) => U.dir(az, 0, r), HOUSE = at(203, 6.9), TREE = at(158, 6.9), rand = U.rng(77), dummy = new THREE.Object3D(), col = C('#fff');

  /* სახლი აივნით */
  const windowMat = new THREE.MeshLambertMaterial({ color: '#8fc3dd', emissive: '#ffb84a', emissiveIntensity: 0 }), smoke = [];
  {
    const h = new THREE.Group(), wall = mat('#f6e4c3', { cover: 0 }), trim = mat('#2f8f86'), roof = mat('#c8492f'), plank = mat('#b97e4b'), white = mat('#fffaf0');
    for (const x of [-1.9, -.65, .65, 1.9]) for (const z of [-1.55, 0, 1.45]) h.add(cyl(.13, .16, .6, stone, x, .3, z, 6));
    h.add(box(4.5, .16, 3.7, plank, 0, .66, -.02), box(3.9, 1.75, 2.15, wall, 0, 1.6, .72));
    h.add(box(.72, 1.28, .08, trim, 0, 1.38, -.37), box(.12, .12, .1, white, .22, 1.4, -.42));
    for (const x of [-1.25, 1.25]) { h.add(box(.92, .95, .07, white, x, 1.66, -.37)); const w = mesh(new THREE.BoxGeometry(.74, .77, .09), windowMat, x, 1.66, -.385, false); h.add(w, box(.05, .77, .11, white, x, 1.66, -.385), box(.74, .05, .11, white, x, 1.66, -.385)); }
    for (const sx of [-1, 1]) { const w = mesh(new THREE.BoxGeometry(.09, .77, .8), windowMat, sx * 1.96, 1.66, .8, false); h.add(w, box(.07, .95, .98, white, sx * 1.945, 1.66, .8)); }
    for (const x of [-2.1, -1.05, -.42, .42, 1.05, 2.1]) h.add(box(.11, 1.75, .11, trim, x, 1.6, -1.72));
    for (const [x, l] of [[-1.26, 1.7], [1.26, 1.7]]) { h.add(box(l, .07, .07, trim, x, 1.28, -1.72)); for (let i = 0; i < 9; i++) h.add(box(.045, .48, .045, white, x - l / 2 + .1 + i * (l - .2) / 8, 1.0, -1.72)); }
    for (const sx of [-1, 1]) { h.add(box(.07, .07, 1.35, trim, sx * 2.1, 1.28, -1.05)); for (let i = 0; i < 6; i++) h.add(box(.045, .48, .045, white, sx * 2.1, 1.0, -1.6 + i * .22)); }
    for (const x of [-1.58, -.74, 0, .74, 1.58]) h.add(box(.62, .09, .07, trim, x, 2.36, -1.72));
    for (let i = 0; i < 4; i++) h.add(box(.95, .15, .28, plank, 0, .56 - i * .16, -1.98 - i * .25));
    const X = 2.6, Z0 = -2.05, Z1 = 2.1, y0 = 2.42, y1 = 3.85, rx = 1.25, zc = .02, a = [-X, y0, Z0], b = [X, y0, Z0], c = [X, y0, Z1], d = [-X, y0, Z1], e = [-rx, y1, zc], f = [rx, y1, zc];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a, e, f, a, f, b, b, f, c, c, f, e, c, e, d, d, e, a, a, b, c, a, c, d].flat(), 3)); g.computeVertexNormals();
    h.add(mesh(g, roof), box(rx * 2 + .16, .13, .2, roof, 0, y1 + .02, zc), box(.5, 1.15, .5, mat('#b5a493'), 1.2, 3.75, .95), box(.62, .12, .62, stone, 1.2, 4.36, .95));
    const sm = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, depthWrite: false }); for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(new THREE.IcosahedronGeometry(.3, 1), sm.clone()); q.userData.i = i / 6; smoke.push(q); h.add(q); }
    h.position.copy(HOUSE); h.rotation.y = -.26; h.scale.setScalar(1.06); decor.add(h);
  }

  /* დიდი ხე: ყვავილობს, მწვანდება, ყვითლდება და ტოტებიღა რჩება */
  const crown = [], fallen = [], leafy = new THREE.Group(); decor.add(leafy);
  let leaves, ground;
  {
    const t = new THREE.Group(), bark = mat('#7a5136'), p0 = TREE; t.position.copy(p0);
    t.add(cyl(.24, .42, 2.3, bark, 0, 1.15, 0, 9));
    const br = (x, y, z, rx, rz, l, r) => { const b = cyl(r * .45, r, l, bark, 0, l / 2, 0, 6), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, 0, rz); g.add(b); t.add(g); };
    br(0, 2.1, 0, .05, .06, 1.9, .20); br(0, 1.9, 0, .15, .85, 1.9, .16); br(0, 2.0, 0, -.2, -.8, 1.95, .16); br(0, 2.1, 0, .8, .1, 1.7, .14); br(0, 2.1, 0, -.8, .15, 1.7, .14); br(-.75, 2.8, .1, .1, .2, 1.1, .09); br(.8, 2.85, -.1, .1, -.25, 1.1, .09); br(.1, 3.2, 0, .35, .5, 1.1, .08); br(0, 3.1, 0, -.4, -.45, 1.1, .08);
    leafy.add(t);
    const N = 150; leaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.46, 0), mat('#ffffff', { cover: .75 }), N); leaves.castShadow = leaves.receiveShadow = true; leaves.position.copy(p0); leaves.frustumCulled = false;
    for (let i = 0; i < N; i++) { const y = rand() * 2 - 1, a = rand() * TAU, q = Math.sqrt(1 - y * y), r = .55 + .45 * Math.cbrt(rand()); crown.push({ p: V(q * Math.cos(a) * 2.05 * r, 3.55 + y * 1.45 * r, q * Math.sin(a) * 2.05 * r), s: .75 + rand() * .75, on: rand(), off: rand(), h: rand(), r: V(rand() * 6, rand() * 6, 0) }); leaves.setColorAt(i, col); }
    leafy.add(leaves);
    const M = 130; ground = new THREE.InstancedMesh(new THREE.CircleGeometry(.17, 5), new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), M); ground.receiveShadow = true; ground.frustumCulled = false;
    const pal = ['#f2b134', '#e8842c', '#d9482b', '#c9862a'];
    for (let i = 0; i < M; i++) { const near = i < 85, a = rand() * TAU, r = near ? Math.sqrt(rand()) * 3 : Math.sqrt(rand()) * (R - 1.2), q = near ? V(p0.x + r * Math.cos(a), 0, p0.z + r * Math.sin(a)) : V(r * Math.cos(a), 0, r * Math.sin(a)); if (q.length() > R - .9) q.setLength(R - .95); fallen.push({ p: q, on: rand(), a: rand() * TAU, s: .7 + rand() * .7 }); ground.setColorAt(i, col.set(pal[i % 4])); }
    leafy.add(ground);
  }

  /* ნაძვები */
  const firs = new THREE.Group(); decor.add(firs);
  for (const [az, r, k] of [[144, 8.55, .82], [229, 8.5, .72], [171, 8.75, .5]]) {
    const g = new THREE.Group(), m = mat('#2f7a52'); g.add(cyl(.16, .2, .7, wood, 0, .35, 0, 6));
    [[1.25, 1.5, 1.2], [1.0, 1.35, 2.0], [.72, 1.2, 2.75], [.42, .95, 3.4]].forEach(([a, b, y]) => g.add(mesh(new THREE.ConeGeometry(a, b, 9), m, 0, y, 0)));
    g.position.copy(at(az, r)); g.scale.setScalar(k); firs.add(g);
  }
  /* პალმები (ცხელი ქვეყნებისთვის) */
  const palms = new THREE.Group(); decor.add(palms);
  for (const [az, r, k] of [[150, 6.3, 1.15], [181, 7.9, .95], [134, 7.9, .85]]) {
    const g = new THREE.Group(), m = mat('#a87d4f'), lf = mat('#3f9a4d', { side: THREE.DoubleSide }); let x = 0;
    for (let i = 0; i < 7; i++) { g.add(cyl(.15, .2, .62, m, x, .3 + i * .56, 0, 7)); x += .03 + i * .02; }
    for (let i = 0; i < 9; i++) { const q = new THREE.PlaneGeometry(.5, 2.2, 1, 5), p = q.attributes.position; for (let j = 0; j < p.count; j++) { const t = (p.getY(j) + 1.1) / 2.2; p.setXYZ(j, p.getX(j) * (1.1 - t * .95) * (1 - Math.pow(1 - t, 6)), t * .55 - t * t * 1.35, t * 2.1); } q.computeVertexNormals(); const l = mesh(q, lf, x - .05, 4.0, 0); l.rotation.y = i / 9 * TAU + (i % 2) * .2; g.add(l); }
    for (let i = 0; i < 3; i++) g.add(ball(.15, dark, x - .05 + Math.cos(i * 2.1) * .22, 3.8, Math.sin(i * 2.1) * .22)); g.position.copy(at(az, r)); g.scale.setScalar(k); g.rotation.y = az; palms.add(g);
  }

  /* ტბორი: ზამთარში იყინება */
  const pondMat = new THREE.MeshLambertMaterial({ color: '#3f9fdc' });
  { const g = new THREE.Group(), p = mesh(new THREE.CircleGeometry(1.45, 26), pondMat, 0, .05, 0); p.rotation.x = -Math.PI / 2; p.castShadow = false; g.add(p); for (let i = 0; i < 17; i++) { const a = i / 17 * TAU, s = ball(.2 + rand() * .13, stone, Math.cos(a) * 1.55, .07, Math.sin(a) * 1.55, 0); s.rotation.set(rand() * 6, rand() * 6, 0); g.add(s); } g.position.copy(at(316, 6.2)); g.scale.set(1.15, 1, .9); decor.add(g); }

  /* ვაზი */
  const vineLeaves = [], grapes = [], vine = new THREE.Group(); decor.add(vine);
  { const lm = mat('#5da83c'), gm = mat('#6b2f86', { cover: 0 }); vine.userData.m = lm; for (let i = 0; i < 4; i++) { const z = -1.8 + i * 1.2; vine.add(cyl(.05, .06, 1.25, wood, 0, .62, z, 6)); for (let j = 0; j < 4; j++) { const l = ball(.24 + rand() * .1, lm, (rand() - .5) * .25, .72 + rand() * .55, z + (rand() - .5) * .9, 0); vineLeaves.push(l); vine.add(l); } for (let j = 0; j < 2; j++) { const q = new THREE.Group(); for (let n = 0; n < 7; n++) q.add(mesh(new THREE.IcosahedronGeometry(.075, 0), gm, (n % 3 - 1) * .08, -Math.floor(n / 3) * .11, (n % 2) * .08)); q.position.set(-.2, .72 + rand() * .2, z + (j - .5) * .6); grapes.push(q); vine.add(q); } }
    for (const y of [.75, 1.12]) vine.add(box(.02, .02, 3.8, dark, 0, y, 0)); vine.position.copy(at(287, 6.9)); vine.rotation.y = .28; }

  /* ყვავილები */
  const flowers = [], fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.15, 0), mat('#ffffff', { cover: 0 }), 90), stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(.022, .022, .5, 4), mat('#3f9a3a', { cover: 0 }), 90);
  { const pal = ['#ff3b3b', '#ff3b3b', '#ffffff', '#ffd21f', '#b86bff', '#ff8fc4']; let i = 0;
    while (i < 90) { const a = rand() * 360, r = 2 + Math.sqrt(rand()) * 6.6, p = at(a, r); if (p.distanceTo(HOUSE) < 3.4 || p.distanceTo(at(316, 6.2)) < 2.1 || p.distanceTo(at(40, 4.3)) < 1.9 || (Math.abs(p.x) < 1.8 && p.z < 0) || p.distanceTo(TREE) < .9 || Math.abs(p.z) < .35) continue; flowers.push({ p, on: rand(), h: .32 + rand() * .3 }); fl.setColorAt(i, col.set(pal[i % 6])); i++; }
    fl.frustumCulled = stems.frustumCulled = false; fl.castShadow = true; decor.add(fl, stems); }

  /* თოვლის კაცი ↔ საბავშვო აუზი */
  const snowman = new THREE.Group(), pool = new THREE.Group(), pump = new THREE.Group(); decor.add(snowman, pool, pump);
  { const w = mat('#f4f8ff'), bl = mat('#26262c', { cover: 0 }), or = mat('#ff8a1f', { cover: 0 }), rd = mat('#e2333f', { cover: 0 });
    snowman.add(ball(.78, w, 0, .62, 0, 2), ball(.55, w, 0, 1.55, 0, 2), ball(.4, w, 0, 2.24, 0, 2));
    const n = mesh(new THREE.ConeGeometry(.075, .42, 8), or, 0, 2.24, -.52); n.rotation.x = -Math.PI / 2; snowman.add(n);
    for (const x of [-.14, .14]) snowman.add(ball(.05, bl, x, 2.36, -.36, 0)); for (const y of [1.4, 1.62, 1.82]) snowman.add(ball(.05, bl, 0, y, -.54 + (y - 1.6) * .1, 0));
    const s = mesh(new THREE.TorusGeometry(.36, .09, 8, 20), rd, 0, 1.94, 0); s.rotation.x = Math.PI / 2; snowman.add(s, box(.15, .5, .08, rd, .2, 1.68, -.46), cyl(.27, .3, .4, bl, 0, 2.76, 0, 14), cyl(.46, .46, .05, bl, 0, 2.58, 0, 16));
    for (const sx of [-1, 1]) { const a = cyl(.025, .04, .95, dark, sx * .85, 1.78, 0, 5); a.rotation.z = -sx * 1.0; snowman.add(a); }
    snowman.position.copy(at(40, 4.3)); snowman.rotation.y = .5; }
  { const a = mesh(new THREE.TorusGeometry(1.15, .24, 10, 28), mat('#ff5a7a', { cover: 0 }), 0, .24, 0), b = mesh(new THREE.TorusGeometry(1.15, .2, 10, 28), mat('#ffe15a', { cover: 0 }), 0, .56, 0), w = mesh(new THREE.CircleGeometry(1.1, 26), new THREE.MeshLambertMaterial({ color: '#59c8f5' }), 0, .44, 0); a.rotation.x = b.rotation.x = Math.PI / 2; w.rotation.x = -Math.PI / 2; const y = mat('#ffd21f', { cover: 0 }); pool.add(a, b, w, ball(.26, y, .2, .58, .1), ball(.17, y, .2, .9, -.06), mesh(new THREE.ConeGeometry(.07, .16, 6), mat('#ff8a1f', { cover: 0 }), .2, .88, -.26)); pool.children[5].rotation.x = -Math.PI / 2; pool.userData.duck = pool.children.slice(3); pool.position.copy(at(40, 4.3)); }
  { const o = mat('#f08a24', { cover: 0 }), g = mat('#4e7d34', { cover: 0 }); for (const [x, z, k] of [[0, 0, 1], [.72, .25, .72], [.25, -.6, .58]]) { const q = new THREE.Group(); for (let i = 0; i < 7; i++) { const s = ball(.3, o, Math.cos(i / 7 * TAU) * .2, .3, Math.sin(i / 7 * TAU) * .2); s.scale.set(.9, .95, .9); q.add(s); } q.add(cyl(.04, .06, .22, g, 0, .64, 0, 5)); q.position.set(x, 0, z); q.scale.setScalar(k); pump.add(q); } pump.position.copy(at(184, 4.6)); }

  /* ღობე ჩრდილოეთის მხარეს */
  { const w = mat('#c79a68'); for (let i = 0; i < 9; i++) { const a = 338 - i * 5.6, p = at(a, 8.75), b = box(.17, .72, .06, w, p.x, .36, p.z); b.rotation.y = -a * D; decor.add(b); if (i < 8) { const q = at(a - 2.8, 8.73); for (const y of [.26, .52]) { const l = box(.9, .06, .05, w, q.x, y, q.z); l.rotation.y = -(a - 2.8) * D; decor.add(l); } } } }

  /* ბავშვი: ყოველთვის მზისკენ დგას და ხელით მზეზე გვანიშნებს */
  const kid = new THREE.Group(), kb = {}, armTo = new THREE.Quaternion(), rest = [-1, 1].map(s => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, s * .2))); scene.add(kid);
  {
    const skin = mat('#f3c6a0', { cover: 0 }), hair = mat('#4a2c1a', { cover: 0 }), coat = kb.coat = mat('#e2333f', { cover: 0 }), leg = kb.leg = mat('#3a5a93', { cover: 0 }), boot = mat('#5a3a24', { cover: 0 }), wh = mat('#ffffff', { cover: 0 }), straw = mat('#f0cf7a', { cover: 0 }), red = mat('#2f7fd6', { cover: 0 });
    const cap = (r, h, m, x, y, z) => mesh(new THREE.CapsuleGeometry(r, h, 4, 12), m, x, y, z);
    kid.add(cap(.13, .42, leg, -.17, .42, 0), cap(.13, .42, leg, .17, .42, 0), cap(.15, .12, boot, -.17, .12, .05), cap(.15, .12, boot, .17, .12, .05), mesh(new THREE.CylinderGeometry(.27, .4, .82, 14), coat, 0, 1.05, 0), mesh(new THREE.SphereGeometry(.28, 14, 8, 0, TAU, 0, Math.PI / 2), coat, 0, 1.44, 0));
    const head = kb.head = new THREE.Group(); head.position.y = 1.98; kid.add(head);
    const sm = o => { o.material = o.material.clone(); o.material.flatShading = false; return o; };
    head.add(mesh(new THREE.SphereGeometry(.42, 24, 18), new THREE.MeshLambertMaterial({ color: '#f3c6a0' })));
    const hr = mesh(new THREE.SphereGeometry(.45, 22, 14, 0, TAU, 0, 1.75), new THREE.MeshLambertMaterial({ color: '#4a2c1a' }), 0, .02, -.035); hr.rotation.x = -.42; head.add(hr);
    for (const x of [-.15, .15]) head.add(mesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#2a1a12' }), x, .02, .40, false));
    const sm1 = mesh(new THREE.TorusGeometry(.13, .02, 6, 14, Math.PI), new THREE.MeshBasicMaterial({ color: '#b23a2e' }), 0, -.10, .385, false); sm1.rotation.z = Math.PI; head.add(sm1);
    const beanie = kb.beanie = new THREE.Group(), hat = kb.hat = new THREE.Group(), scarf = kb.scarf = mesh(new THREE.TorusGeometry(.27, .1, 8, 18), red, 0, 1.6, 0); scarf.rotation.x = Math.PI / 2; kid.add(scarf);
    beanie.add(mesh(new THREE.SphereGeometry(.47, 18, 10, 0, TAU, 0, 1.45), red), mesh(new THREE.TorusGeometry(.45, .08, 8, 22), wh, 0, .06, 0), ball(.15, wh, 0, .54, 0)); beanie.children[1].rotation.x = Math.PI / 2; beanie.position.y = .10;
    hat.add(cyl(.78, .82, .05, straw, 0, .14, 0, 24), mesh(new THREE.SphereGeometry(.43, 18, 10, 0, TAU, 0, Math.PI / 2), straw, 0, .14, 0), cyl(.445, .445, .1, red, 0, .22, 0, 20)); head.add(beanie, hat); head.traverse(o => { o.castShadow = o.isMesh; });
    kb.arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .36, 1.42, 0); g.add(cap(.1, .5, coat, 0, -.3, 0), mesh(new THREE.SphereGeometry(.11, 10, 8), skin, 0, -.66, 0)); g.quaternion.copy(rest[(s + 1) / 2]); kid.add(g); return g; });
    kid.scale.setScalar(1.34); kid.rotation.y = 0;
  }

  /* პეპლები */
  const flies = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: ['#ff9f2f', '#ffffff', '#ffd94a', '#7fc8ff'][i], side: THREE.DoubleSide }); for (const s of [-1, 1]) { const q = new THREE.CircleGeometry(.2, 8); q.translate(.17 * s, 0, 0); g.add(new THREE.Mesh(q, m)); } g.children.forEach(c => { c.rotation.x = -Math.PI / 2; }); g.userData = { a: rand() * TAU, r: 3 + rand() * 3, v: .22 + rand() * .2, y: 1 + rand() * .9 }; flies.push(g); decor.add(g); }

  /* ღრუბლები გუმბათს მიღმა */
  const clouds = new THREE.Group(), cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: .92 }); scene.add(clouds);
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(), a = i / 9 * TAU + rand() * .4; for (let j = 0; j < 5; j++) { const q = new THREE.Mesh(new THREE.IcosahedronGeometry(1 + rand() * .9, 2), cloudMat); q.position.set((j - 2) * 1.35, rand() * .5, rand()); q.scale.y = .62; g.add(q); } g.position.set(Math.cos(a) * 27, -3.4 + rand() * 3, Math.sin(a) * 27); g.rotation.y = -a + Math.PI / 2; g.scale.setScalar(.8 + rand() * .7); clouds.add(g); }

  /* თოვა, ფურცლები, ფოთოლცვენა */
  function fall(n, color, size, speed, sway, shape) {
    const s = []; for (let i = 0; i < n * 4; i++) s.push(rand()); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Array(n * 3).fill(0), 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 4));
    const u = { t: time, amt: { value: 0 }, px: { value: 600 }, light: { value: 1 } }, cs = color.map(c => C(c)).map(c => `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`);
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 s;uniform float t,amt,px;varying float k,r;varying vec3 c;void main(){float H=${R.toFixed(2)};
        vec3 p=vec3((s.x-.5)*2.*H,mod(s.y*H-t*${speed.toFixed(2)}*(.7+.6*s.w),H),(s.z-.5)*2.*H);
        p.x+=sin(t*.9+s.w*40.)*${sway.toFixed(2)};p.z+=cos(t*.7+s.w*60.)*${sway.toFixed(2)};
        k=step(s.w,amt)*smoothstep(H-.3,H-1.2,length(p))*smoothstep(0.,.35,p.y);r=t*(1.+s.x*2.)+s.w*30.;
        c=s.x<.34?${cs[0]}:s.x<.67?${cs[1 % cs.length]}:${cs[2 % cs.length]};
        vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=${size.toFixed(2)}*px/-v.z*(.7+.6*s.z);}`,
      fragmentShader: `uniform float light;varying float k,r;varying vec3 c;void main(){if(k<.02)discard;vec2 q=gl_PointCoord-.5;q=mat2(cos(r),-sin(r),sin(r),cos(r))*q;q.y*=${shape.toFixed(1)}*(1.+.6*sin(r*1.3)*${shape > 1 ? '1.' : '0.'});float a=smoothstep(.5,.36,length(q));if(a<.02)discard;gl_FragColor=vec4(c*light,a*k);
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); return u;
  }
  const fSnow = fall(420, ['#ffffff'], .19, 1.15, .35, 1), fPetal = fall(110, ['#ffc4d8', '#ffe3ec', '#ffffff'], .30, .8, .8, 1.7), fLeaf = fall(90, ['#f2b134', '#e8702c', '#c9402b'], .42, 1.0, 1.0, 1.9);

  /* ---------- სეზონი ---------- */
  const keyed = (list, x) => { for (let i = 1; i < list.length; i++) if (x <= list[i][0]) { const [a, c] = list[i - 1], [b, d] = list[i]; return C(c).lerp(C(d), U.smooth(a, b, x)); } return C(list[list.length - 1][1]); };
  const hump = (x, a, b, c, d) => U.smooth(a, b, x) * (1 - U.smooth(c, d, x));
  const GRASS = { snow: [[0, '#9ba45a'], [70, '#93ad4f'], [115, '#6fc244'], [165, '#69b83c'], [225, '#92b645'], [285, '#b1a245'], [325, '#a08a50'], [366, '#9ba45a']],
    mild: [[0, '#86a94c'], [70, '#7db848'], [120, '#6fc244'], [200, '#9dba48'], [285, '#a4aa48'], [366, '#86a94c']],
    north: [[0, '#8f9560'], [130, '#90a052'], [170, '#6fb84a'], [225, '#7fb04a'], [265, '#b39a45'], [300, '#94875a'], [366, '#8f9560']],
    desert: [[0, '#e6c88f'], [366, '#e6c88f']], tropic: [[0, '#5fb84a'], [366, '#5fb84a']] };
  const BLOOM = ['#ffd3e2', '#ffb7cf', '#fff2f6'], GREEN = ['#5fae3c', '#74c247', '#4f9c37'], FALLC = ['#f2b134', '#e8842c', '#d9482b', '#d6a02a'];
  let S = {}, kind = 'snow', seasonKey = '', kidAz = null;
  function setSeason(day, p) {
    const q = Sun.mod(day + (p.lat < 0 ? 182.5 : 0), 365), k = p.kind, key2 = k + q.toFixed(1); if (key2 === seasonKey) return; seasonKey = key2; kind = k;
    const hot = k === 'desert' || k === 'tropic', N = k === 'north', w = N ? 24 : 0;               // ჩრდილოეთში ზამთარი უფრო გრძელია
    const winter = Math.max(U.smooth(324 - w, 341 - w, q), 1 - U.smooth(45 + w * 2, 70 + w * 2, q));
    S = {
      snow: k === 'snow' || N ? winter : 0,
      falling: k === 'snow' || N ? Math.max(U.smooth(330 - w, 345 - w, q), 1 - U.smooth(38 + w, 56 + w, q)) : 0,
      bloom: hot ? 0 : hump(q, 78 + w, 97 + w, 113 + w, 130 + w), leaf: hump(q, 96 + w, 130 + w, 288 - w, 326 - w), aut: U.smooth(258 - w, 290 - w, q) * (1 - U.smooth(340, 350, q)),
      flower: k === 'tropic' ? 1 : k === 'desert' ? .12 : hump(q, 86 + w, 118 + w, 246 - w, 280 - w), litter: hot ? 0 : hump(q, 280 - w, 310 - w, 328, 344),
      petals: hot ? 0 : hump(q, 92 + w, 102 + w, 116 + w, 128 + w), drop: hot ? 0 : hump(q, 282 - w, 296 - w, 318, 330),
      pool: k === 'desert' || k === 'tropic' ? 1 : N ? 0 : hump(q, 150, 163, 236, 248), man: k === 'snow' || N ? Math.max(U.smooth(338, 350, q), 1 - U.smooth(48 + w, 64 + w, q)) : 0,
      fly: k === 'tropic' ? 1 : hot ? 0 : hump(q, 108 + w, 122 + w, 236 - w, 250 - w), smoke: hot ? 0 : Math.max(U.smooth(300, 316, q), 1 - U.smooth(72, 88, q)), grape: hot || N ? 0 : hump(q, 232, 250, 292, 302), pump: hot ? 0 : hump(q, 262, 272, 318, 330),
      cold: hot ? 0 : Math.max(U.smooth(318 - w, 330 - w, q), 1 - U.smooth(66 + w, 80 + w, q)), warm: hot ? 1 : N ? hump(q, 172, 182, 220, 230) : hump(q, 146, 156, 240, 250), wet: hot ? 0 : U.smooth(250, 300, q) * (1 - U.smooth(350, 364, q)),
    };
    snow.value = S.snow; grass.color.copy(keyed(GRASS[k], q));
    decor.rotation.y = p.lat < 0 ? Math.PI : 0; leafy.visible = firs.visible = vine.visible = !hot; palms.visible = hot;
    for (let i = 0; i < crown.length; i++) {
      const c = crown[i], b = U.clamp((S.bloom * 1.3 - c.on * .3)) * .62, l = U.clamp((S.leaf * 1.45 - c.off * .45) / 1), s = Math.max(b, l) * c.s;
      dummy.position.copy(c.p); dummy.rotation.set(c.r.x, c.r.y, 0); dummy.scale.setScalar(Math.max(.0001, s)); dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix);
      const a = U.clamp(S.aut * 1.5 - c.h * .5); col.set(GREEN[i % 3]); if (a > 0) col.lerp(C(FALLC[i % 4]), a); if (b > .02 && b * (.75 + c.h * .9) > l) col.set(BLOOM[i % 3]); leaves.setColorAt(i, col);
    }
    leaves.instanceMatrix.needsUpdate = leaves.instanceColor.needsUpdate = true;
    for (let i = 0; i < fallen.length; i++) { const c = fallen[i]; dummy.position.set(c.p.x, .055 + i * .0003, c.p.z); dummy.rotation.set(-Math.PI / 2, 0, c.a); dummy.scale.setScalar(Math.max(.0001, U.clamp(S.litter * 1.6 - c.on * .6) * c.s)); dummy.updateMatrix(); ground.setMatrixAt(i, dummy.matrix); } ground.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < flowers.length; i++) { const c = flowers[i], s = Math.max(.0001, U.clamp(S.flower * 1.7 - c.on * .7)); dummy.rotation.set(0, i, 0); dummy.position.set(c.p.x, c.h * s, c.p.z); dummy.scale.setScalar(s); dummy.updateMatrix(); fl.setMatrixAt(i, dummy.matrix); dummy.position.y = c.h * s * .5; dummy.scale.set(s, s * c.h * 2, s); dummy.updateMatrix(); stems.setMatrixAt(i, dummy.matrix); } fl.instanceMatrix.needsUpdate = stems.instanceMatrix.needsUpdate = true;
    const pop = (g, s) => { g.visible = s > .01; g.scale.setScalar(Math.max(.001, s)); };
    pop(snowman, S.man * 1.05); pop(pool, S.pool * (1 - S.man)); pop(pump, S.pump); vineLeaves.forEach(l => l.scale.setScalar(Math.max(.001, S.leaf))); vine.userData.m.color.set('#5da83c').lerp(C('#d9822b'), S.aut * .85); grapes.forEach(g => pop(g, S.grape));
    pondMat.color.set('#3a9ad9').lerp(C('#dff1fb'), S.snow); smoke.forEach(s => { s.visible = S.smoke > .05; }); flies.forEach(f => { f.visible = S.fly > .3; });
    kb.coat.color.set(S.cold > .5 ? '#e2333f' : S.warm > .5 ? '#ffffff' : '#ff8a4c'); kb.leg.color.set(S.warm > .5 ? '#5aa9e6' : '#3a5a93'); pop(kb.beanie, S.cold); pop(kb.scarf, S.cold); pop(kb.hat, S.warm);
    fSnow.amt.value = S.falling; fPetal.amt.value = S.petals; fLeaf.amt.value = S.drop;
  }

  /* ---------- კამერა ---------- */
  let w = 1, h = 1, safe = { t: 0, r: 0, b: 0, l: 0 }, look = 180, lookT = 180, lift = 0, liftT = 0, header = []; const user = { yaw: 0, pitch: 0, zoom: 1 };
  const pts = []; for (let a = 0; a < 360; a += 15) pts.push(U.dir(a, 0, R + .5).setY(-.35)); for (const a of [0, 90, 180, 270]) pts.push(U.dir(a, 55, R + .3)); pts.push(V(0, R + .55, 0));
  const turned = () => Math.abs(U.wrap(lookT - (lat.value < 0 ? 0 : 180), 360)) > 40;                 // ეზო გვერდზეა შებრუნებული
  function placeCam(dt) {
    look += U.wrap(lookT - look, 360) * (1 - Math.exp(-dt * 3.2)); lift = U.damp(lift, liftT, 3, dt);
    const asp = (w - safe.l - safe.r) / (h - safe.t - safe.b), el = U.clamp(U.lerp(24, 40, U.smooth(1.35, .72, asp)) + lift + user.pitch, 6, 84), d = U.dir(look + 180 + user.yaw, el);
    const f = U.fit(cam, w, h, safe, pts, V(0, 2, 0), d, V(0, 1, 0));
    cam.position.copy(f.target).addScaledVector(d, f.dist / user.zoom); cam.up.set(0, 1, 0); cam.lookAt(f.target); cam.updateMatrixWorld();
  }

  /* ცის ფერები მზის სიმაღლის მიხედვით: [სიმაღლე, ზედა, ქვედა, სინათლე, მზის ძალა, ფონის ძალა] */
  const SKY = [[-18, '#0a1330', '#1d2b57', '#8fa8e8', .5, .8], [-7, '#1b2a5c', '#4a4f86', '#8fa8e8', .6, 1.05], [-2, '#3b5796', '#d58f7a', '#ffb27a', 1.0, 2.1], [2, '#5b8fce', '#ffc48f', '#ffa95e', 3.2, 2.25], [10, '#5fa8e6', '#ffe2b8', '#ffd596', 3.8, 2.3], [25, '#4d9fe6', '#d5ecfb', '#fff0d2', 3.4, 2.35], [48, '#3f97e4', '#c8e8ff', '#fff4dc', 2.7, 2.05], [75, '#2f8be0', '#bfe4ff', '#fff6e2', 2.2, 1.85]];
  const tA = C('#fff'), tB = C('#fff');
  function light(alt) {
    let i = 1; while (i < SKY.length - 1 && alt > SKY[i][0]) i++; const a = SKY[i - 1], b = SKY[i], k = U.smooth(a[0], b[0], alt);
    sky.top.value.set(a[1]).lerp(tA.set(b[1]), k); sky.low.value.set(a[2]).lerp(tA.set(b[2]), k); const day = U.smooth(-3, 12, alt);
    tB.set('#9db8cf'); sky.top.value.lerp(tB, S.falling * .42 * day); tB.set('#eef3f8'); sky.low.value.lerp(tB, S.falling * .45 * day); tB.set('#9fb0bd'); sky.top.value.lerp(tB, S.wet * .26 * day);
    key.color.set(a[3]).lerp(tA.set(b[3]), k); key.intensity = U.lerp(a[4], b[4], k) * (1 - S.falling * .18); hemi.intensity = U.lerp(a[5], b[5], k);
    hemi.color.copy(sky.top.value).lerp(sky.low.value, .55).lerp(tA.set('#ffffff'), .5); hemi.groundColor.set('#a3936c').lerp(tA.set('#d5e2f2'), S.snow * .85);
    sky.warmA.value = hump(alt, -9, -1, 4, 17) * .85; sky.glow.value = U.smooth(-5, 3, alt) * (1 - S.falling * .45); sky.stars.value = 1 - U.smooth(-14, -5, alt);
    windowMat.emissiveIntensity = 1.5 * (1 - U.smooth(-4, 5, alt)); cloudMat.color.set('#ffffff').lerp(tA.set('#2c3868'), 1 - U.smooth(-10, 6, alt)); cloudMat.emissive.set('#a9bccf').multiplyScalar(.62 * U.smooth(-6, 10, alt));
    const li = .35 + .65 * U.smooth(-8, 8, alt); fSnow.light.value = fPetal.light.value = fLeaf.light.value = li;
  }

  // წერტილი დღიურ გზაზე: დახრილობა dec, საათური კუთხე H
  function arcAt(dec, H) { const f = lat.value, c = Sun.cos(dec); return V(-c * Sun.sin(H), c * Sun.cos(H) * Sun.cos(f) + Sun.sin(dec) * Sun.sin(f), c * Sun.cos(H) * Sun.sin(f) - Sun.sin(dec) * Sun.cos(f)).multiplyScalar(R); }
  // მთვარე ცაზე: სად დგას, რომელი ფაზაა და როგორ არის დახრილი (ზენიტის მხარე ეკრანზე)
  const mAt = V(0, R, 0); function moonAt(s, m, T) {
    if (!m) { moonB.visible = moonH.visible = pMoon.m.visible = mRise.g.visible = mSet.g.visible = false; return; }
    const day = U.smooth(-9, 3, s.alt), vis = U.smooth(-2.6, -.5, m.alt), near = U.smooth(8, 16, Math.min(m.D, 360 - m.D)), size = U.lerp(.68, 1, ml) * vis, a = Math.max(near, ml * .9);
    mAt.copy(U.dir(m.az, m.alt + 1.6 * U.smooth(-3, -.4, m.alt) * (1 - U.smooth(3, 14, m.alt)), R)); moonB.visible = size > .01 && a > .02; moonB.position.copy(mAt); moonB.scale.setScalar(Math.max(.01, size)); moonB.quaternion.copy(cam.quaternion);
    const p = mAt.clone().project(cam), q = U.dir(m.az, Math.min(89, m.alt + 3), R).project(cam), up = Math.atan2(-(q.x - p.x) * w, (q.y - p.y) * h); moonB.rotateZ(up);                   // „ზევით“ გუმბათზე ზენიტისკენაა
    moonD.u.L.value.set(...m.L); moonD.u.roll.value = m.roll; moonD.u.day.value = day; moonD.u.a.value = a * m.a; moonD.u.see.value = ml; moonD.u.rim.value = U.lerp(.10, .5, ml);
    moonH.visible = moonB.visible; moonH.position.copy(mAt); moonH.scale.setScalar(size * U.lerp(4.2, 6.6, m.part)); moonH.material.opacity = m.part ** .7 * (1 - day * .9) * m.a;
    pMoon.m.visible = ml > .02; pMoon.u.dec.value = m.dec; pMoon.u.now.value = m.H; pMoon.u.drift.value = m.drift; pMoon.u.a.value = .95 * ml; pMoon.u.und.value = s.level > 1 ? .34 * ml : 0; pMoon.u.col.value.set('#dfe8ff').lerp(tB.set('#5a78cf'), day * .8);
    for (const [o, az, on] of [[mRise, m.riseAz, s.anchor === 'mrise'], [mSet, m.setAz, s.anchor === 'mset']]) { o.g.visible = ml > .5 && az != null; if (az != null) o.g.rotation.y = -az * D; o.m.opacity = .9 * (ml * 2 - 1); o.peg.scale.setScalar(on ? 1.25 : 1); }
  }
  function update(s, dt) {
    const mv = s.still ? 0 : dt; time.value += mv; const T = time.value; lat.value = s.place.lat; setSeason(s.day, s.place); placeCam(dt); light(s.alt);
    const lv = s.level, info = s.info, p = U.dir(s.az, s.alt + 2.4 * U.smooth(-4, -.6, s.alt) * (1 - U.smooth(3, 14, s.alt)), R), pol = info.polar;
    /* მზე */
    sunG.position.copy(p); const vis = U.smooth(-4.8, -2.2, s.alt); sunG.visible = vis > .01; sunBall.scale.setScalar(Math.max(.01, vis)); halo.material.opacity = vis * (.55 + .45 * U.smooth(-3, 8, s.alt));
    sunMat.color.set('#ff7417').lerp(tA.set('#ffd23c'), U.smooth(-2, 14, s.alt)); face.visible = rays.visible = lv === 1; rays.quaternion.copy(cam.quaternion); rays.rotateZ(T * .25); rays.scale.setScalar(vis);
    face.position.copy(cam.position).sub(p).setLength(.76); face.material.opacity = vis;
    const q = p.clone().project(cam); sky.sunAt.value.set(q.x * .5 + .5, q.y * .5 + .5); sky.asp.value = w / h;
    /* სინათლე: ჰორიზონტს ქვემოთ სუსტი ღამის შუქი ზემოდან */
    const mn = s.moon, lunar = !!s.lunar, shine = mn ? mn.part ** 1.4 * U.smooth(-1, 14, mn.alt) : 0, dark = U.smooth(-5, -9, s.alt); ml = s.still ? +lunar : U.damp(ml, +lunar, 4, dt);
    const ld = U.dir(s.az, Math.max(s.alt, 3.5)); if (s.alt < -5) { if (shine > .02) ld.copy(U.dir(mn.az, Math.max(mn.alt, 9))); else ld.set(-.4, .9, -.3).normalize(); key.intensity = U.lerp(.42, 1.75, shine) * U.smooth(-5, -8, s.alt); hemi.intensity += .30 * shine * dark; key.color.lerp(tA.set('#d3deff'), .6 * dark); } else key.intensity *= U.smooth(-5, -2.2, s.alt); key.position.copy(ld).multiplyScalar(26); key.target.position.set(0, 0, 0);
    /* გზები */
    pNow.u.dec.value = s.dec; pNow.u.now.value = Sun.mod(s.H + 180, 360) - 180; pJun.u.dec.value = 23.44; pDec.u.dec.value = -23.44; pEq.u.dec.value = 0; for (const x of [pJun, pEq, pDec]) { x.m.visible = lv > 1; x.u.a.value = lv > 1 ? .8 : 0; }
    pJun.u.a.value *= U.smooth(.6, 3, Math.abs(s.dec - 23.44)); pDec.u.a.value *= U.smooth(.6, 3, Math.abs(s.dec + 23.44)); pEq.u.a.value *= U.smooth(.6, 3, Math.abs(s.dec)); pNow.u.und.value = lv > 1 ? .42 * (1 - ml) : 0; pNow.u.a.value = 1 - .62 * ml; pNow.u.tube.value = U.lerp(.10, .045, ml); for (const x of [pJun, pEq, pDec]) x.u.a.value *= 1 - ml;
    /* მთვარის ადგილი, გზა, ამოსვლისა და ჩასვლის მხარე */
    moonAt(s, mn, T);
    /* ამოსვლის და ჩასვლის წერტილები */
    riseP.g.visible = setP.g.visible = !pol && ml < .5; if (!pol) { riseP.g.rotation.y = -info.riseAz * D; setP.g.rotation.y = -info.setAz * D; } const fr = s.anchor === 'rise', fs = s.anchor === 'set', bm = s.beam;
    riseP.m.opacity = (fs ? .35 : bm ? .3 : .95) * (1 - ml * 2); setP.m.opacity = (fr ? .35 : bm ? .3 : .95) * (1 - ml * 2); for (const [o, on] of [[riseP, fr], [setP, fs]]) o.peg.scale.setScalar(on ? 1.25 : 1);
    /* სიმაღლე, ზენიტი, სინათლის კონა */
    altG.visible = s.angle && s.alt > 1; if (altG.visible) fan(s.az, s.alt); zen.visible = s.zenith; beamG.visible = bm && s.alt > 4;
    if (beamG.visible) { const st = 1 / Sun.sin(s.alt); spotG.rotation.y = -s.az * D; spotG.scale.set(BR, 1, BR * Math.min(st, 6)); beam.quaternion.setFromUnitVectors(V(0, 1, 0), U.dir(s.az, s.alt)); const z = s.place.lat < 0 ? -BZ : BZ; spotG.position.z = z; beam.position.set(0, .06, z).addScaledVector(U.dir(s.az, s.alt), 12); }
    /* ბავშვი */
    const o3 = lunar && mn ? mn : s, up = o3.alt > (lunar ? .5 : -2); if (kidAz === null) kidAz = o3.az; if (up) kidAz += U.wrap(o3.az - kidAz, 360) * (s.still ? 1 : 1 - Math.exp(-dt * 5)); const turn = 38; kid.rotation.y = (180 - kidAz + turn) * D;                    // ოდნავ გვერდულად დგას, რომ გაშვერილი ხელი ჩანდეს
    if (up) armTo.setFromUnitVectors(V(0, -1, 0), U.dir(kidAz, U.clamp(o3.alt, 2, 80)).applyAxisAngle(V(0, 1, 0), -kid.rotation.y)); else armTo.copy(rest[0]);
    kb.arms[0].quaternion.slerp(armTo, s.still ? 1 : 1 - Math.exp(-dt * 6)); kb.head.rotation.y = up ? -turn * .55 * D : 0; kb.head.rotation.x = U.damp(kb.head.rotation.x, up ? -U.clamp(o3.alt, 0, 60) * .55 * D : .12, 5, dt);
    /* წვრილმანი მოძრაობა */
    for (const m of smoke) { const a = (m.userData.i + T * .11) % 1; m.position.set(1.2 + Math.sin(a * 5 + m.userData.i * 6) * .18 + a * .7, 4.5 + a * 2.3, .95 + a * .3); m.scale.setScalar(.45 + a * 1.4); m.material.opacity = (1 - a) * .6 * S.smoke; }
    for (const f of flies) { const u = f.userData, a = u.a + T * u.v; f.position.set(Math.cos(a) * u.r, u.y + Math.sin(T * 1.7 + u.a) * .25, Math.sin(a * 1.3) * u.r); f.rotation.y = -a; const b = Math.sin(T * 14 + u.a) * .9; f.children[0].rotation.y = b; f.children[1].rotation.y = -b; }
    pool.userData.duck.forEach(o => { o.position.y += Math.sin(T * 2) * .0006; }); clouds.rotation.y = T * .006;

    /* წარწერები: ჯერ ამოსვლა და ჩასვლა, მერე დანარჩენი, რომ ერთმანეთს არ დაეფაროს */
    const boxes = [], foot = safe.b + 1, clash = (x, y, bw, bh) => boxes.some(b => b && Math.abs(b.x - x) < (b.w + bw) / 2 + 2 && Math.abs(b.y - y) < (b.h + bh) / 2 + 1);
    const place = (id, text, cls, at3, tries, o = {}) => {                       // პირველი თავისუფალი ადგილი; თუ არ არის, წარწერა იმალება
      const e = lab.set(id, text, cls); if (!e.w) { e.w = e.el.offsetWidth; e.h = e.el.offsetHeight; } if ((o.a ?? 1) < .02) { lab.hide(id); return false; }
      const v = at3.clone().project(cam), dx = o.dx || 0, x = U.clamp((v.x * .5 + .5) * w + dx, e.w / 2 + 6, w - e.w / 2 - 6);
      for (const dy of tries) { const y = U.clamp((-v.y * .5 + .5) * h + dy, e.h / 2 + 6 + (o.top || 0), h - e.h / 2 - 6 - foot); if (!clash(x, y, e.w, e.h)) { boxes.push(lab.put(id, at3, cam, w, h, { dx, dy, a: o.a ?? 1, bottom: foot, top: o.top || 0 })); return true; } }
      lab.hide(id); return false;
    };
    if (sunG.visible) boxes.push({ x: (q.x * .5 + .5) * w, y: (-q.y * .5 + .5) * h, w: 30, h: 30 });
    const mq = moonB.visible && mAt.clone().project(cam), mr = mq ? moonB.scale.x * h / (2 * Math.tan(cam.fov * D / 2) * cam.position.distanceTo(mAt)) : 0; if (mq && ml > .5) boxes.push({ x: (mq.x * .5 + .5) * w, y: (-mq.y * .5 + .5) * h, w: mr * 1.8, h: mr * 1.8 });
    if (lunar) for (const [id, t, az, on, off] of [['rise', 'მთვარე ამოდის', mn.riseAz, s.anchor === 'mrise', s.anchor === 'mset'], ['set', 'მთვარე ჩადის', mn.setAz, s.anchor === 'mset', s.anchor === 'mrise']]) { if (az == null) lab.hide(id); else place(id, w < 430 ? t.slice(7) : t, 'ev mn', U.dir(az, 0, R).setY(.4), on ? [-40, -54, 28] : [-18, -30, 26], { a: off ? .55 : 1 }); }
    else if (pol) { lab.hide('rise'); lab.hide('set'); } else {
      place('rise', 'ამოდის', 'ev rise', U.dir(info.riseAz, 0, R).setY(.4), fr ? [-36, -48] : [-18, -30, 26], { a: fs ? .55 : 1 });
      place('set', 'ჩადის', 'ev set', U.dir(info.setAz, 0, R).setY(.4), fs ? [-36, -48] : [-18, -30, 26], { a: fr ? .55 : 1 });
    }
    if (altG.visible && lv > 1) { lab.set('alt', s.altText, 'deg'); boxes.push(lab.put('alt', U.dir(s.az, s.alt * .5, 3.5), cam, w, h, {})); } else if (lunar && lv === 3 && mn.alt > 1) { boxes.push(...header); place('alt', mn.altText, 'arc', mAt, [0, 24], { dx: mr + 24 }) || place('alt', mn.altText, 'arc', mAt, [0, 24], { dx: -mr - 24 }); } else if (!lunar && lv === 3 && s.alt > 1 && !fr && !fs) { boxes.push(...header); place('alt', s.altText, 'arc', p, [0, 24], { dx: 50 }) || place('alt', s.altText, 'arc', p, [0, 24], { dx: -50 }) || place('alt', s.altText, 'arc', p, [34, 52], {}); } else lab.hide('alt');
    if (s.zenith) place('zen', w > 520 ? 'ზენიტი: ზუსტად თავზე' : 'ზენიტი', 'tag', V(0, R + .1, 0), w > 520 ? [-16, 22] : [8, 24, 40], { dx: w > 520 ? 0 : -50 }); else lab.hide('zen');
    [['ჩრდილოეთი', 0], ['აღმოსავლეთი', 90], ['სამხრეთი', 180], ['დასავლეთი', 270]].forEach(([t, az], i) => { const e = U.dir(az, 0, R + .1), far = e.dot(cam.position) < 0; place('c' + i, t, 'car ink', e, far ? (w < 520 ? [-23, -36, 12, -62] : [-13, 12, -38, -62, -72]) : [17, -10, -34]); });
    boxes.push(...header);                                                      // თარიღი და „ლაივი“ ზედა კუთხეებში
    if (mq && (lunar || s.alt < -7) && mn.alt > 0) place('moon', 'მთვარე', 'tag', mAt, [mr + 13, -mr - 13, mr + 30]) ; else lab.hide('moon');
    if (s.tip && lunar && mq) place('tip', s.touch ? 'გადამწიე თითით' : 'გადამწიე მაუსით', 'tag', mAt, [mr + 34, -mr - 34, mr + 56]); else if (s.tip && !lunar && sunG.visible) place('tip', s.touch ? 'გადამწიე თითით' : 'გადამწიე მაუსით', 'tag', p, [32, -34, 58]); else lab.hide('tip');
    for (const [id, dec, t] of [['r6', 23.44, s.names.jun], ['r3', 0, s.names.eq], ['r12', -23.44, s.names.dec]]) {
      const al = 90 - Math.abs(s.place.lat - dec), sd = s.place.lat < 0 ? -30 : 30, o = { dx: 26, a: !lunar && lv > 1 && al > 6 && !fr && !fs && !bm && !s.zenith && !turned() ? U.smooth(2.5, 6, Math.abs(s.dec - dec)) : 0 };
      place(id, t, 'arc', arcAt(dec, sd), [-12], o) || place(id, t, 'arc', arcAt(dec, -sd), [-12, -24, -36], { ...o, dx: -26, top: safe.head || 0 });                    // თუ მარჯვნივ ადგილი არ არის, მარცხნივ იწერება
    }
  }

  return {
    scene, cam, update, drawRing,
    size(W, H, s, edge) { w = W; h = H; safe = s; sky.edge.value.set(edge.x, edge.y); U.shift(cam, W, H, s); cam.updateProjectionMatrix(); lab.stale(); },
    stale() { lab.stale(); },
    head(b) { header = b; },
    // სად ჩანს ეკრანზე მზე მოცემული აზიმუტითა და სიმაღლით; hit = თითი მზეს მოხვდა
    sunAt(az, alt) { const q = U.dir(az, alt + 2.4 * U.smooth(-4, -.6, alt) * (1 - U.smooth(3, 14, alt)), R).project(cam); return { x: (q.x * .5 + .5) * w, y: (-q.y * .5 + .5) * h }; },
    hit(x, y, lunar) { if (!(lunar ? moonB : sunG).visible) return false; const q = (lunar ? mAt : sunG.position).clone().project(cam); return q.z < 1 && Math.hypot((q.x * .5 + .5) * w - x, (-q.y * .5 + .5) * h - y) < 34; },
    px(v) { fSnow.px.value = fPetal.px.value = fLeaf.px.value = v; },
    face(az, up = 0, now = false) { lookT = az; liftT = up; user.yaw = user.pitch = 0; user.zoom = 1; if (now) { look = az; lift = up; } },
    turn(dx, dy) { user.yaw += dx * .35; user.pitch = U.clamp(user.pitch + dy * .25, -40, 50); },
    zoom(f) { user.zoom = U.clamp(user.zoom * f, .7, 2.6); },
    reset() { user.yaw = user.pitch = 0; user.zoom = 1; },
  };
}
