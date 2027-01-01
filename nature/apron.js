// The sunlit folds below the front gate. Keep both paths, the squirrel stops
// and the clear lines of sight into the courtyard open.
window.plantLowerMeadow = function({model, THREE:T, kit, groundAt, forest}) {
  const {sin,cos,sqrt,min,max,PI}=Math, tau=2*PI;
  let seed=771231;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const layer=new T.Group();
  layer.name='山门外 · 向阳草坡';
  model.add(layer);
  const pose=new T.Object3D(), tint=new T.Color(), p=new T.Vector3();

  // Break up the rectangular bands of soil on the lip of the hill. The
  // meadow shader already owns the gravel, soil and root-shadow samples.
  function softenSoil(material){
    const finish=material.onBeforeCompile;
    const key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-apron';
    material.onBeforeCompile=function(program,renderer){
      finish.call(this,program,renderer);
      const anchor='diffuseColor.rgb=valleyGround(diffuseColor.rgb,fieldPos,nField,contact,litter,shingle);';
      program.fragmentShader=program.fragmentShader.replace(anchor,anchor+`
        vec2 patchPos=fieldPos.xz-vec2(7.,51.);
        float bank=(1.-smoothstep(.51,1.,length(patchPos*vec2(.044,.087))))*smoothstep(.55,.85,nField.y);
        bank*=1.-smoothstep(15.,18.,fieldPos.x)*(1.-smoothstep(49.,53.,fieldPos.z));
        // The companion path leaves the tea slope at the wooden camp
        // fence, then turns downhill to Friendship Bridge. Keep bare cliffs.
        vec2 bend=fieldPos.xz-vec2(28.4,54.85);
        float grove=1.-smoothstep(.67,1.12,length(vec2(bend.x*.107,(bend.y-.285*bend.x)*.147)));
        bank=max(bank,grove*smoothstep(.33,.69,nField.y));
        if(bank>.001){
          vec2 run=mat2(.79,.613,-.613,.79)*patchPos;
          vec3 chips=texture2D(shingle,run*2.83+fieldPos.y*.5).rgb;
          vec3 blades=texture2D(litter,run*2.31-fieldPos.y*.24).rgb;
          float gritValue=dot(chips,vec3(.3,.53,.17));
          float ripple=sin(run.x*3.83+run.y*1.3+7.*blades.g)*.046;
          float growth=smoothstep(.061,.224,duff.g*.65+soil.g*.64+chips.g*.28+ripple);
          vec3 grass=mix(vec3(.119,.086,.035),vec3(.143,.19,.057),growth);
          float grit=clamp(.29+2.47*gritValue+2.83*blades.g+.93*duff.g,.38,1.73);
          if(grove>.001){
            grass=mix(grass,mix(vec3(.112,.069,.034),vec3(.091,.137,.037),growth),grove);
            vec3 scree=texture2D(shingle,mat2(1.21,.86,-.86,1.21)*run+fieldPos.y*.618).rgb;
            vec3 rug=texture2D(litter,run*.674+fieldPos.y*.109).rgb;
            float moss=smoothstep(.03,.198,rug.g+.31*chips.r);
            grass=mix(grass,mix(vec3(.078,.055,.031),vec3(.153,.165,.056),moss)*clamp(.293+2.171*scree.r+3.07*rug.g,.51,1.51),.648*grove);
          }
          grass*=grit*mix(.3,.99,contact);
          diffuseColor.rgb=mix(diffuseColor.rgb,grass,.93*bank);
        }`);
    };
  }
  const earth=new Set();
  model.traverse(o=>{
    if(o.isMesh && /^山麓.*连续地表/.test(o.name) && /草甸/.test(o.material.name))earth.add(o.material);
  });
  earth.forEach(softenSoil);

  // The original approach crosses the surveyed tea lane on a steep bank.
  // Where a paver sinks below its terrain triangle, seat it just proud of
  // ground level. Keep the rolled outside edge of the main path buried.
  const courses=kit(layer,'茶径 · 叠石坡道');
  const stoneFace=(colour,a,b,c,d)=>courses.face(colour,a,b,c,d,'stone');
  // Fold the earth over the verge of both approaches. Close the east
  // end where it joins the small level clearing under the pine.
  const laneEdges=[],litter=[];
  function edgeStone(v,axis,prev,rolled){
    const dx=v[0]-axis.x,dz=v[2]-axis.z;
    const warp=sin(35*v[0]+18*v[2]);
    const scale=(rolled?.067+.014*warp:.094+.024*warp)/Math.hypot(dx,dz);
    const m=[v[0]+scale*dx,v[1]-(rolled?.041:.045),v[2]+scale*dz];
    const base=groundAt(m[0],m[2],-1);
    if(!Number.isFinite(base))return;
    const foot=[m[0],min(v[1]-(rolled?.184:.15),base-(rolled?.073:.1)),m[2]];
    if(prev){
      stoneFace(rolled?0x897357:0x958764,prev.v,prev.m,m,v);
      stoneFace(rolled?0x72604a:0x787057,prev.m,prev.foot,foot,m);
    }
    if(rolled)laneEdges.push([v,dx,dz]);
    return {v,m,foot};
  }
  function seatLane(o,width){
    const pos=o.geometry.attributes.position;
    const inv=o.matrixWorld.clone().invert(), main=width===11, tea=width===5, rows=[];
    if(pos.count%width || (tea&&pos.count<=97*width))return;
    for(let i=0;i<pos.count;i++){
      const q=p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
      const col=i%width, rim=min(col,width-1-col);
      if(tea&&!col)rows.push([]);
      if(width===7){
        const y=window.creekWalk.linkBed(q.x,q.y,q.z,true);
        if(y<q.y){
          const local=q.clone().setY(y).applyMatrix4(inv);
          pos.setXYZ(i,local.x,local.y,local.z);q.y=y;
        }
      }
      if(!main||rim>0){
        // The outer approach continues beyond z=68. The exact soil survey
        // excludes the paths themselves, including the overlying tea steps.
        const terrain=groundAt(q.x,q.z,-1,main);
        // Clear the high point between adjacent vertices on steep folds.
        // Sink only the outside lip of each lane into its shoulder.
        let clearance=rim===0?-.014:.045;
        if(main)clearance=q.z>56.6?(rim===1?.03:.048):(rim===1?.014:.028);
        if(tea)clearance=(rim===0?.017:.032)+(q.x>.31&&q.x<1.94?.013:0);
        if(q.y<terrain+clearance && q.y>terrain-.26){
          const local=q.clone().setY(terrain+clearance).applyMatrix4(inv);
          pos.setXYZ(i,local.x,local.y,local.z);
          q.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
        }
      }
      if(tea)rows[rows.length-1].push(q.toArray());
    }
    pos.needsUpdate=true;
    o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();
    // Fold the earth back under the lip where the two high paths
    // meet the bridge stairs. Follow the full turn, including the
    // outside shoulder where the old cut left a thin overhang.
    const camp=width===7&&/营地/.test(o.name);
    const steps=window.creekWalk.campSteps;
    if(width===7)for(const col of [0,6]){
      let prev;
      for(let j=col;j<pos.count;j+=7){
        const v=p.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld).toArray();
        const rolled=camp?j>=7*6&&j<7*116:v[0]>50.39;
        if(!rolled&&!window.creekWalk.atLink(v[0],v[2],1.04)){prev=null;continue;}
        const axis=p.fromBufferAttribute(pos,j+3-col).applyMatrix4(o.matrixWorld);
        prev=edgeStone(v,axis,prev,rolled);
      }
    }
    if(width===7){
      let prev;
      if(!camp)for(let j=pos.count-7;j<pos.count;j++){
        const v=p.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld).toArray();
        const axis=p.fromBufferAttribute(pos,j-7).applyMatrix4(o.matrixWorld);
        prev=edgeStone(v,axis,prev,true);
      }
      // Sample the installed lane at its middle vertex in each row.
      // Use the tread elevation through the camp switchback.
      const line=[];
      for(let i=3;i<pos.count;i+=7){
        const v=p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
        const j=(i-3)/7;
        if(camp?v.z>59.91:v.x<49.96)continue;
        if(camp&&j>=steps.top&&j<=steps.top+(steps.count+1)*steps.run){
          const k=min(steps.count,Math.floor((j-steps.top)/steps.run));
          v.y=steps.height+.035-k*steps.rise;
        }
        line.push(v.toArray());
      }
      window.creekWalk[camp?'campLine':'groveLine']=line;
      const c=o.geometry.attributes.color;
      // Plane of each path triangle, including both outer folds. Leaf
      // and pebble bases should touch the soil on the downhill side too.
      const ix=o.geometry.index.array;
      const at=i=>p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).clone();
      for(let i=0;i<ix.length;i+=3){
        const a=at(ix[i]);
        const row=Math.floor(ix[i]/7);
        if(camp?(row<5||row>=steps.top&&row<=steps.top+steps.run*(steps.count+1)||row>114):a.x<50.48)continue;
        const b=at(ix[i+1]),d=at(ix[i+2]),v=a.clone().add(b).add(d).multiplyScalar(1/3);
        const n=b.sub(a).cross(d.sub(a)).normalize();
        if(n.y<0)n.negate();
        const side=Math.abs(3-(ix[i]%7+ix[i+1]%7+ix[i+2]%7)/3);
        if(n.y>.47)litter.push([v,n,side]);
      }
      for(let i=0;c&&i<pos.count;i++){
        const j=i%7,d=Math.abs(j-3)/3;
        const v=.84-.37*d*d+.062*sin(.87*i+4*j);
        c.setXYZ(i,c.getX(i)*v,c.getY(i)*v*.934,c.getZ(i)*v*.891);
      }
      if(c)c.needsUpdate=true;
    }
    if(camp){
      // Seven level risers on the turn. The last slab continues at
      // the foot of the stairs where the path heads back to the bridge.
      const treads=[];
      for(let k=steps.count+1;k>=0;k--){
        const i=steps.top+k*steps.run,y=steps.height-steps.rise*min(k,steps.count);
        const points=[];
        for(let j=6;j>=0;j--){
          p.fromBufferAttribute(pos,i*7+j).applyMatrix4(o.matrixWorld);
          points.push([p.x,y,p.z]);
        }
        treads.push(points);
      }
      laySteps(treads);
    }
    if(!tea)return;
    // Across the west bank the two rims differ by almost a metre in
    // elevation. Intersect each strip with a level contour, so that the
    // stone treads stay horizontal while their ends turn with the hill.
    function flight(lo,hi,base,end,n){
      const cut=h=>{
        const points=[];
        for(let j=0;j<width;j++){
          for(let i=lo;i<hi;i++){
            const a=rows[i][j],b=rows[i+1][j];
            if(a[1]>h||b[1]<=h)continue;
            const t=(h-a[1])/(b[1]-a[1]);
            points.push([a[0]+t*(b[0]-a[0]),h,a[2]+t*(b[2]-a[2])]);
            break;
          }
        }
        return points;
      };
      const treads=Array.from({length:n+1},(_,i)=>cut(base+i*(end-base)/n));
      if(treads.some(row=>row.length!==width))return;
      laySteps(treads);
    }
    function laySteps(treads){
      const n=treads.length-1;
      const shades=camp?[0xa9a38d,0xb6ab92,0xa8a594,0xbcb299,0xb2a88e,0xb8ab93,0xb6af99,0xa59c8b]:
        [0xbcaa91,0xb9a98f,0xc5b69d,0xb5a58c,0xc0b098];
      for(let k=0;k<n;k++){
        const a=treads[k],b=treads[k+1],y=b[0][1]+.035;
        const mid=(width-1)/2;
        const angle=camp?Math.atan2(b[mid][2]-a[mid][2],b[mid][0]-a[mid][0]):0;
        const dx=cos(angle),dz=sin(angle);
        const sill=a.map(([x,h,z])=>[x-.003*dx,h-.054,z-.003*dz]);
        const nose=a.map(([x,h,z])=>[x-.003*dx,y-.015,z-.003*dz]);
        const front=a.map(([x,h,z])=>[x+.012*dx,y,z+.012*dz]);
        const back=b.map(([x,h,z])=>[x+.007*dx,y,z+.007*dz]);
        const endCap=k===n-1?b.map(([x,h,z])=>[x+.007*dx,h-.13,z+.007*dz]):null;
        for(let j=0;j<width-1;j++){
          stoneFace(camp?0x827968:0x968571,sill[j],nose[j],nose[j+1],sill[j+1]);
          stoneFace(camp?0xbfb69c:0xcfc2a7,nose[j],front[j],front[j+1],nose[j+1]);
          stoneFace(shades[k%shades.length],front[j],back[j],back[j+1],front[j+1]);
          if(endCap)stoneFace(0x988874,back[j],endCap[j],endCap[j+1],back[j+1]);
        }
        for(const j of [0,width-1]){
          const w=j===0 ? .072 : -.072;
          const u=front[j],v=back[j];
          const outer=(p,y)=>[p[0]-w*dz,y,p[2]+w*dx];
          const t=y+(camp?.003:.012), bottom=min(a[j][1]-.22,y-.36);
          const s=outer(u,t),r=outer(v,t),f=outer(u,bottom),e=outer(v,bottom);
          stoneFace(0xb3a892,u,v,r,s);
          stoneFace(0x8d8476,s,r,e,f);
          stoneFace(0x837767,s,f,sill[j],u);
          if(endCap)stoneFace(0x837767,r,v,endCap[j],e);
        }
      }
    }
    flight(4,43,-.537,1.545,12);
    flight(68,97,1.65,2.845,7);
  }
  model.traverse(o=>{
    if(!o.isMesh)return;
    if(/^茶径.*通往山门/.test(o.name))seatLane(o,5);
    else if(/^步道.*进山/.test(o.name))seatLane(o,11);
    else if(/^相伴小径/.test(o.name))seatLane(o,7);
  });
  for(const path of courses.finish()){
    path.name='茶径 · 叠石坡道';
    path.userData.nearDetail=true;
  }

  // The tea path climbs laterally across the slope. Survey both rims in
  // narrow columns, before the pavers and gravel are merged for rendering.
  const edges=new Map();
  model.traverse(o=>{
    if(!o.isMesh||!/^茶径/.test(o.name))return;
    const pos=o.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
      const col=Math.floor(p.x*5);
      for(let k=col-1;k<=col+1;k++){
        const extent=edges.get(k)||[Infinity,-Infinity];
        extent[0]=min(extent[0],p.z);extent[1]=max(extent[1],p.z);
        edges.set(k,extent);
      }
    }
  });
  function ground(x,z,r){
    if(z<40||z>62||x>26||x< -12||(x>16.1&&z<51.3)||(x>13.8&&z<45.7))return;
    if((x-.4)**2+(z-48.8)**2<(1.25+r)**2||
       (x-14.35)**2+(z-41.65)**2<(1.65+r)**2||
       (x+8.9)**2+(z-43.36)**2<(1.42+r)**2||
       (x-10.81)**2+(z-38.54)**2<(2.18+r)**2)return;
    const edge=edges.get(Math.floor(x*5));
    if(edge && z>=edge[0]-r && z<=edge[1]+r)return;
    const soil=groundAt(x,z,.17+r);
    if(!soil || soil[2]<.66 || soil[0]< -1.11||soil[0]>3.58)return;
    return soil;
  }

  // Curved blades, stems and split rock all use indexed, vertex-coloured
  // geometry. The only maps are the same rock samples as the hillside.
  function batch(){
    const xyz=[],rgb=[],idx=[];
    return {
      point(x,y,z,c,v=1){
        tint.setHex(c);
        xyz.push(x,y,z);rgb.push(tint.r*v,tint.g*v,tint.b*v);
        return xyz.length/3-1;
      },
      face(...indices){idx.push(...indices)},
      geometry(){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.BufferAttribute(new Float32Array(xyz),3));
        g.setAttribute('color',new T.BufferAttribute(new Float32Array(rgb),3));
        g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
        return g;
      }
    };
  }
  const green=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const rock=forest.surface(new T.MeshStandardMaterial({roughness:.95,vertexColors:true}),'scree');
  function attach(mesh,name){
    mesh.name='前坡 · '+name;
    mesh.userData.nearDetail=true;
    mesh.receiveShadow=true;
    // Decorative leaf tips cannot become a zoom pivot or absorb treasure taps.
    mesh.raycast=()=>{};
    layer.add(mesh);
  }
  let herbs=batch(),granite=batch();
  const grass=batch(),clumps=[],slabs=[];
  const stonePalette=[0xafa997,0xada799,0x9d9a8d,0xb9b3a6,0x98988e,0xb7b5a8];
  function slab(x,z,r,rot,aspect,height,g=ground(x,z,r*1.09)){
    if(!g || (x-2.92)**2+(z-44.7)**2<(1.7+r)**2)return;
    const y=g[0],c=pick(stonePalette),n=r>.19?8:5;
    const ux=cos(rot), uz=sin(rot), tilt=rand()*.22-.12;
    const ridge=granite.point(x-.19*r*ux,y+r*height,z-.19*r*uz,c,1.12);
    for(let j=0;j<n;j++){
      const a=-tau*(j+.24*rand())/n;
      const dx=r*cos(a)*(.83+.25*rand()),dz=r*sin(a)*aspect*(.78+.33*rand());
      const sx=dx*ux-dz*uz,sz=dx*uz+dz*ux;
      const face=.57+.29*rand(), h=y+r*height*(.59+.25*rand())+dx*tilt;
      const foot=y-(sx*g[1]+sz*g[3])/g[2];
      granite.point(x+sx*face-.15*r*ux,h,z+sz*face-.15*r*uz,c,.89+.25*rand());
      granite.point(x+sx,y+r*height*(.06+.17*rand())+.09*dx,z+sz,c,.62+.18*rand());
      granite.point(x+sx*1.04,min(foot-.23*r,y-.38*r),z+sz*1.04,c,.32);
      const k=ridge+1+j*3,l=ridge+1+((j+1)%n)*3;
      granite.face(ridge,k,l,k,k+1,l,l,k+1,l+1,k+1,k+2,l+1,l+1,k+2,l+2);
    }
    if(r>.16){
      slabs.push([x,z,ux,uz,r,aspect]);
      forest.shade(x,z,r*1.13,.62);
    }
  }
  // Broad broken ledges on the downhill fold and smaller, related fragments.
  for(const [x,z,r,a] of [
    [-7.6,45.3,.63,.4],[-4.9,41.7,.51,.16],[-2.96,48.7,.37,-.56],
    [5.04,44.3,.43,.38],[5.57,47.94,.48,-.28],[9.45,45.2,.43,.5],
    [2.8,53.1,.74,-.59],[5.9,55.1,.51,-.35],[8.95,53.4,.75,.39],
    [13.86,51.4,.49,-.37],[16.82,55.4,.67,-.47],[21.67,54.8,.47,-.2],
    [10.9,58.1,.57,-.22],[-4.56,55.1,.5,.35]
  ]){
    slab(x,z,r,a,.58,.64);
    for(let i=0;i<13;i++){
      const s=r*(i<2?.38+rand()*.28:.055+.265*rand()**2);
      const u=(i%2?-1:1)*r*(.64+rand()*1.8), v=r*(rand()-.28)*(i<2?1:2);
      slab(x+u*cos(a)-v*sin(a),z+u*sin(a)+v*cos(a),s,a+rand()*.56-.28,.48+.38*rand(),.34+.43*rand());
    }
  }
  function blade(b,x,y,z,a,h,lean,w,c,bend) {
    const dx=sin(a),dz=cos(a);
    const i=b.point(x-w*.59*dz,y,z+w*.59*dx,c,.19);
    b.point(x+w*.59*dz,y,z-w*.59*dx,c,.26);
    const q=x+dx*lean*.195, t=z+dz*lean*.195;
    b.point(q-dz*w,y+.54*h,t+dx*w,c,.61);
    b.point(q+dz*w,y+.54*h,t-dx*w,c,.76);
    b.face(i,i+1,i+2,i+2,i+1,i+3);
    const b0=x+dx*lean*.565,b1=z+dz*lean*.565,by=y+h*.79;
    b.point(b0-dz*w*.53,by,b1+dx*w*.53,c,1.12);
    b.point(b0+dz*w*.69,by,b1-dx*w*.69,c,.93);
    b.point(x+dx*lean,y+h*(.89-.21*bend),z+dz*lean,c,1.29);
    b.face(i+2,i+3,i+4,i+4,i+3,i+5,i+4,i+5,i+6);
  }
  // Long inner leaves stand nearly upright. The outer leaves are lower,
  // twist as they unfurl and arch over the neighbouring stems.
  const sides=[];
  for(let k=0;k<7;k++){
    const a=k*2.4+.26*rand(), dx=sin(a),dz=cos(a), d=.16*rand();
    const c=pick([0xf4f6cb,0xc2d4ad,0xf0f2af,0xe2d5a4,0xf9f3d4]);
    const h=[1,.68,.84,.59,.8,.72,1.01][k], lean=[.36,.92,.78,.93,.62,.88,.26][k],w=.017+.017*rand();
    const bow=.11+lean*.94,spin=1.12*rand()-.32;
    const base=sides.length;
    for(let j=0;j<3;j++){
      const t=[0,.38,.75][j],offset=d+t*t*lean;
      const y=-.135+h*t*(1.41-bow*t*t*.77);
      const width=w*[.73,1,.6][j],theta=a+t*spin;
      for(const sign of [-1,1]){
        grass.point(dx*offset+sign*width*cos(theta),y,dz*offset-sign*width*sin(theta),
          c,[.17,.56,.89][j]*(1+.095*sign));
        sides.push(sign);
      }
      if(j){const f=base+j*2;grass.face(f-2,f-1,f,f,f-1,f+1);}
    }
    grass.point(dx*(d+lean),-.135+h*(1.37-bow*.92),dz*(d+lean),c,1.29);
    grass.face(base+4,base+5,base+6);
    sides.push(0);
  }
  const fineGrass=green.clone();
  fineGrass.customProgramCacheKey=()=>'gate-meadow-fibres';
  fineGrass.onBeforeCompile=program=>{
    program.vertexShader='attribute float leafEdge; varying float leafVein;\n'+program.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nleafVein=leafEdge;');
    program.fragmentShader='varying float leafVein;\n'+program.fragmentShader
      .replace('#include <opaque_fragment>',`
        float blade=abs(leafVein);
        float fine=1.-smoothstep(.11,.56,fwidth(leafVein));
        float ridge=.25*exp(-76.*blade*blade)+.039*sin(31.*blade)+.18*smoothstep(.72,.99,blade);
        outgoingLight=(.84*outgoingLight+.14*diffuseColor.rgb)*(1.+fine*ridge);
        #include <opaque_fragment>`);
  };
  function seedHead(x,y,z,h,a){
    const c=pick([0xc5a769,0xcdba86,0xd7c085,0xc9b974]),d=sin(a)*h*.33,e=cos(a)*h*.33;
    const i=herbs.point(x-.0028,y-.012,z,0x677432,.39);
    herbs.point(x+.0028,y-.012,z,0x677432,.52);
    herbs.point(x+.45*d-.0028,y+.64*h,z+.45*e,c,.82);
    herbs.point(x+.45*d+.0028,y+.64*h,z+.45*e,c,.87);
    herbs.point(x+d,y+h,z+e,c,1.14);
    herbs.face(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4);
    for(let j=0;j<6;j++){
      const f=.27+j*.1,r=h*(.071-.004*j),px=x+d*(.45+.55*f),py=y+h*(.64+.36*f),pz=z+e*(.45+.55*f);
      const dx=sin(2.33*j+a),dz=cos(2.33*j+a),k=herbs.point(px,py,pz,c,.74);
      herbs.point(px+(dx*.46-dz*.19)*r,py+.54*r,pz+(dz*.46+dx*.19)*r,c,1.32);
      herbs.point(px+(dx*.46+dz*.19)*r,py+.54*r,pz+(dz*.46-dx*.19)*r,c,.97);
      herbs.point(px+dx*r,py+r*1.26,pz+dz*r,c,1.23);
      herbs.face(k,k+1,k+2,k+2,k+1,k+3);
    }
  }
  function blossom(x,y,z,h,a,c){
    const dx=h*.27*sin(a),dz=h*.27*cos(a),r=h*(.115+.06*rand());
    const v=herbs.point(x-.005,y-.016,z,0x566c27,.38);
    herbs.point(x+.005,y-.016,z,0x566c27,.57);
    x+=dx;z+=dz;y+=h;
    herbs.point(x-.004,y,z,0x8e993b);herbs.point(x+.004,y,z,0x8e993b);
    herbs.face(v,v+1,v+2,v+2,v+1,v+3);
    const n=herbs.point(x,y+r*.19,z,0xebaf23);
    for(let j=0;j<8;j++){
      const t=tau*j/8+a,u=sin(t),w=cos(t),b=y+r*(.24+.18*u+.34*w);
      const k=herbs.point(x+r*(u-.26*w)*.28,y,z+r*(w+.26*u)*.28,0xedbb30,.94);
      herbs.point(x+r*(u+.26*w)*.28,y,z+r*(w-.26*u)*.28,c,.84);
      herbs.point(x+r*(u-.23*w),b,z+r*(w+.23*u),c,1.24);
      herbs.point(x+r*(u+.23*w),b,z+r*(w-.23*u),c,1.08);
      herbs.face(n,k,k+1,k,k+1,k+2,k+2,k+1,k+3);
    }
  }
  function root(x,z,r){
    const soil=ground(x,z,r);
    if(!soil)return;
    for(const [u,v,dx,dz,w,a] of slabs){
      const p=x-u, q=z-v;
      if((p*dx+q*dz)**2+((q*dx-p*dz)/a)**2 < w*w*.87)return;
    }
    return soil;
  }
  // Hold the foreground below the view through the gate.
  // Elongated colonies stop short of the crest. A few sheltered pockets
  // carry wider leaves and blooms, with drier seed grass on the exposed side.
  const summer=[0x8c994b,0x969f52,0x87984a,0xb2ab5c,0x989f51];
  const deep=[0x6f8543,0x779143,0x7b8944,0x8e9141,0x617d3e];
  const beds=[
    [-8.8,46.7,2.7,2.6,0,235],[-5.6,41.5,3.0,1.3,-.4,160],
    [-2.84,47.8,2.2,2.42,-.3,140],[-4.4,55.4,3.2,1.85,-.46,165],
    [3.15,44.6,2.7,1.56,-.39,210],[6.9,42.7,2.8,1.45,-.46,126],
    [4.9,47.76,3.46,1.61,-.26,218],[9.35,46.76,2.8,1.48,.37,144],
    [13.69,47.3,2.81,1.23,-.18,126],[1.04,53.2,3.26,1.75,.09,201],
    [5.86,54.65,3.21,1.71,-.62,224],[8.43,52.49,2.01,1.16,-.53,122],
    [12.64,52.1,3.82,1.77,.28,179],[17.39,54.69,3.91,2.51,-.43,186],
    [22.2,55.38,4.26,2.04,.08,156],[11.55,58.16,5.11,2.25,.28,198],
    [4.04,58.38,2.21,2.87,-.56,99],[9.56,55.8,1.95,.95,.02,76],[4.12,52.2,1.48,.88,.41,55]
  ];
  for(const [cx,cz,rx,rz,angle,n] of beds){
    const u=cos(angle),v=sin(angle);
    for(let j=0;j<n*.74;j++){
      const a=tau*rand(),r=sqrt(rand()),dx=rx*r*cos(a),dz=rz*r*sin(a);
      const x=cx+dx*u-dz*v+.21*sin(3*dx), z=cz+dx*v+dz*u+.21*cos(dx*2-dz);
      const g=root(x,z,.18);
      if(!g)continue;
      const y=g[0], w=.85+rand()*.62;
      const clear=(x-3.15)**2+(z-44.59)**2<2.97;
      const h=(clear?.53:1)*(.185+.18*rand())*(1.14-.42*r)*(.91+.21*cos(x*1.33+z*.74));
      const color=pick(sin(x*1.76+z)+cos(.65*z-2.32*x)>.05?summer:deep);
      clumps.push([x,y,z,h,w,color,rand()*tau]);
      if(rand()<.071){
        for(let k=0;k<7;k++){
          const b=tau*k/7+.43*rand();
          blade(herbs,x,y-.013,z,b,h*(.46+.39*rand()),h*(.51+.53*rand()),.069*h,
            pick([0x689339,0x879840,0x7f9635,0x638336]),rand());
        }
      }
      if(rand()<.08)seedHead(x,y,z,h*1.26,rand()*tau);
      if(rand()<.034 && r<.89){
        const hue=pick([0xfffcdd,0xfff9ea,0xffd054,0xf7f6e7]);
        for(let s=0;s<2;s++)blossom(x,y,z,h*(.87+.47*rand()),s*2.27+.43*rand(),hue);
      }
    }
  }
  // A few short herb and rubble shelves follow the actual curve of the
  // smaller path. The open intervals keep the stone paving legible.
  for(let i=0;i<212;i++){
    const x=-2+18*rand(), side=rand()<.47?0:1;
    const edge=edges.get(Math.floor(5*x));
    if(!edge||sin(1.89*x+side*2.13)+.43*cos(4.1*x)<-.37)continue;
    const z=edge[side]+(side?1:-1)*(.14+.35*rand()),g=ground(x,z,.09);
    if(!g)continue;
    if(rand()<.44){
      slab(x,z,.024+.059*rand(),rand()*tau,.71,.59);
    }else{
      const h=.083+.107*rand();
      clumps.push([x,g[0],z,h,1.24,pick(deep),rand()*tau]);
      if(rand()<.26)blossom(x,g[0],z,h*1.38,rand()*tau,0xfff6d7);
    }
  }
  // Wild daisies grow in small families. Each stem rests on the triangle
  // below it, even where the shoulder turns down sharply.
  for(const [cx,cz] of [[-8,45.6],[-2.8,49.45],[1.92,46.7],[4.45,45.35],
      [8.24,48.6],[3.37,52.9],[6.4,54.78],[10.29,54.18],[13.2,51.49],[16.79,54.5],[21.5,53.8]]){
    for(let j=0;j<9;j++){
      const x=cx+rand()*.87-.45,z=cz+rand()*.55-.25,g=root(x,z,.14);
      if(!g)continue;
      const h=.16+.18*rand(),a=tau*rand();
      blossom(x,g[0],z,h,a,j%5?0xfffaec:0xffdb67);
      clumps.push([x,g[0],z,.71*h,1.41,pick(deep),a]);
    }
  }
  // Leave the rolled edges clear, including at the two hairpin bends.
  function shoulder(x,z,r){
    if(x<23.4||z<52.54||z>60.24||x>33.61||forest.inWalk(x,z,r+.081))return;
    const g=groundAt(x,z,.07+r);
    if(!g||g[2]<.62||g[0]<-1.05||g[0]>1.91)return;
    return g;
  }
  seed=436701;
  const verge=[];
  for(const [cx,cz,rx,rz,n] of [
    [25.53,54.45,1.28,.83,61],[26.24,52.98,.94,.4,29],[27.89,54.99,1.38,.83,65],
    [29.68,54.05,1.88,.87,84],[30.38,56.86,1.73,1.44,123],
    [32.06,56.07,.86,.93,59],[31.01,58.76,1.43,1.24,81],[32.96,58.41,.68,1.27,49]
  ]){
    for(let j=0;j<1.7*n;j++){
      const a=rand()*tau,d=sqrt(rand()),x=cx+sin(a)*rx*d,z=cz+cos(a)*rz*d;
      if(j%5===0){
        const r=.024+.156*rand()**3,q=shoulder(x,z,r*1.23);
        if(q)slab(x,z,r,a*.26+.1,.65,.39+rand()*.42,q);
        continue;
      }
      const h=(.104+.21*rand())*(1.28-.56*d),w=.87+.41*rand();
      const g=shoulder(x,z,h*w*1.18);
      if(!g)continue;
      verge.push([x,g[0],z,h,w,pick(sin(x*1.81+z)>.36?summer:deep),rand()*tau]);
      if(rand()<.146)for(let k=0;k<8;k++){
        blade(herbs,x,g[0]-.014,z,k*.785+.21*rand(),h*(.42+.37*rand()),h*(.41+rand()*.317),h*.068,pick(deep),rand());
      }
      if(rand()<.092)seedHead(x,g[0],z,h*1.18,a);
      if(d<.72&&rand()<.115)blossom(x,g[0],z,h*1.23,a,0xfff8dc);
    }
  }
  attach(new T.Mesh(herbs.geometry(),green),'野花与宽叶草');
  attach(new T.Mesh(granite.geometry(),rock),'坡脚层岩与碎石');
  herbs=batch();granite=batch();
  // Stone fragments and grass spill down the bank in small groups.
  // The strip underfoot stays free, even inside the tighter turn.
  const vergeTufts=[];
  seed=218614;
  for(const [v,dx,dz] of laneEdges){
    const [x,y,z]=v,a=Math.atan2(dz,dx),f=sin(3.1*x+1.18*z)+.44*cos(8.4*x-2*z);
    const nx=cos(a),nz=sin(a);
    if(dz>0&&x>54.56||f>.18){
      const d=.098+.086*rand(),u=x+d*nx,w=z+d*nz,g=groundAt(u,w,0);
      if(g&&g[2]>.38){
        const r=.073+.135*rand(),height=(y-g[0]+.017+rand()*.052)/r;
        slab(u,w,r,a+PI*.5+.26*(rand()-.5),.48+.21*rand(),min(1.25,max(.23,height)),g);
      }
    }
    for(let j=0;j<(f>-.09?5:2);j++){
      const d=.022+.437*rand()**1.5,t=(rand()-.5)*.173;
      const u=x+nx*d-nz*t,w=z+nz*d+nx*t,g=groundAt(u,w,0);
      if(!g||g[2]<.36)continue;
      if(j===0||rand()<.326){
        slab(u,w,.012+.069*rand(),tau*rand(),.68,.32+.51*rand(),g);
      }else if(f>-.81){
        const h=.083+.128*rand()+.079*d;
        vergeTufts.push([u,g[0]-.007,w,h,.74+.42*rand(),pick(f>.4?summer:deep),tau*rand()]);
        if(f>.63&&d>.14&&rand()<.21)blossom(u,g[0],w,h*1.32,rand()*tau,0xfff6de);
        if(rand()<.107)seedHead(u,g[0],w,h*1.24,rand()*tau);
      }
    }
  }
  for(const [v,n,side] of litter){
    // Bare compacted middle, broken drifts along the two curved edges.
    const f=.61+.32*sin(5*v.x+8*v.z)+.26*cos(7*v.x+v.z);
    if(rand()>f*(v.x<40?.025+.087*side*side:.064+.146*side*side))continue;
    const angle=tau*rand(),a=cos(angle),b=sin(angle);
    if(rand()<.65){
      const r=.006+.026*rand();
      slab(v.x,v.z,r,angle,.46+.51*rand(),.23+.31*rand(),[v.y,n.x,n.y,n.z]);
      continue;
    }
    const size=.027+.056*rand(),hue=pick([0xab5f30,0xa47f31,0xa29d46,0xbc632b,0xdfa13c,0x8a6e32]);
    function tip(u,w,k,l){
      const dx=(a*u-b*w)*size,dz=(a*w+b*u)*size;
      const y=v.y+.003+k*size-(dx*n.x+dz*n.z)/n.y;
      return herbs.point(v.x+dx,y,v.z+dz,hue,l);
    }
    const base=tip(-.44,0,.06,.64);
    tip(-.13,-.23,.072,.91);
    tip(-.04,0,0,1.06);
    tip(.43,-.026,.08,.84);
    tip(-.13,.191,.04,.63);
    herbs.face(base,base+1,base+2,base+2,base+1,base+3,base+2,base+3,base+4,base+2,base+4,base);
  }
  const reeds=grass.geometry();
  reeds.setAttribute('leafEdge',new T.BufferAttribute(Float32Array.from(sides),1));
  function grassBed(sprigs,name){
    if(!sprigs.length)return;
    const tufts=new T.InstancedMesh(reeds,fineGrass,sprigs.length);
    sprigs.forEach(([x,y,z,h,w,c,a],i)=>{
      pose.position.set(x,y,z);pose.rotation.set(0,a,0);pose.scale.set(w*h,h,w*h);
      pose.updateMatrix();tufts.setMatrixAt(i,pose.matrix);tufts.setColorAt(i,tint.setHex(c));
    });
    tufts.computeBoundingSphere();
    // Each blade uses five triangles. Keep a complete rosette at arm's
    // length, then drop the finer leaves as their projected width shrinks.
    // A separate, sparse shadow outline suffices on the distant hillside.
    const centre=tufts.boundingSphere.center;
    tufts.onBeforeShadow=()=>reeds.setDrawRange(0,45);
    tufts.onBeforeRender=(renderer,scene,camera)=>{
      const span=centre.distanceTo(camera.position)/camera.projectionMatrix.elements[5];
      const leaves=span<4.25?7:span<6.5?6:span<12?5:span<21?4:span<42?2:1;
      reeds.setDrawRange(0,leaves*15);
    };
    attach(tufts,name);
  }
  grassBed(clumps,'细叶野草');
  grassBed(verge,'桥畔细草');
  grassBed(vergeTufts,'林缘细草');
  attach(new T.Mesh(herbs.geometry(),green),'林径落叶与野花');
  attach(new T.Mesh(granite.geometry(),rock),'林径石坎与砂砾');
  return layer;
};
