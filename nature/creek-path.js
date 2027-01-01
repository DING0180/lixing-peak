// The same surveyed cross-sections drive terrain, planting, steps and boards.
// Walking coordinates: bank (-1 west / +1 east), station z, metres inland.
(() => {
  'use strict';
  const {abs,min,max,hypot,sqrt,floor}=Math;
  const clamp=(x,a,b)=>min(b,max(a,x));
  const mix=(a,b,k)=>a+(b-a)*k;
  const fade=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const start=-40,end=56.9,willowBench=27.98;
  // z, water-side edge of the west and east paving. The bridge has level
  // approaches. Pull the two curves apart where the stream turns sharply.
  const line=[
    [-44,43.24,50.45],[-40,44.13,51.29],[-36,45.43,52.47],[-32,46.93,53.25],
    [-29,47.56,53.24],[-26,47.5,52.5],[-23,46.68,51.07],[-20,45.12,49.64],
    [-17,44.18,49.06],[-14,44.12,49.91],[-11,45.53,51.32],[-8,47.18,53.08],
    [-5,48.7,54.58],[-2,49.52,55.21],[1.8,49.92,55.46],[4.1,49.94,55.58],
    [6.1,49.94,55.73],[9,50.37,56.13],[12,50.08,55.82],[15,49.08,54.64],
    [18,47.34,52.34],[21,45.03,49.72],[24,42.69,47.28],[27,40.57,45.92],
    [30,39.74,45.63],[33,39.41,45.99],[36.5,39.26,46.25],[39.5,38.94,45.84],
    [42,38.44,44.74],[45,37.71,42.64],[48,37.21,41.31],[51,37.17,40.84],
    [54,37.54,41.58],[57,38.06,42.75],[60,38.23,43.82]
  ];
  function edge(side,z){
    const col=side<0?1:2;
    let i=0;
    while(i<line.length-2&&z>line[i+1][0])i++;
    const a=line[i],b=line[i+1],l=line[max(i-1,0)],r=line[min(line.length-1,i+2)];
    const h=b[0]-a[0],t=clamp((z-a[0])/h,0,1);
    const s=(b[col]-l[col])/(b[0]-l[0]),q=(r[col]-a[col])/(r[0]-a[0]);
    return mix(a[col],b[col],t*t*(3-2*t))+h*t*(1-t)*(s-(s+q)*t);
  }
  const slope=(side,z)=>(edge(side,z+.12)-edge(side,z-.12))/.24;
  // Each height is for a whole landing, never an individual flagstone.
  // Riser breaks lie between the writing desks, with a level bridge landing.
  const grades=[
    [start,-1.02],[-33.36,-1.15],[-27.22,-1.27],[-21.52,-1.39],[-15.62,-1.5],
    [-9.71,-1.62],[-3.27,-1.74],[-1.06,-1.62],[-.44,-1.5],[.18,-1.38],
    [.8,-1.26],[1.42,-1.14],[7.06,-1.27],[7.63,-1.4],[8.2,-1.53],
    [8.77,-1.66],[9.34,-1.79],[9.91,-1.92],[10.48,-2.05],
    [16.04,-2.17],[21.35,-2.29],[27.6,-2.41],[33.04,-2.52],
    [39.36,-2.63],[45.79,-2.74],[51.52,-2.84]
  ];
  function level(z){
    let k=grades.length-1;
    while(k&&z<grades[k][0])k--;
    return grades[k][1];
  }
  function point(side,z,d=0){
    const m=slope(side,z),n=hypot(1,m);
    const v=z-side*d*m/n;
    return [edge(side,z)+side*d/n,level(z),v];
  }
  // Locate the closest station along a smooth bank. This also works around
  // the diagonal S bend where a horizontal strip would be too narrow.
  function locate(x,z){
    if(z<start-4||z>end+4||x<30||x>65)return null;
    const side=x<(edge(-1,z)+edge(1,z))/2?-1:1;
    let v=z;
    for(let k=0;k<3;k++){
      const m=slope(side,v);
      v+=clamp(((x-edge(side,v))*m+z-v)/(1+m*m),-2.3,2.3);
    }
    const m=slope(side,v);
    return {side,z:v,d:side*((x-edge(side,v))-(z-v)*m)/hypot(1,m)};
  }
  // Last two values recess oblique eaves at the tight bends. Station
  // positions and the line of sight to the other bank stay paired.
  const stations=[
    [54.68,53.71],[48.76,49.29],[42.69,44.31,0,.134],[37.11,37.5],
    [30.49,31.17,0,.116],[23.52,25.53],[17.86,19.16,0,.122],[12.53,13.54],
    [-5.76,-7.54],[-11.68,-13.31],[-18.43,-18.41,.065],[-24.91,-23.78,0,.066],
    [-30.66,-30.46,.11],[-36.29,-37.52]
  ];
  const pairs=stations.map(([w,e,westInset=0,eastInset=0])=>{
    const [x,,z]=point(-1,w,1.86+westInset),[u,,v]=point(1,e,1.86+eastInset);
    return [x,z,u,v];
  });
  const deckHeight=i=>level(i<14?stations[i][0]:stations[27-i][1]);
  const landings=[-1,1].flatMap(side=>[-1,1].map(dir=>{
    const steep=dir<0&&side>0;
    return {dir,side,at:dir<0?start:end,run:steep?.346:.39,count:steep?3:2,
      rise:steep?.125:.101,reach:steep?2.69:dir<0?2.41:2.34};
  }));
  const landing=(side,dir)=>landings[(side>0?2:0)+(dir>0?1:0)];
  function width(side,z){
    const outside=max(start-z,z-end);
    if(outside>0)return 1.57+.436*fade(outside/.87);
    const bank=side===-1?0:1;
    let apron=0;
    for(const stop of stations){
      const flare=1-fade((abs(z-stop[bank])-1.08)/.95);
      apron=max(apron,(.677+(stop[bank+2]||0))*flare);
    }
    return 1.57+apron-.092*fade((6-abs(z-2.8))/2);
  }
  // From the last level bay a dogleg climbs to the open end of
  // Friendship Bridge. Each stone is defined once, including its bed.
  const link=[],bridgeApproaches=new Map(),upperLinks=new Map();
  function connect(side,entry,z,turn,junction,run,flight,returning,top,bridge){
    const low=level(end)+landing(side,1).count*landing(side,1).rise;
    const span=side<0?.48:.418,near=turn-side*span,far=turn+side*span;
    const rise=(top-low)/(flight+returning);
    function step(a,b,u,v,h){
      link.push({x0:min(a,b),x1:max(a,b),z0:u,z1:v,y:h});
    }
    const first=link.length;
    const bottom=entry-side*(side>0?.624:.34);
    step(bottom,entry,z-span,z+span,low+.004);
    const tread=(near-entry)/(flight-1);
    for(let i=0;i<flight-1;i++)step(entry+tread*i,entry+tread*(i+1),z-span,z+span,low+rise*(i+1));
    step(near,far,z-span,z+span,low+rise*flight);
    const depth=(junction-z-span)/(returning-1);
    for(let i=0;i<returning-1;i++){
      step(near,far,z+span+i*depth,z+span+(i+1)*depth,low+rise*(flight+i+1));
    }
    step(bridge,far,junction,junction+run,top);
    bridgeApproaches.set(side,link.slice(first));
    const upper=link.length;
    if(side<0)for(let j=0;j<3;j++){
      step(far-.278*j,far-.278*(j+1),junction-.053*j,junction+run-.105*(j+1),top+.169*(j+1));
    }
    else for(let j=0;j<5;j++){
      step(far+.322*j,far+.322*(j+1),junction+.049*(j+1),junction+run+.039*j,top+.154*(j+1));
    }
    upperLinks.set(side,link.slice(upper-1));
  }
  connect(-1,36.066,58.415,33.605,60.047,1.067,8,5,-.616,34.21);
  connect(1,45.453,57.695,47.90,60.12,1.053,7,5,-1.006,47.291);
  function atLink(x,z,r=0){
    return z>56.9-r&&z<61.52+r&&link.some(s=>x>=s.x0-r&&x<=s.x1+r&&z>=s.z0-r&&z<=s.z1+r);
  }
  function linkBed(x,y,z,paving=false){
    if(z<56.9||z>61.85||x<31.6||x>50.6)return y;
    if(paving&&z>59.42&&z<61.9){
      if(x>=31.67&&x<32.99)y=min(y,-.066+.20*Math.max(0,59.9-z));
      if(x>=49.58&&x<50.75)y=min(y,-.19+.29*Math.max(0,x-49.93));
    }
    let h=y;
    for(const t of link){
      const d=max(t.x0-x,x-t.x1,t.z0-z,z-t.z1);
      if(d>.502)continue;
      const target=t.y-(paving?.056:.184);
      h=min(h,mix(min(y,target),y,fade((d-(paving?.02:.108))/(paving?.116:.394))));
    }
    // The first memorial tree stands above the east return. Keep the
    // soil around its roots intact all the way to the stone cheek.
    if(x>48.23&&z>58.27&&z<59.57)
      h=mix(y,h,fade((hypot(x-48.71,z-58.92)-.216)/.144));
    return h;
  }
  function occupied(x,z,r=0){
    if(atLink(x,z,r+.085))return true;
    const p=locate(x,z);
    return !!p&&p.z>=start-landing(p.side,-1).reach-r&&p.z<=end+landing(p.side,1).reach+r&&p.d>-.065-r&&p.d<width(p.side,p.z)+.09+r;
  }
  const walk=window.creekWalk={start,end,grades,willowBench,point,edge,level,width,locate,occupied,pairs,deckHeight,landings,atLink,linkBed,link,bridgeApproaches,upperLinks};

function refineCreekTerrain(T,model,walk,lower,bridge=false){
  // Run before the groundAt survey and static batching. Two materials share
  // the river bank. Split edges in world space but interpolate UVs and colour
  // separately in each indexed mesh, including both sides of a UV seam.
  const banks=[],vertices=new Map(),p=new T.Vector3();
  const minZ=walk.start-9,maxZ=walk.end+9,limit=.43*.43;
  const edge=(a,b)=>a<b?a*16777216+b:b*16777216+a;
  const inBand=(x,z)=>{
    if(bridge)return walk.atLink(x,z,.47)||(x>23&&x<33.38&&z>49.31&&z<59.82)||(x>50.38&&x<59.54&&z>57.9&&z<62.42);
    const q=walk.locate(x,z);
    return q && q.z>=walk.start-3.32 && q.z<=walk.end+2.96 && q.d>=-.58 && q.d<=3.48;
  };
  function vertex(x,y,z){
    const key=x+','+y+','+z;
    let v=vertices.get(key);
    if(v)return v;
    const h=lower(x,y,z);
    const Y=Number.isFinite(h)?h:y;
    v={id:vertices.size,x,y,z,Y,near:!!inBand(x,z),changed:Math.abs(y-Y)>1e-7,
       smooth:false,nx:0,ny:0,nz:0};
    vertices.set(key,v);
    return v;
  }
  model.updateMatrixWorld(true);
  model.traverse(o=>{
    if(!o.isMesh || !/^山麓.*连续地表/.test(o.name) || !/草甸|花岗岩|青金/.test(o.material.name))return;
    const g=o.geometry,pos=g.attributes.position,ix=g.index.array;
    if(!bridge&&/青金/.test(o.material.name))return;
    const vs=new Array(pos.count),fixed=[],active=[],mid=new Map(),origins=[];
    // The creek and the approaches span x=23 to 60. Include the one-ring
    // around the cut so unchanged faces contribute to the boundary normals.
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
      if(bridge&&(p.x<20||p.x>63||p.z<45||p.z>66))continue;
      if(p.x>=(bridge?20:24)&&p.x<=68&&p.z>=minZ&&p.z<=maxZ)vs[i]=vertex(p.x,p.y,p.z);
    }
    for(let j=0;j<ix.length;j+=3){
      const a=ix[j],b=ix[j+1],c=ix[j+2];
      (vs[a]&&vs[b]&&vs[c]?active:fixed).push(a,b,c);
    }
    if(!active.length)return;
    function split(a,b){
      const k=edge(a,b);
      if(mid.has(k))return mid.get(k);
      const u=vs[a],v=vs[b],i=vs.length;
      // Interpolate on the uncut terrain. Apply the cut only once, including
      // at newly inserted midpoints of a long slope.
      vs.push(vertex((u.x+v.x)*.5,(u.y+v.y)*.5,(u.z+v.z)*.5));
      mid.set(k,i);
      origins.push(a,b);
      return i;
    }
    banks.push({o,g,vs,fixed,active,origins,split});
  });
  // The .43 m limit applies in plan. A near-vertical cut may be metres
  // deep; splitting solely on that height creates stacked sliver faces.
  const dist=(a,b)=>{
    // Four times the linear resolution by the roots and corner treads.
    const fine=bridge&&((abs(a.x+b.x-96.95)<1.71&&abs(a.z+b.z-117.84)<2.31)||
      (a.x+b.x>100.7&&a.x+b.x<119&&a.z+b.z>115.9&&a.z+b.z<124.84));
    const lane=bridge&&a.x+b.x>45.92&&a.x+b.x<66.67&&a.z+b.z>98.62&&a.z+b.z<119.58;
    return ((b.x-a.x)**2+(b.z-a.z)**2)*(fine?16:lane?9:1);
  };
  const midway=(a,b)=>inBand((a.x+b.x)*.5,(a.z+b.z)*.5);
  for(let pass=0;pass<5;pass++){
    const marked=new Set();
    for(const {active,vs} of banks){
      for(let i=0;i<active.length;i+=3){
        const a=vs[active[i]],b=vs[active[i+1]],c=vs[active[i+2]];
        const ab=dist(a,b),bc=dist(b,c),ca=dist(c,a);
        if(Math.max(ab,bc,ca)<=limit)continue;
        if(!a.near&&!b.near&&!c.near&&(pass>0||!midway(a,b)&&!midway(b,c)&&!midway(c,a)&&
           !inBand((a.x+b.x+c.x)/3,(a.z+b.z+c.z)/3)))continue;
        if(ab>limit)marked.add(edge(a.id,b.id));
        if(bc>limit)marked.add(edge(b.id,c.id));
        if(ca>limit)marked.add(edge(c.id,a.id));
      }
    }
    if(!marked.size)break;
    for(const bank of banks){
      const {active,vs,split}=bank,next=[];
      const cut=(a,b)=>marked.has(edge(vs[a].id,vs[b].id))?split(a,b):-1;
      // Rotate rather than reflect the triangle to preserve its winding.
      function partial(a,b,c,u,v){
        if(v<0){next.push(a,u,c,u,b,c);return;}
        next.push(u,b,v);
        if(dist(vs[a],vs[v])<dist(vs[u],vs[c]))next.push(a,u,v,a,v,c);
        else next.push(a,u,c,u,v,c);
      }
      for(let i=0;i<active.length;i+=3){
        const a=active[i],b=active[i+1],c=active[i+2];
        const u=cut(a,b),v=cut(b,c),w=cut(c,a);
        if(u>=0&&v>=0&&w>=0)next.push(a,u,w,u,b,v,w,v,c,u,v,w);
        else if(u>=0&&w<0)partial(a,b,c,u,v);
        else if(v>=0&&u<0)partial(b,c,a,v,w);
        else if(w>=0&&v<0)partial(c,a,b,w,u);
        else next.push(a,b,c);
      }
      bank.active=next;
    }
  }
  // Vertical slivers in the scan can collapse onto the same bench after
  // lowering. Share the final normal at those coordinates too.
  const joins=new Map();
  for(const v of vertices.values()){
    const key=v.x+','+Math.fround(v.Y)+','+v.z;
    const same=joins.get(key);
    if(same){v.join=same;same.changed=same.changed||v.changed;}
    else joins.set(key,v);
  }
  for(const {vs} of banks)for(let i=0;i<vs.length;i++){
    if(vs[i]?.join)vs[i]=vs[i].join;
  }
  // Accumulate area vectors across the material boundary. Keep the original
  // baked normals everywhere except faces touched by the cut.
  const ab=new T.Vector3(),ac=new T.Vector3();
  for(const {active,vs} of banks){
    for(let i=0;i<active.length;i+=3){
      const a=vs[active[i]],b=vs[active[i+1]],c=vs[active[i+2]];
      if(a===b||b===c||c===a)continue;
      ab.set(b.x-a.x,b.Y-a.Y,b.z-a.z);
      ac.set(c.x-a.x,c.Y-a.Y,c.z-a.z);
      ab.cross(ac);
      for(const v of [a,b,c]){
        v.nx+=ab.x;v.ny+=ab.y;v.nz+=ab.z;
        if(a.changed||b.changed||c.changed)v.smooth=true;
      }
    }
  }
  for(const {o,g,vs,fixed,active,origins} of banks){
    const base=g.attributes.position.count;
    for(const [name,attr] of Object.entries(g.attributes)){
      const n=attr.itemSize,src=attr.array,dst=new src.constructor(n*vs.length);
      dst.set(src);
      for(let j=0,i=base;j<origins.length;j+=2,i++){
        const a=origins[j]*n,b=origins[j+1]*n;
        for(let k=0;k<n;k++){
          const q=(dst[a+k]+dst[b+k])*.5;
          dst[i*n+k]=attr.normalized?Math.round(q):q;
        }
      }
      g.setAttribute(name,new T.BufferAttribute(dst,n,attr.normalized));
    }
    const pos=g.attributes.position,norm=g.attributes.normal;
    const local=o.matrixWorld.clone().invert(),normalToLocal=o.matrixWorld.clone().transpose();
    for(let i=0;i<vs.length;i++){
      const v=vs[i];
      if(!v)continue;
      if(v.changed||i>=base){
        p.set(v.x,v.Y,v.z).applyMatrix4(local);
        pos.setXYZ(i,p.x,p.y,p.z);
      }
      if(v.smooth){
        p.set(v.nx,v.ny,v.nz).transformDirection(normalToLocal);
        if(p.lengthSq()>.5)norm.setXYZ(i,p.x,p.y,p.z);
        else norm.setXYZ(i,0,1,0);
      }else if(i>=base){
        p.fromBufferAttribute(norm,i).normalize();
        norm.setXYZ(i,p.x,p.y,p.z);
      }
    }
    for(let j=0;j<active.length;j+=3){
      const a=active[j],b=active[j+1],c=active[j+2];
      if(vs[a]!==vs[b]&&vs[b]!==vs[c]&&vs[c]!==vs[a])fixed.push(a,b,c);
    }
    g.setIndex(fixed);
    g.computeBoundingBox();g.computeBoundingSphere();
  }
}

  // Use one cross-section on both rock and turf before building the
  // triangle sampler. Feather the cut back into the older mountain trail.
  function lower(x,y,z){
    if(x<30||x>65||z<start-4||z>end+4||y>11)return y;
    const s=locate(x,z);
    if(!s||s.d<-.61||s.d>6)return y;
    const {d,side}=s,station=s.z;
    const {count,run,rise,reach}=landing(side,station<start?-1:1);
    const outside=max(0,start-station,station-end);
    const ends=1-fade((outside-reach-.1)/.99);
    const h=level(station);
    const ridge=side<0?fade((z-20)/4)*fade((40-z)/4):0;
    const protect=1-ridge*(1-fade((x-36.31)/.64));
    // Widen the unpaved shelf at the willow between boards 05 and 06.
    const shelf=side<0?.52*fade((2.23-abs(station-willowBench))/1.45):0;
    const span=width(side,station);
    const buffer=fade((span-1.76)/.47)*fade((abs(station-2)-6)/3)*fade((min(station-start,end-station)-1.7)/1.25);
    const shoulder=span+.13+shelf+.251*buffer;
    const cut=fade((d+.48)/.5)*(1-fade((d-shoulder)/(2.19+.32*Math.sin(1.67*z))))*protect;
    const approach=min(count,outside/run)*rise;
    const bench=h+approach-.196+.023*Math.sin(3.42*z+x);
    let next=mix(y,min(y,bench),ends*cut);
    if(side>0&&z>-5.8&&z<8.6&&x>56.98){
      const foundation=fade((z+5.8)/1.6)*fade((8.6-z)/1.6)*fade((63.8-x)/1.7);
      next=mix(next,min(next,-.59),foundation);
    }
    return next;
  }
  // Keep the lanes by Friendship Bridge level across each seven-vertex
  // section, with a low rolled rim.
  // Grade only after the existing forest has been distributed.
  // One measured stair profile for the sloping subgrade and the treads.
  // Row 84 is where the meadow turns towards the water.
  const steps=walk.campSteps={top:84,run:3,count:7,rise:.152,height:.908};
  function bridgeGrades(T,model){
    const grove=[],camp=[],p=new T.Vector3();
    const grade=x=>-.064-.292*fade((x-50.79)/2.29)+.479*fade((x-52.92)/4.83);
    // Distances are measured along the winding path from the camp fence.
    const meadow=s=>1.256-.187*fade(s/3.12)+.086*fade((s-3.3)/2.33)
      -.363*fade((s-5.66)/2.94)+(steps.height-.792)*fade((s-8.6)/1.97);
    model.traverse(o=>{
      if(!o.isMesh||!/^相伴小径/.test(o.name))return;
      const east=/纪念林/.test(o.name),line=east?grove:camp;
      let run=0;
      const pos=o.geometry.attributes.position,inv=o.matrixWorld.clone().invert();
      for(let i=3;i<pos.count;i+=7){
        const {x,z}=p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
        const row=(i-3)/7,last=line[line.length-1];
        if(east&&x<50.36||!east&&row>118)continue;
        if(last)run+=hypot(x-last[0],z-last[1]);
        const h=east?grade(x):meadow(run)-steps.rise*clamp((row-steps.top)/steps.run,0,steps.count);
        const blend=east?fade((x-50.76)/.79):fade(run/.96)*(1-fade((row-110)/8));
        line.push([x,z,h]);
        for(let j=-3;j<=3;j++){
          p.fromBufferAttribute(pos,i+j).applyMatrix4(o.matrixWorld);
          p.y=mix(p.y,h-.0021*j*j-(abs(j)===3?.014:0),blend);
          p.applyMatrix4(inv);
          pos.setXYZ(i+j,p.x,p.y,p.z);
        }
      }
      pos.needsUpdate=true;
      o.geometry.computeVertexNormals();
    });
    // Project onto the centreline, not the sloping bank. Taper the
    // fill beyond both shoulders and into the original bridge landings.
    return (x,y,z)=>{
      const east=x>50.42;
      const line=east?grove:camp;
      if(east?(z<57.94||x>59.51||z>62.36):(x<22.98||x>33.36||z<49.46||z>59.81))return linkBed(x,y,z);
      let d2=1.21,bed=y;
      for(let i=1;i<line.length;i++){
        const [a,b,h]=line[i-1],[u,v,k]=line[i];
        const dx=u-a,dz=v-b;
        const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
        const d=(x-a-t*dx)**2+(z-b-t*dz)**2;
        if(d<d2){bed=mix(h,k,t);d2=d;}
      }
      const tie=east?fade((x-50.56)/.94):fade((z-49.55)/.92)*(1-fade((z-58.94)/.72));
      const r=sqrt(d2),w=tie*(1-fade((r-.568)/.48));
      return mix(linkBed(x,y,z),bed-.078-.058*r*r,w);
    };
  }

  walk.shape=function(model,T){
    refineCreekTerrain(T,model,walk,lower);
    walk.connectBridge=()=>{
      refineCreekTerrain(T,model,walk,bridgeGrades(T,model),true);
      delete walk.connectBridge;
    };
    const p=new T.Vector3();
    model.traverse(mesh=>{
      if(!mesh.isMesh)return;
      if(!/^(shore_rocks|boulders|reed_plumes|gravel|iris|sedge)$/.test(mesh.userData.river_part)&&!/谷地.*岩屑/.test(mesh.name))return;
      const g=mesh.geometry,pos=g.attributes.position,inv=mesh.matrixWorld.clone().invert();
      const reeds=/^(iris|sedge|reed_plumes)$/.test(mesh.userData.river_part);
      let changed=false;
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
        // Retire the coarse reeds where the end seats now have finer
        // water-edge plants. Use the full clump so no cut blades remain.
        if(reeds){
          const drop=p.z>60.7&&p.x<38.6
            ? 1.69*fade((p.z-60.7)/1.07)*fade((38.6-p.x)/.6)
            : p.z< -41&&abs(p.x-50.57)<2.1
              ? 1.73*fade((2.05-hypot(p.x-50.57,p.z+43.15))/.84):0;
          if(drop>0){
            p.y-=drop;
            p.applyMatrix4(inv);
            pos.setXYZ(i,p.x,p.y,p.z);changed=true;
            continue;
          }
        }
        const s=locate(p.x,p.z);
        if(!s||s.d<-.58||s.d>4.6||s.z<start-landing(s.side,-1).reach-.24||s.z>end+landing(s.side,1).reach+.26)continue;
        const margin=width(s.side,s.z);
        const keep=fade((s.d+.39)/.28)*(1-fade((s.d-margin-.28)/1.04));
        const bed=level(s.z)-.25;
        if(p.y<=bed)continue;
        p.y=mix(p.y,bed,keep);
        p.applyMatrix4(inv);
        pos.setXYZ(i,p.x,p.y,p.z);changed=true;
      }
      if(changed){pos.needsUpdate=true;g.computeBoundingSphere();g.computeBoundingBox();}
    });
  };

// Only the small, non-shadow-casting plants use this cull. The water
// mirror can see a patch just outside the camera, so test both spheres.
// Group the index and instance buffers once. Each material stays one draw
// and instances are repacked only when the visible set of patches changes.
function creekPlants(T){
  const batches=[];
  function register(mesh){
    const inst=mesh.isInstancedMesh,g=mesh.geometry,p=g.attributes.position;
    const index=inst?null:g.index.array,m=inst?mesh.instanceMatrix.array:null;
    const cells=new Map(),step=inst?1:3,n=inst?mesh.count:index.length;
    // Use the actual extremities of each patch, including rotated fronds.
    // Banks often occupy just one edge of a cell on a bend.
    const matrix=new T.Matrix4(),box=new T.Box3(),pt=new T.Vector3();
    if(inst&&!g.boundingBox)g.computeBoundingBox();
    function key(i){
      const x=inst?m[16*i+12]:p.getX(index[i]),z=inst?m[16*i+14]:p.getZ(index[i]);
      return floor(x/2.5)*1024+floor(z/2.5);
    }
    for(let i=0;i<n;i+=step){
      const id=key(i);
      let cell=cells.get(id);
      if(!cell){
        cell={box:new T.Box3(),items:inst?[]:null,length:0,visible:true};
        cells.set(id,cell);
      }
      if(inst){
        mesh.getMatrixAt(i,matrix);
        cell.box.union(box.copy(g.boundingBox).applyMatrix4(matrix));
        cell.items.push(i);
      }else{
        for(let j=i;j<i+3;j++)cell.box.expandByPoint(pt.fromBufferAttribute(p,index[j]));
        cell.length+=3;
      }
    }
    const attrs=inst?[mesh.instanceMatrix,mesh.instanceColor]:[];
    const groups=Array.from(cells.values());
    for(const cell of groups){
      const {x,y,z}=cell.box.getCenter(pt);
      cell.x=x;cell.y=y;cell.z=z;
      cell.r=cell.box.max.distanceTo(pt)+.021;
      cell.box=null;
    }
    groups.sort((a,b)=>a.z-b.z||a.x-b.x);
    let end=0;
    for(const cell of groups){
      if(inst)cell.blocks=attrs.map(attr=>{
        const s=attr.itemSize,buf=new Float32Array(s*cell.items.length);
        cell.items.forEach((i,j)=>{
          for(let k=0;k<s;k++)buf[s*j+k]=attr.array[s*i+k];
        });
        return buf;
      });
      else{
        cell.first=cell.last=end;
        end+=cell.length;
      }
      cell.items=null;
    }
    if(!inst){
      // Pack the indices once, with no per-cell arrays of JS numbers.
      const packed=new index.constructor(n);
      for(let j=0;j<n;j+=3){
        const cell=cells.get(key(j)),k=cell.last;
        packed[k]=index[j];packed[k+1]=index[j+1];packed[k+2]=index[j+2];
        cell.last+=3;
      }
      index.set(packed);
    }
    batches.push({mesh,groups,attrs,inst});
  }
  let e,ax,ay,bx,by;
  function inView(x,y,z,r){
    const d=-(e[2]*x+e[6]*y+e[10]*z+e[14]);
    return d>=-r&&abs(e[0]*x+e[4]*y+e[8]*z+e[12])<d*ax+r*bx&&
      abs(e[1]*x+e[5]*y+e[9]*z+e[13])<d*ay+r*by;
  }
  function update(camera){
    e=camera.matrixWorldInverse.elements;
    const proj=camera.projectionMatrix.elements;
    ax=1/proj[0];ay=1/proj[5];bx=hypot(1,ax);by=hypot(1,ay);
    for(const {mesh,groups,attrs,inst} of batches){
      let changed=false;
      for(const g of groups){
        const {x,y,z,r}=g;
        const h=2*(y+2.19+.019*z)/1.000361;
        const see=inView(x,y,z,r)||inView(x,y-h,z-.019*h,r+.6);
        if(g.visible!==see){changed=true;g.visible=see;}
      }
      if(!changed)continue;
      if(!inst){
        let first=Infinity,last=0;
        for(const g of groups)if(g.visible){first=min(first,g.first);last=g.last;}
        mesh.visible=last>first;
        if(mesh.visible)mesh.geometry.setDrawRange(first,last-first);
        continue;
      }
      let size=0;
      for(let k=0;k<attrs.length;k++){
        const attr=attrs[k];
        let offset=0;
        for(const g of groups)if(g.visible){
          const src=g.blocks[k];attr.array.set(src,offset);offset+=src.length;
        }
        if(offset)attr.needsUpdate=true;
        size=offset/attr.itemSize;
      }
      mesh.count=size;
      mesh.visible=!!size;
    }
  }
  return {register,update,inView};
}
function plantCreekBack({THREE:T,model,forest,kit,groundAt,walk,plants}) {
  const {abs,max,min,cos,sin,hypot,PI}=Math;
  const pose=new T.Object3D(), tint=new T.Color(), foliage=[],ferns=[],sedges=[];
  let seed=253077;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const boards=[];
  for(const pair of walk.pairs)for(const i of [0,2]){
    const x=pair[i],z=pair[i+1],side=i?1:-1;
    const at=walk.locate(x,z).z;
    const [a,,b]=walk.point(side,at-.15,1.86),[c,,d]=walk.point(side,at+.15,1.86);
    const l=hypot(c-a,d-b);
    boards.push([x,z,(c-a)/l,(d-b)/l]);
  }
  // Test the complete crown against the path, including the wider landings.
  function root(side,z,offset,r){
    const d=walk.width(side,z)+min(1.7,offset);
    const [x,deck,w]=walk.point(side,z,d);
    if((w-r<(side<0?11.05:16.5)&&w+r> -8.9) || w+r>52.5)return;
    if(forest.willowRoots.some(([a,b,radius])=>hypot(x-a,w-b)<radius+r*.77))return;
    for(const [a,b,u,v] of boards){
      const dx=x-a,dz=w-b;
      if(abs(dx*u+dz*v)<1.21+r && abs(dx*v-dz*u)<.39+r)return;
    }
    for(let i=0;i<8;i++){
      const a=i*PI/4,q=walk.locate(x+r*cos(a),w+r*sin(a));
      if(!q || q.side!==side || q.d<walk.width(side,q.z)+.072)return;
    }
    const y=groundAt(x,w,-1);
    if(!Number.isFinite(y)||y<deck-.62||y>deck+3.25)return;
    return [x,y,w];
  }

  const green=[0x516629,0x748531,0x698435,0x36632f,0x465d21,0x807d2d];
  const gold=[0xb55018,0xc07420,0xe09b28,0x9b4118];
  const blades=[0xa79d4b,0x91a94d,0x7b8a3b,0xb8ac5b];
  // Each clump has a separate seed. Breaks in each bank reveal bare rock.
  const west=[-34,-31.6,-28.4,-26,-22.3,-19.7,-15.9,-13.4,-10.6,
    12.55,14.8,16.6,19.45,21.2,24.9,27.6,29.5,32.4,35.2,38.7,40,43.9,46.6,48.5,50.75];
  const east=[-35.4,-32.5,-28.8,-25.5,-22.7,-20.2,-16.35,-14.8,-11.2,
    18,20.95,23.7,26.95,28.5,31,33.7,35.4,38.9,41.45,44.43,47.55,50.4];
  for(const [side,centres] of [[-1,west],[1,east]]){
    for(const centre of centres){
      seed=18765+side*7623+Math.round(centre*1469);
      const warm=(side<0?[-28.4,14.8,32.4,46.6]:[-16.35,26.95,38.9]).includes(centre);
      const vigor=.77+.36*rand(),tone=pick(green),spread=.79+.69*rand();
      for(let j=0;j<7;j++){
        const along=(j===0?0:(rand()-.5)*2)*spread;
        const z=centre+along;
        const r=(.21+.28*rand())*vigor;
        const p=root(side,z,r+.16+.94*rand(),r);
        if(!p)continue;
        const h=(.58+.57*rand())*vigor*(1-.32*abs(along));
        const colour=warm&&j<3?pick(gold):rand()<.54?tone:pick(green);
        foliage.push([p,r,h,colour]);
      }
      for(let j=0;j<6;j++){
        const z=centre+(rand()-.5)*2.85;
        const r=.1+.14*rand(),p=root(side,z,.26+.39*rand(),r);
        if(p)sedges.push([p,r,.27+.32*rand(),pick(blades)]);
      }
      if(rand()<.32){
        const r=.29+.23*rand(),p=root(side,centre+.35,r+.19,r);
        if(p)ferns.push([p,r/1.6,.42+.17*rand(),0xcad995]);
      }
    }
  }

  // Fronds spill from the deeper seams at the base of the cliff.
  for(const side of [-1,1])for(const z of (side<0?
    [-35,-28.3,-21.3,-16.2,-10.35,14.7,20.42,25.41,29.4,32.97,34.17,39.99,45.46,51]:
    [-33.7,-27.8,-20.9,-15.6,-11.49,17.41,23.2,27.65,32.9,35.2,41.23,46.4,49.9])){
    seed=4809+side*144+Math.round(z*331);
    for(let j=0;j<7;j++){
      const at=z+(rand()-.5)*2.4,r=.32+.29*rand();
      const p=root(side,at,r+.18+.29*rand(),r);
      if(!p)continue;
      if(j%4===1)ferns.push([p,r*.67,.39+.46*rand(),pick([0xd7df7e,0x9ebe69,0xaad084,0xb6cb6f])]);
      else if(j%2===0)foliage.push([p,r,.89+.49*rand(),pick(green)]);
    }
  }
  // In the lee of a writing stand the slab stays clear. Low ferns grow
  // from the thin strip between the rear posts and the wall of the gorge.
  const restoreSeed=seed;
  for(const side of [-1,1])for(let i=0;i<walk.pairs.length;i++){
    const [a,b,c,d]=walk.pairs[i],centre=side<0?walk.locate(a,b).z:walk.locate(c,d).z;
    seed=278654+side*739+357*i;
    const rich=side<0?[1,3,4,5,8,9,11].includes(i):[0,4,6,10,13].includes(i);
    const bend=rand()<.5?-1:1;
    for(let k=0;k<(rich?15:6);k++){
      const s=(.41+rand()*1.36)*(k%3===2?-bend:bend),z=centre+s;
      const r=.156+.175*rand(),gap=.085+rand()*.22+r;
      const [x,deck,v]=walk.point(side,z,walk.width(side,z)+gap),y=groundAt(x,v,-1);
      if(!Number.isFinite(y)||y<deck-.49||y>deck+(abs(s)<1.12?.66:1.45)||
        forest.willowRoots.some(([a,b,r0])=>hypot(x-a,v-b)<r0+.053))continue;
      if(abs(s)<1.12&&walk.width(side,z)+gap-r<2.14)continue;
      const [u,,w]=walk.point(side,z,walk.width(side,z)+gap-.148);
      if(y-groundAt(u,w,-1)>.20)continue;
      const h=min(deck+(abs(s)<.94?.63:1.61)-y,.483+.427*rand());
      if(h<.185)continue;
      if(k%3===0)ferns.push([[x,y,v],r*.68,h,pick([0xc9d576,0xc7d298,0xb6cc63])]);
      else foliage.push([[x,y,v],r,h,pick(green)]);
    }
  }

  // At the west abutment the cut bank rises straight out of a shallow
  // planting strip. The strata break into lower chips at the foot.
  const cliff=forest.geology.outcrop(model,'山坳 · 西桥头层岩',169);
  for(const [z,gap,lift,w,h,d,yaw,skew,tone] of [
    [2.07,1.08,.29,.52,.61,.76,.14,-.224,0x908879],
    [2.65,.71,.02,.34,.36,.54,-.27,-.263,0xa29983],
    [4.54,1.42,.54,.785,.839,1.27,-.064,-.31,0xa39c82],
    [5.81,1.196,.221,.64,.789,.956,.083,-.45,0x969177],
    [3.82,.786,.041,.37,.419,.74,.29,-.28,0xa49983],
    [4.964,.645,.097,.404,.318,.673,-.21,-.403,0xa19680],
    [6.56,.836,.072,.384,.412,.698,.251,-.27,0x887e6a],
    [7.4,1.03,.039,.495,.429,.8,.123,-.17,0x928779],
    [8.73,.805,-.074,.407,.44,.66,-.037,-.24,0x9c947f],
    [9.33,.946,.067,.483,.49,.58,.38,-.38,0x806f5c]
  ]){
    const [x,y,v]=walk.point(-1,z,walk.width(-1,z)+gap);
    cliff.block(x,y+lift,v,w,h,d,yaw,.58,.57,skew,tone,.57);
  }
  // Use a separate set of poses so existing grasses elsewhere keep their silhouettes.
  const original=[foliage.length,sedges.length,ferns.length];
  seed=36156;
  for(let i=0;i<85;i++){
    const z=1.14+8.92*rand(),gap=.268+.54*rand();
    const [x,deck,v]=walk.point(-1,z,walk.width(-1,z)+gap);
    const y=groundAt(x,v,-1),r=.047+.16*rand()**1.44;
    if(Number.isFinite(y))cliff.block(x,y-.037,v,r,r*(.37+.5*rand()),r*1.29,rand()*PI,.3,.25,-.12,0xb7ab95,.47);
  }
  cliff.build();
  for(let i=0;i<126;i++){
    const z=.72+9.8*rand(),gap=.27+1.33*rand();
    const [x,deck,v]=walk.point(-1,z,walk.width(-1,z)+gap);
    const y=Math.max(groundAt(x,v,-1),cliff.onRock(x,v));
    if(!Number.isFinite(y)||y>deck+2.34)continue;
    const p=[x,y-.039,v],r=min(gap-.103,.24+.382*rand());
    if(i%4===1||i%9===2)ferns.push([p,r*.594,r*(.86+.442*rand()),pick([0xd4e596,0xcad77c,0xb6cf7e])]);
    else if(i%4===0)foliage.push([p,r*.974,r*(.72+.67*rand()),pick(green)]);
    else sedges.push([p,r*.56,r*(.295+.47*rand()),pick(blades)]);
  }
  function settlePoses(first){
    for(const [k,batch] of [foliage,sedges,ferns].entries()){
      for(let i=first[k];i<batch.length;i++)batch[i].push([rand(),rand(),rand()]);
    }
  }
  settlePoses(original);
  const firstSpur=[foliage.length,sedges.length,ferns.length];
  // A spur follows the upstream cut in the east bank. The ledges taper
  // behind the seat and stop short of the willow roots above the steps.
  const spur=forest.geology.outcrop(model,'山坳 · 上游蕨壁',6381,'brook');
  for(const [z,gap,lift,w,h,d,yaw,tone] of [
    [-42.71,1.4,1.05,.681,.81,.94,.08,0x938a77],
    [-41.74,1.17,.628,.54,.55,.91,.29,0x9d957d],
    [-40.98,.832,.39,.352,.462,.63,.18,0xae9f84],
    [-40.01,1.53,1.04,.681,.771,1.26,.48,0xa19480],
    [-39.92,.895,.18,.453,.517,.841,.29,0x908576],
    [-39.17,1.07,.458,.534,.572,.919,.43,0xaaa08f],
    [-38.62,1.44,.84,.58,.829,.98,.17,0x877e71],
    [-38.29,.615,.001,.318,.356,.648,.09,0xb4a793],
    [-37.93,1.03,.317,.53,.558,.746,.22,0xa4977f],
    [-36.7,.949,.124,.422,.337,.58,-.1,0x998974],
    [-36.09,1.43,.61,.688,.811,1.38,.026,0x968974],
    [-35.81,.838,.22,.36,.475,.787,-.13,0xa99b86],
    [-34.67,1.25,.411,.669,.507,1.02,.07,0x857963],
    [-33.9,.725,.002,.341,.377,.742,.29,0xb5a68f],
    [-32.29,1.536,.85,.743,.816,1.11,.31,0xa29988],
    [-32.14,.872,.161,.437,.487,.794,.36,0x8c826d],
    [-31.33,1.19,.579,.425,.554,.675,.125,0xa59a86],
    [-30.54,.874,.079,.41,.394,.805,.094,0x968c79],
    [-29.51,1.33,.197,.647,.5,.957,-.087,0x90836a],
    [-28.77,1.39,.439,.618,.627,1.02,-.26,0xa29578],
    [-28.02,.81,.081,.402,.349,.726,-.324,0xac9e89],
    [-27.3,1.632,1.018,.892,.915,1.44,-.185,0x867f70]
  ]){
    const [x,y,v]=walk.point(1,z,walk.width(1,z)+gap);
    spur.block(x,y+lift,v,w,h,d,yaw,-.48,.694,.286,tone,.53);
  }
  seed=29153;
  for(let i=0;i<78;i++){
    const z=-42.05+14.86*rand(),gap=.322+.51*rand();
    const [x,,v]=walk.point(1,z,walk.width(1,z)+gap),r=min(.078+rand()**2*.253,gap*.677);
    const y=groundAt(x,v,-1);
    if(!Number.isFinite(y)||walk.occupied(x,v,r*1.39))continue;
    spur.block(x,y-.023,v,r,r*(.42+.47*rand()),r*1.36,rand()*PI,-.43,.41,.11,0xb1a791,.43);
  }
  // Run the strata out under both end seats. Leave a lower break in the
  // east side where the tree takes root onto the bank above the water.
  for(const [x,z,y,r,h,d,yaw] of [
    [52.654,-43.94,-.164,.627,.64,.522,-.253],
    [51.912,-44.074,-.034,.486,.591,.49,.189],
    [51.346,-43.796,-.42,.504,.555,.529,-.381],
    [50.88,-44.641,-.237,.642,.494,.846,.45],
    [50.385,-44.431,-.651,.482,.42,.611,.33],
    [50.15,-45.423,-.13,.446,.526,.574,.327],
    [49.937,-45.018,-.627,.38,.347,.657,-.07],
    [49.302,-44.838,-1.015,.523,.462,.837,-.223],
    [50.065,-43.628,-.946,.348,.371,.47,.058],
    [50.837,-43.331,-.855,.32,.328,.461,-.439],
    [49.774,-43.369,-1.12,.337,.364,.445,-.693],
    [49.074,-44.053,-1.288,.434,.487,.515,.246],
    [48.321,-44.945,-1.532,.46,.488,.567,.099],
    [40.868,-42.887,.074,.626,.662,.644,-.574],
    [41.489,-43.25,-.293,.559,.582,.483,-.312],
    [41.918,-42.931,-.555,.496,.532,.337,-.158],
    [42.249,-43.516,-.713,.523,.471,.674,-.431],
    [42.636,-43.038,-.991,.381,.397,.493,.29],
    [43.151,-42.817,-1.206,.421,.494,.326,.48],
    [41.172,-44.414,.11,.443,.682,.713,-.396],
    [41.621,-44.706,-.234,.526,.511,.607,-.145],
    [41.723,-45.347,-.47,.492,.422,.551,-.273],
    [40.536,-41.113,-.156,.454,.589,.22,-.125],
    [40.743,-40.02,-.224,.297,.471,.699,-.034],
    [41.238,-39.178,-.405,.314,.42,.614,.087]
  ]){
    const side=x>46?1:-1;
    spur.block(x,y,z,r,h,d,yaw,-.54*side,-.411,.197*side,
      sin(z*3+x*7)<0?0x9b9382:0xae9e89,.479);
  }
  // Survey a root against the ground and the newly cut faces. Reject
  // steep lips where a plant would stick out of a vertical wall.
  function rockBed(rock){
    const {min:lo,max:hi}=rock.build().geometry.boundingBox;
    const top=(x,v)=>x<lo.x||x>hi.x||v<lo.z||v>hi.z?-Infinity:rock.onRock(x,v);
    function surface(x,v){
      const y=groundAt(x,v,-1);
      return max(Number.isFinite(y)?y:-Infinity,top(x,v));
    }
    return {surface,top};
  }
  const ledges=[],upper=rockBed(spur);
  // Broken outcrops flank the turns of the path. Use short shelves under
  // the near-vertical rock and deeper ledges on the open sun-facing slope.
  const turns=forest.geology.outcrop(model,'山坳 · 回湾岸石',3241,'brook');
  for(const [side,z,gap,lift,w,h,d,yaw,tone] of [
    [1,30.074,1.56,1.16,.721,1.087,.918,.13,0x898570],
    [1,30.479,.89,.214,.415,.546,.843,-.08,0x9f917c],
    [1,31.276,1.79,1.456,.801,1.229,1.12,.31,0x8a816d],
    [1,31.74,1.148,.484,.594,.753,1.293,.278,0xa2947d],
    [1,32.439,1.614,.928,.726,.907,.909,.16,0xa89d85],
    [1,32.802,.81,.099,.37,.463,.713,-.16,0x877d67],
    [-1,29.375,.797,.058,.365,.481,.72,-.227,0x787665],
    [-1,30.109,.767,.231,.309,.475,.82,-.024,0x898677],
    [-1,31.243,.903,.263,.451,.611,.723,-.122,0x9e907f],
    [-1,52.722,1.525,.86,.71,.946,1.184,.164,0x948e73],
    [-1,53.076,.842,.138,.443,.485,.89,.035,0x968575],
    [-1,53.82,1.46,.511,.761,.685,1.041,.203,0x99947e],
    [-1,54.62,.862,.028,.425,.413,.627,.144,0xa19582],
    [-1,55.45,1.872,1.23,.746,1.078,1.39,.223,0x8b7e69],
    [-1,55.88,1.264,.483,.527,.677,1.063,.326,0x988b72],
    [-1,56.491,.942,.089,.338,.421,.774,.166,0x807761],
    [1,-6.62,1.054,.373,.492,.628,.91,.467,0x8c8269],
    [1,-6.07,1.711,.889,.787,.994,.991,.515,0x978876],
    [1,-5.58,.804,.128,.369,.423,.814,.476,0x897c68],
    [1,-4.731,1.526,.645,.733,.776,1.15,.246,0x998c77],
    [1,-4.284,.892,.118,.418,.542,.823,.426,0x968f79],
    [1,29.628,.931,.342,.461,.643,.575,.27,0x99927e],
    [1,29.953,1.223,.87,.459,.806,.511,.37,0x9e9582],
    [-1,55.824,.695,.081,.267,.284,.426,.238,0x887e66],
    // Step the exposed bank down around the last willow and east seat.
    [1,53.047,1.779,1.132,.794,1.03,1.183,.163,0x8a8671],
    [1,53.69,1.028,.268,.524,.526,.971,.26,0xa29b87],
    [1,54.33,1.63,.827,.712,.838,1.185,.158,0x958e7d],
    [1,54.97,.827,.096,.356,.383,.643,.057,0x998971],
    [1,55.774,.651,-.037,.321,.297,.449,.157,0x9a9074],
    [1,56.64,.897,.154,.512,.462,.688,.312,0x847867],
    [1,56.94,1.636,.831,.727,.93,.958,.371,0x92876e],
    [1,57.64,1.914,1.41,.817,1.26,.62,.20,0x9c9582],
    [1,57.312,1.176,.368,.529,.694,.495,.124,0x9c947d],
    [1,58.036,2.74,1.807,.486,.983,.428,.115,0x807860],
    // Hold the steep outer roots above the bridge stairs and upstream bend.
    [-1,9.194,1.179,.614,.548,.772,.872,.06,0x918267],
    [-1,9.769,.917,.373,.383,.572,.543,.01,0x928470],
    [-1,10.238,.676,-.011,.281,.363,.618,-.082,0x887962],
    [-1,10.647,1.241,.528,.629,.759,.719,-.165,0x9e937c],
    [-1,11.32,1.502,.825,.594,.898,.842,-.121,0xa79b84],
    [-1,11.768,.803,.184,.334,.495,.734,-.01,0x8f816e],
    [1,-22.82,1.22,.224,.478,.656,.925,.217,0xa89c7d],
    [1,-22.499,1.797,1.025,.711,.962,.881,.334,0x978965],
    [1,-21.894,.982,.178,.413,.53,.623,.252,0x9a8f7c],
    [1,-21.374,1.279,.437,.618,.82,.645,.074,0x938976],
    [1,-20.954,.654,.107,.296,.419,.57,-.116,0x8d826f],
    [1,-20.353,1.161,.588,.517,.763,.816,-.251,0x9e947b],
    // The exposed vein over the sixth bay runs with the S bend.
    [-1,21.798,1.234,.927,.513,1.162,.891,-.68,0x9f9686],
    [-1,22.379,.861,.362,.43,.657,.767,-.59,0x958977],
    [-1,22.728,1.306,1.533,.621,.972,.938,-.5,0x9f9682],
    [-1,22.908,.99,.882,.459,.686,.734,-.482,0x948979],
    [-1,23.46,.742,.159,.296,.369,.573,-.618,0xa29886],
    [-1,24.196,1.496,1.583,.687,1.092,.895,-.72,0x877f71],
    [-1,24.67,1.189,.786,.558,.963,.898,-.77,0x8f8a7b],
    [-1,24.98,.918,.071,.398,.521,.632,-.677,0x948974],
    [-1,25.532,1.298,1.132,.59,1.094,.731,-.593,0x978d7e],
    // Short, separated ribs. Leave the lighter faces of the granite open.
    [-1,46.394,1.756,.976,.691,.935,1.111,-.24,0x918673],
    [-1,46.923,1.197,.132,.408,.427,.69,-.151,0x9b9075],
    [-1,47.46,1.593,.746,.548,.773,.821,-.046,0x9f9482],
    [-1,49.952,1.031,.247,.49,.596,.879,.126,0x837b66],
    [-1,50.723,1.456,.677,.751,.893,.927,.331,0x8f836e],
    [-1,-7.57,1.035,.274,.39,.626,.873,.388,0x807970],
    [-1,-7.179,1.554,1.136,.636,1.16,.95,.309,0x948c7e],
    [-1,-6.625,.836,.15,.377,.46,.796,.216,0x8b8378],
    [-1,-5.943,1.276,.482,.527,.73,.754,.296,0x81786a],
    [-1,-4.487,1.08,.095,.392,.46,.833,.33,0x847e70],
    [-1,-3.892,1.306,.337,.554,.562,.71,.374,0x918674],
    [-1,-20.171,1.407,1.028,.598,1.086,.898,-.325,0x817767],
    [-1,-19.73,1.024,.382,.565,.675,.986,-.484,0x887c69],
    [-1,-19.196,.763,.102,.314,.38,.624,-.24,0x797165],
    [-1,-17.02,.883,.118,.349,.454,.852,-.139,0x8a7b69],
    [1,-25.158,1.212,.37,.525,.592,.987,-.016,0x968b6f],
    [1,-24.501,.844,.076,.377,.419,.758,-.205,0xa69378],
    [1,-23.84,1.029,.092,.436,.399,.821,-.288,0x908267],
    // Exposed bands of granite below the maple and the upstream bend.
    [-1,-13.526,1.507,.857,.682,1.123,.968,.206,0x8c826b],
    [-1,-13.175,.804,.24,.402,.527,.641,.287,0x726959],
    [-1,-12.836,1.219,.533,.467,.69,.898,.482,0x928772],
    [-1,-12.472,.75,.074,.394,.322,.546,.313,0x948774],
    [-1,-11.937,1.484,1.18,.59,1.368,.933,.448,0x776c5e],
    [-1,-11.597,.918,.284,.438,.552,.748,.17,0x8e846e],
    [-1,-10.775,1.294,.551,.47,.724,.88,.55,0x9c957e],
    [-1,-10.283,.746,.011,.254,.308,.405,.425,0x9d927d],
    [-1,-9.984,1.184,.332,.374,.66,.47,.283,0x908673],
    [-1,-9.672,1.415,.792,.491,.964,.733,.455,0x87806e],
    [-1,-9.688,.819,-.042,.266,.401,.519,.481,0x8f8072],
    [-1,-9.071,.935,.109,.394,.442,.437,.554,0xa39985],
    [-1,13.941,.879,.197,.347,.534,.623,-.356,0x8b8069],
    [-1,14.32,1.213,.349,.386,.62,.709,-.476,0x9c937f],
    [-1,14.633,.681,.052,.286,.364,.378,-.314,0x837965],
    [-1,15.016,.826,.173,.285,.453,.535,-.456,0x9c927e],
    [-1,15.631,1.029,.334,.437,.75,.589,-.464,0x8e886f]
  ]){
    const [x,y,v]=walk.point(side,z,walk.width(side,z)+gap);
    turns.block(x,y+lift,v,w,h,d,yaw,-.27*side,.61,.28*side,tone,.56);
  }
  // Slanted ribs climb the two changes of direction below the old parapet.
  // The shelves are staggered so light still reaches the main exposed vein.
  const seams=[
    [36.34,2.51,32.24,.61,1.42,1.19,.081],[36.61,1.35,31.88,.44,1.18,.78,-.17],
    [36.47,3.32,31.14,.47,.742,.718,.02],[36.42,2.61,29.37,.47,.87,1.29,.146],
    [36.62,2.19,28.42,.41,1.11,.92,-.24],[36.58,1.09,28.83,.38,1.25,.617,-.215],
    [36.79,3.12,26.81,.68,.932,1.32,-.528],[37.19,2.56,26.12,.59,1.17,.69,-.623],
    [37.53,1.75,25.97,.387,.72,.54,-.68],
    [38.45,3.24,22.64,.71,1.13,1.52,-.579],[39.22,2.25,22.21,.52,1.148,1.03,-.346],
    [39.72,3.63,20.67,.64,.78,1.35,-.56],[40.13,3.12,20.12,.477,1.129,.973,-.69],
    [40.46,1.62,19.92,.75,1.781,.733,-.45],
    [41.53,2.67,19.29,.616,.962,.836,-.75],[42.35,2.13,18.62,.766,1.66,1.191,-.52],
    [42.75,2.65,18.05,.54,.827,1.077,-.42],[43.07,1.47,17.57,.728,1.202,.83,-.32],
    [42.55,2.41,16.76,.53,.936,.87,.12],[42.96,1.29,16.28,.75,1.42,1.172,-.41],
    [43.52,1.49,15.45,.651,1.063,.864,-.49],[43.53,2.31,14.81,.74,.814,1.181,-.676]
  ];
  for(const [x,y,z,r,h,d,a] of seams){
    const tilt=sin(x*13+z*4);
    const width=r*(.864+.15*tilt),height=h*1.17;
    const u=x-.183*r;
    turns.block(u,y-.212*h,z,width,height,d*(.914+.11*tilt),a,.67,.95*tilt,-.357,tilt>0?0x968b76:0x958e84,.297);
    if(tilt>-.29){
      const toe=u+r*(z>25?.16:.55),run=z+d*(z>25?.29:.52);
      turns.block(toe,y-.774*h,run,r*.518,h*.986,d*.556,a+.21,.28,-.39,-.245,0x867f6f,.335);
    }
  }
  // Longer wedges join the projecting ledges back into the slope.
  for(const [x,y,z,r,h,d,a,skew] of [
    [36.53,1.41,31.02,.391,1.87,.684,.04,-.093],
    [36.65,.96,28.15,.331,1.92,.897,-.047,-.092],
    [37.26,1.12,26.36,.59,1.52,.812,-.54,-.239],
    [39.34,1.71,22.78,.382,1.594,.783,-.44,-.107],
    [39.91,1.82,20.94,.467,1.395,.887,-.426,-.087],
    [40.16,2.04,20.64,.326,1.53,.638,-.273,-.21],
    [42.88,.093,18.771,.733,1.523,1.077,-.477,-.39],
    [43.21,.17,17.83,.716,1.563,1.074,-.461,-.28],
    [43.982,.386,15.43,.559,1.457,.843,-.47,-.315],
    [44.43,1.19,14.81,.491,1.241,1.349,-.48,-.409],
    [44.65,.073,14.93,.634,1.131,.706,-.313,-.266]
  ])turns.block(x,y,z,r,h,d,a,.39,.792,skew,0x898070,.359);
  // The pine beside the ninth bay grows into a split buttress. Let the
  // long diagonal seams meet the vertical vein in the existing wall.
  for(const [along,out,y,r,h,d,a,tone] of [
    [-1.556,-.17,.342,.519,1.016,.714,.186,0x898070],
    [-1.016,.137,-.178,.431,.796,.581,.29,0x9d927e],
    [-.504,.129,.366,.617,.843,.601,.744,0x9e957e],
    [.209,.124,.394,.616,.721,.975,.543,0x948675],
    [.326,.417,-.431,.548,.584,.866,.19,0x8b836e],
    [1.37,-.079,-.301,.411,.679,.693,.892,0x958c78],
    [1.797,.483,-.787,.317,.478,.525,.119,0x998c72],
    [1.76,-.316,1.19,.374,.525,.41,.884,0x827c71],
    [2.282,.112,.114,.594,.844,.72,.334,0xa69987],
    [-.793,-.52,1.64,.431,.732,.592,.252,0x8b8274],
    [-1.943,-.345,1.273,.413,.67,.557,.238,0xa4967f],
    [-.48,.794,-.538,.278,.645,.494,.66,0x9a8e7c],
    [.42,.808,-.779,.391,.435,.669,.353,0x908374]
  ]){
    const x=43.4+.486*along+.874*out,z=-7.835+.874*along-.486*out;
    turns.block(x,y,z,r,h,d,a,.42,.355,-.23,tone,.344);
  }
  // Low shelves catch the soil of the trees across from the west pine.
  // Follow the long folds in this bank, dropping the last ledge beneath
  // the willow so the turn at the nineteenth bay stays in view.
  for(const [x,y,z,r,h,d,yaw,tone] of [
    [54.179,.004,-14.784,.351,.577,.661,.435,0x928978],
    [53.69,-.378,-14.836,.464,.626,.56,.352,0x9d9279],
    [54.141,-.206,-14.317,.398,.526,.579,.53,0x847e6c],
    [53.879,-.736,-13.895,.424,.604,.917,.28,0xa09983],
    [53.258,-1.347,-13.493,.334,.464,.49,.19,0x8b806e],
    [53.934,.021,-12.371,.46,.416,.51,.358,0x9d907f],
    [53.446,-.731,-12.21,.378,.661,.766,.247,0x958a74],
    [53.325,-1.112,-11.76,.373,.343,.57,.731,0x807561],
    [53.239,-1.183,-12.68,.261,.373,.494,.212,0xab9d84],
    [54.075,-.542,-11.689,.351,.384,.595,.619,0x978977],
    [54.499,-.962,-10.801,.404,.519,.781,.744,0x958979],
    [54.824,-.53,-10.651,.352,.757,.496,.455,0x948876],
    [55.361,-.761,-10.239,.471,.712,.663,.408,0x8d8270],
    [55.549,-1.253,-9.611,.446,.48,.672,.219,0x94867a],
    [54.298,.362,-13.117,.389,.573,.673,.245,0x8d8575],
    [54.126,-.206,-13.181,.412,.747,.564,.722,0x857c6c],
    [54.637,.578,-13.729,.273,.36,.418,.211,0x817d6c],
    [54.661,-.624,-11.342,.324,.351,.496,.194,0xa09683],
    [54.942,-.821,-10.218,.233,.348,.444,.655,0x978f74],
    [54.791,-1.34,-10.065,.192,.313,.469,.371,0xac9c7c]
  ])turns.block(x,y,z,r,h,d,yaw,-.66,.591,.263,tone,.498);
  const bend=rockBed(turns);
  function rootOnShelf(bed,side,at,gap,r){
    const [x,deck,v]=walk.point(side,at,walk.width(side,at)+gap);
    if(walk.occupied(x,v,r)||forest.willowRoots.some(([u,w,d])=>hypot(x-u,v-w)<d+r*.68))return;
    const {surface}=bed,y=surface(x,v);
    if(!Number.isFinite(y)||y>deck+3.65||y<deck-.32)return;
    if(y-deck>.36&&(y-surface(x-side*.117,v)>.128||abs(y-surface(x,v+.12))>.143))return;
    return [x,y-.026,v];
  }
  const ledgeRoots=[[1,30.24],[1,31.64],[1,32.523],[-1,29.504],[-1,30.906],[-1,31.529],
    [-1,52.572],[-1,53.171],[-1,54.968],[-1,55.812],[-1,56.233],[-1,56.97],
    [1,-6.694],[1,-5.702],[1,-4.49],[1,-4.02],
    [1,53.452],[1,54.568],[1,55.24],[1,56.718],[1,57.49],[1,58.514],
    [-1,9.379],[-1,10.326],[-1,11.493],[1,-22.633],[1,-21.631],[1,-20.726],
    [-1,21.848],[-1,22.525],[-1,23.434],[-1,24.271],[-1,25.164],
    [-1,46.539],[-1,47.364],[-1,49.977],[-1,50.7],
    [-1,-7.415],[-1,-6.068],[-1,-4.46],[-1,-20.016],[-1,-19.059],[-1,-16.917],
    [-1,-13.5],[-1,-12.695],[-1,-11.89],[-1,-10.92],[-1,-10.278],[-1,-9.63],[-1,-8.795],[-1,-8.13],[-1,-7.697],[-1,-9.224],[-1,14.204],[-1,15.179],
    [1,-25.145],[1,-24.33],[1,-23.68],[1,-13.526],[1,-12.382],[1,-11.609],
    [1,-10.926],[1,-9.692],[1,-9.313],[1,-8.746],[1,-8.058]];
  for(const z of [-42.24,-41.51,-40.3,-39.03,-38.82,-36.58,-35.74,-33.81,-32.31,-31.72,-28.95,-28.24,-27.32]){
    for(let i=0;i<22;i++){
      const at=z+(rand()-.5)*1.62,gap=.294+rand()*(i%4?1.38:2.1);
      const r=min(gap-.092,.17+rand()*.434);
      const p=rootOnShelf(upper,1,at,gap,r);
      if(!p||p[1]>walk.level(at)+2.894)continue;
      if(i%5===0&&r>.28&&ledges.length<38)ledges.push([p,r]);
      else if(i%3===0)ferns.push([p,r*.621,r*(.698+.367*rand()),pick([0x9bb75e,0xdae78b,0xcbd677,0xbacf74])]);
      else if(i%3===1)foliage.push([p,r,r*(.681+.544*rand()),pick(green)]);
      else sedges.push([p,r*.63,r*(.34+.47*rand()),pick(blades)]);
    }
  }
  for(const [side,z] of ledgeRoots){
    seed=60376+Math.floor(330*z)+2169*side;
    const span=side<0&&z>28&&z<35?.644:2.21;
    for(let i=0;i<35;i++){
      const at=z+(rand()-.5)*1.67,gap=.271+rand()*span;
      const r=min(gap-.112,.183+rand()*.382);
      const p=rootOnShelf(bend,side,at,gap,r);
      if(!p)continue;
      if(i%7===0&&r>.28)ledges.push([p,r]);
      else if(i%3===0)ferns.push([p,r*.658,r*(.78+.58*rand()),pick([0xaac964,0xdbe583,0xadd780])]);
      else if(i%3===1)foliage.push([p,r,r*(.611+.68*rand()),pick(green)]);
      else sedges.push([p,r*.583,r*(.38+.58*rand()),pick(blades)]);
    }
  }
  settlePoses(firstSpur);
  // Pockets near the upstream seats. A fern can arch over a lip but its
  // centre must land on soil or on a shelf wide enough for the root.
  const firstSeat=[foliage.length,sedges.length,ferns.length];
  seed=35887;
  for(const [u,w,wide] of [
    [52.59,-43.78,.64],[51.09,-43.91,.67],[50.11,-44.46,.76],
    [49.38,-45.11,.84],[49.14,-44.06,.51],[50.436,-43.233,.61],
    [40.98,-42.688,.59],[41.712,-43.572,.65],[42.631,-43.395,.53],
    [41.034,-44.612,.84],[40.28,-41.038,.58],[40.78,-39.41,.46],
    [41.37,-38.21,.56],[55.82,-35.233,.57],[56.67,-34.47,.646]
  ]){
    for(let j=0;j<15;j++){
      const a=rand()*2*PI,d=wide*sqrt(rand()),x=u+d*cos(a),v=w+d*sin(a);
      const r=.14+rand()*.346;
      if(walk.occupied(x,v,r+.081))continue;
      const y=upper.surface(x,v);
      if(!Number.isFinite(y)||y< -1.47||y>1.96)continue;
      if(y-upper.surface(x+(x>46?-.09:.09),v)>.159||abs(y-upper.surface(x,v+.094))>.196)continue;
      const p=[x,y-.019,v];
      if(j===1||j===11)ledges.push([p,r,6437+Math.round(x*69-v*371),j===1&&v< -40]);
      else if(j%3===0)foliage.push([p,r,r*(.741+.451*rand()),pick(green)]);
      else if(j%3===1)sedges.push([p,r*.7,r*(.51+.29*rand()),pick(blades)]);
      else ferns.push([p,r*.642,r*.91,pick([0xa4bc68,0xc7d97e,0xaac86d])]);
    }
  }
  for(const [x,v,r] of [
    [50.46,-43.12,.384],[50.611,-43.455,.335],[50.323,-43.383,.276],
    [41.528,-42.618,.383],[40.546,-41.433,.293],[40.387,-40.143,.291],
    [41.011,-39.203,.38],[52.473,-43.735,.313],[51.49,-43.739,.345]
  ]){
    if(walk.occupied(x,v,r+.045))continue;
    const h=upper.surface(x,v);
    if(Number.isFinite(h))ledges.push([[x,h-.028,v],r,1843+Math.round(x*357),true]);
  }
  settlePoses(firstSeat);

  // Place tufts on the finished upper surfaces. Skip sharp drops and the
  // neighbouring clearing, and keep the same random stream for the lower bank.
  const firstSeam=[foliage.length,sedges.length,ferns.length];
  seed=182626;
  for(const [x,y,z,r,h,d,a] of seams){
    for(let j=0;j<39;j++){
      const u=(rand()-.21)*r*1.27,v=(rand()-.5)*d*1.66;
      const px=x+u*cos(a)+v*sin(a),pz=z+v*cos(a)-u*sin(a);
      const top=bend.top(px,pz);
      if(top<y-h||top>4.59||top<groundAt(px,pz,-1)+.031||top-bend.top(px+.081,pz)>.114||
        abs(top-bend.top(px,pz+.095))>.118||hypot(px-38.9,pz-24.4)<1.59)continue;
      const p=[px,top-.019,pz],s=.175+rand()*.48;
      if(j%9===0&&s>.28)foliage.push([p,s*1.33,s*1.24,pick([0xc2d481,0xead876,0xb6c576])]);
      else if(j%3===0)ferns.push([p,s*.556,s*(.71+.54*rand()),pick([0xc3bd76,0x9cae51,0xcee28d])]);
      else if(j%3===1)foliage.push([p,s,s*(.69+.467*rand()),pick(green)]);
      else sedges.push([p,s*.7,s*.583,pick(blades)]);
    }
  }
  // Fan low ferns down the shallow runnel beside the east steps.
  for(const [z,span] of [[-5.02,.58],[-3.984,.61],[-3.231,.37],[-1.86,.51],[-.872,.46],[.449,.5]]){
    for(let j=0;j<13;j++){
      const at=z+span*(rand()+rand()-1),gap=.246+rand()*.466,r=min(.17+rand()*.287,gap-.111);
      const p=rootOnShelf(bend,1,at,gap,r*.73);
      if(!p||p[0]>57.546||p[1]>walk.level(at)+.28||p[2]>1.19)continue;
      if(j%4===1)sedges.push([p,r*.68,r*.76,pick(blades)]);
      else if(j%4===2)foliage.push([p,r,r*.73,pick(green)]);
      else ferns.push([p,r*.641,r*(.67+.387*rand()),pick([0x9eb943,0xb5c679,0x98c27f])]);
    }
  }
  settlePoses(firstSeam);
  seed=restoreSeed;
  // Roots on steep rock need a ledge under the downhill side of the crown.
  // Survey the ground plants only. The other roots already follow
  // the geometry of the cut banks, using the fitted shelves above.
  const toes=forest.geology.outcrop(model,'山坳 · 根际岩层',3816,'brook');
  const pockets=[];
  for(const [group,n] of [[foliage,original[0]],[ferns,original[2]]]){
    for(let i=0;i<n;i++){
      const plant=group[i],[[x,y,v],r,h]=plant;
      const q=walk.locate(x,v);
      if(!q||r<.14||max(upper.top(x,v),bend.top(x,v))>y+.066)continue;
      const {side,z,d}=q,gap=d-walk.width(side,z);
      if(group===foliage){
        plant[1]=min(gap-.07,r*(1.38+.127*sin(x*29+v*7)));
        plant[2]=min(h,r*(1.57+.418*cos(x*16-v*3)));
      }
      if(y<walk.level(z)+.27)continue;
      const [u,,w]=walk.point(side,z,d-r*.59);
      const drop=y-max(upper.surface(u,w),bend.top(u,w));
      if(drop<.19)continue;
      const a=sin(x*13.56+v*16.67),b=cos(x*9.97-v*7.19);
      const width=min(gap*.434,.827*r+.012);
      const deep=min(.71*drop,.19+.83*r)*(.84+.16*b);
      const [ax,,az]=walk.point(side,z-.147,d),[bx,,bz]=walk.point(side,z+.147,d);
      const yaw=Math.atan2(bx-ax,bz-az)+.18*a;
      const length=min(gap*.625,width*(1.52+.32*b));
      const top=y+.018+.039*b;
      toes.block(x,top-deep,v,width,deep,length,yaw,-.37*side,.47*a,.14*side,
        b>.3?0x857c67:a>.27?0x706d5a:0x948774,.54);
      plant[1]=min(gap-.083,r*(1.19+.09*a));
      plant[2]=min(h,r*(1.357+.19*b));
      pockets.push([plant,side,z,d,width,a]);
    }
  }
  // Pin the inland end of each riser into the bank with a buried stone.
  // Skip exposed rock walls and the established steps at the book house.
  const before=seed,footings=[];
  for(const side of [-1,1])for(let i=1;i<walk.grades.length;i++){
    const [at,h]=walk.grades[i],other=walk.grades[i-1][1];
    const lower=min(h,other),higher=max(h,other);
    if(at> -5&&at<11&&side>0)continue;
    seed=49582+i*6619+side*719;
    for(let k=0;k<5;k++){
      const sign=other>h?1:-1;
      const z=at+sign*(k===0?0:k===1?.29:k===2?-.274:.98*(rand()-.44));
      const r=k===0?.134+.048*rand():k===1?.091+rand()*.067:.044+.059*rand();
      const r0=walk.width(side,z);
      const lip=max(r0,walk.width(side,z-2.27*r),walk.width(side,z+2.27*r));
      const d=lip+.053+r*1.49+(k>=2?.137*rand():0);
      const [x,,v]=walk.point(side,z,d);
      const soil=groundAt(x,v,-1);
      if(!Number.isFinite(soil)||soil<lower-.42||soil>higher+.179||max(upper.top(x,v),bend.top(x,v))>higher+.02)continue;
      if(walk.occupied(x,v,r*.98)||forest.willowRoots.some(([a,b,radius])=>hypot(x-a,v-b)<radius*.86))continue;
      const [ax,,az]=walk.point(side,z-.091,d),[bx,,bz]=walk.point(side,z+.091,d);
      const yaw=Math.atan2(bx-ax,bz-az)+.32*(rand()-.5);
      const top=k===0?max(higher+.013+rand()*.08,soil+.082):soil+r*(.52+rand()*.84);
      const height=max(r*.72,.51*(top-soil)+.056);
      toes.block(x,top-height,v,r,height,r*(1.08+rand()*.52),yaw,.29*side,.46,.079*side,
        pick([0xa19378,0x8b846f,0x807966,0x8d9074]),.57);
      if(k===1||!k&&rand()>.52)footings.push([x,v,r]);
    }
  }
  // Narrow shelves tucked against the fissures beside the willow.
  const lips=[];
  for(const [z,gap,lift,r,h,length] of [
    [26.721,.926,.18,.419,.369,.529],[26.464,1.046,.629,.391,.59,.474],
    [29.139,.751,.265,.337,.489,.31],[29.652,.529,.724,.247,.648,.234],
    [30.633,.497,.174,.242,.303,.421],[31.014,.524,.369,.215,.346,.341],
    [31.217,.416,.687,.185,.272,.271],[32.72,.629,.481,.295,.392,.437],
    [35.3,.643,.28,.267,.414,.374],[35.71,.489,.817,.204,.376,.248],
    [38.497,.36,.473,.149,.394,.249],[38.736,.578,.207,.245,.346,.318],
    [39.183,.636,.448,.307,.367,.458],[42.061,.763,.119,.407,.314,.444],
    [43.497,.912,.319,.398,.467,.496],
    [31.487,.391,.239,.165,.213,.248],[31.756,.317,.073,.133,.167,.241],
    [38.329,.279,.712,.102,.189,.223],[35.938,.485,.298,.234,.293,.324]
  ]){
    const d=walk.width(-1,z)+gap,[x,y,v]=walk.point(-1,z,d);
    const [a,,b]=walk.point(-1,z-.11,d),[u,,w]=walk.point(-1,z+.11,d);
    const tilt=sin(17*z);
    toes.block(x,y+lift-h,v,r,h,length,Math.atan2(u-a,w-b)+.104*tilt,
      .49,.69*tilt,-.092,tilt>0?0x897f66:0x9d8b73,.45);
    lips.push([z,d,lift,r]);
  }
  // Tie the foot of the leaning pine into two overlapping courses of
  // rock. The long axes follow the bend outside the reading bay.
  for(const [z,d,top,r,h,l,turn] of [
    [43.249,3.709,1.485,.488,.588,.537,-.582],
    [42.968,3.248,.933,.353,.565,.469,-.604],
    [42.669,2.976,.572,.298,.614,.448,-.593],
    [43.582,3.354,.914,.31,.522,.48,-.521],
    [42.504,3.462,1.485,.354,.641,.401,-.586],
    [42.283,3.157,.837,.415,.613,.467,-.458],
    [41.407,2.841,.561,.319,.377,.536,-.634],
    [41.214,2.356,.243,.263,.328,.382,-.294]
  ]){
    const [x,y,v]=walk.point(1,z,d);
    toes.block(x,y+top-h,v,r,h,l,turn,-.651,.741,.165,
      z>43?0x998966:0x857a6a,.489);
  }
  for(const [z,d,top,r,h,l] of [
    [32.385,2.216,.927,.253,.633,.341],
    [32.645,2.213,1.045,.227,.72,.269],
    [34.544,2.35,1.217,.329,.382,.492],
    [35.403,2.532,1.389,.336,.489,.455],
    [35.897,2.751,.902,.244,.528,.415],
    [35.222,2.326,.566,.289,.367,.344],
    [35.016,2.056,.293,.258,.391,.261],[34.742,2.273,.837,.32,.398,.336],
    [35.717,2.456,.843,.183,.279,.247]
  ]){
    const [x,y,v]=walk.point(-1,z,d);
    toes.block(x,y+top-h,v,r,h,l,-.241,.664,.726,-.21,0x877962,.589);
  }
  seed=before;
  if(pockets.length||footings.length||lips.length){
    const ledge=rockBed(toes);
    for(const [z,d,lift,r] of lips){
      const at=z+.17*r*sin(z*13);
      for(const k of [.56,.27,.79]){
        const offset=d-k*r;
        const [x,y,v]=walk.point(-1,at,offset),top=ledge.top(x,v);
        const span=min(.459,1.42*r,offset-walk.width(-1,at)-.103);
        if(top<y+lift-.157||top>y+lift+.188||span<.137||
           walk.occupied(x,v,span)||top<bend.surface(x,v)+.016)continue;
        ledges.push([[x,top-.014,v],span,Math.round(z*2643)]);
        break;
      }
    }
    // In the thin strip behind bays 03–06 the high rock can cover the
    // ground survey. Grow only on a surveyed shelf, clear of the path.
    const stripSurface={surface:(x,v)=>max(bend.surface(x,v),ledge.top(x,v))};
    const strip=[foliage.length,sedges.length,ferns.length];
    for(const [at,span,width,height] of [
      [25.59,.38,.44,.76],[26.82,.57,.79,.82],[29.19,.26,.49,.55],
      [30.18,.31,.34,.427],[31.04,.23,.27,.47],[32.83,.66,.45,.91],
      [34.913,.6,.54,.71],[35.53,.29,.41,.68],[38.812,.44,.42,.89],
      [39.49,.37,.54,.48],[41.534,.51,.58,.598],[43.963,.437,.51,.716]
    ]){
      seed=8329+Math.round(at*1137);
      for(let i=0;i<11;i++){
        const z=at+span*(2*rand()-1),gap=.223+(width-.144)*rand();
        const r=min(gap-.129,.197+.28*rand());
        const p=rootOnShelf(stripSurface,-1,z,gap,r);
        if(!p||r<.122)continue;
        const [x,y,v]=p;
        let clear=true;
        for(let k=0;k<8;k++){
          const a=k*PI/4;
          if(walk.occupied(x+r*cos(a),v+r*sin(a)))clear=false;
        }
        if(!clear)continue;
        const near=boards.some(([a,b])=>hypot(x-a,v-b)<1.36+r*.65);
        const h=min((near ? .595 : 1.42)+walk.level(z)-y,height*(.69+.54*rand()));
        if(h<.181)continue;
        if(i%3===0)ferns.push([p,r*.72,min(h,r*1.74),pick([0xb3d666,0xe3df8a,0xc0dc7b])]);
        else if(i%3===1)foliage.push([p,r,min(h,r*2.14),pick([0x739331,0x86a046,0x517731,0x7e9d36])]);
        else sedges.push([p,r*.79,min(h*.62,r*1.35),pick(blades)]);
      }
    }
    settlePoses(strip);
    // Small strata at the foot of the two maples bridge the rock faces
    // and the soil. Keep their entire projection off the stone walk.
    const accents=[foliage.length,sedges.length,ferns.length];
    let serial=36079;
    for(const [side,z,half,gap,reach,scale] of [
      [-1,32.46,.356,.302,.46,.698],[-1,33.07,.386,.191,.34,.476],
      [-1,33.65,.348,.463,.518,.565],[-1,34.28,.453,.329,.646,.666],
      [-1,35.34,.415,.309,.519,.785],[-1,35.82,.332,.271,.312,.588],[-1,34.978,.249,.281,.445,.495],
      [1,39.45,.503,.414,.77,.574],[1,40.015,.383,.641,.419,.828],
      [1,40.66,.47,.246,.648,.487],[1,41.71,.468,.533,.646,.684],
      [1,42.379,.496,.496,.79,.845],[1,42.96,.487,.445,.718,.588],[1,43.51,.251,.623,.644,.437]
    ]){
      seed=372494+side*10347+Math.round(z*643);
      const roots=[];
      for(let i=0;i<46&&roots.length<11;i++){
        const at=z+(2*rand()-1)*half,offset=gap+rand()*reach;
        const r=min(offset-.15,scale*(.45+.54*rand()));
        if(r<.167)continue;
        const p=rootOnShelf(stripSurface,side,at,offset,r);
        if(!p)continue;
        const [x,y,v]=p;
        if(roots.some(([a,b,c])=>hypot(x-a,v-c)<.139&&abs(y-b)<.135))continue;
        if(boards.some(([a,b])=>hypot(x-a,v-b)<1.29+r))continue;
        let clear=true;
        for(let j=0;j<8;j++){
          if(walk.occupied(x+r*cos(j*PI/4),v+r*sin(j*PI/4),.037))clear=false;
        }
        if(!clear)continue;
        const h=min(r*(1.216+.477*rand()),scale*1.038);
        roots.push(p);
        if(roots.length===1||roots.length===6)ledges.push([p,r*.986,serial++,r>.288&&y<walk.level(at)+1.19]);
        else if(i%3===0)ferns.push([p,r*.677,h*.845,pick([0xe3ed8b,0xd9e194,0xa1c154])]);
        else if(i%3===1)foliage.push([p,r,h,pick([0x94a84b,0xb2b955,0x87aa43,0x6c982b])]);
        else sedges.push([p,r*.821,h*.537,pick(blades)]);
      }
    }
    for(const [side,z,d,r] of [[-1,34.396,2.393,.376],[-1,35.255,2.55,.293],[-1,35.568,2.548,.355],[-1,35.803,2.574,.237],[-1,32.547,2.191,.227],
      [1,42.681,2.955,.276],[1,42.478,3.377,.42],[1,43.443,3.41,.25],[1,41.36,2.754,.399]]){
      const [x,y,v]=walk.point(side,z,d),top=ledge.top(x,v);
      if(top>y+.132&&top>stripSurface.surface(x,v)-.023)ledges.push([[x,top-.022,v],r,serial++,z>34.65&&z<42.611]);
    }
    settlePoses(accents);
    seed=before;
    for(const [x,v,r] of footings){
      const top=ledge.top(x,v);
      if(top>groundAt(x,v,-1)+.028)ledges.push([[x,top-.018,v],r*1.032]);
    }
    for(const [plant,side,z,d,width,a] of pockets){
      const p=plant[0],y=ledge.surface(p[0],p[2]);
      p[1]=y-.019;
      if(a>.22&&width>.183){
        const [x,,v]=walk.point(side,z+.18*width,d-.38*width);
        const top=ledge.top(x,v);
        if(top>y-.15&&top<y+.08)ledges.push([[x,top-.023,v],width*.836]);
      }
    }
  }
  // Arched sprays use the same leaf atlas as the broadleaf trees.
  function shape(grass){
    const xyz=[],uv=[],rgb=[],idx=[];
    for(let i=0;i<(grass?13:11);i++){
      const a=i*2.39996,along=grass ? .55+.37*rand():.86-.055*i;
      const height=grass ? .65+.34*rand():.44+i*.055;
      const width=grass ? .022+.047*rand():.24+.14*rand();
      const u=.125+.25*(i%4),v=.25*(i%3);
      for(let j=0;j<=2;j++){
        const f=j*.5,reach=.017+along*f*(.35+.65*f);
        const y=height*(f+.12*j*(2-j))-(grass ? (.16+.168*sin(i*2.14))*f*f:0);
        const k=xyz.length/3;
        for(const sign of [-1,1]){
          const dx=width*sign*(grass?[.43,1,.017][j]:[.26,.84,.952][j]);
          xyz.push(reach*cos(a)-dx*sin(a),y+dx*.14,reach*sin(a)+dx*cos(a));
          uv.push(u+.12*sign,v+.004+.242*f);
          const light=[.25,.82,1.37][j];
          rgb.push(light,light,grass?light*.69:light);
        }
        if(j)idx.push(k-2,k-1,k,k-1,k+1,k);
      }
    }
    const g=new T.BufferGeometry();
    for(const [name,data,n] of [['position',xyz,3],['color',rgb,3],['uv',uv,2]])
      g.setAttribute(name,new T.BufferAttribute(new Float32Array(data),n));
    g.setIndex(idx);g.computeVertexNormals();
    return g;
  }
  function patch(items,g,map,name){
    if(!items.length)return;
    const m=new T.MeshLambertMaterial({map:map||null,vertexColors:!!g.attributes.color,
      side:T.DoubleSide,alphaTest:map ? .29:0,emissive:0x070b03});
    const mesh=new T.InstancedMesh(g,m,items.length);
    let count=0;
    items.forEach(([[x,y,z],r,h,col,[spread,heading,light]=[rand(),rand(),rand()]])=>{
      // Skip old shoots now buried in the new cut without changing the
      // random sequence for the next bank.
      if(max(upper.top(x,z),bend.top(x,z))>y+.066)return;
      const i=count++;
      pose.position.set(x,y-.075*h,z);
      pose.scale.set(r,h,r*(.77+.23*spread));
      pose.rotation.y=heading*2*PI;
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      mesh.setColorAt(i,tint.setHex(col).multiplyScalar(.86+.61*light));
    });
    mesh.count=count;
    mesh.computeBoundingSphere();mesh.name='东溪 · '+name;
    mesh.receiveShadow=true;mesh.raycast=()=>{};
    model.add(mesh);plants.register(mesh);
  }
  patch(foliage,shape(false),forest.maps.hardwood,'石壁矮灌丛');
  patch(sedges,shape(true),null,'石隙山草');
  // Keep these ferns in the shaded fissure behind the foot of bay 20.
  for(const [x,v,r,h,heading] of [[55.19,-9.614,.197,.234,.41],[55.237,-9.433,.143,.133,.86]]){
    const y=bend.top(x,v);
    if(Number.isFinite(y)&&!walk.occupied(x,v,r))
      ferns.push([[x,y-.015,v],r,h,0xd0df73,[.53,heading,.96]]);
  }
  // Ferns spill out on the landward side of the walk between the short roots.
  for(const [x,z,,short] of forest.willowRoots){
    if(!short)continue;
    const spot=walk.locate(x,z);
    const [fx,,fz]=walk.point(spot.side,spot.z,0);
    const front=Math.atan2(fz-z,fx-x);
    for(const a of [-1.143,-.58,.18,.783,1.26]){
      const r=.112+.049*(1+sin(z+9.64*a));
      const d=spot.d-walk.width(spot.side,spot.z)-.224+.067*sin(z*41+a);
      const px=x+d*cos(front+a),pz=z+d*sin(front+a);
      const y=groundAt(px,pz,-1);
      if(!Number.isFinite(y)||walk.occupied(px,pz,r*.884))continue;
      ferns.push([[px,y-.018,pz],r,r*1.34,0xb5c961,[.63,.34*a,.73+.23*cos(z+a)]]);
    }
  }
  patch(ferns,forest.meshes.fern[0].g,forest.maps.fern,'山蕨');
  return ledges;
}

  // The river-facing joints collect mist. The centre of the same slab
  // dries in the sun and is polished by footsteps. Do not tint the house,
  // bridge or the stone feet that use the shared architectural material.
  function dressPaving(mesh,T,maps,course,bays,boardSize){
    // Use a single board frame for each paving block so interpolation stays
    // continuous across the bevels. No contact decals above the walking surface.
    const p=mesh.geometry.attributes.position,uv=new Int16Array(p.count*2);
    for(const [from,to,bay] of bays){
      const [x,z,yaw]=bay,u=Math.cos(yaw),v=Math.sin(yaw);
      for(let j=from;j<to;j++){
        const dx=p.getX(j)-x,dz=p.getZ(j)-z;
        uv[2*j]=Math.round(8192*(dx*u-dz*v));
        uv[2*j+1]=Math.round(8192*(dx*v+dz*u));
      }
    }
    mesh.geometry.setAttribute('boardSpace',new T.BufferAttribute(uv,2));
    const material=mesh.material=mesh.material.clone();
    mesh.geometry.setAttribute('course',new T.BufferAttribute(Uint8Array.from(course,x=>Math.round(255*x)),4,true));
    material.name='东溪 · 青石板';
    material.customProgramCacheKey=()=>'creek-stone-9-'+boardSize;
    material.onBeforeCompile=s=>{
      s.uniforms.slate={value:maps.rock};
      s.uniforms.umber={value:maps.soil};
      s.uniforms.flake={value:maps.jointsN};
      s.uniforms.stoneShade={value:maps.shade};
      const varying='varying vec2 bay,wallUV; varying vec3 slabP; varying vec4 slab; varying float upper;\n';
      s.vertexShader='attribute vec2 boardSpace; attribute vec4 course; '+varying+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        bay=boardSpace/8192.;
        slabP=(modelMatrix*vec4(position,1.)).xyz;
        wallUV=vec2(abs(normal.x)>abs(normal.z)?slabP.z:slabP.x,slabP.y);
        slab=vec4(course.xy,course.zw*2.5); upper=abs(normal.y);`);
      s.fragmentShader='uniform sampler2D slate,umber,flake,stoneShade; '+varying+s.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          // The top projection collapses into streaks on some vertical
          // faces around a bend. Sample the block along its long axis.
          vec2 st=mix(wallUV*vec2(1.13,1.38),slabP.xz+slabP.y*vec2(-.47,.73),smoothstep(.18,.68,upper));
          vec2 ends=min(slab.xy,1.-slab.xy);
          float joint=min(ends.x,ends.y);
          float topFace=smoothstep(.62,.97,upper);
          float top=topFace*smoothstep(.11,.39,min(slab.z,slab.w));
          vec3 tone=texture2D(slate,st*.82).rgb;
          float mineral=dot(tone,vec3(.25,.58,.17));
          float fault=texture2D(flake,st*.55+tone.gb*.055).b;
          float dust=texture2D(umber,st*.47+tone.rg*.17).g;
          float flint=texture2D(slate,st*4.15+vec2(.43,.753)).g;
          float chip=1.-smoothstep(.015,.121,joint+.187*(flint-.11)+.166*(fault-.56));
          float edge=1.-smoothstep(.027,.24,joint+.141*(mineral-.13));
          float wear=top*(1.-edge);
          float shore=1.-smoothstep(.025,.42,min(slab.z,slab.w));
          float spray=1.-smoothstep(.14,.76,slabP.y+2.19+.019*slabP.z+mineral-.15);
          float stain=smoothstep(.066,.219,dust*.67+.34*mineral+.29*flint);
          float moss=smoothstep(.19,.33,dust*.65+mineral*.51+.17*flint+.08*edge+.04*chip)
            *clamp(.68*shore+.30*spray+.31*edge-.38*wear,0.,.89);
          vec3 stone=diffuseColor.rgb;
          stone*=mix(vec3(.76,.887,1.03),vec3(1.08,1.005,.926),stain);
          stone*=clamp(.716+1.08*mineral+1.16*flint+.093*fault,.627,1.34);
          float fleck=smoothstep(.28,.49,dust+.33*fault+.34*flint);
          stone*=1.-.045*edge-.047*chip-.109*shore+.049*wear;
          stone=mix(stone,vec3(.46,.39,.305)*(.757+flint),.37*chip*fleck*topFace);
          stone*=1.-.16*(1.-smoothstep(.09,.57,fault));
          stone=mix(stone,vec3(.077,.094,.028)*(.48+3.22*flint+2.47*dust),moss);
          // The worn lip faces the sun. Deepened joints collect dark silt
          // and only the damp sections of the riser carry bands of moss.
          float run=smoothstep(.012,.38,min(slab.z,slab.w));
          float centre=1.-smoothstep(.082,.56,abs(slab.z-.742)+.057*(fault-.5));
          float riser=1.-smoothstep(.18,.72,upper);
          float ledge=1.-smoothstep(.011,.077,joint+.213*(flint-.1)+.058*(fault-.61));
          float damp=clamp(.68*shore+.63*riser+.37*edge+.22*spray-.46*wear,0.,1.);
          float fissure=smoothstep(.134,.284,mineral*.56+flint*.32+dust*.63+.13*(fault-.44));
          vec3 turf=mix(vec3(.037,.054,.016),vec3(.214,.242,.068),smoothstep(.046,.259,dust+.29*flint));
          stone=mix(stone,turf*(.43+3.72*flint+.72*mineral),damp*fissure*.59);
          float bevelSeam=1.-smoothstep(.004,.03,ends.x+.031*(flint-.13));
          float footShade=smoothstep(.29,.715,slab.y+.048*(fault-.5));
          stone*=1.-riser*(.113+.069*edge+.243*footShade+.259*bevelSeam)-ledge*(.037+.079*damp)-.088*shore;
          // Small flakes have broken away at the outer corners. Keep the
          // central walking surface and the joints at the pedestals clear.
          float riverLip=1.-smoothstep(.045,.161,slab.z);
          float loss=riverLip*(1.-smoothstep(.025,.099,ends.x+.052*(fault-.47)+.24*(flint-.126)));
          stone*=1.-loss*(.114+.224*fissure+.083*ledge);
          stone+=riverLip*topFace*(1.-loss)*chip*vec3(.047,.035,.019)*smoothstep(.52,.77,fault);
          float grout=ledge*topFace*run*clamp(.28+1.03*fissure,0.,1.);
          stone=mix(stone,turf*(.44+3.35*flint+1.04*mineral),.34*grout);
          stone+=topFace*run*vec3(.014,.012,.011)*(.39+.61*centre)*(.56+flint*3.);
          float lip=(1.-smoothstep(.01,.095,ends.x+.06*(flint-.12)))*centre*run;
          stone+=vec3(.066,.057,.042)*lip*smoothstep(.14,.86,upper)*(.34+2.05*flint+1.38*dust);
          diffuseColor.rgb=stone*(1.-spray*.268);
          float contact=texture2D(stoneShade,slabP.xz*(14./2048.)+.5).r;
          diffuseColor.rgb*=mix(.575,1.,contact);
          vec2 q=abs(vec2(abs(bay.x)/${boardSize.toFixed(4)}-.64,bay.y))-vec2(.103,.117);
          float dist=length(max(q,0.))-.013;
          float shadow=1.-smoothstep(-.008,.075,dist);
          float under=1.-smoothstep(-.006,.064,dist+.087*(flint-.13)+.12*(dust-.156));
          float dampMoss=under*topFace*smoothstep(.064,.191,flint+.33*dust);
          diffuseColor.rgb=mix(diffuseColor.rgb,turf*(.51+2.14*flint),dampMoss*.78);
          diffuseColor.rgb*=1.-topFace*(.331*shadow+.211*under);
        `)
        .replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          // Soft light from the stream catches the wet block faces,
          // without lifting the seams or the shadow under a stair nose.
          float bankFace=(1.-smoothstep(.008,.075,slab.z))*riser;
          float opening=1.-smoothstep(.012,.108,dot(reflectedLight.directDiffuse,vec3(.26,.61,.13)));
          float reflected=.14;
          #if NUM_DIR_LIGHTS > 0
            reflected=clamp(dot(directionalLights[0].color,vec3(.083,.133,.027)),.08,1.);
          #endif
          // Warm only the sunlit upper surface. Keep vertical risers,
          // shaded joints and the foundations in the cooler creek light.
          float crownLight=topFace*(.37+.63*run)*(.48+.52*contact)*(1.-shadow*.86);
          reflectedLight.directDiffuse*=1.+crownLight*(1.-opening)*vec3(.476,.238,-.018);
          reflectedLight.indirectDiffuse*=1.-crownLight*opening*vec3(.423,.218,.032);
          float seams=clamp(.47+.253*stain+.62*mineral,.26,1.);
          reflectedLight.directDiffuse+=crownLight*(1.-opening)*seams*vec3(.044,.018,.004);
          vec3 bounce=mix(vec3(.047,.064,.06),vec3(.089,.079,.052),stain);
          bounce*=clamp(.38+3.07*flint+1.58*mineral,.48,1.23)*(.39+.61*contact);
          reflectedLight.indirectDiffuse+=bounce*(reflected*bankFace*opening)*
            (1.-.57*bevelSeam-.22*footShade)*(.89-.27*spray);
        `)
        .replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          roughnessFactor=clamp(.966-.22*wear-.42*spray+.11*moss,.36,1.);
        `);
    };
  }

  window.makeCreekPath=function({THREE:T,model,maps,kit,forest,groundAt,sites=[],boardSize=1}){
    const {face,finish}=kit(model,'东溪 · 连廊青石与踏步');
    const course=[],bays=[];
    let seed=85309;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const pick=palette=>palette[floor(rand()*palette.length)];
    const flag=[0x919692,0xb5ae9b,0x858b87,0xaca797,0x9d948c,0xbab6a6,0x948e84,0x828b8a,0xaaa190];
    const trim=[0xa7a290,0x97968a,0x999989,0x93968c,0xa19d8c];
    const wall=[0x77786b,0x706e5e,0x88816a,0x77776b,0x777960,0x6d6c60];
    const pos=(side,z,d,y)=>{
      const p=point(side,z,d);
      p[1]=y;
      return p;
    };
    // Clockwise as seen from the river on one bank, reversed on the other.
    function block(side,z0,z1,a,b,c,d,top,bottom,col,edge,bevel,j0=0,j1=0,j2=0,j3=0,recess=false){
      const A=pos(side,z0+j0,a,top),B=pos(side,z1+j1,b,top),C=pos(side,z1+j2,c,top),D=pos(side,z0+j3,d,top);
      const ring=side>0?[A,B,C,D]:[D,C,B,A];
      const d0=width(side,z0),d1=width(side,z1);
      const offsets=[[a,d0-a],[b,d1-b],[c,d1-c],[d,d0-d]];
      if(side<0)offsets.reverse();
      dress(ring,top,bottom,col,edge,bevel,offsets,recess);
    }
    function dress(ring,top,bottom,col,edge,bevel,offsets,recess=false){
      const [A,,C]=ring;
      const crown=ring.map((p,i)=>{
        const v=ring[(i+3)%4],r=ring[(i+1)%4];
        const cut=offsets[i][0]<-.001&&top-bottom<.21&&top-bottom>.11;
        const wear=cut ? .112*Math.pow(.5+.5*Math.sin(p[0]*21.56+16.3*p[2]),2):0;
        const k=.012+rand()*.041+wear,w=.018+rand()*.051+.73*wear;
        return [p[0]+(v[0]-p[0])*k+(r[0]-p[0])*w,top+bevel,p[2]+(v[2]-p[2])*k+(r[2]-p[2])*w];
      });
      for(const pair of offsets)for(let i=0;i<2;i++)pair[i]=clamp(pair[i]/2.5,0,1);
      function mark(i,j,k,l){
        course.push(0,0,...offsets[i],1,0,...offsets[j],1,1,...offsets[k],0,1,...offsets[l]);
      }
      const from=course.length/4;
      mark(0,1,2,3);
      face(col,...crown,'stone');
      // Slope the concealed mortar back beneath the slabs so that its
      // upper edge stays flush even where the nose turns across a bend.
      const bed=ring.map(([x,,z],i)=>{
        const q=ring[i^1],t=recess?.113:0;
        return [mix(x,q[0],t),bottom,mix(z,q[2],t)];
      });
      for(let i=0;i<4;i++){
        const j=(i+1)&3,p=ring[i],q=ring[j];
        mark(j,i,i,j);mark(j,i,i,j);
        face(i%2?col:edge,crown[j],crown[i],p,q,'stone');
        face(edge,q,p,bed[i],bed[j],'stone');
      }
      const cx=(A[0]+C[0])*.5,cz=(A[2]+C[2])*.5;
      const bay=sites.find(([x,z])=>(x-cx)**2+(z-cz)**2<3.24);
      if(bay)bays.push([from,course.length/4,bay]);
    }
    function pave(side,z0,z1,level,index,highStart=false,highEnd=false){
      const length=z1-z0;
      const n=max(1,Math.round(length*hypot(1,slope(side,(z0+z1)/2))/.596));
      const cuts=[z0];
      for(let j=1;j<n;j++)cuts.push(z0+length*(j+.438*(rand()-.5))/n);
      cuts.push(z1);
      // On the flats long flags bridge the joint in the previous course.
      // Treads keep an unbroken nose and a wide centre for a clear footfall.
      const rows=cuts.slice(1).map((z,j)=>{
        const span=max(width(side,cuts[j]),width(side,z));
        if(n===1)return span>1.8?3:2;
        const shift=Math.sin((z+side*9.85)*7.442)+.45*Math.sin(19.77*z);
        return span>1.93?(shift>.65?4:3):shift>.08?3:2;
      });
      // Both stones touching an interior corner inherit one offset. The
      // ends of every step and each change in the number of slabs stay flush.
      function corner(j,k){
        // Neighbouring flags share the same cut where it meets the water.
        if(j>0&&j<n&&k===0)
          return .088*Math.sin(6.732*cuts[j]+.6)+.036*Math.cos(16.93*cuts[j]);
        if(j<=0||j>=n||rows[j]!==rows[j-1]||k===0||k===rows[j])return 0;
        return .093*Math.sin(4.12*cuts[j]+7.72*k+side*32)+.038*Math.cos(cuts[j]*28.21-k*7.331);
      }
      function seam(j,k,count){
        // Stagger the cross joints of neighbouring treads. Keep both
        // ends of a single joint close to parallel even around a bend.
        if(n===1){
          const hand=index%2?1:-1;
          const shift=hand*side*(.121+.033*Math.sin(z0*2.7+6*k))+.023*Math.sin(9.03*cuts[j]+k*2.52);
          return k/count+shift/width(side,cuts[j]);
        }
        const swaying=.22*Math.sin(9.03*cuts[j]+k*2.52+side*30)+.087*Math.cos(cuts[j]*2.7+6*k);
        return (k+swaying*(k===1&&count>2?1.24:1))/count;
      }
      for(let j=0;j<n;j++){
        const a=cuts[j],b=cuts[j+1],m=(a+b)/2;
        const u=width(side,a),v=width(side,b);
        const h=level-.014;
        // Mortared foundation and a full-depth riser at each change of grade.
        block(side,a,b,.017,.017,v-.018,u-.018,h-.006,h-.76,0x998e77,0x716d5e,.002,0,0,0,0,true);
        const courses=rows[j],da=[0],db=[0];
        for(let k=1;k<courses;k++){
          da.push(seam(j,k,courses)*u);db.push(seam(j+1,k,courses)*v);
        }
        da.push(u);db.push(v);
        // Let the upper stones reach the exact grade break. Each
        // joint continues down the riser without breaking the bed.
        const front=j===0&&highStart,back=j===n-1&&highEnd;
        // Thin, worn joints on a landing. Keep the original height of
        // every crown and the deeper bevel of a projecting stair nose.
        const toeA=front?a:a+.0028,toeB=back?b:b-.0028;
        for(let k=0;k<courses;k++){
          const joint=.003+.0014*Math.sin(19.4*m+4.83*k+side*.92);
          const bevel=(front||back) ? .018:.0084+.0027*Math.sin(7.47*m+4.28*k);
          const lip=k===0 ? .038+.031*Math.sin(8.96*m+3*side):0;
          const tilt=lip*.55*Math.cos(5.8*m-side*2.91);
          block(side,toeA,toeB,da[k]+joint-lip-tilt,db[k]+joint-lip+tilt,db[k+1]-joint,da[k+1]-joint,
            level+.002+rand()*.005-bevel,level-.18,pick(flag),pick(trim),bevel,
            corner(j,k),corner(j+1,k),corner(j+1,k+1),corner(j,k+1));
        }
        const count=max(1,Math.ceil((level+2.19+.019*m-.14)/.235));
        for(let t=0;t<count;t++){
          // Break the joints below the flags. Return to the exact ends
          // at each change of grade, leaving a clear stair profile.
          const bond=k=>k===0||k===n||t%2 ? cuts[k] :
            mix(cuts[k],cuts[k+1],.37+.119*Math.sin(1.93*cuts[k]+side*4));
          const start=bond(j),end=bond(j+1);
          const course=level-.138-t*.237;
          const gap=.055+.058*Math.sin(4.43*m+side*.9)+.031*Math.sin(9.22*m);
          const top=t ? course : course+.069+.024*Math.sin(4.54*m+side*.86);
          const out=-.061-rand()*.064-gap/(t+1)+(t===0 ? .058*Math.sin(6.424*m+side*1.965):0);
          block(side,start+.004,end-.004,out,out+.021*Math.cos(m*5.7),.125,.125,
            top,course-.245,pick(trim),pick(wall),.016);
        }
      }
    }
    for(const side of [-1,1]){
      for(let i=0;i<grades.length;i++){
        const [z,h]=grades[i];
        pave(side,z,grades[i+1]?.[0]??end,h,i,
          i>0&&h>grades[i-1][1],i+1<grades.length&&h>grades[i+1][1]);
      }
    }
    // The last steps arrive at level turning bays. The tread shape, rock
    // shelf, bench feet and the planted borders all use the same stations.
    const seats=kit(model,'东溪 · 临水歇脚凳');
    for(const side of [-1,1])for(const dir of [-1,1]){
      const {at,rise,count,run,reach}=landing(side,dir);
      for(let i=0;i<=count;i++){
        const a=at+dir*i*run,b=at+dir*(i===count?reach:(i+1)*run);
        pave(side,min(a,b),max(a,b),level(at)+i*rise,i,i>0&&dir>0,i>0&&dir<0);
      }
      const mid=at+dir*(count*run+reach)*.5,y=level(at)+count*rise;
      const across=dir>0;
      const [x,,z]=point(side,across?at+reach-.267:mid,across?.918:1.627);
      const yaw=Math.atan(slope(side,mid))+(across?Math.PI/2:0),u=Math.cos(yaw),v=Math.sin(yaw);
      const place=(w,h,d)=>[x+u*w+v*d,y+h,z-v*w+u*d];
      const box=(colour,w,h,d,a,b,c,kind)=>seats.box(colour,...place(w,h,d),a,b,c,kind,0,yaw);
      // Warm cedar rests on two dressed granite shoes. No feet occupy the
      // river-side 1.39 metres, even where a bank bends.
      for(const t of [-.438,.438]){
        box(0x797363,0,.056,t,.436,.145,.208,'stone');
        box(0xb2aa96,0,.2,t,.367,.173,.145,'stone');
        box(0x6b3c21,0,.313,t,.398,.073,.135,'wood');
      }
      box(0x68391f,0,.269,0,.082,.097,.99,'wood');
      for(let i=0;i<3;i++){
        const h=(i-1)*.148;
        box([0x91532e,0xa86c3e,0x8a502b][i],h,.379,0,.14,.078,1.259,'wood');
        for(const t of [-.438,.438])
          seats.rod(0xc6954e,place(h,.414,t),place(h,.421,t),.013,.011,'metal',8);
      }
    }
    // Use the same bevels and stone shading as the water-side steps.
    for(const {x0,x1,z0,z1,y} of link){
      const slab=[[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]];
      const w=x1-x0,d=z1-z0;
      const offsets=w>d?[[0,w],[0,w],[w,0],[w,0]]:[[0,d],[d,0],[d,0],[0,d]];
      dress(slab,y,y-.761,pick(flag),pick(wall),.01,offsets);
    }
    seats.finish();
    const parts=finish();
    for(const mesh of parts){
      mesh.userData.creekPromenade=true;
      dressPaving(mesh,T,maps,course,bays,boardSize);
    }
    const plants=creekPlants(T);
    const ledges=plantCreekBack({THREE:T,model,forest,kit,groundAt,walk,plants});
    plantCreekMargins({THREE:T,model,forest,kit,groundAt,walk,plants,ledges});
    return {parts,update:plants.update,inView:plants.inView};
  };

// Scattered pockets of yellow-centred wild daisies, sedges and mossy cobbles.
// Coordinates here are measured along the stream and out from the wet kerb.
function plantCreekMargins({THREE:T,model,forest,kit,groundAt,walk,plants,ledges}) {
  const {sin,cos,min,max,PI}=Math, tau=PI*2, tint=new T.Color();
  let seed;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=list=>list[Math.floor(rand()*list.length)];
  function batch(){
    const xyz=[],rgb=[],idx=[];
    function vertex(x,y,z,colour,light=1){
      tint.setHex(colour);
      xyz.push(x,y,z);rgb.push(tint.r*light,tint.g*light,tint.b*light);
      return xyz.length/3-1;
    }
    function attach(label,material,cull=false){
      if(!idx.length)return;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(new Float32Array(xyz),3));
      g.setAttribute('color',new T.BufferAttribute(new Float32Array(rgb),3));
      g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
      const mesh=new T.Mesh(g,material);
      mesh.name='东溪 · '+label;mesh.receiveShadow=true;
      mesh.raycast=()=>{}; // Neither the flower heads nor cobbles catch board taps.
      model.add(mesh);
      if(cull)plants.register(mesh);
      return mesh;
    }
    return {vertex,idx,attach};
  }
  // Both coordinates use one byte. A zero ordinate denotes an unmarked
  // vertex, positive rows follow leaves and negative rows follow the flowers.
  let veins=new Int8Array(32768);
  function mark(i,u,v){
    const offset=i*2;
    if(offset+1>=veins.length){
      const expanded=new Int8Array(max(veins.length*2,offset+4096));
      expanded.set(veins);veins=expanded;
    }
    veins[offset]=Math.round(u*124);
    veins[offset+1]=Math.round(v*124);
  }
  const bank=batch(),green=batch(),wetRings=[];
  const stone=[0x9c9b88,0x858379,0x818079,0xa39c8a,0x908f85];
  const washed=[0x494f56,0x616063,0x737572,0x626967,0x434649];
  const moss=[0x728031,0x82823f,0x657134,0x959040];
  const leaf=[0x6c8632,0x72852c,0x455f29,0x536e2a,0x819539];

  // Three offset rings. Bury the lowest one below the surface, and grow
  // the sedges in the damp seam near the highest shoulder.
  function cobble(side,z,r,light,plant,foot=0,lip=false){
    const d=lip?-.218+.055*rand():-.324+(rand()-.5)*.13-foot;
    r*=foot?1.19:plant?1.53:1.32;
    const [x,deck,w]=walk.point(side,z,d);
    const water=-2.19-.019*w;
    let bed=groundAt(x,w,-1);
    if(!Number.isFinite(bed))bed=water;
    const crest=max(water+.042,bed)+r*(.45+.83*rand())+(plant ? .024:0);
    let top=lip?min(deck-.039-rand()*.059,water+.064+r*(.86+.82*rand())):
      foot?min(deck-.086,water+.036+r*(.73+.81*rand())):
      min(deck+.112,max(plant ? deck-.141+.145*rand():water+.085,crest));
    // Exposed tips lie low in the current. Preserve the inner shoulder
    // as a root pocket, even when the rest of the stone is nearly awash.
    if(foot>.4)top=water+(top-water)*max(.47,1-(foot-.4)*1.56);
    // At the bridge, a landing can sit over a metre above the stream.
    // Cap exposed cobbles by radius, not the height of the retaining wall.
    const exposure=top-water, rounded=foot>.4?0:clamp((exposure/r-1.37)/1.02,0,1);
    const cap=(1.54+.43*sin(8.178*z+12.56*d+side*5.48))*r;
    top-=rounded*max(0,exposure-cap);
    // The outside of a bend has taller blocks, the adjoining shallows
    // have low grey shelves. Keep the planting socket on its own facet.
    const shelf=fade(.48+.39*sin(side*2.98+z*1.63)+.28*sin(z*.79+side*4.4));
    const skew=sin(z*3.77+side*8.41);
    const wear=shelf*(plant ? .218 : foot>.4 ? .59 : .43);
    top=mix(top,water+.029,wear);
    light*=(1-.194*rounded)*(.963+.17*skew+.089*shelf);
    const slab=foot>.41&&foot<1.3&&!plant&&r>.215;
    const width=r*(1.39+.67*rand()+.267*shelf)*(slab ? .637+.146*skew : 1),n=foot>.4&&r>.27?13:r>.143?8:6;
    const mineral=pick(slab ? washed : stone),lichen=pick(moss),rot=rand()*tau;
    const head=bank.vertex(x,top,w,plant?lichen:mineral,light);
    let seam,weight=-Infinity;
    for(let j=0;j<n;j++){
      // Keep the winding upward on either bank.
      const a=rot-side*tau*(j+rand()*.24)/n;
      const step=width*sin(a)*(.82+.18*rand());
      const span=slab ? 1.06+.122*cos(3*a-rot) : 1;
      const shift=r*span*cos(a)*(.825+.166*rand())+step*skew*(foot>.24 ? .218 : .072);
      const [bx,,bz]=walk.point(side,z+step,d+shift);
      const dy=top-water,cover=cos(a-rot)+.82*rand()>(plant ? .03:.69);
      const rim=(k,y,c,f)=>bank.vertex(x+k*(bx-x),y,w+k*(bz-w),c,light*f);
      const shoulder=.443+.19*rand()+.121*rounded+.139*shelf;
      const y=top-dy*(.07+.274*rand()*(1-.49*rounded-.329*shelf)+.065*skew*sin(a));
      rim(shoulder,y,cover?lichen:mineral,.84+.31*rand());
      const belt=water+.019*(w-bz)+dy*(.18+.23*rand()+.142*rounded);
      const alignment=sin(a)*(sin(rot)>0?1:-1);
      if(alignment>weight){
        // Seat the root slightly below a real edge joining two rings.
        const t=shoulder+.287*(1-shoulder);
        seam=[x+t*(bx-x),y+.287*(belt-y)-.034,w+t*(bz-w),deck];
        weight=alignment;
      }
      rim(1,belt,cover&&rand()<.4?lichen:mineral,(.62+.22*rand())*(1-.21*rounded));
      rim(.86,water-.105,mineral,.275);
      const b=head+1+3*j,c=head+1+3*((j+1)%n);
      bank.idx.push(head,b,c,b,b+1,c,c,b+1,c+1,b+1,b+2,c+1,c+1,b+2,c+2);
    }
    // Save the outer two rings of projecting stones for the one-time
    // waterline bake. The permanent index is regrouped by visibility.
    if(foot>.238&&r>.109&&top>water)wetRings.push(head+1,n);
    return seam;
  }

  // Plants rooted at the water's edge must not grow through a tread.
  // Limit the tips at the lip without clipping slopes or landward grasses.
  function tipLimit(x,z){
    const bank=walk.locate(x,z);
    let limit=bank&&bank.d<=0 ? -bank.d-.025 : Infinity;
    if(walk.atLink(x,z,.39))for(const t of walk.link){
      limit=min(limit,max(t.x0-x,x-t.x1,t.z0-z,z-t.z1)-.031);
    }
    return max(.015,limit);
  }
  // Each blade has a dark base and a bent, narrow, sunlit tip.
  function sedge(root,h,light){
    const [x,y,z]=root,phase=rand()*tau,n=7+Math.floor(rand()*6),limit=tipLimit(x,z);
    const full=.5+.5*sin(17.3*x+24.9*z);
    for(let i=0;i<n;i++){
      const a=phase+i*2.39996+.3*rand(),u=cos(a),v=sin(a);
      const tall=h*(.66+.46*rand()),spread=.12+.153*rand();
      const w=(.0062+.0077*rand())*(.89+.32*full),tone=pick(leaf);
      const curl=rand(),pale=pick([0xc8bc55,0xa8ac46,0x9fad41]);
      const reach=min(limit,spread*(.81+.36*full));
      const swing=sin(a*4.13)*.84;
      const bow=.964+.49*curl+.65*reach;
      let last;
      for(let j=0;j<=5;j++){
        const f=j*.2,k=reach*(.035+.29*f+.675*f*f);
        const y0=y+tall*f*(2.046-f*bow);
        const twist=swing*f,edge=w*(.64+.56*sin(f*PI))*(1-f*f);
        const sideX=sin(a+twist)*edge,sideZ=cos(a+twist)*edge;
        const dx=x+u*k,dz=z+v*k;
        if(j===5){
          const tip=green.vertex(dx,y0,dz,pale,light*1.35);
          mark(tip,0,1);green.idx.push(last,last+1,tip);
        }else{
          const shade=light*(.45+1.15*f);
          const at=green.vertex(dx+sideX,y0-.24*edge,dz-sideZ,tone,shade*1.26);
          green.vertex(dx-sideX,y0+.24*edge,dz+sideZ,tone,shade);
          mark(at,-1,.014+.986*f);mark(at+1,1,.014+.986*f);
          if(j)green.idx.push(last,last+1,at,last+1,at+1,at);
          last=at;
        }
      }
    }
  }

  // Broad folded leaves collect close to the flower stems in damp seams.
  // Their central rib catches a different angle of light on each side.
  function rosette(root,radius,light){
    const [x,y,z]=root,angle=10.3*x-3.7*z,limit=tipLimit(x,z);
    for(let i=0;i<9;i++){
      const a=angle+2.39996*i,u=cos(a),v=sin(a);
      const size=radius*(.92+.25*sin(17.8*a)),run=min(size,limit*.89);
      const rise=size*(.77+.43*cos(a*2.28)),w=min(.029,.16*size,limit*.53);
      const hue=[0x577127,0x689436,0x7e9a39,0x5a812b][i%4];
      const p=(t,h,s,b)=>green.vertex(x+u*run*t-v*w*s,y+rise*h,z+v*run*t+u*w*s,hue,b*light);
      const k=p(0,0,0,.31);
      mark(k,0,.013);mark(k+10,0,.996);
      for(let j=0;j<9;j++)mark(k+1+j,j%3-1,.339+.248*floor(j/3));
      p(.34,.62,-.67,.76);p(.365,.71,0,1.07);p(.34,.66,.61,.61);
      p(.611,.836,-1,1.05);p(.62,.95,0,1.44);p(.611,.889,.86,.88);
      p(.83,.89,-.69,1.18);p(.84,.966,0,1.54);p(.83,.927,.58,.99);
      p(1,.844+.133*sin(a*7.2),0,1.56);
      green.idx.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+5,
        k+2,k+5,k+3,k+3,k+5,k+6,k+4,k+7,k+5,k+5,k+7,k+8,
        k+5,k+8,k+6,k+6,k+8,k+9,k+7,k+10,k+8,k+8,k+10,k+9);
    }
  }
  function daisy(root,direction,h,scale){
    const [x,y,z]=root,r=(.039+.021*rand())*scale;
    const lean=min(.083+.118*rand(),max(.004,tipLimit(x,z)-r*1.16));
    const dx=cos(direction)*lean,dz=sin(direction)*lean;
    const X=x+dx,Y=y+h,Z=z+dz;
    const turn=direction+.56*(rand()-.5),u=cos(turn),v=sin(turn);
    const tilt=.44+.72*rand(),flat=cos(tilt),slope=sin(tilt);
    const {idx,vertex}=green;
    // A triangular stem stays visible from either bank.
    let first;
    for(let j=0;j<3;j++){
      const a=turn+j*tau/3,tx=cos(a),tz=sin(a);
      const id=vertex(x+.003*tx,y,z+.003*tz,0x425225);
      if(!j)first=id;
      vertex(X+.0022*tx,Y+.032*r,Z+.0022*tz,0x84953b);
      const next=j===2?first:id+2;
      idx.push(id,id+1,next,next,id+1,next+1);
    }
    // A raised ochre disc and a ring of individual ivory rays. Vary
    // the tilt so a low view along the stream sees flowers in profile too.
    const p=(a,d,w,l,c)=>{
      const q=r*(cos(a)*d-sin(a)*w),t=r*(sin(a)*d+cos(a)*w);
      const b=flat*q+slope*l*r;
      return vertex(X+u*b+v*t,Y+flat*l*r-slope*q,Z+v*b-u*t,c);
    };
    // The stem meets the back of the tapered disc. Two rings catch
    // different amounts of light, including a scalloped rim of pollen.
    const calyx=p(0,0,0,-.083,0x81903a);
    const eye=p(0,0,0,.241,0xffc32b);
    mark(calyx,0,-.776);mark(eye,0,-.776);
    const pulse=sin(82.16*x+36.57*z+71.82*h+3*turn);
    const count=9+Math.floor(1.998*(1+pulse));
    const roll=.042*sin(7.49*x+4.71*z+h*4);
    for(let j=0;j<count;j++){
      // Exactly eighteen draws per flower keep the neighbouring stones
      // and grasses in place regardless of how many rays unfold.
      const a=j*tau/count+roll*sin(4.71*j+turn);
      const n=j<9?rand():.5+.49*sin(j*4.32+turn),b=j<9?rand():.5+.47*cos(j*5.69+h*4);
      const tip=.841+.219*n,curl=-.046+.181*b+.125*pulse;
      const wide=(1.9+.19*cos(j*4.6+turn))/count;
      const i=p(a,.172,0,.204+.032*b,j%3===0?0xffd34c:0xf1a019);
      p(a,.306,0,.046,j%2?0xca711a:0xdd8411);
      mark(i,.57*cos(a),-.776-.108*sin(a));
      mark(i+1,cos(a),-.776-.189*sin(a));
      mark(i+2,-.39,-.023);mark(i+3,.39,-.023);
      mark(i+4,-1,-.25);mark(i+5,1,-.25);
      mark(i+6,-.77,-.411);mark(i+7,.77,-.411);mark(i+8,0,-.494);
      const next=eye+1+9*((j+1)%count);
      idx.push(calyx,next+1,i+1,eye,i,next,i,i+1,next,next,i+1,next+1);
      p(a,.236,-.066,.048,0xffda92);p(a,.236,.066,.048,0xffd78b);
      p(a,.647,-wide,.035+.041*b,0xf7eddd);p(a,.653,wide,.143-.071*n,0xfff9e2);
      p(a,tip-.093,-wide*.777,curl+.022,0xfffaed);p(a,tip-.103,wide*.769,curl+.06,0xfffff3);
      p(a,tip,.052*(b-.5),curl,0xfffaf3);
      idx.push(i+2,i+4,i+3,i+3,i+4,i+5,i+4,i+6,i+5,i+5,i+6,i+7,i+6,i+8,i+7);
    }
  }

  // A break between the higher stones of the shallow reach.
  seed=3421;
  for(let i=0;i<5;i++){
    const z=20.747+i*.195+.08*rand();
    cobble(-1,z,.079+.061*rand(),.89+.27*rand(),false,.095+.16*rand());
  }
  // Locations follow the bends and leave broad stretches of open water.
  // Each tuple is the centre, number of satellite stones and bloom count.
  const west=[[-40.26,3,4],[-37,2,0],[-33.7,3,4],[-31.3,2,0],[-28.5,4,5,0.376],[-24.3,2,2],
    [-19.6,3,4],[-15.5,1,0],[-12.819,3,4],[-10.2,2,2,0.326],[-6.75,1,0],[-2.24,3,4],[.75,2,0],[7.88,2,4],[10.1,1,0],[13.3,2,3],[14.8,3,2],[18,1,0],
    [20.504,1,0],[21.892,3,4],[23.8,2,3],[24.94,1,0],[25.5,3,6],[27.745,1,0],[27.18,2,5],[31.1,3,5,0.24],[35.85,4,4,0.396],[39.6,1,0],
    [42.4,3,4],[45.6,2,2],[51.9,2,2],[54.4,1,0],[57.09,3,4]];
  const east=[[-39.76,2,2],[-35.5,1,2,0.346],[-32.25,4,5],[-29.6,2,3],[-27.2,1,0],[-22.6,4,5,0.28],
    [-18.77,2,0],[-13.24,2,2],[-8.35,1,0],[-5.16,2,2],[-1.78,3,4],[1.4,1,0],[6.83,3,5],[11.4,2,3],[13.7,1,0],[16.9,3,3],[21.547,1,0],[22.5,1,0],[23.649,1,3],
    [24.6,4,5],[26.762,1,0],[27.15,1,4],[27.453,1,0],[27.9,2,0],[28.33,1,5],[29.2,1,0],[33.8,3,2,0.344],[37.25,2,0],[38.7,4,5,0.37],
    [41,2,0],[44.2,3,4],[47.8,1,0],[53.5,2,3],[56.24,2,3]];
  for(const [side,pockets] of [[-1,west],[1,east]]){
    for(const [z,count,flowers] of pockets){
      seed=18731+side*1813+Math.round(z*100);
      const light=.79+.43*rand(),phase=rand()*tau;
      const root=cobble(side,z,.164+.031*rand(),light,true);
      const h=.214+.176*rand()+.047*sin(z*3.744+side*.793);
      sedge(root,h,light);
      if(flowers)rosette(root,h*.603,light);
      for(let j=0;j<flowers;j++){
        daisy(root,phase+j*2.4,min(.34+h*.26,root[3]+.356-root[1])*(.68+.34*rand()),1.01+.25*rand());
      }
      const drift=rand()<.5?-1:1;
      for(let i=0;i<count;i++){
        const k=1+Math.floor(i/2),t=z+(i%2?-drift:drift)*k*(.292+.178*rand());
        const planted=i===0||rand()<.45,r=(.105+.071*rand())/(k===2?1.46:1);
        const edge=cobble(side,t,r,light*.93,planted);
        if(planted){
          sedge(edge,h*(.68+.51*rand()),light);
          if(i===0||flowers>2)rosette(edge,h*.56,light*.93);
          if(flowers>2&&i<2)for(let j=0;j<3;j++){
            daisy(edge,phase+j*2.4+i,.185+.18*rand(),.74+.23*rand());
          }
        }
      }
    }
  }
  // A second line of smaller, lower stones follows only some of the
  // outcrops. Gaps reveal the masonry. Keep the middle of the stream open.
  for(const [side,pockets] of [[-1,west],[1,east]]){
    for(const [z,n,bloom,reach=0] of pockets){
      if(!bloom&&n<2)continue;
      seed=872941+side*1153+Math.round(z*180);
      const direction=rand()<.5?-1:1,roots=[];
      for(let i=0;i<n+3;i++){
        const t=z+direction*(i-1.75)*(.228+.082*rand());
        const r=(.094+.096*rand())*(1-.26*Math.min(1,Math.abs(i-1.75)/3));
        const fan=reach*max(0,1-Math.abs(i-2.4)*.49);
        const edge=cobble(side,t,r*(1+fan*1.08),.72+.31*rand(),false,.088+.28*rand()+fan);
        if(i>=1&&i<=3)roots.push(edge);
        if(i===2||rand()<.24)sedge(edge,.19+.21*rand(),.65+.42*rand());
        if(i===1||i===n+1)rosette(edge,.161+.069*cos(z*7.2),.81);
      }
      // Root the tall blades among the actual stones at the foot of
      // the wall, even at high landings and on descending steps.
      for(const root of roots){
        const size=.88+.145*rand();
        sedge(root,size*(.33+.21*rand()),.77+.51*rand());
      }
    }
  }
  // Short fans of shingle at the base of each abutment. The higher
  // greenery fits the notch between the buttress and its nearest stone.
  for(const [side,z,dir,r] of [[1,1.4,1,1],[1,6.83,-1,.86],[-1,.75,1,1.05],[-1,7.88,-1,.93]]){
    seed=2183+Math.round(z*284)*side;
    const clump=cobble(side,z+dir*.514,r*.236,.91,true,.081);
    sedge(clump,r*.444,.92);
    rosette(clump,.243,1.12);
    const foot=cobble(side,z-dir*.366,r*.212,1.03,false,.345);
    sedge(foot,.286,.82);
    cobble(side,z+dir*.209,.132,.89,false,.312);
    cobble(side,z+dir*.849,r*.125,.84,false,.185);
    for(let j=0;j<3;j++)daisy(clump,1.8*j,.338+j*.064,.97+.16*rand());
  }
  // Low shingle tongues follow the flow on the outside of each bend.
  // The stones resting farthest from shore are just breaking the surface.
  for(const [side,z,reach,k] of [[1,29.21,1.03,.96],[-1,28.08,.8,.84],[1,34.3,1.06,.94],
    [-1,37.08,1.23,1.18],[1,43.92,.83,.88],[-1,48.31,.63,.87],
    [-1,-29.46,1.12,.98],[1,-24.92,.92,1.07],[-1,-11.63,.98,.89],[1,13.99,.74,.65]]){
    seed=3813+side*714+Math.round(z*198);
    const tuft=cobble(side,z-.22,.222*k,.98,true,.286);
    sedge(tuft,.17+.17*k,1);
    rosette(tuft,.126*k,.91);
    cobble(side,z,.271*k,1.23,true,.595*reach);
    cobble(side,z+.34,.178*k,1,false,.57*reach);
    cobble(side,z+.143,.149*k,1.19,false,.906*reach);
    cobble(side,z-.267,.103*k,1.14,false,.818*reach);
    cobble(side,z+.7,.108*k,1,false,.398*reach);
  }
  // A few fractured slabs jut out from the bank. Keep the broken
  // chips in the lee of each slab, below the stems of the sedges.
  for(const [side,z,r,dir] of [
    [-1,26.18,.357,-1],[1,28.91,.386,1],[-1,32.82,.303,-1],[1,32.41,.291,1],
    [-1,12.81,.264,1],[1,18.14,.335,-1],[-1,-20.43,.316,-1],[-1,-17.23,.313,1],[1,-17.047,.248,-1],[1,-30.71,.353,1],
    [-1,-34.87,.412,-1],[1,-13.32,.358,1],[-1,43.36,.297,1],[1,51.04,.283,-1]
  ]){
    seed=755931+Math.round(619*z)+side*997;
    cobble(side,z,r,1.09,false,.471);
    cobble(side,z+dir*.41,r*.54,.918,false,.686);
    for(let j=0;j<6;j++){
      const t=z+dir*(.34+.577*rand());
      cobble(side,t,r*(.18+.242*rand()),.786+.36*rand(),false,.22+.674*rand());
    }
  }
  // One shoal below the willow and two isolated stones downstream.
  // These are in the spaces between the existing schools of fish.
  seed=201117;
  cobble(1,30.82,.258,1.39,false,2.04);
  cobble(1,30.94,.091,1.31,false,1.69);
  cobble(1,30.65,.122,1.17,false,2.333);
  cobble(-1,37.56,.196,1.4,false,2.406);
  cobble(1,45.73,.147,1.23,false,1.796);
  // Place short, offset clusters along the exposed courses at the stops.
  // Keep the crowns below the flagstones and clear of the river channel.
  for(const [side,places] of [
    [-1,[-38.383,-36.587,-35.737,-26.768,-22.459,-18.22,-16.972,-12.082,-11.361,-9.655,-8.472,-7.629,-4.657,5.703,
      10.828,11.405,11.87,12.312,16.475,19.038,22.823,24.54,25.052,26.69,27.612,28.08,28.459,29.51,32.625,34.663,37.731,
      40.908,47.284,48.196,50.124,53.363,54.996]],
    [1,[-38.183,-34.031,-31.137,-28.107,-25.362,-20.297,-16.72,-15.01,-11.022,-6.719,-3.971,8.877,10.227,
      12.686,15.392,18.512,19.729,25.41,26.117,26.749,27.015,27.355,28.088,28.42,28.876,29.88,31.238,32.138,35.514,42.672,45.614,
      49.548,50.213,51.105,52.237,54.594,55.539]]
  ]){
    for(const z of places){
      seed=385621+side*651+Math.round(z*1253);
      const direction=rand()<.5?-1:1;
      const r=.183+.086*rand(),light=.83+.36*rand();
      const seam=cobble(side,z,r,light,false,.036+.062*rand());
      if(rand()>.5)rosette(seam,.14+.04*rand(),light);
      const base=cobble(side,z-direction*.284,r*.866,light*.87,true,.055,true);
      if(rand()<.62)rosette(base,.179+.06*rand(),light*.86);
      if(direction===1){
        const h=.186+.127*rand();
        sedge(base,h,light);
        if(h>.248)for(let j=0;j<3;j++)daisy(base,j*2.38,h+.085*rand(),.67+.21*rand());
      }
      const foot=cobble(side,z+direction*(.304+.156*rand()),r*(.47+.29*rand()),light*.83,false,.139+.144*rand());
      if(rand()<.43)sedge(foot,.23+.15*rand(),light);
      if(rand()<.61)cobble(side,z-direction*.146,r*.43,light*.88,false,.26+.18*rand());
    }
  }
  // Low gravel between the masonry and the larger stones at the
  // exposed inside turns. Tufts stay below the boards and outside the flags.
  for(const [side,z,reach] of [[1,-16.269,1],[1,30.91,.73],[-1,27.36,.76],[1,33.16,.94],
    [-1,24.472,1.031],[-1,25.837,1.13],[-1,26.218,.832],[-1,28.237,.59],
    [1,24.114,.935],[1,26.489,.74],[1,27.856,.989]]){
    seed=73428+Math.round(z*7113)+side*78;
    const seam=cobble(side,z-.116,.138*reach,1.14,true,0,true);
    sedge(seam,.24*reach,.97);
    rosette(seam,.127*reach,1.05);
    cobble(side,z+.173,.116*reach,1.21,false,0,true);
    cobble(side,z+.02,.128*reach,.84,false,.082);
    for(let k=0;k<12;k++){
      const at=z+reach*(.44*rand()-.23)*(k%2?1.1:2.07);
      const r=reach*(.048+.068*rand());
      cobble(side,at,r,.83+.41*rand(),false,k%3===0 ? .165 : 0,k%3===1);
    }
  }
  // Give the four landings a planted stop beyond the seat. Follow the
  // actual grade of the bank. Vary the density along the water's edge.
  for(const {side,dir,at,reach,rise,count} of walk.landings){
    seed=22873+side*988+dir*876;
    for(let i=0;i<8;i++){
      const t=at+dir*(.57+i*.256);
      const root=cobble(side,t,.147+.064*rand(),.88+.34*rand(),i%3!==1);
      if(i%3===1)continue;
      sedge(root,.39+rand()*.22,.87+rand()*.38);
      if(i===5)for(let j=0;j<4;j++)daisy(root,j*2.4,.39+rand()*.23,.82+.41*rand());
    }
    for(let i=0;i<21;i++){
      const z=at+dir*(reach+.174+.56*rand()),d=.57+1.95*rand();
      const [x,deck,v]=walk.point(side,z,d),y=groundAt(x,v,-1);
      if(!Number.isFinite(y)||y>deck+1.28||y<deck-.32)continue;
      const p=[x,y-.035,v],height=clamp(deck+rise*count+.27+.32*rand()-y,.186,.733);
      sedge(p,height,.78+.46*rand());
      if(i%7===0)for(let j=0;j<4;j++)daisy(p,j*2.4+i,height*(.76+.51*rand()),.67+.24*rand());
    }
  }
  // Along the return into the hillside, the taper leaves pockets of soil.
  for(const side of [-1,1])for(const dir of [-1,1]){
    seed=912954+side*389+dir*565;
    for(let j=0;j<24;j++){
      const t=.68+1.99*rand(),z=(dir<0?walk.start:walk.end)+dir*t;
      const d=j%3===0?-.32+.15*rand():walk.width(side,z)+.137+.43*rand();
      const [x,deck,v]=walk.point(side,z,d),h=groundAt(x,v,-1);
      if(!Number.isFinite(h)||h<deck-.43||h>deck+1.13||atLink(x,v,.368))continue;
      const base=[x,h-.047,v];
      sedge(base,.31+.375*rand(),.78+.61*rand());
      if(j%6===1||j%8===0)for(let k=0;k<3;k++)daisy(base,k*2.39+j,.27+.24*rand(),.71+.37*rand());
    }
  }
  // Short plants in the pockets between the cut bank and a landing.
  // Keep the blade tips off the pavement, including at a bend.
  for(const side of [-1,1]){
    for(let i=0;i<walk.pairs.length;i++){
      const [a,b,c,d]=walk.pairs[i],z=side<0?walk.locate(a,b).z:walk.locate(c,d).z;
      seed=32797+side*512+i*1351;
      const n=rand()<.42?2:1,sign=rand()<.5?1:-1;
      for(let j=0;j<n;j++){
        const t=z+sign*(j?-1:1)*(.69+.59*rand());
        const vigor=.73+.39*rand(),flowers=rand()<.52,angle=rand()*tau;
        for(let k=0;k<7;k++){
          const v=t+(rand()-.5)*.72,r=walk.width(side,v)+.23+.34*rand();
          const [x,deck,w]=walk.point(side,v,r);
          if(walk.occupied(x,w,.145)||forest.willowRoots.some(([u,l,r])=>Math.hypot(u-x,l-w)<r+.083))continue;
          const y=groundAt(x,w,-1);
          if(!Number.isFinite(y)||y>deck+.58||y<deck-.42)continue;
          const p=[x,y-.026,w],h=clamp(deck+.17*vigor-y+.19*rand(),.163,.452);
          sedge(p,h,.66+.62*rand());
          if(flowers&&k%3===1){
            const s=h*(.99+.17*rand());
            for(let l=0;l<3;l++)daisy(p,angle+l*2.399+k,s*(.87+.27*rand()),.54+.32*rand());
          }
        }
      }
    }
  }
  // Flowers stay low at the sunward corners, below the lower rail.
  for(const side of [-1,1])for(let i=0;i<walk.pairs.length;i++){
    const [a,b,c,d]=walk.pairs[i],z=side<0?walk.locate(a,b).z:walk.locate(c,d).z;
    seed=519348+side*1173+i*77;
    const dir=(i%2?1:-1)*side;
    for(let k=0;k<6;k++){
      const t=z+dir*(.829+.715*rand()),gap=.14+.17*rand();
      const [x,level,v]=walk.point(side,t,walk.width(side,t)+gap);
      const y=groundAt(x,v,-1);
      if(!Number.isFinite(y)||y<level-.32||y>level+.274)continue;
      const p=[x,y-.029,v],h=max(.17,level-y+.22+rand()*.129);
      sedge(p,h*.89,.92+.31*rand());
      if(k===1||k===4)for(let j=0;j<4;j++)daisy(p,k+j*2.4,h*(.94+.31*rand()),.62+.219*rand());
    }
  }
  // Maples overhanging the creek shed leaves. Each curled, lobed
  // blade touches a level flag and stays clear of the next riser.
  const autumn=[0xe19123,0xb44917,0xbd3412,0xeeab38,0xc3640e,0x8b310d];
  for(const [side,centre] of [[-1,33.56],[1,34.76],[-1,15.29],[1,-40.729]]){
    seed=826248+side*444+Math.round(centre*162);
    for(let i=0;i<53;i++){
      const z=centre+(rand()+rand()-1)*4.74;
      if(z<walk.start+.11||walk.level(z-.104)!==walk.level(z+.104))continue;
      const w=walk.width(side,z),r=.037+rand()*.054;
      const edge=.106+Math.pow(rand(),2)*w*.413;
      const [x,y,v]=walk.point(side,z,rand()<.42?edge:w-edge);
      const yaw=rand()*tau,colour=pick(autumn);
      const pt=(a,m,h,tone,light)=>green.vertex(x+r*m*cos(a+yaw),y+.006+r*h,v+r*m*sin(a+yaw),tone,light);
      const origin=pt(0,0,0,colour,.79);
      const n=5;
      for(let j=0;j<n;j++){
        const a=(j-(n-1)*.5)*4.13/n,k=.92-.119*abs(a)+.14*rand(),h=.05+.22*rand();
        const b=pt(a-2.065/n,.323,.053,colour,.84);
        pt(a-1.16/n,.62*k,.028,colour,1.01);
        pt(a,k,h,colour,1.23);
        pt(a+1.16/n,.6*k,.019,colour,.91);
        pt(a+2.065/n,.323,.053,colour,.84);
        for(let u=0;u<4;u++)green.idx.push(origin,b+u+1,b+u);
      }
      const stem=pt(PI,.67,.16,0x72320e,.79);
      pt(PI/2,.057,.014,0x843618,.83);
      green.idx.push(origin,stem,stem+1);
    }
  }
  // Paired pinnae fan out along a curved spine. On a shelf the older
  // fronds hang over its edge while the young ones turn up at the crown.
  function archFern([x,y,z],radius,phase){
    const {vertex,idx}=green;
    for(let i=0;i<8;i++){
      const a=phase+i*2.4,u=cos(a),v=sin(a);
      const r=radius*(.62+rand()*.36),curl=.34+rand()*.69;
      const tint=pick([0x728f28,0x729933,0x8ba63d,0x63923a,0x527e2c]);
      const stem=(t,s,w,h,k)=>{
        const rise=r*(1.47*t-(.70+curl)*t*t);
        return vertex(x+u*r*(t+w)-v*r*s,y+rise+r*h,z+v*r*(t+w)+u*r*s,tint,k);
      };
      for(let j=0;j<=11;j++){
        const t=j/11,k=.39+.86*t;
        const p=stem(t,.008,0,0,k);
        stem(t,-.008,0,0,k);
        if(j)idx.push(p-2,p,p-1,p-1,p,p+1);
        if(!j||j===11)continue;
        const reach=(.156-.081*t)*sin(PI*t)**.71;
        for(const side of [-1,1]){
          const s=reach*side,offset=side===1?.018:.048;
          const q=stem(t,0,0,0,k*.6);
          stem(t,s*.53,offset-.027,.047,k*1.13);
          stem(t,s*.49,offset+.055,.031,k*.92);
          stem(t,s,.091+.058*t,-.02+.065*t,k*1.19);
          idx.push(q,q+1,q+2,q+1,q+3,q+2);
        }
      }
    }
  }
  seed=349628;
  for(const [p,r,local,bloom] of ledges){
    const keep=seed;
    if(local)seed=local;
    archFern(p,r,rand()*tau);
    rosette(p,r*.51,.93);
    if(bloom)for(let j=0;j<4;j++)daisy(p,j*2.4,.26+r*rand()*.53,.68+.31*rand());
    if(local)seed=keep;
  }
  // Bright sprays in the sunny joints by the reading bays. Reserve room
  // for the full span of the fronds, not just the root of the plant.
  for(const [side,patches] of [
    [-1,[[-32.36,6],[-16.31,7],[-10.771,6],[-7.381,5],[-5.41,4],[11.22,6],[12.11,3],[16.314,7],
      [26.914,3],[27.56,5],[29.67,6],[32.64,7],[40.17,5],[46.93,3],[51.35,9],[53.82,6]]],
    [1,[[-38.63,7],[-33.65,6],[-28.53,5],[-15.48,3],[-12.436,5],[-9.628,4],[-8.19,7],[9.96,5],
      [19.24,6],[26.11,5],[27.246,4],[28.464,7],[30.143,2],[31.84,6],
      [37.56,5],[46.22,5],[50.99,9],[54.152,6]]]
  ]){
    for(const [at,count] of patches){
      seed=55731+Math.round(at*732)+side*875;
      const p=cobble(side,at,.162+.052*rand(),1.12,true);
      const spread=min(.254,tipLimit(p[0],p[2])*.84);
      if(spread>.123)archFern(p,spread,tau*rand());
      rosette(p,.208,1.16);
      const h=min(.526,p[3]-.008-p[1]+.298);
      sedge(p,.885*h,1.03);
      for(let j=0;j<count;j++){
        const t=2.4*j+at,a=.843+rand()*.612;
        daisy(p,t,h*(.651+.43*rand()),a);
      }
    }
  }
  // Stone shoulders beside the flights to Friendship Bridge. Layer the
  // shelves into the two narrow cuts, leaving the corner stones level.
  const cheeks=forest.geology.outcrop(model,'山坳 · 友谊桥石隙',73927,'brook');
  const ribs=[
    // Short shelves stepping down from the camp trail.
    [32.77,-.99,58.36,.282,.503,.643,-.069],
    [32.79,-.597,58.161,.225,.308,.379,-.129],
    [32.754,-.353,58.621,.249,.267,.416,.055],
    [32.773,-.865,58.997,.261,.477,.396,-.106],
    [32.758,-.689,59.498,.266,.271,.436,.066],
    [33.392,-1.29,57.438,.735,.442,.374,.091],
    [33.171,-.796,57.477,.414,.312,.285,.127],
    [33.88,-1.067,57.503,.372,.396,.292,-.164],
    [34.318,-1.363,57.536,.427,.502,.267,.064],
    [34.963,-1.993,57.551,.536,.386,.216,-.109],
    [35.506,-2.2,57.611,.281,.312,.225,.138],
    // The east strata rise all the way to the roots above the return.
    [46.487,-1.923,56.875,.573,.596,.288,-.132],
    [46.895,-1.063,56.797,.501,.526,.309,.092],
    [47.033,-1.796,56.915,.378,.46,.244,.066],
    [47.455,-1.398,56.932,.531,.652,.214,.085],
    [47.567,-.781,56.876,.541,.361,.241,-.14],
    [47.46,-.286,56.752,.382,.397,.289,.154],
    [48.057,-1.423,56.826,.47,.651,.332,.071],
    [48.153,-.483,56.758,.627,.531,.315,-.085],
    [48.369,.092,56.78,.394,.286,.246,.068],
    [48.725,-1.13,57.462,.279,.748,.676,.067],
    [48.797,-.182,57.236,.309,.491,.491,-.133],
    [48.745,-.69,57.818,.233,.441,.528,-.14],
    [48.805,-.09,58.091,.335,.395,.551,-.059],
    [48.695,-1.096,58.441,.247,.548,.387,.093],
    [48.682,-.495,58.722,.23,.47,.483,-.114],
    [48.672,-.885,59.125,.214,.518,.483,.038],
    [48.685,-.727,59.672,.268,.341,.44,-.095],
    [48.568,-1.556,57.386,.179,.319,.312,.053],
    [48.208,-1.629,57.014,.35,.257,.181,-.022],
    [47.744,-1.577,57.053,.241,.32,.152,-.034],
    [47.093,-1.226,57.031,.209,.12,.148,-.107],
    [47.688,-.329,56.974,.36,.171,.209,.076],
    [32.963,-1.32,58.569,.123,.192,.275,.011],
    [32.937,-1.077,58.232,.099,.095,.224,.153],
    [33.608,-1.317,57.676,.27,.233,.206,.055],
    [33.159,-.471,57.571,.263,.246,.186,.083]
  ];
  seed=206194;
  for(const [x,y,z,r,h,d,a] of ribs){
    cheeks.block(x,y,z,r,h,d,a,.216,.376,.114*rand()-.047,
      pick([0x99927c,0x8c8068,0x8f8772,0x948572,0x908871,0x787659]),.496);
  }
  const saved=seed;
  seed=59012;
  // Dry-laid stones below the two inner corners. Broad footings
  // carry the bridge seats. Split ledges turn with the stairs.
  const shoulders=[
    [34.399,-1.761,59.207,.224,.319,.233,-.084],
    [34.837,-1.994,59.256,.307,.331,.242,.014],
    [35.161,-2.468,59.327,.224,.261,.298,-.23],
    [35.416,-2.561,59.586,.199,.318,.353,.31],
    [34.436,-1.374,59.683,.213,.29,.328,.069],
    [34.842,-1.719,59.744,.318,.235,.357,.045],
    [35.232,-1.995,59.874,.281,.294,.312,.168],
    [35.591,-2.361,59.991,.281,.319,.358,-.195],
    [34.866,-1.571,60.514,.331,.246,.505,.121],
    [35.374,-1.969,60.53,.31,.29,.387,.25],
    [35.754,-2.256,60.53,.31,.464,.458,-.17],
    [35.994,-2.441,60.056,.195,.298,.244,.069],
    [34.522,-1.413,59.332,.218,.127,.194,-.189],
    [34.904,-1.913,59.334,.289,.156,.263,-.268],
    [35.247,-2.259,59.505,.166,.17,.247,.19],
    [35.516,-2.062,59.879,.22,.202,.196,-.31],
    [47.162,-1.973,58.453,.245,.379,.221,.058],
    [46.773,-2.276,58.424,.269,.435,.211,-.152],
    [46.287,-2.534,58.486,.238,.276,.246,.179],
    [47.123,-1.675,58.85,.229,.372,.339,.08],
    [46.712,-1.886,58.921,.266,.353,.33,.073],
    [46.266,-2.123,59.027,.324,.457,.31,-.19],
    [45.849,-2.292,59.215,.26,.338,.236,.127],
    [47.124,-1.436,59.451,.251,.383,.385,-.026],
    [46.685,-1.661,59.535,.346,.344,.452,.083],
    [46.279,-1.889,59.73,.327,.314,.486,-.052],
    [45.902,-2.15,59.699,.31,.389,.341,.19],
    [46.85,-1.719,58.563,.189,.199,.282,.163],
    [46.482,-2.119,58.576,.348,.173,.299,-.181],
    [46.194,-2.247,58.782,.213,.182,.185,-.269],
    [34.559,-1.74,59.148,.367,.157,.193,.086],
    [35.148,-2.263,59.238,.248,.134,.181,-.13],
    [35.448,-2.447,59.415,.249,.167,.178,-.27],
    [35.103,-1.785,59.984,.286,.147,.351,.211],
    [35.531,-2.259,59.707,.311,.14,.193,.37],
    [47.101,-1.856,58.489,.257,.149,.283,.224],
    [46.599,-2.318,58.429,.341,.136,.206,-.16],
    [46.269,-2.016,58.986,.19,.231,.187,.237],
    // Flat spalls bind the outside edge to the slope on the way down.
    [33.902,-1.574,57.716,.274,.153,.155,.021],
    [34.174,-1.349,57.72,.271,.211,.135,.076],
    [34.494,-1.684,57.741,.302,.259,.124,-.049],
    [34.691,-1.357,57.675,.201,.198,.154,.162],
    [34.997,-1.818,57.714,.275,.151,.144,-.036],
    [35.312,-2.138,57.741,.291,.235,.113,-.079],
    [35.613,-2.424,57.737,.252,.174,.142,.064],
    [46.114,-2.337,57.051,.293,.219,.129,-.227],
    [46.234,-2.109,57.066,.326,.204,.117,.074],
    [46.587,-1.913,57.081,.234,.195,.126,.053],
    [46.922,-1.611,57.077,.179,.312,.133,-.105],
    [47.256,-1.894,57.057,.305,.157,.132,-.073],
    [47.442,-1.55,57.055,.252,.193,.13,-.133],
    [34.283,-1.941,59.138,.129,.154,.181,-.127],
    [34.848,-2.177,59.149,.211,.123,.138,.01],
    [35.18,-2.506,59.173,.247,.158,.132,.19],
    [35.43,-2.613,59.247,.185,.208,.146,-.126],
    [35.796,-2.594,59.761,.276,.223,.124,.223],
    [34.377,-1.216,59.734,.135,.158,.234,.026],
    [35.321,-1.933,59.66,.175,.139,.154,.131],
    [46.866,-1.942,58.414,.18,.089,.211,-.156],
    [46.407,-2.432,58.328,.172,.113,.137,-.08],
    [46.152,-2.427,58.496,.214,.142,.17,.184],
    [46.993,-1.527,58.919,.195,.137,.256,-.227],
    // Turn back towards the first paving slab under the eastern bench.
    [45.889,-2.286,56.924,.223,.282,.181,.193],
    [45.652,-2.526,57.001,.213,.264,.193,.168],
    [45.78,-2.361,57.117,.169,.131,.101,-.094],
    [45.503,-2.663,57.125,.184,.127,.102,-.131],
    [45.157,-2.77,57.122,.177,.131,.087,.074],
    [45.388,-2.762,58.317,.252,.133,.126,.109],
    [46.429,-2.466,58.329,.36,.161,.138,.013],
    [47.147,-2.018,57.116,.259,.203,.111,.056],
    [48.529,-1.495,58.615,.141,.256,.281,-.181],
    [34.679,-2.148,59.079,.288,.121,.108,.044],
    [34.962,-2.329,59.084,.316,.138,.115,.036]
  ];
  for(const [x,y,z,w,h,d,a] of shoulders){
    cheeks.block(x,y,z,w,h,d,a,x<40?.736:-.69,.81,.08*rand()-.04,
      pick([0x8b836e,0x99917f,0x756d5d,0x887f75,0x8d8473]),.28);
  }
  cheeks.build();
  // Short fronds only where a joint is wide enough for the whole fan.
  for(const [x,z,r] of [
    [34.666,59.173,.155],[35.186,59.358,.212],[35.478,59.741,.157],
    [35.684,60.378,.266],[34.356,59.488,.117],[35.372,59.337,.116],
    [46.461,58.406,.182],[46.213,58.926,.215],[47.194,58.573,.15],
    [46.861,58.497,.114],[45.852,59.162,.151],[46.59,59.182,.123],
    [34.35,57.714,.126],[34.812,57.679,.173],[35.192,57.691,.122],
    [46.397,57.018,.174],[46.929,57.104,.096],[47.271,57.062,.144],
    [34.916,59.114,.159],[35.377,59.288,.137],[46.189,58.473,.133],
    [45.76,56.976,.196],[45.612,57.096,.102],[47.152,57.098,.105],
    [35.143,59.097,.126],[46.373,58.299,.118],[45.239,57.134,.086]
  ]){
    const y=cheeks.onRock(x,z);
    if(!Number.isFinite(y)||walk.atLink(x,z,r*1.09+.018))continue;
    const p=[x,y-.016,z];
    if(r>.141)archFern(p,r,rand()*tau);
    else rosette(p,r,.94);
  }
  seed=saved;
  for(const [x,y,z,w,h,d] of ribs){
    const verts=w>d;
    let fans=0;
    for(let j=0;j<19;j++){
      const side=x<40?1:-1,t=.5+rand()*.431,k=1.59*(rand()-.5);
      const u=x+w*(verts?k:side*t),v=z+d*(verts?t:k);
      const top=cheeks.onRock(u,v);
      if(!Number.isFinite(top)||top<y-.19||top>y+h*1.42||top<groundAt(u,v,-1)-.01)continue;
      const r=.121+rand()*.168;
      if(walk.atLink(u,v,r*.58+.033))continue;
      const p=[u,top-.012,v];
      if(!fans&&!walk.atLink(u,v,r*1.045)){
        archFern(p,r,tau*rand());
        fans++;
      }else if(j%3===0)rosette(p,r*.48,1.02);
      else sedge(p,r*.838,.83+rand()*.21);
      if(j%8===0&&r>.155)daisy(p,rand()*tau,.21,.72);
    }
  }
  // The willow at the bridge. Keep a strip of wet pebbles and uneven
  // pockets of open soil between the larger shelves and flower heads.
  const apron=forest.geology.outcrop(model,'山坳 · 友谊桥柳岸',431,'brook');
  seed=50306;
  for(const [x,z,r,h,d] of [
    [34.26,64.04,.52,.217,.384],[34.91,64.584,.348,.233,.35],[35.238,65.09,.452,.236,.363],
    [35.67,64.56,.194,.103,.236],[36.22,64.01,.347,.193,.23],[36.46,63.04,.52,.22,.37],
    [36.94,62.18,.32,.205,.32],[36.88,64.78,.248,.154,.204],[37.31,64.34,.28,.115,.23],
    [37.51,63.27,.214,.134,.248],[36.47,65.39,.271,.145,.22]
  ]){
    const y=groundAt(x,z,-1);
    if(!Number.isFinite(y))continue;
    apron.block(x,y+.02,z,r,h,d,.24+rand()*.43,-.48,.42,-.17,0xaaa48f,.65);
    for(let j=0;j<6;j++){
      const u=x+.196+rand()*.63,v=z+.63*(rand()-.5),t=groundAt(u,v,-1),s=.044+rand()*.097;
      if(Number.isFinite(t))apron.block(u,t-.014,v,s,s*(.49+rand()*.48),s*1.22,rand()*PI,-.37,.24,.14,pick(stone),.47);
    }
  }
  apron.build();
  const root=(u,v)=>[u,max(groundAt(u,v,-1),apron.onRock(u,v))-.012,v];
  for(const [x,z,size,n] of [[34.32,64.24,.37,4],[34.76,64.695,.275,0],[35.352,64.68,.324,0],
    [35.73,64.937,.214,5],[35.267,65.36,.271,3],[36.48,65.23,.196,0],[36.06,63.66,.285,0],
    [36.56,62.87,.37,4],[36.61,63.884,.211,2],[36.925,64.762,.204,0],[36.68,64.445,.153,0],
    [37.14,62.23,.34,3],[35.88,62.34,.346,0],[36.97,61.47,.37,3]]){
    const p=root(x,z);
    if(!Number.isFinite(p[1]))continue;
    archFern(p,size,rand()*tau);
    rosette(p,size*.64,.88);
    for(let j=0;j<7;j++){
      const a=rand()*tau,r=rand()*.242,q=root(x+r*cos(a),z+r*sin(a));
      if(!Number.isFinite(q[1]))continue;
      sedge(q,size*(.71+rand()*.88),.73+.39*rand());
      if(j<n)daisy(q,rand()*PI,size*(.71+.62*rand()),.63+.18*rand());
    }
  }
  const stoneMat=forest.surface(new T.MeshStandardMaterial({vertexColors:true,roughness:.93}),'shore');
  bank.attach('水际苔石',stoneMat,true).userData.wetRings=wetRings;
  const bladeMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const meadow=green.attach('野菊与莎草',bladeMat,true);
  const count=meadow.geometry.attributes.position.count;
  const uv=new Int8Array(count*2);
  uv.set(veins.subarray(0,uv.length));
  meadow.geometry.setAttribute('botany',new T.BufferAttribute(uv,2,true));
  veins=null;
  bladeMat.customProgramCacheKey=()=>'creek-petals-1';
  bladeMat.onBeforeCompile=s=>{
    s.vertexShader='attribute vec2 botany; varying vec2 bladeUV;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nbladeUV=botany;');
    s.fragmentShader='varying vec2 bladeUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float u=bladeUV.x,v=bladeUV.y;
      float fine=1.-smoothstep(.052,.327,fwidth(u));
      if(v>0.){
        float edge=abs(u);
        float rib=1.-smoothstep(.014,.099,edge);
        float line=abs(fract((edge-.062*v)*5.)-.5);
        float vein=1.-smoothstep(.047,.211,line);
        float flare=smoothstep(.68,.99,edge);
        diffuseColor.rgb*=vec3(.769,.855,.83)*(1.-.194*edge-.159*vein*fine);
        diffuseColor.rgb+=vec3(.225,.237,.081)*fine*(.73*rib+.26*flare)*(.185+.815*v);
      }else if(v<-.52){
        vec2 seed=vec2(u,(v+.758)*5.3)*6.;
        seed.x+=mod(floor(seed.y),2.)*.5;
        float pollen=1.-smoothstep(.11,.424,length(fract(seed)-.5));
        diffuseColor.rgb*=vec3(1.,.81,.54)*(.81+.35*fine*pollen);
        diffuseColor.rgb+=vec3(.096,.082,.013)*pollen*fine;
      }else if(v<0.){
        float radial=clamp(-2.17*v-.042,0.,1.);
        float grain=sin(13.8*u+1.8*radial);
        float shade=exp(-4.21*radial);
        diffuseColor.rgb*=mix(vec3(.913,.897,.87),vec3(.57,.45,.28),shade);
        diffuseColor.rgb*=1.+(.044*grain-.128*u*u)*fine;
      }
    `);
  };
}
})();
