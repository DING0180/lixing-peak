// Small groups of grasses, river stones and windfall live on the surveyed
// ground, with independent distributions for water, trail and woodland.
window.addMountainUnderstory = function({THREE:T, forest, groundAt, model, river, anchorGate}){
  const {sin,cos,PI,abs,min,max,hypot}=Math, tau=2*PI;
  const group=new T.Group();
  group.name='山野 · 岸草与林下层';
  model.add(group);
  let seed=939337;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const hue=new T.Color(),pose=new T.Object3D(),v=new T.Vector3();
  const up=new T.Vector3(0,1,0);
  const wind={value:0};
  const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
  const shingle=forest.surface(stone,'shore');
  const foliage=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  foliage.onBeforeCompile=s=>{
    s.uniforms.underWind=wind;
    s.vertexShader='uniform float underWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 origin=instanceMatrix[3].xz;
      float gust=sin(underWind*1.67+dot(origin,vec2(.81,.49)))+.34*cos(underWind*4.1+origin.y);
      transformed.xz+=vec2(.048,.028)*gust*pow(max(0.,position.y),2.);
    `);
  };
  const dry=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  function form(){
    const p=[],c=[],indices=[];
    return {
      point(x,y,z,color,m=1){
        p.push(x,y,z);
        hue.setHex(color);c.push(hue.r*m,hue.g*m,hue.b*m);
        return p.length/3-1;
      },
      tri(a,b,c){indices.push(a,b,c);},
      strip(a){indices.push(a,a+1,a+2,a+2,a+1,a+3);},
      mesh(){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.BufferAttribute(Float32Array.from(p),3));
        g.setAttribute('color',new T.BufferAttribute(Float32Array.from(c),3));
        g.setIndex(indices);g.computeVertexNormals();return g;
      }
    };
  }
  function stoneShape(detail){
    const g=new T.SphereGeometry(1,detail?11:6,detail?7:4);
    const pos=g.attributes.position,shade=[];
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const cut=1+.085*sin(x*5.2-y*6.2)+.062*cos(y*3.7+z*6.4)+.044*sin(x*8.6+z*3);
      const smooth=t=>Math.sign(t)*Math.pow(abs(t),detail?.81:.67);
      pos.setXYZ(i,(smooth(x)+.16*y)*cut,smooth(y)*cut,(smooth(z)+.12*x*y)*cut);
      const value=.47+.51*max(0.,y+.09)+.059*cos(x*4+z*10);
      shade.push(value,value,value);
    }
    g.setAttribute('color',new T.BufferAttribute(Float32Array.from(shade),3));
    g.computeVertexNormals();
    return g;
  }
  function tuft(sedge) {
    const g=form();
    for(let i=0;i<(sedge?13:9);i++){
      const a=tau*rand(),dx=sin(a),dz=cos(a);
      const r=rand()*.26,h=(.47+.54*rand())*(1.04-.74*r);
      const lean=.14+rand()*(sedge?.31:.65),w=(.014+rand()*.027)*(sedge?.83:1);
      const tint=pick(sedge?[0x9ba54b,0x889e42,0xadac56,0xd7be6b]:[0x87973a,0x647c36,0x95a448,0x849344,0xb3ab64]);
      let base;
      for(let j=0;j<4;j++){
        const t=j/3,d=r+t*t*lean,width=w*(1-t*t);
        const y=-.09+h*t-.27*lean*t*t*t;
        const x=d*dx,z=d*dz;
        if(j<3){
          const n=g.point(x-dz*width,y,z+dx*width,tint,.29+.78*t);
          g.point(x+dz*width,y,z-dx*width,tint,.39+.87*t);
          if(j)g.strip(base);
          base=n;
        }else g.tri(base,base+1,g.point(x,y,z,tint,1.34));
      }
    }
    return g.mesh();
  }
  function wildflower(){
    const g=form();
    for(let k=0;k<3;k++){
      const a=tau*k/3+.38,dx=.34*cos(a),dz=.34*sin(a);
      const h=.74+rand()*.42;
      const i=g.point(-.012,-.12,0,0x4a7337);
      g.point(.012,-.12,0,0x4a7337);g.point(dx-.009,h,dz,0x9ca745);g.point(dx+.009,h,dz,0x9ca745);g.strip(i);
      const cx=g.point(dx,h+.025,dz,0xffad1d);
      for(let j=0;j<10;j++){
        const x=sin(j*tau/10),z=cos(j*tau/10),height=h+.03+.05*rand()+.054*z;
        const tint=k===1?0xfff0bd:0xfff9ec;
        const n=g.point(dx+x*.037-z*.017,h,dz+z*.037+x*.017,0xffb62d);
        g.point(dx+x*.037+z*.017,h,dz+z*.037-x*.017,0xffc431);
        g.point(dx+x*.119-z*.041,height,dz+z*.119+x*.041,tint);
        g.point(dx+x*.119+z*.041,height,dz+z*.119-x*.041,tint);
        g.tri(cx,n,n+1);g.strip(n);
        g.tri(n+2,n+3,g.point(dx+x*.159,height-.026,dz+z*.159,tint,.84));
      }
    }
    return g.mesh();
  }
  function windfall() {
    const g=form();
    for(let i=0;i<9;i++){
      const a=rand()*tau,x=sin(a),z=cos(a),ox=rand()*1.9-.9,oz=rand()*1.9-.9;
      const w=.061+rand()*.135,h=.31+rand()*.33;
      const shade=pick([0x906332,0xac7e3e,0x986033,0xe4ae48,0xb48149,0x85762e]);
      const j=g.point(ox,.01,oz,shade,.61);
      g.point(ox+x*h*.4-z*w,.11,oz+z*h*.4+x*w,shade,.88);
      g.point(ox+x*h*.4+z*w,.072,oz+z*h*.4-x*w,shade,1.12);
      g.point(ox+x*h,.02,oz+z*h,shade,.91);g.strip(j);
    }
    return g.mesh();
  }
  const shapes={
    shingle:[stoneShape(false),shingle,'碎砾'],rock:[stoneShape(true),shingle,'水蚀岸岩'],
    grass:[tuft(false),foliage,'草簇'],sedge:[tuft(true),foliage,'莎草'],
    bloom:[wildflower(),foliage,'野雏菊'],litter:[windfall(),dry,'卷边落叶']
  };
  const sites=[];
  function site(x,y,z,r,build){sites.push({x,y,z,r,build,seed:Math.floor(rand()*2147483647)});}
  function drawSite(site){
    seed=site.seed;
    const layer=site.layer=new T.Group(),bins={};
    const place=(key,x,y,z,w,h,d,shade=0xffffff,lean=0,roll=0,align=false)=>{
      const bin=(bins[key] ||= []);
      if(align||key==='grit'||key==='splinter'||key==='straw'){
        const surface=groundAt(x,z,.01);
        if(surface){
          v.set(surface[1],surface[2],surface[3]).normalize();
          pose.quaternion.setFromUnitVectors(up,v);
          pose.rotateY(tau*rand());pose.rotateX(lean*.4);pose.rotateZ(roll*.4);
        }else pose.rotation.set(lean,tau*rand(),roll,'YXZ');
      }else pose.rotation.set(lean,key==='bed'||key==='furl'||key==='chamomile'?0:tau*rand(),roll,'YXZ');
      // Keep the full tilted outline of a dry boulder off the steps.
      // Low submerged shingle may extend under the river-side retaining wall.
      const gap=key==='rock' ? w*1.19 : Math.max(.09,w*.51);
      if(window.creekWalk.occupied(x,z,gap)||forest.inWalk(x,z,gap))return;
      if((h>.21||w>.29)&&window.inCreekReadingBay(x,z,.26,1.02))return;
      pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();
      if((key==='grass'||key==='rose'||key==='bloom')&&hypot(x-10.81,z-38.57)<.69)return;
      bin.push([pose.matrix.clone(),shade]);
    };
    site.build(place);
    for(const [key,items] of Object.entries(bins)){
      const [geo,mat,name]=shapes[key];
      const mesh=new T.InstancedMesh(geo,mat,items.length);
      for(let i=0;i<items.length;i++){
        mesh.setMatrixAt(i,items[i][0]);
        mesh.setColorAt(i,hue.setHex(items[i][1]));
      }
      mesh.name='林下 · '+name;mesh.receiveShadow=true;
      mesh.computeBoundingSphere();layer.add(mesh);
    }
    group.add(layer);site.build=null;
  }
  const rockTones=[0xf6eee4,0xc8beb2,0x85837e,0x98938b,0xc9b68e,0xb0b7b4];
  const herbTones=[0xd4daae,0xd6eeb7,0xf1eeaf,0xc4dc9a,0xdbd294,0xdedec1];
  function pebble(place,x,y,z,r) {
    place(r>.167?'rock':'shingle',x,y-.043*r,z,r,r*(.35+.4*rand()),r*(.46+.46*rand()),
      pick(rockTones),rand()*.56-.28,rand()*.44-.22);
  }
  function patch(place,key,x,y,z,s) {
    place(key,x,y-s*.01,z,s*(.74+rand()*.46),s,s,key==='bloom'?0xfffbef:pick(herbTones),
      rand()*.24-.12,rand()*.25-.125);
  }
  // Sample the actual edges of each cross-section. Broad, dry shoulders get
  // grasses. In the water we keep the open channel clear for fish and ripples.
  const rows=new Map(),positions=river.geometry.attributes.position;
  river.updateMatrixWorld(true);
  for(let i=0;i<positions.count;i++){
    v.fromBufferAttribute(positions,i).applyMatrix4(river.matrixWorld);
    if(v.z< -11 || v.z>67)continue;
    const row=rows.get(v.z)||{left:v.x,right:v.x,z:v.z,y:v.y};
    row.left=min(v.x,row.left);row.right=max(v.x,row.right);
    rows.set(v.z,row);
  }
  const sections=[...rows.values()].filter(e=>e.right-e.left>2);
  const inFootprint=(x,z)=>x>47.6&&x<57.3&&z>3.42&&z<6.41;
  for(let mid=-5;mid<=65;mid+=10) {
    const strip=sections.filter(row=>abs(row.z-mid)<5);
    if(!strip.length)continue;
    const center=strip[Math.floor(strip.length*.5)];
    site(.5*(center.left+center.right),center.y,mid,31,place=>{
      for(const row of strip){
        for(const sign of [-1,1]){
          const aim=sign===1?row.right:row.left;
          for(let j=0;j<10;j++){
            const x=aim+sign*(rand()*2.52-.77),z=row.z+.43*(rand()-.5),y=groundAt(x,z,-1);
            const height=y-row.y;
            if(!Number.isFinite(y)||height<-.33||height>2.19||inFootprint(x,z))continue;
            const k=rand();
            if(height<.21||k<.34){
              const size=.026+.186*rand()**2;
              pebble(place,x,y,z,size);
            } else if(k<.97){
              const s=(.126+.395*rand()**2)*(.81+.37*abs(sin(3*z)));
              patch(place,height<.67?'sedge':'grass',x,y,z,s);
            }else patch(place,'bloom',x,y,z,.155+rand()*.23);
          }
          if(rand()<.22){
            const x=aim+sign*(rand()*1.29-.27),z=row.z,y=groundAt(x,z,-1);
            if(Number.isFinite(y)&&abs(y-row.y)<1.32&&!inFootprint(x,z))pebble(place,x,y,z,.25+rand()*.49);
          }
        }
      }
    });
  }
  // Plant between plaque sight lines. Account for the slope of the memorial
  // trail and leave the tread clear. No gallery state is needed to see it.
  site(53,1.5,56.8,38,place=>{
    for(let i=0;i<1800;i++){
      const x=44.8+rand()*18,z=47.3+rand()*18.6,y=groundAt(x,z,-1);
      const path=abs(z-60.76+.088*(x-47)-.43*sin((x-47)*.78));
      if(!Number.isFinite(y)||y< -2.7||path<.81)continue;
      const tall=.095+rand()**2*.31;
      const k=rand();
      if(k<.14)pebble(place,x,y,z,.032+.27*rand()**3);
      else if(k<.22 && path<3.8)patch(place,'litter',x,y,z,.17+.12*rand());
      else patch(place,k>.966?'bloom':'grass',x,y,z,tall);
    }
  });
  for(const [cx,cy,cz,r] of [[-50,1,26.45,5.1],[11.18,.83,38.67,4.7],[2.26,2.3,37.7,6.4],
    [23.41,2.84,46.8,7.7],[50.8,.897,27.36,3.8],[3.23,30,14.74,3.5],[8.63,32.77,16.42,3.66]]){
    site(cx,cy,cz,24,place=>{
      for(let i=0;i<515;i++){
        const a=rand()*tau,d=r*Math.sqrt(rand()),x=cx+d*sin(a),z=cz+d*cos(a);
        const soil=groundAt(x,z,.037);
        if(!soil||soil[2]<.44||abs(soil[0]-cy)>3.6)continue;
        const y=soil[0],p=rand();
        if(p<.49)pebble(place,x,y,z,.016+rand()**3*.14);
        else if(p<.63&&soil[2]>.87)patch(place,'litter',x,y+.008,z,.139+rand()*.16);
        else patch(place,p>.967?'bloom':'grass',x,y,z,.066+rand()*.169);
      }
    });
  }
  // Finer than the grass clumps on the paths: curved leaves with a raised rib
  // and translucent gold awns along the seed-bearing culms.
  function bentGrass(){
    const f=form();
    function strip(start,d,h,a,w,shade){
      const dx=sin(a),dz=cos(a);
      let previous;
      for(let i=0;i<=13;i++){
        const t=i/13,lean=d*(.13*t+.87*t*t);
        const height=h*t*(1.-.84*d*t);
        const radius=w*(.39+.61*sin(t*2.83))*(1.-t*t)+.00045;
        const x=start[0]+lean*dx,z=start[1]+lean*dz;
        const light=.41+.69*t;
        const p=f.point(x+dz*radius,height,z-dx*radius,shade,light);
        f.point(x,height+.56*radius,z,shade,light*1.44);
        f.point(x-dz*radius,height,z+dx*radius,shade,light*.83);
        if(i)for(let j=0;j<2;j++){
          f.tri(previous+j,p+j,p+j+1);
          f.tri(previous+j,p+j+1,previous+j+1);
        }
        previous=p;
      }
    }
    for(let i=0;i<26;i++){
      const a=i*2.399,dx=.046*sin(a),dz=.046*cos(a);
      strip([dx,dz],.091+rand()*.86,.48+.512*rand(),a,.009+rand()*.016,
        i%5?[0xa6b744,0xb8bc4f,0x8e9c39,0xabc755][i%4]:0xa48050);
    }
    for(let i=0;i<3;i++){
      const a=.58+2.399*i,dx=sin(a),dz=cos(a),h=.87+rand()*.41,run=.19+rand()*.45;
      const pt=(t,across=0,along=0,lift=0)=>[
        dx*(run*t*t+along)+dz*across,h*t-.13*t*t*t+lift,dz*(run*t*t+along)-dx*across];
      for(let j=0;j<22;j++){
        const t=j/22,w=.0066*(1.-.69*t),k=f.point(...pt(t,-w),0xaba34e,.64);
        f.point(...pt(t,w),0xd1c17d);f.point(...pt(t+.046,-w),0xb1ad48,.74);
        f.point(...pt(t+.046,w),0xe5d09c);f.strip(k);
      }
      for(let j=0;j<24;j++){
        const t=.78+j*.009,side=j%2?1:-1,r=side*(.009+rand()*.019);
        const k=f.point(...pt(t),0xa8864e,.86);
        f.point(...pt(t+.023,r,.007,.002),0xdec080);
        f.point(...pt(t+.031,r*.79,.013,.009),0xeed18e,1.18);
        f.point(...pt(t+.059,r*1.36,.026,.012),0xf3dfab,1.21);
        f.tri(k,k+1,k+2);f.tri(k+2,k+1,k+3);
      }
    }
    return f.mesh();
  }
  function shale(style){
    const f=form(),n=style?6:5;
    const pigment=style?0xcfc5b5:0xa89984;
    const rim=[];
    for(let i=0;i<n;i++){
      const a=i*tau/n+.09*rand(),x=cos(a)*(.74+.27*rand()),z=sin(a)*(.79+.27*rand());
      rim.push([x,.42*x+.31*z+.515+.32*rand(),z]);
    }
    for(let i=0;i<n;i++){
      const a=rim[i],b=rim[(i+1)%n],q=.68+.55*rand();
      const low=v=>[.82*v[0]+.24,-.91,.91*v[2]-.13];
      const ix=f.point(...low(a),pigment,.29);
      f.point(...a,pigment,.65*q);f.point(...low(b),pigment,.27);
      f.point(...b,pigment,.81*q);f.strip(ix);
      const k=f.point(.17,.88,.03,pigment,1.14);
      f.point(...b,pigment,q);f.point(...a,pigment,q);f.tri(k,k+1,k+2);
    }
    return f.mesh();
  }
  function pineStraw(){
    const f=form();
    for(let i=0;i<3;i++){
      const a=.14*i;
      const k=f.point(0,0,0,0x614127);
      f.point(0,.013,.018,0x85552e);
      f.point(.496,.052,a,0xbd8d56);f.point(.496,.046,a+.018,0xc38340);
      f.point(1,.003,a*2.42,0xeabe71);f.strip(k);f.tri(k+2,k+3,k+4);
    }
    return f.mesh();
  }
  const scree=new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.DoubleSide});
  const shard=forest.surface(scree,'scree');
  shapes.blades=[bentGrass(),foliage,'石缝茅草与种穗'];
  shapes.splinter=[shale(0),shard,'板岩碎角'];
  shapes.grit=[shale(1),shard,'岩砂'];
  shapes.straw=[pineStraw(),dry,'枯松针'];
  // Low shrubs at the edge of the paving. Leaves have a raised midrib and
  // bend at the tip; each planted group shares one geometry and draw call.
  function groundRose(){
    const f=form();
    for(let j=0;j<15;j++){
      const a=j*2.3999,dx=sin(a),dz=cos(a),reach=.394+rand()*.66,h=.52+.42*rand();
      const tone=[0x557535,0x598948,0x74903c,0x396032,0x88953f][j%5];
      let prev;
      for(let i=0;i<=7;i++){
        const t=i/7,r=reach*t*(.44+.56*t);
        const y=-.093+h*sin(t*1.947)-.38*reach*t**5;
        const width=Math.pow(max(0,sin(t*PI)),.815)*.143;
        const m=.45+.62*t,top=y+width*.328;
        const k=f.point(r*dx+dz*width,y,r*dz-dx*width,tone,m*.8);
        f.point(r*dx,top,r*dz,tone,m*1.31);
        f.point(r*dx-dz*width,y,r*dz+dx*width,tone,m);
        if(i)for(let u=0;u<2;u++){
          f.tri(prev+u,k+u,k+u+1);f.tri(prev+u,k+u+1,prev+u+1);
        }
        prev=k;
      }
    }
    return f.mesh();
  }
  shapes.rose=[groundRose(),foliage,'沿阶阔叶'];
  site(23.31,2,47.44,29,place=>{
    function bed(x,z,r,n){
      for(let i=0;i<n;i++){
        const a=tau*rand(),d=r*Math.sqrt(rand()),px=x+sin(a)*d,pz=z+cos(a)*d;
        const soil=groundAt(px,pz,.028);
        if(!soil||soil[2]<.58)continue;
        const y=soil[0],k=rand();
        if(k<.14)pebble(place,px,y,pz,.03+.149*rand()**2);
        else if(k<.24)patch(place,'rose',px,y,pz,.149+rand()*.197);
        else if(k<.33)patch(place,'bloom',px,y,pz,.163+.174*rand());
        else patch(place,k<.52?'litter':'grass',px,y,pz,.081+rand()*.145);
      }
    }
    for(const [x,z,yaw,scale] of [[20,45.45,.16,1],[26.6,45.8,-.35,.91]]){
      for(const sign of [-1,1]){
        const at=(u,w,r,n)=>bed(x+scale*(sign*u*cos(yaw)+w*sin(yaw)),
          z+scale*(w*cos(yaw)-sign*u*sin(yaw)),r,n);
        at(1.42,2.07,.484,46);at(2.1,1.18,.63,33);at(.947,2.71,.265,15);
      }
    }
    for(const [x,z,r,n] of [[17.68,51.35,.74,36],[21.37,51.17,.69,33],[25.05,51.23,.78,45],
      [29.16,50.76,.98,41],[29.78,48.17,.64,31],[23.67,44.18,.61,39]])bed(x,z,r,n);
  });
  // The hillside beyond the gate dips towards the path. Large joints run
  // roughly north to south, fine spall spills west down the sloping face.
  function fracturedBank(){
    const ledge=forest.geology.outcrop(group,'山坳 · 节理与落石',117);
    const {block}=ledge,save=seed;
    seed=88047;
    for(const [x,z,w,h,d,a,b] of [
      [12.51,35.61,.72,2.37,.79,.21,.13],[12.58,36.35,.83,3.08,.59,-.21,.073],
      [12.22,37.18,.76,3.11,.78,-.13,.147],[12.47,38.11,.87,3.52,.95,.25,.144],
      [12.02,38.32,.59,3.24,.48,-.07,.133],[12.22,39.11,.62,3.16,.94,-.04,.179],
      [12.13,39.73,.82,3.65,.78,-.205,.14],[12.18,40.52,.7,3.28,.67,.29,.214],
      [12.02,41.19,.87,3.03,.78,.21,.19],[11.88,41.85,.66,2.28,.61,-.34,.198],
      [11.62,42.06,.31,1.66,.46,-.52,.173],[11.11,41.94,.43,1.45,.8,.13,.18]
    ]){
      const tall=.5*(h+.51);
      block(x,h-tall,z,w,tall,d,a,-.71,.14,b,pick([0x918479,0x8f8784,0xa3998e,0x8e8a86]));
      const fx=x-w*.78,fz=z+d*.33;
      block(fx,h*.42,fz,.34*w,.553*h,d*.73,a-.19,-.39,-.53,b+.051,0x8d8579,.23);
      for(let j=0;j<5;j++){
        const y=h*(.34+.414*rand()),r=.13+.34*rand();
        block(fx+.31*rand(),y,fz+d*(rand()-.8),1.08*r,r,r*.64,a+.16,-.88,.214,b,0x9f9589);
      }
    }
    for(const [x,z,w,h,d,a,t] of [
      [10.95,36.63,.546,.379,.59,.31,.88],[10.43,36.88,.34,.281,.373,.41,.73],
      [10.96,37.49,.38,.31,.39,-.681,.52],[11.33,37.99,.267,.26,.357,-.459,.56],
      [11.43,38.93,.309,.366,.394,.64,-.92],[9.84,39.61,.523,.458,.456,.413,-1.36],
      [10.31,40.17,.351,.331,.52,.13,.43],[10.92,40.47,.411,.482,.364,.72,.87],
      [10.94,41.59,.53,.42,.37,-.12,.93],[10.13,41.88,.327,.369,.45,-.45,-.86]
    ])block(x,groundAt(x,z,-1)+.094*h,z,w,h,d,a,t,.91,-.09,0x948c81,.32);
    // The two small shoulders and the cleft around the seed head.
    block(11.122,.71,38.496,.135,.23,.194,-.28,-.31,.87,.036,0x988e87,.31);
    block(11.067,.631,38.443,.166,.13,.115,.32,.81,.72,.09,0xbcb5ac,.271);
    block(10.505,.458,38.645,.182,.209,.229,.26,-.88,.72,.22,0x8d877e,.39);
    block(10.559,.48,38.816,.139,.179,.181,.418,-1.17,-1.14,.225,0x8d857b,.56);
    const tones=[0x807a72,0x9d968b,0xb4ae9f,0x99918a,0xaca290,0xc2b9ae];
    for(let j=0;j<124;j++){
      const x=9.88+1.44*rand(),z=36.47+rand()*5.4;
      if(hypot(x-10.81,z-38.57)<.81)continue;
      const w=.045+rand()**2*.174;
      block(x,groundAt(x,z,-1),z,w,w*(.46+rand()*.56),w*(.78+rand()*.54),tau*rand(),1.9*rand()-.95,rand()-.5,.06,pick(tones),.21);
    }
    for(let j=0;j<186;j++){
      const angle=rand()*tau,t=.076+rand()**.69*.322;
      const x=10.81+sin(angle)*t,z=38.57+cos(angle)*t;
      const w=.004+rand()**4*.049;
      block(x,groundAt(x,z,-1)+w*.34,z,w,w*(.39+rand()*.64),w*(.59+.4*rand()),rand()*tau,.8,.42,.013,pick(tones));
    }
    block(11.477,1.04,38.862,.385,1.049,.672,.141,-.68,-.199,.129,0x89847d,.24);
    block(11.284,.742,39.151,.253,.592,.311,-.28,-.55,.22,.29,0x948f86,.33);
    // An oblique fracture runs under the pine. Two short ribs turn
    // towards the viewer, while the lower ends merge with the scree.
    block(10.62,.661,36.642,.159,.436,.355,.38,.86,.28,.066,0x857969,.167);
    block(10.877,.747,36.937,.29,.351,.186,.274,.96,.9,.48,0x9a9081,.21);
    block(10.896,.811,36.137,.284,.243,.178,-.291,.64,-.16,-.21,0x8a796c,.23);
    block(11.293,.808,36.376,.164,.292,.33,.527,.62,.91,.26,0x998874,.23);
    // Collect flakes in the seams under the pine. Sample the solid
    // rock first so loose chips do not form artificial stacks.
    const chips=[];
    for(const [x,z,reach] of [
      [10.776,36.284,.11],[10.731,36.601,.127],[10.845,36.842,.126],
      [11.037,36.767,.084],[11.226,36.616,.116],[11.173,36.191,.092],
      [10.85,40.601,.058],[10.963,40.829,.04]
    ]){
      for(let i=0;i<9;i++){
        const u=x+reach*(rand()+rand()-1),v=z+reach*(rand()+rand()-1);
        const r=reach*(.078+.41*rand()**2),y=ledge.onRock(u,v);
        if(!Number.isFinite(y)||y<.75||y>1.72)continue;
        chips.push([u,y-r*.064,v,r,r*(.28+.31*rand()),r*(.53+.34*rand()),.63+rand()*.88,
          rand()-.5,rand()-.21,.07,pick([0x84745d,0xb2a38b,0x81755f,0x71644b,0x5c543f]),.14]);
      }
    }
    for(const piece of chips)block(...piece);
    // A shattered lower lip, tilted into the gully. Leave the fan
    // of wildflowers beside the edge of the trail uncovered.
    block(9.73,.46,39.629,.203,.347,.35,.28,-.61,.24,.39,0x887d6f,.218);
    block(9.738,.308,39.261,.202,.261,.241,.419,-1.16,-1.21,-.057,0x817569,.251);
    block(9.875,.458,39.332,.153,.278,.278,.28,-.764,-1.38,-.327,0x8e8477,.237);
    block(10.073,.588,39.31,.26,.17,.175,.328,-.21,1.017,.417,0x988c81,.187);
    block(11.265,1.305,38.839,.292,.609,.309,.263,-.66,-.963,.171,0x9c8a76,.197);
    block(11.359,1.07,38.494,.236,.801,.175,-.296,-.39,-.149,.12,0x847464,.211);
    for(const [cx,cz,turn] of [[9.914,39.09,.34],[10.109,39.027,-.65],[9.497,39.472,.24]]){
      for(let j=0;j<21;j++){
        const u=.377*(rand()+rand()-1),v=(rand()-.5)*.234;
        const x=cx+u*cos(turn)-v*sin(turn),z=cz+u*sin(turn)+v*cos(turn);
        const w=.015+rand()**2*.071;
        block(x,groundAt(x,z,-1)+.19*w,z,w,w*(.37+.42*rand()),w*.67,rand()*.96+turn,1.6*rand()-.95,.31,.21,pick(tones),.19);
      }
    }
    const face=ledge.build();
    anchorGate?.(face);
    seed=save;
  }
  fracturedBank();
  // A thin scree bed follows the real triangulated cliff. Its ragged edge
  // falls below the existing surface, avoiding a flat square on the slope.
  function gritBed(cx,cy,cz){
    const f=form(),uv=[],n=46;
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const x=(i/n-.5)*.979,z=(j/n-.5)*.979;
      const d=hypot(x,z)+.045*sin(z*29+x*12)+.022*cos(z*19-x*34);
      const y=groundAt(cx+x,cz+z,-1)-cy +.0041+.00535*rand()-.064*max(0,min(1,(d-.314)/.109));
      const ix=f.point(x,y,z,0xc6c5c3,.72+.248*rand());
      uv.push(x*3.4+y*.93,z*3.27+y*1.34);
      if(i&&j){f.tri(ix-1,ix,ix-n-1);f.tri(ix-1,ix-n-1,ix-n-2);}
    }
    const mat=new T.MeshStandardMaterial({map:forest.maps.gravel,normalMap:forest.maps.gravelN,
      roughness:1,vertexColors:true});
    mat.normalScale.set(.79,.79);
    const g=f.mesh();g.setAttribute('uv',new T.BufferAttribute(Float32Array.from(uv),2));
    return [g,mat,'岩隙砂土'];
  }
  for(const [cx,cz,wide] of [[10.81,38.57,1],[-49.92,27.92,1.63],[11.56,38.18,1.43]]){
    const base=groundAt(cx,cz,-1);
    site(cx,base,cz,11,place=>{
      if(wide===1){
        shapes.bed=gritBed(cx,base,cz);
        place('bed',cx,base,cz,1,1,1);
      }
      for(let j=0;j<809;j++){
        const a=tau*rand(),d=rand()**.75*wide,x=cx+sin(a)*d,z=cz+cos(a)*d;
        const soil=groundAt(x,z,.014);
        if(!soil||soil[2]<.35)continue;
        const y=soil[0],r=.004+rand()**3*.039,k=rand();
        if(k<.072&&soil[2]>.77)place('straw',x,y+.002,z,.062+.14*rand(),.088,.126,0xe8ccae);
        else if(k<.117 && d>.42)patch(place,'blades',x,y-.01,z,.087+.151*rand());
        else place(k<.77?'splinter':'grit',x,y-.06*r,z,r,r*(.25+rand()*.67),r*(.5+.28*rand()),
          pick(rockTones),rand()*.7-.36,rand()*.56-.28);
      }
      patch(place,'blades',cx,base-.012,cz,.282);
      patch(place,'blades',cx-.042,groundAt(cx-.042,cz,-1)-.011,cz,.148);
      for(let i=0;i<195;i++){
        const a=tau*rand(),r=.094+rand()**.74*.337;
        const x=cx+r*sin(a),z=cz+r*cos(a),y=groundAt(x,z,-1);
        const w=.003+.013*rand();
        place('grit',x,y-.058*w,z,w,w*.69,w*.83,pick(rockTones),rand()*.45-.26,rand()*.42-.19);
      }
    });
  }
  // A fern uncurls in the shelter of the two boulders. Each pair of pinnae
  // follows the curvature of the rachis all the way into the young tip.
  function fiddlehead(){
    const f=form(),steps=76,sides=8;
    for(let j=0;j<=steps;j++){
      const t=j/steps,q=max(0,(t-.62)/.38);
      const angle=2.53*PI*q,r=.243-.16*q;
      const x=t<.62?.112*sin(t*5.07):-.243+r*cos(angle);
      const y=t<.62?t*1.233:.765+r*sin(angle);
      for(let k=0;k<sides;k++){
        const a=tau*k/sides,w=.024*(1-.39*t);
        const u=w*cos(a)*cos(angle),v=w*cos(a)*sin(angle);
        const i=f.point(x+u,y+v,w*sin(a),k<3?0xacc44a:0x759532,.58+t*.53);
        const n=k===sides-1?i-k:i+1;
        if(j){f.tri(i-sides,i,n);f.tri(i-sides,n,n-sides);}
      }
      if(j<8||j>=59)continue;
      for(const sign of [-1,1]){
        const len=.082-.076*q;
        const leaf=(d,l,z)=>f.point(x+l*cos(angle)-d*sin(angle),y+d*cos(angle)+l*sin(angle),sign*z,sign>0?0x9cad42:0x708531,.94);
        const a=leaf(0,0,0);
        leaf(len*.31,.044,.73*len);leaf(.61*len,-.026,.614*len);
        leaf(len*.94,.018,.87*len);leaf(len,.026,len);
        f.strip(a);f.tri(a+2,a+3,a+4);
      }
    }
    return f.mesh();
  }
  shapes.furl=[fiddlehead(),foliage,'蕨叶 · 卷芽'];
  function oxeye(){
    const f=form(),point=(t,a,r)=>[.093*t*t+r*cos(a),t-.112*t*t,r*sin(a)];
    for(let j=0;j<=9;j++)for(let k=0;k<6;k++){
      const i=f.point(...point(j/9,k*PI/3,.009),k<3?0x75923c:0x587233);
      const b=k<5?i+1:i-5;
      if(j){f.tri(i,b,i-6);f.tri(i-6,b-6,b);}
    }
    // The flower turns slightly towards the stream, each petal dipped
    // along its midrib. Its disc is a spiral of separate ochre florets.
    const at=(x,y,z)=>[.093+x,.888+.72*y+.694*z,.72*z-.694*y];
    for(let j=0;j<18;j++){
      const a=tau*j/18,h=.096+.028*rand(),w=.01+.006*rand();
      const tone=j%3?0xfffbec:0xf4e5c1;
      let p;
      for(let i=0;i<=6;i++){
        const t=i/6,l=h*(.24+.76*t),q=w*Math.pow(max(0,sin(t*2.99)),.56);
        const v=.017*sin(t*2.61)-(.012+.005*cos(j))*t*t;
        const k=f.point(...at(l*cos(a)-q*sin(a),v,l*sin(a)+q*cos(a)),tone,.79+.28*t);
        f.point(...at(l*cos(a),v-.002,l*sin(a)),tone,.877+.34*t);
        f.point(...at(l*cos(a)+q*sin(a),v,l*sin(a)-q*cos(a)),tone,.77+.21*t);
        if(i)for(let u=0;u<2;u++){
          f.tri(p+u,k+u,k+u+1);f.tri(p+u,k+u+1,p+u+1);
        }
        p=k;
      }
    }
    for(let i=0;i<64;i++){
      const a=i*2.3999,r=.036*Math.sqrt(i/64),s=.0058;
      const x=r*cos(a),y=.028*Math.sqrt(1-i/64),z=r*sin(a);
      const k=f.point(...at(x,y+.005,z),i%3?0xf5bd23:0xf89c16);
      for(let j=0;j<5;j++){
        const p=tau*j/5;
        f.point(...at(x+s*cos(p),y-.012,z+s*sin(p)),0xd97c1c);
        f.tri(k,k+j+1,k+1+(j+1)%5);
      }
    }
    return f.mesh();
  }
  shapes.chamomile=[oxeye(),foliage,'野菊 · 花瓣与花心'];
  function bankGarden(place){
    for(const [cx,cz,d,n] of [
      [10.19,36.78,.75,120],[10.57,37.58,.69,114],[11.02,38.22,.37,67],
      [10.7,39.27,.51,86],[10.26,40.32,.67,78],[9.53,39.65,.63,95],[9.74,38.43,.57,65],
      [10.81,41.8,.97,97],[9.17,39.58,.91,92],[11.47,36.72,.95,81]
    ]){
      for(let j=0;j<n;j++){
        const a=rand()*tau,r=d*Math.sqrt(rand()),x=cx+cos(a)*r,z=cz+sin(a)*r;
        if(hypot(x-10.81,z-38.57)<.652)continue;
        const y=groundAt(x,z,-1),k=rand();
        if(!Number.isFinite(y))continue;
        if(k<.32){
          const w=.022+rand()**2*.092;
          place('splinter',x,y+.011,z,w,w*(.36+.39*rand()),w*.77,pick(rockTones));
        }else if(k<.38)patch(place,'bloom',x,y,z,.145+rand()*.108);
        else if(k<.421)patch(place,'rose',x,y,z,.136+rand()*.124);
        else if(k<.44)patch(place,'blades',x,y,z,.156+.213*rand());
        else patch(place,'grass',x,y,z,.105+rand()*.225);
      }
    }
    for(const [x,z,h] of [[10.557,38.97,.317],[10.458,39.024,.274],[10.524,39.096,.264],
      [10.22,37.429,.243],[10.35,37.582,.229],[10.167,37.402,.289],[10.31,37.51,.192]]){
      place('chamomile',x,groundAt(x,z,-1),z,h,h,h,0xfffdec,.039,.033);
    }
    for(const [x,z,h] of [[10.755,38.524,.123],[10.71,38.594,.077]]){
      const y=groundAt(x,z,-1);
      place('furl',x,y-.003,z,h,h,h,0xfff8c8,-.11,.074);
    }
    for(let j=0;j<707;j++){
      const x=10.562+rand()*.491,z=38.246+rand()*.454;
      const y=groundAt(x,z,-1),r=.005+rand()**3*.026;
      if(j%16===0)place('straw',x,y+.006,z,.079+rand()*.087,.086,.115,0xdbb596);
      else place('splinter',x,y+.005,z,r,r*(.41+rand()*.57),r*.81,pick(rockTones),rand()*.56-.25,rand()*.48-.23);
    }
  }
  site(10.65,1.4,38.85,19,bankGarden);
  // In the forest the wind leaves windrows of pine needles near buttress
  // roots. Sparse sunlit patches alternate with larger stones under the canopy.
  site(-48.81,1.2,24.73,22,place=>{
    for(let i=0;i<1860;i++){
      const a=rand()*tau,d=rand()**.67*8.67,x=-49.56+d*cos(a),z=26.9+d*sin(a);
      const y=groundAt(x,z,-1),light=.5+.25*sin(x*2.7-z)+.25*cos(z*3.6);
      if(!Number.isFinite(y))continue;
      const k=rand();
      if(k<.215){
        const w=.021+rand()**2*.182;
        place('splinter',x,y-.08*w,z,w,w*.77,w*.94,pick(rockTones));
      }else if(k<.426&&d<4.7)place('straw',x,y+.005,z,.09+.13*rand(),.107,.149,0xc49451);
      else if(k<.49&&light>.56)patch(place,'rose',x,y,z,.081+.189*rand());
      else if(k<.56)patch(place,'litter',x,y+.003,z,.086+.111*rand());
      else if(light>.23)patch(place,'grass',x,y,z,.065+rand()*.18);
    }
    seed=52985;
    for(const [cx,cz,n] of [[-49.68,28.28,183],[-50.46,27.78,129],[-50.98,27.03,89]]){
      for(let j=0;j<n;j++){
        const t=2*rand()-1,x=cx+.53*t,z=cz+.115*(rand()+rand()-1)+.092*sin(4*t);
        const y=groundAt(x,z,-1),w=.053+.091*rand();
        place('straw',x,y+.005,z,w,w,w,pick([0xddac73,0xe8cda5,0xefdbc2]));
      }
    }
  });
  // Set leaf litter against the foot of the cut. Sample each individual
  // chip against the sloping earth. Keep the doorway and slab edges clear.
  site(56.9,-1.37,-2.59,13,place=>{
    const walk=window.creekWalk;
    for(const [at,length,count] of [[-5.08,.76,52],[-3.79,.84,83],[-2.477,.49,33],[-1.42,.58,55],[-.27,.605,46],[.942,.462,34]]){
      for(let i=0;i<count;i++){
        const z=at+(rand()+rand()-1)*length,gap=.158+.655*rand()**1.5;
        const [x,deck,v]=walk.point(1,z,walk.width(1,z)+gap);
        const y=groundAt(x,v,-1);
        if(!Number.isFinite(y)||y>deck+.54||y<deck-.36||x>57.59||v>1.389)continue;
        const s=.025+rand()**2*.088;
        if(i%5===1&&gap>.287)place('litter',x,y+.004,v,.108,.129,.113,0xdab577,0,0,true);
        else if(i%6===2&&gap>.241)patch(place,'rose',x,y-.014,v,.102+.109*rand());
        else place('grit',x,y-s*.097,v,s,s*(.67+.43*rand()),s*(.86+.36*rand()),pick([0xa59273,0x9f9d93,0x7d7968,0xd0b995,0xb9b4a4]),.19*rand(),.41*rand());
      }
    }
  });
  return (camera,time)=>{
    wind.value=time;
    for(const site of sites){
      const near=hypot(camera.position.x-site.x,camera.position.y-site.y,camera.position.z-site.z)<site.r;
      if(near&&!site.layer)drawSite(site);
      if(site.layer)site.layer.visible=near;
    }
  };
};
