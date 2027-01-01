// The bridge and lodge are meshes exported from the class Blender study.
// They use the original mountain's world coordinates, sunlight, reflections and picking.
// The round eave ends of the gallery and the lodge share the same kiln stamp.
const creekTileRelief=`
          vec2 p=tileStamp.xy;
          float r=length(p),aa=clamp(fwidth(r)*.53,.011,.48);
          float theta=atan(p.y,p.x+.0001);
          float petal=.44+.145*cos(5.*theta+1.57);
          float lip=1.-smoothstep(.055,.084+aa,abs(r-.812));
          float flower=1.-smoothstep(.039,.061+aa,abs(r-petal));
          float dotCentre=1.-smoothstep(.095,.137+aa,r);
          float relief=lip*.57+(.37*flower+.54*dotCentre)*(1.-smoothstep(.081,.21,aa));
          // The round end is recessed. Its rolled upper edge and inner
          // lower edge catch the sky even after the stamp filters away.
          float roll=smoothstep(.47,.91,r);
          float cap=smoothstep(.03,.89,p.y-.26*p.x);
          float edge=smoothstep(.24,.81,-p.y+.26*p.x);
          float kiln=clamp(.5+.5*sin(15.7*firingPosition.x+6.2*firingPosition.y),.0,1.);
          diffuseColor.rgb*=.39+.17*roll+relief+.22*roll*cap;
          diffuseColor.rgb+=vec3(.079,.068,.054)*relief*(.56+cap+.42*edge);
          diffuseColor.rgb+=vec3(.17,.154,.127)*lip*(cap+.31*edge)*(.81+.29*kiln);`;
window.inLodgeFootprint=(x,z)=>(x>56.94&&x<63.76&&z>-4.81&&z<7.18)||(x>48.7&&x<57.72&&z>3.81&&z<6.10);
window.loadCreekLodge=()=>window.readPeakBinary('lodge');
window.createCreekDetail=function({THREE:T,model,lodge,groundAt,maps,forest,kit}){
  const {Group,Mesh,Color,Vector3,MeshStandardMaterial,MeshLambertMaterial,BufferGeometry,BufferAttribute,InstancedMesh,Object3D,DoubleSide}=T;
  const root=new Group(),near=new Group();
  root.name='东溪 · 临水书屋与廊桥';root.add(lodge,near);model.add(root);
  const hits=[],close=[],lamps=[];
  // Start from the original stream state after generating the old wood map.
  // This keeps the stones, waterfall spray and ferns at their original sites.
  let seed=170175912;
  const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  let ribbon,base,anchor;
  // Keep each end of the arch flush with a continuous stone landing,
  // leaving room for walkers between the span and the existing verandah.
  const houseShift=1.26,bridgeScale=(55.51-49.925)/(57.20-49.00);
  // Allow the left-hand planter to clear the flare of the lower step.
  const potShift=.187;
  lodge.traverse(m=>{
    if(!m.isMesh)return;
    if(m.name.startsWith('lodge_'))m.position.x+=houseShift;
    const k=m.name.split('_')[1],wood=k==='wood',rock=k==='stone',roof=k==='roof',lamp=k==='lamp';
    if(m.name.startsWith('bridge_')){
      m.position.x=49.925+(m.position.x-49)*bridgeScale;
      m.scale.x*=bridgeScale;

      if(rock){
        const {position:p,color:c}=m.geometry.attributes;
        // Alternate the vertical joints and darken the lower arris where
        // the blue-grey blocks shelter one another from the sky.
        for(let i=0;i<p.count;i++){
          const y=p.getY(i),z=p.getZ(i);
          const course=Math.floor((y+2.148)/.225),low=y< -2.036+.225*course;
          const joint=Math.abs(z-4.94)<.718;
          p.setZ(i,z+(joint?(course%2?.123:-.073):0));
          const shade=(low?.52:1.02)*(.83+.052*course);
          c.setXYZ(i,c.getX(i)*shade*.96,c.getY(i)*shade*1.04,c.getZ(i)*shade*1.11);
        }
        m.material=kit.surface('stone');
      }else m.material=kit.surface(wood?'wood':'metal');
      m.castShadow=m.receiveShadow=true;
      if(k==='trim')close.push(m);
      return;
    }
    if(m.name==='lodge_trim'){
      const p=m.geometry.attributes.position,v=new Vector3();
      m.updateMatrix();
      const back=m.matrix.clone().invert();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(m.matrix);
        if(v.y>-.223||v.y<-.849||Math.hypot(v.x-57.94334,v.z-1.9369)>.354)continue;
        v.z-=potShift;v.applyMatrix4(back);
        p.setXYZ(i,v.x,v.y,v.z);
      }
      m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();
    }
    if(m.name==='lodge_wood'){
      // The seat and four legs form one bench. Move them along the existing
      // ledge together, leaving the full centre of the top step free.
      const p=m.geometry.attributes.position,v=new Vector3();
      m.updateMatrix();
      const back=m.matrix.clone().invert();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(m.matrix);
        if(v.x<58.45||v.x>59.03||v.z<4||v.z>5.8||v.y<-.35||v.y>.18)continue;
        v.x+=.026;v.z+=.52;
        v.applyMatrix4(back);p.setXYZ(i,v.x,v.y,v.z);
      }
      m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();
    }
    if(m.name==='lodge_stone'){
      // The last three cuboids are the original porch steps, highest first.
      // Keep their plan and bring the tops down to an even five-rise stair.
      const {position:p,color:c}=m.geometry.attributes;
      const targets=[-.489,-.651,-.813];
      m.updateMatrix();
      const v=new Vector3();
      for(let j=0;j<3;j++){
        const first=p.count-24*(3-j);
        let high=-Infinity;
        for(let i=first;i<first+24;i++)high=Math.max(high,v.fromBufferAttribute(p,i).applyMatrix4(m.matrix).y);
        for(let i=first;i<first+24;i++){
          const top=v.fromBufferAttribute(p,i).applyMatrix4(m.matrix).y>high-.05;
          p.setY(i,p.getY(i)+(targets[j]-high)/m.scale.y);
          const shade=top?1.063:.49;
          c.setXYZ(i,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade);
        }
      }
      m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();
      m.material=kit.surface('stone');m.castShadow=m.receiveShadow=true;
      hits.push(m);
      return;
    }
    const mat=new MeshStandardMaterial({vertexColors:true,roughness:roof?.43:wood?.62:.82,side:DoubleSide});
    if(wood){
      // Match the bridge timber, with grain along the longest dimension of
      // each squared member. The lodge is turned by .05 radians in the model.
      const up=new Vector3(0,1,0),v=new Vector3();
      const {position,normal,uv,color}=m.geometry.attributes;
      // The first 141 boxes are structural. Preserve the UVs of the
      // books, lamp rings and chimes that follow them in this mesh.
      for(let j=0;j<141*24;j+=24){
        let a=Infinity,b=Infinity,c=Infinity,A=-Infinity,B=-Infinity,C=-Infinity;
        for(let k=j;k<j+24;k++){
          v.fromBufferAttribute(position,k).applyAxisAngle(up,-.05);
          a=Math.min(a,v.x);b=Math.min(b,v.y);c=Math.min(c,v.z);
          A=Math.max(A,v.x);B=Math.max(B,v.y);C=Math.max(C,v.z);
        }
        const upright=B-b>Math.max(A-a,C-c),long=C-c>A-a;
        for(let k=j;k<j+24;k++){
          const across=Math.abs(normal.getX(k))>.69,flat=Math.abs(normal.getY(k))>.69;
          v.fromBufferAttribute(position,k).applyAxisAngle(up,-.05);
          const u=upright&&!flat?v.y:across||long&&flat?v.z:v.x;
          const w=upright&&!flat?(across?v.z:v.x):flat?(long?v.x:v.z):v.y;
          uv.setXY(k,u*.761+j*.0079,w*.92+j*.0107);
          const level=(v.y-b)/(B-b||1);
          const light=(upright?.68+.41*level:.68+.58*level)*(across&&!upright&&!long?.78:1);
          color.setXYZ(k,color.getX(k)*light,color.getY(k)*light,color.getZ(k)*light);
        }
      }
      mat.map=mat.bumpMap=kit.surface('wood').map;
      mat.bumpScale=.0027;
      mat.color.setRGB(1.16,1.19,1.27);
      kit.polish(mat,'wood');
    }
    if(roof){
      // The sixty round ends of the front row and the sloping
      // tiles share one draw call. Keep the stamp off the tile barrels.
      const tile=kit.surface('tile');
      mat.map=mat.bumpMap=tile.map;
      mat.bumpScale=.0018;
      mat.roughness=.57;
      mat.color.setRGB(.399,.579,.738);
      kit.polish(mat,'tile');
      const glaze=mat.onBeforeCompile;
      mat.customProgramCacheKey=()=>'east-lodge-clay-1';
      mat.onBeforeCompile=shader=>{
        glaze(shader);
        shader.uniforms.firing={value:maps.rock};
        const header='varying vec3 tileStamp,clay;\n';
        shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vec2 roof=mat2(.99875026,.04997917,-.04997917,.99875026)*position.xz;
          float trough=floor((roof.y+1.97572)/.202184+.5);
          clay=vec3(roof,.862+.149*cos(trough*8.14+2.43*floor(4.3*roof.x+.08)));
          float centre=trough*.202184-1.97572;
          tileStamp=vec3((vec2(roof.y,position.y)-vec2(centre,3.0151))/.07723,roof.x);`);
        shader.fragmentShader='uniform sampler2D firing;'+header+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          float flecks=texture2D(firing,clay.xy*.738).g;
          float wash=smoothstep(.12,.34,texture2D(firing,clay.xy*.253).r);
          diffuseColor.rgb*=clay.z*(.79+.82*flecks+.19*wash);
          diffuseColor.rgb+=vec3(.019,.018,.012)*wash;
          if(tileStamp.z<55.7205){
            vec2 firingPosition=clay.yx;
            ${creekTileRelief}
          }`);
      };
    }
    if(lamp){mat.emissive.setHex(0xffb34a);lamps.push(mat);}
    if(k==='chime'){
      ribbon=m.geometry.attributes.position;base=ribbon.array.slice();anchor=[];
      for(let i=0;i<ribbon.count;i++)if(ribbon.getX(i)<56.85&&ribbon.getZ(i)>5.4&&ribbon.getY(i)>1.48)anchor.push(i);
    }
    m.material=mat;m.castShadow=!lamp;m.receiveShadow=true;
    if(m.name.startsWith('lodge_'))hits.push(m);
    if(k==='trim'||k==='lamp'||k==='chime')close.push(m);
  });
  // Work in the lodge's original axes so the pins and shoulders land on
  // the exported end grain, even at the far end of the curved bank.
  function eaveJoinery(){
    const frame=new Group();
    frame.rotation.y=.05;frame.position.x=houseShift;near.add(frame);
    const {box,face,rod,finish}=kit(frame,'东溪 · 檐口与柱箍');
    const pin=(x,y,z,r)=>{
      rod(0x472314,[x+.003,y,z],[x-.003,y,z],r*1.24,r*1.17,'wood',8);
      rod(r<.01?0x906336:0xc59154,[x-.003,y,z],[x-.009,y,z],r,r*.71,'metal',8);
    };
    // Pegged ends of the forty-four exposed rafters.
    for(let j=0;j<44;j++){
      const z=-1.6821+j*.268225;
      const tip=(k,x,a)=>[x,2.823+(k<2?-a:a),z+(k===1||k===2?a:-a)*.74];
      for(let k=0;k<4;k++){
        const l=(k+1)%4;
        face(0x764426,tip(k,55.74,.065),tip(l,55.74,.065),tip(l,55.726,.054),tip(k,55.726,.054),'wood');
      }
      const end=k=>tip(k,55.726,.054);
      face(j%3===1?0x965c37:0x88502b,end(0),end(1),end(2),end(3),'wood');
      pin(55.726,2.823,z,.008);
    }
    // The outer four uprights carry the long lintel under the overhang.
    for(let j=0;j<4;j++){
      const x=56.9606,z=-1.2656+j*2.18375;
      box(0x462317,x,2.179,z,.202,.041,.2,'wood');
      box(0x9e622b,x,2.126,z,.19,.068,.188,'metal');
      for(const h of [2.094,2.158])box(0xd9a051,x,h,z,.197,.008,.195,'metal');
      for(const s of [-1,1]){
        pin(x-.095,2.127,z+s*.054,.011);
        const cheek=[[-.098,2.179],[-.148,2.243],[-.221,2.277],[-.276,2.328]];
        cheek.forEach(([d,h],n)=>{
          if(!n)return;
          const [u,v]=cheek[n-1];
          box(0x6a371b,x-.016,(h+v)/2,z+(d+u)*.5*s,.199,.085,Math.hypot(h-v,d-u)+.012,'wood',Math.atan2((h-v)*s,u-d));
        });
      }
      box(0x4e2717,x-.112,2.438,z,.088,.082,.654,'wood');
      box(0x854826,x-.197,2.539,z,.521,.109,.149,'wood');
      box(0x69351d,x-.318,2.635,z,.614,.101,.176,'wood');
      box(0x975e35,x-.391,2.725,z,.711,.097,.156,'wood');
      pin(x-.626,2.635,z,.021);
      pin(x-.747,2.725,z,.019);
    }
    hits.push(...finish());
  }
  eaveJoinery();
  const deckLine=[];
  joinery(lodge.getObjectByName('bridge_trim'));
  // Dress the arch in the same wood and brass as the poetry boards.
  // The imported collars are sixteen separate cuboids. Read their centres
  // after the span is fitted so new rails follow the existing post spacing.
  function joinery(collars){
    collars.updateMatrix();
    const p=collars.geometry.attributes.position,seat=new Vector3(),posts=[];
    for(let i=0;i<p.count;i+=24){
      const center=new Vector3();
      for(let j=0;j<24;j++)center.add(seat.fromBufferAttribute(p,i+j));
      posts.push(center.multiplyScalar(1/24).applyMatrix4(collars.matrix));
    }
    const {box,rod,face,finish}=kit(root,'东溪 · 小桥榫接');
    for(const s of [-1,1]){
      const row=posts.filter(post=>s*(post.z-4.92)>0).sort((a,b)=>a.x-b.x);
      for(let j=0;j<row.length;j++){
        const {x,y,z}=row[j];
        if(j){
          const prev=row[j-1],dx=x-prev.x,dy=y-prev.y;
          const w=Math.hypot(dx,dy)-.096,tilt=Math.atan2(dy,dx);
          const u=(prev.x+x)/2,v=(prev.y+y)/2-.322;
          box(0x713c25,u,v,z,w,.068,.069,'wood',0,0,tilt);
          box(0xa66c38,u,v+.034,z,w,.009,.055,'wood',0,0,tilt);
        }
        box(0x66371d,x,y-.544,z,.135,.092,.151,'wood');
        box(0x442518,x,y-.493,z,.14,.01,.155,'wood');
        box(0xb77b35,x,y-.481,z,.136,.014,.152,'metal');
        // Shallow hipped caps shed the rain. The heads of the two
        // brass pins line up with the mortises below the top rail.
        const corner=(k,r,h)=>[x+(k===1||k===2?r:-r),y+h,z+(k>1?1:-1)*(r+.008)];
        const end=j===0||j===row.length-1;
        for(let i=0;i<4;i++){
          const k=(i+1)%4;
          face(0x884524,corner(i,.07,.058),corner(i,.045,.087),corner(k,.045,.087),corner(k,.07,.058),'wood');
        }
        box(0x502919,x,y+.088,z,.093,.006,.108,'wood');
        // Low bronze rain caps, stepped up at either end of the span.
        const boss=(col,a,b,r,R)=>rod(col,[x,y+a,z],[x,y+b,z],r,R,'metal',10,false);
        boss(0x785128,.090,.098,.041,.041);
        boss(0xc08239,.098,.103,.041,.027);
        boss(0x613919,.103,.108,.027,.022);
        const crown=end?.135:.127;
        boss(0x855022,.108,.117,.022,.027);
        boss(0xc2883d,.117,crown,.027,.020);
        rod(0xe6ae5e,[x,y+crown,z],[x,y+crown+.007,z],.02,.008,'metal',10);
        for(const h of [-.073,-.322])for(const side of [-1,1]){
          const dot=a=>[x,y+h,z+side*a];
          rod(0x432218,dot(.066),dot(.070),.025,.025,'wood',8);
          rod(0x946032,dot(.070),dot(.074),.022,.019,'metal',8);
          rod(0xedb966,dot(.074),dot(.080),.014,.010,'metal',8);
        }
      }
    }
    // The decking consists of 35 individually pitched planks in the
    // original arch. Set fasteners into each top face along the stringers.
    const deck=lodge.getObjectByName('bridge_wood');
    deck.updateMatrix();
    const {position:surface,uv,normal}=deck.geometry.attributes,center=new Vector3();
    const stain=deck.geometry.attributes.color;
    // The slats, round rails and square uprights share the exported mesh.
    // Wrap a continuous grain around each curved rail, following the rise
    // of the arch. Darken the shaded underside and the foot of each post.
    for(let i=0;i<surface.count;i++){
      const x=surface.getX(i),y=surface.getY(i),z=surface.getZ(i),ny=normal.getY(i);
      let shade=.86;
      if(i>=35*24){
        const post=i>=surface.count-posts.length*48;
        if(post){
          const id=Math.floor((i-surface.count+posts.length*48)/48);
          const side=Math.abs(normal.getX(i))>.64,top=Math.abs(ny)>.64;
          const cap=(i-surface.count+posts.length*48)%48>=24;
          uv.setXY(i,(top||cap?(side?z:x):y)*1.08+.577*id,(top?z:cap?y:side?z:x)*1.19+.163*id);
          shade=top?(ny>0?.83:.36):Math.max(.38,Math.min(.95,.94+(y-posts[id].y)*.79));
        }else{
          const rise=-1.296+.50*Math.sin((x-49.02)*.3847);
          const t=y-rise,side=z>4.92?5.39:4.45;
          uv.setXY(i,x*.674+side,t+.97*(z-side));
          shade=.655+.16*ny+.055*Math.cos(2.18*x);
        }
      }else if(ny<.6)shade=.48;
      stain.setXYZ(i,shade*stain.getX(i),shade*.954*stain.getY(i),shade*.971*stain.getZ(i));
    }
    for(let j=0;j<35;j++){
      const top=[];
      center.set(0,0,0);
      for(let k=0;k<24;k++){
        const point=new Vector3().fromBufferAttribute(surface,j*24+k).applyMatrix4(deck.matrix);
        top.push(point);center.add(point);
        // The grain on the deck runs across the arch, along each plank.
        const id=j*24+k;
        if(Math.abs(normal.getZ(id))>.68)uv.setXY(id,point.y*.85+j*.221,point.x*.89+j*.25);
        else uv.setXY(id,point.z*.821+j*.413,point.x+.851*j);
      }
      center.multiplyScalar(1/24);
      const corners=top.filter(p=>p.y>center.y).sort((a,b)=>a.x-b.x);
      const a=corners[0],b=corners[corners.length-1],x=.5*(a.x+b.x),y=.5*(a.y+b.y);
      if(!j)deckLine.push([a.x,a.y,center.z]);
      deckLine.push([x,y,center.z]);
      if(j===34)deckLine.push([b.x,b.y,center.z]);
      const slope=(a.y-b.y)/(b.x-a.x);
      // A rebated board under the seam leaves a dark line without
      // exposing the water. Keep the original walking surface intact.
      box(0x3b2519,x,y-.033,center.z,Math.hypot(b.x-a.x,b.y-a.y)+.022,.033,1.316,'wood',0,0,-Math.atan(slope));
      for(const side of [-1,1]){
        const peg=h=>[x+slope*h,y+h,center.z+.426*side];
        rod(0x432819,peg(-.003),peg(.001),.012,.012,'wood',7);
        rod(0x896243,peg(.001),peg(.003),.008,.007,'metal',7);
      }
    }
    // Two full-width dressed sills span the gap between the straight
    // planks and both curved banks, including the wider east abutment.
    const h=window.creekWalk.level(4.92)+.009;
    for(const x of [49.796,55.66]){
      const ring=(u,v,y)=>[[-u,-v],[-u,v],[u,v],[u,-v]].map(([a,b])=>[x+a,h+y,4.92+b]);
      const foot=ring(.185,.716,-.144),edge=ring(.185,.716,-.014),top=ring(.172,.702,0);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        face(0x827963,foot[i],foot[j],edge[j],edge[i],'stone');
        face(0xa69d89,edge[i],edge[j],top[j],top[i],'stone');
      }
      face(0x898679,...top,'stone');
    }
    finish();
  }
  const place=new Object3D(),white=new Color();
  function scatter(g,mat,items,name,group=near){
    if(!items.length)return;
    const batch=new InstancedMesh(g,mat,items.length);batch.name=name;
    items.forEach(([x,y,z,a,b,c,ry=0,rx=0,rz=0,tone],i)=>{
      place.position.set(x,y,z);place.rotation.set(rx,ry,rz);place.scale.set(a,b,c);place.updateMatrix();batch.setMatrixAt(i,place.matrix);
      if(tone)batch.setColorAt(i,white.setHex(tone));
    });
    batch.receiveShadow=batch.castShadow=true;group.add(batch);return batch;
  }
  const rock=new MeshStandardMaterial({map:maps.rock,normalMap:maps.rockN,roughness:.79});
  rock.color.setRGB(.97,1.32,1.69);
  rock.normalScale.set(.61,.61);
  const masonry=kit(root,'东溪 · 书屋石阶');
  // The veranda is rotated 0.05 rad from the bank. Seat the stair on
  // solid courses, with a level flag bridging the varying width at the toe.
  const step=(color,x,y,z,w,h,d)=>masonry.box(color,x,y,z,w,h,d,'stone',0,.05);
  step(0x9e9680,57.154,-1.228,3.548,.505,.19,3.34);
  step(0x786e5e,57.736,-1.285,3.531,1.212,.52,3.238);
  step(0x948f7d,57.722,-1.026,3.531,1.255,.102,3.236);
  step(0x716759,57.989,-.924,3.518,.874,.179,2.771);
  step(0x7f735e,58.168,-.763,3.507,.622,.179,2.46);
  // Narrow shadow lines under the projecting lips and apron edges.
  for(const [x,z,y,w] of [[57.097,3.558,-.975,3.236],[57.383,3.544,-.813,3.098],
    [57.667,3.53,-.651,2.791],[57.951,3.516,-.489,2.485]]){
    step(0x887b66,x-.008,y-.048,z,.023,.059,w-.02);
    step(0xc6b899,x-.009,y-.012,z,.024,.016,w-.02);
    step(0x635847,x-.005,y-.082,z,.017,.009,w-.035);
  }
  // Pick the whole stair as one entrance, leaving the retaining wall
  // and planter plinths out of the doorway's hit area.
  hits.push(...masonry.finish());
  // A dark backing below the planks keeps the landing continuous where
  // the top course meets the sill without filling the seams with stone.
  masonry.box(0x4c2c19,58.72,-.374,1.154,1.248,.064,10.54,'wood',0,.05);
  const wall=[];
  for(let s=0;s<16;s++){
    const z=-4.05+(s+.5)*.663,x=56.67+houseShift+(z+4.05)*.05;
    for(let i=0;i<4;i++)step([0x8c8877,0x7c796f,0x86836f][(i+s)%3],x,-.92-i*.405,z,.61,.404,.659);
  }
  // Recess the solid core behind the four existing courses of masonry.
  for(const x of [49.925,55.51])wall.push([x,-2.04,4.92,.604,1.41,1.54],[x,-2.26,4.92,.92,.247,1.846]);
  scatter(new T.BoxGeometry(),rock,wall,'倚坡石基',root);
  // Each pot is modelled outside the sill. Seat it on a deep stone slab.
  for(const [x,z] of [[56.7,1.92],[56.81,6.3],[56.55,-1.65]]){
    step(0xa29c89,x+houseShift,-.874,z,1.21,.10,1.18);
    step(0x696451,x+houseShift+.01,-.954,z,1.134,.065,1.12);
    for(let i=0;i<5;i++){
      step(i%2?0x7f796b:0x726e60,x+houseShift+.063,-1.111-i*.248,z,.976,.243,.98);
    }
  }
  masonry.finish();
  // Turn the foot, waist and rolled rim around each original planter.
  // Leave a real recess between the lip and the damp potting soil.
  const pots=[[57.94334,1.9369-potShift,0x518379],[58.06801,6.2561,0x4c746f],[57.80927,-1.65551,0x67877b]];
  const planters=new Group();near.add(planters);
  planters.name='书屋 · 窗下盆景';
  const vessel=kit(planters,'东溪 · 青釉盆与苔土');
  for(const [x,z,jade] of pots){
    const profile=[
      [-.831,.202],[-.819,.222,0x534534],[-.79,.222,0x51483b],
      [-.781,.212,0x87664a],[-.766,.225,0x294641],[-.753,.229,0x8eafa1],
      [-.729,.233,0x335852],[-.411,.311,jade],[-.39,.314,0x294942],
      [-.384,.316,0xcca872],[-.359,.318,0x638e80],[-.352,.32,0xe4cf9c],
      [-.322,.326,0x27453f],[-.311,.354,0x30534e],[-.295,.364,0x7fa99a],
      [-.255,.366,jade],[-.235,.365,0x3e655f],[-.22,.361,0x91ac96],
      [-.211,.354,0xced2ae],[-.208,.329,0x9cb9a1],[-.213,.315,0x4a7362],
      [-.237,.314,0x29453a]
    ];
    for(let i=1;i<profile.length;i++){
      const [y,r]=profile[i-1],[h,s,tone]=profile[i];
      vessel.rod(tone,[x,y,z],[x,h,z],r,s,'ceramic',44,false);
    }
    vessel.rod(0x493c30,[x,-.232,z],[x,-.225,z],.315,.316,'stone',40);
    // A row of small lotus petals in relief above the foot.
    for(let i=0;i<16;i++){
      const a=Math.PI*i/8;
      const line=[];
      for(let j=-4;j<=4;j++){
        const u=j/4,b=a+.184*u,y=-.703+.132*(1-u*u)**1.64;
        const r=.235+(y+.729)*.245;
        line.push([x+r*Math.sin(b),y,z+r*Math.cos(b)]);
      }
      vessel.cord(0x8ba697,line,.00419,'ceramic',4);
    }
    for(let i=0;i<55;i++){
      const a=i*2.39996+z,r=.282*Math.sqrt((i+1)/55),s=.024+.012*Math.sin(7.12*i+z);
      vessel.ball([0x685342,0x836954,0x60503b,0x48532a,0x696e41][i%5],x+r*Math.cos(a),-.226,z+r*Math.sin(a),s,s*.508,s*.81,'stone',5);
    }
  }
  // Let the speckle and pooling of the glaze vary between pots.
  const pieces=vessel.finish();
  for(const m of pieces){
    if(m.material!==kit.surface('ceramic'))continue;
    const {color,position}=m.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i),y=position.getY(i);
      const glaze=.968+.075*Math.sin(x*81+z*64)+.054*Math.sin(x*93-y*67+z*132);
      color.setXYZ(i,color.getX(i)*glaze,color.getY(i)*glaze,color.getZ(i)*glaze);
    }
  }
  hits.push(...pieces);

  const forms=new T.SphereGeometry(1,12,9),vp=forms.attributes.position;
  for(let j=0;j<vp.count;j++){
    const x=vp.getX(j),y=vp.getY(j),z=vp.getZ(j),v=1+.08*Math.sin(7*x+5*y+2*z)+.047*Math.sin(4*y+9*z);
    // Break the dome with a sloping bedding plane and a chipped end.
    const cap=Math.min(Math.sign(y)*Math.abs(y)**.78*v,.78-.28*x+.13*z);
    const nose=Math.min(Math.sign(x)*Math.abs(x)**.76*v+.12*y,.85+.22*z-.16*y);
    vp.setXYZ(j,nose,cap,Math.sign(z)*Math.abs(z)**.73*v-.097*x*y);
  }
  forms.computeVertexNormals();
  const stones=[];
  const stoneColors=[0xb2aea2,0xf6edd6,0xc2bda7,0xc9cd9f,0x828670];
  function pebble(x,y,z,s){
    stones.push([x,y,z,s,s*(.44+rand()*.37),s*(.63+.38*rand()),rand()*6.28,rand()*.32,rand()*.42,stoneColors[Math.floor(rand()*5)]]);
  }
  for(let j=0;j<94;j++){
    const x=rand()<.5?49.14+rand()*1.3:55.85+rand()*.99,z=rand()*14-2.9;
    const h=groundAt(x,z,-1);
    if(!Number.isFinite(h)||Math.abs(z-4.9)<1.1)continue;
    pebble(x,h-.09,z,.12+.49*rand());
  }
  for(const [x,z,s] of [[50.4,5.12,.86],[55.61,5.29,.84],[51.85,5.6,.43],[54.36,5.56,.5],[55.24,8.39,.69],[51.38,8.51,.46],[55.53,9.77,.54],[50.65,10.23,.71]])
    pebble(x,-2.47,z,s);
  for(const [x,z,s] of [[50.65,5.63,.665],[52.38,5.32,.51],[53.83,5.27,.54],[55.32,5.83,.755],[55.01,5.85,.361],[51.96,5.66,.348]])pebble(x,-2.352,z,s);
  for(let i=0;i<27;i++)pebble(50.61+rand()*4.8,-2.352,4.94+rand()*.23,.125+.16*rand());
  // Tilted rows of water-worn slabs. The larger outcrops break the crest into
  // three small tongues of current and hide the edges of the spillway.
  for(const [x,z,w,h,d,yaw] of [
    [50.99,5.35,.82,.61,.55,.17],[51.68,5.58,.57,.48,.48,-.23],
    [52.78,5.32,.49,.45,.38,.42],[53.27,5.06,.37,.38,.33,-.17],
    [54.76,5.51,.44,.51,.37,.12],[55.27,5.43,.74,.64,.42,-.34],
    [55.09,8.85,.52,.26,.3,.17],[54.62,8.53,.33,.21,.33,-.14],
    [50.92,10.72,.64,.34,.65,.52],[51.15,11.17,.53,.27,.28,.61],
    [51.62,10.72,.45,.21,.33,-.11],[51.47,11.36,.26,.19,.29,.42]
  ])stones.push([x,-2.28-.019*z,z,w,h,d,yaw,.11,-.16,0x8f906e]);
  // Side, station, distance from the lip, radius, crest above water and long radius.
  // Bury each foot below the surveyed bed. Keep the dry walking edge clear.
  const ledges=[
    [-1,15.42,.66,.47,.567,.59],[-1,15.03,.98,.51,.36,.56],
    [-1,14.48,.78,.49,.293,.54],[-1,14.89,1.36,.24,.106,.32],
    [-1,13.65,.56,.34,.307,.49],[-1,9.76,.82,.54,.42,.44],
    [1,12.89,.64,.41,.31,.43],[1,13.49,.84,.6,.47,.66],
    [1,13.91,.66,.4,.27,.49],[1,13.61,1.31,.39,.138,.33],
    [1,9.34,.73,.51,.43,.62],[1,10.15,.6,.39,.263,.54],
    [1,23.756,.86,.297,.088,.215],[1,23.423,.78,.174,.076,.224],
    [1,24.58,.71,.22,.129,.275]
  ];
  function margin(side,z,d){
    const [x,,w]=window.creekWalk.point(side,z,-d);
    return [x,-2.19-.019*w,w];
  }
  for(const [side,z,d,r,rise,length] of ledges){
    const [x,water,w]=margin(side,z,d);
    const [u,,v]=margin(side,z+.16,d);
    const bed=groundAt(x,w,-1);
    if(!Number.isFinite(bed))continue;
    const h=Math.max(.29,r*.85,(water+rise-bed+.154)*.652);
    stones.push([x,water+rise-.702*h,w,r,h,length,Math.atan2(u-x,v-w),.116*Math.sin(z*3.5),.092*side,0x85816c]);
  }
  const wetStone=forest.surface(rock,'shore');
  // Local to this batch. Grow the moss only on rough, damp upward facets.
  const shadeStone=wetStone.onBeforeCompile;
  wetStone.customProgramCacheKey=()=>'east-bank-lichen-1';
  wetStone.onBeforeCompile=(shader,renderer)=>{
    shadeStone(shader,renderer);
    if(!shader.fragmentShader.includes('vec3 rockDust='))return;
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float splash=fieldPos.y+2.19+.019*fieldPos.z;
      float gloss=1.-smoothstep(-.04,.31,splash+.14*(glint-.15));
      float cushion=smoothstep(.25,.516,soil.g+.69*glint+.172*nField.y-.17*gray);
      cushion*=smoothstep(.021,.184,splash)*(1.-smoothstep(.44,.93,splash));
      vec3 velvet=mix(vec3(.033,.052,.016),vec3(.136,.189,.029),smoothstep(.042,.268,glint));
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.34*gloss),velvet,cushion*.83);
      roughnessFactor=mix(.77,.31,gloss);
    `);
  };
  const onWalk=window.creekWalk.occupied;
  scatter(forms,wetStone,stones.filter(([x,y,z,r])=>y<-2.23||!onWalk(x,z,.55*r)),'东溪 · 苔岸水石');
  const fern=forest.meshes.fern[0];
  const ferns=[[56.71,-.237,1.91-potShift,.68,.74,.73],[56.82,-.237,6.28,.51,.64,.54],[56.55,-.237,-1.65,.73,.79,.68]];
  for(const plant of ferns)plant[0]+=houseShift;
  for(let i=0;i<48;i++){
    const x=i%2?48.2+1.87*rand():56.39+.32*rand(),z=rand()*12.7-1.9,y=groundAt(x,z,-1),s=.21+rand()*.62;
    if(y>-2.25&&Math.abs(z-4.9)>1.33&&!onWalk(x,z,.47*s))ferns.push([x,y-.056,z,s,s,s,rand()*6]);
  }
  for(const [side,z,d,foot,s] of [
    [-1,15.41,.845,.419,.489],[-1,15.22,.7,.404,.48],[-1,14.19,.52,.212,.38],
    [1,13.32,.768,.407,.509],[1,13.84,.66,.449,.328],[1,9.69,.631,.383,.399],[-1,9.65,.645,.378,.486]
  ]){
    const [x,y,w]=margin(side,z,d);
    ferns.push([x,y+foot,w,s,s*1.13,s,2.56*z]);
  }
  scatter(fern.g,new MeshLambertMaterial({map:maps.fern,side:DoubleSide,alphaTest:.36,emissive:0x111604}),ferns,'溪畔 · 铁线蕨');
  const falls=new T.PlaneGeometry(4.93,.54,134,18);
  const notch=(x,p,w)=>Math.max(0,1-((x-p)/w)**2);
  function spill(x,t){
    const bend=.132*Math.sin(x*4.6)+.078*Math.cos(x*9.7)+.037*Math.sin(x*21.4);
    // Shallow notches split the crest where the stones break through.
    const height=.397+.047*Math.cos(x*5.37)+.021*Math.sin(x*17.3)
      -.108*notch(x,-.53,.45)-.096*notch(x,.83,.32)-.076*notch(x,1.88,.43);
    const tail=Math.max(0,(t-.741)/.259);
    const z=4.48+1.68*t+bend+.024*Math.cos(x*19+t*4.3)+tail*(.24+.129*Math.cos(x*12));
    const rise=Math.min(1,t*2.67),drop=Math.max(0,Math.min(1,(t-.43)*2.9));
    const head=rise*rise*(3-2*rise)*(1-drop*drop*(3-2*drop));
    const y=-2.19-.019*z+height*head+.023+.016*Math.sin(x*24.4+t*6.3)*(1-tail);
    return [53.01+x+.06*Math.sin(x*8.21)*t,y,z];
  }
  const fp=falls.attributes.position;
  for(let i=0;i<fp.count;i++){
    const x=fp.getX(i),t=(.27-fp.getY(i))/.54;
    fp.setXYZ(i,...spill(x,t));
  }
  const fallMat=new T.ShaderMaterial({uniforms:{clock:{value:0},light:{value:1},current:{value:maps.sky}},transparent:true,side:DoubleSide,depthWrite:false,
    vertexShader:'varying vec2 pt; void main(){pt=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 pt; uniform sampler2D current; uniform float clock,light;
      void main(){
        float t=1.-pt.y;
        // The 128px cloud tile carries noise in red only. Stretch it along
        // the flow and shorten the ripples as the current hits the pool.
        float drift=t*(1.-.31*t)-.53*clock;
        float roll=texture2D(current,vec2(.233*pt.x,.079*drift)).r;
        vec2 flow=vec2(pt.x+.0064*(roll-.5)+.004*sin(pt.x*51.+t*3.8),drift);
        float impact=smoothstep(.66,.805,t+.078*(roll-.5));
        float veins=texture2D(current,flow*vec2(1.28,.109)+vec2(.513,.366)).r;
        float spray=texture2D(current,flow*vec2(3.294,.282)+vec2(.161,.729)).r;
        float flecks=texture2D(current,vec2(4.61*flow.x+.015*spray,1.16*drift+.38+.24*impact)).r;
        float crest=smoothstep(.275,.52,t+.21*(roll-.5));
        float strands=.196*roll+.288*veins+.316*spray+.20*flecks;
        float foam=smoothstep(.432,.756,strands+.097*impact+.26*impact*(flecks-.5))*crest;
        float fade=smoothstep(.01,.117,pt.x)*smoothstep(.01,.117,1.-pt.x);
        fade*=smoothstep(.05,.378,t)*(1.-smoothstep(.752,.989,t+.224*(flecks-.5)));
        vec3 base=mix(vec3(.012,.038,.036),vec3(.12,.245,.261),veins*veins);
        float shimmer=pow(max(0.,flecks+.31*spray-.227),4.);
        vec3 c=mix(base,vec3(.78,.91,.94),foam)+shimmer*(.4+.77*impact);
        gl_FragColor=vec4(c*(.12+.85*light),fade*(.78+foam*.22));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const ledge=new Mesh(falls,fallMat);ledge.name='桥下 · 分流';near.add(ledge);
  const foam=[];
  for(let i=0;i<166;i++){
    const dx=rand()*4.48-2.24,size=.0045+.009*rand()**2;
    const [x,,z]=spill(dx,.75+.081*rand());
    foam.push([x,-2.17-.019*z,z,size*(.53+.48*rand()),size*(.87+.67*rand()),size*(.76+.62*rand()),rand()]);
  }
  const sprayMat=new MeshLambertMaterial({color:0xeafaff,emissive:0x102536,opacity:.72,transparent:true,depthWrite:false});
  // Each droplet follows its own short arc under gravity, all in one draw.
  sprayMat.onBeforeCompile=shader=>{
    shader.uniforms.fallTime=fallMat.uniforms.clock;
    shader.vertexShader='uniform float fallTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 at=instanceMatrix[3].xz;
      float seed=fract(dot(at,vec2(29.6,56.9)));
      float leap=.018+.107*seed*seed;
      float phase=fract(fallTime*sqrt(1.225/leap)+fract(dot(at,vec2(11.43,47.27))));
      float arc=4.*phase*(1.-phase);
      transformed*=smoothstep(.0,.48,arc);
    `).replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 drop=vec3((seed-.5)*.156*phase,leap*arc,.21*phase);
      gl_Position+=projectionMatrix*modelViewMatrix*vec4(drop,0.);
    `);
  };
  const bubbles=scatter(new T.SphereGeometry(1,6,4),sprayMat,foam,'溅玉');
  bubbles.castShadow=false;
  const bark=new MeshLambertMaterial({map:maps.bark,side:DoubleSide});
  const pine=new MeshLambertMaterial({map:maps.needle,alphaTest:.34,side:DoubleSide,color:0xd4e7b5,emissive:0x091006});
  const trees=[];
  for(const [x,z,h] of [[47.21,7.68,5.8],[46.62,6.14,5.17],[47.44,1.78,4.82],[48.57,.52,3.24],
     [50.27,-2.28,4.51],[45.41,-5.14,5.6],[55.49,-4.85,5.43],[56.1,-7.42,4.88],[48.82,10.43,4.29]]){
    const y=groundAt(x,z,-1);
    if(Number.isFinite(y)&&!onWalk(x,z,.92))trees.push([x,y-.067*h,z,h*.85,h,h*1.04,rand()*6.28,0,rand()*.36-.18]);
  }

  for(const {kind,g} of forest.meshes.pine){
    scatter(g,kind==='bark'?bark:pine,trees,'屋旁 · 溪松');

  }
  // Small shingle fans collect against exposed roots and the inside of bends.
  // Seat each stone in the surveyed bank. Only the last few touch the water.
  const fans=[];
  const grit=new T.SphereGeometry(1,8,5);
  const fringe=new MeshLambertMaterial({vertexColors:true,side:DoubleSide});
  // The shoulders flank the existing willow roots. No plant may start below
  // the local waterline. Build each patch on the first close approach.
  // Per reach: [x,z,angle], [x,z,boulder radius], [x,z,spread,height,blooms].
  const reaches=[
    {bed:[37.27,49.1,0.07],
      rocks:[[37.24,48.09,.47],[37.47,48.84,.35],[37.59,49.19,.49],[37.42,49.65,.29],[37.46,50.11,.36],[40.86,49.81,.23]],
      tufts:[[37.12,47.43,.69,.48],[37.17,48.67,.48,.51],[37.2,49.28,.41,.34,3],[37.31,50.06,.48,.33],[41.03,50.11,.74,.31]]},
    {bed:[38.22,66.9,0.36],
      rocks:[[37.98,63.27,.58],[37.88,64.36,.35],[38.12,65.58,.59],[38.62,67.23,.69],[45.04,65.43,.48],[45.61,67.32,.48]],
      tufts:[[36.31,63.27,.84,.61],[37.27,64.94,.85,.59],[37.88,66.44,.88,.57,3],[38.2,67.42,.99,.63],[45.57,65.82,1.1,.57],[45.82,67.09,.94,.43]]},
    {bed:[46.02,20.24,-0.73],
      rocks:[[45.96,20.29,.39],[46.8,19.57,.32],[49.09,21.58,.43]],
      tufts:[[45.86,19.86,.61,.26],[49.29,21.55,.69,.29]]},
    {bed:[50.08,12.87,-0.32],
      // Root heights are measured from the water, inside the stone shoulders.
      flowers:[[-1,15.03,1.083,.291,.427,5],[-1,15.48,.932,.324,.406,3],
        [1,13.36,.94,.255,.446,5],[1,9.43,.616,.317,.354,5]],
      rocks:[[50.19,12.45,.59],[50.42,12.01,.4],[50.08,13.18,.39],[55.91,9.21,.56]],
      tufts:[[49.57,11.9,1.04,.48],[49.65,13.25,.76,.48,3],[56.21,8.41,1.13,.52]]},
    {bed:[41.87,30.15,-.25],
      rocks:[[40.38,29.54,.32],[40.48,29.26,.39],[45.53,30.33,.29],[45.27,32.36,.43],[39.76,34.91,.25]],
      tufts:[[40.43,29.59,.59,.28,5],[40.74,29.02,.63,.32,4],[39.38,31.92,.51,.23,3],[40.22,34.23,.37,.24,4],
        [45.65,30.1,.58,.28,5],[45.18,32.42,.71,.22,3],[45.52,32.93,.48,.31,5],[46.6,34.77,.79,.26,4]]},
    {bed:[48.67,-22.75,-.28],
      rocks:[[45.88,-21.5,.26],[51.43,-24.29,.38],[47.54,-26.33,.29],[48.09,-27.22,.38],[51.77,-26.63,.28]],
      tufts:[[45.96,-21.24,.36,.23,4],[46.17,-23.37,.65,.26,5],[47.58,-25.71,.48,.25,4],[51.63,-24.22,.56,.28,6],[51.77,-25.28,.67,.25,5],[52.12,-27.92,.47,.3,3]]}
  ];
  function verge(group,site){
    const {sin,cos}=Math,tau=2*Math.PI;
    let state=7452+site;
    const draw=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    const slabs=[],greens=[0x63792c,0x7e8935,0xb6ab50,0x64772b,0x909c44];
    for(const [x,z,w] of reaches[site].rocks){
      const y=groundAt(x,z,-1);
      if(!Number.isFinite(y)||onWalk(x,z,w*.6))continue;
      slabs.push([x,y+.06*w,z,w,w*(.48+.24*draw()),w*(.62+.26*draw()),draw()*tau,.24*draw(),-.15,0x96968b]);
    }
    scatter(forms,wetStone,slabs,'溪石 · 水蚀层理',group);
    const p=[],c=[],tri=[];
    function point(x,y,z,tone,k=1){
      p.push(x,y,z);white.setHex(tone);
      c.push(white.r*k,white.g*k,white.b*k);
      return p.length/3-1;
    }
    function bloom(x,y,z,h){
      const dx=h*(draw()-.5)*.51,dz=h*(draw()-.5)*.55,w=.0042*h;
      const stem=point(x-w,y,z,0x4e5a29);
      point(x+w,y,z,0x4e5a29);
      x+=dx;y+=h;z+=dz;
      point(x-w,y,z,0x839639);point(x+w,y,z,0x839639);
      tri.push(stem,stem+1,stem+2,stem+1,stem+3,stem+2);
      const eye=point(x,y+h*.026,z,0xffbd2d),r=h*.111;
      for(let j=0;j<12;j++){
        const a=j*tau/12,u=r*cos(a),v=r*sin(a);
        const petal=(d,b,tone)=>point(x+u*d-v*b,y-v*d*.57+d*r*.13,z+v*d+u*b,tone);
        const k=petal(.26,-.078,0xffb724);
        petal(.26,.078,0xffb724);petal(.745,-.172,0xfff7de);petal(.745,.172,0xfff9ec);
        const len=.96+draw()*.16;
        petal(len,-.101,0xfff8e1);petal(len,.101,0xfff8e1);
        tri.push(eye,k,k+1,k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4);
      }
    }
    for(const [cx,cz,width,h,flowers=0] of reaches[site].tufts){
      for(let j=0;j<18+flowers;j++){
        const a=draw()*tau,r=width*draw()**.57*(j<flowers?.42:1);
        const x=cx+.57*r*sin(a),z=cz+r*cos(a);
        let y=groundAt(x,z,-1);
        for(const [sx,sy,sz,w,l,d] of slabs){
          const inset=1-((x-sx)/w)**2-((z-sz)/d)**2;
          if(inset>0&&inset<.72)y=Math.max(y,sy+l*(.61*Math.sqrt(inset)-.13));
        }
        if(!Number.isFinite(y)||y+2.19+.019*z<.012||onWalk(x,z,.18))continue;
        if(j<flowers){bloom(x,y-.024,z,h*(1.12+draw()*.42));continue;}
        for(let i=0;i<9;i++){
          const t=draw()*tau,dx=cos(t),dz=sin(t),size=h*(.43+.68*draw());
          const reach=size*(.32+.67*draw()),w=size*(.014+.024*draw());
          const hue=greens[i%greens.length];
          for(let b=0;b<=4;b++){
            const f=b/4,s=reach*(.065+f*f),span=w*(1-f*f);
            const u=x+s*dx,v=z+s*dz,l=y+size*(f-.096)-.41*reach*f*f*f;
            const k=point(u+span*dz,l,v-span*dx,hue,.26+f);
            if(b===4)tri.push(k-2,k-1,k);
            else{
              point(u-span*dz,l,v+span*dx,hue,.32+f*1.16);
              if(b)tri.push(k-2,k-1,k,k-1,k+1,k);
            }
          }
        }
      }
    }
    for(const [side,t,d,foot,h,count] of reaches[site].flowers||[]){
      for(let j=0;j<count;j++){
        const [x,y,z]=margin(side,t+.27*draw()-.128,d+.181*draw()-.09);
        bloom(x,y+foot,z,h*(.82+.53*draw()));
      }
    }
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new BufferAttribute(new Float32Array(p),3));
    geometry.setAttribute('color',new BufferAttribute(new Float32Array(c),3));
    geometry.setIndex(tri);geometry.computeVertexNormals();
    const patch=new Mesh(geometry,fringe);patch.name='石隙 · 莎草与野菊';
    patch.receiveShadow=true;group.add(patch);
  }
  for(const {bed:[cx,cz,angle]} of reaches){
    const fan=[];
    for(let j=0;j<106;j++){
      const u=(rand()-.5)*2.24,v=(rand()-.48)*.71;
      const x=cx+Math.sin(angle)*u+Math.cos(angle)*v,z=cz+Math.cos(angle)*u-Math.sin(angle)*v;
      const y=groundAt(x,z,-1),s=.029+rand()**3*.169;
      if(!Number.isFinite(y)||onWalk(x,z,s*.6)||y+2.19+.019*z<-.42*s||y+2.19+.019*z>.4)continue;
      fan.push([x,y+.053*s,z,s,s*(.34+rand()*.31),s*(.51+rand()*.36),rand()*3,.17*rand(),.29-.58*rand(),
        stoneColors[Math.floor(rand()*stoneColors.length)]]);
    }
    const shelf=new Group();root.add(shelf);
    const pieces=scatter(grit,wetStone,fan,'浅滩 · 卵石',shelf);
    if(pieces)pieces.castShadow=false;
    fans.push([shelf,new Vector3(cx,-2.19-.019*cz,cz)]);
  }
  const wind={value:0};
  pine.onBeforeCompile=s=>{
    s.uniforms.groveWind=wind;
    s.vertexShader='uniform float groveWind;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfloat phase=instanceMatrix[3].x*.69+instanceMatrix[3].z*.19; transformed.x+=position.y*position.y*(sin(phase+groveWind*1.4+position.z*7.)*.007+sin(phase+groveWind*2.6+position.x*5.)*.003);');
  };
  const p=new Vector3(53,-.9,4.9);
  root.updateMatrixWorld(true);
  // Rounded shingle beneath the paired willows. R/G store a tangent
  // normal, B stores mineral value and contact shade. One small local map
  // for the whole bed, built once, without a new download or draw call.
  function gravelBar(){
    const w=640,h=384,canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h),pixels=image.data;
    let state=70049;
    const noise=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    for(let k=0;k<pixels.length;k+=4){
      pixels[k]=pixels[k+1]=128;pixels[k+2]=97+noise()*29;pixels[k+3]=255;
    }
    // Overlay progressively larger, flattened pebbles on a gritty bed.
    for(let i=0;i<8980;i++){
      const x=noise()*w,y=noise()*h,r=1.32+noise()*2.81+6.98*(i/8980)**7;
      const a=6.28*noise(),c=Math.cos(a),s=Math.sin(a),ratio=.48+.434*noise();
      const shade=58+noise()*153,skew=(noise()-.5)*.43,rim=1.27*r;
      for(let v=Math.max(0,Math.floor(y-rim));v<=Math.min(h-1,y+rim);v++){
        for(let u=Math.max(0,Math.floor(x-rim));u<=Math.min(w-1,x+rim);u++){
          const dx=(u-x)/r,dy=(v-y)/r,m=c*dx+s*dy,n=(c*dy-s*dx)/ratio;
          const d=m*m+n*n+skew*m*n*(m+n)-.49*m*m*n*n;
          if(d>1.414||Math.abs(m)>1.18||Math.abs(n)>1.18)continue;
          const k=(w*v+u)*4;
          if(d>1){
            pixels[k+2]*=.54+1.1*(d-1);
          }else{
            const strength=54+31*d;
            pixels[k]=128+(m*c-n*s)*strength;
            pixels[k+1]=128+(n*c+m*s)*strength;
            pixels[k+2]=shade*(1.104-.19*d-.496*d*d*d*d*d)+noise()*12;
          }
        }
      }
    }
    ctx.putImageData(image,0,0);
    const map=new T.CanvasTexture(canvas);
    map.flipY=false;
    return map;
  }
  // Project the actual rock/water intersections into the winding stream.
  // The blue flow channel reserves its top quarter for the waterline.
  // This is a one-time bake. The moving water needs no extra texture.
  function stampRims({data,width,height},rows,centerline){
    const dx=10/width,dz=174/height,centres=new Float32Array(height);
    for(let j=0,k=0;j<height;j++){
      const z=(j+.5)*dz-87;
      while(k<rows.length-2&&z>rows[k+1])k++;
      const a=rows[k],b=rows[k+1];
      const t=Math.max(0,Math.min(1,(z-a)/(b-a)));
      centres[j]=centerline.get(a)*(1-t)+centerline.get(b)*t;
    }
    for(let k=2;k<data.length;k+=4)data[k]=Math.round(data[k]*.74);

    function stroke(a,b,scale=1){
      const x=b.x-a.x,z=b.z-a.z,length=x*x+z*z;
      if(length<1e-10)return;
      // The horizontal section follows the triangle winding. With a on
      // the rising edge, (z,-x) points out of the stone. Exposed faces
      // accumulate foam, the sheltered side leaves a dark wet margin.
      const row=Math.max(0,Math.min(height-1,Math.floor((a.z+87)/dz)));
      const slope=(centres[Math.min(height-1,row+3)]-centres[Math.max(row-3,0)])/(6*dz);
      const facing=(x-z*slope)/Math.sqrt(length*(1+slope*slope));
      const pressure=Math.max(0,Math.min(1,.594+.585*facing));
      const r=scale*(.17+.14*pressure);
      const lo=Math.max(0,Math.floor((Math.min(a.z,b.z)+87-r)/dz));
      const hi=Math.min(height,Math.ceil((Math.max(a.z,b.z)+87+r)/dz));
      for(let j=lo;j<hi;j++){
        const origin=centres[j]-5,v=(j+.5)*dz-87-a.z;
        const first=Math.max(0,Math.floor((Math.min(a.x,b.x)-origin-r)/dx));
        const end=Math.min(width,Math.ceil((Math.max(a.x,b.x)-origin+r)/dx));
        for(let i=first;i<end;i++){
          const u=origin+(i+.5)*dx-a.x;
          const f=Math.max(0,Math.min(1,(u*x+v*z)/length));
          const d2=((u-f*x)**2+(v-f*z)**2)/(r*r);
          if(d2>=1)continue;
          const k=(j*width+i)*4+2;
          data[k]=Math.max(data[k],Math.round(255*(.827+.173*pressure)*(1-d2)**2));
        }
      }
    }
    const tri=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
    const section=[new T.Vector3(),new T.Vector3()];
    const gap=p=>p.y+2.19+.019*p.z;
    model.traverse(mesh=>{
      const rings=mesh.userData.wetRings;
      if(!mesh.isMesh||(!rings&&mesh.userData.river_part!=='boulders'))return;
      const {index,attributes:{position}}=mesh.geometry;
      if(rings){
        // Intersect each sloping facet with the stream plane. The cross
        // section of a cobble follows its winding, just like a boulder.
        const sectionPoint=(i,p)=>{
          const a=tri[0].fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
          const b=tri[1].fromBufferAttribute(position,i+1).applyMatrix4(mesh.matrixWorld);
          return p.lerpVectors(a,b,gap(a)/(gap(a)-gap(b)));
        };
        for(let j=0;j<rings.length;j+=2){
          const start=rings[j]+1,sides=rings[j+1];
          for(let k=0;k<sides;k++){
            const a=sectionPoint(start+3*k,section[0]);
            const b=sectionPoint(start+3*((k+1)%sides),section[1]);
            stroke(b,a,.76);
          }
        }
        delete mesh.userData.wetRings;
        return;
      }
      const n=index?index.count:position.count;
      for(let j=0;j<n;j+=3){
        for(let i=0;i<3;i++){
          tri[i].fromBufferAttribute(position,index?index.getX(j+i):j+i).applyMatrix4(mesh.matrixWorld);
        }
        let count=0;
        for(let i=0;i<3;i++){
          const a=tri[i],b=tri[(i+1)%3],u=gap(a),v=gap(b);
          if((u>0)===(v>0))continue;
          section[u<=0?0:1].lerpVectors(a,b,u/(u-v));
          count++;
        }
        if(count===2)stroke(section[0],section[1]);
      }
    });
  }
  const willowBed={value:null},gravelFocus=new Vector3(47.54,-2.59,20.83);
  return {hits,deckLine,willowBed,stampRims,view:[54.19,-0.35,4.78,-0.310374,-0.08525,9.53,13.670457],update(camera,t,daylight){
    if(!willowBed.value&&camera.position.distanceToSquared(gravelFocus)<24*24)
      willowBed.value=gravelBar();
    const d=camera.position.distanceTo(p);
    for(let i=0;i<fans.length;i++){
      const [fan,bank]=fans[i];
      fan.visible=camera.position.distanceToSquared(bank)<324;
      if(fan.visible&&!fan.userData.planted){verge(fan,i);fan.userData.planted=true;}
    }
    near.visible=d<54;
    planters.visible=d<27;
    for(const m of close)m.visible=d<80;
    if(!near.visible)return;
    wind.value=t;
    lamps[0].emissiveIntensity=.84+(1-daylight)*1.65+.042*Math.cos(t*2.4);
    fallMat.uniforms.clock.value=t;fallMat.uniforms.light.value=daylight;
    sprayMat.opacity=.41+.33*daylight;
    const gust=.47+.32*Math.sin(t*.94)+.17*Math.cos(t*2.23);
    for(const i of anchor){
      const amount=Math.max(0,2.12-base[i*3+1]);
      ribbon.setZ(i,base[i*3+2]+amount*gust*.55);
      ribbon.setX(i,base[i*3]-.081*Math.sin(t*4.7+amount*5)*amount);
    }
    ribbon.needsUpdate=true;
  }};
};

// The origin is the ground line between the two posts. The flat paper seat
// faces +Z at (0,1.12,.065). Keep the four finishes in board-local coordinates.
window.makeCreekBoardBody=function(T,maps={},kit=window.createMountainKit(T,maps),coarse=false){
  const body=new T.Group();
  body.name='溪畔 · 木作展板';
  const {box,face,rod,ball,ring,cord,finish}=kit(body,body.name);
  const walnut=0x86472b,oak=0xb5703e,heart=0x643522,shadow=0x412523,
    brass=0xd29149,patina=0x874926,lead=0x263849,glaze=0x425e76;
  const roofY=(x,t)=>1.844-.213*t+.077*t*t+.042*(x/.8)**4;
  if(coarse){
    // A single untextured draw at distance. Keep the paper seat, rising eaves
    // and a red drop on each side so the silhouette survives the handover.
    box(0xa66c41,0,1.12,.023,1.2,.78,.084);
    for(const y of [.693,1.547])box(heart,0,y,.02,1.45,.074,.154);
    box(shadow,0,1.633,0,1.49,.11,.27);
    for(const s of [-1,1]){
      const x=s*.64;
      box(0x70391f,x,.61,0,.088,2.18,.18);
      box(0x978e7d,x,-.29,0,.214,.98,.238);
      const u=s*.739;
      rod(brass,[u,1.55,.045],[u,1.38,.045],.023,.057,'paint',4,false);
      rod(0xaf2820,[u,1.38,.045],[u,1.1,.045],.011,.027,'paint',4,false);
      const roof=(x,t,h=0)=>[x,roofY(x,t)+h,s*.334*t];
      for(let i=-2;i<2;i++){
        const a=i*.4,b=a+.4;
        face(glaze,roof(a,0,.054),roof(b,0,.054),roof(b,1,.015),roof(a,1,.015));
        face(shadow,roof(a,0,-.04),roof(b,0,-.04),roof(b,1,-.043),roof(a,1,-.043));
        face(lead,roof(a,1,-.043),roof(b,1,-.043),roof(b,1,.015),roof(a,1,.015));
      }
      for(const e of [-.8,.8])face(lead,roof(e,0,.054),roof(e,1,.015),roof(e,1,-.043),roof(e,0,-.04));
    }
    finish();
    return body;
  }
  // Hand-dressed bluestone, dark at soil level. Clipped corners follow the
  // taper of each plinth, with a narrow joint below the lighter capstone.
  function plinth(x){
    const rim=[[-.83,-1],[.83,-1],[1,-.82],[1,.82],[.83,1],[-.83,1],[-1,.82],[-1,-.82]];
    const course=(y,r)=>rim.map(([u,v])=>[x+u*r,y,v*(r+.014)]);
    let lower=course(-.78,.116);
    for(const [y,r,tone] of [[.039,.116,0xa49e89],[.162,.096,0xa49e89],[.174,.088,0xd0c6ad],[.18,.087,0x726c5d],[.184,.096,0xc4b9a5],[.211,.096,0xb6ae9a],[.222,.086,0xd6cdbd]]){
      const top=course(y,r);
      for(let i=0;i<8;i++){
        const j=(i+1)%8;
        face(tone,lower[i],lower[j],top[j],top[i],'tile');
      }
      lower=top;
    }
    for(let i=1;i<7;i++)face(0xcac4b5,lower[0],lower[i],lower[i+1],null,'tile');
  }
  // The small bell is open below the rolled lip. A dark clapper, a knot
  // and separate strands hang beyond the side of the paper frame.
  function pendant(s){
    const x=.739*s,z=.071;
    box(patina,.701*s,1.551,z,.117,.041,.055,'metal');
    // A tenoned bracket, two brass studs and an open suspension ring.
    box(oak,.707*s,1.553,z+.027,.113,.035,.009,'wood');
    box(patina,.715*s,1.554,z+.033,.092,.026,.005,'metal');
    box(heart,.715*s,1.554,z+.036,.084,.019,.002,'wood');
    for(const u of [.692,.739])ball(0xf3bf6b,u*s,1.554,z+.038,.006,.006,.004,'metal',6);
    rod(0xc89346,[x,1.538,z],[x,1.528,z],.013,.007,'metal',8,false);
    ring(0xe0a350,x,1.514,z,.015,.0039,'metal','z',10);
    rod(patina,[x,1.504,z],[x,1.488,z],.006,.011,'metal',6,false);
    const profile=[[1.496,.009],[1.489,.025],[1.47,.036],[1.427,.043],[1.417,.049],
      [1.396,.056],[1.39,.06],[1.384,.06],[1.386,.052],[1.438,.032]];
    const copper=[0xffca70,0xe2a34e,0x7e461d,0xc7893b,0x73401e,0xffca70,0xb2702f,0x663d23,0x382016];
    for(let i=1;i<profile.length;i++){
      const [y,r]=profile[i-1],[h,R]=profile[i];
      rod(copper[i-1],[x,y,z],[x,h,z],r,R,'metal',14,false);
    }
    for(const [h,r] of [[1.468,.037],[1.443,.041],[1.406,.054]])
      rod(0xeabe72,[x,h+.0017,z],[x,h-.0017,z],r,r+.0007,'metal',14,false);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      ball(0xe1ad5a,x+.039*Math.cos(a),1.456,z+.039*Math.sin(a),.003,.0045,.003,'metal',5);
    }
    rod(0x62301c,[x,1.45,z],[x,1.303,z],.005,.005,'metal',5,false);
    ball(0xc53222,x,1.342,z,.016,.019,.016,'wood',8);
    rod(0x9b2017,[x,1.339,z],[x,1.317,z],.009,.013,'wood',8,false);
    rod(0xf5ac54,[x,1.327,z],[x,1.323,z],.012,.013,'metal',8,false);
    rod(brass,[x,1.318,z],[x,1.308,z],.015,.016,'metal',8);
    // A tight core tucks under the collar. The silk splits below it,
    // with a different fall on each side of the board.
    rod(0x7d1816,[x,1.31,z],[x+.004*s,1.108,z+.002],.012,.014,'wood',8,false);
    const silk=[0xd53622,0x911516,0xf45932,0xad1916,0xc02719,0x871412];
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/6,dx=Math.cos(angle),dz=Math.sin(angle);
      const curl=.0052*Math.sin(4*angle+.72*s),end=1.101+.012*Math.cos(2.35*i+.36*s);
      const section=(r,y,w,drift,sway)=>[-w,w].map(k=>[
        x+s*drift+r*dx-(k+sway)*dz,y,z+.51*drift+r*dz+(k+sway)*dx]);
      const A=section(.013,1.309,.00356,0,0),B=section(.018,1.225,.0052,.002,0);
      const C=section(i%2?.029:.022,end,.005,.007,curl);
      face(silk[i%6],A[0],A[1],B[1],B[0],'wood');
      face(silk[i%6],B[0],B[1],C[1],C[0],'wood');
    }
  }
  // Inlaid cloud scrolls turn around the four corner plates. Use a narrow
  // ribbon with a continuous edge so the gilt inlay reads from a low angle.
  const controls=[[0,2],[3,7],[8,8],[11,5],[10,2],[7,2],[7,4],[8,4],[12,1],
    [16,3],[17,6],[20,7],[22,5],[21,3],[20,4],[24,2],[28,6],[31,6]];
  // Round the turns of the inlaid ruyi; preserve the small returning hooks.
  const cloud=[];
  for(let i=0;i<controls.length-1;i++){
    const [x,y]=controls[i],[u,v]=controls[i+1];
    for(const t of [.2,.8])cloud.push([x+t*(u-x),y+t*(v-y)]);
  }
  function scroll(x,y,dx,dy,q){
    let prev;
    for(let i=0;i<cloud.length;i++){
      const [u,v]=cloud[i],[a,b]=cloud[Math.max(0,i-1)],[c,d]=cloud[Math.min(i+1,cloud.length-1)];
      const r=.00333/(Math.hypot(c-a,d-b)||1);
      const point=t=>[x+dx*(u*q+t*r*(d-b)),y+dy*((v-4)*q-t*r*(c-a)),.114];
      const next=[point(-1),point(1)];
      if(prev)face(0xf6bd6a,prev[0],prev[1],next[1],next[0],'metal');
      prev=next;
    }
  }
  // A small cast cloud turns down into each corner of the sheet.
  // Use the same two batches as the outer frame. Leave the seal clear.
  function spandrel(s,upper){
    const q=upper ? .0043 : .00312, h=upper ? 1.509 : .731, dy=upper?-q:q;
    const tip=(u,v,d)=>[s*(.599-u*q),h+v*dy,d];
    const rim=[[0,0],[25,0],[24,5],[20,9],[15,9],[12,13],[9,15],[9,20],[5,24],[0,25]];
    for(let i=1;i<rim.length;i++){
      const p=rim[i-1],n=rim[i];
      if(i>1)face(heart,tip(0,0,.097),tip(...p,.097),tip(...n,.097),null,'wood');
      face(patina,tip(...p,.079),tip(...n,.079),tip(...n,.097),tip(...p,.097),'metal');
    }
    const motif=[[1,21],[4,21],[6,18],[5,15],[3,15],[3,17],[2,14],[4,12],[7,12],[10,10],
      [12,7],[12,4],[14,2],[17,3],[15,3],[15,5],[18,6],[21,4],[21,1]];
    let prev;
    for(let i=0;i<motif.length;i++){
      const [u,v]=motif[i],[a,b]=motif[Math.max(0,i-1)],[c,d]=motif[Math.min(i+1,motif.length-1)];
      const width=.82/Math.hypot(c-a,d-b);
      const offset=w=>tip(u+w*(b-d),v+w*(c-a),.099);
      const edge=[offset(width),offset(-width)];
      if(prev)face(0xeeb76c,prev[0],prev[1],edge[1],edge[0],'metal');
      prev=edge;
    }
    rod(brass,tip(5.55,5.55,.097),tip(5.55,5.55,.102),q*2.85,q*1.77,'metal',8);
  }
  // Recessed cedar backing and two tenoned rails with a raised moulding.
  box(0xad7141,0,1.12,.037,1.2,.78,.056,'wood');
  for(let i=0;i<8;i++){
    const x=(i-3.5)*.149,a=x-.0735,b=x+.0735;
    face(i%3===1?walnut:heart,[a,.73,-.02],[b,.73,-.02],[b,1.51,-.02],[a,1.51,-.02],'wood');
    face(shadow,[a,.73,-.02],[a,.73,.01],[a,1.51,.01],[a,1.51,-.02],'wood');
  }
  for(const y of [.693,1.547]){
    box(heart,0,y,.012,1.45,.074,.143,'wood');
    box(walnut,0,y,.084,1.19,.061,.026,'wood');
    box(oak,0,y,.099,1.19,.027,.014,'wood');
    box(0x5c2e1c,0,y,.106,1.154,.039,.004,'wood');
    box(brass,0,y+.024,.099,1.154,.004,.003,'metal');
    box(brass,0,y-.024,.099,1.154,.004,.003,'metal');
  }
  for(const s of [-1,1])scroll(0,.693,s,1,.0054);
  box(shadow,0,1.603,0,1.49,.046,.205,'wood');
  box(oak,0,.65,.022,1.39,.016,.156,'wood');
  for(const side of [-1,1]){
    const x=side*.64;
    // Rough-sawn sides, planed face and narrow chamfered arrises.
    box(maps.bark?0xfff8e2:walnut,x,.61,-.013,.088,2.18,.131,maps.bark?'bark':'wood');
    box(maps.bark?0xffd6a6:walnut,x,.61,.071,.072,2.18,.038,maps.bark?'bark':'wood');
    for(const e of [-1,1]){
      const a=x+.036*e,b=x+.044*e;
      face(e<0?oak:heart,[a,-.48,.09],[b,-.48,.0525],[b,1.7,.0525],[a,1.7,.09],'wood');
    }
    box(maps.bark?0xffefce:0x9e6039,x,1.12,.092,.052,.778,.012,maps.bark?'bark':'wood');
    box(brass,side*.606,1.12,.094,.004,.771,.005,'metal');
    for(const y of [.693,1.547]){
      box(heart,x,y,.093,.088,.081,.026,'wood');
      box(patina,side*.57,y,.108,.15,.058,.006,'metal');
      box(0x582d18,side*.559,y,.11,.123,.046,.003,'metal');
      box(patina,x,y,.108,.045,.045,.006,'metal',0,0,Math.PI*.25);
      rod(brass,[x,y,.11],[x,y,.117],.019,.017,'metal',6);
      ball(0xf2b766,x,y,.117,.014,.014,.008,'metal',6);
      scroll(side*.625,y,-side,y<1?-1:1,.0041);
    }
    plinth(x);
    pendant(side);
    spandrel(side,true);
    spandrel(side,false);
    box(heart,side*.555,.566,-.002,.246,.049,.083,'wood',0,0,-side*.78);
    box(walnut,x,1.644,0,.111,.066,.484,'wood');
    box(oak,x,1.685,0,.153,.024,.416,'wood');
    for(const z of [-1,1]){
      box(heart,x,1.656,z*.209,.143,.058,.083,'wood');
      box(0xc78045,x,1.649,z*.256,.09,.036,.014,'wood');
      ball(brass,x,1.65,z*.263,.008,.008,.006,'metal',6);
    }
  }
  // Lapped clay courses fall away from the ridge. The eave flares gently
  // at the gables. Each roll has a darker drip face and a raised glazed lip.
  const width=.739, pitch=width/6;
  box(heart,0,1.653,0,1.452,.083,.234,'wood');
  box(walnut,0,1.733,0,1.46,.139,.089,'wood');
  for(const s of [-1,1]){
    // The gable fills the triangular space above the end purlin.
    const x=s*.728;
    face(heart,[x,1.676,-.229],[x,1.676,.229],[x,1.818,0],null,'wood');
    box(oak,x,1.692,0,.018,.021,.434,'wood');
    box(walnut,x,1.748,0,.027,.124,.049,'wood');
  }
  for(const side of [-1,1]){
    const roof=(x,t,h=0)=>[x,roofY(x,t)+h,side*.31*t];
    for(let i=-6;i<=6;i++){
      const x=i*pitch;
      if(i<6){
        const r=x+pitch;
        for(let j=0;j<3;j++){
          const t=j/3,u=(j+1)/3;
          const tile=[0x3e586e,0x526e82,0x455e73,0x4b687d][(i+7+j*3)%4];
          face(tile,roof(x,t),roof(r,t),roof(r,u,.009),roof(x,u,.009),'tile');
          face(lead,roof(x,u,.009),roof(r,u,.009),roof(r,u),roof(x,u),'tile');
        }
        face(heart,roof(x,0,-.039),roof(r,0,-.039),roof(r,1,-.043),roof(x,1,-.043),'wood');
        face(shadow,roof(x,1,-.043),roof(r,1,-.043),roof(r,1),roof(x,1),'wood');
        face(oak,roof(x,1.005,-.039),roof(r,1.005,-.039),roof(r,1.005,-.029),roof(x,1.005,-.029),'wood');
      }
      // Only the exposed half of each barrel tile needs a curved shell.
      const tileArc=(j,t,lap=0)=>{
        const a=j*Math.PI/6;
        return roof(x+(.025+lap)*Math.cos(a),t,.006+(.026+lap)*Math.sin(a));
      };
      for(const [a,b] of [[0,.52],[.508,1.0675]])for(let j=0;j<6;j++)
        face(glaze,tileArc(j,a),tileArc(j+1,a),tileArc(j+1,b,.002),tileArc(j,b,.002),'tile');
      // Rolled clay lip, with a stamped rosette in the circular end face.
      const [u,v,w]=roof(x,1.0675,.006);
      rod(0x526477,[u,v,w-side*.012],[u,v,w+side*.0045],.026,.0305,'tile',14,false);
      const lip=j=>[u+.0305*Math.sin(j*Math.PI/7),v+.0305*Math.cos(j*Math.PI/7),w+side*.0045];
      for(let j=1;j<13;j++)face(0x59697a,lip(0),lip(j),lip(j+1),null,'tile');
    }
    for(const s of [-1,1]){
      const x=s*.757;
      rod(lead,roof(x,0,-.01),roof(x,.52,-.021),.043,.041,'tile',8);
      rod(glaze,roof(x,.52,-.021),roof(x,1.03,-.01),.042,.039,'tile',8);
    }
  }
  for(let i=-3;i<3;i++){
    const x=i*.255,r=x+.255;
    rod(lead,[x,roofY(x,0)+.017,0],[r,roofY(r,0)+.017,0],.04,.04,'tile',8,false);
  }
  for(const s of [-1,1]){
    const eave=(u,y,z=0)=>[s*u,y,z];
    const end=[[.695,1.889],[.751,1.898],[.771,1.905],[.785,1.917],[.797,1.937]];
    cord(glaze,end.map(([u,y])=>eave(u,y)),.044,'tile',12);
    rod(glaze,eave(.796,1.935),eave(.81,1.956),.044,.025,'tile',12);
    rod(patina,eave(.81,1.956),eave(.812,1.959),.017,.016,'metal',10);
    // A fine brass tendril rolls inwards on either face of the ridge.
    for(const dir of [-1,1]){
      const line=[[.709,1.885,.043],[.746,1.891,.044],[.774,1.899,.044],
        [.79,1.913,.044],[.789,1.926,.044],[.778,1.93,.043],[.769,1.922,.042],[.773,1.913,.044],[.78,1.915,.044]];
      cord(0xd7a760,line.map(([u,y,z])=>eave(u,y,dir*z)),.0044,'metal',6);
    }
  }
  const parts=finish();
  if(maps.rockN){
    // Fired tiles and stone feet share a single subdued mineral finish.
    const slate=parts.find(m=>m.name.endsWith(' · tile'));
    const mat=slate.material=slate.material.clone();
    mat.bumpMap=null;
    mat.normalMap=maps.rockN;
    mat.normalScale.setScalar(.21);
    mat.roughness=.67;
    kit.polish(mat,'tile');
    // Keep the same draw call and roof glaze. Sample the plinth finish in
    // world space so no two stones develop the same streak of moss.
    const glazeTile=mat.onBeforeCompile;
    mat.customProgramCacheKey=()=>'creek-tile-and-foot-3';
    mat.onBeforeCompile=shader=>{
      glazeTile(shader);
      shader.uniforms.footStone={value:maps.rock};
      const header='varying vec3 footPoint,tileStamp;\n';
      shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec4 base=vec4(position,1.);
        #ifdef USE_INSTANCING
          base=instanceMatrix*base;
        #endif
        footPoint=vec3((modelMatrix*base).xz,position.y);
        float centre=floor(position.x/${pitch}+.5)*${pitch};
        float lift=${roofY(0,1.0675)+.006}+.042*pow(abs(centre/.8),4.);
        tileStamp=vec3((position.xy-vec2(centre,lift))/.0305,abs(position.z));`);
      shader.fragmentShader='uniform sampler2D footStone;'+header+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(footPoint.z<.25){
          vec2 coord=footPoint.xy+footPoint.z*vec2(.672,1.25);
          float flint=texture2D(footStone,coord*5.77).g;
          float patina=texture2D(footStone,coord*1.82+vec2(.27,.63)).r;
          float moss=1.-smoothstep(.012,.108,footPoint.z+.37*(patina-.14)+.235*(flint-.12));
          float shade=1.-smoothstep(-.016,.049,footPoint.z+.082*(flint-.16));
          vec3 stone=diffuseColor.rgb*clamp(.43+2.02*flint+1.13*patina,.40,1.19);
          diffuseColor.rgb=mix(stone*vec3(.91,.944,.987),vec3(.09,.116,.03)*(.41+2.75*flint+patina),.79*moss);
          diffuseColor.rgb*=1.-.37*shade;
        }else if(tileStamp.z>.335){
          vec2 firingPosition=footPoint.xy;
          ${creekTileRelief}
        }`);
    };
  }
  if(maps.bark){
    // The kit runs U along the long axis. The bark scan runs along V.
    const posts=parts.find(m=>m.name.endsWith(' · bark'));
    const uv=posts.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)*2.3,uv.getX(i)*.55);
    posts.material=new T.MeshStandardMaterial({vertexColors:true,map:maps.bark,normalMap:maps.barkN||null,roughness:.68});
    posts.material.name='溪畔 · 风化木柱';
    posts.material.color.setRGB(1.25,.89,.72);
    posts.material.normalScale.setScalar(.25);
    kit.polish(posts.material,'wood');
    const polished=posts.material.onBeforeCompile;
    posts.material.customProgramCacheKey=()=>'creek-oiled-post-2';
    posts.material.onBeforeCompile=shader=>{
      polished(shader);
      const header='varying vec3 post;\n';
      shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        post=position;`);
      shader.fragmentShader=header+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float grain=smoothstep(.025,.27,diffuseColor.r);
        float exposed=smoothstep(.196,.335,post.y)*(1.-smoothstep(1.339,1.588,post.y));
        diffuseColor.rgb*=vec3(1.39,1.34,1.17)*(.56+.34*exposed+.22*grain);`)
        .replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          // Narrow highlight where the front face turns into the chamfer.
          float rim=smoothstep(.017,.036,abs(abs(post.x)-.64))*smoothstep(.084,.091,post.z);
          reflectedLight.directDiffuse+=rim*exposed*(.14+.86*grain)*(reflectedLight.directDiffuse+.24*reflectedLight.indirectDiffuse)*vec3(.91,.57,.238);
        `);
    };
  }
  return body;
};
