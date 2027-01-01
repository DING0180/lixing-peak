// Detail in the local coordinates of the eight existing Blender groups.
// The IDs, students, captions and the geometry used by the trail stay in place.
window.polishStations = function({model,THREE:T,kit,forest,woodland}) {
  const stops=[],colors=new T.Color(),p=new T.Vector3(),tau=Math.PI*2,{sin,cos}=Math;
  let state=16117;
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const gold=0xe4ab53,cream=0xffefa8,bronze=0xb68044;
  for(const group of model.children)if(/^Station_0[1-8]_/.test(group.name)){
    const id=Number(group.name[9]);
    stops[id]={id,group,spots:[],shadows:[],sockets:[]};
  }

  // The original flowerbeds are a single vertex-painted mesh. Vary only the
  // cobalt rocks: the white petals, yellow pollen and flex weights stay intact.
  function dyeSlate(o){
    const g=o.geometry,c=g.attributes.color.clone(),v=g.attributes.position;
    for(let j=0;j<c.count;j++){
      const col=colors.fromBufferAttribute(c,j);
      if(col.b<col.g*1.14 || col.b<col.r*1.65)continue;
      const factor=.72+.23*sin(v.getX(j)*12.7+v.getZ(j)*7.5)+.12*cos(v.getY(j)*37);
      const l=Math.min(.38,.035+.54*col.g+.145*col.b);
      c.setXYZ(j,l*(.43+.14*factor),l*(.97+.17*factor),l*(1.24+.29*factor));
    }
    g.setAttribute('color',c);
  }
  const leafColors=new Set([0xd89732,0xf4ab38,0xdc9a32,0xefa838,0xe29f35,0xe9a335,0xedbf32,
    0xf4c535,0xfbcb35,0xffd038,0xe8bc32,0xffd438,0xe5bc4d,0xe8d358,0xe9bf4d,0xedd75c,
    0xf0c54f,0xf4dd5f,0xf7cb53,0xfbe360,0xfed055,0xffd456,0xffe963,0xffee65,0xd19232,
    0xeda635,0xddb549,0xe0b532,0xe0cb56,0xfbce55,0xffce38,0xffe762]);
  function fitSurface(s,o){
    const {id,group}=s,g=o.geometry,c=g.attributes.color,v=g.attributes.position;
    if(!c||!g.index)return;
    if(id===2||id===5||id===8){
      const local=new T.Matrix4().copy(group.matrixWorld).invert().multiply(o.matrixWorld);
      const replace=new Uint8Array(c.count),idx=g.index.array,keep=[];
      for(let j=0;j<c.count;j++){
        p.fromBufferAttribute(v,j).applyMatrix4(local);
        const color=colors.fromBufferAttribute(c,j).getHex();
        if(id===2){
          replace[j]=(color===0xdff6ff && p.y>1.65 && Math.abs(p.z)<.07)||
            (p.y<.56&&p.y>.1&&p.x>-.459&&p.x<.18&&p.z>.455&&p.z<.71&&colors.r>.76&&colors.b<.1);
        }else if(id===8){
          replace[j]=(color===0x2663b6||color===0x3d83cd)&&p.z<-.8;
        }else{
          replace[j]=(p.x>1.16 && p.y>1.49 && leafColors.has(color)) ||
            (p.x>1.77 && p.y>.635 && (color===0xbf733d||color===0x75402e));
        }
      }
      for(let i=0;i<idx.length;i+=3){
        if(replace[idx[i]]||replace[idx[i+1]]||replace[idx[i+2]])continue;
        keep.push(idx[i],idx[i+1],idx[i+2]);
      }
      g.setIndex(keep);
    }
    const kind=['','tile','wood','cloth','cloth','wood','cloth','cloth','cloth'][id];
    kit.dress(o,kind,id===5||id===8?'y':'x',id===7?.64:1.14);
    if(id===6)separate(o,group,({x,y,z},c)=>{
      if(y>1.049&&y<2.11&&Math.abs(x)<.882)return c.r>.45&&c.g<.15?'ceramic':'paint';
      if(y<.86&&Math.abs(x)>1.08&&Math.abs(x)<1.688&&z<.813)return 'wood';
      if(y>1.374&&Math.abs(x)>2.153&&Math.abs(x)<3.32)return 'ceramic';
    });
    if(id===7)separate(o,group,({x,y,z},c)=>{
      if(y<.093&&y>.06&&Math.abs(x)<3.04&&c.r>.44&&c.g>.23&&c.b<.31)return 'maple';
      if(Math.hypot(x-1.225,y-1.65,z-.224)<.146)return 'leather';
      if(Math.abs(x)>2.658&&y>.11&&Math.abs(z)<.552&&c.r<.72)return 'metal';
    });
    if(id===8)separate(o,group,({x,y,z},c)=>{
      if(y>3.45&&c.r<.25)return 'tile';
      if(c.r>.61&&c.b<.161&&c.g<.68)return 'metal';
      if(y<1.84&&Math.abs(x)<.36&&z>.19)return 'metal';
    });
    if(id===2)separate(o,group,({x,y,z},c)=>{
      if(y>2.38)return 'cloth';
      if(x>1.23&&x<2.21&&z>.63&&y<2.04)return 'metal';
      if(y>.985&&y<1.9&&z>-.61&&z<.665){
        if(Math.abs(x+.2)<.635&&y<1.586)return 'metal';
        return 'ceramic';
      }
      if(y<.815&&z>.493&&z<.53&&Math.abs(x+.26)<1.71)return 'paving';
    });
  }
  // Some Blender groups were exported as a single painted object. Divide
  // only its index list by finish. All pieces keep the same vertex positions.
  function separate(o,group,choose) {
    const g=o.geometry,idx=g.index.array,v=g.attributes.position,c=g.attributes.color;
    const m=new T.Matrix4().copy(group.matrixWorld).invert().multiply(o.matrixWorld);
    const center=new T.Vector3(),lists=new Map(),stay=[];
    for(let i=0;i<idx.length;i+=3){
      center.set(0,0,0);
      for(let j=i;j<i+3;j++)center.add(p.fromBufferAttribute(v,idx[j]));
      center.multiplyScalar(1/3).applyMatrix4(m);
      const category=choose(center,colors.fromBufferAttribute(c,idx[i]));
      if(!category){stay.push(idx[i],idx[i+1],idx[i+2]);continue}
      if(!lists.has(category))lists.set(category,[]);
      lists.get(category).push(idx[i],idx[i+1],idx[i+2]);
    }
    for(const [category,indices]of lists){
      const copy=new T.BufferGeometry();
      for(const [name,attr] of Object.entries(g.attributes))copy.setAttribute(name,attr);
      copy.setIndex(indices);
      const mesh=new T.Mesh(copy,kit.surface(category));
      mesh.name='场内器物 · '+category;
      mesh.position.copy(o.position);mesh.quaternion.copy(o.quaternion);mesh.scale.copy(o.scale);
      mesh.castShadow=mesh.receiveShadow=true;
      group.add(mesh);
    }
    g.setIndex(stay);
  }
  // Many ginkgo blades grow from the same spur, each with a notch separating
  // the two lobes. The trunk bends back towards the paintings in the lee.
  function ginkgo({face,rod,ring}){
    const wood=[0x60432d,0x765133,0x533728,0x664129];
    const palettes=[[0xc58c27,0xdc9e21,0xffbc28],[0xe19c12,0xeeb528,0xf8c732],
      [0xfcc22a,0xffdc46,0xffe979],[0x987828,0xb59a27,0xd4b633]];
    const add=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z];
    const offset=(a,w,h,angle)=>add(a,w*cos(angle),h,w*sin(angle));
    function limb(a,b,r,end,level){
      rod(wood[level%4],a,b,r,end,'wood',level<3?8:5);
    }
    function fan(a,angle,length,pitch,palette){
      const d=length*Math.cos(pitch),h=length*Math.sin(pitch);
      const end=offset(a,d,h,angle),w=length*.66;
      const point=(x,t,raised)=>add(a,d*t*cos(angle)-w*x*sin(angle),h*t+raised*length,d*t*sin(angle)+w*x*cos(angle));
      const stem=point(0,.21,0),l=point(-.91,.78,-.16),r=point(.96,.72,-.085);
      const m=point(-.11,.88,-.018);
      face(palette[0],a,point(-.096,.28,0),point(.09,.28,0));
      face(palette[1],stem,l,point(-.47,1.04,-.045),m);
      face(palette[2],stem,m,point(.42,1.03,.054),r);
    }
    const spine=[[2.47,.54,-.22],[2.32,.78,-.17],[2.38,1.10,-.19],
      [2.58,1.39,-.25],[2.49,1.76,-.24],[2.26,2.06,-.13],
      [2.37,2.35,-.13],[2.26,2.58,-.05],[2.34,2.90,-.14],[2.28,3.12,-.19]];
    for(let i=1;i<spine.length;i++)limb(spine[i-1],spine[i],.156-.015*i,.143-.015*i,i%2);
    for(let k=0;k<8;k++){
      const a=k*tau/8;
      limb(spine[1],offset(spine[0],.39,.04,a),.061,.017,2);
    }
    for(let b=0;b<15;b++){
      const level=Math.floor(b*.39)+3,from=spine[level],yaw=b*2.399+.06;
      const length=(b===0?.68:b<6?.99:b<11?.77:.54)*(.85+random()*.33);
      const mid=offset(from,length*.46,.115+random()*.12,yaw+.22);
      const tip=offset(mid,length*.34,.10+random()*.15,yaw-.26);
      limb(from,mid,.058-.0019*b,.031,2);limb(mid,tip,.033,.019,1);
      for(let a=0;a<5;a++){
        const origin=a%3?tip:mid,angle=yaw+(a-2)*.79;
        const end=offset(origin,length*(.2+random()*.19),.066+random()*.22,angle);
        limb(origin,end,.018,.006,3);
        for(let j=0;j<5;j++){
          const spin=j*2.41+angle,t=.6+random()*.4;
          const twig=offset(end,.075+.083*random(),(random()-.41)*.133,spin);
          limb(end,twig,.006,.002,3);
          const kind=b<7&&j===1?3:j%3;
          for(let f=0;f<5;f++)fan(twig,spin+f*1.257+.1*random(),
            (.076+.062*random())*t,-1.16+random()*1.85,palettes[kind]);
        }
      }
    }
    ring(gold,2.47,.55,-.22,.637,.017,'metal','y',32);
    for(let j=0;j<23;j++){
      const a=j*2.483,d=.66+random()*.54;
      fan([2.45+d*cos(a),.029,.08+d*sin(a)],a,.064+.032*random(),.06,palettes[j%3]);
    }
  }
  // Reflected firelight belongs to the firebox; it does not require another
  // real-time light on the rest of the mountain. The pot surface shimmers
  // in the same time coordinate as the rising vapour.
  function heatedParts(kitParts,clock) {
    for(const part of kitParts){
      const kind=part.material.name.split(' ').pop();
      if(!/paving|wood|ceramic|metal|stone/.test(kind))continue;
      const source=part.material,m=source.clone();
      m.name=source.name+' · 灶间反光';
      m.customProgramCacheKey=()=>'copper-hearth-3-'+kind;
      m.onBeforeCompile=function(shader,renderer){
        source.onBeforeCompile(shader,renderer);
        shader.uniforms.fireTime=clock;
        shader.vertexShader='varying vec3 stoveP;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n stoveP=position;');
        shader.fragmentShader='varying vec3 stoveP;uniform float fireTime;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 k=stoveP-vec3(-.19,.286,.714);
          float heat=.457+.107*sin(6.17*fireTime+k.x*8.21)+.081*cos(11.27*fireTime-k.z*6.);
          float blaze=heat*exp(-4.3*length(k*vec3(.82,1.,1.7)));
          float carbon=smoothstep(.044,.128,-k.y);
          float soot=smoothstep(.128,.162,stoveP.y)*(1.-smoothstep(.184,.253,stoveP.y));
          float coals=1.-smoothstep(.245,.421,abs(k.x));
          outgoingLight*=1.-.57*soot*coals;
          outgoingLight+=vec3(1.15,.189,.019)*blaze*(.59+.25*carbon)*(1.-.71*soot);
          vec2 cauldron=stoveP.xz+vec2(.2,0.);
          float d=length(cauldron);
          if(stoveP.y>1.603&&stoveP.y<1.622&&d<.474){
            float a=sin(57.*d-fireTime*2.87+.91*sin(cauldron.y*43.4-fireTime*3.4));
            float b=sin(48.*length(cauldron+vec2(.21,.22))-fireTime*4.8);
            float sparks=smoothstep(.94,.997,.5*(a+b));
            outgoingLight*=.962+.137*a+.084*b;
            outgoingLight+=vec3(.73,.562,.253)*sparks;
          }
          #include <opaque_fragment>`);
      };
      part.material=m;
    }
  }
  // A raised, sooty stone hearth, with log ends, split grain and cinders.
  // Kept in station coordinates so the camera can move around all four sides.
  function stove({box,rod,ball,cord,ring,face}){
    let seed=27045;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const metal='metal',iron=0x38342c,clay=0x74553a;
    box(0x1f1410,-.19,.348,.592,.893,.568,.024,'stone');
    box(0x342c29,-.19,.046,.677,1.01,.086,.339,'stone');
    box(0x201c1a,-.19,.09,.681,.889,.022,.272,'stone');
    for(let j=0;j<4;j++){
      const x=-.565+.245*j;
      box(j%2?0x846653:0x735d55,x,.707,.633,.241,.145,.126,'paving');
      for(let b=0;b<2;b++)box(j%2?0x5b473d:0x69534c,b?.296:-.676,.102+j*.156,.628,
        .138,.151,.167,'paving');
    }
    for(const x of [-.59,.209])box(iron,x,.353,.704,.029,.524,.04,metal);
    box(iron,-.19,.607,.694,.835,.061,.052,metal);
    for(let i=0;i<23;i++){
      const x=-.528+rnd()*.669,y=.1+.064*rnd(),z=.777+.039*rnd(),a=.009+.019*rnd();
      ball(i%3===1?0xfe6821:0xb3270c,x,y,z,a,.007,.011,'glow',5);
    }
    for(let i=0;i<46;i++){
      const x=-.562+rnd()*.732,z=.59+.246*rnd(),s=.013+.034*rnd();
      ball(i%3?0x392b26:0x764a31,x,.099+.009*rnd(),z,s,.53*s,.71*s,'stone',5);
    }
    const billets=[
      [[-.514,.155,.687],[.003,.143,.828],.058],[[.113,.155,.644],[-.369,.159,.836],.068],
      [[-.52,.166,.581],[-.479,.146,.782],.055],[[-.307,.171,.612],[.127,.159,.791],.055],
      [[-.386,.154,.695],[-.049,.226,.805],.047],[[.089,.152,.703],[-.254,.239,.799],.044]
    ];
    for(const [a,b,w] of billets) {
      rod(0x3d2921,a,b,w,w*.96,'wood',8);
      const axis=b.map((n,i)=>n-a[i]);
      const len=Math.hypot(...axis);
      const dir=axis.map(n=>n/len);
      const d=Math.hypot(dir[0],dir[2]),u=[dir[2]/d,0,-dir[0]/d];
      const v=[-dir[1]*dir[0]/d,d,-dir[1]*dir[2]/d];
      const point=(t,r,angle,l=0)=>a.map((n,i)=>n+t*axis[i]+w*r*(u[i]*cos(angle)+v[i]*sin(angle))+l*dir[i]);
      for(let j=0;j<7;j++){
        const h=j*tau/7;
        rod(j%2?0x281612:0x6b3921,point(.03,.96,h),point(.954,.933,h+.123),.006,.003,'wood',4);
      }
      for(const [i,c] of [0x8a4325,0xc97a3c,0x8e4c2c,0xc87c44,0x97512e].entries()){
        const r=(.841-i*.174)*w;
        rod(c,point(1,0,0,i*.001),point(1,0,0,i*.001+.0013),r,r,'wood',9);
      }
      for(let i=0;i<3;i++){
        const ang=rnd()*tau;
        rod(0x482719,point(1,.24,ang,.006),point(1,.856,ang+.027,.006),
          .001,.0026,'paint',3);
      }
    }
    // Rolled iron lip, side handles and rivets on the stock pot.
    for(const [y,r,w,c] of [[1.036,.457,.014,iron],[1.48,.548,.012,bronze],
      [1.536,.563,.017,0x555757],[1.587,.546,.017,0xc6b99b],[1.586,.496,.012,0x857160]])
      ring(c,-.2,y,0,r,w,metal,'y',44);
    for(const s of [-1,1]){
      const q=(a,y,z)=>[-.2+s*a,y,z];
      cord(0x344041,[q(.49,1.39,.089),q(.565,1.455,.133),q(.686,1.46,.119),
        q(.717,1.45,.073),q(.717,1.433,-.081),q(.674,1.437,-.128),q(.49,1.392,-.097)],.028,metal,8);
      for(const z of [-.121,.121])ball(bronze,...q(.504,1.397,z),.024,.023,.025,metal,7);
      ball(bronze,-.2+s*.307,1.418,.42,.021,.021,.021,metal,7);
    }
    // A clear broth with scallion rings, chilli oil, greens and little bubbles.
    rod(0xb94813,[-.2,1.591,0],[-.2,1.608,0],.483,.484,'ceramic',40);
    ring(0xefac43,-.2,1.61,0,.475,.009,'ceramic','y',40);
    for(let i=0;i<46;i++){
      const r=.25+.215*rnd(),a=i*2.416;
      const x=-.2+r*cos(a),z=r*sin(a);
      const k=.006+rnd()*.021;
      if(i%5===0){
        ring(0x7f9d33,x,1.621,z,.024,.008,'ceramic','y',7);
        box(0xe6da93,x+.013,1.619,z+.041,.042,.011,.023,'ceramic',.1,i,.08);
      }else if(i%6===0){
        ball(0xc82c14,x,1.615,z,.041,.014,.013,'ceramic',7);
      }else ball(i%2?0xffb835:0xffe5a5,x,1.61,z,1.24*k,.54*k,k,'ceramic',6);
    }
    for(let i=0;i<17;i++){
      const a=i*2.3926,r=.115+rnd()*.245,x=-.2+r*cos(a),z=r*sin(a);
      const u=.044*cos(a),v=.044*sin(a),y=1.705-.051*rnd();
      rod(0x658234,[x,y-.07,z],[x,y+.015,z],.008,.005,'paint',4);
      for(const s of [-1,1]){
        face(s>0?0x69932f:0x98b848,[x,y,z],[x+s*v,y+.014,z-s*u],
          [x+s*(u+.95*v),y+.031,z+s*(v-.95*u)],[x+s*u,y+.012,z+s*v]);
      }
    }
    // Two glazed bowls and the iron spoon picked out by the side light.
    for(const x of [-1.42,.72]){
      for(const [y,r] of [[.995,.133],[1.034,.182],[1.155,.289],[1.17,.292]]){
        ring(y===1.17?0xd4af75:0x356e75,x,y,0,r,.0075,'ceramic','y',26);
      }
      for(let j=0;j<11;j++){
        const t=tau*j/11;
        ball(0x49727b,x+.252*cos(t),1.116,.252*sin(t),.014,.015,.014,'ceramic',6);
      }
    }
    rod(0x55361e,[.334,1.906,-.18],[.57,2.175,-.244],.035,.034,'wood',9);
    for(const f of [0,.14,.87,1]){
      const b=[.346+.213*f,1.922+.241*f,-.18-.063*f];
      rod(0xc39861,b,[b[0]+.007,b[1]+.008,b[2]-.002],.037,.037,metal,9);
    }
    // A small chopping board and a sliced carrot, clear of the pan.
    box(0xc6894d,-1.38,1.003,.361,.752,.029,.254,'wood',0,.037);
    rod(0xdf6220,[-1.673,1.061,.365],[-1.406,1.061,.365],.054,.046,'ceramic',10);
    for(let j=0;j<4;j++){
      const x=-1.353+.077*j;
      rod(0xed8628,[x,1.02,.353],[x,1.045,.353],.048,.047,'ceramic',9);
      rod(0xfbb540,[x,1.045,.353],[x,1.047,.353],.025,.025,'ceramic',7);
    }
    for(let i=0;i<6;i++){
      const a=i*tau/6;
      rod(0x497033,[-1.669,1.057,.361],[-1.806,1.066+.07*sin(a),.361+.058*cos(a)],.018,.009,'paint',4);
    }
    // A tiny viewfinder reproduces the pan, soup and red recording light.
    box(0x1a2a33,1.719,1.672,.955,.831,.45,.018,metal);
    box(0x385256,1.719,1.672,.969,.784,.398,.016,'ceramic');
    for(let j=0;j<5;j++)box(j%2?0xc99564:0xbb8357,1.718,1.509+j*.018,.981,.778,.017,.006,'wood');
    face(0x202733,[1.539,1.742,.993],[1.88,1.742,.993],[1.848,1.571,.993],[1.569,1.571,.993]);
    ball(0xe7e1c4,1.711,1.74,.993,.178,.039,.009,'ceramic',14);
    ball(0xcb6129,1.711,1.745,.998,.167,.034,.009,'ceramic',14);
    for(let j=0;j<8;j++){
      ball([0x8eb83f,0xf6c249,0xe84e19][j%3],1.585+j*.036,1.759+.019*sin(j*3.7),1.01,.022,.018,.012,'ceramic',7);
    }
    for(const s of [-1,1]){
      box(0xc4bf96,1.709+s*.165,1.677,1,.04,.019,.014,metal);
      for(const e of [-1,1]){
        box(0xffefde,1.718+.313*s,1.671+.166*e,1.006,.075,.009,.006);
        box(0xffefde,1.718+.347*s,1.671+.138*e,1.006,.009,.063,.006);
      }
    }
    ball(0xec1f12,1.997,1.798,1.012,.029,.029,.012,'ceramic',9);
    for(let j=0;j<4;j++)box(0xc7e5c1,1.434+j*.022,1.544,1.011,.012,.014+j*.012,.005);
  }
  // The base of every flame stays on an ember. A delayed lateral
  // displacement bends the rising tip while the base is still compressed.
  function firelight(s,clock) {
    const g=new T.BufferGeometry(),xyz=[],height=[],params=[],ix=[];
    for(let i=0;i<14;i++){
      const x=-.19+(i%7-3)*.108+(i>=7?.037:0);
      const y=.155+.012*sin(i*12.1),z=i<7?.65:.742;
      const h=[.18,.243,.371,.249,.39,.182,.129,.124,.182,.17,.34,.19,.213,.115][i];
      const foot=i<7?.049:.035,phi=2.39996*i;
      const n=9,steps=11,base=xyz.length/3;
      for(let j=0;j<=steps;j++)for(let l=0;l<n;l++){
        const t=j/steps,a=tau*l/n;
        const r=foot*(.84+.395*sin((t+.02)*4.4))*Math.pow(1-t,.76);
        xyz.push(x+r*cos(a),y,z+.784*r*sin(a));
        height.push(t);params.push(h,phi,a);
        const m=base+n*j+l,k=base+n*j+(l+1)%n;
        if(j<steps)ix.push(m,m+n,k,k,m+n,k+n);
      }
    }
    for(const [name,n,attr]of [['position',3,xyz],['level',1,height],['wave',3,params]])
      g.setAttribute(name,new T.BufferAttribute(Float32Array.from(attr),n));
    g.setIndex(ix);g.computeBoundingSphere();g.boundingSphere.radius+=.57;
    const mat=new T.ShaderMaterial({
      uniforms:{t:clock},transparent:true,side:T.DoubleSide,depthWrite:false,
      vertexShader:`
        uniform float t;
        attribute float level;attribute vec3 wave;
        varying vec2 pulse;
        void main(){
          float h=level;
          float s=t*7.4+wave.y-h*4.1;
          float gust=sin(7.*t-h*4.3)+.376*sin(t*12.7-h*8.);
          vec3 a=position;
          a.y+=wave.x*h*(1.+.147*sin(s)+.052*gust+.038*sin(1.63*s));
          a.x+=h*(.021*gust+.071*sin(s*.74)+.012*cos(s*1.53+wave.z));
          a.z+=h*(.029*cos(s*1.208)+.007*sin(wave.z+s));
          pulse=vec2(h,.073*sin(s*1.5+.54*h)+.077*cos(wave.z*2.+s));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(a,1.);
        }
      `,
      fragmentShader:`
        varying vec2 pulse;
        void main(){
          float f=clamp(pulse.x+pulse.y,0.,1.);
          vec3 glow=mix(vec3(2.76,.806,.041),vec3(1.53,.164,.004),smoothstep(.065,.6,f));
          glow=mix(glow,vec3(.68,.042,.003),smoothstep(.58,.99,f));
          float power=.652*(1.-smoothstep(.42,.998,pulse.x));
          gl_FragColor=vec4(glow,power);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    mat.forceSinglePass=true;
    const mesh=new T.Mesh(g,mat);
    mesh.name='铁锅灶 · 木柴上的火苗';
    mesh.renderOrder=3;s.group.add(mesh);s.sockets.push(mesh);
  }
  function addDressing(s,k){
    const {box,rod,face,ball,ring}=k;
    const {id,spots,shadows}=s;
    const plum=0xab3728,ink=0x1d3d4b;
    if(id===1){
      // Registration list, a pen, the red ink pad and a small seal.
      box(0xfff4dc,-.074,.896,.03,.74,.014,.503,'cloth');
      for(let j=0;j<7;j++){
        box(0x9b9684,-.074,.904,.102-j*.049,.679,.002,.004);
        box(ink,-.29,.906,.119-j*.049,.05+.093*random(),.002,.011);
      }
      box(plum,-.074,.905,.227,.243,.002,.02);
      rod(ink,[.19,.919,-.063],[.302,.922,.191],.013,.013,'metal');
      rod(gold,[.299,.922,.19],[.313,.917,.211],.014,.002,'metal');
      box(0x743629,.502,.917,.076,.156,.035,.132,'wood');
      box(plum,.502,.939,.076,.126,.016,.106);
      box(0x923925,.465,.968,-.1,.105,.101,.106,'wood');
      ball(gold,.465,1.032,-.1,.034,.027,.037,'metal',8);
      for(const x of [-2.13,2.13])spots.push([x,2.23,1.55,.46,.53]);
      shadows.push([0,.013,0,2.31,.99,.84],[-.92,.013,-.732,.51,.398,.94],
        [.897,.013,.841,.536,.444,1.06],[-2.12,.013,1.37,.604,.592,.79],
        [2.12,.013,1.37,.604,.592,.79]);
    }else if(id===2){
      for(let i=0;i<17;i++){
        const x=-.531+random()*.66;
        ball(i%4?0xff7128:0xffcc54,x,.174+random()*.028,.699+random()*.033,.027,.012,.013,'glow',5);
      }
      spots.push([-.191,.267,.778,.414,.119]);
      shadows.push([-.382,.013,.052,2.42,1.14,.98],[1.83,.013,.855,.969,.733,.72],
        [-1.73,.013,1.252,1.14,.725,.78],[-2.67,.013,-.21,1.17,1.39,.86]);
    }else if(id===3){
      // On each landing a shadow follows a single tread. Smaller fern blades
      // emerge from the joints below the ascent rather than through the steps.
      for(const [x,y,z] of [[-2.4,-.96,.18],[-2,-.8,-.067],[0,0,-.23],[.4,.16,.093],[2.4,.96,.219],[2.8,1.12,.084]])
        shadows.push([x,y+.006,z,.238,.328,1.16]);
      for(const [x,y,z] of [[-3.2,-1.29,1.049],[-1.38,-.635,1.112],[1.89,.629,1.05],[3.534,1.392,.99]]){
        for(let j=0;j<9;j++){
          const a=j*tau/9,reach=.228+.365*random(),h=.13+.24*random();
          const pt=(t,side=0)=>[x+reach*t*cos(a)-side*sin(a),y+h*t*(1.95-1.25*t),z+t*reach*sin(a)+side*cos(a)];
          rod(0x849e4c,pt(0),pt(.41),.01,.007,'cloth',4);
          for(let u=3;u<11;u++){
            const t=u/11,len=.105*(1.2-t);
            rod(0x95ae5a,pt(t),pt(t+.095),.006,.004,'cloth',3);
            for(const sign of [-1,1])face(j%2?0x79a34b:0x4b793c,pt(t),pt(t+.083,sign*len),pt(t+.06));
          }
        }
      }
    }else if(id===4){
      ring(0xf1ba57,.66,1.497,.205,.117,.012,'metal','z',24);
      rod(0xac3522,[.66,1.497,.191],[.66,1.497,.215],.092,.092,'paint',24);
      for(let j=0;j<10;j++){
        const vertex=i=>[.66+sin(i*tau/10)*(i%2?.032:.073),1.497+cos(i*tau/10)*(i%2?.032:.073),.218];
        face(gold,[.66,1.497,.218],vertex(j),vertex(j+1),null,'metal');
      }
      shadows.push([.678,.013,0,2.236,.89,1.1],[-1.688,.013,-.224,.9,.874,1.01],
        [2.695,.013,.94,1.11,.61,.86],[-2.695,.013,.94,1.11,.61,.86]);
    }else if(id===5){
      ginkgo(k);
      shadows.push([-1.29,.013,.682,1.95,.756,.87],[2.47,.013,-.22,1.14,.873,1.22],
        [-2.564,.013,1,.623,.625,.75],[.835,.013,.964,.68,.624,.77],
        [1.838,.013,.878,.994,.59,.94],[-.92,.013,-.86,3.53,.755,.94]);
    }else if(id===6){
      for(let i=-11;i<12;i+=2){
        const x=i*.25,t=(x/3)**2;
        spots.push([x,3.364+.346*t,-.393-.208*t,.235,.83]);
      }
      for(const [x,z] of [[-.144,.056],[.144,.056],[0,.203],[-.292,.205],[.292,.205]]){
        rod(0x6c4323,[x,2.284,z],[x+.005,2.316,z],.009,.007,'wood',5);
        ball(cream,x+.006,2.35,z,.025,.053,.025,'glow',6);
        spots.push([x,2.35,z,.169,.82]);
      }
      for(const [radius,y,count] of [[.562,1.941,29],[.804,1.495,37]]){
        for(let j=0;j<count;j++){
          const a=tau*j/count,x=cos(a)*radius,z=sin(a)*radius+.115;
          const h=.025+.055*random();
          ball(0xfff3e1,x,y-h*.6,z,.036,h,.041,'paint',6);
        }
      }
      shadows.push([0,.013,.115,2.71,1.275,.856]);
      for(const side of [-1,1])shadows.push([side*2.45,.013,.53,1.31,1.236,.995],[side*3,.013,-.53,.87,.675,.92]);
    }else if(id===7){
      for(const x of [-2.639,2.639])spots.push([x,2,-1.59,.665,.336]);
      shadows.push([-1.321,.104,.703,.45,.297,.955],[1.557,.104,-.073,.42,.299,1.01],
        [-.758,.104,-.668,.459,.296,.925],[.432,.104,.245,.412,.315,.791]);
      for(const x of [-3.172,3.172])shadows.push([x,.091,0,.476,.61,.94],[x*.495,.013,-1.841,1.102,.448,.94]);
    }else if(id===8){
      for(let i=0;i<=22;i++){
        const a=i*Math.PI/22;
        spots.push([3.257*cos(a),3.29,1.627*sin(a),.19,.843]);
      }
      for(const side of [-1,1]){
        spots.push([1.766*side,.316,1.411,.315,.43]);
        shadows.push([side*2.456,.028,1.013,.489,.515,.849]);
      }
      shadows.push([-.967,.029,.158,1.027,.487,.882],[1.027,.029,.079,1.18,.641,.932],
        [0,.029,.42,.422,.371,.964]);
    }
  }
  for(const s of stops.filter(Boolean)){
    const {group}=s;
    for(const o of group.children){
      if(!o.isMesh)continue;
      if(o.name.startsWith('石缝雏菊'))dyeSlate(o);
      if(/_(gate|kitchen|climbers|induction|gallery|birthday|basketball|theater)$/.test(o.name))fitSurface(s,o);
    }
    const detail=kit(group,'活动场地 · '+s.id);
    addDressing(s,detail);detail.finish();
  }
  // Plant the eight platforms against their own measured cliff sections.
  // Each planting is in station space. No part changes the walkable survey.
  function hillside(s) {
    const id=s.id,group=s.group,steps=id===3;
    let state=68417+1739*id;
    const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
    const between=(a,b)=>a+rand()*(b-a);
    const pick=a=>a[Math.floor(a.length*rand())];
    const flank=forest.geology.outcrop(group,'活动石台 · 层岩与嵌缝 '+id,1209+id,'crag');
    const gardens=kit(group,'山台 · 草叶与落花 '+id);
    const {face,ball,rod}=gardens;
    const soil=[0x615955,0x8f8570,0x746c64,0x757462,0x958675,0x969280];
    const leaf=[0x597033,0x657b3c,0x85a34d,0x9eaa4a,0x778a39,0x557545];
    function fronds(x,y,z,r,flower=false) {
      const count=flower?30:17;
      for(let j=0;j<count;j++){
        const angle=tau*(j/count+rand()*.083),a=cos(angle),b=sin(angle);
        const span=r*between(.36,1.19),lift=r*between(.49,1.38);
        const swing=between(-.25,.25)*r,fall=between(.49,1.21),w=r*between(.054,.17);
        const spot=(t,d=0,e=0)=>[x+a*span*t-b*(d+t*t*swing),
          y+lift*t*(1.8-fall*t)+e,z+b*span*t+a*(d+t*t*swing)];
        const col=pick(leaf),tint=rand()<.43?0x98aa54:col;
        for(const sign of [-1,1]) {
          const edge=spot(.47,sign*w,-w*.35);
          face(sign===1?tint:col,spot(0),edge,spot(.47));
          face(sign===1?tint:col,spot(.47),edge,spot(.83,.53*w*sign),spot(.83));
          face(col,spot(.83),spot(.83,.53*w*sign),spot(1));
        }
      }
      if(flower)for(let j=0;j<8;j++){
        const a=tau*j/8,span=between(.13,.84)*r,h=r*between(1.14,2.29);
        const k=x+span*cos(a),l=y+h,m=z+span*sin(a),w=r*between(.105,.216);
        const bend=[x+.76*span*cos(a),y+h*.68,z+.76*span*sin(a)];
        rod(0x637b2e,[x,y,z],bend,.007,.005,'paint',4);
        rod(0x819246,bend,[k,l,m],.005,.003,'paint',4);
        const tilt=between(-.41,.53),angle=between(-.67,-.04);
        const dot=(dx,dz,u)=>[k+w*dx,l+w*(u+dx*tilt+dz*angle),m+w*dz];
        const color=pick([0xfffceb,0xffefd7,0xfffbfc,0xfffcdb,0xfdf8eb]);
        for(let n=0;n<10;n++){
          const yaw=n*tau/10,tx=cos(yaw),tz=sin(yaw);
          const e=(t,q,f)=>dot(t*tx-q*tz,t*tz+q*tx,f);
          face(color,dot(0,0,0),e(.66,-.185,.164),e(1,.011,.08),e(.66,.193,.143));
        }
        ball(j%2?0xf3ad31:0xf3c652,k,l+w*.14,m,.309*w,.21*w,.31*w,'paint',6);
      }
    }
    function ivy(x,y,z,length,scale){
      const contact=flank.onRock(x,y,true);
      if(!Number.isFinite(contact))return;
      z=contact-.014;
      let p=[x,y,z];
      const n=8+Math.floor(6*rand()),turn=between(-1,1);
      for(let i=1;i<=n;i++){
        const t=i/n;
        const q=[x+turn*.135*t+scale*.061*sin(7*t+id),y-length*t,z+.091*sin(t*2)];
        const skin=flank.onRock(q[0],q[1],true);
        if(Number.isFinite(skin))q[2]=Math.max(q[2],skin+.013);
        rod(0x544c24,p,q,.006*scale,.0053*scale,'paint',4);
        const side=i%2?1:-1,size=between(.074,.144)*scale*(1-.45*t);
        const o=(u,v,d)=>[q[0]+side*u*size,q[1]-size*v,q[2]+size*d];
        const color=pick(leaf);
        face(color,q,o(.48,-.02,.56),o(1,.86,.95),o(.33,.68,.51));
        face(color,o(.33,.68,.51),o(-.16,.76,.31),q);
        p=q;
      }
    }
    function fern(x,y,z,r) {
      for(let j=0;j<8;j++){
        const a=(j+rand()*.53)*tau/8,span=r*between(.48,1.2);
        const at=(t,v=0)=>[x+span*t*cos(a)-v*sin(a),
          y+r*t*(1.583-1.21*t)-.49*Math.abs(v),z+span*t*sin(a)+v*cos(a)];
        for(let q=0;q<12;q++){
          const t=q/12,tip=at(t+1/12);
          rod(0x66712b,at(t),tip,.008*r,.006*r,'paint',4);
          const width=r*(1.1-t)*.142;
          for(const s of [-1,1]){
            const c=q<6?0x54702d:q<9?0x799636:0x9ab14f;
            face(c,at(t),at(t+.058,s*.79*width),at(t+.13,s*width),at(t+.048));
          }
        }
      }
    }
    // Local x, emergence height, rock face, trunk height, sweep,
    // horizontal crown size and the direction of the lowest limb.
    const trees=[
      null,
      [[-4.52,1.27,-2.28,3.83,1.05,1.18,1],[4.65,.76,-1.64,3.04,-.65,.93,-1]],
      [[-4.87,1.03,-1.971,3.21,1.796,1.29,1]],
      [[-4.91,-.41,-1.65,3.68,1.43,1.38,1],[4.52,2.19,-1.65,2.65,.73,1.08,-1]],
      [[-4.61,.54,-1.83,3.57,1.91,1.01,1]],
      [[-4.35,1.21,-1.79,3.23,1.11,.98,1]],
      [[4.38,.95,-2.14,3.44,-.97,1.02,-1],[-4.67,1.47,-2.45,3.83,.59,.92,1]],
      [[4.22,1.11,-3.86,3.12,-1.72,1.34,-1],[-4.41,.57,-3.46,2.99,-1.04,.87,-1]],
      [[-4.36,.61,-2.85,3.55,1.77,1.14,1],[4.73,-.17,-3.31,3.56,-.72,1.27,-1]]
    ][id];
    for(const [x,y,z,h,lean,spread,side] of trees){
      const k=Math.sign(lean);
      // Rock shelves bury the base of each taper and meet the old wall at the back.
      flank.block(x-.11*k,y-.91,z-.46,.76,1.02,.855,.13,0,-.58,.03,0x736f63,.32);
      flank.block(x+.2*k,y-1.25,z+.05,.55,1.029,.637,.32,.11,.28,.06,0x857a68,.28);
      const base=flank.onRock(x+.11,z+.285);
      if(Number.isFinite(base))fronds(x+.11,base-.013,z+.285,.31);
      const path=[],widths=[],arms=[];
      const tilt=between(-.29,.19);
      for(let i=0;i<=10;i++){
        const u=i*.1,curl=k*sin(u*5.32)*.27+.133*sin(u*11.86+id*.97);
        path.push([x+lean*u**1.93+curl,y-.264+h*(u+.168*sin(u*2.92)),
          z+tilt*u+.53*sin(2.67*u)+.13*sin(8.71*u)]);
        widths.push((.037+.226*Math.pow(1-u,1.11))*(h/3.6)*between(.89,1.14));
      }
      for(let i=2;i<=10;i++){
        const [u,v,w]=path[i],sign=(i+id)%3===1?-side:side;
        const branch=between(.68,1.29)*spread*(i===10?.42:1);
        const size=between(.797,1.204)*spread*(i<4?.853:1);
        arms.push([i,u+sign*branch,v+between(.176,.58),w+between(.14,.792),i===2?0:size]);
        if(i===6||i===8)arms.push([i,u-.51*sign*branch,v+.34,w+.79,size*.78]);
      }
      const treetop=woodland.cragPine(path,widths,arms,5628+id*17+(side+1)*3,true);
      group.add(treetop);
      for(let j=0;j<4;j++){
        const a=between(.14,3.07);
        const root=[path[0]];
        for(let q=1;q<=6;q++){
          const u=x+.081*q*cos(a),v=z+.088*q*sin(a);
          const contact=flank.onRock(u,v);
          if(!Number.isFinite(contact))break;
          root.push([u,contact+.05-.013*q,v]);
        }
        for(let q=1;q<root.length;q++)rod(0x644934,root[q-1],root[q],
          .093-.012*q,.081-.012*q,'wood',7);
      }
    }
    // Sloping shoulders on the far corners break up the large flat cliff.
    for(let j=0;j<2;j++) {
      const sign=j===0?-1:1;
      const wall=[[0],[-2.44,-1.82],[-2.33,-3.65],[-1.94,-1.78],
        [-1.99,-1.91],[-1.87,-3.29],[-2.17,-1.91],[-3.65,-3.69],[-3.49,-3.44]][id][j];
      const base=(steps?1.68*sign:0);
      for(let i=0;i<6;i++){
        const x=sign*between(3.15,5.94),h=between(.52,2.19),y=base+between(.55,3.62);
        const z=wall-.39-(Math.abs(x)<3.88&&!steps?.56:0);
        const w=between(.43,.97),d=between(.74,1.16);
        flank.block(x,y-h,z,w,h,d,between(-.31,.31),.325*sign,-.36,
          .067*sign,pick(soil),.18+rand()*.24);
        if(i%2===1){
          const root=flank.onRock(x,z+.29);
          if(Number.isFinite(root))fronds(x,root-.013,z+.29,.385);
          ivy(x,y-.044,z+d*.83,.61+.41*rand(),.82);
        }
      }
    }
    // Clefts below each landing hold a bed of granite fragments. Keep
    // the middle of the rim clear for the gilt number and treasure tags.
    for(const sign of [-1,1]){
      for(let i=0;i<6;i++){
        const x=sign*between(1.79,4.12);
        const y=steps?.16*Math.round(x/.4):0;
        const z=steps?.91:2.785*Math.sqrt(Math.max(0,1-(x/4.59)**2));
        const h=between(.47,1.02);
        flank.block(x,y-h-.104,z-.164,between(.303,.671),h,between(.33,.61),
          between(-.41,.41),sign*.38,-.61,-.084,pick(soil),.31);
        if(i%2===1){
          const ground=flank.onRock(x,z+.11);
          if(Number.isFinite(ground))fronds(x,ground-.021,z+.11,between(.113,.242));
          ivy(x,y-.247,z+.34,between(.22,.45),.548);
        }
      }
      if(steps) {
        // The apron under the climbing path rises .40 per unit with the
        // treads and drops .075 per unit away from the outer balustrade.
        for(let j=0;j<11;j++){
          const x=sign*between(1.1,4.23),z=between(1.48,3.15);
          const floor=.40*x-.848-.075*(z-1);
          const h=between(.26,.613),w=between(.27,.81);
          flank.block(x,floor-h*.31,z,w,h,.83*w,.65*j,-.87,.17,.13,pick(soil),.4);
          const crest=flank.onRock(x,z);
          if(j%3===1&&Number.isFinite(crest))fern(x,crest-.022,z,between(.489,.771));
          const soilY=flank.onRock(x+.13,z+.175);
          if(Number.isFinite(soilY))fronds(x+.13,soilY-.022,z+.175,between(.156,.344));
        }
        for(let j=0;j<95;j++){
          const x=sign*between(.23,3.84),z=between(1.61,3.74);
          const y=.40*x-.857-.075*(z-1);
          const r=.016+.121*rand()**2;
          ball(pick(soil),x,y+.115*r,z,r*between(.79,1.7),r*.66,r,'stone',5);
          if(j%4===2)fronds(x,y+.014,z,between(.11,.31),j%12===2);
        }
      }
    }
    const beds=[null,[[-3.26,1.94],[3.68,1.67]],[[-3.83,1.49],[3.84,1.5]],
      [[-3.44,-1.25],[3.46,-1.19]],[[-3.8,1.5],[3.27,1.89]],
      [[-3.62,1.66],[3.8,1.5]],[[-3.54,1.68],[3.45,1.79]],
      [[-3.85,1.44],[3.3,1.82]],[[-3.47,1.74],[3.9,1.32]]][id];
    for(const [x,z]of beds){
      const y=steps?.4*x:0;
      fronds(x,y+.059,z,.323,true);
      fern(x+.087,y+.074,z+.084,.362);
      for(let i=0;i<5;i++){
        const u=x+between(-.31,.31),v=z+between(-.21,.25);
        fronds(u,y+.041,v,between(.12,.236),i===2);
      }
    }
    flank.build();
    const close=new T.Group();close.name='石隙蕨与花';
    for(const part of gardens.finish())close.add(part);
    group.add(close);
    s.sockets.push(close);
  }
  // Add transparent details after the static model has been grouped. They
  // must not enter the raycast list, consume shadow maps or cover captions.
  return function mount(scene){
    const clock={value:0};
    const fill=new T.PointLight(0xffd69b,0,9,1.58);
    fill.name='山壁反光与灯火';
    scene.add(fill);
    const centers=[];
    function sheet(s,type,items){
      if(!items.length)return;
      const xyz=[],uv=[],settings=[],ix=[];
      for(const [x,y,z,a,b,c] of items){
        const k=xyz.length/3;
        for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          if(type==='ground')xyz.push(x+u*a,y,z+v*b);
          else xyz.push(x,y,z);
          uv.push(u,v);settings.push(a,type==='ground'?c:b);
        }
        ix.push(k,k+1,k+2,k,k+2,k+3);
      }
      const g=new T.BufferGeometry();
      for(const [name,size,values] of [['position',3,xyz],['uv',2,uv],['params',2,settings]])
        g.setAttribute(name,new T.BufferAttribute(new Float32Array(values),size));
      g.setIndex(ix);g.computeBoundingSphere();g.boundingSphere.radius+=1;
      const frag={
        ground:`float d=dot(q,q);
          gl_FragColor=vec4(.088,.050,.028,opacity*.62*pow(max(0.,1.-d),2.73));`,
        lamp:`float d=length(q);
          vec3 color=mix(vec3(1.,.96,.74),vec3(1.,.56,.128),smoothstep(.10,.75,d));
          float f=.972+.028*sin(t*3.1+9.*opacity);
          gl_FragColor=vec4(color,opacity*f*(.52*exp(-5.8*d*d)+.48*exp(-64.*d*d))*(1.-smoothstep(.6,1.,d)));`,
        steam:`float y=.5+.5*q.y;
          float drift=.117*y*sin(t*1.14)+.036*sin(2.*y-t);
          float a=3.2*y-.49*t;
          float b=13.7*y-2.51*t;
          float w=.58*y+.135;
          vec2 eddy=vec2(sin(b+sin(5.*q.x-a*1.8)),cos(b*.79+q.x*7.));
          vec2 v=vec2(q.x+drift,y)+eddy*vec2(.117*y,.048);
          float puff=0.;
          for(int j=0;j<4;j++){
            float k=float(j);
            float z=fract(.272*t+.248*k);
            float dz=(y-z)/(.142+.135*z);
            float end=smoothstep(0.,.14,z)*(1.-smoothstep(.57,1.,z));
            puff+=end*exp(-dz*dz);
          }
          float u=(v.x-w*.32*sin(a+b*.31))/(.18+.39*y);
          float column=exp(-u*u)*(.44+.54*puff);
          float x=q.x+.114*y*sin(14.*y-2.*t)+.046*sin(4.*y+.63*t);
          float density=0.;
          for(int i=0;i<3;i++){
            float f=float(i)-1.;
            float d=x-.294*f-.095*sin(b*.61+f*3.71)-.031*sin(b*2.-f*1.7+.9*sin(a));
            float r=d/(.029+.097*y);
            density+=exp(-r*r)*(.91+.41*cos(b+3.79*f));
          }
          float fog=(.32*column+.665*density)*smoothstep(.01,.146,y)*(1.-smoothstep(.48,.98,y));
          gl_FragColor=vec4(.969,.957,.916,min(.366,.323*fog));`
      }[type];
      const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
        uniforms:{t:clock},vertexShader:`
        attribute vec2 params;varying vec2 q;varying float opacity;
        void main(){
          q=uv;opacity=params.y;
          vec4 v=modelViewMatrix*vec4(position,1.);
          ${type==='ground'?'':'v.xy+=uv*params.x;v.z+=params.x*.24;'}
          gl_Position=projectionMatrix*v;
        }`,fragmentShader:`varying vec2 q;varying float opacity;uniform float t;
          void main(){${frag}}`});
      mat.forceSinglePass=true;
      const obj=new T.Mesh(g,mat);
      obj.name='山间明暗 · '+type;obj.renderOrder=type==='ground'?3:4;
      s.group.add(obj);s.sockets.push(obj);
    }
    for(const interior of kit.contacts)sheet(interior,'ground',interior.shadows);
    for(const s of stops.filter(Boolean)){
      hillside(s);
      sheet(s,'ground',s.shadows);
      sheet(s,'lamp',s.spots);
      if(s.id===2){
        const utensils=kit(s.group,'山厨 · 锅碗炉火与案板');
        stove(utensils);
        const parts=utensils.finish();
        heatedParts(parts,clock);s.sockets.push(...parts);
        firelight(s,clock);
        sheet(s,'steam',[[-.211,2.103,.092,.482,1]]);
      }
      s.center=new T.Vector3(0,1.4,0).applyMatrix4(s.group.matrixWorld);
      const lamps=[null,[.3,2.59,2.7],[-.22,1.99,1.69],[-1,3.8,3.44],[.7,3,2.9],
        [1,3.58,3],[.37,2.93,2.08],[.57,3.66,2.25],[0,2.868,1.485]];
      s.bounce=new T.Vector3(...lamps[s.id]).applyMatrix4(s.group.matrixWorld);
      centers.push(s);
    }
    const intensity=[0,2.73,6.86,18.6,3.73,3.19,7.71,9.72,6.3];
    return function updateStops(camera,target,t,daylight){
      clock.value=t;
      let nearest=null,best=Infinity;
      for(const s of centers){
        const dist=s.center.distanceTo(camera.position);
        for(const mesh of s.sockets)mesh.visible=dist<35;
        const weight=s.center.distanceTo(target)+dist*.19;
        if(weight<best){nearest=s;best=weight}
      }
      if(!nearest)return;
      const a=Math.max(0,Math.min(1,(12-best)/6.5));
      fill.intensity=intensity[nearest.id]*a*a*(3-2*a)*(1.07-.07*daylight);
      fill.position.copy(nearest.bounce);
      fill.color.setHex(nearest.id===2?0xffd2a3:nearest.id===6?0xffc581:0xffead0);
    };
  };
};

