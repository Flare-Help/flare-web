// The burning flare behind the phone: red smoke lit from one point, with sparks coming off it.
// Drawn at reduced size, because smoke is soft anyway, and only while it is on screen.
const FRAG = `
precision highp float;
uniform vec2 size, src; uniform float t;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for(int i = 0; i < 5; i++){ v += a*noise(p); p = mat2(1.6,1.2,-1.2,1.6)*p; a *= .5; } return v; }
float sparks(vec2 p, float scale, float speed){
  p.y -= t*speed; p.x += sin(p.y*2.+t*.4)*.06; p *= scale;
  vec2 c = floor(p); float h = hash(c); if(h < .86) return 0.;
  vec2 o = fract(p) - .5 - (vec2(hash(c+3.), hash(c+7.)) - .5)*.7;
  return smoothstep(.055, .0, length(o)) * (.5 + .5*sin(t*2.*h + h*40.));
}
void main(){
  vec2 p = (gl_FragCoord.xy - src*size) / size.y;
  float d = length(p*vec2(1.,.82));
  vec2 q = p*1.7 + vec2(0., -t*.07);
  vec2 w = vec2(fbm(q + t*.03), fbm(q + 5.2 - t*.02));
  float s = fbm(q + 1.9*w);
  s = smoothstep(.28, .82, s);
  float glow = exp(-d*2.7);
  float plume = exp(-abs(p.x + (w.x-.5)*.5)*2.6) * smoothstep(-.75, .35, p.y) * .5;
  float light = s*(glow*1.75 + plume*.75) + exp(-d*6.)*.35;
  vec3 col = mix(vec3(.30,.0,.02), vec3(1.,.16,.17), smoothstep(.05,.75,light)) * light * 1.35;
  col += vec3(1.,.55,.42) * pow(max(light-.62,0.),1.5) * .9;
  float near = exp(-d*1.9);
  col += vec3(1.,.42,.32) * (sparks(p,11.,.10) + sparks(p+3.7,17.,.16)*.8) * near * 1.7;
  col *= smoothstep(0., .22, gl_FragCoord.y/size.y);
  col += (hash(gl_FragCoord.xy + fract(t)) - .5) * .012;
  gl_FragColor = vec4(max(col, 0.) + vec3(.0196,.0196,.0235), 1.);
}`;

export function createSmoke(canvas, still) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return;
  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); canvas.remove(); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); gl.useProgram(prog);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(prog, n), size = u('size'), src = u('src'), time = u('t');

  let visible = true, queued = false;
  const draw = now => {
    queued = false;
    gl.uniform1f(time, still ? 12 : now / 1000 + 12);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (visible && !still) next();
  };
  const next = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  new ResizeObserver(() => {
    const k = Math.min(.6, 760 / canvas.clientWidth);
    canvas.width = Math.max(1, canvas.clientWidth * k); canvas.height = Math.max(1, canvas.clientHeight * k);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
    if (innerWidth <= 820) gl.uniform2f(src, .5, .3); else gl.uniform2f(src, .73, .54);
    next();
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) next(); }).observe(canvas);
}
