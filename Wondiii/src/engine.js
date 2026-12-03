// A very small WebGL2 renderer: scene graph, soft shadows, satin/metal lighting and glow sprites.
export const M = {
  id: () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]),
  mul(a, b, o = new Float32Array(16)) {
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
    return o;
  },
  persp(fov, asp, n, f) {
    const t = 1/Math.tan(fov/2), o = new Float32Array(16);
    o[0]=t/asp; o[5]=t; o[10]=(f+n)/(n-f); o[11]=-1; o[14]=2*f*n/(n-f); return o;
  },
  ortho(s, n, f) {
    const o = M.id(); o[0]=1/s; o[5]=1/s; o[10]=-2/(f-n); o[14]=-(f+n)/(f-n); return o;
  },
  lookAt(e, t, u = [0,1,0]) {
    const z = norm(sub(e,t)), x = norm(cross(u,z)), y = cross(z,x);
    return new Float32Array([x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -dot(x,e),-dot(y,e),-dot(z,e),1]);
  },
  // translate * rotY * rotX * rotZ * scale
  compose(p, r, s) {
    const cx=Math.cos(r[0]), sx=Math.sin(r[0]), cy=Math.cos(r[1]), sy=Math.sin(r[1]), cz=Math.cos(r[2]), sz=Math.sin(r[2]);
    return new Float32Array([
      (cy*cz+sy*sx*sz)*s[0], cx*sz*s[0], (-sy*cz+cy*sx*sz)*s[0], 0,
      (-cy*sz+sy*sx*cz)*s[1], cx*cz*s[1], (sy*sz+cy*sx*cz)*s[1], 0,
      sy*cx*s[2], -sx*s[2], cy*cx*s[2], 0,
      p[0], p[1], p[2], 1]);
  },
  // inverse-transpose of the upper 3x3
  normal(m) {
    const a=m[0],b=m[1],c=m[2],d=m[4],e=m[5],f=m[6],g=m[8],h=m[9],i=m[10];
    const A=e*i-f*h, B=f*g-d*i, C=d*h-e*g; const det=a*A+b*B+c*C || 1e-9;
    return new Float32Array([A/det,B/det,C/det, (c*h-b*i)/det,(a*i-c*g)/det,(b*g-a*h)/det, (b*f-c*e)/det,(c*d-a*f)/det,(a*e-b*d)/det]);
  },
};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l];};

export const hex = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255);

/* ---------- geometry ---------- */
function grid(nu, nv, fn) {
  const pos=[], nor=[], idx=[];
  for (let v=0; v<=nv; v++) for (let u=0; u<=nu; u++) { const [p,n]=fn(u/nu, v/nv); pos.push(...p); nor.push(...n); }
  for (let v=0; v<nv; v++) for (let u=0; u<nu; u++) {
    const a=v*(nu+1)+u, b=a+1, c=a+nu+1, d=c+1; idx.push(a,b,d, a,d,c);
  }
  return { pos, nor, idx };
}
export const G = {
  roundedBox(w, h, d, r, seg = 4) {
    const half=[w/2,h/2,d/2]; r = Math.min(r, ...half);
    const out={pos:[],nor:[],idx:[]};
    const axis = (k) => { const L=half[k]-r, a=[]; for(let i=0;i<=seg;i++) a.push(-L - r*Math.tan((1-i/seg)*Math.PI/4)); for(let i=0;i<=seg;i++) a.push(L + r*Math.tan(i/seg*Math.PI/4)); return a; };
    const ax=[axis(0),axis(1),axis(2)];
    for (const [n,s] of [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]) {
      const i=(n+1)%3, j=(n+2)%3, A=ax[i], B=ax[j], base=out.pos.length/3;
      for (const b of B) for (const a of A) {
        const p=[0,0,0]; p[i]=a; p[j]=b; p[n]=s*half[n];
        const q=p.map((v,k)=>Math.max(-(half[k]-r), Math.min(half[k]-r, v)));
        const nn=norm(sub(p,q)); out.pos.push(q[0]+nn[0]*r, q[1]+nn[1]*r, q[2]+nn[2]*r); out.nor.push(...nn);
      }
      for (let y=0;y<B.length-1;y++) for (let x=0;x<A.length-1;x++) {
        const a=base+y*A.length+x, b=a+1, c=a+A.length, e=c+1;
        s>0 ? out.idx.push(a,b,e,a,e,c) : out.idx.push(a,e,b,a,c,e);
      }
    }
    return out;
  },
  // Revolve a profile of [radius, y] points, listed bottom to top. Hard corners stay crisp.
  lathe(profile, seg = 48) {
    const out={pos:[],nor:[],idx:[]};
    for (let k=0;k<profile.length-1;k++) {
      const [r0,y0]=profile[k], [r1,y1]=profile[k+1];
      const nOf=(i)=>{ const [a,b]=profile[i], [c,d]=profile[i+1]; return norm([d-b, a-c, 0]); };
      const here=nOf(k);
      const smooth=(j)=>{ if(j<0||j>profile.length-2) return here; const o=nOf(j); return dot(o,here)>0.7 ? norm([o[0]+here[0],o[1]+here[1],0]) : here; };
      const n0=smooth(k-1), n1=smooth(k+1), base=out.pos.length/3;
      for (const [r,y,n] of [[r0,y0,n0],[r1,y1,n1]]) for (let u=0;u<=seg;u++) {
        const a=u/seg*Math.PI*2, c=Math.cos(a), s=Math.sin(a);
        out.pos.push(r*c,y,-r*s); out.nor.push(n[0]*c,n[1],-n[0]*s);
      }
      for (let u=0;u<seg;u++){ const a=base+u,b=a+1,c=a+seg+1,d=c+1; out.idx.push(a,b,d,a,d,c); }
    }
    return out;
  },
  // A tier of cake: cylinder with rounded top and bottom edges.
  tier(r, h, e = 0.07) {
    const p=[[0,0],[r-e,0]];
    for(let i=0;i<=5;i++){const a=-Math.PI/2+i/5*Math.PI/2;p.push([r-e+Math.cos(a)*e, e+Math.sin(a)*e]);}
    for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;p.push([r-e+Math.cos(a)*e, h-e+Math.sin(a)*e]);}
    p.push([0,h]); return G.lathe(p, 64);
  },
  // Frosting skirt with uneven drips around the top edge of a tier.
  drips(r, count, depth) {
    return grid(144, 8, (u, v) => {
      const a=u*Math.PI*2, c=Math.cos(a), s=Math.sin(a);
      const k=u*count, i=Math.floor(k)%count, f=k-Math.floor(k);
      const len=0.07 + depth*Math.pow(Math.sin(f*Math.PI), 6)*(0.45+0.55*Math.abs(Math.sin(i*2.7+1)));
      const y=-(1-v)*len, bulge=r + Math.sin(Math.min(1,v*2.2)*Math.PI/2)*0.022 - (v>0.92?(v-0.92)*0.28:0);
      return [[bulge*c, y+0.012, -bulge*s], norm([c, v>0.92?0.9:0.05, -s])];
    });
  },
  sphere(r = 1, nu = 20, nv = 14) {
    return grid(nu, nv, (u, v) => { const a=u*Math.PI*2, b=(v-0.5)*Math.PI; const n=[Math.cos(b)*Math.cos(a), Math.sin(b), -Math.cos(b)*Math.sin(a)]; return [n.map(x=>x*r), n]; });
  },
  torus(R, r, nu = 40, nv = 12, flat = 1) {
    return grid(nu, nv, (u, v) => { const a=u*Math.PI*2, b=v*Math.PI*2; const n=[Math.cos(b)*Math.cos(a), Math.cos(b)*Math.sin(a), Math.sin(b)];
      return [[(R+r*Math.cos(b))*Math.cos(a), (R+r*Math.cos(b))*Math.sin(a), r*Math.sin(b)*flat], norm([n[0],n[1],n[2]/flat])]; });
  },
  heart(size = 1) {
    const pt=(u,v)=>{ const t=u*Math.PI*2, b=(v-0.5)*Math.PI, k=Math.cos(b);
      const x=Math.pow(Math.sin(t),3), y=(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16;
      return [x*k*size, (y*k+0.15*k)*size, Math.sin(b)*0.42*size]; };
    return grid(36, 14, (u, v) => {
      const p=pt(u,v), e=0.002, vv=Math.min(0.995,Math.max(0.005,v));
      let n=norm(cross(sub(pt(u+e,vv),pt(u-e,vv)), sub(pt(u,vv+e),pt(u,vv-e))));
      if (dot(n,p)<0) n=n.map(x=>-x);
      return [p,n];
    });
  },
};

/* ---------- scene graph ---------- */
export class Node {
  constructor(o = {}) { this.p=o.p||[0,0,0]; this.r=o.r||[0,0,0]; this.s=o.s||[1,1,1]; this.mesh=o.mesh||null; this.mat=o.mat||null; this.visible=true; this.cast=o.cast!==false; this.kids=[]; this.world=M.id(); }
  add(o) { const n = o instanceof Node ? o : new Node(o); this.kids.push(n); return n; }
}
export const mat = (color, o = {}) => ({ color: hex(color), color2: hex(o.color2 || color), rough: o.rough ?? 0.5, metal: o.metal ?? 0, emit: o.emit ?? 0, pattern: o.pattern ?? 0, shadowOnly: !!o.shadowOnly });

const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
uniform mat4 uM,uVP,uL; uniform mat3 uN;
out vec3 vW,vN,vO; out vec4 vS;
void main(){ vec4 w=uM*vec4(aP,1.); vW=w.xyz; vO=aP; vN=uN*aN; vS=uL*w; gl_Position=uVP*w; }`;
const FS = `#version 300 es
precision highp float;
in vec3 vW,vN,vO; in vec4 vS; out vec4 o;
uniform vec3 uColor,uColor2,uEye,uPoint,uPointColor;
uniform float uRough,uMetal,uEmit,uPattern,uShadowOnly;
uniform highp sampler2DShadow uShadow;
float shadow(){
  vec3 p=vS.xyz/vS.w*.5+.5; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.) return 1.;
  float s=0., t=1.6/float(textureSize(uShadow,0).x);
  for(int x=-2;x<=2;x++) for(int y=-2;y<=2;y++) s+=texture(uShadow,vec3(p.xy+vec2(x,y)*t,p.z-.004));
  return s/25.;
}
vec3 env(vec3 r){
  vec3 c=mix(vec3(.62,.46,.50),vec3(1.,.93,.95),smoothstep(-.5,.8,r.y));
  c+=vec3(1.,.85,.62)*pow(max(dot(r,normalize(vec3(.7,.4,.5))),0.),14.)*1.1;
  c+=vec3(.7,.62,1.)*pow(max(dot(r,normalize(vec3(-.8,.25,.35))),0.),10.)*.9;
  c+=vec3(.5)*smoothstep(.93,.99,sin(r.x*7.+r.y*3.))*smoothstep(-.1,.4,r.y);
  return c;
}
void main(){
  if(uShadowOnly>.5){
    float d=length(vW.xz); float a=((1.-shadow())*.45+.38*exp(-d*d*.55))*smoothstep(3.4,1.2,d);
    o=vec4(vec3(.07,.02,.1)*a,a); return;
  }
  vec3 N=normalize(vN), V=normalize(uEye-vW);
  vec3 base=uColor;
  if(uPattern>.5&&uPattern<1.5){ // candy stripes
    float a=atan(vO.z,vO.x); base=mix(uColor,uColor2,smoothstep(-.15,.15,sin(a*2.+vO.y*38.))); }
  if(uPattern>1.5){ // scattered foil dots
    vec3 f=abs(cross(dFdx(vO),dFdy(vO)));
    vec2 q=(f.x>f.y&&f.x>f.z)?vO.yz:(f.y>f.z?vO.xz:vO.xy);
    vec2 g=q*4.6; g.x+=mod(floor(g.y),2.)*.5; vec2 c=fract(g)-.5;
    base=mix(uColor,uColor2,1.-smoothstep(.1,.14,abs(c.x)+abs(c.y))); }
  vec3 L=normalize(vec3(3.,6.,4.)); float sh=shadow();
  float diff=max(dot(N,L),0.)*sh, wrap=dot(N,L)*.5+.5;
  vec3 hemi=mix(vec3(.36,.22,.40),vec3(.66,.60,.70),N.y*.5+.5);
  vec3 fill=vec3(.42,.34,.70)*max(dot(N,normalize(vec3(-4.,1.,2.))),0.)*.42;
  vec3 col=base*(hemi*(.72+.28*wrap)+vec3(1.,.92,.84)*diff*.58+fill);
  vec3 H=normalize(L+V); float sp=pow(max(dot(N,H),0.),mix(140.,8.,uRough))*(1.-uRough*.85)*sh;
  col+=sp*mix(vec3(.6),base,uMetal);
  vec3 R=reflect(-V,N);
  col=mix(col, base*env(R)*1.05+sp*.7, uMetal);
  float fr=pow(1.-max(dot(N,V),0.),3.);
  col+=fr*vec3(.72,.52,.95)*(.38-.2*uMetal);
  vec3 pl=uPoint-vW; float dd=dot(pl,pl);
  col+=base*uPointColor*max(dot(N,normalize(pl))*.7+.3,0.)/(1.+dd*1.4);
  col=mix(col,base,clamp(uEmit,0.,1.))+base*max(uEmit-1.,0.);
  col=col/(1.+max(col-.82,0.)*.8);
  o=vec4(col,1.);
}`;
const DVS = `#version 300 es
layout(location=0) in vec3 aP; uniform mat4 uM,uL; void main(){ gl_Position=uL*uM*vec4(aP,1.); }`;
const DFS = `#version 300 es
precision mediump float; void main(){}`;
const SVS = `#version 300 es
layout(location=0) in vec2 aQ; uniform mat4 uV,uP; uniform vec3 uAt; uniform vec2 uSize; out vec2 vQ;
void main(){ vQ=aQ; vec4 c=uV*vec4(uAt,1.); c.xy+=aQ*uSize; gl_Position=uP*c; }`;
const SFS = `#version 300 es
precision mediump float; in vec2 vQ; uniform vec4 uC; uniform float uSoft; out vec4 o;
void main(){ float d=length(vQ); if(d>1.) discard; float a=pow(1.-d,uSoft)*uC.a; o=vec4(uC.rgb*a,a*(1.-step(uSoft,1.7)*.0)); }`;

export class Renderer {
  // Returns null when WebGL2 is unavailable so the caller can show a CSS fallback.
  static create(canvas) {
    try {
      const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
      return gl ? new Renderer(canvas, gl) : null;
    } catch (e) { console.warn('3D unavailable', e); return null; }
  }
  constructor(canvas, gl) {
    this.canvas=canvas; this.gl=gl;
    this.small = Math.min(window.innerWidth, window.innerHeight) < 700;
    this.main=this.program(VS,FS); this.depth=this.program(DVS,DFS); this.sprite=this.program(SVS,SFS);
    this.meshes=new Map();
    const size=this.shadowSize=this.small?768:1536;
    const tex=this.shadowTex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);
    for (const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D,k,v);
    this.fbo=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0); gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    this.quad=gl.createVertexArray(); gl.bindVertexArray(this.quad);
    const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.bindVertexArray(null);
    this.root=new Node(); this.camera={ eye:[0,3,9], target:[0,1,0], fov:0.6 };
    this.point={ p:[0,3,0], c:[0,0,0] }; this.sprites=[];
  }
  program(v, f) {
    const gl=this.gl, p=gl.createProgram();
    for (const [t,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]) {
      const s=gl.createShader(t); gl.shaderSource(s,src); gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);
    }
    gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u={}; const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
    for(let i=0;i<n;i++){const nm=gl.getActiveUniform(p,i).name; u[nm]=gl.getUniformLocation(p,nm);}
    return { p, u };
  }
  vao(geo) {
    let m=this.meshes.get(geo); if(m) return m;
    const gl=this.gl, v=gl.createVertexArray(); gl.bindVertexArray(v);
    [geo.pos,geo.nor].forEach((data,i)=>{ const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0); });
    const ib=gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(geo.idx),gl.STATIC_DRAW);
    gl.bindVertexArray(null); m={v,n:geo.idx.length}; this.meshes.set(geo,m); return m;
  }
  resize() {
    const dpr=Math.min(window.devicePixelRatio||1, this.small?1.6:2);
    const w=Math.max(1,Math.round(this.canvas.clientWidth*dpr)), h=Math.max(1,Math.round(this.canvas.clientHeight*dpr));
    if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
  }
  render() {
    const gl=this.gl; if(gl.isContextLost()) return;
    this.resize();
    const list=[];
    const walk=(n,parent)=>{ if(!n.visible) return; M.mul(parent,M.compose(n.p,n.r,n.s),n.world); if(n.mesh) list.push(n); for(const k of n.kids) walk(k,n.world); };
    walk(this.root,M.id());
    const light=M.mul(M.ortho(4.2,0.5,18), M.lookAt([3.2,7,4.2],[0,0.8,0]));
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo); gl.viewport(0,0,this.shadowSize,this.shadowSize); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.depth.p); gl.uniformMatrix4fv(this.depth.u.uL,false,light);
    // unbind shadow texture while writing to it
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,null);
    for(const n of list){ if(!n.cast||n.mat.shadowOnly||n.mat.emit>0.9) continue; const m=this.vao(n.mesh); gl.uniformMatrix4fv(this.depth.u.uM,false,n.world); gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0); }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,this.canvas.width,this.canvas.height);
    gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const asp=this.canvas.width/this.canvas.height, c=this.camera;
    // widen the vertical field of view on tall screens so the model never gets cropped
    const fov = asp<1 ? 2*Math.atan(Math.tan(c.fov/2)/Math.max(asp,0.55)) : c.fov;
    const P=M.persp(fov,asp,0.1,60), V=M.lookAt(c.eye,c.target), VP=M.mul(P,V);
    const U=this.main.u; gl.useProgram(this.main.p);
    gl.uniformMatrix4fv(U.uVP,false,VP); gl.uniformMatrix4fv(U.uL,false,light); gl.uniform3fv(U.uEye,c.eye);
    gl.uniform3fv(U.uPoint,this.point.p); gl.uniform3fv(U.uPointColor,this.point.c);
    gl.bindTexture(gl.TEXTURE_2D,this.shadowTex); gl.uniform1i(U.uShadow,0);
    const draw=(n)=>{ const m=this.vao(n.mesh), t=n.mat; gl.uniformMatrix4fv(U.uM,false,n.world); gl.uniformMatrix3fv(U.uN,false,M.normal(n.world));
      gl.uniform3fv(U.uColor,t.color); gl.uniform3fv(U.uColor2,t.color2); gl.uniform1f(U.uRough,t.rough); gl.uniform1f(U.uMetal,t.metal); gl.uniform1f(U.uEmit,t.emit); gl.uniform1f(U.uPattern,t.pattern); gl.uniform1f(U.uShadowOnly,t.shadowOnly?1:0);
      gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0); };
    for(const n of list) if(!n.mat.shadowOnly) draw(n);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    for(const n of list) if(n.mat.shadowOnly) draw(n);
    // glows: additive-leaning premultiplied sprites
    gl.useProgram(this.sprite.p); gl.uniformMatrix4fv(this.sprite.u.uV,false,V); gl.uniformMatrix4fv(this.sprite.u.uP,false,P);
    gl.bindVertexArray(this.quad);
    for(const s of this.sprites){ if(s.a<=0.002) continue;
      gl.blendFunc(gl.ONE, s.smoke ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
      gl.uniform3fv(this.sprite.u.uAt,s.p); gl.uniform2f(this.sprite.u.uSize,s.w,s.h??s.w); gl.uniform4f(this.sprite.u.uC,...s.c,s.a); gl.uniform1f(this.sprite.u.uSoft,s.soft??2.2);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4); }
    gl.bindVertexArray(null); gl.depthMask(true);
  }
  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
