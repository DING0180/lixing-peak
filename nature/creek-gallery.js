// Each pair uses the opposite point on the other promenade as its target.
(() => {
  'use strict';
  const {pairs}=window.creekWalk;
  const count=pairs.length*2, sites=new Array(count);
  pairs.forEach(([x,z,u,v],i)=>{
    const yaw=Math.atan2(u-x,v-z);
    sites[i]=[x,z,yaw];
    sites[count-i-1]=[u,v,yaw-Math.PI];
  });
  const id=i=>String(i+1).padStart(2,'0');
  const bank=i=>i<pairs.length?'西岸':'东岸';
  const author=i=>window.peakPack.ready ? window.peakCreekNames?.[i]||'' : '';
  const pieces=i=>window.peakPack.ready ? window.peakCreekWorks?.[id(i)]||[] : [];

  // Preserve the old willows, class trees and their names. Only trim the
  // low pendants and unmarked saplings inside the viewing corridors.
  window.inCreekReadingBay=(x,z,r=0,depth=3.25)=>{
    if(x<32||x>58||z< -42||z>59)return false;
    for(const [u,v,a] of sites){
      const dx=x-u,dz=z-v;
      if(Math.abs(dx)>4.9||Math.abs(dz)>4.9)continue;
      const facing=dx*Math.sin(a)+dz*Math.cos(a);
      if(facing<-.35-r||facing>depth+r)continue;
      const tangent=dx*Math.cos(a)-dz*Math.sin(a);
      if(Math.abs(tangent)<r+Math.max(.33,.92-.18*facing))return true;
    }
    return false;
  };

  function makeLetters(T,leaves,wind){
    // A single atlas and one draw for all 28 writing surfaces. Only the
    // six small ink paintings come from the site; titles and seals are local.
    const W=432,H=280,cols=5,rows=6;
    const paper=document.createElement('canvas');
    paper.width=W*cols;paper.height=H*rows;
    const ctx=paper.getContext('2d'),ink=new T.CanvasTexture(paper);
    ink.colorSpace='srgb';ink.anisotropy=4;
    const art=new Image();
    const script='"STXingkai","华文行楷","STKaiti","KaiTi","Kaiti SC","Songti SC",serif';
    function column(value,x,y,size,advance){
      ctx.font=size+'px '+script;
      for(const ch of value){ctx.fillText(ch,x,y,size*1.08);y+=advance;}
    }
    function paint(i){
      const c=ctx,works=pieces(i),name=author(i);
      c.save();
      c.translate(i%cols*W,Math.floor(i/cols)*H);
      c.fillStyle='#f7e9cb';c.fillRect(0,0,W,H);
      if(art.naturalWidth){
        // Rotate paintings by station, with the opposite bank a half-cycle ahead.
        // Any three consecutive pairs show all six paintings.
        const pair=Math.min(i,count-1-i);
        const k=[4,0,3,2,1,5][(pair+(i<pairs.length?0:3))%6];
        const w=art.naturalWidth/2,h=art.naturalHeight/3;
        c.drawImage(art,k%2*w+4,Math.floor(k/2)*h+4,w-8,h-8,0,0,W,H);
      }
      c.textAlign='center';c.textBaseline='middle';
      c.fillStyle='#1d211f';
      column('东溪诗笺',376,49,42,47);
      // A hand-pressed vermilion seal, keeping the central digits unobstructed.
      c.save();c.translate(376,235);c.rotate(.039*Math.sin(11*i+2));
      c.fillStyle='#983723';c.fillRect(-16,-16,32,32);
      c.strokeStyle='#f6d2a3';c.strokeRect(-13.6,-13.6,27.2,27.2);
      for(let j=0;j<4;j++){
        c.rotate(Math.PI/2);
        for(let t=-16;t<16;t++){
          const wear=Math.sin(7.91*t+11.7*i+57.2*j+.7*t*t);
          c.fillStyle=wear>0?'#efcf9b':'#b24028';
          c.fillRect(t,-16.6,1.16,.63+1.42*Math.abs(wear)**9);
          if(wear<-.88)c.fillRect(t,-13.5,1.2,1.4);
        }
      }
      c.fillStyle='#ffefd3';c.font='bold 19px serif';c.fillText(id(i),0,1);
      c.restore();
      if(name){
        c.fillStyle='#4e473a';
        if(/^[a-zA-Z]+$/.test(name)){
          c.translate(313,44);c.rotate(Math.PI/2);c.font='italic 30px Georgia,serif';
          c.textAlign='left';c.fillText(name,0,0,182);c.rotate(-Math.PI/2);c.translate(-313,-44);c.textAlign='center';
        }else column(name,310,58,28,33);
      }
      if(works.length){
        const title=Array.from(works[0].title);
        c.fillStyle='#373f3a';
        column(title.length>9?title.slice(0,8).join('')+'…':title.join(''),264,69,20,22);
      }
      c.restore();
    }
    const repaint=()=>{for(let i=0;i<count;i++)paint(i);ink.needsUpdate=true;};
    repaint();
    art.onload=repaint;
    art.src='nature/maps/creek-letter.webp';
    const card=new T.PlaneGeometry(1.185,.765);
    const paintMat=new T.MeshLambertMaterial({map:ink,emissive:0x090806});
    // Recess beneath the timber lip, with filtered skylight from the bank.
    // Local coordinates stay tied to the page as the camera turns. Keep
    // the ink and the name column dark against a softly lit reading area.
    paintMat.customProgramCacheKey=()=> 'creek-letter-atlas-3';
    paintMat.onBeforeCompile=shader=>{
      shader.uniforms.boughs={value:leaves};
      shader.uniforms.paperWind=wind;
      const varying='varying vec2 onPaper; varying vec2 shoot;\n';
      shader.vertexShader='attribute vec2 panelSlot;\n'+varying+shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        onPaper=vMapUv;
        shoot=fract(panelSlot*mat2(.331,.712,.621,.389)+vec2(.12,.43));
        vMapUv=(panelSlot+.006+.988*vMapUv)/vec2(${cols}.,${rows}.);`);
      shader.fragmentShader='uniform sampler2D boughs; uniform float paperWind;\n'+varying+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 p=onPaper;
        vec2 edge=min(p,1.-p)*vec2(1.185,.765);
        float inset=min(edge.x,edge.y);
        float eave=1.-smoothstep(.014,.19,1.-p.y+.084*(p.x-.5));
        float falloff=.18*(1.-smoothstep(.001,.047,inset))+.285*eave;
        float diagonal=p.x-.42*p.y;
        float gleam=1.-smoothstep(.009,.255,abs(diagonal-.179-.25*(shoot.x-.5)));
        vec3 sunRay=vec3(0.,.7,0.);
        #if NUM_DIR_LIGHTS > 0
          sunRay=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
        #endif
        float tilt=p.y*.63+shoot.y*9.2;
        vec2 drift=vec2(sin(paperWind*1.24+tilt),cos(.91*paperWind+tilt));
        float dir=shoot.x>.53?-1.:1.;
        vec2 twig=vec2(.52,.49)+(shoot-.5)*.127+mat2(.567*dir,-.282,.225*dir,.538)*(p-.5);
        twig+=sunRay.xz*.041+drift*vec2(.009,.005);
        float leaf=texture2D(boughs,twig,3.42).a;
        vec2 stem=vec2(.648,.618)+mat2(-.634,-.057,-.16,.37)*(p-.5)-shoot*.251;
        float neighbour=texture2D(boughs,stem-drift*.007,3.14).a;
        float collar=smoothstep(.03,.44,abs(p.x-.54)+.58*abs(p.y-.39));
        float shelter=(.29+.65*collar)*(.85-.71*smoothstep(.42,.84,p.x));
        shelter*=smoothstep(.12,.97,leaf+.68*neighbour)*(.7+.56*shoot.y);
        float sunlit=smoothstep(.024,.67,sunRay.y);
        // Broken shafts of light fall on the painting. Reserve the
        // right-hand ink column and the vermilion seal for easy reading.
        float title=smoothstep(.52,.759,p.x);
        gleam*=(1.-title)*(1.-.68*smoothstep(.1,.71,leaf+.37*neighbour));
        vec3 lamp=mix(vec3(.941,.853,.724),vec3(1.792,1.478,1.056),gleam);
        lamp+=vec3(.104,.085,.061)*title;
        lamp*=1.-falloff-(.292+.193*sunlit)*shelter;
        outgoingLight=(.68*outgoingLight+.42*diffuseColor.rgb)*lamp;
        #include <opaque_fragment>`);
    };
    const sheet=new T.InstancedMesh(card,paintMat,count);
    const slots=new sheet.instanceMatrix.constructor(new Float32Array(count*2),2);
    card.setAttribute('panelSlot',slots);
    for(let i=0;i<count;i++)slots.setXY(i,i%cols,rows-1-Math.floor(i/cols));
    sheet.name='东溪 · 学生作品笺';sheet.receiveShadow=true;
    return {sheet,repaint};
  }

  window.createCreekBoards=function({THREE:T,model,maps,kit,forest,groundAt,app,fly,deckLine,friendshipDeck}){
    const wind={value:0};
    const {sheet,repaint}=makeLetters(T,forest.maps.hardwood,wind);
    // A frame may change batch as it recedes. Keep the printed sheets
    // and the public student indices in their original, stable order.
    const nearIDs=new Uint8Array(count),farIDs=new Uint8Array(count);
    function bodies(coarse,ids){
      return window.makeCreekBoardBody(T,maps,kit,coarse).children.map(o=>{
        const inst=new T.InstancedMesh(o.geometry,o.material,count);
        inst.name='东溪 · '+o.name;
        inst.castShadow=true;inst.receiveShadow=true;
        const cast=inst.raycast;
        inst.raycast=function(ray,list){
          if(!this.visible)return;
          const first=list.length;
          cast.call(this,ray,list);
          for(let j=first;j<list.length;j++)list[j].instanceId=ids[list[j].instanceId];
        };
        return inst;
      });
    }
    const near=bodies(false,nearIDs),far=bodies(true,farIDs),frames=[...near,...far];
    const poses=[];
    // Keep every board on the centre of its landing. Scale the writing
    // surface with the frame and resolve both stone feet in the same space.
    const size=1.11;
    const pos=new T.Object3D(),offset=new T.Matrix4().makeTranslation(0,1.12,.071);
    const entries=sites.map(([x,z,yaw],i)=>{
      const dx=.64*size*Math.cos(yaw),dz=-.64*size*Math.sin(yaw);
      const y=window.creekWalk.deckHeight(i)+.012;
      pos.position.set(x,y,z);pos.scale.set(size,size,1);pos.rotation.y=yaw;pos.updateMatrix();
      poses.push(pos.matrix.clone());
      nearIDs[i]=farIDs[i]=i;
      for(const batch of frames)batch.setMatrixAt(i,pos.matrix);
      sheet.setMatrixAt(i,pos.matrix.clone().multiply(offset));
      for(const k of [-1,1])forest.shade(x+k*dx,z+k*dz,.38,.82);
      return [x,y+.90*size,z,yaw,.061,2.59*size,2.82];
    });
    const hits=[sheet,...frames];
    for(const mesh of hits){
      mesh.userData.creekBoard=true;mesh.computeBoundingSphere();
      model.add(mesh);
    }
    forest.maps.shade.needsUpdate=true;
    const path=window.makeCreekPath({THREE:T,model,kit,forest,maps,groundAt,sites,boardSize:size});
    hits.push(...path.parts);
    model.updateMatrixWorld(true);

    const vistas=[
      ['溪心对望',[42.671455,-2.14,32.03,3.054956,0.087446,8.53,10.076149]],
      ['上游花径',[47.14,-.87,-25.7,-.051655,.135713,12.95,14.8562]],
      ['两岸俯瞰',[46.51,-.8,23.123,-.125,.61,82.795,169]],
      ['西岸漫步',[36,-1.8,53,0,.184,4.58,3.78]],
      ['东岸漫步',[53,0,-36,Math.PI,.184,4.58,3.78]],
      ['过桥漫步',[49,-1.1,13,0,.245,4.58,3.78]],
      ['友谊桥漫步',[37,-1.4,54,0,.242,4.58,3.78]],
      ['营地到树林',[24.5,1.2,49.5,0,.228,4.58,3.78]],
      ['沿溪飞览',[40,-1.84,55.7,0,.756,16.35,25.4]]
    ];
    let current=-1,along=false;
    const bar=document.createElement('div');
    bar.id='creekNav';bar.className='glass';bar.hidden=true;
    bar.setAttribute('role','group');bar.setAttribute('aria-label','东溪诗笺');
    bar.innerHTML=`
      <button type="button" data-step="-1" aria-label="上一栏" title="上一栏"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
      <select aria-label="选择同学的作品栏"></select>
      <button type="button" data-step="1" aria-label="下一栏" title="下一栏"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
      <input data-position hidden type="range" aria-label="沿步廊移动" min="0" max="1000" value="0">
      <button type="button" data-pace hidden>漫步</button>
      <button type="button" data-along hidden>沿廊</button>
      <button type="button" data-across hidden title="查看正对岸的作品栏">对岸</button>
      <button type="button" data-seals hidden aria-controls="creekPins" aria-expanded="true">隐藏编号</button>
      <button type="button" data-read hidden>读作品</button>`;
    const choose=bar.querySelector('select'),across=bar.querySelector('[data-across]'),open=bar.querySelector('[data-read]');
    const angle=bar.querySelector('[data-along]');
    app.append(bar);

    // A stroll follows the masonry, not the old hillside camera floor.
    // Let the eye rise through clustered steps in one motion. Only blend
    // the camera, preserving each tread and the level reading bays.
    const walk=window.creekWalk;
    const pace=bar.querySelector('[data-pace]'),scrub=bar.querySelector('[data-position]');
    let progress=0,moving=false;
    const routeLength=walk.end-walk.start-1;
    function setWalking(yes){
      moving=yes;
      const flying=current===-9,action=flying?'飞览':'漫步';
      pace.textContent=yes?'暂停':progress>=1?(flying?'重播':'重走'):action;
      pace.setAttribute('aria-label',(yes?'暂停':progress>=1?'重新':'开始')+action);
    }
    function setRoute(index){
      const active=index===-4||index===-5||guidedRoutes.has(index);
      pace.hidden=scrub.hidden=!active;
      for(const el of bar.querySelectorAll('[data-step]'))el.hidden=active;
      if(active){
        progress=0;scrub.value='0';
        scrub.setAttribute('aria-label',index===-9?'沿溪飞览进度':'沿步廊移动');
      }
      setWalking(active&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
    pace.onclick=()=>{
      if(progress>=1){progress=0;scrub.value='0';}
      setWalking(!moving);
    };
    scrub.oninput=()=>{progress=Number(scrub.value)/1000;setWalking(false);};
    const blend=x=>Math.max(0,Math.min(1,x));
    function footHeight(z){
      const {grades}=walk;
      let height=grades[0][1];
      for(let i=1;i<grades.length;i++){
        const [at,h]=grades[i],t=blend(.5+(z-at)/1.35);
        if(!t)break;
        height+=(h-grades[i-1][1])*t*t*(3-2*t);
      }
      return height;
    }
    const lane=.78;
    // Trace the two approaches and the actual plank tops. Distances include
    // the rise of the arch, so the visitor walks at a steady pace.
    function trace(){
      const line=[];
      function add([x,y,z]){
        const p=line[line.length-1];
        const d=p?p.d+Math.hypot(x-p.x,y-p.y,z-p.z):0;
        line.push({x,y,z,d});
      }
      function finish(start,end){
        const length=line[line.length-1].d;
        function at(d){
          if(d<=0)return line[0];
          if(d>=length)return line[line.length-1];
          let i=0,j=line.length-1;
          while(j>i+1){
            const k=(i+j)>>1;
            if(line[k].d<d)i=k;else j=k;
          }
          const a=line[i],b=line[j],t=(d-a.d)/(b.d-a.d);
          return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};
        }
        return {at,length,start,end};
      }
      return {add,finish,distance:()=>line[line.length-1].d};
    }
    function crossing(){
      const {add,finish,distance}=trace();
      const approach=(side,s)=>{
        const t=blend((side<0?s-11.5:-s-3.1)/2.8);
        const [x,,z]=walk.point(side,s,lane-.339*t*t*(3-2*t));
        return [x,footHeight(s),z];
      };
      const bend=(a,b,u,v)=>{
        for(let i=1;i<14;i++){
          const t=i/14,r=1-t;
          add([r*r*a[0]+2*r*t*u+t*t*b[0],r*a[1]+t*b[1],r*r*a[2]+2*r*t*v+t*t*b[2]]);
        }
      };
      const first=deckLine[0],last=deckLine[deckLine.length-1];
      const left=approach(-1,5.71),right=approach(1,4.23);
      for(let i=64;i>=0;i--)add(approach(-1,5.71+i*.142));
      bend(left,first,left[0],first[2]);
      const start=distance();
      deckLine.forEach(add);
      const end=distance();
      bend(last,right,right[0],last[2]);
      for(let i=0;i<=71;i++)add(approach(1,4.23-i*.142));
      return finish(start,end);
    }
    const bridge=crossing();
    // Follow the stone centres through the two switchbacks. Join the
    // measured centreline of the 48 chestnut planks at the upper turns.
    function friendship(){
      const {add,finish,distance}=trace();
      function approach(side){
        const {at,rise,run,count}=walk.landings.find(l=>l.side===side&&l.dir>0);
        const stones=walk.bridgeApproaches.get(side);
        const points=[];
        const first=side<0?53.08:54.765;
        function bank(s,h){
          const u=blend((s-first)/(at-first));
          const [x,,z]=walk.point(side,s,.314+.436*u*u*(3-2*u));
          points.push([x,h,z]);
        }
        for(let t=first;t<at;t+=.146)bank(t,footHeight(t));
        const low=walk.level(at);
        for(let i=0;i<count;i++)bank(at+run*(i+.5),low+i*rise);
        const turn=stones[0],z=(turn.z0+turn.z1)/2;
        const [x]=walk.point(side,at+run*count,.75);
        points.push([x,turn.y,z]);
        for(const s of stones)points.push([(s.x0+s.x1)*.5,s.y,(s.z0+s.z1)*.5]);
        return points;
      }
      approach(-1).forEach(add);
      const start=distance();
      friendshipDeck.forEach(add);
      const end=distance();
      approach(1).reverse().forEach(add);
      return finish(start,end);
    }
    const southern=friendship();
    const ease=t=>{t=blend(t);return t*t*(3-2*t);};
    function friendPace(){
      const {length,start,end}=southern,d=progress*length;
      const deck=ease(Math.min(d-start+.23,end-d+.28)/1.84);
      const lane=ease((start-7.55-d)/1.72);
      return .744+.415*deck+.35*lane;
    }
    // Average the support heights on each side of a riser. Preserve
    // the tighter turning radius where the steps join the stone walk.
    function stepCentre(at,d,span,rise){
      const p=at(d),l=at(d-span),r=at(d+span);
      const x=.5*p.x+.25*(l.x+r.x),z=.5*p.z+.25*(l.z+r.z);
      const y=.28*p.y+.18*(l.y+r.y+at(d-rise).y+at(d+rise).y);
      return {x,y,z};
    }
    // From the camp gate to the last bend of the memorial grove. Read
    // the two graded lanes, the return steps and the actual bridge deck.
    function woodlandRoute(){
      const {add,finish,distance}=trace();
      function stones(side){
        const sections=walk.upperLinks.get(side);
        const points=sections.map(t=>[(t.x0+t.x1)/2,t.y,(t.z0+t.z1)/2]);
        return side<0?points.reverse():points;
      }
      walk.campLine.forEach(add);
      stones(-1).forEach(add);
      const start=distance();
      friendshipDeck.forEach(add);
      const end=distance();
      stones(1).forEach(add);
      walk.groveLine.forEach(add);
      return finish(start,end);
    }
    const woods=woodlandRoute();
    function woodsPose(state,aspect){
      const {length,start,end,at}=woods,d=progress*length;
      const {x,y,z}=stepCentre(at,d,.43,.203);
      const a=at(d-.89),b=at(d+2.09);
      const last=ease((d-length+5.63)/5.49),over=ease(Math.min(d-start-.7,end-.6-d)/5.17);
      let yaw=Math.atan2(a.x-b.x,a.z-b.z);
      // At the final bend look back towards the bridge through the trees.
      const turn=1.478-yaw;
      yaw+=.882*over+last*turn;
      const pitch=state.pitch-.63*Math.atan2(b.y-a.y,2.98)-.124*last;
      return eyePose(state,aspect,x,y+1.48,z,yaw+state.yaw,pitch,1+.125*last);
    }
    function woodsPace(){
      const d=woods.length*progress;
      const stair=ease((d-8.8)/1.74)*(1-ease((d-woods.start+.34)/1.51));
      const climb=ease((d-woods.end+1.74)/1.73)*(1-ease((d-woods.end-2.89)/1.48));
      return 1.27-.43*stair-.4*climb-.638*ease((d-woods.length+6.69)/2.86);
    }
    // Smooth the centre line across several landings. At this height an
    // unsmoothed heading would swing sharply at every bend and step.
    const sweepStart=walk.end-1.2,sweepLength=sweepStart-walk.start-4.6;
    function middle(z){return (walk.edge(-1,z)+walk.edge(1,z))*.5;}
    function sweepPose(state,aspect){
      const tz=sweepStart-sweepLength*progress;
      const a=middle(tz-10),b=middle(tz+10);
      const tx=(a+b+4*(middle(tz-5)+middle(tz+5))+6*middle(tz))/16;
      const focus=-1.84+1.16*progress;
      const yaw=state.yaw+Math.atan2(b-a,50);
      const angle=Math.min(1.32,Math.max(.29,state.pitch));
      const distance=25.4,flat=distance*Math.cos(angle);
      const span=Math.max(13.7,16.35/aspect)*Math.pow(3.2/state.zoom,.74);
      const y=focus+distance*Math.sin(angle);
      return {x:tx+flat*Math.sin(yaw),z:tz+flat*Math.cos(yaw),y,tx,tz,focus,
        angle,lowPitch:.29,minY:y-.16,span,fov:360/Math.PI*Math.atan(span/(2*distance))};
    }
    const guidedRoutes=new Map([
      [-6,{length:bridge.length,pose:crossPose,speed:()=>1.17}],
      [-7,{length:southern.length,pose:friendPose,speed:friendPace}],
      [-8,{length:woods.length,pose:woodsPose,speed:woodsPace}],
      [-9,{length:sweepLength,pose:sweepPose,speed:()=>2.25}]
    ]);
    function crossPose(state,aspect){
      const d=progress*bridge.length;
      const {x,y,z}=bridge.at(d),a=bridge.at(d-1.12),b=bridge.at(d+2.41);
      const near=blend(1-d/2.44),look=blend((d-bridge.length+3.7)/3.36),f=look*look*(3-2*look);
      const rail=blend(Math.min(d-bridge.start+1.8,bridge.end+1.7-d)/2.28);
      // The east approach ends on the water side of the 20th board.
      const [u,,v]=entries[19];
      const yaw=state.yaw+.208*near*near*(3-2*near)+(1-f)*Math.atan2(a.x-b.x,a.z-b.z)+f*Math.atan2(x-u,z-v);
      const pitch=state.pitch+.084*rail*rail*(3-2*rail)-.07*near-.132*f-.67*Math.atan2(b.y-a.y,3.53);
      // Ease the field of view out just at either end, so the raised eaves
      // and both plinths stay in frame as the visitor stops at the sign.
      const framing=1+.13*(near*near*(3-2*near)+f);
      return eyePose(state,aspect,x,y+1.48,z,yaw,pitch,framing);
    }
    function friendPose(state,aspect){
      const {length,start,end,at}=southern,d=progress*length;
      // Round the inside of the turns and ease the short risers.
      const {x,y,z}=stepCentre(at,d,.416,.193);
      const a=at(d-.76),b=at(d+2.02);
      const last=ease((d-length+2.63)/2.43),first=ease(1-d/2.48);
      const river=ease(Math.min(d-start-.54,end-d-.54)/5.49);
      let yaw=Math.atan2(a.x-b.x,a.z-b.z);
      const [u,,v]=entries[count-1],turn=Math.atan2(x-u,z-v)-yaw;
      yaw+=last*Math.atan2(Math.sin(turn),Math.cos(turn))-.441*first+1.456*river;
      const pitch=state.pitch-.57*(1-river)*Math.atan2(b.y-a.y,2.78)-.128*last-.12*first+.017*river;
      return eyePose(state,aspect,x,y+1.48,z-.289*river,yaw+state.yaw,pitch,1+.214*first+.339*last-.078*river);
    }
    function walkPose(state,aspect){
      const cross=guidedRoutes.get(state.pivot.creekView);
      if(cross)return cross.pose(state,aspect);
      const side=state.pivot.creekView===-4?-1:1;
      const z0=side<0?walk.end-.5:walk.start+.5;
      const at=z0+side*progress*routeLength;
      const [x,,z]=walk.point(side,at,lane);
      const [a,,b]=walk.point(side,at+side*3.4,.46);
      // Turn towards the facing landing at the end of each bank.
      const turn=blend(1-(1-progress)*routeLength/5.8);
      const yaw=Math.atan2(x-a,z-b)+state.yaw-(side>0?Math.PI:0)
        -turn*turn*(3-2*turn)*(side<0?1.99:2.24);
      const foot=footHeight(at),ahead=footHeight(at+side*2.3)-foot;
      return eyePose(state,aspect,x,foot+1.48,z,yaw,state.pitch-.64*Math.atan2(ahead,2.3));
    }
    function eyePose(state,aspect,x,y,z,yaw,pitch,framing=1){
      const angle=Math.min(.94,Math.max(-.58,pitch));
      const span=4.58*framing*Math.min(1.56,Math.max(1,1.2/aspect))*Math.pow(3.2/state.zoom,.62);
      const dist=3.78*Math.cos(angle);
      return {x,y,z,tx:x-Math.sin(yaw)*dist,tz:z-Math.cos(yaw)*dist,focus:y-dist*Math.tan(angle),
        angle,lowPitch:-.58,minY:y-.16,span,fov:360/Math.PI*Math.atan(span/7.56)};
    }
    function advance(dt){
      const crossingRoute=guidedRoutes.get(current);
      if(crossingRoute)return move(Math.min(dt,.12)*crossingRoute.speed()/crossingRoute.length);
      const s=current===-4?-1:1;
      const z=s<0?walk.end-.5-progress*routeLength:walk.start+.5+progress*routeLength;
      // A metre of riverfront and a metre of the offset walking lane
      // differ in a bend. Measure the camera's own route on both banks.
      const metres=Math.min(dt,.12)*1.58;
      if(!(metres>0))return;
      const [x,,v]=walk.point(s,z,lane);
      let dz=metres;
      // Two short corrections are sufficient even at the tightest bend.
      for(let pass=0;pass<2;pass++){
        const [a,,b]=walk.point(s,z+s*dz,lane);
        dz*=metres/Math.hypot(a-x,b-v);
      }
      move(dz/routeLength);
    }
    function move(amount){
      progress=Math.min(1,progress+amount);
      scrub.value=String(Math.round(progress*1000));
      if(progress===1)setWalking(false);
    }
    const reader=document.createElement('dialog');
    reader.id='creekReader';reader.setAttribute('aria-labelledby','creekTitle');
    reader.innerHTML=`
      <header><span></span><button type="button" aria-label="关闭作品" autofocus>关闭</button></header>
      <select aria-label="本学期作品"></select>
      <article><h2 id="creekTitle"></h2><small></small><div></div></article>`;
    app.append(reader);
    const library=reader.querySelector('select'),page=reader.querySelector('article'),body=page.querySelector('div');
    function clearPage(){
      const player=body.querySelector('video');
      if(player){player.pause();player.removeAttribute('src');player.load();}
      body.replaceChildren();
    }
    function showPage(){
      clearPage();
      const work=pieces(current)[library.selectedIndex];
      if(!work)return;
      page.querySelector('h2').textContent=work.title;
      page.querySelector('small').textContent=[work.type,author(current),work.date].filter(Boolean).join('  ·  ');
      if(work.video){
        const player=document.createElement('video');
        player.controls=true;player.playsInline=true;player.preload='none';
        player.setAttribute('aria-label',work.title);player.src=work.video;
        body.append(player);
      }
      if(work.text){
        const text=document.createElement('p');text.textContent=work.text;body.append(text);
      }
      page.scrollTop=0;
    }
    function read(){
      const works=pieces(current);
      if(!works.length)return;
      reader.querySelector('span').textContent='东溪诗笺  ·  '+bank(current)+' '+id(current);
      library.replaceChildren(...works.map((w,k)=>new Option(w.type+' · '+w.title,k)));
      library.hidden=works.length<2;
      showPage();reader.showModal();
    }
    library.onchange=showPage;
    reader.querySelector('button').onclick=()=>reader.close();
    reader.addEventListener('close',clearPage);
    function label(i){
      if(i<0)return '东溪诗笺 · '+vistas[-i-1][0];
      const n=pieces(i).length;
      return [bank(i)+' '+id(i),author(i),n?n+' 篇作品':window.peakPack.ready?'待刊':'东溪诗笺'].filter(Boolean).join(' · ');
    }
    function sync(){
      choose.value=String(current);
      bar.classList.toggle('creekOverview',current===-3);
      bar.classList.toggle('creekAlong',current>=0&&along);
      angle.hidden=across.hidden=current<0;
      angle.textContent=along?'正面':'沿廊';
      angle.title=along?'正面看作品栏':'沿石廊看作品栏与石阶';
      open.hidden=current<0||!pieces(current).length;
      if(!bar.hidden)document.getElementById('targetName').textContent=label(current);
    }
    // In the bird's-eye view, tie each seal to its real board. Move only
    // the labels out of the trees so neighboring names remain selectable.
    const seals=bar.querySelector('[data-seals]');
    let showSeals=true;
    seals.onclick=()=>{
      showSeals=!showSeals;
      pins.hidden=!showSeals;
      seals.textContent=showSeals?'隐藏编号':'显示编号';
      seals.setAttribute('aria-expanded',String(showSeals));
    };
    const pins=document.createElement('div');
    pins.id='creekPins';pins.hidden=true;
    const anchors=entries.map(([x,y,z],i)=>{
      const button=document.createElement('button');
      button.type='button';button.textContent=id(i);
      button.onclick=()=>visit(i);
      const line=document.createElement('i');
      pins.append(line,button);
      return {button,line,p:new T.Vector3(x,y+.81*size,z)};
    });
    app.append(pins);
    const projected=new T.Vector3();
    let previous='';
    function projectPins(camera,visible){
      if(!visible||camera.position.y<65){
        if(!seals.hidden){pins.hidden=true;seals.hidden=true;}
        previous='';
        return;
      }
      const w=app.clientWidth,h=app.clientHeight;
      const key=[w,h,camera.fov,...camera.matrixWorld.elements].join(',');
      if(previous===key)return;
      previous=key;
      const rect=app.getBoundingClientRect();
      const axis=w/2,margin=Math.min(w*.395,h*.245);
      const inset=h<500?12:19;
      let top=24,bottom=h-24;
      // The compact toolbar positions the two selects below its own box.
      for(const control of [bar,...app.querySelectorAll('nav, .brand, .tools, #natureView, #sunTime')]){
        const r=control.getBoundingClientRect();
        if(!r.height||r.right<rect.left+axis-margin-22||r.left>rect.left+axis+margin+22)continue;
        if(control===bar||control.tagName==='NAV')bottom=Math.min(bottom,r.top-rect.top-inset);
        else top=Math.max(top,r.bottom-rect.top+inset);
      }
      const dy=Math.min(33,(bottom-top)/(pairs.length-1));
      const positions=anchors.map(({p})=>{
        projected.copy(p).project(camera);
        return [(1+projected.x)*w/2,(1-projected.y)*h/2];
      });
      // The pins retire as soon as the camera leaves the whole-river view.
      if(dy<14||positions[0][1]<positions[pairs.length-1][1]||positions.some(([x,y])=>Math.abs(x-axis)>margin-17||y<0||y>h)){
        pins.hidden=true;seals.hidden=true;return;
      }
      seals.hidden=false;
      pins.hidden=!showSeals;
      // Keep opposite seals level. Fit them to the actual curve of
      // the creek, leaving the larger gap at the book-house bridge.
      const rows=[];
      for(let j=0;j<pairs.length;j++){
        const left=pairs.length-1-j,right=pairs.length+j;
        const centre=(positions[left][1]+positions[right][1])*.5;
        const minY=j?rows[j-1]+dy:top;
        rows.push(Math.min(bottom-left*dy,Math.max(minY,centre)));
      }
      pins.style.setProperty('--seal',Math.min(31,dy-2)+'px');
      for(const [i,{button,line}] of anchors.entries()){
        const west=i<pairs.length;
        const x=axis+(west?-margin:margin),y=rows[west?pairs.length-1-i:i-pairs.length];
        const [a,b]=positions[i];
        button.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
        line.style.width=Math.hypot(x-a,y-b)+'px';
        line.style.transform='translate('+a+'px,'+b+'px) rotate('+Math.atan2(y-b,x-a)+'rad)';
      }
    }
    function labels(){
      const options=vistas.map(([name],k)=>new Option(name,-1-k));
      for(const start of [0,pairs.length]){
        const group=document.createElement('optgroup');group.label=bank(start);
        for(let i=start;i<start+pairs.length;i++){
          anchors[i].button.title=label(i);
          anchors[i].button.setAttribute("aria-label","前往"+label(i));
          group.append(new Option([bank(i)+' '+id(i),author(i)].filter(Boolean).join(' · '),i));
        }
        options.push(group);
      }
      choose.replaceChildren(...options);previous='';sync();repaint();
    }
    labels();
    window.peakPack.whenReady(labels);
    window.addEventListener('creek-names',labels);
    function visit(i=-1,position){
      if(!Number.isInteger(i)||i>=count||i< -vistas.length)i=-1;
      current=i;
      if(i<0||bar.hidden)along=false;
      setRoute(i);
      if(!scrub.hidden&&Number.isInteger(position)&&position>=0&&position<=1000){
        scrub.value=String(position);
        scrub.oninput();
      }
      sync();
      if(!along)return fly(i<0?vistas[-i-1][1]:entries[i],label(i),i);
      // Both banks look towards the wooden bridge, with the selected
      // sheet in the foreground. Leave the paired board axes unchanged.
      const [x,y,z,yaw]=entries[i];
      const dir=(i<pairs.length?-1:1)*Math.sign(z-4);
      fly([x,y+.032,z,yaw+dir*1.355,.052,3.51*size,3.31],label(i),i,dir);
    }
    choose.onchange=()=>visit(Number(choose.value));
    for(const step of bar.querySelectorAll('[data-step]')){
      step.onclick=()=>{
        const d=Number(step.dataset.step);
        visit(((current<0?(d===1?-1:0):current)+d+count)%count);
      };
    }
    angle.onclick=()=>{along=!along;visit(current);};
    across.onclick=()=>visit(count-1-current);
    open.onclick=read;
    function pick(hit){
      if(!hit?.object.userData.creekBoard||!Number.isInteger(hit.instanceId))return false;
      if(!bar.hidden&&hit.instanceId===current&&pieces(current).length)read();
      else visit(hit.instanceId);
      return true;
    }
    // Packs keep every board available to the mirror, shadow camera and
    // raycaster. Only the main colour pass draws the visible prefix.
    // Bit 0 selects the near mesh, bit 1 marks an on-screen board.
    const state=new Uint8Array(count).fill(4);
    let activeCamera;
    function framePack(meshes,ids){
      let total=0,drawn=0;
      for(const mesh of meshes){
        mesh.onBeforeRender=(renderer,scene,camera)=>{
          if(camera===activeCamera)mesh.count=drawn;
        };
        mesh.onAfterRender=()=>{mesh.count=total;};
      }
      return nearFrame=>{
        total=0;
        for(let i=0;i<count;i++)if(state[i]===(nearFrame|2))ids[total++]=i;
        drawn=total;
        for(let i=0;i<count;i++)if(state[i]===nearFrame)ids[total++]=i;
        for(const mesh of meshes){
          mesh.visible=total!==0;
          mesh.count=total;
          for(let j=0;j<total;j++)mesh.setMatrixAt(j,poses[ids[j]]);
          if(total)mesh.instanceMatrix.needsUpdate=true;
        }
      };
    }
    const fillNear=framePack(near,nearIDs),fillFar=framePack(far,farIDs);
    let radius=0;
    for(const mesh of frames){
      const g=mesh.geometry;
      if(!g.boundingSphere)g.computeBoundingSphere();
      const {center:c,radius:r}=g.boundingSphere;
      radius=Math.max(radius,Math.hypot(c.x,c.y-.9,c.z)+r);
    }
    function update(camera,pivot,dt,inTransit,time=0){
      wind.value=time;
      path.update(camera);
      const {x,y,z}=camera.position;
      // Hysteresis keeps the eaves still while walking along a threshold.
      const scale=Math.min(1.02,Math.tan(camera.fov*Math.PI/360));
      activeCamera=camera;
      let changed=false;
      for(let i=0;i<count;i++){
        const [u,v,w]=entries[i];
        const limit=(state[i]&1)?21:18;
        const close=Math.hypot(u-x,v-y,w-z)*scale<limit;
        const next=(close?1:0)|(path.inView(u,v,w,radius)?2:0);
        if(next!==state[i])changed=true;
        state[i]=next;
      }
      if(changed){fillNear(1);fillFar(0);}
      const visible=pivot?.nature==='boards'&&app.dataset.view!=='map'&&!app.hasAttribute('data-hunting');
      if(bar.hidden===visible){
        bar.hidden=!visible;
        if(visible)sync();
      }
      if(visible&&moving&&!inTransit&&!document.hidden)advance(dt);
      projectPins(camera,visible&&current===-3);
    }
    return {hits,visit,update,pick,walkPose,isOpen:()=>reader.open};
  };
})();
