// All details follow the actual GLB surfaces, including curved treads, sloping
// footbridges and the breaks in the balustrades around the destination platforms.
window.refineTrailCraft = function({model,THREE:T,kit}) {
  const {box,rod,face,finish}=kit(model,'山路 · 石作与木作');
  const inv=model.matrixWorld.clone().invert(), probe=new T.Vector3();
  const stats={flights:0,treads:0,gate:0,training:0,posts:0,bays:0,bridge:0,deck:0,boards:0,paths:0,lamps:0};
  let seed=715;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const mix=(a,b,u)=>[a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1]),a[2]+u*(b[2]-a[2])];
  const lift=(a,h)=>[a[0],a[1]+h,a[2]];
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  const sample=(a,b,c,d)=>(u,v,h=0)=>lift(mix(mix(a,b,v),mix(d,c,v),u),h);
  const brass=0xc99750, copper=0x996633, iron=0x443329, cedar=0x7a4123;

  // Small irregular clumps have their roots embedded below the sampled surface.
  function chip([x,y,z],r,col,high=.6) {
    const peak=[x+r*(rand()-.5)*.65,y+r*high,z+r*(rand()-.5)*.65];
    const start=rand()*6.28;
    let last,first;
    for(let j=0;j<=5;j++){
      const u=start+1.256637*j,w=r*(.72+rand()*.43);
      const p=j===5?first:[x+w*Math.cos(u),y-r*.35,z+w*Math.sin(u)];
      if(j)face(col,last,peak,p,null,'stone');else first=p;
      last=p;
    }
  }
  function sprig([x,y,z],r) {
    for(let i=0;i<5;i++){
      const u=rand()*6.283, a=Math.cos(u), b=Math.sin(u), w=r*.078;
      const h=r*(.45+.65*rand());
      face(pick([0x79924a,0x5b7634,0x9ea345]),[x-w*b,y-.009,z+w*a],
           [x+w*b,y-.009,z-w*a],[x+r*.4*a,y+h,z+r*.4*b]);
    }
  }
  function lichen(p,r) {
    chip(p,r,pick([0x657037,0x778044,0x516333]),.42);
    chip([p[0]+.56*r,p[1],p[2]+.37*r],r*.65,0x8a924b,.47);
    if(rand()<.32)sprig(p,r*1.9);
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
    const edge=gate?0xd4b47a:pick([0xaaa898,0x989d98,0xa89f8d,0x979b90]);
    const seam=gate?0x7e6545:0x464a42;
    const depth=(dist(a,b)+dist(d,c))*.5, width=dist(a,d);
    const f=.032/depth, end=.97;
    // Slightly raised, bevelled front dressed edge with a recessed joint.
    for(const [u,v] of [[.02,.44+rand()*.06],[.53,.98]]){
      const k=f*(1.31+.29*rand());
      face(edge,at(u,f,.002),at(u,k,.008),at(v,k,.008),at(v,f,.002),'stone');
      face(seam,at(u,k,.008),at(u,k+.024,-.002),at(v,k+.024,-.002),at(v,k,.008),'stone');
    }
    if(!gate){
      const u=.32+.34*rand(), w=.012/width, j=u+.014*(rand()-.5);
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
  function railing(posts,upper,lower,training,gate) {
    if(upper.length!==2*posts.length-1||lower.length!==upper.length)return;
    const s=posts[0].scale;
    for(let i=0;i<posts.length;i++){
      const {p}=posts[i];
      stats.posts++;
      rod(copper,lift(p,-.188*s),lift(p,-.133*s),.103*s,.085*s,'metal',8);
      rod(brass,lift(p,.294*s),lift(p,.336*s),.084*s,.111*s,'metal',8);
      if(!training && (gate?i!==1:posts.length>=4 && i%5===1))
        lamp(lift(p,.426*s),s);
    }
    for(let i=0;i<upper.length-1;i+=2){
      stats.bays++;
      for(const k of [i,i+2]){
        const a=upper[k],b=upper[i+1],L=dist(a,b);
        rod(copper,mix(a,b,.064*s/L),mix(a,b,.146*s/L),.055*s,.048*s,'metal',8);
        rod(brass,mix(a,b,.132*s/L),mix(a,b,.154*s/L),.052*s,.052*s,'metal',8);
      }
      if(training)continue;
      // An open diamond in each bay leaves the scenery visible between rails.
      const top=upper[i+1],bottom=lower[i+1];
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
      for(let j=24;j<first;j+=66){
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
        railing(posts,upper,spine(pos,i,count,training?4:6),training,gate);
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
          rod(0x65716c,lift(p,-.16),lift(p,.15),.142,.101,'stone',7);
          lamp(lift(p,.145),.96);
          nextLamp=5.7+rand()*2.3;side=across-1-side;
        } else if(rand()<.52){
          chip(p,.028+rand()*.059,pick([0xab9570,0x787762,0x857760,0x999585]),.58);
          if(rand()<.27)sprig(p,.07+.095*rand());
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
  finish();
  return stats;
};
