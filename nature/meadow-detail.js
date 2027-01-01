// A single clearing on the eastern bank of the original creek. Local +Z points east,
// +X points north. All root positions are measured on the same terrain as the path.
window.createMeadowDetail = function({THREE, model, forest, maps=forest.maps, groundAt}) {
  const {Group, Mesh, BufferGeometry, BufferAttribute, MeshStandardMaterial,
    MeshLambertMaterial, DoubleSide, Vector3: V, Color} = THREE;
  const {sin,cos,sqrt,PI,abs,pow} = Math, TAU=PI*2;
  const view=[50.8,.894,27.36,1.583,.405,1.084,1.309];
  const root=new Group();
  root.name='东溪东岸 · 成长之林';
  root.rotation.y=view[3];
  root.position.set(view[0],0,view[2]);
  root.visible=false;
  model.add(root);
  const center=new V(view[0],view[1],view[2]);
  const ground=(x,z)=>groundAt(view[0]+z,view[2]-x,-1);
  const valid=(x,z,pad=.025)=>groundAt(view[0]+z,view[2]-x,pad);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let seed=174771;
  function rnd(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;}
  const rand=(a,b)=>a+(b-a)*rnd(), pick=arr=>arr[Math.floor(rnd()*arr.length)];
  const clamp=x=>Math.min(1,Math.max(0,x));
  function smooth(x){x=clamp(x);return x*x*(3-2*x);}
  const vec=(x,y,z)=>new V(x,y,z), up=vec(0,1,0);
  const polar=(a,r=1,y=0)=>vec(cos(a)*r,y,sin(a)*r);
  const colors=new Map();
  function color(c){
    if(!colors.has(c)) colors.set(c,new Color(c));
    return colors.get(c);
  }
  const time={value:0}, day={value:1};
  // One travelling gust crosses the tall grasses, the hanging branch and the flowers.
  // Its arrival time follows the field used for the rest of the mountain.
  function gust(at){
    const a=time.value-at;
    return smooth((.27+sin(.87*a+.71*sin(.36*a))+.24*sin(1.46*a))/1.1);
  }
  function material(mode,map,normalMap){
    const m= map ? new MeshStandardMaterial({map,normalMap,roughness:.88,side:DoubleSide,vertexColors:true})
                 : new MeshLambertMaterial({side:DoubleSide,vertexColors:true});
    m.customProgramCacheKey=()=> 'east-clearing-v2-'+mode;
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{meadowTime:time,summerLight:day});
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
        uniform float meadowTime;
        attribute float springiness;
        varying vec3 meadowPosition;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vec3 worldSprout=(modelMatrix*vec4(position,1.)).xyz;
        float wave=meadowTime-dot(worldSprout.xz,vec2(.158,.069));
        float wind=smoothstep(-.27,.83,sin(.87*wave+.71*sin(.36*wave))+.24*sin(1.46*wave));
        float swaying=.76*wind+.21*sin(wave*3.16+worldSprout.z*6.)+.08*sin(wave*5.+worldSprout.x*11.);
        transformed.x += springiness*swaying;
        transformed.y -= springiness*(.35*wind+.08*sin(wave*4.4));
        transformed.z -= springiness*.18*swaying;
        meadowPosition=(modelMatrix*vec4(transformed,1.)).xyz;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        uniform float meadowTime;
        uniform float summerLight;
        varying vec3 meadowPosition;`)
      .replace('#include <opaque_fragment>',`vec2 q=meadowPosition.xz+meadowPosition.y*vec2(.38,-.73);
        q.y+=.021*sin(1.44*meadowTime+.86*q.x);
        float lace=sin(q.x*24.+2.8*sin(q.y*11.))+cos(q.y*28.+1.6*sin(q.x*17.))+sin(q.x*52.+q.y*37.)*.33;
        float lightPatch=smoothstep(-.66,.86,lace);
        outgoingLight *= mix(vec3(1.),mix(vec3(.64,.74,.81),vec3(1.23,1.16,1.02),lightPatch),summerLight*${mode==='butterfly'?'0.24':'0.86'});
        outgoingLight += diffuseColor.rgb*vec3(1.,.961,.819)*summerLight*${mode==='butterfly'?'0.46':mode==='petals'?'0.24':'0.044'};
        #include <opaque_fragment>`);
    };
    return m;
  }
  const herbs=material('foliage'), bloom=material('petals'), wingMat=material('butterfly');
  const wood=material('bark',maps.bark,maps.barkN), rock=material('granite',maps.rock,maps.rockN);
  const woods=[0x607e33,0x798e31,0x465e23,0x688825,0x91a73c,0x84a52a];
  // Stems, flowers and each independently moving wing are batched by material.
  class Shapes {
    constructor(){this.p=[];this.f=[];this.rgb=[];this.uv=[];this.w=[];}
    point(p,c,light=1,wind=0,u=p.x*2.4+p.z*.58,v=p.y*2.6-p.z*.72){
      const rgb=color(c);
      this.p.push(p.x,p.y,p.z);this.rgb.push(rgb.r*light,rgb.g*light,rgb.b*light);
      this.w.push(wind);this.uv.push(u,v);
      return this.w.length-1;
    }
    strip(a,b,wrap=false){
      for(let i=0;i<a.length-(wrap?0:1);i++){
        const j=(i+1)%a.length;
        if(a[i]!==a[j]&&a[i]!==b[i])this.f.push(a[i],a[j],b[i]);
        if(b[i]!==b[j]&&a[j]!==b[j])this.f.push(a[j],b[j],b[i]);
      }
    }
    tube(pts,radii,c,n=6,bend=0,bark=false){
      let last,tangent,dist=0;
      for(let i=0;i<pts.length;i++){
        const axis=pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(i-1,0)]).normalize();
        if(!tangent)tangent=abs(axis.y)>.94?vec(0,0,1):up.clone();
        const b=axis.clone().cross(tangent).normalize();
        tangent=b.clone().cross(axis).normalize();
        if(i)dist+=pts[i].distanceTo(pts[i-1]);
        const ring=[],t=i/(pts.length-1), rr=radii[i];
        for(let j=0;j<n+(bark?1:0);j++){
          const a=j*TAU/n, riff=bark?1+.076*sin(5*a+.8*t)+.048*sin(7*a-.5*t):1;
          const p=pts[i].clone().addScaledVector(tangent,rr*riff*cos(a)).addScaledVector(b,rr*riff*sin(a));
          ring.push(this.point(p,c,(bark?.91+.29*sin(7*a-.41*t):.75+.25*t),bend*t*t, j/n,dist*1.8));
        }
        if(last)this.strip(last,ring,!bark);
        last=ring;
      }
    }
    oval(p,rx,ry,rz,c,n=7,rot=0,wind=0,noise=0){
      let prev;
      const steps=Math.max(4,Math.floor(n*.56));
      for(let k=0;k<=steps;k++){
        const lat=(k/steps-.5)*PI,ring=[];
        for(let j=0;j<n;j++){
          if((k===0||k===steps)&&j){ring.push(ring[0]);continue;}
          const a=j*TAU/n,r=1+noise*(sin(3*a+2*lat)+.5*cos(7*a-6*lat));
          const x=rx*cos(a)*cos(lat)*r, y=ry*sin(lat)*r,z=rz*sin(a)*cos(lat)*r;
          ring.push(this.point(vec(p.x+x*cos(rot)-y*sin(rot),p.y+x*sin(rot)+y*cos(rot),p.z+z),c,.7+.3*(k/steps),wind));
        }
        if(prev)this.strip(ring,prev,true);
        prev=ring;
      }
    }
    draw(name,mat,parent=root,casts=false){
      const g=new BufferGeometry();
      for(const [k,data,size] of [['position',this.p,3],['color',this.rgb,3],['uv',this.uv,2],['springiness',this.w,1]]){
        g.setAttribute(k,new BufferAttribute(new Float32Array(data),size));
      }
      g.setIndex(this.f);g.computeVertexNormals();g.computeBoundingSphere();
      const o=new Mesh(g,mat);o.name=name;o.receiveShadow=true;o.castShadow=casts;
      o.raycast=()=>{};o.userData.airborne=true;
      parent.add(o);return o;
    }
  }
  function leaf(b,p,dir,w,arch,c,flex=0,detail=false){
    const side=dir.clone().cross(up).normalize(),res=detail?8:4;
    let row;
    for(let i=0;i<=res;i++){
      const t=i/res,curve=sin(PI*t),width=w*pow(curve,.76);
      const mid=p.clone().addScaledVector(dir,t);mid.y+=arch*curve;
      const ring=(i===0||i===res)?Array(3).fill(b.point(mid,c,i?1.15:.46,flex*t*t)):[-1,0,1].map(sideSign=>{
        const q=mid.clone().addScaledVector(side,width*sideSign);
        q.y-=width*abs(sideSign)*.32;
        return b.point(q,c,(.46+.69*t)*(sideSign===0?1.2:.93),flex*t*t);
      });
      if(row)b.strip(row,ring);
      row=ring;
    }
  }
  const meadow=new Shapes(),daisies=new Shapes();
  const perches=[];
  const white=[0xfff9e9,0xfffdfa,0xfff8f4,0xfffcf8,0xf0ebe0];
  const gold=[0xffbf22,0xffd337,0xd87b0a,0xf9a613];
  function daisy(x,z,h,r,hero=false,pink=false){
    const groundY=ground(x,z),b=hero?new Shapes():daisies;
    const base=vec(x,groundY-.018,z), origin=hero?new V():base;
    const tilt=hero?.33:rand(-.43,.5);
    const side=vec(cos(tilt),sin(tilt),0),normal=vec(-sin(tilt),cos(tilt),.41).normalize(),across=side.clone().cross(normal).normalize();
    const pts=[];
    for(let i=0;i<=9;i++){
      const t=i/9;
      pts.push(origin.clone().add(vec(.069*t-.034*sin(t*PI),h*t,.011*sin(PI*t))));
    }
    b.tube(pts,pts.map((_,i)=>.0046-.00022*i),0x74952a,7,hero?0:.013);
    for(let j=1;j<7;j++){
      const a=j*2.31;
      leaf(b,pts[j],polar(a,rand(.056,.126),rand(.014,.07)),rand(.009,.026),.026,pick(woods),hero?0:.017,true);
    }
    const p=pts[9], at=(x,y,z)=>p.clone().addScaledVector(side,x*r).addScaledVector(normal,y*r).addScaledVector(across,z*r);
    const petals=pink?6:hero?20:14;
    for(let i=0;i<petals;i++){
      const a=i*TAU/petals+rand(-.06,.06),extension=rand(.87,1.096),drop=rand(-.29,-.045),c=pink?pick([0xdc94c9,0xe89bcd,0xeac3eb]):pick(white);
      let row;
      const res=hero?9:5;
      for(let j=0;j<=res;j++){
        const t=j/res,ray=(.228+t*.756)*extension;
        const w=(pink?.291:.131)*(.18+.82*pow(sin(t*2.86+.21),.64))*(j===res?.61:1);
        const ring=[];
        for(let q=-2;q<=2;q+=hero?1:2){
          const v=q*.5,dy=drop*t+(.146+(i%2)*.041)*sin(t*PI)+.057*v*v+.012*cos(q*2);
          ring.push(b.point(at(ray*cos(a)-w*v*sin(a),dy,ray*sin(a)+w*v*cos(a)),c,.67+.38*t+.035*cos(q*2),hero?0:.013));
        }
        if(row)b.strip(row,ring);row=ring;
      }
    }
    b.oval(p,.32*r,.168*r,.32*r,0xef9b0d,15,tilt,hero?0:.013);
    const pollen=hero?116:16;
    for(let i=0;i<pollen;i++){
      const f=sqrt((i+.5)/pollen),a=i*2.39996;
      const q=at(.307*f*cos(a),.169*sqrt(1-f*f)+rand(0,.020),.307*f*sin(a));
      const d=r*(hero?.030:.074);
      b.oval(q,d,1.7*d,d,pick(gold),4,tilt,hero?0:.013);
    }
    if(hero){
      const stem=b.draw('白瓣雏菊 · 第'+(perches.length+1)+'处落点',bloom);
      stem.position.copy(base);
      perches.push({stem,base,top:p.clone().addScaledVector(normal,.18*r).add(vec(.004,.022,0)),world:new V()});
    }
  }
  // The two wings close vertically on the flower. Openings, wing spots, veins, hair
  // and scalloped fore/hind margins remain at the same local attachment as they flap.
  function makeButterfly(pink){
    const insect=new Group();insect.name=pink?'粉白蝶 · 掠过林缘':'柠黄粉蝶 · 花间停落';root.add(insect);
    const b=new Shapes(),wings=[];
    const umber=0x302417,gray=0x594735;
    const unit=.00232;
    const mm=(x,y,z)=>vec(x*unit,y*unit,z*unit);
    b.oval(mm(7.5,.6,0),.024,.0051,.0052,0x907447,12,.06);
    b.oval(mm(0,0,0),.012,.008,.008,0x443720,12);
    b.oval(mm(-6,.8,0),.0068,.0068,.0068,umber,10);
    for(let i=0;i<64;i++){
      const a=rand(0,TAU),t=rand(-3,10),r=t<4?3.28:2.23;
      b.tube([mm(t,r*cos(a),r*sin(a)),mm(t+1,(r+.87)*cos(a),(r+.87)*sin(a))],[.00032,.000045],pick([gray,0x9a834c,0xd6bf73]),3);
    }
    for(const s of [-1,1]){
      b.oval(mm(-7,1,s*2.4),.0033,.0034,.0033,0x211b17,8);
      b.oval(mm(-7.65,1.7,s*3.35),.00083,.00091,.00084,0xe5ddc3,5);
      const tip=mm(-26,12,s*9);
      b.tube([mm(-7,2,s),mm(-15,7,s*5),tip],[.00051,.00034,.00048],umber,5);
      b.oval(tip,.00144,.00086,.00085,gray,6,-.5);
      for(let i=0;i<3;i++){
        const x=i*6-7;
        b.tube([mm(i*3-3,-1,s),mm(x,-3.3,s*4),mm(x*1.27,-7.6,s*5),mm(x*1.42,-11+x*.29,s*5),mm(x*1.42-1.6,-11.1+x*.29,s*5)],[.00071,.00061,.00047,.00032,.00015],umber,5);
      }
      const wing=new Shapes();
      for(const fore of [true,false]){
        function at(f,t,offset=0){
          const a=t*PI;
          let x=fore?-3+26*t-6*sin(a):17+4*t+15*sin(.79*a);
          let y=fore?5+45*pow(Math.max(0,sin(.81*a)),.69)-13.5*t*t:32*pow(1-t,.72)-4*t+5*sin(a);
          return mm((x+2)*f-2,y*f,s*(.94+(fore?0:1.09)+.42*sin(9*t)*f+offset));
        }
        const N=36;
        let prev,hinge;
        for(let j=0;j<=N;j++){
          const t=j/N;
          const margin=fore?.957-(.159-.042*sin(27*t))*clamp(Math.min((t-.204)*13,(.71-t)*14)):.961;
          const row=[0,.25,.57,margin-.026,margin,1].map((f,i)=>{
            const c=i>=4?0x514331:pink?[0xdfad9f,0xf8cbcd,0xffede1,0xffeadf][i]:[0xb69f48,0xeacd4d,0xffeb77,0xfff5bc][i];
            if(i===0)return hinge ??= wing.point(at(0,0),c);
            return wing.point(at(f,t),c,1+.057*sin(39*t));
          });
          if(prev)wing.strip(prev,row);prev=row;
          if(j%4===1){
            const v=[];
            for(let k=0;k<=6;k++)v.push(at(.075+.899*k/6,t+.065*(1-t)*sin(PI*k/6),.065));
            wing.tube(v,v.map((_,i)=>.00041-.00003*i),0x8a6729,4);
          }
          if(fore&&margin<.904&&j%3===0)wing.oval(at(.889,t,.14),.0014,.00192,.00072,0xfff4df,6);
          if(j%2===0)wing.tube([at(.997,t),at(1.024,t)],[.00025,.000057],0xe8d698,3);
        }
        if(fore)for(const [f,t] of [[.62,.349],[.734,.667]])wing.oval(at(f,t,.09),.00245,.00277,.00076,gray,8);
      }
      const mesh=wing.draw(s===1?'翅面及翅脉 · 右':'翅面及翅脉 · 左',wingMat,insect);
      wings.push({mesh,s});
    }
    b.tube([mm(-7,-1,0),mm(-10,-4,0),mm(-11,-9.4,0)],[.00045,.00034,.00017],umber,4);
    b.draw('触角、口器与六足',wingMat,insect);

    insect.scale.setScalar(pink?.72:1);
    return {insect,wings};
  }
  daisy(-.347,.124,.281,.087,true);
  daisy(-.165,-.087,.324,.064,true);
  daisy(-.516,-.012,.426,.066,true);
  for(const [x,z,h,r,p] of [[-.593,.108,.206,.064],[-.448,.222,.235,.044,1],[-.191,.23,.187,.047],[-.29,-.278,.373,.037],[-.533,.061,.296,.047],[-.406,-.087,.274,.042,1],[-.26,.30,.157,.038],[-.166,.075,.145,.032,1],[.21,-.52,.298,.044],[.29,-.41,.301,.042],[-.62,-.44,.297,.033,1]]){
    daisy(x,z,h,r,false,p);
  }
  daisies.draw('溪边花丛 · 雏菊与酢浆草',bloom);
  const tree=new Shapes(),stones=new Shapes();
  // Tie the roots into the trunk of the existing pine at (51.14,26.69).
  const trunkX=.668,trunkZ=.337;
  const footY=ground(trunkX,trunkZ);
  const trunk=vec(trunkX,footY,trunkZ);
  tree.tube([vec(.67,footY-.09,.33),vec(.665,footY+.069,.341),vec(.667,footY+.272,.337),vec(.673,footY+.72,.328),vec(.675,footY+1.05,.337)],[.173,.143,.091,.062,.037],0xd3a87f,22,0,true);
  for(let i=0;i<10;i++){
    const a=i*2.39996,d=rand(.34,.66),pts=[],rr=[];
    for(let j=0;j<10;j++){
      const f=j/9,x=trunkX+cos(a)*d*f+.025*sin(12*f+a),z=trunkZ+sin(a)*d*f+.031*sin(8*f);
      const baseY=ground(x,z);
      pts.push(vec(x,baseY+.020+.194*pow(1-f,5)-.031*f+.012*sin(9*f+i),z));
      rr.push((.052+.021*cos(i*7))*(1-f)+.005);
    }
    tree.tube(pts,rr,0xca956c,10,0,true);
  }
  const branch=[vec(.68,1.49,.24),vec(.36,1.435,.175),vec(-.012,1.40,.198),vec(-.353,1.318,.137),vec(-.64,1.267,.127)];
  tree.tube(branch,[.04,.025,.016,.01,.003],0xb4945d,8,.027,true);
  for(let i=0;i<26;i++){
    const p=branch[2].clone().lerp(branch[4],i/26);
    const d=vec(rand(-.154,.084),rand(-.116,.022),rand(-.095,.112));
    leaf(meadow,p,d,rand(.029,.053),.023,pick(woods),.034,true);
  }
  // The trunk bends back into the original pine above the eye-level shot.
  // Scalloped ribs in the bark continue across its exposed roots.
  tree.tube([
    vec(.676,footY-.032,.329),vec(.664,.623,.299),vec(.624,.801,.231),
    vec(.594,.946,.197),vec(.62,1.164,.188),vec(.665,1.42,.297),vec(.67,1.688,.342)
  ],[.181,.182,.153,.135,.12,.079,.037],0xf0bb94,36,0,true);
  const rootLines=[
    [[.612,.99,.217],[.558,.864,.227],[.467,.802,.183],[.417,.753,.196],[.367,.722,.231],[.343,.641,.256],[.261,.599,.271],[.207,.52,.304]],
    [[.617,.94,.253],[.566,.819,.302],[.533,.747,.338],[.519,.654,.367],[.394,.619,.382],[.346,.601,.411],[.292,.542,.464]],
    [[.612,.899,.184],[.564,.798,.128],[.476,.776,.083],[.406,.764,.047],[.354,.706,.062],[.316,.672,.022],[.253,.571,.033],[.212,.486,.041]],
    [[.68,.807,.282],[.634,.74,.383],[.651,.694,.43],[.59,.635,.486],[.468,.581,.56],[.442,.531,.607]]
  ];
  for(const [i,line] of rootLines.entries()){
    const pts=line.map(([x,y,z])=>vec(x,y,z));
    const end=pts[pts.length-1];end.y=ground(end.x,end.z)-.009;
    tree.tube(pts,pts.map((p,j)=>.005+(.057-i*.006)*pow(1-j/(pts.length-1),1.3)),0xe1b38c,14,0,true);
  }
  tree.draw('红松 · 盘根和斜枝',wood,root,true);
  for(let i=0;i<66;i++){
    const a=rand(0,TAU),d=rand(.08,.54), x=trunk.x+d*cos(a),z=trunk.z+d*sin(a);
    if(!valid(x,z))continue;
    const p=vec(x,ground(x,z)-.007,z),r=rand(.009,.059);
    stones.oval(p,r,r*.66,r*1.23,0xd7d5cc,8,.06,.0,.115);
  }
  const boulder=vec(.452,ground(.45,.102)+.079,.102);
  stones.oval(boulder,.247,.264,.229,0xacc4bb,28,.091,0,.048);
  stones.oval(vec(.344,.469,.247),.119,.125,.11,0x9bafa6,13,.134,0,.092);
  for(let i=0;i<136;i++){
    const x=rand(-.21,.21),z=rand(-.86,.53);
    if(!valid(x,z))continue;
    const r=rand(.001,.018);
    stones.oval(vec(x,ground(x,z),z),r,r*.51,r*.75,pick([0xa69c85,0xd9b88b,0xba8e62]),5,.04);
  }
  stones.draw('林隙 · 岩石和松散砾粒',rock,root,true);
  function blade(p,d,h,w,c,wind,tuft){
    let row,tip;
    const side=vec(d.z,.002,-d.x).normalize();
    const steps=tuft?6:4;
    for(let i=0;i<=steps;i++){
      const t=i/steps;
      tip=p.clone().addScaledVector(d,t*t);
      tip.y+=h*(t+.188*sin(PI*t));
      const indices=[-1,1].map(s=>meadow.point(tip.clone().addScaledVector(side,s*w*(1-.96*t*t)),c,.32+t*.9,wind*t*t));
      if(row)meadow.strip(row,indices);
      row=indices;
    }
    if(tuft)for(let i=0;i<16;i++){
      const t=i/16,q=tip.clone().add(vec(.129*t,.041*t-.033*t*t,.016*t));
      meadow.oval(q,.025*(1-.42*t),.0034,.0043,i%2?0xeac47e:0xe6cd91,4,.19+.37*sin(i*2.33),wind);
    }
  }
  for(let i=0;i<179;i++){
    const side=rnd()<.52?-1:1;
    const x=side*rand(.142,.874),z=rand(-1.15,.532);
    if(!valid(x,z)||(z>.221&&abs(x)<.195))continue;
    const p=vec(x,ground(x,z)-.008,z),tall=x<-.36&&z<-.201;
    for(let j=0;j<8;j++){
      const a=rand(0,TAU),h=rand(.066,.221)*(tall?2.06:1);
      const d=polar(a,h*rand(.36,.799));d.x+=h*.21;
      blade(p,d,h,rand(.002,.0076),pick(woods),h*rand(.129,.431),false);
    }
    if(tall&&rnd()<.48){
      const h=rand(.426,.716);
      blade(p,vec(h*.53,0,h*.119),h,.0021,0xdab777,h*.246,true);
    }
    if(z<.381&&i%2===0)for(let k=0;k<4;k++){
      leaf(meadow,p,polar(rand(0,TAU),rand(.066,.134),rand(.05,.149)),rand(.013,.037),.029,pick(woods),.017,true);
    }
  }
  for(let i=0;i<6;i++){
    const x=rand(.282,.632),z=rand(-.29,.342);
    const base=vec(x,ground(x,z)-.008,z);
    for(let k=0;k<4;k++){
      const a=k*1.56+i*.4,r=rand(.135,.258),pts=[],radii=[];
      for(let j=0;j<=12;j++){
        const t=j/12,d=polar(a,r*t,r*(.43*t+.281*sin(t*PI)));
        const p=base.clone().add(d);
        pts.push(p);radii.push(.0018*(1-.85*t));
        if(j>1)for(const s of [-1,1]){
          const width=r*(.012+.173*sin(PI*t));
          leaf(meadow,p,polar(a+s*.947,width,.017),.033*r,.008,woods[(k+i)%woods.length],.012*t*t);
        }
      }
      meadow.tube(pts,radii,0x8d9e34,4,.012);
    }
  }
  for(const [x,z,r] of [[.266,.272,.032],[.183,.199,.024]]){
    const p=vec(x,ground(x,z)+r*.82,z);
    meadow.oval(p,1.39*r,.68*r,.66*r,0x553817,12,.11);
    for(let i=0;i<42;i++){
      const t=(i+.5)/42,a=i*2.39996;
      const off=vec((t-.5)*2.45,cos(a)*sin(t*PI)*.67,sin(a)*sin(t*PI)*.78);
      meadow.oval(p.clone().addScaledVector(off,r),r*.36,r*.183,r*.17,i%3===0?0xaa6d33:0x78411e,5,.323*cos(a));
    }
  }
  // Irregular collars of moss, following the curved shoulder of the granite.
  const velvets=[0x7f9b2a,0x758727,0x526d1d,0x879c37,0x536e17];
  for(let i=0;i<304;i++){
    const a=rand(0,TAU),rad=rand(.15,.955);
    const dx=cos(a)*rad,dz=sin(a)*rad,dy=sqrt(1-rad*rad);
    if(sin(8*dx+2*cos(dz*3))+sin(6*dz+dx*4)<-.34)continue;
    const p=boulder.clone().add(vec(.247*dx-.021*dy,.266*dy+.018*dx,.229*dz));
    const size=rand(.009,.031);
    meadow.oval(p,size,size*.64,size*.84,pick(velvets),5,.19);
    if(i%3===0)leaf(meadow,p,polar(a,.024,.038),.004,.009,pick(velvets),.004);
  }
  // Bracken curls over the sunlit stone, in front of the darker roots.
  for(let k=0;k<6;k++){
    const p=vec(.537,.751,.138),pts=[];
    const d=polar(2.58-k*.87,.146+.038*cos(3*k));
    for(let i=0;i<=12;i++){
      const t=i/12,q=p.clone().addScaledVector(d,t);
      q.y+=.122*t+.048*sin(PI*t)+.023*k*t;
      pts.push(q);
      if(i>2)for(const side of [-1,1]){
        const spread=.036*sin(PI*t)+.005;
        leaf(meadow,q,polar(2.58-k*.87+side*1.03,spread,.01),.006,.007,k%2?0x91b62d:0x637e1a,.008*t*t);
      }
    }
    meadow.tube(pts,pts.map((_,i)=>.0021-.000143*i),0x8da02c,4,.008);
  }
  const track=new Shapes();
  let row;
  for(let i=0;i<=56;i++){
    const z=.63-i*.034,x=.022+.086*sin(5*z+.3),half=.139+.024*sin(z*11)+rand(-.012,.012);
    const points=[];
    for(let j=-4;j<=4;j++){
      const px=x+j*half/4;
      points.push(track.point(vec(px,ground(px,z)+.006,z),0xffdeac,.59+(.72-.044*j*j)*rand(.79,1.18),0,px*3,z*3));
    }
    if(row)track.strip(row,points);
    row=points;
  }
  track.draw('溪边林隙 · 松针土径',material('path',maps.soil,maps.soilN));
  for(let i=0;i<86;i++){
    const z=rand(-.81,.53),x=.022+.086*sin(5*z+.3)+rand(-.129,.129);
    const p=vec(x,ground(x,z)+.008,z),d=polar(rand(0,TAU),rand(.027,.09));
    const tip=p.clone().add(d);tip.y=ground(tip.x,tip.z)+.009;
    if(i%9===0)leaf(meadow,p,d,.012,.009,pick([0xd0902c,0xc6722d,0xcba152]));
    else meadow.tube([p,p.clone().lerp(tip,.5).addScaledVector(up,.002),tip],[.00036,.00093,.00032],0xb37c45,3);
  }
  meadow.draw('迎风草穗 · 绿蕨与落果',herbs);
  const lemon=makeButterfly(false),whiteWing=makeButterfly(true);
  const stations=[0,1,2], pinkStops=[1,2,0];
  function visit(butterfly,pink,sun){
    const period=8.5;
    const t=time.value+(pink?5.96:0),idx=Math.floor(t/period)%3;
    const stops=pink?pinkStops:stations;
    const local=(t%period)/period, phase=clamp((local-(pink?.54:.655))/(pink?.46:.345));
    const raised=sin(phase*PI),f=smooth(phase);
    const start=perches[stops[idx]].world,end=perches[stops[(idx+1)%3]].world;
    const insect=butterfly.insect;
    insect.visible=sun>.014;
    insect.scale.setScalar((pink?.67:1)*sun);
    insect.position.copy(start).lerp(end,f);
    insect.position.y+=raised*((pink?.215:.204)+.029*sin(t*8.83))-(pink?.006:0);
    insect.position.x+=raised*(.049*cos(t*5.93)+(pink?-.077:.014));
    insect.position.z+=raised*.087*sin(phase*PI*2);
    if(pink){insect.position.z-=raised*.026;insect.position.x-=raised*.012;}
    const inFlight=smooth(raised*5);
    insect.rotation.set(.063*sin(t*5)*inFlight,.08+.27*sin(t*.81)+inFlight*.66*sin(t*4.74),.054+(.104*cos(t*3.41)-.28)*inFlight,'YXZ');
    const resting=.127+.112*(1+sin(3.11*t));
    const angle=resting+inFlight*(.91+.64*sin(t*39.86)-resting);
    for(const {mesh,s} of butterfly.wings)mesh.rotation.x=s*angle;
  }
  function update(camera,elapsed,daylight=1){
    const d2=camera.position.distanceToSquared(center);
    root.visible=d2<8.5*8.5;
    if(!root.visible)return;
    time.value=reduced.matches?0:elapsed;
    day.value=daylight;
    const wind=gust(50.8*.158+27.36*.069);
    for(let i=0;i<perches.length;i++){
      const {stem,world,top}=perches[i];
      stem.rotation.z=-.046*wind-.013*sin(time.value*3.1+i*.97);
      world.copy(top).applyQuaternion(stem.quaternion).add(stem.position);
    }
    const sun=smooth((daylight-.08)/.46)*smooth((5.8-Math.sqrt(d2))/2.3);
    visit(lemon,false,sun);
    visit(whiteWing,true,sun);
  }
  return {view,update};
};
