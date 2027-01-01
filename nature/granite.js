// Granite uses a fixed world frame for the main mesh, its overlapping spurs and the broken plates.
// Masks are continuous under camera travel. Only the subpixel grain fades when minified.
window.lixingGranite = function(T, maps) {
  // The class grove straddles two terrain materials. Blend the same duff,
  // worn path and shingle through their boundary, in world coordinates.
  const valley=`
    vec3 valleyGround(vec3 base,vec3 p,vec3 N,float contact,sampler2D soilMap,sampler2D shingle){
      // Damp soil along the foundation of the east reading room. The two
      // terrain materials meet here, so blend in a single world frame.
      float nook=1.-smoothstep(.42,1.,length((p.xz-vec2(57.06,-2.67))*vec2(.612,.202)));
      nook*=1.-smoothstep(-.743,.285,p.y);
      if(nook>.001){
        vec3 leaf=texture2D(soilMap,p.xz*1.73+p.y*1.594).rgb;
        vec3 chips=texture2D(shingle,mat2(1.37,.69,-.69,1.37)*p.xz+p.y*vec2(.716,.69)).rgb;
        float green=smoothstep(.046,.223,leaf.g+.17*chips.g);
        vec3 earth=mix(vec3(.088,.073,.055),vec3(.059,.073,.036),green);
        earth*=clamp(.357+2.53*leaf.r+2.18*chips.g,.5,1.53)*mix(.54,1.,contact);
        base=mix(base,earth,nook*.884);
      }
      float influence=1.-smoothstep(10.,20.,length((p.xz-vec2(51.,57.))*vec2(.96,.90)));
      if(influence<.001)return base;
      vec3 duff=texture2D(soilMap,p.xz*.46+p.y*.076).rgb;
      vec3 pebs=texture2D(shingle,mat2(.43,.27,-.27,.43)*p.xz).rgb;
      float grain=dot(pebs,vec3(.39,.46,.15));
      float grass=smoothstep(.08,.27,duff.g*.94+pebs.g*.36+.036*sin(p.x*1.57+p.z*.86));
      float trail=abs(p.z-60.76+.088*(p.x-47.)-.43*sin((p.x-47.)*.78));
      float walked=(1.-smoothstep(.52,.98,trail+duff.r*.73))*smoothstep(46.2,47.9,p.x);
      float lowland=smoothstep(-3.32,-2.21,p.y);
      vec3 humus=mix(vec3(.082,.058,.036),vec3(.24,.16,.08),smoothstep(.043,.24,duff.r));
      vec3 moss=mix(vec3(.065,.087,.031),vec3(.20,.256,.084),grass);
      vec3 floorColor=mix(humus,moss,clamp(grass*.8+.19+.23*N.y,0.,1.));
      floorColor=mix(floorColor,vec3(.255,.164,.09)*(.64+grain*2.1),walked);
      vec3 wetStone=mix(pebs,vec3(grain)*vec3(.87,1.01,1.02),.61);
      vec3 ground=mix(wetStone,floorColor,lowland);
      ground*=clamp(.51+1.78*grain+.98*duff.g,.47,1.45)*mix(.32,1.,contact);
      return mix(base,ground,influence*.97);
    }
  `;
  function finish(material,kind) {
    const distant=kind==='distant', trail=kind==='tread';
    material.customProgramCacheKey=()=> 'ling-granite-16-'+kind+(material.pineShade?'-roots':'');
    if(kind==='cliff')material.userData.rockFace=true;
    if(!trail && !distant && material.normalScale)material.normalScale.setScalar(.16);
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{
        blocks:{value:maps.jointsN}, granite:{value:maps.rock}, grit:{value:maps.rockN},
        erosion:{value:maps.soil}, shadeMap:{value:maps.shade},shingle:{value:maps.gravel}
      });
      if(material.pineShade){
        shader.uniforms.pineShade={value:material.pineShade};
        shader.fragmentShader='uniform sampler2D pineShade;\n'+shader.fragmentShader;
      }
      if(distant)shader.uniforms.outerShade={value:maps.outerShade};
      if(kind==='cliff'){
        shader.vertexShader='attribute float shelter; varying float hollow;\n'+
          shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n hollow=shelter;');
        shader.fragmentShader='varying float hollow;\n'+shader.fragmentShader;
      }
      if(trail||kind==='summit'){
        shader.vertexShader='attribute vec3 course; varying vec3 blockEdge;\n'+
          shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n blockEdge=course;');
        shader.fragmentShader='varying vec3 blockEdge;\n'+shader.fragmentShader;
      }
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
        uniform sampler2D blocks,granite,grit,erosion,shadeMap,shingle;
        ${distant?'uniform sampler2D outerShade;'+valley:''}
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
        ${kind==='crag'||kind==='brook'?`
        // Avoid drawing long streaks down a bevel when an interpolated
        // normal favours the projection nearly parallel to the rock.
        vec3 facet=abs(cross(dFdx(geoP),dFdy(geoP)));
        facet/=max(1.e-13,length(facet));
        weights*=mix(vec3(.062),vec3(1.),smoothstep(vec3(.004),vec3(.457),facet));
        `:''}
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
          // From the far bank to the last ridge, break up the light grey
          // triangles with warm clearings and forested, blue-green gullies.
          float range=length(geoP.xz);
          float depth=smoothstep(58.,180.,range);
          float mist=smoothstep(146.,248.,range);
          vec3 brush=texture2D(erosion,geoP.xz*.014+geoP.y*vec2(.003,.007)).rgb;
          vec3 ridge=texture2D(granite,geoP.xz*.019+geoP.y*vec2(.013,-.007)).rgb;
          float side=smoothstep(.38,.84,relief*.5+.15*fracture.a+.7*ridge.r+.63*worn.r);
          float trees=smoothstep(.021,.208,brush.g*.72+.48*worn.g+.22*ridge.g);
          float recess=clamp(.39+1.45*worn.g+.99*ridge.g+.35*fracture.a,.49,1.55);
          vec3 wood=mix(vec3(.018,.038,.026),vec3(.078,.113,.066),trees);
          vec3 spur=mix(wood,vec3(.182,.194,.189),side);
          spur*=recess*(.81+.61*brush.r);
          vec3 foot=diffuseColor.rgb*clamp(.84+(fracture.a-.61)*.78+(.1-worn.r)*.66,.48,1.22);
          float weight=smoothstep(59.,103.,range);
          diffuseColor.rgb=mix(foot,spur,weight);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.083,.146,.263)*recess,.35*depth+.29*mist);
          diffuseColor.rgb=valleyGround(diffuseColor.rgb,geoP,groundNormal,contact,erosion,shingle);
          vec2 stand=texture2D(outerShade,geoP.xz/512.+.5).rg;
          float forestFloor=1.-stand.g;
          vec3 canopyFloor=mix(vec3(.024,.039,.024),vec3(.066,.081,.041),trees);
          diffuseColor.rgb=mix(diffuseColor.rgb,canopyFloor,.69*forestFloor);
          diffuseColor.rgb*=mix(.43,1.,stand.r);
          vec3 geoBump=fracture.rgb*(.34+.12*weight);
          // The gorge continues beyond the footbridge on a separate,
          // lower resolution terrain. Use the same rock in all three planes.
          float gorge=1.-smoothstep(20.,43.,length((geoP.xz-vec2(42.,82.))*vec2(1.21,.85)));
          float bankWall=smoothstep(.09,.58,1.-groundNormal.y);
          gorge*=1.-smoothstep(44.,88.,length(geoP-cameraPosition));
          if(gorge>.001){
            vec3 shelf=vec3(geoP.x-.18*geoP.y,geoP.y+.29*geoP.x-.11*geoP.z,geoP.z+.17*geoP.y);
            vec3 chipQ=shelf*vec3(.197,.246,.22);
            vec3 grainQ=graniteP*.515+vec3(.25,.3,.46);
            vec4 chip=strataDetail(blocks,chipQ,weights);
            vec3 stone=batholith(granite,grainQ,weights);
            float mica=dot(stone,vec3(.30,.55,.15));
            float grooves=(1.-smoothstep(.11,.61,fracture.a))*.68+(1.-smoothstep(.10,.44,chip.a))*.32;
            vec3 host=mix(vec3(.057,.063,.061),vec3(.274,.267,.255),smoothstep(.04,.205,mica));
            host*=clamp(.72+.52*fracture.a+.23*chip.a-1.03*grooves,.35,1.36);
            float ledge=smoothstep(.21,.59,worn.g*1.74+groundNormal.y*.18+.52*stone.g-.36*grooves);
            host=mix(host,vec3(.129,.156,.064)*(.59+3.14*mica),ledge);
            host*=.71+.27*stand.r;
            diffuseColor.rgb=mix(diffuseColor.rgb,host,gorge*(.132+.657*bankWall));
            geoBump+=gorge*(chip.rgb*.54+fracture.rgb*.34+strataDetail(grit,grainQ,weights).rgb*.46);
          }
        `:trail?`
          vec3 sand=batholith(granite,graniteP*1.14,weights);
          float gritValue=dot(sand,vec3(.29,.54,.17));
          diffuseColor.rgb*=clamp(.73+1.56*gritValue+(fracture.a-.62)*.35,.56,1.34);
          diffuseColor.rgb*=mix(.74,1.,contact);
          vec3 geoBump=strataDetail(grit,graniteP*1.14,weights).rgb*.45+fracture.rgb*.074;
          if(blockEdge.z>.01){
            vec3 rubble=geoP*vec3(3.72,3.25,3.72)+vec3(.55*geoP.z,.22*geoP.x,.35*geoP.y);
            vec3 grain=batholith(granite,rubble,weights);
            float flint=dot(grain,vec3(.31,.54,.15));
            vec4 facetsSmall=strataDetail(grit,rubble,weights);
            float up=smoothstep(.37,.77,groundNormal.y);
            float side=min(blockEdge.x,1.-blockEdge.x);
            float heel=max(1.-blockEdge.y,0.)*.5;
            float shade=min(heel,side)+.085*(flint-.18)+.067*(gritValue-.17);
            float lichens=1.-smoothstep(.008,.11,shade);
            float darker=1.-smoothstep(.013,.18,shade+.42*(gritValue-.13));
            float worn=smoothstep(.12,.31,side)*(1.-smoothstep(.45,.92,blockEdge.y));
            vec3 mineral=mix(vec3(.132,.142,.153),vec3(.325,.305,.264),
                      smoothstep(.033,.277,gritValue*.69+.25*blockEdge.z));
            mineral*=clamp(.44+2.03*flint+1.14*gritValue,.38,1.72);
            mineral*=.583+.473*up+.139*worn;
            float joint=1.-smoothstep(.092,.423,fracture.a);
            mineral*=mix(vec3(.87,.948,1.021),vec3(1.032,1.014,.953),smoothstep(.046,.187,gritValue));
            mineral*=1.-.145*joint;
            mineral=mix(mineral,vec3(.062,.076,.029)*(.46+3.66*flint),
              smoothstep(.21,.364,gritValue*.74+flint*.43+.109*darker)*lichens*.88);
            mineral*=1.-.37*lichens-.22*darker;
            // A slate nose and the shadow at the riser have different profiles.
            float lip=1.-smoothstep(.018,.074,blockEdge.y+.14*(flint-.16));
            float depthEdge=(1.-smoothstep(.073,.24,blockEdge.z))*(1.-up);
            mineral*=mix(vec3(.861,.951,1.009),vec3(.96,1.003,1.041),up);
            float speck=texture2D(granite,vec2(rubble.x+rubble.z*.39,rubble.y+rubble.z)*3.87).g;
            mineral*=1.+fine*(speck-.136)*1.148;
            mineral*=1.+up*lip*.16-.547*depthEdge;
            float rear=(1.-smoothstep(.04,.136,heel+gritValue*.071))*up;
            mineral*=1.-.223*rear;
            geoBump+=fracture.rgb*.076*(1.-worn);
            diffuseColor.rgb=mix(diffuseColor.rgb,mineral,.83);
            geoBump+=facetsSmall.rgb*mix(.18,.87,fine)*(1.-.38*worn);
          }
        `:`
          vec3 raw=diffuseColor.rgb;
          float high=smoothstep(30.,49.,geoP.y);
          // A broad set of tilted faces persists when the fine joints become sub-pixel.
          vec3 arch=vec3(geoP.x-.172*geoP.y-.066*geoP.z,geoP.y-.317*geoP.x+.184*geoP.z,geoP.z+.062*geoP.y);
          arch+=1.31*(worn.gbr-.113);
          vec4 spine=strataDetail(blocks,arch*vec3(.016,.010,.018)+vec3(.382,.123,.964),weights);
          float trough=1.-smoothstep(.122,.536,spine.a);
          float wall=1.-smoothstep(.26,.85,groundNormal.y);
          float bed=trough*(.43+.57*wall);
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
          // On the icy part of the main ridge, weathering replaces the very
          // pale baked snow colour. Preserve local crevices, patina and bands.
          vec3 stone=mix(raw,vec3(.056+.75*base)*mica,.49);
          float summit=smoothstep(28.,46.,geoP.y);
          float quartzBand=smoothstep(.21,.43,base);
          vec3 ironRock=mix(vec3(.127,.123,.109),vec3(.247,.239,.214),smoothstep(.24,.62,spine.a));
          stone=mix(stone,ironRock*mica,.83*quartzBand*smoothstep(22.,39.,geoP.y));
          stone*=1.+.26*summit*(1.-quartzBand);
          stone*=.974+.116*smoothstep(.16,.649,spine.a);
          stone*=mix(vec3(1.032,1.027,1.071),vec3(1.073,1.125,1.144),high);
          // Dark wet streaks in vertical channels and warmer, drier fractured edges.
          float streak=texture2D(erosion,vec2((arch.x+arch.z*.673)*.107,geoP.y*.014)+worn.rb*.073).g;
          float seep=wall*(1.-smoothstep(.041,.109,streak));
          stone*=.96+.20*smoothstep(.046,.165,streak)+.03*upness-.162*seep;
          stone*=mix(vec3(1.),vec3(.814,.923,1.04),seep);
          float iron=smoothstep(.118,.17,streak+.034*spine.r)*smoothstep(.42,.71,fracture.a);
          stone*=mix(vec3(1.),vec3(1.193,1.067,.93),iron*wall);
          float fissure=1.-smoothstep(.093,.444,fracture.a);
          float crack=(1.-.407*fissure)*(1.-.459*bed);
          crack*=clamp(.82+.448*fracture.a,.84,1.18);
          float chipped=clamp(1.+(chip.a-.615)*(.17+.24*fine),.53,1.37);
          stone*=crack*chipped*clamp(.764+1.73*luma,.67,1.46);
          float frost=cold*smoothstep(.29,.92,groundNormal.y+(chip.a-.6)*.67+1.42*(mineral-.113));
          ${kind==='summit'?`
          // Scuffed, wind-swept stone on the last flight. Snow remains in the
          // fine crevices and along the shaded side of the summit shelf.
          frost*=.07+.49*smoothstep(.61,.85,chip.a+.32*mineral);
          stone*=clamp(.544+2.02*crystal,.554,1.39);
          float joint=smoothstep(.49,.809,fracture.a+.48*(mineral-.134));
          stone=mix(stone,vec3(.167,.158,.141)*(.41+3.46*luma)*crack,.36*joint);
          float wornFloor=texture2D(granite,arch.xz*6.121+geoP.y*.944).g;
          stone*=1.+fine*(wornFloor-.16)*1.51;
          `:''}
          // Weathered veins and intermittent snow in protected hollows.
          float rind=smoothstep(.15,.58,.37*mineral+crystal+.18*chip.r+.24*fracture.a);
          frost*=.38+.62*rind;
          vec3 snow=vec3(.68,.744,.817)*clamp(.76+1.36*luma,.72,1.12)*(.76+.36*fracture.a);
          stone=mix(stone,snow,.224*frost*(1.-.38*bed));
          float pocket=clamp(.62+(.62-fracture.a)*1.33,0.,1.);
          float damp=max(1.-smoothstep(18.,40.,geoP.y),${kind==='summit'?'.7*smoothstep(.35,.82,pocket+.8*mineral)':'.13'});
          float moss=damp*smoothstep(.18,.8,groundNormal.y+.19*pocket)*smoothstep(.025,.215,mineral+.075*(1.-contact));
          vec3 mossTone=mix(vec3(.043,.075,.026),vec3(.208,.243,.102),smoothstep(.044,.228,mineral));
          stone=mix(stone,mossTone*chipped*crack*(.68+2.6*luma),moss*.62);
          // Thin ochre-green turf takes hold on shelves but breaks on steep
          // granite. In the lee of the tree line it follows the root shadow.
          float rim=1.-smoothstep(22.,35.,geoP.y);
          float bank=smoothstep(.17,.79,groundNormal.y+.31*(pocket-.35)+.62*(mineral-.13));
          float soilBand=clamp(.43+.39*sin(.293*geoP.x-.157*geoP.z+.4*geoP.y)
            +.21*cos(.175*geoP.z+.493*geoP.x)+.6*(1.-contact),0.,1.);
          vec3 turf=mix(vec3(.042,.070,.028),vec3(.169,.193,.073),
            smoothstep(.026,.197,mineral+.5*(luma-.127)));
          stone=mix(stone,turf*crack*chipped*(.63+2.43*luma),
              rim*bank*(.185+.62*soilBand)*smoothstep(1.3,5.,geoP.y));
          stone*=mix(vec3(1.),vec3(.924,.935,.986),
              smoothstep(2.,9.,geoP.y)*(1.-smoothstep(19.,38.,geoP.y)));
          float loam=(1.-smoothstep(1.7,4.9,geoP.y))*upness;
          vec3 soil=texture2D(erosion,geoP.xz*.56+geoP.y*.13).rgb;
          ${kind==='crag'||kind==='brook'?`
          // Cross the local joint at three different angles. A gentle warp
          // from the broader flakes keeps a regular repeat off the exposed slabs.
          vec3 matrixP=mix(geoP,graniteP,.556)+.038*(flecks.zxy-.12)+chip.yzx*.019;
          vec3 crystals=batholith(granite,matrixP*5.17+chip.gbr*.044,weights);
          float quartz=dot(crystals,vec3(.3,.53,.17));
          float edge=smoothstep(.66,.85,chip.a+(quartz-.16)*.56);
          stone*=mix(1.,clamp(.532+3.17*quartz,.45,1.51),grains)*vec3(1.073,.972,.939);
          stone+=grains*vec3(.049,.045,.043)*edge;
          float colony=smoothstep(.189,.296,soil.g+.132*chip.r+.02*(pocket-.43));
          stone=mix(stone,vec3(.12,.121,.083)*(.52+4.1*quartz),colony*.48);
          // Lichen follows grain on both the upright joint and broken flake.
          vec3 patina=matrixP*vec3(1.76,1.64,1.91)+crystals*.117;
          vec3 bloom=batholith(granite,patina,weights);
          float plate=.58*bloom.g+.42*mineral+.31*quartz;
          float colonies=smoothstep(.224,.269,plate)*grains*clamp(.62+.678*upness,0.,1.);
          float greyEdge=smoothstep(.012,.04,abs(.228-plate));
          vec3 lungwort=mix(vec3(.247,.27,.192),vec3(.132,.148,.075),greyEdge);
          stone=mix(stone,lungwort*(.58+4.75*quartz),colonies*.81);
          vec3 salt=batholith(granite,(matrixP-.16*geoP.yzx+.083*geoP.zxy)*18.31,weights);
          vec3 dust=batholith(granite,(matrixP+.21*geoP.yzx-.164*geoP.zxy)*39.13,weights);
          float sparks=smoothstep(.126,.294,dust.g+.17*salt.g);
          stone*=mix(1.,.796+.598*sparks,grains);
          stone+=vec3(.061,.059,.054)*grains*max(0.,2.*sparks-1.);
          vec4 cleavage=strataDetail(blocks,geoP*vec3(.864,.745,.789)+vec3(.2,.519,.117),weights);
          float thin=grains*(1.-smoothstep(.06,.417,cleavage.a));
          stone*=1.-.422*thin;
          chip.rgb+=grains*(cleavage.rgb+strataDetail(grit,geoP*9.35,weights).rgb*1.57);
          stone*=mix(1.,clamp(.586+3.14*salt.g,.61,1.47),grains);
          stone+=vec3(.057,.051,.048)*smoothstep(.24,.32,salt.g)*grains;
          ${material.pineShade?`
          // Moist earth under the collar fades to green crusts at the
          // stone edge. Keep the low sides and rocks behind the trunk dry.
          vec2 positionOnBank=(geoP.xz-vec2(10.15,35.36))/vec2(1.6,6.4);
          vec2 roots=texture2D(pineShade,positionOnBank).rg;
          float rootY=geoP.y-mix(1.096,1.62,step(38.54,geoP.z));
          float rockTop=upness*(1.-smoothstep(.218,.38,abs(rootY)));
          float crust=smoothstep(.12,.72,roots.g+.73*(quartz-.14)+.61*(chip.a-.54))*smoothstep(.01,.31,roots.g)*rockTop;
          float mossEdge=smoothstep(.043,.265,.68*soil.g+.86*quartz-.15*roots.r);
          vec3 earth=mix(vec3(.096,.057,.027),vec3(.121,.148,.032),mossEdge);
          stone=mix(stone,earth*(.29+3.73*salt.r+1.16*dust.g),crust*.83);
          // Iron stains run down the joints. Pale lichen stays along
          // the broken edge of the lower ledges.
          float run=geoP.z+.41*geoP.x-.19*geoP.y+.18*quartz+.174*fracture.g;
          float stain=smoothstep(.64,.97,.75*sin(run*13.1)+.42*cos(run*4.42)+1.18*mineral);
          stone*=mix(vec3(1.),vec3(1.392,.994,.791),stain*wall*smoothstep(.59,1.36,geoP.y));
          float patchEdge=.71*bloom.g+.42*quartz+.574*mineral+.19*salt.g+.044*chip.a;
          float patinaMask=smoothstep(.332,.357,patchEdge)*smoothstep(.148,.239,soil.g+.591*mineral)*grains;
          vec3 crustTone=mix(vec3(.324,.335,.279),vec3(.124,.149,.072),smoothstep(.356,.426,patchEdge));
          stone=mix(stone,crustTone*(.54+3.51*salt.g),patinaMask*.912);
          stone*=1.-.73*roots.r*rockTop;
          `:''}
          ${kind==='brook'?`
          // Retain damp moss on shallow steps where the bank meets the stream.
          float mossEdge=smoothstep(.27,.69,.47*chip.a+.25*soil.g+.51*mineral+.41*upness+.22*pocket-.23*luma);
          vec3 mossField=mix(vec3(.039,.077,.016),vec3(.175,.218,.062),smoothstep(.035,.26,quartz));
          float highShelf=smoothstep(.5,2.27,geoP.y);
          stone=mix(stone,mossField*(.54+3.*luma)*crack*chipped,mossEdge*(.78-.52*highShelf));
          `:''}
          `:`
          stone=mix(stone,soil*vec3(.78,1.32,1.08),.56*loam);
          `}
          ${kind==='summit'?`
          // The worn walk across each rough block catches dawn along its nose.
          // y is the depth below the tread, z is measured from the exposed lip.
          if(blockEdge.z>.24) {
            float depth=8.*blockEdge.y;
            float top=1.-smoothstep(.012,.046,depth);
            float edge=blockEdge.z-.5;
            float wear=(1.-smoothstep(.26,.546,abs(blockEdge.x)))*top;
            float glint=1.-smoothstep(.017,.056,edge+.073*(crystal-.16));
            float occlusion=smoothstep(.171,.269,edge+.048*(luma-.13));
            float joint=smoothstep(.081,.208,depth);
            float tone=clamp(.563+2.14*luma+1.38*crystal,.54,1.64);
            vec3 pathTone=mix(vec3(.173,.17,.167),vec3(.289,.276,.246),wear)*tone;
            stone=mix(stone,pathTone,.54*wear);
            stone*=.82+.31*top+.16*wear+.175*glint*top;
            stone*=1.-.451*occlusion*top-.437*joint;
          }
          `:''}
          // In a recessed joint the far wall blocks the low sun before it reaches the floor.
          float transmitted=1.;
          #if NUM_DIR_LIGHTS > 0
            float cavity=clamp(.68*fissure+.46*bed+.32*(1.-smoothstep(.13,.487,chip.a)),0.,1.);
            vec3 sunAxis=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
            float slope=dot(groundNormal,sunAxis);
            float shelter=max(0.,-dot(sunAxis,fracture.rgb+.56*spine.rgb));
            float horizon=smoothstep(.0,.32,slope)*(1.-smoothstep(.22,.91,slope));
            transmitted=1.-.84*cavity*horizon*clamp(.38+1.51*shelter,0.,1.);
          #endif
          diffuseColor.rgb=stone*mix(.46,1.,contact)*mix(1.,clamp(.87+crystal,.846,1.29),grains);
          vec3 geoBump=(fracture.rgb*.735+chip.rgb*(.181+.17*fine)+strataDetail(grit,dustQ,weights).rgb*(.17+.53*fine)+spine.rgb*(.466+.272*wall))*(1.-.61*frost);
        `}
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 granular=geoBump-dot(geoBump,groundNormal)*groundNormal;
        normal=normalize(normal+mat3(viewMatrix)*granular);
      `);
      if(!distant&&!trail)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        reflectedLight.directDiffuse*=transmitted;
        reflectedLight.directSpecular*=transmitted;
        ${material.pineShade?`
        // A low, cool return from the scree under the overhang. It dies
        // away in the joints and where direct sun already lights the face.
        float dayFill=.21;
        #if NUM_DIR_LIGHTS > 0
          dayFill=clamp(dot(directionalLights[0].color,vec3(.082,.14,.03)),.13,1.);
        #endif
        float gateShade=1.-smoothstep(.004,.111,dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.244,.65,.106)));
        float unsealed=clamp((1.-.56*fissure)*(1.-.47*bed)*chipped*(.72+.28*contact),.105,1.);
        float fleck=clamp(.12+.867*mineral+.67*luma+1.29*quartz+1.37*salt.r,.345,1.45);
        vec3 glancing=mix(vec3(.063,.078,.097),vec3(.142,.12,.089),smoothstep(-.496,.618,groundNormal.y+.31*mineral));
        float lee=.268+.485*smoothstep(.03,.77,-groundNormal.y)+.12*smoothstep(.61,1.71,geoP.y);
        reflectedLight.indirectDiffuse+=glancing*(lee*unsealed*gateShade*dayFill*fleck)*(.48+.52*wall)*(1.-.75*roots.r*rockTop);
        `:''}
        ${kind==='cliff'||kind==='brook'?`
        // Low rock facing the water receives light from the paving
        // and open sky. Keep deep joints cool beneath the overhangs.
        float bankLight=smoothstep(28.,37.,geoP.x)*(1.-smoothstep(55.,65.,geoP.x))*
          (1.-smoothstep(2.18,10.3,geoP.y))*(1.-smoothstep(51.,64.,abs(geoP.z-5.)));
        if(bankLight>.001){
          float unlit=1.-smoothstep(.005,.086,dot(reflectedLight.directDiffuse+.91*reflectedLight.indirectDiffuse,vec3(.26,.61,.13)));
          float opening=smoothstep(.17,.82,spine.a+.23*(chip.a-.53)+.36*(crystal-.132));
          float flake=clamp(.46+.83*luma+.81*mineral+.26*chip.a,.53,1.31);
          float ledge=smoothstep(-.33,.62,groundNormal.y+.17*fracture.y+.33*chip.g);
          float joint=clamp((1.-.73*bed)*(1.-.53*fissure)*chipped,.18,1.);
          vec3 bounce=mix(vec3(.062,.086,.112),vec3(.149,.114,.073),.61*ledge+.29*opening);
          float aperture=(.35+.65*opening)*(.52+.48*ledge)*(.35+.65*contact);
          float reveal=smoothstep(-.44,.61,groundNormal.x*(1.-2.*smoothstep(41.,49.,geoP.x))+.47*groundNormal.y);
          float greenMoss=smoothstep(.012,.072,diffuseColor.g-diffuseColor.b);
          vec3 stain=clamp(.59+1.64*diffuseColor.rgb,.59,1.05);
          stain*=mix(vec3(1.),vec3(.66,.78,.487),greenMoss);
          bounce*=stain*(.384+.59*reveal);
          float energy=.17;
          #if NUM_DIR_LIGHTS > 0
            energy=clamp(dot(directionalLights[0].color,vec3(.083,.133,.027)),.11,1.);
          #endif
          reflectedLight.indirectDiffuse+=energy*bounce*joint*bankLight*aperture*flake*(.031+.969*unlit);
        }
        `: ''}
        ${kind==='cliff'?`// Diffuse skylight reaches less of the floor in a deep joint.
        float blocked=wall*smoothstep(.07,.85,.68*bed+.38*fissure+.19*(1.-smoothstep(.19,.65,chip.a)));
        float openFace=wall*(1.-blocked)*smoothstep(.43,.77,spine.a);
        reflectedLight.indirectDiffuse*=1.-.34*blocked+.091*openFace;
        float cavityLight=smoothstep(.038,.815,hollow);
        reflectedLight.indirectDiffuse*=1.-.51*cavityLight+.159*smoothstep(.08,.75,-hollow);`:``}
      `);
      if(distant)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        float blocked=relief*side*(1.-smoothstep(.16,.56,fracture.a));
        reflectedLight.indirectDiffuse*=1.-.22*blocked*(1.-.65*mist);
      `).replace('#include <fog_fragment>',`
        #include <fog_fragment>
        #ifdef USE_FOG
        // The original terrain extends a full 259 metres from the river.
        // Keep its distant faces in the same blue air as the silhouette rings.
        float humid=smoothstep(71.,191.,range);
        float wash=smoothstep(81.,126.,range);
        float haze=clamp(.36+.43*trees+.34*recess-.115*relief,.46,1.34);
        haze*=1.-.22*forestFloor;
        vec3 lift=fogColor*mix(vec3(.109,.193,.291),vec3(.39,.556,.739),humid);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,lift*haze*(.71+.29*stand.r), (.54+.171*humid)*wash);
        #endif
      `);
    };
    return material;
  }
  // Cutting the low valley terraces exposes rock inside some of the original
  // meadow faces. Use the adjacent granite for the steep part of the cut.
  // The terrain has already been surveyed: retain every triangle and position.
  function bankCuts(model){
    let rock;
    const grass=[],walk=window.creekWalk;
    model.traverse(m=>{
      if(!m.isMesh||!m.geometry.index||!/^山麓.*连续地表/.test(m.name))return;
      if(m.material.userData.rockFace)rock=m.material;
      if(/草甸|青金/.test(m.material.name))grass.push(m);
    });
    if(!rock||!walk)return;
    const a=new T.Vector3(),u=a.clone(),v=a.clone();
    for(const m of grass){
      const src=m.geometry,p=src.attributes.position,ix=src.index.array;
      const meadow=/草甸/.test(m.material.name);
      const keep=[],cuts=[],old=[],map=new Map();
      for(let i=0;i<ix.length;i+=3){
        a.fromBufferAttribute(p,ix[i]).applyMatrix4(m.matrixWorld);
        if(a.y<8&&a.z>walk.start-6&&a.z<walk.end+6){
          u.fromBufferAttribute(p,ix[i+1]).applyMatrix4(m.matrixWorld).sub(a);
          v.fromBufferAttribute(p,ix[i+2]).applyMatrix4(m.matrixWorld).sub(a);
          const x=a.x+(u.x+v.x)/3,z=a.z+(u.z+v.z)/3;
          const grade=Math.abs(u.cross(v).normalize().y);
          const q=meadow&&grade<.535&&walk.locate(x,z);
          if(q&&q.d>-.84&&q.d<5.6||grade<.65&&walk.atLink(x,z,1.12)){
            for(let j=i;j<i+3;j++){
              const id=ix[j];
              if(!map.has(id)){map.set(id,old.length);old.push(id);}
              cuts.push(map.get(id));
            }
            continue;
          }
        }
        keep.push(ix[i],ix[i+1],ix[i+2]);
      }
      if(!cuts.length)continue;
      const g=new T.BufferGeometry();
      for(const [key,attr] of Object.entries(src.attributes)){
        const buf=new attr.array.constructor(old.length*attr.itemSize);
        const dst=new T.BufferAttribute(buf,attr.itemSize,attr.normalized);
        for(let j=0;j<old.length;j++)dst.copyAt(j,attr,old[j]);
        g.setAttribute(key,dst);
      }
      g.setIndex(cuts);g.computeBoundingBox();g.computeBoundingSphere();
      const bank=m.clone(false);
      bank.name='山麓 · 陡岸石壁';
      bank.geometry=g;bank.material=rock;
      src.setIndex(keep);
      m.parent.add(bank);
    }
  }
  // Estimate how much sky the surrounding rock blocks, once per model.
  // Deposit triangle area into a coarse lattice. Gathering from the same
  // eight neighbours keeps the tone continuous across UV seams and meshes.
  function bakeShelter(model){
    bankCuts(model);
    const slabs=[],bed=[], step=2.86,cols=58,row=cols*cols;
    const field=new Float32Array(row*29*4);
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
    model.traverse(m=>{
      if(!m.isMesh || !m.geometry.index || m.isInstancedMesh)return;
      const actual=m.material.userData.rockFace;
      if(!actual && !(/^山麓/.test(m.name)&&/草甸/.test(m.material.name)))return;
      if(actual)slabs.push(m);
      // Thin flakes inherit the bed's shade, but cannot close a valley.
      if(m.name!=='山壁 · 错层岩片')bed.push(m);
    });
    function transfer(x,y,z,area,normal){
      const u=x/step+29,v=z/step+29,w=y/step+5;
      const i=Math.floor(u),j=Math.floor(v),k=Math.floor(w);
      if(i<0||j<0||k<0||i>=cols-1||j>=cols-1||k>=28)return 0;
      const fx=u-i,fy=w-k,fz=v-j,first=i+cols*j+row*k;
      let m=0,sx=0,sy=0,sz=0;
      for(let h=0;h<8;h++){
        const id=(first+(h&1)+((h&2)?cols:0)+((h&4)?row:0))*4;
        const weight=((h&1)?fx:1-fx)*((h&2)?fz:1-fz)*((h&4)?fy:1-fy);
        if(area>0){
          const size=area*weight;
          field[id]+=size;field[id+1]+=x*size;field[id+2]+=y*size;field[id+3]+=z*size;
        }else{
          m+=weight*field[id];sx+=weight*field[id+1];sy+=weight*field[id+2];sz+=weight*field[id+3];
        }
      }
      if(area>0||m<.02)return 0;
      const side=normal.x*(sx-x*m)+normal.y*(sy-y*m)+normal.z*(sz-z*m);
      return Math.max(-1,Math.min(1,side*3.7/((m+1.17)*step)));
    }
    for(const o of bed){
      const {index,attributes:{position:p}}=o.geometry;
      const sample=(v,i)=>v.fromBufferAttribute(p,index.getX(i)).applyMatrix4(o.matrixWorld);
      for(let j=0;j<index.count;j+=3){
        sample(a,j);sample(b,j+1);sample(c,j+2);
        const x=(a.x+b.x+c.x)/3,y=(a.y+b.y+c.y)/3,z=(a.z+b.z+c.z)/3;
        const area=b.sub(a).cross(c.sub(a)).length()*.5;
        if(area>.0001)transfer(x,y,z,Math.min(1.6,area),null);
      }
    }
    for(const o of slabs){
      const g=o.geometry,{position,normal}=g.attributes;
      const pocket=new Int8Array(position.count);
      for(let i=0;i<position.count;i++){
        a.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);
        n.fromBufferAttribute(normal,i).transformDirection(o.matrixWorld);
        pocket[i]=Math.round(127*transfer(a.x,a.y,a.z,0,n));
      }
      g.setAttribute('shelter',new T.BufferAttribute(pocket,1,true));
    }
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
      const top=rand()*.53-.316, slant=.11+rand()*.22;
      for(const[vx,vy] of outline) {
        const x=vx*(.77+rand()*.37),y=vy*(.83+rand()*.31);
        for(let i=0;i<3;i++){
          const bevel=[.87,1,.74+.18*rand()][i];
          const u=shift*(i?1:.23)+w*(x*bevel+y*dip),v=rise*(i?1:.23)+h*y*bevel;
          const d=depth*([-2.33,.22,.91][i]+top*x+slant*y+.12*(rand()-.5));
          positions.push(p.x+u*side.x+v*up.x+d*n.x,p.y+u*side.y+v*up.y+d*n.y,p.z+u*side.z+v*up.z+d*n.z);
          const ao=[.23,.57,1.17][i]*(.91+.08*y+.18*rand());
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
        const size=.42+Math.pow(rand(),1.34)*1.30;
        const w=size*(.23+.32*rand()), d=Math.min(.431,w*(.37+.51*rand()));
        const dip=(rand()-.5)*.24+.113*region;
        const albedo=palette[Math.floor(rand()*palette.length)];
        solid(w,size,d,0,0,dip,albedo);
        const count=rand()<.51?1:0;
        for(let i=0;i<count;i++){
          const t=.42+rand()*.4;
          solid(w*t,size*t*(.75+.51*rand()),d*t,(rand()>.5?-1:1)*w*(.45+rand()*.32),size*(rand()-.5)*.92,dip*.85,albedo);
        }
      }
    });
    if(!positions.length){bakeShelter(model);return;}
    const g=new BufferGeometry();
    g.setAttribute('position',new BufferAttribute(new Float32Array(positions),3));
    g.setAttribute('color',new BufferAttribute(new Float32Array(colors),3));
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
    const mat=shadeMaterial(new MeshStandardMaterial({roughness:.92,vertexColors:true}),'cliff');
    const plates=new Mesh(g,mat);
    plates.name='山壁 · 错层岩片';
    plates.castShadow=plates.receiveShadow=true;
    model.add(plates);
    peakRibs(model,mat,palette[5]);
    bakeShelter(model);
    return positions.length/72;
  }
  // Keep this continuous mesh separate. partitionPeak decimates each 44-face
  // flake to its own hull at a distance, which cannot represent a complete rib.
  function peakRibs(model,material,albedo) {
    const positions=[],colors=[],indices=[];
    // Each rib follows a line of surveyed [x,y,z,halfWidth] points from toe to
    // crest. The angle turns its notched cross-section outwards from the mountain.
    // The same world coordinates stay clear of the path and summit platforms.
    function rib(angle,sections) {
      const rad=angle*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
      const outline=[
        [-.71,1.77],[-1,.81],[-.92,.45],[-.72,.36],[-.61,.39],[-.59,.17],[-.5,.06],
        [-.27,.08],[-.21,.18],[-.17,.44],[-.09,.13],[.11,-.05],[.39,-.02],[.52,.23],
        [.57,.59],[.68,.24],[.77,.23],[.92,.46],[.99,.85],[.82,1.56],[.14,1.99]
      ];
      const start=positions.length/3,count=outline.length;
      // A close pair of sections creates a transverse break in a long face.
      const rings=[];
      sections.forEach((top,i)=>{
        const toe=sections[i-1];
        if(i && top[1]-toe[1]>2.1){
          const split=.52+.16*Math.cos(angle+i*1.6);
          for(const f of [split-.065,split+.065])rings.push(top.map((v,k)=>toe[k]+f*(v-toe[k])));
        }
        rings.push(top);
      });
      rings.forEach(([x,y,z,w],i)=>{
        outline.forEach(([u,v],j)=>{
          const k=start+i*count+j, next=start+i*count+(j+1)%count;
          const offset=w*(u+.034*Math.sin(i*3.05+j*1.37+angle)+.067*Math.sin(i*.63+j*.58+angle));
          const seam=.249*Math.sin(i*.92+j*.57+angle);
          const inset=w*(v+.072*Math.sin(i*1.83+j*2.5-angle)+seam*(1-.78*v));
          const lift=w*(.26*Math.sin(j*.41+angle)+.054*Math.cos(i*2+j*3));
          positions.push(x+offset*c-inset*s,y+lift,z-offset*s-inset*c);
          const ao=(1.29+.21*Math.cos(3.1*j+angle)+.16*Math.sin(i*1.27+j))*Math.max(.24,1-.81*v-.36*seam);
          colors.push(albedo.r*ao,albedo.g*ao,albedo.b*ao);
          if(i)indices.push(k-count,next-count,k,next-count,next,k);
          // Close both ends where the ridge tapers back into the host rock.
          const first=k-j;
          if(j>0 && j<count-1) {
            if(!i)indices.push(first,next,k);
            if(i===rings.length-1)indices.push(first,k,next);
          }
        });
      });
    }
    rib(-23,[
      [-8.51,29.65,9.7,1.62],[-8.25,32.1,12.18,2.29],[-7.07,34.3,12.86,2.45],[-5.39,38.76,11.86,2.58],
      [-5.65,39.48,11.28,2.31],[-4.64,42.85,9.3,2.08],[-3.96,44.81,7.72,1.68],[-3.42,45.59,6.35,1.28],
      [-3.1,45.98,4.66,0.73]
    ]);
    rib(-11,[
      [-12.63,31.32,8.82,1.68],[-12.71,34.42,10.73,2.36],[-11.8,36.56,10.92,2.09],[-10.92,38.93,9.41,2.41],
      [-10.64,41.56,9.27,1.78],[-9.67,43.24,8.22,1.46],[-8.5,44.42,6.49,0.84]
    ]);
    rib(18,[
      [5.63,30,8.29,1.39],[5.32,34.8,9.71,2.06],[4.8,37.5,9.26,2.28],[3.12,40.59,7.85,2.41],
      [3.35,43.27,6.27,1.95],[2.84,45.41,5.73,1.64],[2.53,46.27,5.07,1.36],[2.14,48.45,3.48,1.39],
      [1.43,49.78,2.51,0.83],[0.93,50.14,1.85,0.46]
    ]);
    rib(-50,[
      [-14.75,29.24,5.39,1.97],[-15.1,32.3,6.14,2.9],[-13.94,36.42,6.33,3.15],[-12.58,39.88,5.47,2.93],
      [-11.25,40.66,4.75,2.69],[-9.63,44.2,4.48,2.47],[-7.76,47.24,3.83,2.19],[-6.15,49.55,2.86,1.5],
      [-5.4,50.95,2.35,1.09],[-4.8,51.9,1.5,0.48]
    ]);
    rib(61,[
      [7.01,36.38,5.54,1.59],[9.87,39.98,5.47,2.13],[9.57,41.05,4.55,2.18],[9.3,43.06,4.2,1.94],
      [8.16,44.28,3.54,1.82],[6.57,46.29,2.23,1.68],[4.78,49.31,1.07,1.42],[4.1,49.75,0.65,0.7]
    ]);
    rib(-93,[
      [-14.72,28.12,-2.97,1.72],[-14.21,31.97,-2.98,2.56],[-13.42,35.25,-2.18,2.75],[-12.84,38.18,-0.69,2.69],
      [-11.48,40.48,0.58,2.37],[-10.8,44.04,0.86,2.42],[-9.7,45.91,0.23,2.21],[-7.91,48.63,-0.16,1.54],
      [-6.2,49.58,0.15,0.79]
    ]);
    rib(142,[
      [7.49,37.92,-3.07,1.03],[7.72,40.66,-5.21,2.14],[6.81,42.73,-5.51,2.07],[6.09,43.53,-5.54,1.84],
      [5.53,45.84,-5.83,2.05],[4.35,48,-4.55,1.8],[3.32,49.62,-3.35,1.49],[2.53,50.65,-2,0.65]
    ]);
    rib(-153,[
      [-6.12,45.61,-1.1,1.27],[-5.56,47.17,-3.42,1.89],[-4.78,49.05,-4.04,1.97],[-4.56,50.25,-3.02,1.59],
      [-4.76,50.64,-0.63,0.83],[-4.33,51.03,0.25,0.47]
    ]);
    rib(-32,[
      [-9.18,39.86,6.08,1.53],[-8.69,42.32,7.62,1.84],[-7.91,44.86,6.94,1.83],[-7.56,46.84,6.12,1.77],
      [-6.92,48.34,5.19,1.54],[-6.15,50.32,4.46,1.22],[-5.29,51.58,3.57,0.97],[-4.32,52.04,2.61,0.42]
    ]);
    rib(5,[
      [0.94,30.92,8.43,1.5],[1.56,33.46,10.46,1.84],[1.33,35.15,10,1.67],[1.05,36.43,9.25,1.18],
      [0.65,38.4,8.46,1.26],[0.76,40.27,7.48,1.16],[1.7,41.42,5.01,0.71]
    ]);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(positions),3));
    g.setAttribute('color',new T.BufferAttribute(new Float32Array(colors),3));
    g.setIndex(indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const mesh=new T.Mesh(g,material);
    mesh.name='山壁 · 峰脊';
    mesh.castShadow=mesh.receiveShadow=true;
    model.add(mesh);
  }
  // Cross-cut granite. The long axis and common rake follow the fault,
  // while each broken corner and crown are unique to the individual block.
  function outcrop(parent,name,seed,kind='crag') {
    const points=[],shades=[],directions=[],c=new T.Color(),{cos,sin}=Math;
    // Each stone owns a contiguous triangle range. Use the chipped
    // corners, not the nominal dimensions, to include bevels and skew.
    const pieces=[];
    const bank=name.startsWith('山坳'), neighbours=[], samples=[], corners=[];
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const point=(x,y,z)=>new T.Vector3(x,y,z);
    function face(a,b,d,tone,lift,interpolate){
      const ab=b.clone().sub(a),ac=d.clone().sub(a),normal=ab.cross(ac).normalize();
      c.setHex(tone);
      for(const p of [a,b,d]){
        points.push(p.x,p.y,p.z);
        if(bank)corners.push(p);
        const k=lift*p.light;
        shades.push(c.r*k,c.g*k,c.b*k);
        const n=normal.clone().lerp(p.n,interpolate).normalize();
        directions.push(n.x,n.y,n.z);
      }
    }
    function block(x,y,z,w,h,d,yaw,tip,tilt,skew=0,tone=0x91887c,round=.18){
      const box={first:points.length,last:0,x0:Infinity,x1:-Infinity,
        y0:Infinity,y1:-Infinity,z0:Infinity,z1:-Infinity};
      const cut=.25+rand()*.24;
      if(bank)neighbours.push({x,y,z,w,h,d,co:cos(yaw),si:sin(yaw),skew,from:samples.length});
      const outline=[[-1,-1+cut],[-.89,-1+cut*.51],[-.52,-1],[.47,-.97],[1-cut*.27,-.71],[1,-.18],[.94,.66],[.39,1],[-.67,.88],[-1,.42]];
      const V=(u,v,t,jitter=rand())=>{
        const i=u*w+skew*h*v,j=(v+.24*t*tilt-.26*tip*u)*h,k=t*d;
        const p=point(x+i*cos(yaw)+k*sin(yaw),y+j,z-i*sin(yaw)+k*cos(yaw));
        p.n=point(u*cos(yaw)+t*sin(yaw),v*1.41,t*cos(yaw)-u*sin(yaw)).normalize();
        p.light=.67+.206*v+.074*jitter;
        box.x0=Math.min(box.x0,p.x);box.x1=Math.max(box.x1,p.x);
        box.y0=Math.min(box.y0,p.y);box.y1=Math.max(box.y1,p.y);
        box.z0=Math.min(box.z0,p.z);box.z1=Math.max(box.z1,p.z);
        if(bank)samples.push(p);
        return p;
      };
      const top=V(.098,1.04+rand()*.11,-.027),toe=V(-.07,-1.164,.173);
      const cutFace=bank && h>.531 && cos(x*13+z*8)>-.356;
      const rim=outline.map(([u,t])=>{
        u*=.82+.31*rand();t*=.84+.32*rand();
        const shift=rand()*.33,lean=rand()*.27-.11;
        const foot=V(u*.76,-.96+rand()*.18,t*.69),heel=-.48+rand()*.27;
        const section=[foot,V(u+lean,heel,t*.97),
          V(u,.61-shift*.78,t),V(u*(.64+shift*.81),.88+rand()*.13,t*(.67+shift*.61))];
        if(cutFace){
          // An uneven bedding plane cuts across the spurs, leaving a narrow shelf.
          const split=Math.max(heel+.11,.095*sin(z*3.6+x*5.72)+.083*u-.064*t+.088*lean);
          const inset=.034+.039*cos(13*x+19*z+11*lean);
          const row=[];
          for(const [f,s,gain] of [[-.074,.971+inset,1.042],[0,.936-inset,.71],[.075,1.004,.961]]){
            // Keep the random sequence of all later stones unchanged.
            const v=V((u+lean*.45)*s,split+f,t*s,shift);
            v.light*=gain;row.push(v);
          }
          section.splice(2,0,...row);
        }
        return section;
      });
      for(let i=0;i<rim.length;i++){
        const a=rim[i],b=rim[(i+1)%rim.length];
        for(let j=0;j+1<a.length;j++){
          const lift=j<3?.964+rand()*.12:1;
          face(a[j],a[j+1],b[j+1],tone,lift,round);
          face(a[j],b[j+1],b[j],tone,lift,round);
        }
        face(a[a.length-1],top,b[b.length-1],tone,1.18,round);
        face(b[0],toe,a[0],tone,.77,round);
      }
      box.last=points.length;
      pieces.push(box);
    }
    function build(){
      if(!points.length)return;
      // Bake contact beneath overhangs once, before handing off the immutable vertex buffer.
      for(let b=0;b<neighbours.length;b++){
        const s=neighbours[b], nearby=[];
        for(const k of neighbours){
          if(k===s||k.h<s.h*.087)continue;
          const reach=1.71*(Math.max(s.w,s.d)+Math.max(k.w,k.d));
          if(Math.abs(k.x-s.x)<reach&&Math.abs(k.z-s.z)<reach&&Math.abs(k.y-s.y)<1.66*(k.h+s.h))nearby.push(k);
        }
        for(let i=s.from,end=neighbours[b+1]?.from??samples.length;i<end;i++){
          const p=samples[i];
          let shadow=0;
          for(const k of nearby){
            const ry=(p.y-k.y)/k.h;
            if(ry>1.225||ry<-1.364)continue;
            const dx=p.x-k.x,dz=p.z-k.z;
            const rx=(k.co*dx-k.si*dz-k.skew*ry*k.h)/k.w,rz=(k.si*dx+k.co*dz)/k.d;
            const overlap=1.43-Math.max(Math.abs(ry),Math.sqrt(rx*rx+rz*rz));
            shadow=Math.max(shadow,overlap*Math.max(.19,.82-.53*ry));
          }
          p.exposure=1.-Math.min(.379,.415*shadow);
        }
      }
      for(let i=0;i<corners.length;i++){
        const j=i*3, light=corners[i].exposure;
        shades[j]*=light;shades[j+1]*=light;shades[j+2]*=light;
      }
      const geo=new T.BufferGeometry();
      for(const [attr,a] of [['position',points],['normal',directions],['color',shades]])
        geo.setAttribute(attr,new T.BufferAttribute(Float32Array.from(a),3));
      geo.computeBoundingSphere();geo.computeBoundingBox();
      const m=finish(new T.MeshStandardMaterial({roughness:.96,vertexColors:true,side:T.DoubleSide}),kind);
      const mesh=new T.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=true;
      mesh.name=name;parent.add(mesh);
      return mesh;
    }
    // Intersect the chipped triangles directly so a root growing on a
    // new ledge follows its bevels. Side shoots use the front projection.
    function onRock(x,v,front=false){
      const b=front?1:2,h=front?2:1,pad=1e-7;
      let z=-Infinity;
      for(const box of pieces){
        if(x<box.x0-pad||x>box.x1+pad)continue;
        if(front?v<box.y0-pad||v>box.y1+pad:v<box.z0-pad||v>box.z1+pad)continue;
        for(let j=box.first;j<box.last;j+=9){
          const dx=x-points[j],dv=v-points[j+b];
          const bx=points[j+3]-points[j],by=points[j+3+b]-points[j+b];
          const cx=points[j+6]-points[j],cy=points[j+6+b]-points[j+b];
          const det=bx*cy-cx*by;
          if(Math.abs(det)<1e-8)continue;
          const a=(dx*cy-dv*cx)/det,c=(bx*dv-by*dx)/det;
          if(a<0||c<0||a+c>1)continue;
          z=Math.max(z,points[j+h]*(1-a-c)+a*points[j+3+h]+c*points[j+6+h]);
        }
      }
      return z;
    }
    return {block,build,onRock};
  }
  return {finish,flakeBeds,valley,outcrop};
};
