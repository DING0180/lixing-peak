// Full-resolution contact shadows. Scale the neighborhood with viewing distance so
// it stays local on a miniature gift and still separates boulders from the cliff.
window.createPeakLight = function(T,renderer,scene,camera,sky) {
  const hdr=sky.material.uniforms.hdr;
  const plain=()=>{hdr.value=0;renderer.render(scene,camera);};
  const smallDevice=navigator.deviceMemory<=4 || (navigator.hardwareConcurrency<=4 &&
    window.matchMedia('(pointer:coarse)').matches);
  if(smallDevice)return plain;
  if(!renderer.extensions.has('EXT_color_buffer_float'))return plain;
  const gl=renderer.getContext();
  // Avoid stacking two full-size multisample buffers on high-DPI displays.
  const aa=renderer.capabilities.maxSamples>=4 && renderer.domElement.width*renderer.domElement.height<1350000;
  const frame=new T.WebGLRenderTarget(1,1,{samples:aa?4:0,type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)});
  const supportsMS=frame.samples>0;
  hdr.value=1;
  const panel=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const screen=new T.Vector2();
  const vertexShader=`varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  const shared=`varying vec2 st;
    uniform highp sampler2D surface,depth;
    uniform vec2 pixel,extent,clipRange;
    uniform mat4 viewToMountain;
    uniform float day,amount,focus,aperture,soften;
    float rangeAt(vec2 uv){
      float z=texture2D(depth,uv).r;
      return clipRange.x*clipRange.y/(clipRange.y+(clipRange.x-clipRange.y)*z);
    }
    vec3 pointAt(vec2 uv,float z){return vec3((uv*2.-1.)*extent,-1.)*z;}
  `;
  const fragmentShader=shared+`
    vec3 axisNormal(vec2 uv,vec3 origin,vec2 stepSize){
      vec2 a=uv+stepSize, b=uv-stepSize;
      vec3 p=pointAt(a,rangeAt(a))-origin,q=origin-pointAt(b,rangeAt(b));
      return abs(p.z)<abs(q.z)?p:q;
    }
    float contactZone(vec3 hit){
      // The valley fog is translucent. Rock silhouettes behind it contribute
      // to depth but must not etch dark radial stripes into the cloud bank.
      float summitY=viewToMountain[3].y-focus*viewToMountain[2].y;
      float high=smoothstep(28.,41.,summitY)*(1.-smoothstep(42.,92.,focus));
      float limit=mix(69.,14.,high);
      return 1.-smoothstep(limit,limit+mix(28.,9.,high),length(hit.xz));
    }
    float shade(float z,float mask,vec3 hit){
      // The hill occupies a similar part of the screen from 50–180 m.
      // Keep hollows below the crown while fading distant mist and sky.
      float span=z*extent.y;
      float behind=mask*(1.-smoothstep(10.+focus*.06,21.+focus*.17,z-focus));
      if(z>248. || span>116. || behind<.001)return 1.;
      float wide=smoothstep(5.,31.,span);
      vec3 p=pointAt(st,z);
      vec3 u=axisNormal(st,p,vec2(pixel.x,0.));
      vec3 v=axisNormal(st,p,vec2(0.,pixel.y));
      vec3 n=normalize(cross(u,v)+vec3(0.,0.,1.e-13));
      // Water rises and falls by at most 47 mm. Use the mean stream
      // gradient rather than the edge of each moving triangle for contact
      // shadows. Shore rocks above the waves still occlude the water.
      float height=hit.y+2.19+.019*hit.z;
      float pool=(1.-smoothstep(.052,.098,abs(height)))*smoothstep(31.,35.,hit.x)
                 *(1.-smoothstep(58.,63.,hit.x));
      vec3 waterN=vec3(0.,1.,.019)*mat3(viewToMountain);
      n=mix(n,waterN,pool);
      float metric=mix(min(.48,span*.111),min(4.46,span*.106),wide);
      float ang=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
      vec2 d=vec2(cos(ang),sin(ang));
      vec2 radius=metric/(2.*extent*z);
      float bias=.006*metric+wide*span*pixel.y*.162+pool*max(0.,.05-height);
      float sum=0.;
      for(int i=0;i<16;i++){
        if(wide>.98 && i==11)break;
        float w=(float(i)+.71)/(wide>.98?11.:16.);
        vec2 q=(floor((st+radius*d*(.068+.925*w*w))/pixel)+.5)*pixel;
        d=mat2(-.737369,.67549,-.67549,-.737369)*d;
        vec3 offset=pointAt(q,rangeAt(q))-p;
        float dist2=dot(offset,offset)+.000000001;
        float cosA=max(0.,(dot(n,offset)-bias)*inversesqrt(dist2)-.085);
        sum+=cosA*max(0.,1.-dist2/(1.63*metric*metric));
      }
      float attenuation=behind*(1.-smoothstep(175.,248.,z))*(1.-smoothstep(60.,115.,span));
      float shadeNear=clamp(exp(-sum*.265*amount),.30,1.);
      float shadeFar=clamp(exp(-sum*.148*amount),.665,1.);
      return mix(1.,mix(shadeNear,shadeFar,wide),attenuation);
    }
    vec3 outOfFocus(vec3 color,float z) {
      // Behind the focused subject only. Closer foreground edges and readable labels
      // reject taps from other surfaces instead of bleeding into the background.
      float r=aperture*smoothstep(1.23,3.25,z/focus);
      if(r<.52)return color;
      vec3 total=color*1.6;float sum=1.6;
      vec2 d=vec2(.9239,.38268);
      for(int i=0;i<12;i++){
        vec2 uv=st+d*pixel*(sqrt((float(i)+.33)/12.)*r);
        float weight=smoothstep(1.13,1.6,rangeAt(uv)/focus);
        total+=texture2D(surface,uv).rgb*weight;
        sum+=weight;
        d=mat2(-.737369,.67549,-.67549,-.737369)*d;
      }
      return total/sum;
    }
    void main(){
      vec3 center=texture2D(surface,st).rgb;
      float z=rangeAt(st);
      center=outOfFocus(center,z);
      vec3 hit=(viewToMountain*vec4(pointAt(st,z),1.)).xyz;
      float zone=contactZone(hit);
      float ao=shade(z,zone,hit);
      vec3 lit=center*mix(vec3(.014,.022,.033),vec3(1.01,1.,1.),ao);
      vec4 surround=texture2D(surface,st+pixel*vec2(1.25,.73))
                   +texture2D(surface,st-pixel*vec2(.73,1.25))
                   +texture2D(surface,st+pixel*vec2(-1.25,.73))
                   +texture2D(surface,st+pixel*vec2(.73,-1.25));
      vec3 energy=surround.rgb*.25;
      float c=dot(center,vec3(.26,.62,.12)),b=dot(energy,vec3(.26,.62,.12));
      // A narrow bloom around lamps and glints, with the shoulder reserved for direct sunlight.
      float contrast=abs(b-c)/(.075+b+c);
      lit=mix(lit,energy*ao,soften*.32*smoothstep(.16,.66,contrast));
      lit+=.099*max(vec3(0.),energy-1.07);
      lit*=1.+.092*clamp((c-b)/(.024+c),-.75,.86);
      // The shaded spurs still receive the diffuse blue light of the sky.
      // Lift mid-dark stone on the far bank without lifting the lamps or sky.
      float height=z*extent.y;
      float mountain=zone*smoothstep(4.,22.,height)*(1.-smoothstep(176.,259.,z));
      mountain*=1.-smoothstep(12.+focus*.08,24.+focus*.18,z-focus);
      float dark=(1.-smoothstep(.064,.69,c))*smoothstep(.0,.09,c);
      lit+=mountain*dark*day*vec3(.013,.019,.027);
      // At stream height a sunlit surface bounces a little warm light into
      // the bank. Scatter skylight over the length of the valley, preserving
      // deep joints, bright paper and the open sky.
      vec3 eye=viewToMountain[3].xyz;
      float bank=(1.-smoothstep(1.,7.,eye.y))*smoothstep(26.,37.,eye.x)
                 *(1.-smoothstep(59.,70.,eye.x))*(1.-smoothstep(57.,65.,abs(eye.z)));
      if(bank>.001&&z<127.){
        float lift=bank*day*(1.-smoothstep(53.,127.,z));
        float bounce=smoothstep(-.09,.5,hit.y+2.19+.019*hit.z)*(1.-smoothstep(3.,13.,hit.y));
        float sun=(1.-smoothstep(.21,.97,c))*smoothstep(.006,.092,c);
        lit+=lift*bounce*sun*ao*vec3(.037,.022,.008);
        lit+=lift*sun*lit*vec3(.166,.101,.039)*mix(.23,1.,bounce);
        float air=lift*smoothstep(14.,52.,z)*smoothstep(.0004,.025,c);
        lit=mix(lit,vec3(.41,.537,.68),air*.053);
      }
      vec3 graded=linearToOutputTexel(vec4(toneMapping(lit),1.)).rgb;
      float y=dot(graded,vec3(.26,.61,.13));
      graded=mix(vec3(y),graded,.928);
      graded=graded*mix(vec3(1.),vec3(1.01,.998,.985),day)+vec3(.014,.019,.027);
      vec2 v=st*(1.-st);
      graded*=.918+.082*pow(max(0.,16.*v.x*v.y),.53);
      gl_FragColor=vec4(graded,1.);
    }`;
  const uniforms={
    surface:{value:frame.texture}, depth:{value:frame.depthTexture},
    viewToMountain:{value:camera.matrixWorld},
    pixel:{value:new T.Vector2(1,1)}, extent:{value:new T.Vector2()},
    clipRange:{value:new T.Vector2()},day:sky.material.uniforms.daylight,amount:{value:1},
    focus:{value:1},aperture:{value:0},soften:{value:supportsMS?0:1}
  };
  const shade=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false});
  const pass=new T.Mesh(new T.PlaneGeometry(2,2),shade);
  pass.frustumCulled=false;
  panel.add(pass);
  let ok=true,check=true;
  return function draw(distance,near,overview){
    if(!ok)return plain();
    renderer.getDrawingBufferSize(screen);
    uniforms.focus.value=Math.max(.09,distance);
    const lens=({pinebark:5.6,grit:6.7,meadow:4.7,eaves:3.9,waysign:2.7,
      cliff:2.2,cabinet:1.35,windstairs:2.7,willow:1.74})[near]||0;
    uniforms.aperture.value=overview ? 0 : Math.min(7,lens*screen.y/840);
    if(frame.width!==screen.x||frame.height!==screen.y){
      frame.setSize(screen.x,screen.y);
      uniforms.pixel.value.set(1/screen.x,1/screen.y);
      check=true;
    }
    const e=camera.projectionMatrix.elements;
    uniforms.extent.value.set(1/e[0],1/e[5]);
    uniforms.clipRange.value.set(camera.near,camera.far);
    renderer.setRenderTarget(frame);
    if(check){
      check=false;
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
        renderer.setRenderTarget(null);
        frame.dispose();ok=false;return plain();
      }
    }
    try {renderer.render(scene,camera);} finally {renderer.setRenderTarget(null);}
    const reset=renderer.info.autoReset;
    renderer.info.autoReset=false;
    renderer.render(panel,ortho);
    renderer.info.autoReset=reset;
  };
};
