// A small timber bivouac on the east shoulder, above the last bend in the trail.
window.createSummitCamp = function createSummitCamp({model, THREE, maps={}, ground,forest}) {
  const camp = new THREE.Group();
  camp.name = '山顶营地';
  camp.position.set(2.05, 51.98, -.55);
  // Target, bearing, elevation, picture height and camera distance, in metres.
  camp.userData.view = [1.11,52.52,-.185,.486,.135,4.52,6.25];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const {sin,cos,PI} = Math, TAU=PI*2;
  let seed=73451;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const range=(a,b)=>a+(b-a)*random();
  const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));

  // Group by finish. The three small repeating maps are produced in memory,
  // independently of camera position, so the threads stay on the fabric.
  const batchData=()=>({vertices:[],colors:[],uv:[]});
  const timber=batchData(), lights=batchData(), cloth=batchData(), metal=batchData();
  const rock=batchData(), alpine=batchData(), needles=batchData(), hardwood=batchData();
  let finish=timber;
  const paint = new THREE.Color();
  const wood = 0x875739, bark = 0x57382d, brass = 0xe9a246;
  const gold = 0xffbd51, navy = 0x17324b, rope = 0xf6d897;
  const vector = (x, y, z) => new THREE.Vector3(x, y, z);
  function pattern(fabric) {
    if(!THREE.CanvasTexture)return null;
    const image=document.createElement('canvas');
    image.width=image.height=512;
    const ctx=image.getContext('2d'), data=ctx.createImageData(512,512);
    for(let y=0,k=0;y<512;y++){
      const ring=10*sin(y*TAU/512)+5*cos(y*TAU/256)+1.3*cos(y*TAU/128);
      for(let x=0;x<512;x++,k+=4){
        const grain=x+ring*(.37+.26*cos(x*TAU/512)+.17*sin(x*TAU/128));
        const val=fabric
          ? 231+11*cos(x*PI/2)+9*sin(y*PI/2)+range(-13,13)
          : 209+17*cos(grain*TAU/32)+9*sin(grain*TAU/16)+12*sin(grain*TAU/8)
              +9*cos(grain*TAU/4)-24*Math.pow(.5+.5*cos(grain*TAU/13.47368421),12)+range(-21,21);
        data.data[k]=data.data[k+1]=data.data[k+2]=val;
        data.data[k+3]=255;
      }
    }
    ctx.putImageData(data,0,0);
    const map=new THREE.CanvasTexture(image);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.anisotropy=4;
    return map;
  }

  function face(color, a, b, c, d) {
    const batch = color === null ? lights : color===brass ? metal : finish;
    paint.set(color ?? 0xffe4a2);
    const points = d ? [a, b, c, a, c, d] : [a, b, c];
    const n=b.clone().sub(a).cross(c.clone().sub(a));
    const top=Math.abs(n.y)>Math.max(Math.abs(n.x),Math.abs(n.z));
    const end=Math.abs(n.x)>Math.abs(n.z);
    for (const p of points) {
      batch.vertices.push(p.x, p.y, p.z);
      batch.colors.push(paint.r, paint.g, paint.b);
      if (batch===cloth) batch.uv.push(p.z*.94+p.x*.8,p.y+p.x*.27);
      else if(batch===rock) batch.uv.push((end&&!top?p.z:p.x)*.58,(top?p.z:p.y)*.51);
      else if(batch===hardwood) batch.uv.push(p.x*1.8+p.z*1.45,p.y*1.17);
      else if(batch===timber) batch.uv.push((end&&!top?p.z:p.x)*1.22,(top?p.z:p.y)*.47);
    }
  }

  function box(color, x, y, z, w, h, depth) {
    const corners = [];
    for (const dz of [-1, 1]) {
      for (const [dx, dy] of [[-1,-1], [1,-1], [1,1], [-1,1]]) {
        corners.push(vector(x + dx*w/2, y + dy*h/2, z + dz*depth/2));
      }
    }
    face(color, corners[3], corners[2], corners[1], corners[0]);
    face(color, corners[4], corners[5], corners[6], corners[7]);
    for (let i = 0; i < 4; i++) {
      const j = (i+1)%4;
      face(color, corners[i], corners[j], corners[j+4], corners[i+4]);
    }
  }

  function rod(color, a, b, radius, endRadius = radius, sides = 6) {
    const axis = b.clone().sub(a).normalize();
    const u = vector(0, 1, 0);
    if (Math.abs(axis.y) > .95) u.set(1, 0, 0);
    u.cross(axis).normalize();
    const v = axis.clone().cross(u);
    let lastA, lastB;
    for (let i = 0; i <= sides; i++) {
      const angle = i*2*Math.PI/sides;
      const dir = u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v, Math.sin(angle));
      const nextA = a.clone().addScaledVector(dir, radius);
      const nextB = b.clone().addScaledVector(dir, endRadius);
      if (i) {
        face(color, lastA, nextA, nextB, lastB);
        face(color, a, nextA, lastA);
        face(color, b, lastB, nextB);
      }
      lastA = nextA;
      lastB = nextB;
    }
  }

  // The snow ridges and the ground height grid differ here. Seat the posts in
  // the actual rock mesh with 20 cm of overlap, including the lower front rim.
  const rockHeights = [[49.75,51.52,49.95], [49.77,50.59,50.24], [49.28,50.26,49.57]];
  for (const [row, z] of [-1.12, 0, 1.12].entries()) {
    for (const [column, x] of [-1.58, 0, 1.58].entries()) {
      const bottom = rockHeights[row][column] - .2 - camp.position.y;
      box(bark, x, bottom/2 - .04, z, .13, -bottom - .08, .13);
      if (column !== 1) {
        rod(wood, vector(x,-.95,z), vector(.47*x,-.15,z), .071, .071, 4);
        box(navy, x,-.34,z, .146,.066,.146);
        rod(brass,vector(x,-.34,z+.065),vector(x,-.34,z+.078),.018);
        if(z!==0) rod(bark,vector(x,-.94,z),vector(x,-.168,.39*z),.068,.068,4);
      }
    }
    box(wood, 0,-.159,z, 3.46,.16,.16);
  }
  for (const x of [-1.58, 0, 1.58]) box(bark, x,-.203,0, .13,.16,2.52);
  const boards = [0xb57e52, 0x9e6745, 0xc48b5b, 0xb3794f, 0xaf734c];
  for (let i = 0; i < 17; i++) {
    const x = (i-8)*.204;
    box(boards[i%boards.length], x,-.04,0, .198,.08,2.5);
    for (const z of [-1.12,0,1.12]) rod(brass, vector(x,0,z), vector(x,.005,z), .011);
  }

  // The flysheet sags along the ridge and bows between the two end hoops.
  finish=cloth;
  const center = -.28;
  const front = .62, back = -1.04;
  function canvas(side, t, z) {
    const sag = Math.sin(Math.PI*(z-back)/(front-back));
    const arc = Math.sin(t*Math.PI);
    const crease=arc*sag*(.012*sin(z*16+t*8)+.006*sin(z*27-t*4));
    return vector(center + side*(1.05*t + .074*arc+crease), 1.55 - 1.47*t + .055*arc - .072*sag*(1-t)+crease*.8, z);
  }
  const hems = [0,.055,.125,.19,.27,.37,.48,.59,.68,.78,.86,.91,.935,.956,1];
  const fabric = [gold,0x315f94,0x336297,0x346397,0x326297,0x336399,0x326398,0x315f93,0x305d8e,0x2e5b8c,0x285583,0xffba41,0x285583,navy];
  for (const side of [-1,1]) {
    const p = (t,z) => canvas(side,t,z);
    for (let i = 1; i < hems.length; i++) {
      const lo = hems[i-1], hi = hems[i];
      for (let j = 0; j < 22; j++) {
        const a = back + (front-back)*j/22;
        const b = back + (front-back)*(j+1)/22;
        face(fabric[i-1], p(lo,a), p(hi,a), p(hi,b), p(lo,b));
      }
      for (const z of [front,back]) rod(rope, p(lo,z), p(hi,z), .018);
      face(0x214568, p(lo,back), p(hi,back), vector(center,.07,back));
      if (hi>.63) face(0x21517d,p(lo,front),p(hi,front),vector(center+side*.64,.07,front));
    }
    for (const t of [.125,.86]) for(let j=0;j<22;j++) {
      const seam=z=>p(t,z).add(vector(side*.003,.003,0));
      rod(navy,seam(back+(front-back)*j/22),seam(back+(front-back)*(j+1)/22),.0038,.0038,4);
    }
    // A pleated curtain runs continuously from the ridge to the tied hem.
    function drape(u,v) {
      const pinch=Math.abs(v-.739);
      const x=v<.739?.67*v/.739:.67-.195*(v-.739)/.261;
      const width=Math.min((.05+pinch*1.025)*Math.min(1,v*1.8),1.05*v+.067*sin(v*PI)-x);
      const fold=.029*cos(u*TAU*3+.35*v)*Math.min(1,pinch*4);
      return vector(center+side*(x+width*u),1.55-1.465*v,
                    front+.028+.062*sin(v*PI)+fold);
    }
    for(let i=0;i<18;i++)for(let j=0;j<18;j++) {
      const u=i/18,v=j/18;
      face(i===0?0xee992c:gold,drape(u,v),drape(u+1/18,v),drape(u+1/18,v+1/18),drape(u,v+1/18));
    }
    const tie=drape(.5,.739);
    box(navy,tie.x,tie.y,tie.z,.109,.064,.093);
    box(brass,tie.x,tie.y,tie.z+.052,.04,.037,.019);
    rod(wood, p(1,front), p(1,back), .028);
    for (const z of [back+.08, front-.08]) {
      const stake = vector(center + side*1.32,.041,z+.13);
      rod(rope, p(.55,z), stake, .009);
      rod(navy, stake.clone().setY(.001), stake.clone().setY(.108), .021);
    }
  }

  // Sew a small sunrise and twin summits onto the right fly panel.
  const badgeCenter = canvas(1,.48,-.21);
  const slope = canvas(1,.37,-.21).sub(canvas(1,.59,-.21)).normalize();
  const outward = vector(slope.y,-slope.x,0);
  function patch(x,y,depth) {
    const point = badgeCenter.clone().addScaledVector(slope,y).addScaledVector(outward,depth);
    point.z -= x;
    return point;
  }
  rod(gold, patch(0,0,-.013),patch(0,0,.036),.19,.19,42);
  rod(0xf6e8c0, patch(0,0,.036),patch(0,0,.039),.171,.171,42);
  rod(0xe6872e, patch(.061,.064,.039),patch(.061,.064,.042),.047,.047,24);
  face(navy, patch(-.13,-.07,.044), patch(-.04,.096,.044), patch(.063,-.07,.044));
  face(0x337299, patch(-.029,-.07,.047), patch(.066,.03,.047), patch(.13,-.07,.047));
  box(navy, center,.044,-.21,2.12,.086,1.68);
  box(0xce6e33, center,.103,-.22,1.09,.04,1.39);
  rod(0xf5d08c, vector(center-.38,.219,-.73), vector(center+.38,.219,-.73), .11,.11,18);
  // Baffled quilt and piping; the gussets tuck beneath the next roll.
  for(let j=0;j<8;j++) {
    const z=.407-j*.134;
    const pillow=(u,v)=>{
      const a=(u-.5)*2;
      return vector(center+.517*a,.13+(.055+.093*sin(v*PI))*(1-Math.pow(a,8)),z-.134*v);
    };
    for(let i=0;i<12;i++)for(let k=0;k<6;k++) {
      const u=i/12,v=k/6;
      face(0xde7332,pillow(u,v),pillow(u+1/12,v),pillow(u+1/12,v+1/6),pillow(u,v+1/6));
    }
    for(let i=0;i<12;i++)rod(0xc25d29,pillow(i/12,0),pillow((i+1)/12,0),.005,.005,4);
  }
  box(0xd7a569, center,.013,.925,1.05,.026,.53);
  for (const x of [center-.43,center-.38,center+.38,center+.43]) box(0x2c6786,x,.028,.925,.026,.004,.53);
  for(let i=0;i<41;i++) {
    const x=center+(i-20)*.025;
    rod(0xe6cb98,vector(x,.014,1.18),vector(x+.005,.008,1.22+random()*.02),.004,.002,4);
  }

  // The low rope rails run along the exposed edges behind the lanterns.
  finish=timber;
  for (const x of [-1.61,1.61]) {
    box(wood,x,.912,-1.12,.062,1.824,.062);
    box(brass,x,1.827,-1.12,.071,.06,.071);
    for (const z of [-.28,.51]) {
      box(wood,x,.316,z,.06,.632,.06);
      box(brass,x,.635,z,.071,.047,.071);
      for (const h of [.315,.57]) {
        const end=z<0?-1.12:-.28, at=t=>vector(x,h-.081*sin(PI*t),z+(end-z)*t);
        for(let step=0;step<7;step++)rod(rope,at(step/7),at((step+1)/7),.013);
      }
    }
  }
  const line = t => vector(-1.61+3.22*t,1.79-.173*Math.sin(t*Math.PI),-1.12);
  const bunting=batchData();
  for (let i = 0; i < 10; i++) {
    const a = line(i/10), b = line((i+1)/10);
    rod(bark,a,b,.009);
    finish=bunting;
    const flag=(u,v)=>line((i+.5+(u-.5)*.83*(1-v))/10).add(vector(.031*v,-.219*v,0));
    for(let j=0;j<6;j++)for(let k=0;k<4;k++) {
      const u=k/4,v=j/6;
      face([gold,0xfff1cc,0x2677ba][i%3],flag(u,v),flag(u+.25,v),flag(u+.25,v+1/6),
        j===5?null:flag(u,v+1/6));
    }
    finish=timber;
  }
  const lamps=[];
  for (const [x,z,h] of [[-1.54,.95,.66],[1.59,.82,1.02]]) {
    const point = height => vector(x,height,z);
    rod(bark,point(0),point(h),.039);
    rod(navy,point(h),point(h+.058),.115,.103,10);
    rod(null,point(h+.058),point(h+.254),.082,.075,10);
    rod(navy,point(h+.254),point(h+.341),.143,.045,10);
    rod(brass,point(h+.341),point(h+.381),.04);
    lamps.push(point(h+.157));
    for(let i=0;i<6;i++) {
      const a=TAU*i/6;
      const axis=vector(.084*cos(a),0,.084*sin(a));
      rod(brass,point(h+.044).add(axis),point(h+.262).add(axis),.006);
    }
    const handle=t=>vector(x+.067*cos(PI*t),h+.367+.094*sin(PI*t),z);
    for(let i=0;i<9;i++)rod(brass,handle(i/9),handle((i+1)/9),.006);
  }
  // Supply chest with a strapped bedroll, next to a low three-plank stool.
  box(0x3d695d,1.19,.16,-.52,.58,.31,.42);
  box(0x588573,1.19,.344,-.52,.61,.067,.45);
  rod(0xb85937,vector(.92,.494,-.52),vector(1.46,.494,-.52),.117,.117,14);
  for (const x of [1.02,1.36]) {
    box(navy,x,.187,-.52,.046,.375,.462);
    rod(navy,vector(x-.025,.494,-.52),vector(x+.025,.494,-.52),.123,.123,14);
    box(brass,x,.272,-.286,.055,.063,.02);
  }
  for (const z of [.64,.94]) box(bark,1.06,.132,z,.37,.264,.064);
  for (const z of [.607,.79,.973]) box(boards[2],1.06,.296,z,.47,.065,.176);
  box(0xd4b07b,1.05,.35,.86,.308,.042,.21);
  box(0xf8e6bf,1.05,.376,.86,.29,.012,.207);
  box(0x375d76,1.05,.387,.86,.309,.011,.215);
  box(brass,1.05,.395,.86,.129,.005,.045);

  for(let i=0;i<5;i++)box(0xc19f59,1.05,.36+i*.004,.964,.276,.0015,.002);
  box(0x8d332b,.989,.367,.99,.024,.003,.08);
  // The last flight is rooted in the summit rather than floating below the
  // terrace. It turns toward the east shoulder and leaves the class flag clear.
  finish=rock;
  const granite=[0xcdd0db,0xbfc8d1,0xd7d5d1,0xacb3bd];
  function stone(x,y,z,w,h,d,steps=false,recede=0) {
    const sides=steps?8:9;
    const corners=[[-.91,-1],[.91,-1],[1,-.8],[1,.78],[.9,1],[-.9,1],[-1,.83],[-1,-.76]];
    const pal=granite[Math.floor(random()*granite.length)], edges=[];
    for(let i=0;i<sides;i++){
      const a=i*TAU/sides;
      const [sx,sz]=steps?corners[i]:[cos(a)*range(.76,1.16),sin(a)*range(.78,1.18)];
      const top=steps?range(-.012,.001):range(-.22,.09)*Math.min(.92,h);
      edges.push([
        vector(x+sx*w-.043*h-.17*recede,y-h,z+sz*d-recede),
        vector(x+sx*w,y+top-.105*Math.min(.95,h),z+sz*d),
        vector(x+sx*w*(steps?.931:.73)+.041*Math.min(.8,h),y+top,z+sz*d*(steps?.898:.75))
      ]);
    }
    const middle=vector(x,y,z);
    for(let i=0;i<sides;i++){
      const a=edges[i],b=edges[(i+1)%sides];
      face(pal,a[0],a[1],b[1],b[0]);face(pal,a[1],a[2],b[2],b[1]);
      face(pal,a[2],middle,b[2]);
    }
  }
  // The last tread meets the measured south snow shelf at (1.00,49.61,3.98).
  const path=t=>center+.67*t+.214*sin(PI*t)-1.44*t**3.62;
  const shelf=(x,z)=>{
    const y=ground?.(camp.position.x+x,camp.position.z+z);
    // At an overhang the ground grid sometimes selects a valley behind the
    // top slab. Stop inside the adjacent shelf instead of extruding to it.
    return Number.isFinite(y)?Math.max(-6.81,y-camp.position.y): -3.41;
  };
  // The monument retains its upper cap, lettering and story anchor. Broken stone
  // extends the granite shelf to meet the foot of the cap on the south face.
  const plaque=model.getObjectByName('砺行碑');
  if(plaque){
    const save=seed;
    seed=46110;
    const foot=plaque.children.find(m=>m.isMesh && m.name.includes('铭志石'));
    if(foot){
      const p=foot.geometry.attributes.position;
      for(let i=0;i<p.count;i++)if(p.getY(i)<.33)p.setY(i,.33+.232*(p.getY(i)-.33));
      p.needsUpdate=true;foot.geometry.computeBoundingBox();foot.geometry.computeBoundingSphere();
    }
    for(let i=0;i<10;i++){
      const q=-1.98+.44*i+range(-.09,.09);
      const loc=vector(q,.063+range(-.084,.053),.52+range(-.20,.064)).applyMatrix4(plaque.matrixWorld).sub(camp.position);
      stone(loc.x,loc.y,loc.z,range(.49,.81),range(2.51,4.26),range(.64,1.08),false,range(1.1,2.43));
      if(i%3!==1)stone(loc.x,loc.y-range(.27,1.26),loc.z+.28,range(.38,.76),2.78,range(.66,1.01),false,range(1.63,2.31));
      stone(loc.x,loc.y-.06,loc.z-.73,.62,2.72,.99,false,.92);
      for(let j=0;j<6;j++){
        const px=loc.x+range(-.23,.19),pz=loc.z+range(.35,.59);
        stone(px,loc.y+range(-.061,.094),pz,range(.05,.21),.34,range(.043,.19),false,.14);
      }
      if(i%3===1||i===9){
        finish=alpine;
        for(let j=0;j<72;j++){
          const a=loc.clone().add(vector(range(-.205,.205),-.137,.45+range(-.1,.12)));
          const h=range(.17,.46),lean=range(-.14,.25);
          const mid=a.clone().add(vector(lean*.32,h*.76,.01));
          const tone=[0xb9aa64,0x786a39,0x958544,0x767c39][j%4];
          face(tone,a,a.clone().add(vector(.014,0,0)),mid.clone().add(vector(.01,0,0)),mid);
          face(tone,mid,mid.clone().add(vector(.01,0,0)),a.clone().add(vector(lean,h,.04)));
        }
        finish=rock;
      }
    }
    seed=save;
  }
  const steps=13;
  for(let j=0;j<steps;j++){
    const t=j/(steps-1),x=path(t),z=1.37+.263*j;
    const y=-(j+1)*.194;
    if(shelf(x,z)>y+.15) break;
    stone(x,y,z,.55+range(-.025,.019),Math.max(.38,y-shelf(x,z)+.25),.185,true);
    for (const sign of [-1,1]) {
      const px=x+sign*range(.764,1.02);
      stone(px,y+range(-.096,.143),z,range(.236,.419),Math.max(.66,y-shelf(px,z)+.25),range(.231,.403));
      if(j%2) {
        finish=alpine;
        for(let k=0;k<68;k++){
          const root=vector(px+range(-.18,.18),y-.08,z+range(-.18,.18));
          const bend=vector(range(-.06,.16),range(.139,.385),range(-.055,.055));
          const mid=root.clone().addScaledVector(bend,.616);mid.y+=.057;
          const tip=root.clone().add(bend);tip.x+=.071;
          const tone=[0xd4b056,0xb9893b,0x898443,0x8c6032,0xe7ca74][k%5];
          face(tone,root,root.clone().add(vector(.015,0,.006)),mid.clone().add(vector(.01,0,.003)),mid);
          face(tone,mid,mid.clone().add(vector(.01,0,.003)),tip);
        }
        finish=rock;
      }
    }
  }
  for(const x of [-1.57,1.57])for(const z of [-1.12,0,1.12]){
    stone(x,-.85+range(-.35,.23),z,.508,2.65,.671);
    stone(x*1.16,-1.25+range(-.3,.26),z,.572,2.31,.742);
  }
  // Roots are pinned on the actual triangular shelves of the two western
  // spurs, not the lower elevation grid used to fly past the summit.
  const ledges=[
    [-4.50,51.89,-1.42],[-4.2,51.95,-1.8],[-4.05,51.928,-1.61],
    [-3.9,51.878,-2],[-3.9,51.695,-1.42],[-4.05,51.727,-1],
    [-1.48,53.132,1.6],[-1.36,53.095,1.8],[-1.24,53.011,1.4],
    [-1.12,52.712,1.2],[-1,52.591,1.2],[-1.24,52.49,1],[-1.12,52.321,.9],
    [-1.48,52.828,1.2],[-1,52.807,1.6],[-1.12,52.766,1.8]
  ];
  for(const [x,y,z] of ledges) {
    const base=vector(x,y-.048,z).sub(camp.position);
    finish=rock;
    for(let i=0;i<6;i++){
      const r=range(.042,.196);
      stone(base.x+range(-.116,.122),base.y+range(.021,.132),base.z+range(-.136,.125),r,.45,r*.83);
    }
    finish=alpine;
    for(let i=0;i<85;i++){
      const root=base.clone().add(vector(range(-.09,.09),-.056,range(-.087,.091)));
      const mid=root.clone().add(vector(range(-.06,.072),range(.146,.291),range(-.097,.095)));
      const tip=mid.clone().add(vector(range(.032,.169),range(.004,.133),range(-.102,.092)));
      const tone=[0xb5914f,0xd2ae64,0x817036,0x819243,0x535d29][i%5];
      face(tone,root,root.clone().add(vector(.012,0,.006)),mid.clone().add(vector(.008,0,.003)),mid);
      face(tone,mid,mid.clone().add(vector(.008,0,.003)),tip);
    }
  }

  function build(batch,name,material,shadow=true,click=true) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(batch.vertices), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(batch.colors), 3));
    if(batch.uv.length) geometry.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(batch.uv),2));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = '山顶营地 · '+name;
    mesh.castShadow = mesh.receiveShadow = shadow;
    if(click) mesh.userData.summitCamp = true;
    camp.add(mesh);
    return mesh;
  }
  const common={vertexColors:true,side:THREE.DoubleSide};
  const standard=options=>new THREE.MeshStandardMaterial({...common,roughness:.82,...options});
  const woodgrain=pattern(false),thread=pattern(true);
  build(timber,'杉木与护绳',standard({map:woodgrain,roughness:.64}));
  build(cloth,'蓝金帐篷与木台',standard({map:thread}));
  build(metal,'黄铜包角',standard({metalness:.4,roughness:.37}));
  const lampGlass=build(lights,'营灯',new THREE.MeshBasicMaterial({...common,toneMapped:false}),false);
  const flagMesh=build(bunting,'山风旗',standard({}));
  const stoneSurface=forest.surface(standard({color:0xb1b5b9}),'cliff');
  build(rock,'登顶的最后一段石阶',stoneSurface,true,false);
  const plumes=build(alpine,'岩缝秋芒',standard({}),false,false);
  // Wind moves each flexible tip while bark and plant roots remain fixed.
  const windParts=[];
  function flexible(mesh,head,amplitude){
    const pos=mesh.geometry.attributes.position;
    const weights=new Float32Array(pos.count);
    for(let i=0;i<pos.count;i++)weights[i]=head[i%head.length]*amplitude;
    mesh.geometry.setAttribute('tipFlex',new THREE.BufferAttribute(weights,1));
    const clock={value:0};
    windParts.push(clock);
    mesh.material.customProgramCacheKey=()=>'alpine-tips-1';
    mesh.material.onBeforeCompile=shader=>{
      shader.uniforms.summitTime=clock;
      shader.vertexShader='attribute float tipFlex; uniform float summitTime;\n'+shader.vertexShader
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          float aTime=summitTime-dot(position.xz,vec2(.158,.069));
          float gust=.57+.43*sin(.87*aTime+.71*sin(.36*aTime));
          float drag=tipFlex*gust*(.68+.32*sin(3.8*aTime+3.6*position.y));
          transformed+=vec3(1.,-.27,.39)*drag;
        `);
    };
  }
  flexible(plumes,[0,0,.37,0,.37,.37,.37,.37,1],.078);

  // A bent pine on the shoulder west of the summit. Its sparse, radial shoots
  // are individual needles, not a camera-facing picture of a tree.
  function pine(root,scale) {
    const p=(x,y,z)=>root.clone().addScaledVector(vector(x,y,z),scale);
    const trunk=[p(0,-.37,0),p(.04,.47,.05),p(.24,1.03,.03),p(.19,1.43,-.06),
      p(.43,1.83,-.13),p(.89,2.07,-.08),p(1.39,2.16,.14)];
    const radii=[.19,.149,.122,.094,.076,.042,.014];
    finish=hardwood;
    for(let i=1;i<trunk.length;i++){
      rod(0xa07351,trunk[i-1],trunk[i],scale*radii[i-1],scale*radii[i],13);
      const axis=trunk[i].clone().sub(trunk[i-1]).normalize();
      const tangent=axis.clone().cross(vector(0,0,1)).normalize();
      const bi=axis.clone().cross(tangent);
      for(let k=0;k<9;k++){
        const r=k*TAU/9;
        const at=t=>{
          const twist=r+.36*t+.086*sin(17*t+k);
          const rad=scale*(radii[i-1]*(1-t)+radii[i]*t);
          return trunk[i-1].clone().lerp(trunk[i],t)
            .addScaledVector(tangent,cos(twist)*rad).addScaledVector(bi,sin(twist)*rad);
        };
        for(let m=0;m<5;m++) rod(k%2?bark:wood,at(m/5),at((m+1)/5),.011*scale,.007*scale,4);
      }
    }
    for(let i=0;i<15;i++){
      const start=trunk[2+i%5],theta=i*2.38;
      const elbow=start.clone().addScaledVector(vector(cos(theta)*.34,range(-.11,.23),sin(theta)*.35),scale);
      const tip=elbow.clone().addScaledVector(vector(cos(theta)*.42,.183,sin(theta)*.32),scale);
      rod(wood,start,elbow,.035*scale,.018*scale);
      rod(wood,elbow,tip,.018*scale,.009*scale);
      for(let j=0;j<9;j++) {
        const sprig=tip.clone().addScaledVector(vector(range(-.29,.28),range(.028,.203),range(-.27,.26)),scale);
        const fork=tip.clone().lerp(sprig,.56).addScaledVector(vector(.023,-.036,-.024),scale);
        rod(wood,tip,fork,.009*scale,.007*scale,5);
        rod(wood,fork,sprig,.007*scale,.003*scale,5);
        finish=needles;
        for(let k=0;k<77;k++){
          const a=TAU*random(),h=range(-.034,.164),r=range(.042,.197);
          const base=fork.clone().lerp(sprig,range(.12,1));
          const end=base.clone().addScaledVector(vector(cos(a)*r,h,sin(a)*r),scale);
          face([0x365239,0x6c803d,0x8b9048,0x2c482e,0x667044][k%5],base,
            base.clone().addScaledVector(vector(-sin(a)*.014,0,cos(a)*.014),scale),end);
        }
        finish=hardwood;
      }
    }
  }
  // The main ground sampler excludes the separate West 001 snow-ridge mesh.
  // Measure its exposed upper triangle, as with the front terrace posts.
  if(maps.bark) {
    pine(vector(-6.98,51.846-camp.position.y-.051,-.98),1.34);
    const barkMaterial=standard({map:maps.bark||null});
    barkMaterial.color.multiplyScalar(4.68);
    build(hardwood,'崖边偃松',barkMaterial,true,false);
    const sprays=build(needles,'逆光松针',standard({emissive:0x0c1408}),false,false);
    flexible(sprays,[0,0,1],.048);
  }

  // Ascending above the cloud deck exposes three complete rings of peaks.
  // All distances are relative to the same fixed summit; orbit and parallax
  // come from the normal camera projection. No sky cards follow the viewer.
  const horizon=new THREE.Group();
  horizon.name='山顶近景 · 远岫与云海';
  horizon.visible=false;
  camp.add(horizon);
  const bands=[];
  const time={value:0}, light={value:1};
  function band(name,columns,rows,vertex,material,order){
    const vertices=[], colors=[], indices=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const [point,color]=vertex(i*TAU/columns,j/rows);
      vertices.push(point.x,point.y,point.z);colors.push(color.r,color.g,color.b);
      if(j<rows&&i<columns) {
        const a=i+j*(columns+1),b=a+columns+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(vertices),3));
    geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(colors),3));
    geo.setIndex(indices);geo.computeVertexNormals();
    material.transparent=true;material.forceSinglePass=true;
    const item=new THREE.Mesh(geo,material);
    item.name=name;
    item.renderOrder=order;
    horizon.add(item);bands.push(item);
    return item;
  }
  const wrap=(d)=>Math.atan2(sin(d),cos(d));
  const bell=(x,width)=>Math.exp(-Math.pow(wrap(x)/width,2));
  const radial=(a,r,h)=>vector(-sin(a)*r,h,-cos(a)*r);
  for (let k=0;k<3;k++) {
    const radius=[185,126,78][k];
    const blue=new THREE.Color([0xb4c5d9,0x879fb8,0x556e85][k]);
    const ridge=new THREE.Color([0xe3c7ab,0xb1b4bf,0xa1a7ae][k]);
    const m=new THREE.MeshBasicMaterial({fog:false,vertexColors:true,side:THREE.DoubleSide});
    if (maps.rock){
      m.customProgramCacheKey=()=>'distant-granite';
      m.onBeforeCompile=program=>{
        program.uniforms.granite={value:maps.rock};
        program.vertexShader='varying vec3 hillside;\n'+program.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n hillside=position;');
        program.fragmentShader='uniform sampler2D granite; varying vec3 hillside;\n'+program.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec3 p=normalize(hillside);
          vec2 q=vec2(atan(p.x,p.z)*2.54648-p.y*2.52,p.y*3.6);
          vec3 mineral=texture2D(granite,q).rgb;
          vec3 seam=texture2D(granite,q*2.0+mineral.xy*.08).rgb;
          float light=clamp(dot(mineral,.84*vec3(.32,.49,.19))+dot(seam,vec3(.11,.23,.1)),0.,.41);
          diffuseColor.rgb*=1.+(light-.15)*smoothstep(-.16,.048,p.y)*1.27;
        `);
      };
    }
    const edge=(a,t)=>{
      const phase=2.5*k;
      const teeth=sin(17*a+phase)*.017+sin(37*a+phase)*.011+sin(85*a+phase)*.006+
        cos(127*a+phase)*.0046+cos(204*a+phase)*.0039+sin(313*a)*.0029+
        sin(407*a+phase)*.0021+cos(683*a-phase)*.00155+sin(931*a+phase)*.00112;
      let crest=.013*sin(8*a+phase)+.029*cos(12*a+phase)+teeth;
      if(k===2)crest+=.168*bell(a-.133,.213)+.064*bell(a-.286,.072)-.094;
      else if(k===1)crest+=.068*bell(a-.875,.072)-.074;
      else crest-=.008;
      const q=1-t;
      // Broken spurs fall obliquely from the main divide. Fine ridges fade into low granite mist.
      const spur=a-.116*q+.017*q*sin(8*a+phase);
      const broken=.58*cos(62*spur+phase)+.25*cos(167*spur+2*phase)+.17*sin(396*spur);
      const r=radius*(1-.211*q+.016*cos(spur*26+phase)+.021*q*sin(33*a+t*4)+.013*broken);
      const y=radius*(crest-.37*q**1.14+.026*q*sin(57*a+3*t+phase));
      const mist=1-smooth((y/radius+.157)/.175);
      const rim=Math.pow(t,15)*(.17+.11*sin(31*spur+phase))*(.75+.25*broken);
      const color=blue.clone().lerp(ridge,.047+rim).multiplyScalar((.92+.075*broken+.02*cos(268*spur+13*q)));
      color.lerp(new THREE.Color(.86,.89,.97),mist*[.88,.84,.76][k]);
      return [radial(a,r,y),color];
    };
    band('天际山脊 '+(k+1),1536,9,edge,m,-12+k);
  }
  // Slanted fluted granite. Raised rock ribs share the same colour and
  // lighting as the ridge but retain a separate silhouette from every angle.
  const pinnacles=batchData(), tips=batchData();
  const peakTops=[];
  seed=84722319;
  for(let j=0;j<47;j++) {
    const a=range(-.109,.437);
    const r=range(47,68);
    const h=-5.47+13.68*bell(a-.11,.165)+5.16*bell(a-.269,.087)+range(-4.1,2.65)-(67-r)*.215;
    const origin=radial(a,r,h),width=range(1.38,4.784),offset=range(.12,.39);
    const c=[0xc9cbd1,0x939eae,0xd6cbbd,0xb4bfce][j%4];
    function vertex(t,u) {
      const m=TAU*u, frac=1-t;
      const rr=width*Math.sqrt(1-Math.pow(t,9))*(1+.13*sin(4*m+a*7)+.091*cos(9*m+.23*t)+.184*frac);
      return origin.clone().add(vector(cos(m)*rr-23*frac*offset,
        -23*frac+rr*.252*sin(m+offset*5),sin(m)*rr));
    }
    finish=pinnacles;
    for(let s=0;s<12;s++)for(let g=0;g<16;g++){
      const p=s/12,q=g/16;
      face(c,vertex(p,q),vertex(p+1/12,q),s===11?vertex(p,q+1/16):vertex(p+1/12,q+1/16),
            s===11?null:vertex(p,q+1/16));
    }
    if(j%3!==1)peakTops.push(origin);
  }
  for(const root of peakTops){
    finish=tips;
    const h=range(.89,1.76), lean=range(-.17,.34);
    const top=root.clone().add(vector(lean,h,.053));
    rod(0x3a3632,root.clone().add(vector(0,-.27,0)),top,.05,.016,5);
    for(let j=0;j<9;j++){
      const t=.24+j*.085,a=j*2.391;
      const spread=h*(1.17-t)*range(.23,.58);
      const base=root.clone().lerp(top,t);
      const end=base.clone().add(vector(spread*cos(a),h*.10,spread*sin(a)));
      rod(0x29332c,base,end,.025,.011,3);
      for(let k=0;k<10;k++){
        const twig=base.clone().lerp(end,range(.32,1));
        const b=k*2.16,wide=range(.064,.243)*h*(1.32-t);
        const tip=twig.clone().add(vector(cos(b)*wide,h*range(.072,.239),sin(b)*wide));
        face([0x132f25,0x274232,0x36482d][k%3],twig.clone().add(vector(-wide*.4,0,wide*.3)),tip,
          twig.clone().add(vector(wide*.4,0,-wide*.3)));
      }
    }
  }
  const stoneMap=standard({transparent:true,fog:false,emissive:0x304660,emissiveIntensity:.61});
  if(maps.rock){
    stoneMap.customProgramCacheKey=()=>'summit-outcrop-1';
    stoneMap.onBeforeCompile=shader=>{
      shader.uniforms.stonePlate={value:maps.rock};
      shader.vertexShader='varying vec3 summitPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nsummitPosition=position;');
      shader.fragmentShader='uniform sampler2D stonePlate; varying vec3 summitPosition;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 ruv=vec2(summitPosition.x+.61*summitPosition.z-.25*summitPosition.y,summitPosition.y*.56);
        vec3 grain=texture2D(stonePlate,ruv*.193).rgb;
        float veins=clamp(.38+dot(grain,vec3(.77,2.12,1.18)),.45,1.39);
        diffuseColor.rgb*=vec3(.482,.5,.57)*veins;
      `);
    };
  }
  const peaks=build(pinnacles,'斜向石脊',stoneMap,false,false);
  const pines=build(tips,'山脊孤松',standard({transparent:true,emissive:0x13222e}),false,false);
  peaks.renderOrder=-8;pines.renderOrder=-7;
  horizon.add(peaks,pines);bands.push(peaks,pines);
  // A tessellated, non-flat shelf of drifting vapour leaves a clear well
  // around the actual summit. Near-rim transparency softens its intersection.
  let clouds;
  if(maps.sky && THREE.ShaderMaterial){
    const haze=new THREE.ShaderMaterial({
      uniforms:{clock:time,day:light,grain:{value:maps.sky},veil:{value:0}},
      side:THREE.DoubleSide,transparent:true,depthWrite:false,
      vertexShader:`
        uniform float clock;
        uniform sampler2D grain;
        varying vec3 sea;
        varying float billow;
        void main(){
          vec2 q=position.xz*.00138+vec2(.00046*clock,.00015*clock);
          float a=texture2D(grain,q).r;
          float b=texture2D(grain,q*2.17+.19).r;
          float c=texture2D(grain,q*4.87+.53).r;
          billow=.54*a+.31*b+.15*c;
          sea=position;
          sea.y+=4.88*billow-.16;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(sea,1.);
        }`,
      fragmentShader:`
        uniform sampler2D grain;
        uniform float clock,day,veil;
        varying vec3 sea;
        varying float billow;
        void main(){
          vec2 q=sea.xz*.0037+vec2(.00124*clock,.0004*clock);
          float n=.46*texture2D(grain,q).r+.27*texture2D(grain,q*2.04).r+
            .18*texture2D(grain,q*4.61).r+.09*texture2D(grain,q*9.175).r;
          vec3 col=mix(vec3(.262,.364,.544),vec3(1.,.959,.846),smoothstep(.52,1.035,billow+.534*n));
          float dist=length(sea.xz);
          float fade=smoothstep(9.,26.,dist)*(1.-smoothstep(125.,191.,dist));
          float fleck=smoothstep(.12,.571,n*.59+billow*.41);
          gl_FragColor=vec4(col*mix(vec3(.165,.216,.326),vec3(1.),day),veil*fade*(.51+.46*fleck));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    clouds=band('山腰流云',178,48,(a,t)=>{
      const r=9+190*t*t;
      return [radial(a,r,-10.86-.007*r+.75*sin(a*6+r*.31)+.426*cos(a*13-r*.18)),paint];
    },haze,-6);
  }

  const halos=[];
  if(THREE.PlaneGeometry&&THREE.CanvasTexture) {
    const c=document.createElement('canvas');c.width=c.height=96;
    const ctx=c.getContext('2d'),soft=ctx.createRadialGradient(48,48,0,48,48,48);
    soft.addColorStop(0,'rgba(255,221,137,1)');soft.addColorStop(.36,'rgba(255,182,67,.35)');
    soft.addColorStop(1,'rgba(255,153,47,0)');ctx.fillStyle=soft;ctx.fillRect(0,0,96,96);
    const lamp=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false});
    const pane=new THREE.PlaneGeometry(.84,.84);
    for(const p of lamps){
      const glow=new THREE.Mesh(pane,lamp);
      glow.position.copy(p);glow.name='营灯余晖';glow.renderOrder=2;
      camp.add(glow);halos.push(glow);
    }
  }
  const pos=flagMesh.geometry.attributes.position;
  const dayBlue=new THREE.Color(0xffffff),nightBlue=new THREE.Color(0x58698a);
  camp.userData.update=function(camera,elapsed,daylight=1,focus,span=5){
    const d=camera.position.distanceTo(camp.position);
    const f=focus?focus.distanceTo(camp.position):d;
    const visibility=(1-smooth((d-18)/18))*(1-smooth((f-9)/14))*(1-smooth((span-18)/18));
    const distant=(1-smooth((f-4)/15))*(1-smooth((span-11)/24))*(1-smooth((d-72)/18));
    const sec=reduced?0:elapsed;
    horizon.visible=visibility>.003||distant>.003;
    if(horizon.visible){
      time.value=sec;light.value=daylight;
      for(const item of bands){
        if(item===clouds){item.material.uniforms.veil.value=visibility;continue;}
        item.material.opacity=item.renderOrder<=-11?Math.max(visibility,distant):visibility;
        item.visible=item.material.opacity>.003;
        item.material.color.copy(nightBlue).lerp(dayBlue,daylight);
      }
    }
    if(d>155)return;
    for(const clock of windParts)clock.value=sec;
    const gust=.57+.43*sin(sec*.87+.71*sin(sec*.36));
    const base=bunting.vertices;
    for(let i=0;i<pos.count;i++){
      const x=base[i*3],y=base[i*3+1],t=(x+1.61)/3.22;
      const q=Math.max(0,1.79-.173*sin(t*PI)-y);
      const wave=sin(4.8*sec-2.92*x+4.37*q);
      pos.setXYZ(i,x+q*(.16+.31*gust+.086*wave),y+q*(.032+.18*gust*(.58+.42*wave)),
        -1.12+q*(.134+.65*gust*wave));
    }
    pos.needsUpdate=true;flagMesh.geometry.computeVertexNormals();
    lampGlass.material.color.setRGB(1,.97+.035*sin(sec*3.2),.93);
    for(const glow of halos){
      glow.quaternion.copy(camera.quaternion);
      glow.material.opacity=.26+.42*(1-daylight)+.047*sin(3.2*sec);
    }
  };
  model.add(camp);
  return camp;
};
