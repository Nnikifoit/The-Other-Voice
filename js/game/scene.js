"use strict";
// Графика: рендер, сцена, камера, модели персонажей, свет, пост-эффект
/* ---------- графика ---------- */
let R;
try {
  R = new THREE.WebGLRenderer({
    canvas: $("c"),
    antialias: false,
    powerPreference: "high-performance",
  });
} catch (e) {
  $("load").innerHTML =
    "<p>Браузер не смог включить 3D. Открой игру в Chrome или Safari с включённым аппаратным ускорением.</p>";
  throw e;
}
R.physicallyCorrectLights = true;
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020203);
scene.fog = new THREE.FogExp2(0x040507, 0.05);
const cam = new THREE.PerspectiveCamera(70, 1, 0.05, 60);
scene.add(cam);
buildWorld(scene, S);
const guest = buildGuest();
scene.add(guest);
guest.visible = false;
const phantom = buildGhosts();
scene.add(phantom);
phantom.visible = false;
for (const h of World.hides)
  if (h.cand) {
    const free = (p) =>
      World.grid[Math.floor(p.z)]?.[Math.floor(p.x)] === 0 &&
      !World.cols.some(
        (c) => p.x > c[0] - 0.22 && p.x < c[2] + 0.22 && p.z > c[1] - 0.22 && p.z < c[3] + 0.22,
      );
    Object.assign(h, h.cand.find((c) => free(c.out)) || h.cand[0]);
  }
const vera = buildVera();
scene.add(vera);
vera.visible = false;
const guy = buildGuy();
scene.add(guy);
guy.visible = false;
const rackM = World.mini("r", ({ cyl, lathe, sph }) => {
  cyl("wood", 0.022, 0.026, 2.1, 0, 1.05, 0, { t: 0x3b2217 });
  lathe(
    "cloth",
    [
      [0.3, 0.35],
      [0.27, 0.9],
      [0.2, 1.3],
      [0.23, 1.65],
      [0.19, 1.85],
      [0.08, 1.95],
    ],
    0,
    0,
    0,
    { t: 0x141316, s: 22 },
  );
  for (const s of [-1, 1])
    cyl("cloth", 0.055, 0.045, 0.8, s * 0.25, 1.42, 0, { t: 0x141316, rz: s * 0.07 });
  sph("cloth", 0.1, 0, 2.1, 0, { t: 0x0c0b0c, sy: 1.1 });
  cyl("cloth", 0.2, 0.205, 0.014, 0, 2.2, 0, { t: 0x17151a, s: 24 });
  cyl("cloth", 0.11, 0.13, 0.16, 0, 2.28, 0, { t: 0x17151a, s: 20 });
});
scene.add(rackM);
rackM.visible = false;
const dolls = [];
for (let i = 0; i < 10; i++) {
  const m = buildDoll(i);
  scene.add(m);
  dolls.push({ m, x: 0, z: 0, yaw: 0, home: null, on: false, i, k: i });
}
scene.add(new THREE.HemisphereLight(0x8c9bc0, 0x3a2a1c, 0.3));
const spot = new THREE.SpotLight(0xffe9c6, 0, 28, 0.56, 0.85, 2);
spot.castShadow = true;
spot.shadow.bias = -0.0012;
spot.shadow.normalBias = 0.02;
spot.shadow.camera.near = 0.15;
spot.shadow.radius = 2;
scene.add(spot, spot.target);
const fill = new THREE.PointLight(0xffdcb0, 0, 5, 2);
scene.add(fill);
const NL = 5,
  pool = [];
for (let i = 0; i < NL; i++) {
  const l = new THREE.PointLight(0xffffff, 0, 7, 2);
  scene.add(l);
  pool.push({ l, src: null, k: 0 });
}
const jl = new THREE.PointLight(0xffe0c0, 0, 3, 2);
scene.add(jl);
const dust = (() => {
  const n = 260,
    g = new THREE.BufferGeometry(),
    p = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) p[i] = (Math.random() - 0.5) * (i % 3 == 1 ? 3 : 9);
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const t = Tex.T(
    Tex.cv(32, 32, (g) => {
      const q = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      q.addColorStop(0, "rgba(255,240,210,1)");
      q.addColorStop(1, "rgba(255,240,210,0)");
      g.fillStyle = q;
      g.fillRect(0, 0, 32, 32);
    }),
  );
  const m = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      map: t,
      size: 0.022,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  m.frustumCulled = false;
  scene.add(m);
  return m;
})();
// постобработка
const post = {
  cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  sc: new THREE.Scene(),
  q: null,
};
post.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
post.sc.add(post.q);
const VS = "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";
const mB = new THREE.ShaderMaterial({
  uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } },
  vertexShader: VS,
  fragmentShader:
    "varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float k=exp(-float(i*i)/10.);vec3 c=min(texture2D(t,v+d*float(i)).rgb,vec3(3.5));s+=max(c-th,0.)*k;w+=k;}gl_FragColor=vec4(s/w,1.);}",
  depthTest: false,
});
const mC = new THREE.ShaderMaterial({
  uniforms: {
    t: { value: null },
    b: { value: null },
    time: { value: 0 },
    ex: { value: 1 },
    fear: { value: 0 },
    fade: { value: 0 },
    red: { value: 0 },
    asp: { value: 1 },
  },
  vertexShader: VS,
  depthTest: false,
  fragmentShader: `varying vec2 v;uniform sampler2D t,b;uniform float time,ex,fear,fade,red,asp;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time*3.1)*43758.5453);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 c=v-.5;float r=dot(c,c);vec2 uv=v+c*r*(-.04-.05*fear);uv.x+=fear*.004*sin(uv.y*34.+time*9.);float a=.0012+.006*fear;vec3 k;k.r=texture2D(t,uv+c*a).r;k.g=texture2D(t,uv).g;k.b=texture2D(t,uv-c*a).b;
k+=texture2D(b,uv).rgb*.55;k*=ex;k=aces(k);k=pow(k,vec3(1./2.2));float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,.92-.45*fear);k=mix(k,k*vec3(.93,1.,1.06),smoothstep(.35,0.,l));
float vg=smoothstep(.95,.22,length(c*vec2(min(asp,1.5),1.2))*(1.+fear*.35));k*=mix(.18,1.,vg);k+=(h(v*vec2(913.,711.))-.5)*(.055+.09*fear);k=mix(k,vec3(.35,0.,0.),red*(1.-vg*.6));gl_FragColor=vec4(k*(1.-fade),1.);}`,
});
let rtS, rtA, rtB;
function size() {
  const w = innerWidth || 800,
    h = innerHeight || 600,
    pr = opt.q == "high" ? Math.min(devicePixelRatio || 1, 1.5) : opt.q == "mid" ? 1 : 0.65;
  R.setPixelRatio(pr);
  R.setSize(w, h, false);
  cam.aspect = w / h;
  cam.fov = w < h ? 82 : 70;
  cam.updateProjectionMatrix();
  const W = (w * pr) | 0,
    H = (h * pr) | 0;
  [rtS, rtA, rtB].forEach((r) => r && r.dispose());
  const hf =
      R.capabilities.isWebGL2 &&
      (R.extensions.get("EXT_color_buffer_float") ||
        R.extensions.get("EXT_color_buffer_half_float")),
    o = { type: hf ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat };
  rtS =
    opt.q != "low" && R.capabilities.isWebGL2
      ? new THREE.WebGLMultisampleRenderTarget(W, H, o)
      : new THREE.WebGLRenderTarget(W, H, o);
  rtA = new THREE.WebGLRenderTarget(W >> 2, H >> 2, o);
  rtB = rtA.clone();
  mC.uniforms.asp.value = w / h;
  const sm = opt.q == "high" ? 1024 : 512;
  if (spot.shadow.mapSize.x != sm) {
    spot.shadow.mapSize.set(sm, sm);
    if (spot.shadow.map) {
      spot.shadow.map.dispose();
      spot.shadow.map = null;
    }
  }
}
function render() {
  R.setRenderTarget(rtS);
  R.render(scene, cam);
  const P = (m, t) => {
    post.q.material = m;
    R.setRenderTarget(t);
    R.render(post.sc, post.cam);
  };
  mB.uniforms.t.value = rtS.texture;
  mB.uniforms.th.value = 0.75;
  mB.uniforms.d.value.set(1.6 / rtA.width, 0);
  P(mB, rtA);
  mB.uniforms.t.value = rtA.texture;
  mB.uniforms.th.value = 0;
  mB.uniforms.d.value.set(0, 1.6 / rtA.height);
  P(mB, rtB);
  mC.uniforms.t.value = rtS.texture;
  mC.uniforms.b.value = rtB.texture;
  P(mC, null);
}
