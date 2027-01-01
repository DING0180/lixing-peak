// A small timber bivouac on the east shoulder, above the last bend in the trail.
window.createSummitCamp = function createSummitCamp({model, THREE, maps={}, ground,forest,kit,anchorSummit}) {
  const camp = new THREE.Group();
  camp.name = '山顶营地';
  camp.position.set(2.05, 51.98, -.55);
  // Target, bearing, elevation, picture height and camera distance, in metres.
  camp.userData.view = [1.154,52.235,.181,.586,.274,4.428,6.23];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const {sin,cos,PI} = Math, TAU=PI*2;
  let seed=73451;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const range=(a,b)=>a+(b-a)*random();
  const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));

  // Local coordinates keep the textile weave fixed as the camera turns.
  // Grain and fittings reuse the same small maps as the houses and railings.
  const batchData=()=>({vertices:[],colors:[],uv:[]});
  const timber=batchData(), lights=batchData(), cloth=batchData(), metal=batchData();
  const rock=batchData(), alpine=batchData();
  let finish=timber;
  const paint = new THREE.Color();
  const wood = 0x875739, bark = 0x57382d, brass = 0xe9a246;
  const gold = 0xffbd51, navy = 0x17324b, rope = 0xf6d897;
  const vector = (x, y, z) => new THREE.Vector3(x, y, z);
  const gear=kit(camp,'山顶营地 · 扎绳与配件');
  const loop=(count,at)=>Array.from({length:count+1},(_,i)=>at(i/count).toArray());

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
      else if(batch===timber||batch===metal) batch.uv.push((end&&!top?p.z:p.x)*1.07,(top?p.z:p.y)*.76);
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
    const col=boards[i%boards.length];
    box(col,x,-.044,0,.198,.072,2.5);
    box(col,x,-.004,0,.19,.008,2.485);
    for(let j=0;j<4;j++){
      const a=x+.069*sin(17*i+31*j+.51),z=.94+.26*sin(i+j*19.5);
      face(j%2?0x794126:0xdba86d,vector(a-.001,.0004,z),vector(a+.002,.0004,z+.029),
        vector(a+.006,.0004,z-.052-.087*cos(5*j+i)));
    }
    for(const z of [-1.118,1.118]){
      const xx=x+.053;
      gear.rod(0x705135,[xx,.0002,z],[xx,.002,z],.012,.011,'metal',8);
      gear.box(0x462c1f,xx,.0025,z,.013,.0014,.0031,'metal',0,i*.7);
    }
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
    // Two lines of topstitching wrap the actual sagging panels.
    for(const t of [.069,.902])for(let j=0;j<39;j++){
      const a=back+(front-back)*j/39,b=a+.026;
      const raised=z=>p(t,z).add(vector(side*.006,.004,0));
      rod(0xf1d69f,raised(a),raised(b),.0027,.0025,4);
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
    for(const sign of [-1,1]) {
      const start=tie.clone().add(vector(.013*sign,-.017,.053)),tip=start.clone().add(vector(.064*sign,-.094,.036));
      gear.cord(0xb67721,loop(8,t=>start.clone().lerp(tip,t).add(vector(.014*sign*sin(PI*t),0,.015*sin(2*PI*t)))),.006,'cloth');
      gear.rod(gold,tip.toArray(),[tip.x+.012*sign,tip.y-.041,tip.z],.008,.018,'cloth',9);
    }
    for(const z of [back+.28,front-.3]){
      for(let j=0;j<36;j++){
        const t=.058+j*.023;
        const v=k=>p(k,z).add(vector(.007*side,.006,0)).toArray();
        gear.rod(0x8aa0af,v(t),v(t+.012),.0016,.0014,'cloth',4,false);
      }
    }
    rod(wood, p(1,front), p(1,back), .028);
    for (const z of [back+.08, front-.08]) {
      const stake = vector(center + side*1.32,.041,z+.13);
      const knot=p(.55,z).add(vector(.013*side,.005,0));
      gear.cord(rope,loop(18,t=>knot.clone().lerp(stake,t).add(vector(.014*side*sin(PI*t),-.024*sin(PI*t),0))),.008,'cloth',8);
      const clasp=knot.clone().lerp(stake,.756);
      gear.ball(0xb68643,clasp.x,clasp.y-.017,clasp.z,.021,.016,.019,'metal',9);
      gear.ring(brass,stake.x,.068,stake.z,.022,.0045,'metal','y');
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
        gear.cord(0xd7a965,loop(19,at),.014,'cloth',7);
        for(let j=-1;j<=1;j++)gear.ring(rope,x,h+j*.014,z,.041,.008,'cloth','y',12);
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
    rod(navy,point(.003),point(.064),.092,.075,12);
    rod(brass,point(.06),point(.079),.077,.073,12);
    for(const k of [.117,h-.091,h-.037])rod(brass,point(k),point(k+.013),.044,.045,12);
    rod(navy,point(h),point(h+.058),.115,.103,10);
    rod(null,point(h+.058),point(h+.254),.082,.075,10);
    rod(navy,point(h+.254),point(h+.341),.143,.045,10);
    rod(brass,point(h+.341),point(h+.381),.04);
    lamps.push(point(h+.157));
    for(const [y,r] of [[.013,.114],[.049,.105],[.061,.092],[.251,.101],[.261,.139],[.325,.063],[.363,.044]])
      gear.ring(y>.25&&y<.29?navy:brass,x,h+y,z,r,.005,'metal','y',22);
    for(let j=0;j<12;j++){
      const a=j*TAU/12;
      const at=(height,r)=>[x+r*cos(a),h+height,z+r*sin(a)];
      gear.rod(0x273849,at(.254,.142),at(.34,.044),.0045,.002,'metal',5);
      gear.rod(0x42281c,at(.35,.039),at(.35,.044),.004,.004,'metal',7);
    }
    gear.ball(0xb9742d,x,h+.367,z,.041,.018,.043,'metal',12);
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
  // Small stitched spine and compass rose on the summit log.
  for(let i=0;i<7;i++)box(0xffca79,.915,.395,.769+.03*i,.007,.003,.012);
  for(let i=0;i<8;i++){
    const a=i*PI/4,mark=(angle,r)=>vector(1.05+cos(angle)*r,.399,.858+sin(angle)*r);
    face(i%2?0xf8d893:0x193d57,mark(a,.048),mark(a+.46,.017),mark(a-.46,.017));
  }
  // Turned cup and handle on the far corner of the logbook bench.
  const mug=[1.187,.33,.675];
  gear.rod(0xc7e2de,mug,[mug[0],.453,mug[2]],.058,.063,'ceramic',22,false);
  gear.rod(0x573324,[mug[0],.441,mug[2]],[mug[0],.443,mug[2]],.061,.062,'ceramic',22);
  gear.ring(0x183b53,mug[0],.453,mug[2],.061,.005,'ceramic','y',24);
  gear.ring(0xd1e7e6,1.251,.396,.675,.033,.008,'ceramic','z',18);
  for(const x of [.917,1.465]){
    const coil=loop(88,t=>vector(x,.494+(.015+.093*t)*cos(22*t),-.52+(.015+.093*t)*sin(22*t)));
    gear.cord(0x7a3d2b,coil,.006,'cloth',5);
    gear.ring(0xed8c54,x,.494,-.52,.109,.007,'cloth','x',24);
  }
  for(const x of [1.02,1.36]){
    gear.box(brass,x,.226,-.284,.027,.053,.012,'metal');
    gear.ball(0x715235,x,.269,-.271,.008,.008,.006,'metal');
  }
  for(const x of [.925,1.455]){
    gear.box(0xb88544,x,.32,-.302,.049,.056,.021,'metal');
    gear.box(0xb88544,x,.045,-.302,.049,.061,.017,'metal');
  }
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
        vector(x+sx*w,y+top-(steps ? .061 : .105)*Math.min(.95,h),z+sz*d),
        vector(x+sx*w*(steps?.931:.73)+(steps ? .016 : .041)*Math.min(.8,h),y+top,z+sz*d*(steps?.898:.75))
      ]);
    }
    const middle=vector(x,y,z);
    // Pebbles tucked in grass and along the steps do not need the buried
    // lower bevels of a full stair. Keep the same positions and random stream.
    if(w<=.2 && !steps){
      const bottom=vector(x,y-h,z);
      const outline=[0,1,3,4,6,7].map(i=>edges[i][1]);
      for(let j=0;j<outline.length;j++){
        const a=outline[j],b=outline[(j+1)%outline.length];
        face(pal,a,middle,b);
        face(pal,b,bottom,a);
      }
      return;
    }
    for(let i=0;i<sides;i++){
      const a=edges[i],b=edges[(i+1)%sides];
      face(pal,a[0],a[1],b[1],b[0]);face(pal,a[1],a[2],b[2],b[1]);
      face(pal,a[2],middle,b[2]);
    }
  }
  // The flag sits on the second granite summit. Follow the exposed triangle
  // heights along the western shoulder instead of the lower valley height grid.
  const shrubs=batchData();
  const strataPoint=(x,y,z)=>vector(x,y,z).sub(camp.position);
  function tuft(root,size,n=28){
    finish=alpine;
    for(let i=0;i<n;i++){
      const a=range(0,TAU),x=cos(a),z=sin(a),r=size*range(.09,.52);
      const base=root.clone().add(vector(x*r,-.092*size-.017,z*r));
      const height=size*range(.37,1.09),w=range(.011,.032)*size;
      const lean=size*range(.45,.84);
      const mid=base.clone().add(vector(x*lean*.36,height*.67,z*lean*.36));
      const end=base.clone().add(vector(x*lean+.21*size,height,z*lean));
      const side=vector(w*z,0,-w*x);
      const col=[0x788240,0x778632,0x9b9a42,0x526334,0xad934a,0x766234][i%6];
      face(col,base,base.clone().add(side),mid.clone().addScaledVector(side,.75),mid);
      face(i%3===1?0xb8aa57:col,mid,mid.clone().addScaledVector(side,.75),end);
    }
  }
  function azalea(root,size,amber){
    finish=shrubs;
    const colors=amber?[0x925019,0xb96420,0xdf9935,0xe4b047,0xc7882b]:
      [0x334c1f,0x60812f,0x819034,0x928f36,0x687834];
    for(let i=0;i<7;i++){
      const a=TAU*i/7+random()*.59,d=range(.35,.79)*size;
      const end=root.clone().add(vector(cos(a)*d,range(.52,1.09)*size,sin(a)*d));
      rod(0x593920,root.clone().add(vector(0,-.09*size-.04,0)),end,.018*size,.006*size,4);
      for(let q=0;q<15;q++){
        const t=.32+random()*.68,angle=a+q*2.4;
        const v=root.clone().lerp(end,t),h=range(.116,.237)*size;
        const mid=v.clone().add(vector(cos(angle)*h*.59,h*.52,sin(angle)*h*.59));
        const tip=v.clone().add(vector(cos(angle)*h,h*range(.41,.95),sin(angle)*h));
        const across=vector(-sin(angle)*h*.251,0,cos(angle)*h*.251);
        const col=colors[Math.min(4,Math.floor(t*2+3*random()))];
        for(const sign of [-1,1]){
          const corner=mid.clone().addScaledVector(across,sign);corner.y-=.13*h;
          face(sign===1?col:colors[q%5],v,corner,tip,mid);
        }
      }
    }
  }
  // A crest erodes into inclined crowns and long cracked skirts. The planted
  // points use barycentric coordinates on those same faces, including slopes.
  // Split a few of the long exposed faces into tilted ribs. Each lip
  // follows a trapezoid of its own parent block. The recessed back and
  // splayed foot bite into that rock instead of resting on the snowline.
  function fissileFaces(walls,depth,orientation,baseColor){
    if(depth<3.71)return;
    let grain=Math.floor(orientation*396531);
    const noise=()=>((grain=Math.imul(grain,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<walls.length;i++){
      if(noise()>.51)continue;
      const l=walls[i],r=walls[(i+1)%walls.length];
      const j=l.length-5;
      const a=l[j],b=l[j+1],c=r[j+1],d=r[j];
      const normal=b.clone().sub(a).cross(d.clone().sub(a)).normalize();
      const w=b.distanceTo(c),h=a.distanceTo(b);
      if(w<.14||h<1.05||Math.abs(normal.y)>.62)continue;
      const lip=Math.min(.37,w*(.22+.39*noise()));
      const bottom=.071+.37*noise(),top=.79+.19*noise();
      const lean=.1+.46*noise(),yaw=.19+.46*noise();
      const taper=.19+.21*noise();
      const root=(u,v,t)=>a.clone().lerp(d,u).lerp(b.clone().lerp(c,u),v).addScaledVector(normal,t);
      const rim=[
        [yaw-taper,bottom+.014,-.31],[yaw-taper+.11,bottom+.22*(top-bottom),.55],
        [lean-taper*.92,top-.097,.92],[lean-taper*.38,top,.81],
        [lean+taper*.84,top-.048,.78],[yaw+taper,bottom+.197,.51],
        [yaw+taper*.38,bottom+.063,-.16]
      ];
      const heel=rim.map(([u,v])=>root(u,v,-.16-lip*.77));
      const edge=rim.map(([u,v,k])=>root(u,v,k*lip));
      const facePoint=root((yaw+lean)*.5,(bottom+top)*.5,lip*(.81+.43*noise()));
      const tone=[0xa49d90,0x938f82,0xc6baa4,0x979998,baseColor][Math.floor(noise()*5)];
      for(let k=0;k<rim.length;k++){
        const next=(k+1)%rim.length;
        face(k===2||k===3?0xc8bba9:0x736c62,heel[k],heel[next],edge[next],edge[k]);
        face(tone,edge[k],edge[next],facePoint);
      }
    }
  }
  const smoothRims=[];
  function crownStone(origin,w,h,d,retreat,count,slope=.15){
    const angle=range(0,TAU),ax=cos(angle),az=sin(angle);
    const shift=range(-.26,.24),sides=13;
    // Carry the west buttress through the gap between the two older spurs.
    // Its lower rings broaden towards the actual bedrock, below y=31.
    const west=h>5.8&&origin.x<-7;
    const contact=origin.y+camp.position.y-30.7;
    const scatter=[],walls=[],size=Math.min(.96,w*.76,d*.91);
    const palette=[0xbab1a4,0xb8b8b0,0xc3b8ae,0xa39e90,0xbcbfc2,0xaca89c];
    const tone=palette[Math.floor(random()*palette.length)];
    const start=rock.vertices.length/3;
    finish=rock;
    for(let j=0;j<sides;j++){
      const a=(j+range(-.2,.2))*TAU/sides;
      const x=cos(a)*(1+shift*sin(a))*(1+.086*sin(a*3+angle))*range(.87,1.14);
      const z=sin(a)*range(.89,1.16);
      const tilt=(ax*x+az*z)*slope*size;
      const cap=range(.76,1.34),drop=range(.65,1.53);
      const point=(r,y,u=0,v=0)=>origin.clone().add(vector(
        x*r*w+u,tilt*r-size*y,z*r*d+v));
      const heel=west ? [
        origin.clone().add(vector(x*w*1.37-.29*(origin.x+camp.position.x),-contact,z*d*1.12-.62*retreat-.22*origin.z)),
        origin.clone().add(vector(x*w*1.56-.26,-.52*contact+.26*drop,z*d*1.21-.42*retreat)),
        origin.clone().add(vector(x*w*1.11-.47,-.26*contact-.31*drop,z*d*1.1-.27*retreat))
      ]:[origin.clone().add(vector(x*w*.92-.052*h-.17*retreat,-h,z*d-retreat))];
      walls.push([
        ...heel,
        point(1.063,.84*drop,-.062*size,-.06*retreat),
        point(.976,.37*cap),
        point(range(.64,.88),.134*cap,-.055*size,.014*size),
        point(range(.24,.55),range(-.052,.047),-.035*size)
      ]);
    }
    for(let i=0;i<sides;i++){
      const a=walls[i],b=walls[(i+1)%sides];
      const last=a.length-1;
      for(let j=0;j<last;j++){
        face(tone,a[j],a[j+1],b[j+1],b[j]);
        if(j>=last-2)scatter.push([a[j],a[j+1],b[j+1]],[a[j],b[j+1],b[j]]);
      }
      face(tone,a[last],origin,b[last]);scatter.push([a[last],origin,b[last]]);
    }
    smoothRims.push([start,rock.vertices.length/3,origin,w,size,d]);
    fissileFaces(walls,h,angle,tone);
    for(let i=0;i<count;i++){
      const [a,b,c]=scatter[Math.floor(random()*scatter.length)];
      const root=a.clone().lerp(b,random()).lerp(c,range(.04,.68));
      if(Math.hypot(root.x+5.4,root.z-2.4)<.61)continue;
      const nearStone=origin.y<-3.12;
      const offset=root.x+3.82;
      const scale=Math.min(1.28,Math.max(.66,w*.93))*
        (nearStone?(Math.abs(offset)<1.82?.47:.82):.93);
      const clump=range(.224,.57)*scale;
      tuft(root,clump,38);
      if(i%3===0)azalea(root,range(.82,1.43)*clump,i%2===0);
      for(let j=0;j<2;j++){
        const p=root.clone().lerp(a,range(-.01,.52)),s=range(.048,.144)*scale;
        finish=rock;
        stone(p.x,p.y+s*.315,p.z,s,s*1.52,s*range(.53,.97));
      }
    }
  }
  function shelfStone(x,y,z,w,depth,d,retreat,count){
    crownStone(strataPoint(x,y,z),w,depth,d,retreat,count);
  }
  const prior=seed;
  seed=783;
  for(const params of [
    [-3.64,53.565,1.91,1.32,2.92,1.165,.21,10],
    [-4.41,53.23,2.08,1.31,4.24,1.16,.44,10],
    [-4.32,52.78,2.88,1.19,4.52,.87,1.02,5],
    [-3.11,52.68,2.96,1.24,3.51,.71,.96,5],
    [-2.68,52.24,3.44,.88,3.61,.67,1.27,3],
    [-5.61,53.21,1.39,1.49,7.6,1.37,.26,7],
    [-5.94,52.84,2.35,1.34,7.2,1.15,.93,6],
    [-5.47,52.58,3.31,1.69,6.3,1.269,1.95,11],
    [-6.62,53.95,1.41,1.47,7.16,1.07,.26,6],
    [-7.68,53.86,1.88,1.54,7.83,1.41,.56,11],
    [-7.57,53.38,2.71,1.78,8.03,1.22,1.22,6],
    [-7.14,52.59,3.67,1.51,8.04,1.16,2.27,7],
    [-6.34,51.97,4.44,1.61,8.22,1.31,2.74,7],
    [-8.51,52.13,3.61,1.54,9.3,1.56,2.33,6],
    [-8.89,52.95,1.96,1.26,9.76,1.37,.63,6],
    [-4.01,48.1,5.12,.76,3.98,1.05,1.23,5],
    [-4.51,47.73,5.27,.57,3.02,.78,1.04,4],
    [.26,48.01,5.15,.52,2.84,.71,.82,4]
  ])shelfStone(...params);
  seed=49372;
  // The west shoulder meets the snow ribs in receding, diagonal ledges.
  for(const ledge of [
    [-9.33,51.57,.73,1.32,10.2,1.18,-.57,4],
    [-9.95,50.82,2.11,1.17,11,1.36,.41,7],
    [-10.71,48.72,3.02,1.08,10.8,1.43,.56,5],
    [-10.31,48.05,4.51,1.43,10.6,1.21,1.1,7],
    [-10.93,46.67,5.37,1.46,10.8,1.35,1.44,5],
    [-11.97,44.27,6.32,1.25,10.4,.96,1.22,5],
    [-10.43,42.87,1.07,1.64,8.2,1.15,-1.1,4],
    [-8.75,49.71,4.71,1.11,12.4,1.25,1.5,7],
    [-8.42,48.09,5.39,1.52,11.3,1.23,1.6,7],
    [-7.83,46.42,6.53,1.28,11.5,1.14,2.1,6],
    [-6.9,45.81,5.78,1.12,11.5,1.37,1.41,4],
    [-6.09,49.06,4.96,1.01,9.8,.83,1.53,5],
    [-5.55,46.84,5.7,.958,7.2,.88,1.53,5],
    [-8.94,47.45,-.26,1.3,10.,1.28,-1.24,6],
    [-8.34,44.78,-1.05,1.61,8.25,1.18,-1.3,5],
    [-11.76,41.2,2.9,1.75,10.2,1.74,.73,6],
    [-12.95,38.1,4.81,1.78,8.22,1.62,.95,4],
    [-11.81,40.68,-.36,1.49,9.31,1.25,-.67,7],
    [5.09,47.72,2.44,.96,6.,1.09,.73,6],
    [5.38,46.17,3.7,1.016,6.,1.04,1.43,6],
    [5.87,44.67,4.5,1.09,6,1.31,1.74,6],
    [3.02,45.8,4.62,.82,5.7,.7,.57,6]
  ])shelfStone(...ledge);
  seed=prior;
  finish=rock;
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
    const atFoot=(x,y,z)=>vector(x,y,z).applyMatrix4(plaque.matrixWorld).sub(camp.position);
    // A single worn plinth with a lip of detritus, tapering into the ridge.
    for(const [x,y,z,w,h,d,r,n] of [
      [-1.15,.026,.22,1.24,3.43,1.34,1.3,7],
      [.08,.012,.33,1.49,3.44,1.32,1.1,6],
      [1.46,.016,.24,.98,3.64,1.261,1.4,6],
      [-1.76,-.21,.73,.82,3.16,1.11,1.67,7],
      [-.46,-.31,1.13,1.05,3.88,.88,1.86,7],
      [1.18,-.49,1.09,1.47,3.67,1.03,1.43,6]
    ])crownStone(atFoot(x,y,z),w,h,d,r,n,.058);
    for(const [x,y,z,s,bush] of [
      [-1.98,.02,.44,.79,true],[-1.74,-.02,.94,.41],[-1.56,-.03,.98,.32],[-1.27,0,.88,.25],
      [-.57,.015,.91,.18],[-.45,.013,.93,.24],[.32,-.02,.94,.14],[1.18,-.02,.84,.31],
      [1.53,-.04,.99,.46],[1.79,-.05,.77,.39],[1.996,.006,.49,.73,true],[2.16,-.09,.88,.56]
    ]){
      const p=atFoot(x,y,z);
      tuft(p,s,48);
      if(bush)azalea(p,s*1.08,false);
      finish=rock;
      for(let j=0;j<8;j++){
        const v=atFoot(x+range(-.24,.23),y+range(.021,.056),z+range(-.132,.19)),r=range(.023,.087);
        stone(v.x,v.y,v.z,r,1.36*r,r*range(.61,1.16),false,.015);
      }
    }
    seed=save;
  }
  const steps=13,rails=[],treads=[];
  for(let j=0;j<steps;j++){
    const t=j/(steps-1),x=path(t),z=1.37+.263*j;
    const y=-(j+1)*.194;
    if(shelf(x,z)>y+.15) break;
    // The bottom bend needs a wider inside corner to overlap the next block.
    const start=rock.vertices.length;
    stone(x,y,z,(j>8 ? .624 : .578)+range(-.025,.019),Math.max(.38,y-shelf(x,z)+.25),.185,true);
    treads.push({start,end:rock.vertices.length,x,y,z});
    if(j%3===0)rails.push(vector(x-.675,y,z));
    for (const sign of [-1,1]) {
      // Sand and a few larger chips accumulate against the stair nosing.
      const save=seed;
      for(let i=0;i<7;i++){
        const r=range(.009,.047),a=x+sign*range(.326,.51);
        stone(a,y+r*.42-.008,z+range(-.094,.088),r,r*1.53,r*.81);
      }
      seed=save;
      const px=x+sign*range(.823,1.02);
      stone(px,y+range(-.163,.036),z,range(.236,.419),Math.max(.66,y-shelf(px,z)+.25),range(.231,.403));
      const state=seed;
      const start=rock.vertices.length-45*9;
      for(let i=0;i<4;i++){
        const sector=(j*5+i*2+(sign===1?1:0))%9;
        const a=start+sector*45+36;
        const root=vector(...rock.vertices.slice(a,a+3));
        root.lerp(vector(...rock.vertices.slice(a+3,a+6)),range(.08,.44));
        const s=range(.11,.29);
        tuft(root,s,32);
        if(i===1&&(j%3===1||j===0&&sign===1))azalea(root,s*1.24,j%3!==0);
        for(let k=0;k<4;k++){
          const v=root.clone().lerp(vector(...rock.vertices.slice(a+3,a+6)),k*.1);
          const r=range(.016,.044);
          finish=rock;
          stone(v.x,v.y+r*.53,v.z,r,r*1.57,r*.63);
        }
      }
      seed=state;
    }
  }
  // Continue the low rope on the exposed side of the approach. Keep the
  // descent at the high end of each segment away from the tread edge.
  finish=timber;
  rails.unshift(vector(-1.54,0,.95));
  for(let i=1;i<rails.length;i++){
    const p=rails[i],q=rails[i-1],level=h=>p.clone().add(vector(0,h,0));
    rod(bark,level(-.363),level(.602),.062,.052,9);
    rod(brass,level(.574),level(.609),.056,.061,9);
    rod(wood,level(.607),level(.632),.058,.047,9);
    rod(navy,level(.005),level(.106),.078,.074,10);
    for(let j=0;j<4;j++)rod(rope,level(.437+.022*j),level(.458+.022*j),.066,.065,10);
    function cable(t,spin) {
      const p0=q.clone().lerp(p,t);
      p0.x+=.014*cos(12*PI*t+spin);
      p0.y+=.486-.105*sin(PI*t)+.013*sin(12*PI*t+spin);
      return p0;
    }
    for(let strand=0;strand<3;strand++){
      const a=strand*TAU/3;
      gear.cord([rope,0xbd9155,0xd5ad6c][strand],loop(48,t=>cable(t,a)),.014,'cloth',6);
    }
  }
  finish=rock;
  stone(0,-.81,1.39,.66,2.97,.411,false,.72);
  for(const x of [-1.57,1.57])for(const z of [-1.12,0,1.12]){
    stone(x,-.85+range(-.35,.23),z,.508,2.65,.671);
    stone(x*1.16,-1.25+range(-.3,.26),z,.572,2.31,.742);
  }
  // Lean the outcrop toward the last railing to close the gap to the spur.
  seed=5312;
  for(const v of [
    [-1.34,51.36,1.66,1.04,4.62,1.15,1.18,8],
    [-1.07,50.97,2.11,.96,4.3,1.18,1.27,8],
    [-.68,50.49,2.83,.88,3.72,1.06,1.24,8],
    [3.94,51.09,.58,.61,3.35,.88,.63,6],
    [3.96,50.58,1.04,.74,3.64,.79,.73,5]
  ])shelfStone(...v);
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

  // Short rhododendrons, windswept grass and frost chips on the two shelves
  // to the left of the approach. Roots were sampled on the exposed triangles.
  seed=83012;
  for(const [x,y,z,size,shrub] of [
    [-2.724,53.347,1.546,0.29,1],[-3.163,53.299,1.123,0.133],
    [-2.433,53.162,1.347,0.19],[-1.32,53.11,1.818,0.148,1],
    [-1.114,53.079,1.402,0.18],[-1.168,52.928,1.576,0.127],
    [-0.865,52.526,1.029,0.108],[-3.921,51.949,-1.728,0.324,1],
    [-1.823,51.357,1.562,0.351,1],[-1.699,51.273,1.223,0.212],
    [-1.486,51.439,2.138,0.284,1],[-1.947,51.31,2.081,0.15],
    [-1.02,51.242,1.274,0.18],[-0.533,51.229,1.438,0.214,2],
    [-1.29,51.352,2.262,0.345,1],[-0.844,51.263,2.191,0.13],
    [-0.528,51.211,1.855,0.15],[-0.517,51.036,2.256,0.214],
    [-0.919,50.859,2.862,0.201],[-0.6,50.819,2.574,0.233,1],
    [-0.59,50.67,2.914,0.245],[-0.246,50.651,0.795,0.284,1],
    [0.329,50.949,1.099,0.237]
  ]){
    const p=strataPoint(x,y-.009,z);
    tuft(p,size,48);
    if(shrub)azalea(p,size*1.28,shrub===2);
    finish=rock;
    for(let i=0;i<6;i++){
      const w=range(.023,.073), dx=range(-.085,.085), dz=range(-.062,.062);
      stone(p.x+dx,p.y+w*.56,p.z+dz,w,w*1.16+.082,w*range(.61,1.33));
    }
  }

  function build(batch,name,material,shadow=true,click=true) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(batch.vertices), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(batch.colors), 3));
    if(batch.uv.length) geometry.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(batch.uv),2));
    geometry.computeVertexNormals();
    if(batch===rock){
      // Blend the chipped facets only at the rounded shoulders of older stone.
      const normals=geometry.attributes.normal,position=geometry.attributes.position;
      const local=vector(0,0,0),normal=vector(0,0,0);
      for(const [start,end,center,w,h,d] of smoothRims){
        for(let i=start;i<end;i++){
          local.fromBufferAttribute(position,i).sub(center);
          if(local.y<-h*.89)continue;
          local.set(local.x/w**2,(local.y+.72*h)/h**2,local.z/d**2).normalize();
          normal.fromBufferAttribute(normals,i);
          if(normal.dot(local)<0)local.negate();
          normal.lerp(local,.48).normalize();
          normals.setXYZ(i,normal.x,normal.y,normal.z);
        }
      }
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = '山顶营地 · '+name;
    mesh.castShadow = mesh.receiveShadow = shadow;
    if(click) mesh.userData.summitCamp = true;
    camp.add(mesh);
    // Only the flag needs the source positions for its rest pose.
    // The GPU attributes above own copies of the other build arrays.
    if(batch!==bunting)batch.vertices.length=0;
    batch.colors.length=0;
    batch.uv.length=0;
    return mesh;
  }
  const common={vertexColors:true,side:THREE.DoubleSide};
  const standard=options=>new THREE.MeshStandardMaterial({...common,roughness:.82,...options});
  // Two small oil lamps illuminate the timber and canvas. Evaluate them only
  // on the nearby materials so distant mountains gain no extra light passes.
  const lampStrength={value:0};
  function lamplit(kind){
    const m=kit.surface(kind).clone();
    if(kind==='wood')kit.polish(m,kind);
    const before=m.onBeforeCompile;
    m.customProgramCacheKey=()=> 'summit-lanterns-'+kind;
    m.onBeforeCompile=shader=>{
      before(shader);
      shader.uniforms.lampStrength=lampStrength;
      shader.vertexShader='varying vec3 shelter;\n'+shader.vertexShader
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          shelter=position;`);
      shader.fragmentShader='varying vec3 shelter; uniform float lampStrength;\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',`
          vec3 nShelter=inverseTransformDirection(normal,viewMatrix);
          vec3 left=vec3(-1.54,.817,.95)-shelter,right=vec3(1.59,1.177,.82)-shelter;
          float bounce=(.26+.74*max(0.,dot(normalize(left),nShelter)))/(.33+dot(left,left));
          bounce+=(.26+.74*max(0.,dot(normalize(right),nShelter)))/(.33+dot(right,right));
          vec3 bed=vec3(-.28,.42,.31)-shelter;
          bounce+=.24/(.58+dot(bed,bed));
          outgoingLight+=diffuseColor.rgb*bounce*lampStrength*vec3(1.,.612,.298);
          #include <opaque_fragment>`);
    };
    return m;
  }
  const treeTimber=lamplit('wood'),fly=lamplit('cloth');
  build(timber,'杉木与护绳',treeTimber);
  build(cloth,'蓝金帐篷与木台',fly);
  build(metal,'黄铜包角',kit.surface('metal'));
  for(const part of gear.finish())part.userData.summitCamp=true;
  const lampGlass=build(lights,'营灯',new THREE.MeshBasicMaterial({...common,toneMapped:false}),false);
  const flagMesh=build(bunting,'山风旗',standard({}));
  const stoneSurface=forest.geology.finish(standard({color:0xcac4b9}),'summit');
  const summitStone=build(rock,'登顶的最后一段石阶',stoneSurface,true,false);
  const shape=summitStone.geometry.attributes.position.array;
  // Keep only three signed short coordinates per vertex. The stone skirts
  // follow the mountain down to 7 m, so store their vertical offset at 1:8.
  const coords=new Int16Array(shape.length);
  for(const {start,end,x,y,z} of treads){
    for(let i=start;i<end;i+=3){
      coords[i]=Math.round(32767*(shape[i]-x));
      coords[i+1]=Math.round(32767*(y-shape[i+1])/8);
      coords[i+2]=Math.round(32767*(.685+z-shape[i+2]));
    }
  }
  summitStone.geometry.setAttribute('course',new THREE.BufferAttribute(coords,3,true));
  anchorSummit?.(summitStone);
  const sumac=build(shrubs,'石隙杜鹃与黄栌',standard({roughness:.89}),false,false);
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


  const updateRange=window.makeCloudRange(THREE,camp,maps);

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
  camp.userData.update=function(camera,elapsed,daylight=1,focus,span=5,direction){
    const d=camera.position.distanceTo(camp.position);
    const sec=reduced?0:elapsed;
    updateRange(camera,sec,daylight,focus,span,direction);
    const focal=camera.projectionMatrix.elements[5];
    plumes.visible=d<Math.max(38,17*focal);
    sumac.visible=d<Math.max(63,26*focal);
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
    lampStrength.value=(.154+1.48*(1-daylight))*(.985+.015*sin(sec*3.9));
    lampGlass.material.color.setRGB(1,.892+.026*sin(sec*3.2),.64);
    for(const glow of halos){
      glow.quaternion.copy(camera.quaternion);
      glow.material.opacity=.28+.55*(1-daylight)+.047*sin(3.2*sec);
    }
  };
  model.add(camp);
  return camp;
};
