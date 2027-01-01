// Miniature objects for the mountain. Positions are in the local +Z view,
// with the bottom resting on y=0. Colour-batched parts share one material.
window.createKeepsakes = function createKeepsakes(T) {
  'use strict';
  const {Group, Mesh, MeshStandardMaterial, Color, BufferGeometry, BufferAttribute, DoubleSide,
    BoxGeometry, CylinderGeometry, SphereGeometry, Vector3, TubeGeometry, CubicBezierCurve3} = T;
  const {PI, cos, sin, abs, sign, hypot} = Math, turn=PI*2, half=PI/2;
  const ink=0x17243d, navy=0x24446c, blue=0x2887df, sky=0x77d9fc,
    teal=0x098487, mint=0x45dac0, green=0x419146, lime=0x9ada47,
    paper=0xfff5d7, white=0xfffdfa, coral=0xff5c41, red=0xc93537,
    gold=0xffb624, yellow=0xffde45, plum=0x833c77, pink=0xff879f,
    brass=0xb96823, timber=0x87401f, silver=0xbcdbdf, slate=0x5d8497;
  const sides=[-1,1];
  const material=new MeshStandardMaterial({
    vertexColors:true, roughness:.60, emissive:0x201709, side:DoubleSide
  });
  const colours=new Map();

  function build(id) {
    const root=new Group();
    const actions=[];
    let points=[], normals=[], coloursRGB=[], indices=[], tilt=0;
    function flush(name,x=0,y=0,z=0) {
      if (!indices.length) return;
      const g=new BufferGeometry();
      g.setAttribute('position',new BufferAttribute(new Float32Array(points),3));
      g.setAttribute('normal',new BufferAttribute(new Float32Array(normals),3));
      g.setAttribute('color',new BufferAttribute(new Float32Array(coloursRGB),3));
      g.setIndex(indices);
      g.computeBoundingSphere();
      const part=new Mesh(g,material);
      part.name=name;
      part.position.set(x,y,z);
      part.receiveShadow=true;
      root.add(part);
      points=[]; normals=[]; coloursRGB=[]; indices=[];
      return part;
    }
    function add(g,c,x=0,y=0,z=0,rot=0) {
      const [rx,ry,rz]=Array.isArray(rot)?rot:[0,0,rot];
      if (rx) g.rotateX(rx);
      if (ry) g.rotateY(ry);
      if (rz) g.rotateZ(rz);
      const p=g.attributes.position.array, n=g.attributes.normal.array;
      const start=points.length/3;
      if (!colours.has(c)) colours.set(c,new Color(c));
      const color=colours.get(c);
      for (let i=0;i<p.length;i+=3) {
        points.push(x+p[i],y+p[i+1],z+p[i+2]);
        normals.push(n[i],n[i+1],n[i+2]);
        coloursRGB.push(color.r,color.g,color.b);
      }
      if (g.index) for (const k of g.index.array) indices.push(start+k);
      else for (let k=0;k<p.length/3;k++) indices.push(start+k);
    }
    // A bevelled cuboid with a broad flat face and smooth round edges.
    function box(c,x,y,z,w,h,d,r=0,rot=0) {
      if (!r) return add(new BoxGeometry(w,h,d),c,x,y,z,rot);
      const g=new BoxGeometry(2,2,2,5,5,5);
      const p=g.attributes.position.array, n=g.attributes.normal.array;
      r=Math.min(r,w/2,h/2,d/2);
      for (let i=0;i<p.length;i+=3) {
        const a=p[i], b=p[i+1], f=p[i+2];
        const u=a-sign(a)*.2, v=b-sign(b)*.2, q=f-sign(f)*.2, l=hypot(u,v,q);
        n[i]=u/l; n[i+1]=v/l; n[i+2]=q/l;
        p[i]=sign(a)*(w/2-r)+r*n[i];
        p[i+1]=sign(b)*(h/2-r)+r*n[i+1];
        p[i+2]=sign(f)*(d/2-r)+r*n[i+2];
      }
      add(g,c,x,y,z,rot);
    }
    function ball(c,x,y,z,w,h=w,d=w,rot=0,n=16) {
      add(new SphereGeometry(1,n,Math.max(6,n*.625|0)).scale(w,h,d),c,x,y,z,rot);
    }
    function drum(c,x,y,z,r,h,top=r,rot=0,n=20) {
      add(new CylinderGeometry(top,r,h,n),c,x,y,z,rot);
    }
    function disc(c,x,y,z,r,d,n=24) {
      drum(c,x,y,z,r,d,r,[half,0,0],n);
    }
    function wire(c,r,a,b,d,e,steps=10) {
      const path=new CubicBezierCurve3(...[a,b,d,e].map(v=>new Vector3(...v)));
      add(new TubeGeometry(path,steps,r,7,false),c);
    }
    function bar(c,r,a,b) {wire(c,r,a,a,b,b,2)}
    function grid(c,n,m,point,x=0,y=0,z=0,rot=0) {
      const g=new BufferGeometry(), v=[], faces=[];
      for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
        v.push(...point(i/n,j/m));
        if(i<n&&j<m) {
          const a=j*(n+1)+i,b=a+n+1;
          faces.push(a,a+1,b,b,a+1,b+1);
        }
      }
      g.setAttribute('position',new BufferAttribute(new Float32Array(v),3));
      g.setIndex(faces);
      g.computeVertexNormals();
      add(g,c,x,y,z,rot);
    }
    function arc(c,x,y,z,r,t,start=0,span=turn,rot=0) {
      grid(c,Math.ceil(span*(t<=.01?4:6)),t<=.01?5:7,(u,v)=>{
        const a=start+u*span, radius=r+t*cos(v*turn);
        return [radius*cos(a),radius*sin(a),t*sin(v*turn)];
      },x,y,z,rot);
    }
    function leaf(c,x,y,z,length,breadth,rot) {
      grid(c,12,8,(u,v)=>{
        const w=sin(v*PI)*breadth;
        return [w*cos(u*turn),length*v,.25*w*sin(u*turn)+.075*sin(v*PI)];
      },x,y,z,rot);
    }

    switch (id) {
      case 1: { // Bench motor and a colourful three-blade rotor.
        root.name='课间的小马达';
        box(navy,0,.068,-.038,.85,.136,.64,.043);
        box(teal,0,.145,-.086,.54,.072,.45,.024);
        box(slate,0,.277,-.094,.33,.25,.35,.043);
        disc(silver,0,.56,-.112,.247,.48);
        disc(teal,0,.56,-.326,.259,.105);
        disc(slate,0,.56,.125,.252,.043);
        disc(navy,0,.56,.157,.137,.051);
        disc(gold,0,.56,.205,.059,.138);
        for(const s of sides) {
          const c=s>0?coral:blue;
          wire(c,.025,[s*.16,.537,-.35],[s*.666,.537,-.404],
            [s*.626,.188,-.087],[s*.30,.144,-.058],16);
          drum(gold,s*.324,.159,-.056,.043,.059);
          for(let j=0;j<3;j++) disc(ink,s*.17,.474+j*.086,.148,.02,.009,10);
          disc(silver,s*.331,.067,.286,.025,.014,10);
        }
        box(gold,0,.072,.291,.235,.037,.025);
        flush('电机');
        [coral,yellow,mint].forEach((c,i)=>{
          const a=i*turn/3;
          // Twisted, broad-ended blades taper into the driven hub.
          grid(c,14,10,(u,v)=>{
            const w=(.074+.096*v)*Math.pow(sin(PI*v),.62);
            const x=w*cos(u*turn)+.108*v*v;
            return [x,.026+.424*v,w*.245*sin(u*turn)+x*.27];
          },0,0,0,a);
        });
        disc(red,0,0,.027,.089,.086);
        ball(gold,0,0,.064,.073,.073,.044);
        const rotor=flush('三叶风扇',0,.56,.269);
        actions.push(t=>{rotor.rotation.z=.27-t*3.9;});
        break;
      }
      case 2: {
        root.name='打开的书';
        const pageZ=u=>.054+.076*sin(PI*u)+.056*u;
        box(navy,0,.38,-.01,.117,.75,.143,.05);
        for(const s of sides) {
          for(const [c,l,w,h] of [[navy,-.115,.558,.384],[blue,-.087,.55,.376],
            [gold,-.064,.517,.345],[paper,-.044,.506,.341],[white,0,.498,.338]]) {
            grid(c,16,2,(u,v)=>[s*(.008+w*u),.38+h*(2*v-1)-.035*u,pageZ(u)+l]);
          }
          grid(paper,12,1,(u,v)=>[.51*s,.01+u*.67,.043+.067*v]);
          for(const a of sides)
            grid(paper,16,1,(u,v)=>[s*(.008+.5*u),.38+a*.338-.035*u,pageZ(u)-.066*v]);
          for(let j=0;j<7;j++){
            const l=j===6?.44:(j%2?.67:.71);
            grid(j===0?coral:slate,12,1,(u,v)=>{
              const a=.133+u*l;
              return [s*(.008+.498*a),.614-j*.064-.035*a+v*(j===0?.03:.014),pageZ(a)+.003];
            });
          }
        }
        box(coral,.344,.128,.19,.067,.365,.016,.007);
        break;
      }
      case 3: {
        root.name='柠檬精油';
        const tilt=-.69;
        const g=new SphereGeometry(1,32,20),p=g.attributes.position;
        for (let i=0;i<p.count;i++) {
          const h=p.getY(i), a=Math.atan2(p.getZ(i),p.getX(i));
          const radius=.342*(1+.014*cos(7*a)-.21*h**6);
          p.setXYZ(i,radius*p.getX(i),.428*h+.049*h**15,radius*p.getZ(i));
        }
        g.computeVertexNormals();
        add(g,yellow,0,.39,0,tilt);
        ball(gold,-.295,.036,0,.051,.054,.053);
        wire(timber,.022,[.257,.69,0],[.33,.794,0],[.282,.887,.014],[.315,.954,0]);
        leaf(green,.293,.84,.008,.549,.125,[.08,.19,1.37]);
        leaf(lime,.298,.836,.01,.289,.091,[.10,-.30,-.78]);
        wire(lime,.011,[.294,.84,.024],[.209,.858,.114],[.039,.919,.158],[-.168,.94,.085]);
        ball(green,.28,.722,0,.055,.034,.049,tilt,10);
        for(const [x,y] of [[-.215,.46],[-.165,.413],[-.205,.371],[.159,.316],[.18,.375]]) {
          const a=x*cos(tilt)+(y-.39)*sin(tilt), b=(y-.39)*cos(tilt)-x*sin(tilt);
          const z=.34*Math.sqrt(1-(a/.342)**2-(b/.428)**2);
          ball(gold,x,y,z,.015,.012,.014,0,8);
        }
        break;
      }
      case 4: {
        root.name='小小麦克风';
        tilt=-.43;
        drum(navy,0,.384,0,.092,.602,.152);
        drum(slate,0,.11,0,.105,.055);
        drum(gold,0,.646,0,.159,.083);
        box(ink,0,.44,.127,.09,.174,.037,.018);
        box(mint,0,.474,.149,.064,.067,.02,.009);
        ball(silver,0,.854,0,.251,.252,.251,0,24);
        for(let j=-4;j<=4;j++) {
          const y=.05*j, r=Math.sqrt(.252**2-y*y);
          arc(j===0?gold:slate,0,.854+y,0,r,j===0?.023:.009,0,turn,[half,0,0]);
        }
        for(let j=0;j<5;j++) arc(slate,0,.854,0,.251,.006,0,turn,[0,j*PI/5,0]);
        wire(ink,.026,[0,.106,0],[-.005,-.196,0],[-.283,.057,0],[-.385,-.065,0]);
        break;
      }
      case 5: {
        root.name='立方积木';
        for(const [x,y,c,symbol] of [[-.229,.226,coral,0],[.229,.226,blue,1],[0,.678,yellow,2]]) {
          box(c,x,y,0,.452,.452,.452,.055);
          box(paper,x,y,.226,.343,.343,.024,.012);
          if(symbol===0) disc(red,x,y,.25,.112,.023);
          else if(symbol===1) box(blue,x,y,.246,.176,.176,.025,.011,PI/4);
          else drum(gold,x,y-.012,.248,.139,.024,.139,[half,0,0],3);
          drum(c===yellow?gold:paper,x,y+.228,0,.092,.048);
        }
        break;
      }
      case 6: {
        root.name='一枚小芯片';
        tilt=.12;
        box(teal,0,.55,0,.847,.847,.19,.051);
        box(0x2cb874,0,.55,.1,.752,.752,.034,.015);
        for(const s of sides) for(let i=-2;i<=2;i++) {
          const p=i*.143, a=s*.473;
          box(gold,a,.55+p,0,.19,.077,.085);
          box(gold,p,.55+a,0,.077,.19,.085);
          if(i!==2){
            const d=(i+.5)*.121;
            box(mint,s*.27,.55+d,.12,.147,.018,.009);
            box(mint,d,.55+s*.27,.12,.018,.147,.009);
            disc(yellow,s*.32,.55+d,.126,.027,.017,10);
            disc(yellow,d,.55+s*.32,.126,.027,.017,10);
          }
        }
        box(ink,0,.55,.144,.467,.467,.089,.039);
        box(navy,0,.55,.192,.354,.354,.027,.012);
        for(const s of sides) for(const a of sides)
          box(a===s?sky:mint,.073*a,.55+.073*s,.209,.125,.125,.019);
        disc(white,-.185,.735,.182,.017,.028,10);
        break;
      }
      case 7: {
        root.name='小画家的调色板';
        const g=new SphereGeometry(1,36,22),p=g.attributes.position;
        for(let i=0;i<p.count;i++) {
          const x=p.getX(i), y=p.getY(i);
          p.setXYZ(i,x*.54-.152*(x>0?x**9:0),y*.45+.12*x,p.getZ(i)*.109);
        }
        g.computeVertexNormals();
        add(g,0xf7bc6c);
        ball(timber,.198,.129,.076,.096,.071,.03,.37);
        const paint=[red,coral,yellow,lime,teal,blue,plum];
        paint.forEach((c,j)=>{
          const a=1.38+j*.677;
          ball(c,.383*cos(a),.315*sin(a)+.085*cos(a),.084,.094,.075,.05,a-half,12);
        });
        bar(navy,.032,[-.025,-.47,.152],[.374,.164,.152]);
        bar(silver,.053,[.355,.132,.152],[.426,.25,.152]);
        ball(timber,.477,.327,.152,.069,.13,.063,-.51);
        ball(coral,.514,.394,.152,.053,.074,.055,-.51);
        break;
      }
      case 8: {
        root.name='嘉年华帐篷';
        drum(red,0,.062,0,.484,.096);
        for(let j=0;j<12;j++){
          const c=j%2?coral:paper;
          const panel=(u,r,y)=>[r*sin(turn*(j+u)/12),y,r*cos(turn*(j+u)/12)];
          grid(c,6,1,(u,v)=>panel(u,.458-.024*v,.084+.398*v));
          grid(c,6,2,(u,v)=>panel(u,.548-.537*v,.476+.428*v-.08*sin(PI*v)));
          grid(c,8,1,(u,v)=>panel(u,.548-.01*v,.477-(.038+.056*sin(PI*u))*v));
        }
        grid(ink,8,1,(u,v)=>[.324*(u-.5)*(1-.87*v),.093+.37*v,.466]);
        for(const s of sides) bar(gold,.02,[s*.173,.093,.471],[s*.018,.459,.471]);
        drum(gold,0,.91,0,.017,.308);
        ball(gold,0,.878,0,.06);
        grid(yellow,8,1,(u,v)=>[.248*u,1.04-.088*u-.145*(1-u)*v,.044*sin(u*turn)]);
        break;
      }
      case 9: {
        root.name='值日扫帚';
        tilt=-.59;
        drum(timber,0,.703,0,.046,.744,.038);
        drum(brass,0,1.002,0,.058,.141);
        ball(gold,0,1.079,0,.058,.047,.058);
        arc(timber,0,1.162,0,.067,.019);
        // Flared reed bundle bound with red twine.
        drum(gold,0,.232,0,.281,.403,.089,0,18);
        for(let j=0;j<18;j++){
          const a=j*turn/18;
          const stalk=(r,y)=>[r*sin(a),y,r*cos(a)];
          wire(j%2?yellow:0xe78d2a,.025,stalk(.072,.46),stalk(.121,.318),
            stalk(.193,.162),stalk(.31,.013+.017*cos(7*a)),6);
        }
        drum(red,0,.401,0,.161,.115,.115);
        drum(0x842832,0,.352,0,.17,.024,.162);
        drum(coral,0,.442,0,.133,.022);
        disc(yellow,0,.399,.141,.031,.024,10);
        break;
      }
      case 10: {
        root.name='出发的行李箱';
        box(ink,0,.841,0,.336,.132,.123,.049);
        box(gold,0,.876,0,.244,.074,.136,.031);
        box(teal,0,.47,0,1.044,.698,.415,.099);
        box(mint,0,.488,.106,1.046,.671,.247,.086);
        for(const s of sides){
          const x=.32*s;
          disc(ink,x,.119,0,.103,.145);
          disc(slate,x,.119,.071,.051,.026);
          box(timber,x,.467,.01,.112,.709,.462,.028);
          box(gold,x,.599,.252,.142,.122,.039,.018);
          box(brass,x,.599,.273,.09,.069,.011);
          for(const a of sides) box(gold,.459*s,.477+a*.269,.204,.129,.134,.092,.039);
        }
        box(paper,.039,.419,.253,.362,.261,.042,.02,-.22);
        box(sky,.039,.419,.279,.319,.216,.021,0,-.22);
        disc(gold,.111,.453,.297,.045,.019,14);
        for(const s of sides)
          drum(s<0?green:teal,-.009+.064*s,.401-.013*s,.307,.086,.017,.086,[half,0,PI-.22],3);
        break;
      }
      case 11: {
        root.name='第二遍收费';
        disc(brass,0,0,0,.516,.148,40);
        for(let j=0;j<40;j++){
          const a=j*turn/40;
          box(gold,.515*cos(a),.515*sin(a),0,.021,.039,.148,0,a);
        }
        for(const s of sides) {
          disc(gold,0,0,s*.085,.503,.046,40);
          arc(yellow,0,0,s*.092,.475,.046);
          arc(brass,0,0,s*.112,.408,.012);
          for(const x of sides) {
            bar(brass,.059,[x*.185,.248,s*.13],[0,.035,s*.13]);
            bar(paper,.046,[x*.185,.26,s*.164],[0,.043,s*.164]);
          }
          box(brass,0,-.127,s*.135,.111,.306,.051);
          box(paper,0,-.119,s*.164,.086,.303,.066);
          for(const y of [.016,-.118]){
            box(brass,0,y-.011,s*.144,.402,.074,.053);
            box(paper,0,y,s*.17,.391,.058,.059);
          }
        }
        break;
      }
      case 12: {
        root.name='鼓乐合拍';
        drum(red,0,.317,0,.45,.48);
        for(const y of [.076,.55]){
          drum(navy,0,y,0,.483,.106);
          drum(gold,0,y,0,.491,.048);
        }
        drum(paper,0,.61,0,.463,.025);
        for(let j=0;j<16;j++){
          const pin=k=>[.458*sin(k*PI/8),k%2?.475:.153,.458*cos(k*PI/8)];
          bar(yellow,.014,pin(j),pin(j+1));
          ball(gold,...pin(j),.031,.031,.031,0,8);
        }
        for(const s of sides){
          bar(brass,.027,[-.451*s,.656,.052*s],[.338*s,.971,.052*s]);
          ball(gold,.334*s,.971,.052*s,.079);
        }
        break;
      }
      case 13: {
        root.name='班级合照';
        box(timber,0,.431,0,1.092,.86,.136,.052);
        box(gold,0,.431,.059,1.073,.837,.076,.036);
        box(brass,0,.431,.094,.956,.733,.021,.009);
        box(paper,0,.431,.11,.934,.71,.022);
        box(sky,0,.447,.125,.86,.579,.014);
        disc(yellow,.269,.625,.139,.064,.012);
        for(let i=0;i<4;i++)
          ball(i%2?lime:green,-.316+i*.21,.367,.138,.114,.119+.026*i,.013,0,12);
        box(green,0,.225,.162,.856,.133,.011);
        for(let i=0;i<7;i++){
          const front=i>=4, x=.195*(front?i-5:i-1.5), y=front?.297:.482, z=front?.221:.171;
          const c=[white,coral,blue,white,mint,gold,pink][i];
          box(c,x,y-.068,z,.171,.131,.064,.031);
          ball(ink,x,y+.035,z,.083,.088,.052,0,12);
          ball(i%3===0?0xf4b482:0xffcd91,x,y+.013,z+.027,.069,.065,.049,0,12);
          ball(ink,x-.018,y+.075,z+.052,.063,.025,.024,.23,10);
          for(const s of sides) disc(ink,x+s*.026,y+.021,z+.073,.009,.006,8);
        }
        break;
      }
      case 14: {
        root.name='一封信';
        tilt=.119;
        box(0xe09a52,0,.349,0,1.081,.71,.145,.047);
        box(paper,0,.354,.047,1.066,.672,.098,.033);
        for(const s of sides){
          bar(gold,.011,[0,.392,.098],[.494*s,.056,.098]);
          bar(brass,.017,[0,.302,.11],[.51*s,.663,.11]);
        }
        grid(white,3,1,(u,v)=>[(u-.5)*1.017*v,.307+.357*v,.134-.024*v]);
        disc(red,0,.326,.143,.139,.055);
        arc(coral,0,.326,.173,.115,.016);
        for(const s of sides) ball(pink,.035*s,.329,.185,.046,.078,.023,-s*.682,12);
        break;
      }
      case 15: {
        root.name='蓝盖水瓶';
        ball(0x82ddf4,0,.73,0,.248,.205,.248,0,20);
        drum(0x82ddf4,0,.412,0,.252,.656);
        ball(teal,0,.084,0,.25,.078,.25);
        drum(sky,0,.923,0,.127,.132);
        drum(blue,0,1.024,0,.163,.157);
        drum(navy,0,.947,0,.174,.033);
        for(let j=0;j<16;j++)
          drum(0x3176c6,.159*cos(j*PI/8),1.028,.159*sin(j*PI/8),.011,.128,.011,0,6);
        for(const y of [.155,.219,.648,.715]) drum(0x69cbea,0,y,0,.259,.035);
        drum(paper,0,.433,0,.26,.317);
        drum(teal,0,.323,0,.264,.096);
        ball(blue,0,.419,.271,.072,.077,.022);
        grid(blue,4,1,(u,v)=>[(u-.5)*.132*v,.565-v*.118,.275]);
        bar(white,.019,[-.154,.637,.201],[-.154,.755,.19]);
        break;
      }
      case 16: {
        root.name='校园相机';
        box(ink,0,.33,0,1.071,.637,.462,.082);
        box(silver,0,.552,0,1.074,.172,.469,.057);
        box(navy,-.389,.33,.198,.272,.581,.183,.083);
        box(slate,.032,.645,0,.396,.206,.334,.054);
        box(ink,.032,.684,.157,.284,.132,.087,.032);
        box(white,.032,.684,.203,.221,.078,.029,.011);
        drum(coral,-.37,.673,0,.083,.073);
        disc(coral,.423,.551,.243,.038,.018);
        disc(slate,.067,.316,.269,.271,.139);
        disc(silver,.067,.316,.367,.237,.098);
        disc(ink,.067,.316,.424,.201,.061);
        disc(teal,.067,.316,.464,.155,.026);
        ball(navy,.067,.316,.481,.131,.131,.051);
        ball(white,.018,.368,.525,.039,.039,.019);
        disc(sky,.117,.289,.527,.018,.019,12);
        break;
      }
      case 17: {
        root.name='量角器';
        // A real open semicircle leaves the mountain visible in its centre.
        for(const s of sides){
          grid(yellow,48,1,(u,v)=>{
            const r=.324+.216*v;
            return [r*cos(PI*u),.052+r*sin(PI*u),s*.059];
          });
          const r=s>0?.54:.324;
          grid(gold,48,1,(u,v)=>[r*cos(PI*u),.052+r*sin(PI*u),.118*v-.059]);
        }
        box(gold,0,.047,0,1.098,.103,.139,.022);
        for(let j=1;j<36;j++){
          const a=PI*j/36, major=j%6===0, h=major?.115:j%2?.042:.074;
          const r=.521-h*.5;
          box(major?red:ink,r*cos(a),.052+r*sin(a),.066,major?.027:.013,h,.01,0,a-half);
        }
        bar(coral,.027,[0,.06,.11],[.282,.44,.11]);
        disc(ink,0,.068,.114,.066,.053);
        disc(paper,0,.068,.148,.03,.021);
        break;
      }
      case 18: {
        root.name='瞄准靶心';
        for(const s of sides)
          bar(timber,.041,[s*.311,.03,0],[s*.16,.412,0]);
        disc(navy,0,.541,0,.454,.154);
        for(let j=0;j<5;j++)
          disc(j%2?white:coral,0,.541,.091+j*.024,.423-j*.083,.03,38);
        disc(red,0,.541,.206,.04,.055,14);
        bar(gold,.029,[0,.541,.21],[.53,1.017,.472]);
        for(const s of sides){
          grid(blue,2,2,(u,v)=>{
            const a=.352+.158*u+.034*v;
            return [a+.074*s*v,.54+.91*a-.074*s*v,.218+.5*a];
          });
        }
        ball(yellow,.53,1.017,.472,.043);
        break;
      }
      case 19: {
        root.name='午睡枕头';
        tilt=.107;
        // Stuffed faces taper to the seam, with a pinch at each corner.
        function cushion(u,v,s) {
          const x=2*u-1, y=2*v-1, m=(1-x*x)*(1-y*y);
          return [.512*x*(1+.068*y**6),.381+.349*y*(1+.094*x**6),
            s*(.018+.205*Math.sqrt(Math.max(0,m)))];
        }
        for(const s of sides) {
          grid(pink,24,16,(u,v)=>cushion(u,v,s));
          for(const k of [0,1]) {
            grid(plum,24,1,(u,v)=>cushion(u,k,2*v-1));
            grid(plum,16,1,(u,v)=>cushion(k,u,2*v-1));
            for(const d of [.119,.176]) {
              grid(paper,3,16,(u,v)=>{
                const [x,y,z]=cushion(abs(k-d-.027*u),v,s);
                return [x,y,z+s*.007];
              });
            }
          }
        }
        for(const s of sides) ball(coral,s*.055,.384,.219,.07,.121,.019,-s*.705,16);
        break;
      }
      case 20: {
        root.name='一副圆眼镜';
        tilt=.196;
        wire(gold,.029,[-.098,.32,0],[-.067,.435,0],[.067,.435,0],[.098,.32,0]);
        for(const s of sides){
          const x=s*.291;
          arc(ink,x,.308,0,.232,.032);
          ball(0x8ad9df,x,.308,0,.229,.229,.044,0,22);
          for(const d of [0,.069])
            bar(white,.014,[x-.135+d,.31,.044],[x-.037+d,.443,.044]);
          box(gold,s*.534,.369,0,.083,.067,.099,.027);
          wire(navy,.029,[s*.538,.368,0],[s*.569,.362,-.569],
            [s*.512,.477,-.702],[s*.488,.176,-.788],12);
          ball(ink,s*.488,.163,-.793,.039,.052,.04);
        }
        break;
      }
      case 21: {
        root.name='跳动的音符';
        tilt=-.087;
        const grape=0x8549c5;
        for(const s of sides){
          const x=.121+s*.279, y=.254+s*.078;
          ball(grape,x-.129,y,0,.229,.143,.147,.29);
          box(grape,x,y+.36,0,.091,.759,.124,.036);
          ball(pink,x-.181,y+.066,.12,.069,.029,.016,.37,12);
        }
        for(const y of [.808,.989])
          box(y>.9?grape:0x9859db,.121,y,0,.657,.136,.131,.039,.274);
        for(const a of [0,half])
          ball(gold,-.402,.805,.037,.042,.134,.049,a,12);
        ball(yellow,-.541,.644,.057,.044);
        break;
      }
      case 22: {
        root.name='蓝色搪瓷杯';
        arc(blue,.399,.461,0,.231,.066,-.6*PI,1.2*PI);
        drum(0x155294,0,.057,0,.329,.098,.352);
        drum(blue,0,.41,0,.354,.681,.387);
        drum(navy,0,.751,0,.359,.023);
        drum(0x499ada,0,.765,0,.325,.011);
        arc(paper,0,.753,0,.375,.033,0,turn,[half,0,0]);
        drum(sky,0,.133,0,.359,.052,.363);
        ball(white,-.195,.507,.318,.032,.142,.024,-.04);
        ball(sky,-.183,.31,.321,.029,.05,.024);
        break;
      }
      case 23: {
        root.name='一棵小树';
        drum(timber,0,.323,0,.086,.62,.042,0,9);
        for(const s of sides) {
          bar(timber,.034,[0,.302,0],[s*.277,.537,.008]);
          bar(timber,.043,[0,.089,0],[s*.169,.037,.019]);
          ball(green,s*.222,.576,0,.277,.245,.223);
          ball(0x74be4a,s*.267,.692,.031,.218,.194,.191);
        }
        ball(0x5bb447,-.094,.846,-.027,.275,.285,.237);
        ball(lime,.111,.933,.011,.254,.222,.192);
        ball(0x75c944,.036,.708,.175,.234,.207,.173);
        for(const [x,y,z] of [[.212,.685,.265],[-.304,.622,.223],[-.051,.903,.215],[.096,.576,.289]])
          ball(coral,x,y,z,.056,.06,.054,0,12);
        break;
      }
      case 24: {
        root.name='雪峰';
        for(const [x,z,r,h] of [[-.114,-.087,.438,.924],[.245,.156,.331,.584],[-.32,.187,.255,.393]]){
          const shape=(u,y)=>[r*(1-y)*sin(u*turn),y*h,r*(1-y)*cos(u*turn)];
          const line=u=>.637+.067*cos(5*turn*u)+.044*sin(3*turn*u);
          grid(x>0?slate:navy,10,1,(u,v)=>shape(u,line(u)*v),x,0,z);
          grid(white,10,1,(u,v)=>shape(u,line(u)*(1-v)+v),x,0,z);
          drum(slate,x,.011,z,r,.028,r*.969,0,10);
        }
        drum(timber,-.114,.999,-.087,.014,.29);
        grid(coral,12,1,(u,v)=>[-.115+.299*u,1.135-.142*(1-u)*v-.076*u,.038*sin(u*turn)-.087]);
        break;
      }
      case 25: {
        root.name='操场上的篮球';
        tilt=-.392;
        ball(0xf57924,0,0,0,.523,.523,.523,0,36);
        arc(ink,0,0,0,.519,.021,0,turn,[half,0,0]);
        arc(ink,0,0,0,.519,.021,0,turn,[0,half,0]);
        for(const s of sides) {
          grid(ink,48,6,(u,v)=>{
            const a=u*turn, b=.488+.684*sin(a)**2+.038*sin(v*turn);
            const r=.517+.018*cos(v*turn);
            return [s*r*sin(b),r*cos(b)*sin(a),r*cos(b)*cos(a)];
          });
        }
        break;
      }
      case 26: {
        root.name='舞台聚光灯';
        drum(ink,0,.075,0,.333,.118,.284);
        drum(gold,0,.115,0,.309,.036);
        drum(slate,0,.221,0,.074,.161);
        box(navy,0,.29,0,.877,.101,.101,.039);
        for(const s of sides){
          box(slate,.389*s,.49,0,.089,.48,.084,.027);
          drum(gold,.412*s,.69,0,.074,.114,.074,[0,0,half]);
        }
        disc(ink,0,.69,0,.356,.701);
        for(const z of [-.342,-.214,-.086]) disc(navy,0,.69,z,.372,.047);
        disc(gold,0,.69,.336,.362,.067);
        disc(brass,0,.69,.378,.316,.048);
        ball(yellow,0,.69,.413,.299,.299,.063,0,24);
        ball(paper,0,.69,.451,.203,.203,.034);
        for(const s of sides){
          box(navy,0,.69+.362*s,.49,.479,.032,.272,.015,[-s*.436,0,0]);
          box(navy,.362*s,.69,.49,.032,.479,.272,.015,[0,s*.436,0]);
        }
        break;
      }
      case 27: {
        root.name='茶花';
        const wine=0x9d2345, rose=0xd93d59, blush=0xf9889b;
        bar(0x416a36,.038,[-.12,0,0],[.06,.63,0]);
        leaf(0x297049,-.075,.16,.025,.49,.12,1.12);
        leaf(0x4b8c4e,-.018,.29,.038,.48,.127,-1.08);
        ball(wine,.06,.66,0,.43,.44,.13);
        for(const [count,r,z,width,length,colour] of [[9,.282,.075,.171,.235,rose],[7,.188,.146,.138,.18,0xeb5771],[5,.109,.192,.096,.133,blush]]){
          for(let i=0;i<count;i++){
            const angle=turn*i/count+z*4;
            ball(colour,.06+r*cos(angle),.66+r*sin(angle),z,width,length,.07,angle-half);
          }
        }
        ball(0xdf8027,.06,.66,.251,.115,.115,.064);
        for(let i=0;i<10;i++){
          const angle=turn*i/10;
          ball(yellow,.06+.075*cos(angle),.66+.075*sin(angle),.29,.023,.024,.021,0,12);
        }
        ball(gold,.06,.66,.31,.039,.039,.024,0,12);
        break;
      }
      case 28: {
        root.name='两支话筒';
        for(const [side,body,band] of [[-1,0x65346c,0xffbccc],[1,navy,sky]]){
          const rotate=-side*.34;
          const position=(distance,z)=>[side*.33-sin(rotate)*distance,.6+cos(rotate)*distance,z];
          const handle=position(-.25,0),grille=position(.20,0);
          drum(body,...handle,.107,.62,.143,rotate);
          drum(band,...position(.059,0),.155,.096,.15,rotate);
          ball(silver,...grille,.177,.187,.165,rotate,24);
          arc(slate,...grille,.155,.013,0,turn,[half,0,rotate]);
          ball(white,...position(.263,.126),.072,.032,.021,rotate,12);
          ball(band,...position(-.17,.125),.041,.052,.024,rotate,12);
        }
        break;
      }
    }
    flush(root.name);
    // Normalize once. Keep moving parts in their local pivot coordinates.
    const lo=new Vector3(Infinity,Infinity,Infinity), hi=new Vector3(-Infinity,-Infinity,-Infinity);
    for(const m of root.children){
      if(tilt) m.geometry.rotateZ(tilt);
      m.geometry.computeBoundingBox();
      lo.min(m.geometry.boundingBox.min.clone().add(m.position));
      hi.max(m.geometry.boundingBox.max.clone().add(m.position));
    }
    const scale=1.082/Math.max(hi.x-lo.x,hi.y-lo.y,hi.z-lo.z);
    const anchor=new Vector3((lo.x+hi.x)*.5,lo.y,(lo.z+hi.z)*.5);
    for(const m of root.children){
      m.position.sub(anchor).multiplyScalar(scale);
      m.geometry.scale(scale,scale,scale);
    }
    return {root, update(t){for(const action of actions) action(t)}};
  }
  return build;
};
