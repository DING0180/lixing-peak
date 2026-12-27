// Granite uses a fixed world frame for the main mesh, its overlapping spurs and the broken plates.
// Masks are continuous under camera travel. Only the subpixel grain fades when minified.
window.lixingGranite = function(T, maps) {
  function finish(material,kind) {
    const distant=kind==='distant', trail=kind==='tread';
    material.customProgramCacheKey=()=> 'ling-granite-10-'+kind;
    if(!trail && !distant && material.normalScale)material.normalScale.setScalar(.16);
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{
        blocks:{value:maps.jointsN}, granite:{value:maps.rock}, grit:{value:maps.rockN},
        erosion:{value:maps.soil}, shadeMap:{value:maps.shade}
      });
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`
        #include <common>
        varying vec3 geoP, geoN;
      `).replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec4 gp=vec4(transformed,1.);
        vec3 gn=normal;
        #ifdef USE_INSTANCING
          gp=instanceMatrix*gp;
          gn=mat3(instanceMatrix)*gn;
        #endif
        geoP=(modelMatrix*gp).xyz;
        geoN=normalize(mat3(modelMatrix)*gn);
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
        #include <common>
        varying vec3 geoP, geoN;
        uniform sampler2D blocks,granite,grit,erosion,shadeMap;
        vec3 batholith(sampler2D tex,vec3 q,vec3 weights){
          return texture2D(tex,q.zy).rgb*weights.x+texture2D(tex,q.xz).rgb*weights.y+texture2D(tex,q.xy).rgb*weights.z;
        }
        vec4 strataDetail(sampler2D tex,vec3 q,vec3 weights){
          vec3 side=texture2D(tex,q.zy).rgb*2.-1.;
          vec3 top=texture2D(tex,q.xz).rgb*2.-1.;
          vec3 end=texture2D(tex,q.xy).rgb*2.-1.;
          vec3 slope=vec3(.0,side.yx)*weights.x+vec3(top.x,.0,top.y)*weights.y+vec3(end.xy,.0)*weights.z;
          return vec4(slope,.5+.5*dot(weights,vec3(side.z,top.z,end.z)));
        }
      `).replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 groundNormal=normalize(geoN);
        vec3 weights=pow(abs(groundNormal),vec3(3.6));
        weights/=max(.001,dot(weights,vec3(1.)));
        float pixelSize=length(fwidth(geoP));
        float fine=1.-smoothstep(.018,.16,pixelSize);
        float contact=texture2D(shadeMap,clamp(geoP.xz*(14./2048.)+.5,.001,.999)).r;
        vec3 worn=texture2D(erosion,geoP.xz*.064+geoP.y*vec2(.019,-.029)).rgb;
        vec3 graniteP=geoP+vec3(.125*geoP.y-.055*geoP.z,.229*geoP.x-.109*geoP.z,-.198*geoP.y+.14*geoP.x);
        graniteP+=.53*(worn.gbr-.12);
        vec3 facets=graniteP*vec3(.061,.046,.061);
        vec4 fracture=strataDetail(blocks,facets,weights);
        ${distant?`
          float relief=smoothstep(.08,.58,1.-groundNormal.y);
          diffuseColor.rgb*=clamp(1.+(fracture.a-.61)*.78+(.1-worn.r)*.66,.48,1.24);
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.81,.91,1.12),relief*.7);
          vec3 geoBump=fracture.rgb*.37;
        `:trail?`
          vec3 sand=batholith(granite,graniteP*1.14,weights);
          float gritValue=dot(sand,vec3(.29,.54,.17));
          diffuseColor.rgb*=clamp(.9+1.04*gritValue+(fracture.a-.62)*.45,.72,1.34);
          diffuseColor.rgb*=mix(.70,1.,contact);
          vec3 geoBump=strataDetail(grit,graniteP*1.14,weights).rgb*.31+fracture.rgb*.074;
        `:`
          vec3 raw=diffuseColor.rgb;
          float high=smoothstep(30.,49.,geoP.y);
          float upness=smoothstep(.31,.96,groundNormal.y);
          float cold=smoothstep(37.6,50.2,geoP.y+8.*worn.g);
          // Fine tilted plates cross the long vertical joints at an independent angle.
          vec3 small=vec3(geoP.x-.24*geoP.y,geoP.y+.35*geoP.z-.25*geoP.x,geoP.z+.29*geoP.y)*.186;
          vec4 chip=strataDetail(blocks,small,weights);
          vec3 dustQ=graniteP*.473+vec3(.01,.64,.2);
          vec3 sand=batholith(granite,dustQ,weights);
          float luma=dot(sand,vec3(.28,.56,.16));
          vec3 flecks=batholith(granite,geoP*1.41+facets.yzx,weights);
          float crystal=dot(flecks,vec3(.28,.56,.16));
          float grains=1.-smoothstep(.008,.045,pixelSize);
          float base=dot(raw,vec3(.32,.56,.12));
          float mineral=dot(worn,vec3(.47,.39,.14));
          vec3 mica=mix(vec3(.73,.81,.87),vec3(1.11,1.02,.87),smoothstep(.046,.217,mineral));
          vec3 stone=mix(raw,vec3(.094+.65*base)*mica,.56);
          stone*=mix(vec3(.86,.915,.97),vec3(.921,.986,1.04),high);
          // Dark wet streaks in vertical channels and warmer, drier fractured edges.
          float streak=texture2D(erosion,vec2((geoP.x+geoP.z*.73)*.213,geoP.y*.022)+worn.rb*.043).g;
          stone*=.907+.19*smoothstep(.046,.165,streak)+.08*upness;
          float crack=clamp(1.+(fracture.a-.60)*(.79+.23*smoothstep(.041,.145,worn.g)),.45,1.39);
          float chipped=clamp(1.+(chip.a-.615)*(.17+.24*fine),.53,1.37);
          stone*=crack*chipped*clamp(.68+2.43*luma,.63,1.53);
          float frost=cold*smoothstep(.29,.92,groundNormal.y+(chip.a-.6)*.67+1.42*(mineral-.113));
          vec3 snow=vec3(.72,.786,.845)*clamp(.76+1.36*luma,.72,1.12)*(.76+.36*fracture.a);
          stone=mix(stone,snow,.88*frost);
          float pocket=clamp(.62+(.62-fracture.a)*1.33,0.,1.);
          float damp=1.-smoothstep(18.,40.,geoP.y);
          float moss=damp*smoothstep(.18,.8,groundNormal.y+.19*pocket)*smoothstep(.025,.215,mineral+.075*(1.-contact));
          vec3 mossTone=mix(vec3(.043,.075,.026),vec3(.208,.243,.102),smoothstep(.044,.228,mineral));
          stone=mix(stone,mossTone*chipped*crack*(.68+2.6*luma),moss*.84);
          float loam=(1.-smoothstep(1.7,4.9,geoP.y))*upness;
          vec3 soil=texture2D(erosion,geoP.xz*.56+geoP.y*.13).rgb;
          stone=mix(stone,soil*vec3(.78,1.32,1.08),.56*loam);
          diffuseColor.rgb=stone*mix(.46,1.,contact)*mix(1.,clamp(.87+crystal,.846,1.29),grains);
          vec3 geoBump=(fracture.rgb*.61+chip.rgb*(.11+.11*fine)+strataDetail(grit,dustQ,weights).rgb*(.19+.67*fine))*(1.-.61*frost);
        `}
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 granular=geoBump-dot(geoBump,groundNormal)*groundNormal;
        normal=normalize(normal+mat3(viewMatrix)*granular);
      `);
    };
    return material;
  }
  // Seed inclined flakes on the actual granite faces. Their rear sections extend
  // inside the host rock. No change to the height survey used by the camera and paths.
  function flakeBeds(model,stations,paths,shadeMaterial) {
    const {Vector3,Mesh,MeshStandardMaterial,BufferGeometry,BufferAttribute}=T;
    const vec=(x,y,z)=>new Vector3(x,y,z),positions=[],colors=[],indices=[];
    const a=vec(),b=vec(),c=vec(),ab=vec(),ac=vec(),n=vec(),p=vec(),up=vec(),side=vec(),axis=vec();
    let seed=7744107;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const palette=[0x79766e,0x857f75,0x979180,0x888b89,0xa49d8f,0x726f67].map(i=>new T.Color(i));
    function solid(w,h,depth,shift,rise,dip,albedo){
      const start=positions.length/3;
      // An irregular octagonal section. The lower rim is broken into the parent slope.
      const outline=[[-.93,-.53],[-.41,-.96],[.65,-.82],[1.,-.33],[.86,.7],[.32,1.],[-.7,.83],[-1.,.45]];
      const top=rand()*.48-.36, slant=.12+rand()*.19;
      for(const[vx,vy] of outline) {
        const x=vx*(.77+rand()*.37),y=vy*(.83+rand()*.31);
        for(let i=0;i<3;i++){
          const bevel=[.76,1,.58+.22*rand()][i];
          const u=shift*(i?1:.23)+w*(x*bevel+y*dip),v=rise*(i?1:.23)+h*y*bevel;
          const d=depth*([-2.33,.22,.91][i]+top*x+slant*y+.12*(rand()-.5));
          positions.push(p.x+u*side.x+v*up.x+d*n.x,p.y+u*side.y+v*up.y+d*n.y,p.z+u*side.z+v*up.z+d*n.z);
          const ao=[.31,.79,1.05][i]*(.91+.08*y+.18*rand());
          colors.push(albedo.r*ao,albedo.g*ao,albedo.b*ao);
        }
      }
      for(let i=0;i<8;i++){
        const j=start+i*3,k=start+((i+1)%8)*3;
        for(let s=0;s<2;s++)indices.push(j+s,k+s,j+s+1,k+s,k+s+1,j+s+1);
        if(i>0&&i<7)indices.push(start+2,j+2,k+2,start,k,j);
      }
    }
    function clear(point){
      if(point.y<3.4 || point.y>51.1 || (point.y>46.2 && Math.hypot(point.x,point.z)<4.76))return false;
      for(const box of stations)if(box.distanceToPoint(point)<1.44)return false;
      return !paths(point.x,point.z,point.y);
    }
    model.traverse(obj=>{
      if(!obj.isMesh || !/^(外峰|主峰|支脉|崖下)/.test(obj.name))return;
      const geo=obj.geometry,idx=geo.index,pos=geo.attributes.position;
      const read=(v,k)=>v.fromBufferAttribute(pos,idx?idx.getX(k):k).applyMatrix4(obj.matrixWorld);
      for(let k=0,end=idx?idx.count:pos.count;k<end;k+=3){
        read(a,k); read(b,k+1); read(c,k+2);
        n.crossVectors(ab.subVectors(b,a),ac.subVectors(c,a));
        const area=n.length()*.5;
        if(area<.009 || rand()>area*.105)continue;
        n.normalize();
        if(n.y<-.15||n.y>.65)continue;
        const u=rand(),v=rand()*(1-u);
        p.copy(a).addScaledVector(ab,u).addScaledVector(ac,v);
        if(!clear(p))continue;
        const region=Math.sin(p.x*.63+p.y*.23)+Math.cos(p.z*.72+p.y*.47);
        if(region<-.65 && rand()>.14)continue;
        // Neighbouring flakes have a common dip and cleavage direction.
        axis.set(.21+.13*region,1,-.17+.2*Math.sin(p.x*.31+p.y*.072));
        side.crossVectors(axis,n).normalize(); up.crossVectors(n,side).normalize();
        const size=.39+Math.pow(rand(),1.35)*.98;
        const w=size*(.24+.31*rand()), d=Math.min(.34,w*(.38+.50*rand()));
        const dip=(rand()-.5)*.6;
        const albedo=palette[Math.floor(rand()*palette.length)];
        solid(w,size,d,0,0,dip,albedo);
        const count=rand()<.51?1:0;
        for(let i=0;i<count;i++){
          const t=.42+rand()*.4;
          solid(w*t,size*t*(.75+.51*rand()),d*t,(rand()>.5?-1:1)*w*(.45+rand()*.32),size*(rand()-.5)*.92,dip*.85,albedo);
        }
      }
    });
    if(!positions.length)return;
    const g=new BufferGeometry();
    g.setAttribute('position',new BufferAttribute(new Float32Array(positions),3));
    g.setAttribute('color',new BufferAttribute(new Float32Array(colors),3));
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
    const mat=shadeMaterial(new MeshStandardMaterial({roughness:.92,vertexColors:true}),'cliff');
    const plates=new Mesh(g,mat);
    plates.name='山壁 · 错层岩片';
    plates.castShadow=plates.receiveShadow=true;
    model.add(plates);
    return positions.length/72;
  }
  return {finish,flakeBeds};
};
