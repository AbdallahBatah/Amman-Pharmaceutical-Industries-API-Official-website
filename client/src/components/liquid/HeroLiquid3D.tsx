import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import GooeyBlobs from "./GooeyBlobs";

/**
 * Hybrid hero liquid: a raymarched, glossy maroon drop with satellite droplets that merge
 * and follow the cursor (WebGL, desktop with a capable GPU). Falls back to a light 2D gooey
 * version on small screens, low-power devices, reduced motion, or when WebGL is unavailable.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse;
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float map(vec3 p){
  float t = uTime*.45;
  p.xy *= rot(-uMouse.x*.18);
  p.yz *= rot(uMouse.y*.15);
  // teardrop body: big sphere + tapering spheres toward the tip (tip up, like the logo)
  float wob = sin(t*2.3)*.03;
  float d = length(p-vec3(0.,-.25,0.)) - (.78+wob);
  d = smin(d, length(p-vec3(0.,.42,0.)) - .42, .5);
  d = smin(d, length(p-vec3(0.,.86,0.)) - .17, .42);
  d = smin(d, length(p-vec3(0.,1.12,0.)) - .05, .3);
  for(int i=0;i<6;i++){
    float fi=float(i);
    vec3 c = vec3(sin(t*.8+fi*1.9)*1.18, cos(t*.6+fi*2.3)*.95-.2, sin(t*.5+fi*1.3)*.6);
    c.xy += uMouse*vec2(.35,.28)*(.35+fi*.1);
    d = smin(d, length(p-c) - (.11+.035*fi), .5);
  }
  return d;
}
vec3 nrm(vec3 p){ vec2 e=vec2(.002,0.); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y);
  vec3 ro=vec3(0.,.05,5.4), rd=normalize(vec3(uv*1.05,-1.9));
  float t=0., md=1e3; bool hit=false;
  for(int i=0;i<72;i++){ vec3 p=ro+rd*t; float d=map(p); md=min(md,d); if(d<.001){hit=true;break;} t+=d*.9; if(t>10.) break; }
  if(!hit){ float a=smoothstep(.035,0.,md)*.0; gl_FragColor=vec4(0.,0.,0.,a); return; }
  vec3 p=ro+rd*t, n=nrm(p), v=-rd;
  vec3 L=normalize(vec3(-.55,.8,.6));
  vec3 base=vec3(.50,.07,.19);
  float dif=clamp(dot(n,L),0.,1.);
  float spec=pow(clamp(dot(reflect(-L,n),v),0.,1.),70.)*1.3;
  float spec2=pow(clamp(dot(reflect(-normalize(vec3(.7,.2,.5)),n),v),0.,1.),30.)*.35;
  float fres=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 r=reflect(rd,n);
  vec3 env=mix(vec3(.98,.9,.92), vec3(.35,.04,.12), smoothstep(-.3,.8,-r.y));
  vec3 col=base*(.35+.75*dif) + env*fres*.55 + vec3(1.)*spec + vec3(1.,.85,.9)*spec2;
  // subsurface-ish glow on the shadow side
  col += vec3(.55,.08,.2)*pow(clamp(dot(n,-L),0.,1.),2.)*.25;
  col = pow(col, vec3(.95));
  gl_FragColor=vec4(col,1.);
}`;

function canUseWebGL() {
  if (typeof window === "undefined") return false;
  if (window.innerWidth < 1024) return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory && nav.deviceMemory < 4) return false;
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl");
  } catch {
    return false;
  }
}

export default function HeroLiquid3D({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"3d" | "2d" | null>(null);

  useEffect(() => {
    setMode(!reduce && canUseWebGL() ? "3d" : "2d");
  }, [reduce]);

  useEffect(() => {
    if (mode !== "3d") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: true, alpha: true });
    if (!gl) { setMode("2d"); return; }

    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { setMode("2d"); return; }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uMouse = gl.getUniformLocation(prog, "uMouse");

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.tx = Math.max(-1.5, Math.min(1.5, ((e.clientX - r.left) / r.width) * 2 - 1));
      mouse.ty = Math.max(-1.5, Math.min(1.5, -(((e.clientY - r.top) / r.height) * 2 - 1)));
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let visible = true;
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) loop(); }, { threshold: 0 });
    io.observe(canvas);

    let frame = 0;
    const t0 = performance.now();
    const loop = () => {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, (performance.now() - t0) / 1000);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      frame = requestAnimationFrame(loop);
    };
    const onVis = () => { if (!document.hidden) loop(); };
    document.addEventListener("visibilitychange", onVis);
    loop();

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [mode]);

  if (mode === "2d") return <GooeyBlobs className={className} />;
  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: "100%", height: "100%", WebkitMaskImage: "radial-gradient(circle at 50% 50%, #000 58%, transparent 71%)", maskImage: "radial-gradient(circle at 50% 50%, #000 58%, transparent 71%)" }}
      aria-hidden="true"
      data-testid="hero-liquid-3d"
    />
  );
}
