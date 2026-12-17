// The supplied mona-smile GLB stores half meshes, except for the catchlights.
// Materials, the mirrored half and tentacle motion are applied at draw time.
const vertex = `
attribute vec3 position, normal;
uniform vec3 origin, angles;
uniform float side, wave, leg, feature, strike;
varying vec3 lightNormal;
varying float eyeX;
uniform mediump vec4 expression;
varying float height;
mat2 turn(float a) {
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
void main() {
  vec3 p=position+origin, n=normal;
  p.x*=side;
  n.x*=side;
  height=p.y;
  float happy=expression.y, startled=expression.z, cross=expression.w;
  if (feature==2.) {
    p.x+=angles.x*.07;
    p.y-=angles.y*.06;
  }
  eyeX=abs(p.x)-.43;
  if (feature==3.) {
    float corner=abs(p.x)/.151;
    p.y=.57+(p.y-.57)*(1.+2.2*startled+.65*happy)
      +corner*corner*(.08*happy-.12*cross-.05*startled);
    p.x*=1.+.20*happy-.46*startled;
    p.z+=.025*(happy+cross+startled);
  }
  if (leg>0.) {
    float tip=clamp(-p.y/1.4,0.,1.);
    float spread=leg==1. ? .025 : .18;
    p.x+=side*(.07+spread*tip)+tip*.07*sin(wave+leg+side+tip*2.);
    p.y*=.88;
    p.z+=tip*side*.16;
    if (leg==2. && strike*side<0.) {
      float sweep=abs(strike)*tip;
      p.x+=strike*tip*(1.94-.32*tip);
      p.y+=sweep*(.32+1.76*tip);
      p.z+=sweep*.96;
    }
  }
  p.y-=.85;
  p.yz=turn(angles.y)*p.yz;
  n.yz=turn(angles.y)*n.yz;
  p.xz=turn(-angles.x)*p.xz;
  n.xz=turn(-angles.x)*n.xz;
  p.y+=.51;
  p.xy=turn(angles.z)*p.xy;
  n.xy=turn(angles.z)*n.xy;
  lightNormal=n;
  gl_Position=vec4(p.xy*.48,-p.z*.3,1.);
}`

const fragment = `
precision mediump float;
uniform vec3 pigment;
uniform bool face;
uniform vec4 expression;
uniform bool eye;
varying vec3 lightNormal;
varying float eyeX;
varying float height;
void main() {
  vec3 n=normalize(lightNormal);
  float key=max(dot(n,normalize(vec3(-.3,.72,.75))),0.);
  vec3 color=pigment*(.86+.22*key);
  if (face || eye) {
    vec3 skin=mix(vec3(.94,.39,.53),vec3(1.,.75,.60),smoothstep(.1,1.2,height));
    skin+=vec3(.08,.05,.11)*(eye ? .76 : key);
    skin+=vec3(.04,-.13,.05)*smoothstep(1.,1.52,height);
    if (face) color=skin;
    else {
      // The sockets are open in the model. Draw lids over the curved eyes
      // instead of shrinking the mesh and exposing the inside of the head.
      float lid=max(expression.x,expression.y);
      float arc=1.02-2.7*eyeX*eyeX;
      float upper=mix(1.42,1.045+.53*eyeX,expression.w);
      upper=mix(upper,arc,lid);
      float lower=mix(.54,arc,lid);
      float edge=max(height-upper,lower-height);
      vec3 lash=vec3(.14,.07,.21);
      color=mix(color,lash,smoothstep(-.035,-.018,edge));
      color=mix(color,skin,smoothstep(.015,.04,edge));
    }
  }
  gl_FragColor=vec4(color,1.);
}`

const colors = {
  Leg_1:[.14,.095,.21], Leg_2:[.23,.15,.37], Head:[.14,.095,.20],
  FaceSmile2:[1,.75,.7], Eyelash:[.14,.07,.21], Eye:[1,.96,.97],
  Pupil:[.19,.14,.41], Pupil_Highlight:[1,1,1], Nose:[.14,.08,.21], Mouth:[.22,.09,.19],
}

function renderer(gl, data) {
  const header=new DataView(data)
  if (header.getUint32(0,true)!==0x46546c67) throw new Error('Invalid Mona model')
  const length=header.getUint32(12,true)
  const model=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,length)))
  const bytes=new Uint8Array(data,28+length)
  const program=gl.createProgram()
  for (const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  const buffers=[gl.ARRAY_BUFFER,gl.ELEMENT_ARRAY_BUFFER].map(target=>{
    const buffer=gl.createBuffer()
    gl.bindBuffer(target,buffer)
    gl.bufferData(target,bytes,gl.STATIC_DRAW)
    return buffer
  })
  const attributes=['position','normal'].map(name=>gl.getAttribLocation(program,name))
  attributes.forEach(index=>gl.enableVertexAttribArray(index))
  const uniforms={}
  for (const key of ['angles','origin','wave','leg','side','pigment','face','eye','feature','expression','strike']) uniforms[key]=gl.getUniformLocation(program,key)

  // Only this model's packed float3 attributes and unsigned-short indices.
  function offset(id) {
    const a=model.accessors[id]
    return model.bufferViews[a.bufferView].byteOffset+(a.byteOffset||0)
  }
  const parts=model.nodes.filter(node=>node.mesh!==undefined).map(node=>{
    const {attributes:attrs,indices}=model.meshes[node.mesh].primitives[0]
    const feature={Eye:1,Eyelash:1,Pupil:2,Pupil_Highlight:2,Mouth:3}[node.name] || 0
    return {name:node.name, feature, origin:node.translation||[0,0,0],
      vertices:[offset(attrs.POSITION),offset(attrs.NORMAL)],
      count:model.accessors[indices].count, start:offset(indices)}
  })
  return {
    draw(yaw,pitch,roll,time,blink,happy,startled,cross,strike) {
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform3f(uniforms.angles,yaw,pitch,roll)
      gl.uniform1f(uniforms.wave,time)
      gl.uniform4f(uniforms.expression,blink,happy,startled,cross)
      gl.uniform1f(uniforms.strike,strike)
      for (const part of parts) {
        const {name}=part
        gl.uniform3fv(uniforms.origin,part.origin)
        gl.uniform3fv(uniforms.pigment,colors[name])
        gl.uniform1i(uniforms.eye,part.feature===1 || part.feature===2)
        gl.uniform1f(uniforms.feature,part.feature)
        gl.uniform1i(uniforms.face,name==='FaceSmile2')
        gl.uniform1f(uniforms.leg,name==='Leg_1'?1:name==='Leg_2'?2:0)
        part.vertices.forEach((start,i)=>gl.vertexAttribPointer(attributes[i],3,gl.FLOAT,false,0,start))
        for (const side of name==='Pupil_Highlight'?[1]:[1,-1]) {
          gl.uniform1f(uniforms.side,side)
          gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_SHORT,part.start)
        }
      }
    },
    dispose() {
      buffers.forEach(buffer=>gl.deleteBuffer(buffer))
      gl.deleteProgram(program)
    },
  }
}

const clamp = n => Math.max(0, Math.min(1, n))
const pulse = (age, duration) => age > 0 && age < duration ? Math.sin(Math.PI * age / duration) ** 2 : 0

export function startMona(grid, canvas, data) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'})
  if (!gl) return
  const scene=renderer(gl,data)
  const wrap=canvas.parentElement
  const tiles=wrap.parentElement
  let width, height, size, columns, previous
  let frame, last=0, time=0, visible=false, pointer, visitor
  let x=0, y=.9, vx=0, vy=0, yaw=.4, pitch=0, left=0, top=0
  let happy=0, startled=0, cross=0, blinkAt=1.7
  let pokes=0, touched=-10, lastWasTap=false, attack, cooldown=0, petUntil=0
  const contacts=new Set()

  function measure() {
    width=grid.clientWidth
    height=grid.clientHeight
    size=wrap.offsetWidth
    columns=Number(tiles.style.getPropertyValue('--columns'))
  }
  const resize=new ResizeObserver(measure)
  resize.observe(grid)
  resize.observe(tiles.firstElementChild)
  measure()

  // Count entries, never frames spent touching the face. A tap is deliberate.
  function contact(id, point, tap=false) {
    const dx=point.x-left-size*.5, dy=point.y-top-size*.4
    const distance=Math.hypot(dx,dy)/size
    const inside=!tap && contacts.has(id)
    if (distance>(inside ? .42 : .33)) {
      contacts.delete(id)
      return false
    }
    if (!tap) contacts.add(id)
    if (inside || time<cooldown || (!tap && !lastWasTap && time-touched<.45)) return true
    pokes=time-touched>3 || tap!==lastWasTap ? 1 : pokes+1
    lastWasTap=tap
    touched=time
    if (pokes===3) {
      const direction=dx===0 ? (left<width/2 ? 1 : -1) : Math.sign(dx)
      attack={id,direction,start:time,hit:false}
      if (!tap) grid.dispatchEvent(new CustomEvent('mona-windup',{bubbles:true,detail:{id,direction}}))
      cooldown=time+2.8
      pokes=0
    }
    return true
  }

  function visit({detail}) {
    if (!visible) return
    if (pointer?.until>time) return
    if (detail.lead) visitor={...detail, at:time}
    contact(detail.id,detail)
  }
  function move(event) {
    const tap=event.type==='pointerdown'
    if ((!tap && event.pointerType!=='mouse') || event.button>0) return
    const r=grid.getBoundingClientRect()
    const point={x:event.clientX-r.left,y:event.clientY-r.top}
    const hit=tap && contact('user',point,true)
    if (!tap && Math.abs(point.x-left-size*.5)<size*.28 &&
        point.y>top+size*.08 && point.y<top+size*.3) petUntil=time+.65
    // Keep the face under a tapping finger. A tap elsewhere calls her over.
    pointer={...point, until:time+(event.pointerType==='mouse'?3.2:1.65), hold:hit && tap}
  }
  function leave(event) {
    if (event.pointerType==='mouse') pointer=null
  }

  function paint(now) {
    const dt=last ? Math.min(.06,(now-last)/1000) : 0
    last=now
    time+=dt
    const age=time-touched
    const fight=attack ? time-attack.start : Infinity
    const direction=attack?.direction || 0
    const windup=pulse(fight,.36)
    const strike=pulse(fight-.22,.48)
    if (attack && !attack.hit && fight>=.4) {
      attack.hit=true
      wrap.dataset.swat=direction>0?'right':'left'
      grid.dispatchEvent(new CustomEvent('mona-swat',{
        bubbles:true, detail:{id:attack.id,direction,x:left+size*.5,y:top+size*.4},
      }))
    }
    if (attack && fight>1.25) {
      attack=null
      delete wrap.dataset.swat
    }

    // A damped spring preserves velocity when attention changes hands.
    const t=clamp(time/4)
    const lead=visitor && time-visitor.at<.22 && t===1 ? visitor : null
    const goal=pointer?.until>time ? pointer : lead
    const gx=goal ? clamp((goal.x-size*.5)/(width-size)) : .78*(t*t*(3-2*t))+.1*Math.sin(time*.7)
    const gy=goal ? clamp((goal.y-size*.5)/(height-size)) : .78-.5*t+.18*Math.sin(time*1.3)
    const hold=goal?.hold || attack || age<.32
    const rate=goal && goal===pointer ? 5.5 : 3.7
    const decay=Math.exp(-rate*dt)
    const dx=hold ? 0 : gx-x, dy=hold ? 0 : gy-y
    const speed=Math.min(1,600/(width-size))
    vx=Math.max(-speed,Math.min(speed,(vx*(1-rate*dt)+dx*rate*rate*dt)*decay))
    vy=(vy*(1-rate*dt)+dy*rate*rate*dt)*decay
    x=clamp(x+vx*dt)
    y=clamp(y+vy*dt)
    const ease=1-Math.exp(-dt*6)
    const look=goal ? (goal.x-left-size*.5)/size : dx
    yaw+=(Math.tanh(look*.95)*.48+direction*.17*strike-yaw)*ease
    pitch+=((goal ? Math.tanh((goal.y-top-size*.4)/size)*.28 : -.09)-pitch)*ease

    const bounce=pulse(age,.52)
    const shift=direction*size*(.19*strike-.08*windup)
    left=clamp(x+shift/(width-size))*(width-size)
    top=clamp(y+(Math.sin(time*1.45)*2.6-size*(.075*bounce+.09*strike))/(height-size))*(height-size)
    wrap.style.transform='translate3d('+left+'px,'+top+'px,0)'

    let mood='idle'
    if (attack) mood='swat'
    else if (age<.95 && pokes===2) mood='surprised'
    else if (time<petUntil || (age<.82 && pokes===1)) mood='happy'
    if (wrap.dataset.mood!==mood) wrap.dataset.mood=mood
    const faceEase=1-Math.exp(-dt*14)
    happy+=((mood==='happy'?1:0)-happy)*faceEase
    startled+=((mood==='surprised'?1:0)-startled)*faceEase
    cross+=((attack?1:0)-cross)*faceEase
    const blink=attack?0:pulse(time-blinkAt,.23)
    if (time>blinkAt+.23) blinkAt=time+2.6+Math.random()*3
    const roll=-yaw*.29+.032*Math.sin(time*1.25)+.13*happy+direction*(windup*.21-strike*.34)
    scene.draw(yaw,pitch,roll,time*1.95,blink,happy,startled,cross,direction*strike)
    if (!wrap.hasAttribute('data-rendered')) wrap.setAttribute('data-rendered','')

    const col=Math.floor((left+size*.5)/width*columns)
    const row=Math.floor((top+size*.8)/height*8)
    const cell=tiles.children[row*columns+col]
    if (cell && cell!==previous && cell!==wrap && cell.animate) {
      previous=cell
      cell.animate([
        { backgroundColor:lead?.color || cell.style.getPropertyValue('--focus-color'), opacity:.55 },
        {},
      ], {duration:950})
    }
    frame=requestAnimationFrame(paint)
  }
  function sync() {
    cancelAnimationFrame(frame)
    last=0
    if (visible && !document.hidden && !gl.isContextLost()) frame=requestAnimationFrame(paint)
    else {
      contacts.clear()
      pointer=visitor=attack=null
      touched=-10
      petUntil=cooldown=0
      delete wrap.dataset.swat
    }
  }
  function lost() {
    cancelAnimationFrame(frame)
    delete wrap.dataset.mood
    delete wrap.dataset.swat
    wrap.removeAttribute('data-rendered')
    wrap.style.removeProperty('transform')
  }
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()})
  observer.observe(grid)
  grid.addEventListener('mona-visit',visit)
  grid.addEventListener('pointermove',move)
  grid.addEventListener('pointerdown',move)
  grid.addEventListener('pointerleave',leave)
  canvas.addEventListener('webglcontextlost',lost)
  document.addEventListener('visibilitychange',sync)
  return ()=>{
    lost()
    scene.dispose()
    resize.disconnect()
    observer.disconnect()
    grid.removeEventListener('mona-visit',visit)
    grid.removeEventListener('pointermove',move)
    grid.removeEventListener('pointerdown',move)
    grid.removeEventListener('pointerleave',leave)
    canvas.removeEventListener('webglcontextlost',lost)
    document.removeEventListener('visibilitychange',sync)
  }
}
