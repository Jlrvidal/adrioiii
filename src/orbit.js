import {
  architectureMesh,
  perimeter,
  plazaRing,
  streetRing,
} from './mesh.js?v=4.6.1'

// Dos pasadas. La primera proyecta la profundidad desde el sol, la segunda
// usa esa proyección para sombrear los vuelos, los huecos y el patio.
const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 tint;
layout(location=3) in vec3 info;
uniform mat3 camera,solar;
uniform vec4 lens;
uniform vec3 center;
uniform float stepId,boom;
uniform bool shadow;
out vec3 world,norm,color,sunPos;
flat out int kind;
void main(){
 world=position; norm=normal; color=tint; kind=int(info.x);
 if(stepId<info.y||stepId>info.z){gl_Position=vec4(3,3,3,1);return;}
 if(kind==8){
   mat2 rot=mat2(cos(boom),sin(boom),-sin(boom),cos(boom));
   world.xy=rot*position.xy;norm.xy=rot*normal.xy;
 }
 sunPos=solar*(world-vec3(0,0,1))/vec3(10.,10.,-16.);
 if(shadow)gl_Position=vec4(sunPos,1);
 else{
   vec3 p=camera*(world-center);
   float d=22.-p.z;
   gl_Position=vec4(p.xy*lens.xy+lens.zw*d,d*1.03-1.6,d);
 }
}`
const fragment = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 world,norm,color,sunPos;
flat in int kind;
uniform sampler2DShadow depthMap;
uniform vec3 sun,eye;
uniform float warmth,cut,stepId;
uniform bool shadow;
out vec4 outColor;
float hash(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float seam(vec2 uv){
 vec2 edge=abs(fract(uv+.5)-.5);
 vec2 width=max(fwidth(uv),vec2(.001));
 vec2 line=(1.-smoothstep(vec2(0),width,edge))*clamp(.05/width,0.,1.);
 return max(line.x,line.y);
}
void main(){
 if(world.y<cut||(stepId>6.5&&cut< -10.&&world.z< -.154))discard;
 if(shadow){outColor=vec4(1);return;}
 vec3 n=gl_FrontFacing?norm:-norm;
 vec3 view=normalize(eye-world);
 float direct=max(0.,dot(n,sun));
 vec3 q=sunPos*.5+.5;
 float vis=0.;
 if(direct>0.){
   float bias=.00036+.00125*(1.-direct);
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
     vis+=texture(depthMap,vec3(q.xy+vec2(float(i),float(j))*.00067,q.z-bias))/9.;
   }
 }
 float alpha=1.;
 vec3 albedo=color;
 vec2 uv=abs(n.z)>.7?world.xy:vec2(dot(world.xy,vec2(-n.y,n.x)),world.z);
 float grain=hash(floor(uv*380.))-.5;
 if(kind==1){
   vec2 courses=uv*vec2(11.,33.);
   courses.x+=.5*mod(floor(courses.y),2.);
   albedo+=vec3(.055*(hash(floor(courses))-.5)+.095*seam(courses));
 }else if(kind==0||kind==4||kind==9){
   albedo+=grain*(kind==9?.068:.032);
   if(kind==4)albedo*=1.-.15*seam(uv*vec2(3.2));
   if(kind==0&&abs(n.z)<.5)albedo*=1.-.09*seam(uv*vec2(1.15,1.));
 }else if(kind==5){
   albedo*=.93+grain*.115;
   direct=.35+.7*direct;
 }
 vec3 ambient=vec3(.62,.67,.73)+n.z*.083;
 vec3 rays=mix(vec3(.48,.44,.37),vec3(.65,.37,.18),warmth);
 vec3 result=albedo*(ambient+rays*direct*vis);
 if(kind==2||kind==3){
    vec3 r=reflect(-view,n);
    float horizon=smoothstep(-.23,.32,r.z);
    vec3 reflection=mix(vec3(.20,.24,.25),vec3(.67,.81,.9),horizon);
    float edge=pow(1.-clamp(dot(view,n),0.,1.),3.);
    float sunspot=pow(max(0.,dot(r,sun)),80.);
    if(kind==2){
      result=mix(result*.73,reflection,.18+.42*edge+.28*horizon);
      result+=vec3(.23,.18,.1)*sunspot+.038*step(.91,fract(uv.x*17.));
    }else{
      result=mix(vec3(.46,.64,.65),reflection,.65)+.36*sunspot;
      alpha=.37+.47*edge;
    }
 }
 if(kind==6){
    float caustic=sin(world.x*34.+sin(world.y*23.))*sin(world.y*18.+sin(world.x*28.));
    result=mix(vec3(.05,.46,.58),vec3(.34,.85,.86),.5+.22*caustic+.22*vis);
 }
 if(world.z<-.16){
    result=albedo*(.52+.24*smoothstep(-.95,-.2,mod(world.z,1.)-1.));
    if(kind==7)result=albedo;
 }
 if(cut> -10.&&world.y< -3.48){
   float h=fract(world.z);
   float d=world.y-cut;
   float ao=smoothstep(.0,.18,h)*(1.-smoothstep(.72,.955,h));
   if(kind==10) {
     vec2 st=uv*vec2(12.,2.);
     st.y+=hash(vec2(floor(st.x),0.));
     albedo*=.92+.1*hash(floor(st))-.12*seam(st)+.04*sin(uv.x*96.);
   }
   if(world.z>=0.&&kind!=2){
     vec3 bounce=vec3(1.,.945,.86)*(.8+.13*ao+.08*n.z-.09*d);
     result=albedo*(bounce+vec3(.18,.14,.12)*direct*vis);
   }
   if(world.z<0.){
     float pool=pow(.5+.5*cos((world.x+.03)*3.14159),3.);
     result=albedo*(.62+.1*n.z+.14*ao+.28*pool*smoothstep(.24,.86,h));
   }
   if(kind==11)result=albedo;
 }
 if(kind==7)result=albedo;
 outColor=vec4(result,alpha);
}`
const rad = Math.PI / 180
function axes(yaw, pitch) {
  const a = yaw * rad,
    b = pitch * rad,
    c = Math.cos(a),
    s = Math.sin(a),
    h = Math.cos(b),
    v = Math.sin(b)
  return [c, -s * v, s * h, s, c * v, -c * h, 0, h, v]
}
const dot = (m, j, p) => m[j] * p[0] + m[j + 3] * p[1] + m[j + 6] * p[2]
// El ajuste considera la parcela irregular y la altura de la fase actual.
export function framing(yaw, pitch, aspect, step, section) {
  const m = axes(yaw, pitch),
    top = step === 7 ? 4.5 : 6.05,
    bottom = section || step !== 7 ? -2.2 : 0
  const center = [0, 0, (top + bottom) / 2]
  const project = ([x, y, z]) => {
    const p = [x, y, z - center[2]],
      d = 22 - dot(m, 2, p)
    return [dot(m, 0, p) / d, dot(m, 1, p) / d]
  }
  const bounds = perimeter
    .slice(0, 4)
    .flatMap(([x, y]) =>
      [bottom, top].map((z) =>
        project([x, section ? Math.max(y, -4.62) : y, z]),
      ),
    )
  if (step === 7) {
    for (const [x, y] of [
      ...plazaRing,
      ...streetRing,
      [-4.75, -6.35],
      [-6.3, 3.05],
      [5.3, 6.8],
    ]) {
      if (!section || y >= -4.63) bounds.push(project([x, y, -0.155]))
    }
  }
  const span = (j) => {
    const values = bounds.map((p) => p[j])
    return [Math.min(...values), Math.max(...values)]
  }
  const [l, r] = span(0),
    [b, t] = span(1)
  const scale =
    Math.min((1.84 * aspect) / (r - l), 1.81 / (t - b)) * (section ? 0.91 : 1)
  const lens = [
    scale / aspect,
    scale,
    (-(l + r) * scale) / (2 * aspect),
    (-(b + t) * scale) / 2,
  ]
  return {
    m,
    center,
    lens,
    project: (p) => project(p).map((u, i) => u * lens[i] + lens[2 + i]),
  }
}
export function createOrbit(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const location = Object.fromEntries(
    [
      'camera',
      'solar',
      'lens',
      'center',
      'eye',
      'sun',
      'warmth',
      'shadow',
      'cut',
      'stepId',
      'boom',
    ].map((k) => [k, gl.getUniformLocation(program, k)]),
  )
  const { vertices, opaque, count, environment, crane, sectionStart } =
    architectureMesh()
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
  for (let i = 0; i < 4; i++) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, 12 * i)
  }
  const depth = gl.createTexture(),
    fbo = gl.createFramebuffer(),
    size = 1536
  gl.bindTexture(gl.TEXTURE_2D, depth)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size)
  for (const [param, value] of [
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, param, value)
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.TEXTURE_2D,
    depth,
    0,
  )
  gl.drawBuffers([gl.NONE])
  gl.readBuffer(gl.NONE)
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
    throw Error('Mapa de sombras no disponible')
  gl.enable(gl.DEPTH_TEST)
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  let previous = ''
  return function draw({
    yaw,
    pitch,
    step,
    light,
    section,
    zoom,
    dx,
    dy,
    boom = 0,
  }) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h || gl.isContextLost()) return
    const density = Math.min(
      devicePixelRatio || 1,
      2.25,
      Math.sqrt(2350000 / (w * h)),
    )
    const width = Math.round(density * w),
      height = Math.round(density * h)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    const sun = axes(
      -79 + light * 1.58,
      18 + Math.sin((Math.PI * light) / 100) * 46,
    )
    const { m, center, lens, project } = framing(
      yaw,
      pitch,
      w / h,
      step,
      section,
    )
    const shifted = (v, i) => v * zoom + (i ? (-2 * dy) / h : (2 * dx) / w)
    gl.uniformMatrix3fv(location.camera, false, m)
    gl.uniformMatrix3fv(location.solar, false, sun)
    gl.uniform4f(
      location.lens,
      lens[0] * zoom,
      lens[1] * zoom,
      shifted(lens[2], 0),
      shifted(lens[3], 1),
    )
    gl.uniform3fv(location.center, center)
    gl.uniform3f(location.eye, m[2] * 22, m[5] * 22, m[8] * 22 + center[2])
    gl.uniform3f(location.sun, sun[2], sun[5], sun[8])
    gl.uniform1f(location.warmth, Math.abs(light - 50) / 50)
    gl.uniform1f(location.cut, section ? -4.63 : -20)
    gl.uniform1f(location.stepId, step)
    gl.uniform1f(location.boom, 0.25 + step * 0.055 + boom)
    // Las tapas y los interiores no proyectan sombras sobre el exterior.
    // Se omiten el entorno y su mobiliario en la sección.
    function solids() {
      if (section) {
        gl.drawArrays(gl.TRIANGLES, 0, environment)
        gl.drawArrays(gl.TRIANGLES, crane, opaque - crane)
      } else gl.drawArrays(gl.TRIANGLES, 0, sectionStart)
    }
    const key = [step, light, section, boom].join('/')
    if (previous !== key) {
      gl.bindTexture(gl.TEXTURE_2D, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.viewport(0, 0, size, size)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.uniform1i(location.shadow, 1)
      solids()
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.bindTexture(gl.TEXTURE_2D, depth)
      previous = key
    }
    gl.viewport(0, 0, width, height)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniform1i(location.shadow, 0)
    solids()
    gl.enable(gl.BLEND)
    gl.enable(gl.CULL_FACE)
    gl.depthMask(false)
    gl.drawArrays(gl.TRIANGLES, opaque, count - opaque)
    gl.depthMask(true)
    gl.disable(gl.CULL_FACE)
    gl.disable(gl.BLEND)
    canvas.dataset.rendered = String(step)
    canvas.dataset.yaw = String(Math.round(yaw))
    canvas.dataset.boom = boom.toFixed(3)
    return (point) => project(point).map((v, i) => shifted(v, i))
  }
}
