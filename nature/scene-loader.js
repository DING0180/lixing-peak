// .bin is gzip payload, not Content-Encoding. This also works under a Pages
// project subdirectory and does not keep a second base64 copy in the DOM.
window.readPeakBinary = async function readPeakBinary(key) {
  if (location.protocol === 'file:') throw Error('请双击文件夹中的「双击启动山峰.cmd」打开山峰。');
  const response = await fetch('nature/' + key + '.bin');
  if (!response.ok || !response.body) throw Error('山景模型未能载入，请刷新后重试。');
  let stream = response.body;
  if (key === 'peak-model') {
    const label = document.querySelector('#loading span');
    const total = Number(response.headers.get('Content-Length'));
    let bytes = 0, previous = -1;
    stream = stream.pipeThrough(new TransformStream({
      transform(chunk, controller) {
        bytes += chunk.byteLength;
        const progress = total ? Math.min(100, Math.floor(bytes * 100 / total)) : 0;
        if (progress !== previous && label) {
          label.textContent = progress === 100 ? '正在布置林木与溪流' : '正在载入山景' + (progress ? '  ' + progress + '%' : '');
          previous = progress;
        }
        controller.enqueue(chunk);
      }
    }));
  }
  return new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
};

// A reduced mesh of this mountain, including the original footpath, stations,
// roofs and tree positions. It shares the WebGL context with the full scene.
// Download and draw it independently so a missing overview is never fatal.
window.beginPeakOverview = function(T,scene,camera,renderer,pose,nextPose,frameFor) {
  const holder=document.getElementById('loading');
  let stopped=false,drag=null,needsFrame=0;
  const listeners=new AbortController(),meshes=[];
  function render(){
    needsFrame=0;
    if(stopped||!meshes.length)return;
    const canvas=renderer.domElement;
    camera.aspect=canvas.clientWidth/Math.max(canvas.clientHeight,1);
    // Share the final camera even while the height survey is in flight.
    const frame=frameFor(pose,camera.aspect,null);
    camera.position.set(frame.x,frame.y,frame.z);
    camera.lookAt(frame.tx,frame.focus,frame.tz);
    camera.fov=frame.fov;
    camera.updateProjectionMatrix();
    const shadow=renderer.shadowMap.needsUpdate;
    renderer.render(scene,camera);
    renderer.shadowMap.needsUpdate=shadow;
  }
  function invalidate(){if(!needsFrame&&!stopped)needsFrame=requestAnimationFrame(render)}
  function shape(g,vs,fs,background=false){
    const m=new T.ShaderMaterial({side:T.DoubleSide,depthTest:!background,depthWrite:!background,
      vertexShader:vs,fragmentShader:fs});
    const obj=new T.Mesh(g,m);
    obj.frustumCulled=false;
    obj.renderOrder=background?-1:0;
    meshes.push(obj);
    scene.add(obj);
  }
  async function start(){
    const bin=await window.readPeakBinary('peak-overview');
    if(stopped)return;
    const [n,f,s]=new Uint32Array(bin,0,3);
    if(16+2*f+3*n+2*s!==bin.byteLength)throw Error('overview size');
    // Successive triangle indices are signed differences modulo 65536.
    const indexes=new Uint16Array(bin,16,f);
    const points=new Int16Array(bin,16+2*f,n+s);
    const pigments=new Uint8Array(bin,16+2*f+2*(n+s),n);
    const trees=s/4,xyz=new Float32Array(n+trees*15),color=new Uint8Array(xyz.length);
    const faces=new Uint32Array(f+trees*12);
    for(let i=0;i<n;i++)xyz[i]=points[i]/64;
    color.set(pigments);
    let last=0;
    for(let i=0;i<f;i++)faces[i]=last=(last+indexes[i])&65535;
    for(let j=0;j<trees;j++){
      const i=n+4*j,x=points[i]/64,y=points[i+1]/64,z=points[i+2]/64,h=points[i+3]/64;
      const r=h*(.24+.08*Math.cos(j)),k=n/3+5*j;
      xyz.set([x,y+h,z,x-r,y,z,x,y,z-r,x+r,y,z,x,y,z+r],k*3);
      const light=10*Math.sin(j*7),pine=[40+light,82+light,60+light];
      color.set([79+light,124+light,69+light,...pine,...pine,...pine,...pine],k*3);
      faces.set([k,k+2,k+1,k,k+3,k+2,k,k+4,k+3,k,k+1,k+4],f+12*j);
    }
    shape(new T.PlaneGeometry(2,2),
      'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
      `varying vec2 v;
      void main(){
        vec3 sky=mix(vec3(.91,.95,.95),vec3(.28,.58,.86),smoothstep(.15,1.16,v.y));
        float halo=1.-smoothstep(.0,.62,distance(v,vec2(.81,.76)));
        gl_FragColor=vec4(sky+halo*vec3(.17,.116,.05),1.);
      }`,true);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(xyz,3));
    g.setAttribute('tint',new T.BufferAttribute(color,3,true));
    g.setIndex(new T.BufferAttribute(faces,1));
    shape(g,
      `attribute vec3 tint;varying vec3 vColor,p;
      void main(){p=position;vColor=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      `varying vec3 vColor,p;
      void main(){
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        vec3 sun=normalize(vec3(-.181,.709,.681));
        float direct=max(0.,dot(n,sun));
        float light=.73+.16*n.y+.42*direct;
        vec3 col=vColor*light+vec3(.02,.04,.067)*(1.-direct);
        float d=distance(cameraPosition,p);
        float fog=.87*smoothstep(149.,235.,d);
        fog+=.68*(1.-smoothstep(0.,19.,p.y))*smoothstep(124.,195.,d);
        col=mix(col,vec3(.81,.891,.935),clamp(fog,0.,1.));
        gl_FragColor=vec4(col,1.);
      }`);
    render();
    holder.dataset.overview='true';
    performance.mark('peak-overview');
    const options={signal:listeners.signal};
    holder.addEventListener('pointerdown',ev=>{
      if(ev.button!==0||!ev.isPrimary)return;
      holder.setPointerCapture(ev.pointerId);
      drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,a:pose.yaw,q:pose.pitch};
    },options);
    holder.addEventListener('pointermove',ev=>{
      if(!drag||drag.id!==ev.pointerId)return;
      nextPose.yaw=pose.yaw=drag.a-(ev.clientX-drag.x)*.006;
      nextPose.pitch=pose.pitch=Math.max(.08,Math.min(.64,drag.q+(ev.clientY-drag.y)*.003));
      invalidate();
    },options);
    holder.addEventListener('lostpointercapture',()=>{drag=null},options);
    window.addEventListener('resize',invalidate,options);
  }
  start().catch(err=>{if(!stopped)console.warn('未能显示简化全景，继续载入山景。',err.message)});
  return function finish(){
    stopped=true;
    listeners.abort();
    if(needsFrame)cancelAnimationFrame(needsFrame);
    if(drag&&holder.hasPointerCapture(drag.id))holder.releasePointerCapture(drag.id);
    for(const mesh of meshes){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()}
    meshes.length=0;
    renderer.renderLists.dispose();
  };
};
