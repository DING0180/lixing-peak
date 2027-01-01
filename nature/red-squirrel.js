// Local +X is forward, +Y is up. Build the coat once and instance its
// articulated pieces with the same pivots at all the trail locations.
window.createRedSquirrel = function createRedSquirrel(T) {
  'use strict';
  const {Group,Mesh,MeshStandardMaterial,Color,BufferGeometry,BufferAttribute}=T;
  const {sin,cos,PI,sqrt,hypot,exp,max,min}=Math, tau=2*PI;
  const clamp=x=>max(0,min(1,x));
  const smooth=(a,b,x)=>{ const f=clamp((x-a)/(b-a));return f*f*(3-2*f); };
  const plus=(a,b,m=1)=>[a[0]+b[0]*m,a[1]+b[1]*m,a[2]+b[2]*m];
  const mul=(a,m)=>[a[0]*m,a[1]*m,a[2]*m];
  const mix=(a,b,m)=>plus(mul(a,1-m),b,m);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=v=>mul(v,1/(hypot(...v)||1));
  const rgb=hex=>{const c=new Color(hex);return [c.r,c.g,c.b];};
  const [brown,red,copper,honey,cream,pearl,cocoa,rose,black]=[
    0x622e1b,0xad4c21,0xd57633,0xecac62,0xffe6bf,0xfff3db,0x382019,0xd6806a,0x130d0d
  ].map(rgb);
  const sides=[-1,1];
  let seed=7547;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Smoothly interpolate the centre, radii and bend of each sculpted section.
  function spline(nodes,t){
    const f=clamp(t)*(nodes.length-1),i=min(nodes.length-2,Math.floor(f)),u=f-i;
    const a=nodes[max(0,i-1)],b=nodes[i],c=nodes[i+1],d=nodes[min(nodes.length-1,i+2)];
    return b.map((x,j)=>x+.5*u*(c[j]-a[j]+u*(2*a[j]-5*x+4*c[j]-d[j]+u*(3*(x-c[j])+d[j]-a[j]))));
  }

  function part(origin,draw){
    const positions=[],normals=[],colours=[],indices=[],strands=[];
    function vertex(p,n,c){
      const i=positions.length/3;
      positions.push(p[0]-origin[0],p[1]-origin[1],p[2]-origin[2]);
      normals.push(...n);colours.push(...c);
      return i;
    }
    // Tapered guard hairs use the underlying skin normal. A tangent comb
    // keeps strands flowing along the cheeks, down the belly and up the brush.
    function hair(p,n,growth,length,width,c,lift){
      const along=unit(plus(growth,n,-dot(n,growth)));
      const side=unit(cross(n,along));
      const bent=plus(plus(along,n,lift),side,(random()-.5)*.44);
      const axis=unit(plus(side,n,random()-.5));
      const base=plus(p,n,-min(.002,length*.08));
      const tip=plus(base,bent,length);
      const root=mul(c,.70+random()*.26),light=mul(c,1.05+random()*.32);
      const k=vertex(plus(base,axis,-width),n,root);
      vertex(plus(base,axis,width),n,root);
      vertex(tip,unit(plus(n,bent,.15)),light);
      // Explicit winding on both sides preserves lighting at grazing angles.
      strands.push(k,k+1,k+2,k,k+2,k+1);
    }
    function skin(rows,sectors,shape,paint,groom){
      const grid=[];
      for(let j=0;j<=rows;j++){
        const row=[],t=j/rows;
        for(let k=0;k<sectors;k++){
          const a=tau*k/sectors,p=shape(t,a);
          row.push({p,c:typeof paint==='function'?paint(p,t,a):paint});
        }
        grid.push(row);
      }
      for(let j=0;j<=rows;j++){
        for(let k=0;k<sectors;k++){
          const one=grid[j][k],next=(k+1)%sectors,prev=(k+sectors-1)%sectors;
          const across=grid[min(rows-1,max(1,j))];
          const along=plus(grid[min(rows,j+1)][k].p,grid[max(0,j-1)][k].p,-1);
          const n=unit(cross(along,plus(across[next].p,across[prev].p,-1)));
          one.n=n;one.id=vertex(one.p,n,one.c);
        }
      }
      for(let j=0;j<rows;j++){
        for(let k=0;k<sectors;k++){
          const l=(k+1)%sectors,A=grid[j][k],B=grid[j+1][k],C=grid[j][l],D=grid[j+1][l];
          indices.push(A.id,B.id,C.id,C.id,B.id,D.id);
          if(!groom)continue;
          const area=hypot(...cross(plus(D.p,A.p,-1),plus(C.p,B.p,-1)))*.5;
          const count=Math.floor(area*groom.density+random());
          for(let h=0;h<count;h++){
            const u=random(),v=random();
            const sample=field=>mix(mix(A[field],B[field],u),mix(C[field],D[field],u),v);
            const p=sample('p'),n=unit(sample('n'));
            const coat=groom.brush(p,n,(j+u)/rows,tau*(k+v)/sectors);
            if(!coat)continue;
            const [direction,size,width,lift=.41]=coat;
            hair(p,n,direction,size*(.48+.8*random()),width*(.45+.7*random()),
              mul(sample('c'),(.65+.61*random())*(random()<.065?1.43:1)),lift*(.68+random()*.64));
          }
        }
      }
    }
    function oval(c,x,y,z,rx,ry,rz,tilt=0,yaw=0,res=14,groom){
      const shape=(t,a)=>{
        const b=PI*(t-.5),u=rx*cos(b)*cos(a),v=ry*sin(b),w=rz*cos(b)*sin(a);
        const q=u*cos(tilt)-v*sin(tilt);
        return [x+q*cos(yaw)-w*sin(yaw),y+u*sin(tilt)+v*cos(tilt),z+q*sin(yaw)+w*cos(yaw)];
      };
      skin(Math.ceil(res*.66),res,shape,c,groom);
    }
    function loft(nodes,paint,groom,rows=28,count=40){
      skin(rows,count,(t,a)=>{
        const [x,y,z,r,w,b=0]=spline(nodes,t);
        return [x+r*cos(a)*cos(b),y+r*cos(a)*sin(b),z+w*sin(a)];
      },paint,groom);
    }
    function strand(nodes,width,c,sections=12){
      // A transported frame keeps thin whiskers round along the curve.
      skin(sections,6,(t,a)=>{
        const v=unit(plus(spline(nodes,t+.001),spline(nodes,t-.001),-1));
        const n=unit(cross(v,Math.abs(v[1])>.95?[0,0,1]:[0,1,0])),b=cross(n,v);
        const r=width*(1-.8*t)*smooth(0,.06,t)*smooth(1,.87,t);
        return plus(plus(spline(nodes,t),n,r*cos(a)),b,r*sin(a));
      },c);
    }
    draw({loft,oval,skin,hair,strand});
    const g=new BufferGeometry();
    for(const [name,values] of [['position',positions],['normal',normals],['color',colours]]){
      g.setAttribute(name,new BufferAttribute(new Float32Array(values),3));
    }
    g.setIndex(indices.concat(strands));g.computeBoundingSphere();
    // In a wide shot an individual hair is smaller than a pixel. Share the
    // same skin and joints and keep a scattering of guard hairs at the rim.
    let distant=g;
    if(strands.length>1500){
      distant=new BufferGeometry();
      for(const key of Object.keys(g.attributes))distant.setAttribute(key,g.attributes[key]);
      for(let i=0;i<strands.length;i+=6*13)indices.push(...strands.slice(i,i+6));
      distant.setIndex(indices);distant.boundingSphere=g.boundingSphere;
    }
    return {g,distant,origin};
  }

  const pieces={};
  pieces.plume=part([-.17,.18,0],({loft})=>{
    // The outer arc opens out first. At the crest the brush curls forward.
    const spine=[
      [-.09,.17,0,0,0,1.33],[-.25,.15,0,.089,.09,1.35],
      [-.405,.199,0,.127,.13,1.04],[-.524,.335,0,.166,.156,.58],
      [-.585,.514,0,.196,.177,.24],[-.591,.70,0,.223,.194,-.12],
      [-.536,.871,0,.226,.188,-.49],[-.432,.985,0,.187,.164,-.98],
      [-.312,1.033,0,.148,.132,-1.46],[-.209,1.031,0,.107,.104,-1.80],
      [-.121,.996,0,.064,.064,-2.06],[-.065,.942,0,0,0,-2.35]
    ];
    loft(spine,(p,t,a)=>{
      const edges=smooth(.22,1,Math.abs(cos(a)));
      const streak=.5+.5*cos(14*a+.55*sin(12*t)+2*t);
      const base=mix(brown,red,.24+.50*smooth(.15,.55,t));
      const golden=mix(copper,honey,.55*edges+.31*streak);
      const warm=mix(base,golden,.07+.62*edges+.16*streak+.09*t);
      return mix(warm,cream,.55*smooth(.78,1,t)+.14*edges*streak);
    },{density:6100,brush:(p,n,t,a)=>{
      const b=spline(spine,t)[5],s=smooth(.08,.31,t);
      return [[-sin(b),cos(b),.10*sin(a*7+t*2)],.063+.068*s,.0046,.38+.13*s];
    }},54,56);
  });
  const downward={density:7200,brush:()=>[[-.32,-1,0],.035,.0038,.44]};
  pieces.trunk=part([-.055,.25,0],({loft})=>{
    loft([
      [-.075,.055,0,0,0],[-.074,.077,0,.137,.14],[-.056,.134,0,.210,.189],
      [-.049,.231,0,.231,.208],[-.035,.327,0,.222,.202],
      [-.003,.413,0,.199,.181],[.033,.502,0,.176,.157],[.07,.579,0,.149,.144],
      [.116,.65,0,.102,.111],[.138,.683,0,0,0]
    ],([x,y,z],t,a)=>{
      const bib=smooth(.45,.8,cos(a)+.05*sin(y*19));
      return mul(mix(mix(red,copper,.25+.44*cos(a)),mix(cream,pearl,t),bib),
        .68+.32*smooth(.05,.25,y)-.29*smooth(.40,.60,y));
    },downward,36,56);
  });
  pieces.haunches=part([-.055,.25,0],({oval})=>{
    for(const s of sides){
      oval((p,t,a)=>mul(mix(red,copper,.15+.48*smooth(.2,1,t)),.6+.44*t),
        -.047,.192,.134*s,.167,.166,.116,-.62,-s*.05,24,downward);
    }
  });
  pieces.feet=part([-.102,.058,0],({oval,strand})=>{
    for(const s of sides){
      oval(mix(red,brown,.44),.013,.055,.145*s,.158,.052,.062,-.04,s*.14,18,downward);
      for(let i=-1;i<=1;i++){
        const x=.143-.012*i*i,z=s*(.16+i*.037);
        oval(mix(copper,brown,.21),x,.032,z,.063,.029,.026,-.045,s*.14,14,downward);
        strand([[x+.043,.032,z],[x+.063,.029,z],[x+.075,.019,z+s*.006]],.009,brown,6);
      }
    }
  });
  pieces.forelegs=part([.066,.464,0],({oval,strand})=>{
    for(const s of sides){
      oval(mix(red,copper,.52),.101,.420,s*.149,.076,.117,.061,.37,-s*.31,20,downward);
      oval(copper,.181,.364,s*.142,.108,.057,.049,.07,-s*.40,18,downward);
      oval(mix(copper,honey,.24),.263,.385,s*.086,.063,.048,.043,.44,-s*.48,16);
      for(let i=-1;i<=1;i++){
        const x=.315-.005*i*i,y=.381+i*.023,z=s*(.079+.003*i);
        oval(mix(copper,red,.36),x,y,z,.052,.016,.019,.26,-s*.75,14);
        strand([[x+.027,y+.008,z-s*.017],[x+.039,y+.01,z-s*.037],[x+.044,y+.005,z-s*.047]],.0055,brown,5);
      }
    }
  });
  pieces.nut=part([.298,.398,0],({oval,loft})=>{
    loft([[.295,.294,0,0,0],[.294,.317,0,.042,.039],[.296,.357,0,.073,.071],
      [.298,.405,0,.077,.073],[.302,.436,0,.066,.061],[.304,.449,0,0,0]],
      (p,t,a)=>mul(mix(honey,brown,.34+.25*t),.92+.078*cos(a*19)),null,14,42);
    oval(([x,y,z],t,a)=>mul(mix(brown,cocoa,.44),.96+.18*sin(a*23)*cos(t*22)),
      .305,.435,0,.087,.037,.083,-.12,0,46);
    oval(brown,.312,.477,0,.012,.029,.012,-.41);
  });
  const earTinge=rgb(0xe8a18c),innerEar=rgb(0x923f30);
  pieces.head=part([.119,.563,0],({skin,loft,oval,strand,hair})=>{
    const skull=[
      [.18,.515,0,0,0],[.198,.533,0,.107,.127],[.208,.568,0,.170,.197],
      [.203,.613,0,.207,.240],[.187,.665,0,.224,.253],[.164,.721,0,.233,.246],
      [.147,.786,0,.220,.235],[.137,.849,0,.184,.203],[.133,.897,0,.127,.141],
      [.127,.925,0,.064,.075],[.126,.932,0,0,0]
    ];
    // The brow, muzzle and cheek pads are continuous with the skull.
    skin(55,88,(t,a)=>{
      const [x,y,,r,w]=spline(skull,t),z=w*sin(a),f=cos(a);
      const nose=exp(-(((y-.638)/.064)**2+(z/.113)**2))*smooth(.4,.93,f);
      const pad=exp(-(((y-.616)/.048)**2+((Math.abs(z)-.065)/.057)**2))*smooth(.5,.9,f);
      return [x+r*f+.056*nose+.020*pad,y,z];
    },([x,y,z],t,a)=>{
      const f=cos(a),h=Math.abs(z);
      const d=hypot((h-.129)/.082,(y-.731)/.085);
      const cheeks=smooth(.731,.623,y+.022*cos(a*4))*smooth(-.55,.62,f);
      const muzzle=smooth(.148,.065,h)*smooth(.709,.646,y)*smooth(.6,.95,f);
      const mask=smooth(1.42,.83,d)*smooth(.34,.8,f);
      const glow=.36+.34*f-.13*cos(a*4)+.035*sin(a*11);
      let tone=mix(red,copper,clamp(glow));
      tone=mix(tone,honey,.54*mask);
      tone=mix(tone,mix(honey,cream,.68),cheeks);
      tone=mix(tone,pearl,max(muzzle,smooth(.59,.528,y)));
      tone=mix(tone,rose,.22*exp(-(((h-.194)/.044)**2+((y-.665)/.027)**2))*smooth(.27,.6,f));
      tone=mix(tone,brown,.72*smooth(.89,.61,d)*smooth(.54,.89,f));
      return mul(tone,.84+.16*smooth(.52,.71,y));
    },{density:10200,brush:([x,y,z],n)=>{
      const mask=hypot((Math.abs(z)-.129)/.073,(y-.731)/.068);
      if(x>.276&&mask<1.03||x>.43)return null;
      const length=x>.34 ? .012 : y<.735 ? .031 : .022;
      return [[-.88,(y-.726)*4.5,z*3.1],length,.0028,.49];
    }});
    for(const s of sides){
      // Rolled, cupped pinnae with a darker inner well and a soft pale rim.
      skin(22,36,(t,a)=>{
        const u=PI*(t-.5),h=sin(u),w=cos(u),f=cos(a);
        const outside=w*sin(a)*.084;
        const cup=smooth(.15,.95,f)*w*w;
        return [.072-.037*h+.051*f*w-.057*cup-.29*s*outside,
          .895+.133*h,.157*s+ .049*h*s+outside];
      },(p,t,a)=>{
        const inside=smooth(.35,.82,cos(a))*smooth(.14,.45,t)*smooth(.95,.74,t);
        const rim=mix(copper,brown,smooth(.56,.98,t));
        return mix(rim,mix(innerEar,earTinge,.22+.72*smooth(.24,.69,t)),inside);
      },{density:8200,brush:(p,n,t,a)=>cos(a)>.43?[[.1,.88,.12*s],.013,.0019,.26]:[[-.36,1,.18*s],.024+.018*t,.0027,.47]});
      for(let k=0;k<37;k++){
        const z=.032*(random()-.5),len=.028+.052*random();
        hair([.043+random()*.009,1.016-random()*.016,.202*s+z],[.34,.92,s*.18],
          [-.51,1,s*.5],len,.0025,mix(brown,red,random()*.63),.33);
      }
      // A short dark philtrum branches into a soft upward curve.
      strand([[.474,.651,0],[.476,.636,s*.002],[.476,.624,s*.016],
        [.474,.62,s*.033],[.473,.622,s*.046],[.47,.628,s*.057],[.463,.637,s*.067],
        [.453,.642,s*.076]],.0046,cocoa,23);
      for(let k=0;k<3;k++){
        const d=(k-1)*.026;
        strand([[.422,.633+d*.43,.099*s],[.452,.636+d*.68,.136*s],
          [.453,.636+d*1.04,.206*s],[.427,.618+d*1.68,(.293+.018*k)*s]],.00185,mix(cocoa,honey,.18));
      }
    }
    loft([[.466,.639,0,0,0],[.469,.646,0,.013,.015],
      [.471,.658,0,.021,.033],[.47,.668,0,.018,.038],[.465,.676,0,.012,.031],
      [.462,.681,0,0,0]],(p,t)=>mix(black,cocoa,t*t),null,12,24);
    oval(rgb(0xad7560),.487,.668,.007,.003,.0037,.012,.2,0,10);
  });
  // The eyes are inset in the cheeks. A dark limbal ring encloses a brown iris
  // and pupil, while the two catchlights move with the eye during a blink.
  const eyeOrigin=[.35,.729,0],iris=rgb(0x925436),sky=rgb(0x393334);
  pieces.eyes=part(eyeOrigin,({oval})=>{
    for(const s of sides){
      oval((p,t,a)=>{
        const u=sin(a)*cos(PI*(t-.5)),v=sin(PI*(t-.5));
        const r=hypot(u+.075*s,v-.03);
        const amber=smooth(.57,.81,r)*smooth(1,.85,r)*smooth(.35,-.8,v);
        return mix(mix(black,iris,amber*.97),sky,.58*smooth(.2,.78,v));
      },.35,.729,.124*s,.036,.059,.062,.015,s*.57,38);
    }
  });
  pieces.shine=part(eyeOrigin,({oval})=>{
    for(const s of sides){
      for(const [u,v,r,c] of [[-.017,.025,.014,0xfffafa],[.015,.012,.005,0xfffef4],[.011,-.033,.005,0xffd6a6]]){
        const d=.036*sqrt(1-(u/.062)**2-(v/.059)**2);
        oval(rgb(c),.35+d*cos(.57)-u*sin(.57)*s,.729+v,.124*s+s*d*sin(.57)+u,
          .004,r,r*.91,-.02,s*.57,12);
      }
    }
  });

  const coats=[0xfff9f4,0xeacaba,0xffebe0].map((tint,i)=>new MeshStandardMaterial({
    color:tint,roughness:.91,vertexColors:true,emissive:i===1?0x160b06:0x1b0c04
  }));
  const gloss=new MeshStandardMaterial({vertexColors:true,roughness:.19});
  const glints=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  return function buildSquirrel(variant=0){
    const id=Math.abs(Math.trunc(variant))%6;
    const root=new Group(),pivot=new Group(),coatsByDistance=[];
    root.name='赤松鼠';root.add(pivot);
    function attach(name,parent,base,material=coats[id%3]){
      const p=pieces[name],o=base?pieces[base].origin:[0,0,0];
      const mesh=new Mesh(p.g,material);
      if(p.g!==p.distant)coatsByDistance.push([mesh,p]);
      mesh.name='松鼠 · '+name;mesh.receiveShadow=true;
      mesh.position.set(...plus(p.origin,o,-1));
      parent.add(mesh);return mesh;
    }
    const tail=attach('plume',pivot),hips=attach('haunches',pivot);
    const feet=attach('feet',hips,'haunches'),body=attach('trunk',pivot);
    const hands=attach('forelegs',body,'trunk'),head=attach('head',body,'trunk');
    const eyes=attach('eyes',head,'head',gloss);
    attach('shine',eyes,'eyes',glints);
    const nut=attach('nut',hands,'forelegs');
    const phase=id*2.39996;
    function pose(t=0,jump=0,crouch=0,look=0,still=false){
      const time=t+phase,idle=(1-jump)*(1-crouch);
      const interest=Math.abs(look);
      const breath=sin(3.52*time)*idle;
      const twitch=sin(time*9.4)*max(0,sin(time*1.8))**8;
      const nibble=idle*max(0,sin(time*1.84))**5;
      pivot.position.y=.055*jump-.037*crouch;
      hips.rotation.z=-.87*jump;
      hips.scale.y=1-.155*crouch;
      const flex=sin(PI*jump);
      feet.rotation.z=-1.42*jump**1.6;
      feet.scale.y=1/hips.scale.y;
      feet.position.x=-.047-.111*flex;
      feet.position.y=(-.192+.037*crouch+.102*flex)/hips.scale.y;
      body.rotation.z=-.87*jump-.35*crouch+.017*breath+.017*interest*idle;
      head.rotation.z=.65*jump+.19*crouch+idle*(.059*sin(2.5*time)+.14*interest-.115*nibble+.026*twitch);
      head.rotation.y=idle*(.13*sin(1.69*time)+.038*twitch-.49*look);
      head.rotation.x=idle*(.062*sin(time*2.9)+.086*look);
      hands.rotation.z=.22+.29*jump+.27*crouch+.043*breath+.18*nibble+.048*twitch*idle;
      nut.rotation.z=-.08+.065*twitch;
      tail.rotation.z=.55*jump+.11*crouch+(.049*sin(2.17*time)+.031*twitch)*idle;
      tail.rotation.x=.115*sin(1.72*time)+.052*twitch;
      const blink=(time+.27)%(3.32+.11*id);
      eyes.scale.y=still ? 1 : 1-.935*max(0,1-Math.abs(blink-.115)/.089);
    }
    function detail(close){
      for(const [mesh,p] of coatsByDistance)mesh.geometry=close?p.g:p.distant;
    }
    pose();return {root,pose,detail};
  };
};
