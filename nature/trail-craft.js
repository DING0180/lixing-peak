// All details follow the actual GLB surfaces, including curved treads, sloping
// footbridges and the breaks in the balustrades around the destination platforms.
window.refineTrailCraft = function({model,THREE:T,kit,forest,groundAt,terraceEnds}) {
  const {box,rod,face,ring,ball,cord,finish}=kit(model,'山路 · 石作与木作');
  const stitch=kit(model,'风口 · 绞绳与铆钉');
  const inv=model.matrixWorld.clone().invert(), probe=new T.Vector3();
  const stats={flights:0,treads:0,gate:0,training:0,posts:0,bays:0,bridge:0,deck:0,boards:0,paths:0,lamps:0,friendshipDeck:[]};
  let seed=715;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const mix=(a,b,u)=>[a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1]),a[2]+u*(b[2]-a[2])];
  const lift=(a,h)=>[a[0],a[1]+h,a[2]];
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  const sample=(a,b,c,d)=>(u,v,h=0)=>lift(mix(mix(a,b,v),mix(d,c,v),u),h);
  const brass=0xc99750, copper=0x996633, iron=0x443329, cedar=0x7a4123;

  // Small irregular clumps have their roots embedded below the sampled surface.
  function chip([x,y,z],r,col,high=.6,omit=false) {
    const peak=[x+r*(rand()-.5)*.65,y+r*high,z+r*(rand()-.5)*.65];
    const start=rand()*6.28;
    let last,first;
    for(let j=0;j<=5;j++){
      const u=start+1.256637*j,w=r*(.72+rand()*.43);
      const p=j===5?first:[x+w*Math.cos(u),y-r*.35,z+w*Math.sin(u)];
      if(j&&!omit)face(col,last,peak,p,null,'stone');else first=p;
      last=p;
    }
  }
  function sprig([x,y,z],r,omit=false) {
    for(let i=0;i<6;i++){
      const u=rand()*6.283, a=Math.cos(u), b=Math.sin(u), w=r*(.018+.023*rand());
      const h=r*(.45+.65*rand());
      const end=[x+h*.68*a,y+h*.82,z+h*.68*b];
      const p=[x-w*.72*b+h*.21*a,y+h*.54,z+w*.72*a+h*.21*b];
      const q=[x+w*.72*b+h*.21*a,y+h*.54,z-w*.72*a+h*.21*b];
      const leaf=pick([0x586a2c,0x425733,0x6f783e]),tip=pick([0x859145,0x748038,0xb0a350]);
      if(omit)continue;
      face(leaf,[x-w*b,y-.009,z+w*a],[x+w*b,y-.009,z-w*a],q,p);
      face(tip,p,q,end);
    }
  }
  function lichen(p,r) {
    chip(p,r,pick([0x657037,0x778044,0x516333]),.42);
    chip([p[0]+.56*r,p[1],p[2]+.37*r],r*.65,0x8a924b,.47);
    if(rand()<.32)sprig(p,r*1.9);
  }
  function trailLitter(at,width,depth){
    // Broken quartz, moss and pairs of fallen needles accumulate against
    // the riser, leaving the middle of the stone clear for walking.
    const count=3+Math.floor(rand()*4);
    for(let i=0;i<count;i++){
      const x=i===0?.077:Math.min(.978,.71+.27*rand());
      const z=.34+.58*rand();
      const tone=pick([0x6f492c,0x584024,0x90633a,0x9a7e4b,0x8b5a2c]);
      for(let j=0;j<5;j++){
        const u=x+(rand()-.5)*.053,v=z+.094*(rand()-.5);
        const a=rand()*6.28,r=Math.min(.054+.102*rand(),depth*Math.min(v,1.-v),width*Math.min(u,1-u)),w=.0026;
        const end=at(u+Math.cos(a)*r/width,v+Math.sin(a)*r/depth,.003);
        const elbow=at(u+.56*Math.cos(a+.06)*r/width,v+.56*Math.sin(a+.06)*r/depth,.0056);
        const p=at(u,v,.002),q=at(u+.001,v+w/depth,.002);
        const dy=[elbow[0]+.0005,elbow[1]+.0007,elbow[2]+w];
        face(tone,p,q,dy,elbow,'wood');
        face(tone,elbow,dy,end,null,'wood');
      }
      for(let j=0;j<3;j++)chip(at(x-rand()*.069,z-.143*rand(),.001),.006+rand()*.017,
        pick([0x595344,0x777467,0x9c897b,0xb9b5ae]),.29+rand()*.4);
    }
    for(let j=0;j<7;j++){
      const u=.925+.07*rand(),v=.06+.86*rand();
      lichen(at(u,v),.025+rand()**2*.043);
      if(rand()<.28)sprig(at(u,v),.061+.119*rand());
    }
  }

  // The path winds clockwise. The first two corners are always on the
  // exposed side below the rail. Fit two dressed courses to that cheek.
  function masonry(a,b,c,d) {
    const at=sample(a,b,c,d);
    const split=.215+.08*rand();
    for(const [top,bottom] of [[.014,split],[split+.013,.608]]){
      const jut=-.013-.016*rand(), v=.015+.023*rand();
      const stone=pick([0x687174,0x6e7679,0x5c6465,0x767971,0x5c696d]);
      const front=[at(jut,v,-top-.023),at(jut,.976,-top-.023),
                   at(jut,.976,-bottom+.015),at(jut,v,-bottom+.015)];
      const back=[at(.003,.006,-top),at(.003,.994,-top),
                  at(.003,.994,-bottom),at(.003,.006,-bottom)];
      face(stone,...front,'stone');
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        face(j===0?0x969783:0x515953,front[j],front[k],back[k],back[j],'stone');
      }
    }
  }

  function tread(a,b,c,d,gate=false) {
    // u spans the actual width, v runs uphill. Adjacent steps can be wedge-shaped.
    const at=sample(a,b,c,d);
    const edge=gate?0xd4b47a:pick([0x8e8d82,0x989d98,0x9a9486,0x878b86]);
    const seam=gate?0x7e6545:0x555449;
    const depth=(dist(a,b)+dist(d,c))*.5, width=dist(a,d);
    const f=.032/depth, end=.97;
    // Slightly raised, bevelled front dressed edge with a recessed joint.
    for(const [u,v] of [[.02,.44+rand()*.06],[.53,.98]]){
      const k=f*(1.31+.29*rand());
      face(edge,at(u,f,.002),at(u,k,.008),at(v,k,.008),at(v,f,.002),'stone');
      face(seam,at(u,k,.008),at(u,k+.024,-.002),at(v,k+.024,-.002),at(v,k,.008),'stone');
    }
    if(!gate){
      const u=.23+.54*rand(), w=(.005+.006*rand())/width, j=u+.014*(rand()-.5);
      face(seam,at(u,.012,.003),at(j,end,.003),at(j+w,end,.003),at(u+w,.012,.003),'stone');
      face(edge,at(u+w,.012,.003),at(j+w,end,.003),at(j+2*w,end,.001),at(u+2*w,.012,.001),'stone');
      face(seam,at(u,-.008,.003),at(u,-.008,-.154),at(u+w,-.008,-.154),at(u+w,-.008,.003),'stone');
    }
    // Short pecked grooves and a chipped corner on the worn walking line.
    const t=.16+.59*rand(), h=.34+.33*rand();
    face(seam,at(t,h,.002),at(t+.068,h+.006,.002),at(t+.008,h+.031,.002),null,'stone');
    const side=rand()<.5;
    const U=side?.016:.984;
    if(rand()<.76)lichen(at(U,.23+.56*rand()),.028+.041*rand());
    if(rand()<.65)chip(at(side?.95:.05,.22+.57*rand()),.019+.024*rand(),edge,.44);
    if(!gate&&a[1]>28.05&&a[1]<33.85&&a[2]>6)trailLitter(at,width,depth);
  }

  function lamp(p,s) {
    stats.lamps++;
    const [x,y,z]=p, v=(h)=>lift(p,h*s);
    rod(iron,v(-.018),v(.042),.114*s,.094*s,'metal',8);
    rod(brass,v(.039),v(.058),.093*s,.087*s,'metal',8);
    box(0xffda8a,x,y+.139*s,z,.131*s,.167*s,.131*s,'glow');
    for(const dx of [-.068,.068])for(const dz of [-.068,.068])
      box(iron,x+dx*s,y+.14*s,z+dz*s,.014*s,.18*s,.014*s,'wood');
    box(copper,x,y+.119*s,z,.146*s,.012*s,.146*s,'metal');
    box(iron,x,y+.225*s,z,.222*s,.02*s,.222*s,'wood');
    rod(0x294044,v(.234),v(.293),.153*s,.052*s,'metal',8);
    rod(brass,v(.29),v(.337),.032*s,.012*s,'metal',6);
  }

  // Each post-to-post rail consists of two spans. Sample the midpoint too,
  // otherwise extra joinery floats above the sag of the old handrail.
  function strandPath(a,b,c,t){
    const line=mix(a,c,t);
    const midpoint=mix(a,c,.5);
    return line.map((x,i)=>x+4*t*(1-t)*(b[i]-midpoint[i]));
  }
  function braid(a,b,c,s){
    const {cord}=stitch;
    const dir=new T.Vector3(...c).sub(new T.Vector3(...a)).normalize();
    const u=new T.Vector3(dir.z,0,-dir.x).normalize();
    const v=u.clone().cross(dir).normalize();
    const turns=(dist(a,b)+dist(b,c))/(.197*s),steps=Math.max(10,Math.ceil(turns*11));
    const path=Array.from({length:steps+1},(_,j)=>strandPath(a,b,c,j/steps));
    cord(0x61452d,path,.026*s,'cloth',6);
    for(let strand=0;strand<3;strand++){
      const color=[0xa67849,0x806143,0xb69463][strand];
      const coil=path.map((xyz,j)=>{
        const t=j/steps,phase=2*Math.PI*(t*turns+strand/3);
        const p=new T.Vector3(...xyz);
        return p.addScaledVector(u,.021*s*Math.cos(phase)).addScaledVector(v,.021*s*Math.sin(phase)).toArray();
      });
      cord(color,coil,.0208*s,'cloth',7);
    }
  }
  // Mount the brass backing plate perpendicular to the actual sloping member.
  function socket(a,b,s,rope){
    const {rod,ball}=stitch;
    const dir=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u=new T.Vector3(dir.z,0,-dir.x).normalize(),v=u.clone().cross(dir);
    const at=(t,r=0,angle=0)=>new T.Vector3(...a).addScaledVector(dir,t*s)
      .addScaledVector(u,r*Math.cos(angle)*s).addScaledVector(v,r*Math.sin(angle)*s).toArray();
    const R=rope?.062:.078,core=rope?.043:.059;
    const t=.102;
    rod(0x4e3d2a,at(.034),at(t),R*.94*s,R*s,'metal',24);
    rod(0xb58951,at(t),at(t+.014),R*1.033*s,R*s,'metal',24);
    rod(0x987049,at(t+.014),at(t+.048),core*1.1*s,core*s,'metal',24);
    rod(0xd2a364,at(t+.041),at(t+.049),core*1.026*s,core*1.038*s,'metal',24);
    for(let n=0;n<6;n++){
      const q=at(t+.014,R-.007,n*Math.PI/3);
      ball(0x382c25,...q,.005,.005,.005,'metal',6);
      const bolt=at(t+.017,R-.007,n*Math.PI/3);
      ball(0xe0af63,...bolt,.0038,.0038,.0038,'metal',7);
    }
    if(!rope)for(const angle of [0,Math.PI]){
      rod(0xa17338,at(.236,.05,angle),at(.236,.058,angle),.009,.008,'metal',10);
    }
  }
  // Turn the granite pier with the rail. Bevel both the plinth and the cap.
  function granitePier(p,a,b,s){
    const dx=b[0]-a[0],dz=b[2]-a[2],f=s/Math.hypot(dx,dz);
    const section=(h,w,c)=>{
      const r=w-c;
      return [[w,r],[r,w],[-r,w],[-w,r],[-w,-r],[-r,-w],[r,-w],[w,-r]]
        .map(([u,v])=>[p[0]+(u*dx-v*dz)*f,p[1]+h*s,p[2]+(u*dz+v*dx)*f]);
    };
    const stones=[
      [-.413,.147,.022,0x625e56],[-.184,.146,.019,0x8a877b],[-.159,.129,.016,0xb4ad98],
      [-.154,.103,.014,0x504b43],[-.14,.091,.014,0x717067],
      [.288,.091,.014,0x767777],[.303,.105,.019,0x655e53],[.32,.105,.019,0xb2a790],
      [.33,.123,.021,0x8c816e],[.434,.123,.019,0xc8bca7],[.447,.112,.019,0xe1d6c1],
      [.447,.043,.011,0xc1af94]
    ];
    let prev;
    for(const [h,w,c,tone] of stones){
      const edge=section(h,w,c);
      if(prev)for(let i=0;i<8;i++){
        const j=(i+1)%8;
        face(tone,prev[i],edge[i],edge[j],prev[j],'stone');
      }
      prev=edge;
    }
  }
  // Each original bay has a middle ring on both tubes. Only its two
  // adjoining spans use that ring. Keep every other face and its UVs.
  function landing(mesh,pos,upper,lower) {
    if(!terraceEnds||!mesh.geometry.index)return -1;
    const centre=mix(terraceEnds[0],terraceEnds[1],.5);
    const near=upper.findIndex((p,i)=>i%2===1&&dist(p,centre)<.39);
    if(near<0||near+1>=lower.length||upper.length!==lower.length)return -1;
    const g=mesh.geometry,ind=g.index.array,remove=new Set();
    for(let i=0;i<g.attributes.position.count;i++){
      const p=pos(i);
      if(dist(p,upper[near])<.061||dist(p,lower[near])<.061)remove.add(i);
    }
    const keep=[];
    for(let j=0;j<ind.length;j+=3){
      if(remove.has(ind[j])||remove.has(ind[j+1])||remove.has(ind[j+2]))continue;
      keep.push(ind[j],ind[j+1],ind[j+2]);
    }
    // Two rails, two spans per rail, six sides and two triangles per side.
    if(ind.length-keep.length!==48*3)return -1;
    g.setIndex(keep);
    return near;
  }
  function railing(posts,upper,lower,training,gate,opening) {
    if(upper.length!==2*posts.length-1||lower.length!==upper.length)return;
    const s=posts[0].scale;
    for(let i=0;i<posts.length;i++){
      const {p}=posts[i];
      stats.posts++;
      const ledge=!training&&!gate&&p[1]>28&&p[1]<34.8&&p[2]>6.1;
      if(ledge)granitePier(p,upper[Math.max(0,2*i-1)],upper[Math.min(2*i+1,upper.length-1)],s);
      else rod(copper,lift(p,-.188*s),lift(p,-.133*s),.103*s,.085*s,'metal',8);
      const hasLamp=!training && (gate?i!==1:posts.length>=4 && i%5===1);
      const elbow=p[1]>27.9&&p[1]<34.9&&p[2]>4;
      rod(brass,lift(p,.293*s),lift(p,.324*s),.073*s,.089*s,'metal',16);
      if(hasLamp)
        lamp(lift(p,.426*s),s);
      else if(!training){
        rod(0x926633,lift(p,.421*s),lift(p,.436*s),.060*s,.052*s,'metal',12);
        ball(0xb58542,...lift(p,.46*s),.066*s,.066*s,.066*s,'metal',elbow?26:9);
      }
    }
    for(let i=0;i<upper.length-1;i+=2){
      stats.bays++;
      if(i+1===opening){
        for(const [k,b] of [[i,terraceEnds[0]],[i+2,terraceEnds[1]]]){
          const a=upper[k],p=lower[k],q=lift(b,-.22);
          rod(0x895337,a,b,.055,.051,'wood',20);
          braid(p,lift(mix(p,q,.5),-.031),q,s);
          socket(a,b,s,false);
          socket(p,q,s,true);
        }
        continue;
      }
      const rope=!training && upper[i+1][2]>6.1&&upper[i+1][1]>28&&upper[i+1][1]<34.8;
      for(const k of [i,i+2]){
        if(rope)continue;
        const a=upper[k],b=upper[i+1],L=dist(a,b);
        rod(copper,mix(a,b,.064*s/L),mix(a,b,.146*s/L),.055*s,.048*s,'metal',8);
        rod(brass,mix(a,b,.132*s/L),mix(a,b,.154*s/L),.052*s,.052*s,'metal',8);
      }
      if(training)continue;
      // An open diamond in each bay leaves the scenery visible between rails.
      const top=upper[i+1],bottom=lower[i+1];
      if(rope){
        braid(lower[i],bottom,lower[i+2],s);
        const handle=Array.from({length:13},(_,k)=>strandPath(upper[i],top,upper[i+2],k/12));
        cord(0x895337,handle,.057*s,'wood',22);
        for(const k of [i,i+2]){
          socket(upper[k],top,s,false);
          socket(lower[k],bottom,s,true);
        }
        continue;
      }
      const mid=mix(top,bottom,.5);
      for(const k of [i,i+2]){
        const shoulder=mix(mid,mix(upper[k],lower[k],.5),.39);
        rod(cedar,top,shoulder,.019*s,.019*s,'wood',5);
        rod(cedar,shoulder,bottom,.019*s,.019*s,'wood',5);
        if(dist(upper[k],top)>.7*s)
          rod(0x573620,mix(upper[k],top,.31),mix(lower[k],bottom,.31),.019*s,.019*s,'wood',5);
      }
      rod(brass,top,bottom,.012*s,.012*s,'metal',5);
    }
  }

  function trail(mesh,pos,colors) {
    const main=mesh.name.startsWith('山径'), gate=mesh.name.includes('迎宾石阶');
    const training=mesh.name.includes('金佛山拓展');
    const first=colors.find(r=>r.col===0x22334c&&r.n===96)?.i;
    if(first==null)return;
    // Exported unit: 16 foundation, 20 stone and 30 rolled-edge vertices.
    if(main && first%66===0){
      stats.flights++;
      const course=mesh.geometry.attributes.course;
      for(let j=24;j<first;j+=66){
        if(course){
          for(const [offset,count,stride,h] of [[-8,8,2,.065],[0,12,3,.47]]){
            for(let k=0;k<count;k++){
              const corner=Math.floor(k/stride);
              course.setXYZ(j+offset+k,corner>1?1:0,corner===1||corner===2?1:0,h);
            }
          }
        }
        tread(pos(j),pos(j+3),pos(j+6),pos(j+9));
        masonry(pos(j-16),pos(j-14),pos(j-12),pos(j-10));
        stats.treads++;
      }
    } else if(gate || training){
      // On the entrance stairs two blocks sit on each plinth. At station
      // three the stairs have a single slab and are rotated across the pass.
      const stride=gate?288:192;
      const limit=gate?colors.find(r=>r.col===0x56614d)?.i:first; // skip the newel bases
      for(let j=0;j+stride<=limit;j+=stride){
        for(let i=j+96;i<j+stride;i+=96){
          const [a,b,c,d]=[20,44,68,92].map(k=>pos(i+k));
          if(gate)tread(a,b,d,c,true);else tread(a,c,d,b);
        }
        if(gate)stats.gate++;else stats.training++;
      }
    } else {
      // Only work on perimeter capstones. Keep the activity floor clear.
      for(let j=first-96;j>=0;j-=192){
        const a=pos(j+20),b=pos(j+44),c=pos(j+68),d=pos(j+92);
        if(dist(a,b)>.33||dist(a,c)>.71||Math.abs(a[1]-d[1])>.003)break;
        if(rand()<.53)lichen(mix(a,c,.16+.66*rand()),.033+.026*rand());
      }
    }
    let posts=[], upper=[];
    for(const {col,i,n:count} of colors){
      if(col===0x22334c&&count===96){
        const p=mix(pos(i+8),pos(i+92),.5);
        posts.push({p,scale:(pos(i+92)[1]-pos(i+8)[1])/.78});
      } else if(col===0x6b280e&&posts.length>1)upper=spine(pos,i,count,training?4:6);
      else if(col===0x21100a&&posts.length>1){
        const lower=spine(pos,i,count,training?4:6);
        const opening=main&&!training&&!gate?landing(mesh,pos,upper,lower):-1;
        railing(posts,upper,lower,training,gate,opening);
        posts=[];upper=[];
      }
    }
  }

  // Flat-shaded GLB seams repeat the same coordinates. Count each once so
  // the centreline is not biased toward vertices with more adjacent faces.
  function spine(pos,start,count,sides) {
    const out=[];
    let last=null,p=[0,0,0],n=0;
    for(let i=start;i<start+count;i++){
      const v=pos(i);
      if(last&&dist(v,last)<1e-6)continue;
      last=v;
      for(let k=0;k<3;k++)p[k]+=v[k]/sides;
      if(++n===sides){out.push(p);p=[0,0,0];n=0}
    }
    return out;
  }

  function bridge(pos,colors) {
    const beam=colors.find(r=>r.col===0x481205&&r.n>594);
    if(!beam)return;
    const rail=spine(pos,beam.i,297,9);
    for(const {col,i,n} of colors){
      if(col===0x2e2923&&n%96===0){
        for(let first=i;first<i+n;first+=96){
          const pts=Array.from({length:96},(_,k)=>pos(first+k));
          const lo=[0,1,2].map(d=>Math.min(...pts.map(p=>p[d])));
          const hi=[0,1,2].map(d=>Math.max(...pts.map(p=>p[d])));
          const x=(lo[0]+hi[0])/2,y=hi[1],z=(lo[2]+hi[2])/2;
          box(0xafa699,x,y+.024,z,.62,.093,.553,'stone');
          box(0x766f67,x,y-.067,z,.601,.052,.522,'stone');
          for(let j=0;j<3;j++){
            const w=.55+.024*j;
            box([0x918779,0x79776f,0x666962][j],x,y-.201-.217*j,z,w,.211,w-.055,'stone');
          }
          for(const dy of [.116,.219])ring(0x5d5148,x,y+dy,z,.184,.015,'metal','y',12);
        }
      }
      if(col===0xd86d0a&&n===96){
        const p=mix(pos(i+8),pos(i+92),.5);
        stats.bridge++;
        rod(iron,lift(p,-.092),lift(p,-.042),.102,.107,'metal',8);
        rod(brass,lift(p,-.227),lift(p,-.193),.1,.1,'metal',8);
        for(let k=1;k<rail.length;k++){
          const a=rail[k-1],b=rail[k];
          if(!(a[0]<=p[0]&&b[0]>=p[0]))continue;
          const u=(p[0]-a[0])/(b[0]-a[0]),w=1/dist(a,b);
          for(const side of [-1,1]){
            if(side<0&&k===1 || side>0&&k===rail.length-1)continue;
            rod(brass,mix(a,b,u+.057*w*side),mix(a,b,u+.129*w*side),.076,.068,'metal',9);
          }
          break;
        }
      } else if(col===0xff9f1f&&n===96){
        const [x,y,z]=mix(pos(i+8),pos(i+92),.5);
        for(const dx of [-.083,.083])for(const dz of [-.08,.08])
          box(iron,x+dx,y,z+dz,.018,.208,.018,'wood');
        box(copper,x,y-.026,z,.183,.015,.18,'metal');
        box(0x294050,x,y+.111,z,.222,.023,.22,'metal');
        ball(0xf1ac49,x,y+.159,z,.029,.041,.029,'metal',7);
      }
    }
  }

  function path(pos,n,across) {
    stats.paths++;
    let nextLamp=2.6+rand()*2, side=0;
    for(let j=across;j<n-across;j+=across){
      nextLamp-=dist(pos(j),pos(j-across));
      for(const k of [0,across-1]){
        const p=pos(j+k);
        if(k===side && nextLamp<0 && j<n-across*9){
          // On the two narrow lanes keep the entire lantern plinth
          // outside the paving. Seat it on the terrain at its new centre.
          if(across<11){
            const c=pos(j+(across-1)/2);
            const shoulder=window.creekWalk.atLink(p[0],p[2],.35)?.476:.202;
            const r=shoulder/Math.hypot(p[0]-c[0],p[2]-c[2]);
            const x=p[0]+(p[0]-c[0])*r,z=p[2]+(p[2]-c[2])*r;
            const y=groundAt(x,z,-1);
            if(Math.abs(y-p[1])<.36||shoulder>.3&&Number.isFinite(y)){
              p[0]=x;p[1]=y+.017;p[2]=z;
            }
          }
          rod(0x65716c,lift(p,-.16),lift(p,.15),.142,.101,'stone',7);
          lamp(lift(p,.145),.96);
          nextLamp=5.7+rand()*2.3;side=across-1-side;
        } else if(rand()<.52){
          // Draw from the same seed beyond the bridge even where a
          // stone or tuft would now sit on a step.
          const near=window.creekWalk.atLink(p[0],p[2],.197);
          const r=(.028+rand()*.059)*(across===7?.74:1);
          chip(p,r,pick([0xab9570,0x787762,0x857760,0x999585]),across===7?.328:.58,near);
          if(rand()<.27)sprig(p,.07+.095*rand(),near);
        }
      }
    }
  }

  model.traverse(mesh=>{
    if(!mesh.isMesh || !/^(山径|石台|山门.*迎宾石阶|茶径|步道.*进山|相伴小径|双拱与望柱|棕木栈道|桥面.*栗木板)/.test(mesh.name))return;
    const {position,color}=mesh.geometry.attributes;
    if(!position||!color)return;
    const M=inv.clone().multiply(mesh.matrixWorld), n=position.count;
    const pos=i=>probe.fromBufferAttribute(position,i).applyMatrix4(M).toArray();
    if(/^(茶径|步道|相伴小径)/.test(mesh.name)){
      const across=mesh.name.startsWith('步道')?11:mesh.name.startsWith('茶径')?5:7;
      if(n%across===0)path(pos,n,across);
      return;
    }
    if(mesh.name.startsWith('桥面')){
      for(let j=0;j+128<=n;j+=128){
        stats.boards++;
        const at=sample(pos(j+20),pos(j+44),pos(j+92),pos(j+68));
        stats.friendshipDeck.push(at(.5,.5));
        for(const u of [.19,.81])for(const v of [.113,.887]){
          const p=at(u,v,.004);
          rod(0x554538,lift(p,-.005),lift(p,.009),.017,.016,'metal',7);
        }
        for(let k=0;k<5;k++){
          const u=.12+rand()*.72,v=.07+rand()*.43;
          face(pick([0x77381c,0x8b4824,0xad6738]),at(u,v,.003),
               at(u+.052,v+.06,.003),at(u+.037,.56+rand()*.39,.003),null,'wood');
        }
      }
      return;
    }
    // The GLB encodes posts, rails and fittings with distinct vertex stains.
    // Work on runs of that stain so unrelated station/route meshes stay intact.
    const stain=i=>Math.round(color.getX(i)*255)*65536+
        Math.round(color.getY(i)*255)*256+Math.round(color.getZ(i)*255);
    const colors=[];
    for(let j=0;j<n;){
      const col=stain(j),i=j++;
      while(j<n&&stain(j)===col)j++;
      colors.push({i,col,n:j-i});
    }
    if(mesh.name.startsWith('双拱'))bridge(pos,colors);
    else if(mesh.name.startsWith('棕木栈道')){
      for(const {col,i} of colors){
        if(col!==0xde8316||i<64)continue;
        const p=mix(pos(i-64),pos(i-16),.5);
        stats.deck++;
        for(const h of [-.224,.232])
          rod(brass,lift(p,h-.024),lift(p,h+.018),.068,.058,'metal',8);
      }
    } else trail(mesh,pos,colors);
  });
  // Extend the mountain around the exposed inner cheek of the wind stairs.
  // These ledges lie under the leaning pine, beyond the walking line.
  const cliff=forest.geology.outcrop(model,'山坳 · 风口松根石',4817);
  for(const [x,y,z,w,h,d,yaw,shade] of [
    [6.691,30.929,12.189,.26,.671,.462,-.923,0x827964],
    [6.889,31.137,11.78,.378,.738,.404,-.773,0x94846d],
    [7.119,31.343,11.424,.287,.616,.52,-.817,0xa19682],
    [7.327,31.359,11.134,.406,.718,.43,-.64,0x817360],
    [7.526,31.638,10.806,.437,.562,.576,-.619,0x9f927f],
    [7.823,31.665,10.514,.384,.785,.492,-.516,0x7a7765],
    [7.982,31.931,10.016,.512,.782,.681,-.669,0x978f7b],
    [8.309,31.984,9.554,.425,.938,.473,-.549,0x897d6a],
    [8.456,32.32,8.93,.583,.834,.81,-.43,0x92856e],
    [7.251,31.594,11.855,.174,.194,.26,-.838,0x867761],
    [7.612,31.714,11.573,.182,.197,.273,-.947,0x8a8067],
    [7.826,31.937,11.346,.173,.264,.249,-.695,0x8e816c],
    [8.176,32.043,10.863,.196,.25,.345,-.512,0x8a816c],
    [8.394,32.12,10.46,.21,.37,.385,-.415,0x736b5f],
    [8.624,32.313,10.034,.198,.33,.353,-.396,0x877862]
  ])cliff.block(x,y,z,w,h,d,yaw,.32,.69,-.218,(shade&0xfefefe)*.5+0x393932,.539);
  // Broken stone settles below the smooth treads, where the older slabs
  // meet the inside of the turn. The buried ends overlap the bank.
  for(const [x,y,z,w,h,d,yaw] of [
    [7.159,31.343,12.105,.144,.235,.218,-.917],
    [7.366,31.458,11.982,.153,.232,.21,-.737],
    [7.571,31.559,11.802,.177,.226,.241,-.931],
    [7.841,31.598,11.641,.147,.316,.217,-.693],
    [8.015,31.872,11.354,.187,.224,.286,-.592],
    [8.244,31.926,11.189,.107,.231,.144,-.671],
    [8.385,31.968,10.981,.182,.346,.224,-.521],
    [8.535,32.056,10.728,.17,.298,.238,-.458],
    [8.622,32.228,10.451,.188,.239,.23,-.513],
    [8.781,32.385,10.162,.134,.185,.267,-.412]
  ])cliff.block(x,y,z,w,h,d,yaw,.61,-.64,-.13,0x807968,.53);
  cliff.build();
  seed=870010;
  for(const [x,z,r] of [[6.886,12.07,.207],[7.109,11.953,.166],[7.357,11.933,.135],
      [7.541,11.562,.187],[7.54,11.269,.218],[7.777,11.319,.136],[7.981,10.992,.19],
      [8.15,10.84,.21],[8.089,10.327,.288],[8.337,10.234,.165],[8.565,9.923,.237]]){
    for(let j=0;j<13;j++){
      const a=x+(rand()-.5)*r*1.4,b=z+(rand()-.5)*r*1.2,y=cliff.onRock(a,b);
      if(!Number.isFinite(y)||y<groundAt(a,b,-1))continue;
      const p=[a,y-.016,b];
      if(j%4===0)lichen(p,.029+.041*rand());
      else if(j%3===0)chip(p,.036+.041*rand(),pick([0x857767,0x665d54,0xa9a08e]));
      else sprig(p,r*(.33+.81*rand()));
    }
  }
  // Trailing rock ferns in the cracks beneath the pine.
  function rockFern(p,height,bearing){
    const [x,y,z]=p;
    for(let i=0;i<7;i++){
      const a=bearing+1.74*Math.sin(i*2.384),c=Math.cos(a),s=Math.sin(a);
      const r=height*(.59+.452*rand()),range=.335+.612*rand(),curl=.293+.416*rand();
      const greens=[0x627b30,0x7a8a34,0x8f9735,0x78983b,0x93a644,0xb3bc55];
      const at=(f,u=0,h=0)=>{
        const t=r*f*range*(.476+.524*f);
        return [x+c*t-s*u,y+r*f*(1.232-curl*f)+h,z+s*t+c*u];
      };
      for(let j=0;j<10;j++){
        const f=j*.1,t=.0036-.0022*f;
        face(0x858e33,at(f,-t),at(f,t),at(f+.1,t),at(f+.1,-t));
        if(j<2)continue;
        for(let sign of [-1,1]){
          const reach=sign*(.124+.042*rand())*r*Math.sin(f*3.03);
          const b=f+(sign<0?0:.029),tip=at(b+.09,reach,.016*r);
          const mid=at(b+.04,.62*reach,.04*r);
          face(greens[Math.floor((j-2)*.625)],at(b),tip,mid);
          face(greens[Math.floor((j-2)*.625)+1],at(b+.059),mid,tip);
        }
      }
    }
  }
  seed=50134;
  for(const [x,z,r,a] of [
    [7.096,12.121,.192,.68],[7.315,11.956,.165,.88],[7.537,11.886,.176,1.46],
    [7.314,11.148,.219,1.89],[7.092,11.469,.261,.976],[7.513,11.586,.122,2.29],
    [7.879,11.549,.123,1.99],[8.108,11.218,.216,1.973],[8.337,10.862,.184,1.522],
    [8.486,10.574,.219,1.628],[8.74,10.151,.141,1.404]
  ]){
    const y=cliff.onRock(x,z);
    if(!Number.isFinite(y)||y<groundAt(x,z,-1))continue;
    rockFern([x,y-.014,z],r,a);
    for(let i=0;i<24;i++){
      const u=x+.228*(rand()-.5),v=z+.212*(rand()-.5),h=cliff.onRock(u,v);
      if(!Number.isFinite(h)||Math.abs(h-y)>.091)continue;
      if(i%5===2)sprig([u,h-.009,v],r*(.422+.335*rand()));
      else{
        const spread=.024+.018*rand(),col=pick([0x617631,0x697536,0x48532a,0x76873b]);
        for(let q=0;q<4;q++){
          const dx=(rand()-.5)*spread,dz=(rand()-.5)*spread;
          const top=cliff.onRock(u+dx,v+dz);
          if(Math.abs(top-h)<.021)chip([u+dx,top-.002,v+dz],.007+rand()*.013,col,.39+rand()*.268);
        }
      }
    }
  }
  finish();
  const close=stitch.finish();
  for(const m of close)m.userData.nearDetail=true;
  const detailBounds=new T.Box3();
  for(const m of close)detailBounds.expandByObject(m);
  stats.update=camera=>{
    const active=detailBounds.distanceToPoint(camera.position)<Math.max(22,10*camera.projectionMatrix.elements[5]);
    for(const m of close)m.visible=active;
  };
  return stats;
};
