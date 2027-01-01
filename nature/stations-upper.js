// All positions are in the local space of the four original Blender stations.
window.refineUpperStations = function({model, kit}) {
  const brass=0xcc9142, gold=0xf1be63, iron=0x304356, ink=0x182836, cream=0xfff1d0;
  const oak=0x99542e, walnut=0x63351f, midnight=0x173b62, blue=0x206998, ruby=0xb53d32;
  const {PI,sin,cos}=Math, tau=2*PI, signs=[-1,1];

  function gallery({box,rod,face,ball,ring}) {
    // Segmented clay tiles follow the gallery's single slope and upturned ends.
    const tiles=[0x336188,0x2a5779,0x336888,0x285271,0x3f7296];
    for(let col=-12;col<=12;col++){
      const x=-.85+.208*col, rise=.104*(col/12)**6;
      for(let row=0;row<6;row++){
        const z=.385-(row+.5)*.308, y=2.92+rise+(.375-z)*.13;
        box(tiles[(col*col+row*3+((col+12)*row))%5],x,y,z,.205,.037,.307,'tile',.093);
        rod(0x427ba0,[x,y+.006,z-.157],[x,y-.026,z+.153],.041,.05,'tile');
      }
      rod(brass,[x,2.92+rise,.37],[x,2.92+rise,.427],.05,.054,'metal');
      rod(midnight,[x,2.92+rise,.425],[x,2.92+rise,.436],.033,.033,'tile');
      box(oak,x,2.751,.17,.082,.108,.42,'wood');
    }

    // The painted triptych stays in front of three timber window bays.
    for(const x of [-2.31,-.85,.61]){
      for(const s of signs){
        box(oak,x+s*.703,1.69,-1.135,.073,1.99,.093,'wood');
        box(walnut,x,1.67+s*.973,-1.135,1.44,.08,.092,'wood');
        box(brass,x+s*.518,.834,-.445,.022,.155,.023,'metal');
        for(const y of [.965,2.157])
          ball(gold,x+s*.606,y,-.346,.022,.022,.015,'metal',6);
      }
      for(let j=-2;j<=2;j++) box(0x8e512f,x+j*.226,1.68,-1.135,.026,1.89,.034,'wood');
      for(const y of [.94,1.42,1.91,2.367])
        box(0xa46639,x,y,-1.13,1.345,.026,.042,'wood');
      box(walnut,x,.388,-.822,1.455,.717,.701,'wood');
      box(0xc68b53,x,.744,-.817,1.457,.06,.791,'wood');
      for(const s of signs) for(const y of [.247,.542]){
        box(oak,x+.346*s,y,-.463,.676,.268,.055,'wood');
        box(0xbc7d44,x+.346*s,y,-.426,.559,.171,.021,'wood');
        ball(brass,x+.346*s,y,-.386,.046,.044,.04,'metal',7);
      }
      box(walnut,x,.833,-.437,1.06,.132,.046,'wood');
      box(0xe9bd7d,x,.835,-.407,.474,.088,.022,'metal');
      for(const v of signs)
        rod(walnut,[x+v*.198,.835,-.4],[x+v*.198,.835,-.389],.011,.011,'metal',6);
      for(let j=0;j<3;j++){
        const pigment=x<-1?[0x154889,0x2b80a7,0x69d3e7]:x<0?[0xcc4f19,0xe98b28,0xffca49]:[0x583e80,0x715cb1,0xaba7e0];
        box(pigment[j],x+(j-1)*.092,.835,-.391,.085,.052,.012);
      }
    }
    for(const x of [-3.12,1.42]){
      for(const z of [-.12,-1.16]){
        for(const y of [.28,2.535])box(walnut,x,y,z,.208,.105,.208,'wood');
        for(const y of [.323,2.507])box(brass,x,y,z,.216,.028,.216,'metal');
      }
      for(const y of [.55,1.18,2.28])box(oak,x,y,-.64,.09,.076,1.02,'wood');
      for(let j=0;j<4;j++)box(oak,x,1.414,-.963+j*.215,.035,1.71,.034,'wood');
      box(walnut,x,2.678,.29,.12,.084,.61,'wood');
      rod(brass,[x,2.67,.503],[x,2.453,.503],.014,.014,'metal');
      rod(cream,[x,2.115,.503],[x,2.423,.503],.118,.118,'glow');
      for(const y of [2.105,2.439]){
        rod(iron,[x,y-.029,.503],[x,y+.029,.503],.149,.149,'metal');
        rod(brass,[x,y-.008,.503],[x,y+.008,.503],.156,.156,'metal');
      }
      for(let j=0;j<8;j++){
        const a=j*PI/4, X=x+.115*cos(a), z=.503+.115*sin(a);
        rod(walnut,[X,2.13,z],[X,2.415,z],.009,.009,'wood',5);
      }
    }
    // Desk joinery, watercolour blocks, an rolled painting and pigment drawers.
    box(oak,-1.3,.553,.855,1.92,.147,.11,'wood');
    for(const x of [-1.95,-1.3,-.65]){
      box(0xcd8952,x,.557,.917,.593,.127,.058,'wood');
      ball(brass,x,.561,.968,.036,.028,.029,'metal',7);
    }
    for(let j=0;j<6;j++){
      const x=-.705+.105*(j%3), z=.576+Math.floor(j/3)*.184;
      const dye=[0x992c24,0xde8a21,0xfacf59,0x1f6a57,0x204f9e,0x553e89][j];
      ball(dye,x,.803,z,.049,.014,.056);
    }
    for(let i=0;i<3;i++){
      const x=-2.111+i*.021;
      box([0xb54231,0x1e6259,midnight][i],x,.775+i*.059,.605,.447,.057,.418,'cloth',0,.06*i);
      box(cream,x,.773+i*.059,.61,.43,.029,.421,'paint',0,.06*i);
    }
    box(oak,-2.578,1.368,1.213,.175,.067,.158,'wood');
    rod(brass,[-2.578,1.37,1.28],[-2.578,1.37,1.335],.026);
    // A stool and a portable paint chest in the open bay at the right.
    for(const s of signs)for(const v of signs)
      rod(oak,[.392+.214*s,.011,1.009+.197*v],[.392+.139*s,.438,1.009+.143*v],.035,.046,'wood');
    rod(0xc7864b,[.392,.433,1.009],[.392,.512,1.009],.307,.306,'wood',16);
    ring(walnut,.392,.208,1.009,.244,.018,'wood');
    box(oak,1.843,.18,.899,.861,.321,.55,'wood');
    box(0xc78a54,1.843,.364,.899,.9,.078,.593,'wood');
    for(const x of [1.564,2.122])box(brass,x,.33,1.192,.067,.157,.031,'metal');
    for(let j=0;j<5;j++){
      const x=1.555+j*.14;
      rod(cream,[x,.46,.722],[x+.024,.46,1.074],.052,.052,'cloth');
      rod(ruby,[x+.011,.46,.883],[x+.015,.46,.924],.055,.055,'cloth');
    }
    // Fallen ginkgo fans and river pebbles on the surface of the existing pot.
    for(let j=0;j<25;j++){
      const a=j*2.395, d=.16+(j%6)*.068;
      const x=2.47+d*cos(a), z=-.22+d*sin(a);
      ball([0x8b8d68,0x858575,0xc1af91,0x799149][j%4],x,.587,z,.068,.047,.059,'stone',6);
      if(j%2)face(0xf2bf39,[x,.612,z],[x+.092,.659,z-.052],[x+.118,.67,z+.036],null,'cloth');
    }
  }

  function birthday({box,rod,face,ball,ring}) {
    const pole=(x,y,z,r,h,c,k='metal')=>rod(c,[x,y,z],[x,y+h,z],r,r,k,12);
    // String lights clear the existing lettering on the pennants.
    function wire(i){
      const x=i*.25;
      return [x,3.48+.346*(x/3)**2,-.632+.208*(1-(x/3)**2)];
    }
    for(let i=-12;i<12;i++){
      const a=wire(i), b=wire(i+1);
      rod(iron,a,b,.012,.012,'metal',5);
      if(i%2){
        const [x,y,z]=a;
        pole(x,y-.067,z,.026,.076,brass);
        ball(cream,x,y-.116,z,.061,.078,.061,'glow',8);
      }
    }
    for(const s of signs){
      for(const y of [.292,.373,3.54,3.746])
        pole(3*s,y,-.64,.082,.045,midnight);
      // Ceramic side plates, pastries, a fork and a warm drink.
      const x=s*1.186, z=.542;
      pole(x,.941,z,.201,.024,cream,'paint');
      ring(blue,x,.97,z,.174,.011,'paint');
      for(let j=0;j<3;j++){
        const X=x+.071*cos(j*tau/3), Z=z+.071*sin(j*tau/3);
        const c=[0xe58f85,0xd29a39,0x93b862][j];
        for(let m=0;m<3;m++)
          ball(m===1?cream:c,X,.978+.023*m,Z,.062,.023,.061,'paint',8);
      }
      const X=s*1.586;
      rod(blue,[X,.94,z],[X,1.135,z],.083,.104,'paint',12);
      ring(gold,X,1.136,z,.102,.009);
      pole(X,1.131,z,.096,.007,0x744028,'paint');
      ring(blue,X+s*.102,1.047,z,.056,.013,'paint','z',10);
      box(brass,s*1.429,.955,z,.022,.017,.258,'metal');
      for(let j=-1;j<=1;j++)box(brass,s*1.429+.018*j,.955,z-.127,.011,.015,.093,'metal');
    }

    // Pleated scallops hang below the original blue and gold table edge.
    const point=(i,top)=>{
      const t=i*PI/4;
      return [-1.739+3.478*i/40,top ? .736 : .543+.097*cos(t),.882+.022*sin(2*t)];
    };
    for(let j=0;j<40;j++){
      const a=point(j,false), b=point(j+1,false);
      face([blue,midnight,0x1b5175,0x1a5c81][j%4],a,b,point(j+1,true),point(j,true),'cloth');
      rod(gold,a,b,.011,.011,'cloth',5);
      if(j%8===4)ball(gold,a[0],a[1]-.026,a[2],.019,.046,.019,'cloth',6);
    }

    // Folded double-loop bows on the eight existing packages.
    for(const [x,y,z,size,c] of [
      [-2.27,.624,.26,.85,blue],[-2.88,.451,.67,.66,gold],[-1.895,.398,.92,.61,cream],
      [2.267,.535,.31,.76,gold],[2.888,.535,.577,.73,cream],[1.97,.398,1.05,.58,ruby],
      [-1.392,1.348,-.009,.61,cream],[1.392,1.348,-.009,.61,cream]
    ]){
      for(const s of signs){
        let last;
        for(let j=0;j<=10;j++){
          const a=j*tau/10;
          const p=[x+s*size*(.128-.124*cos(a)),y+size*(.045+.067*(1-cos(a))+.072*sin(a)),z+.041*size*sin(a)];
          if(last){
            const back=q=>[q[0],q[1],q[2]-.094*size];
            face(c,last,p,back(p),back(last),'cloth');
          }
          last=p;
        }
        face(c,[x,y+.05,z],[x+s*.072,y+.057,z],[x+s*.216*size,y+.013,z+.246*size],[x+s*.128*size,y+.016,z+.214*size],'cloth');
      }
      ball(c,x,y+.052,z-.017,.071*size,.068*size,.073*size,'cloth',8);
    }

    // Twisted piping around each tier. Berry centres follow the two
    // different angular offsets in the original cake mesh.
    for(const [r,top,n,phase] of [[.708,1.631,8,0],[.465,2.095,7,.068]]){
      for(let j=0;j<n;j++){
        const angle=tau*j/n+phase,x=r*sin(angle),z=.117-r*cos(angle);
        for(let i=0;i<16;i++){
          const t=(i+.5)/16,h=(t-.5)*1.71,d=.0765*Math.sqrt(1-h*h),a=i*2.399+angle;
          ball(0xffc980,x+d*sin(a),top-.102+.102*h,z+d*cos(a),.0048,.007,.0048,'paint',4);
        }
        for(let i=0;i<5;i++){
          const a=tau*i/5+angle;
          const p=(s,b)=>[x+s*sin(a)+b*cos(a),top+.009+s*.35,z-s*cos(a)+b*sin(a)];
          face(i%2?0x529135:0x3b792e,p(0,0),p(.036,.017),p(.083,0),p(.036,-.017));
        }
        const b=angle+Math.PI/n,cx=r*sin(b),cz=.117-r*cos(b),base=top-.135;
        for(let i=0;i<7;i++){
          const pts=[];
          for(let k=0;k<=4;k++){
            const f=k/4,a=tau*i/7+f*1.67,e=.069*(1-f*f);
            pts.push([cx+e*sin(a)+.018*f*f,base+.135*f,cz+e*cos(a)]);
            if(k)rod(i%2?0xfff4de:0xffe4c3,pts[k-1],pts[k],.041-.036*(f-.25),.041-.036*f,'paint',5,false);
          }
        }
      }
    }
    // Fine icing and the little sugar pearls around the two tiers.
    for(const [r,y,count] of [[.796,1.242,36],[.554,1.699,28]]){
      for(let j=0;j<count;j++){
        const a=tau*j/count;
        ball(j%4?cream:gold,r*cos(a),y,.115+r*sin(a),.025,.026,.025,'paint',6);
      }
    }
    for(const [x,z] of [[-.144,.056],[.144,.056],[0,.203],[-.292,.205],[.292,.205]]){
      for(let i=0;i<3;i++)pole(x,1.99+.081*i,z,.039,.017,cream,'paint');
    }
  }

  function basketball({box,rod,ring,ball,face}) {
    // Wood grain is fitted between the existing court paint, logo and baselines.
    const maple=[0xffc476,0xffcf8a,0xf6b461,0xeaa156,0xeeb471];
    for(let j=0;j<24;j++){
      const z=(j-12)*.125, span=Math.abs(j-11.5)<4?1.665:2.863;
      for(const s of signs){
        const start=Math.abs(j-11.5)<4 ? .432 : .014;
        let x=start, i=0;
        while(x<span){
          const u=Math.min(span,x+(i===0 ? .425+.23*(j%3) : 1.07));
          face(maple[(j*7+i*2+s+1)%5],[s*x,.089,z],[s*u,.089,z],[s*u,.089,z+.122],[s*x,.089,z+.122],'maple');
          x=u;i++;
        }
      }
    }

    for(const s of signs){
      // Hoop frame, brackets, bolted plate and cross bracing.
      for(const v of signs){
        const x=2.787*s;
        box(iron,x,1.352,v*.437,.077,.576,.025,'metal');
        box(iron,x,1.357+v*.277,0,.077,.027,.889,'metal');
        rod(iron,[s*3.433,.713,v*.117],[s*2.834,1.433,v*.323],.019,.019,'metal');
        box(brass,x+s*.06,1.435,v*.323,.028,.09,.095,'metal');
        rod(iron,[s*2.699,1.188,v*.077],[s*2.597,1.23,v*.112],.014,.014,'metal');
        for(const y of [1.17,1.545])ball(brass,s*2.734,y,v*.366,.012,.022,.022,'metal',6);
      }
      box(ruby,2.708*s,1.211,0,.046,.106,.189,'metal');
      box(iron,s*3.43,.201,0,.264,.053,.344,'metal');
      for(const v of signs)for(const t of signs)
        rod(brass,[s*3.43+v*.169,.161,.172*t],[s*3.43+v*.169,.19,.172*t],.021,.021,'metal',6);

      // Short floodlight masts just outside the back corners of the playing area.
      const x=2.639*s, z=-1.792;
      box(iron,x,.058,z,.272,.116,.265,'metal');
      rod(iron,[x,.111,z],[x,1.968,z],.055,.038,'metal');
      rod(brass,[x,1.834,z],[x,1.892,z],.054,.054,'metal');
      box(iron,x,1.993,z,.641,.334,.126,'metal',.21);
      box(midnight,x,2.152,z+.074,.674,.031,.209,'metal',.21);
      for(let j=-2;j<=2;j++)for(const dy of [-.068,.068])
        box(cream,x+j*.117,2+dy,z+.071+.2*dy,.091,.101,.034,'glow',.21);

      // Wood slats behind the benches, team towels and bottle labels.
      for(const v of signs)
        box(iron,1.52*s+v*.306,.244,-2.067,.038,.372,.043,'metal');
      for(const y of [.324,.414])
        box(oak,1.52*s,y,-2.057,.899,.069,.039,'wood');
      for(const X of [1.5,1.669])
        rod(cream,[s*X,.298,-1.93],[s*X,.351,-1.93],.062,.062,'paint');
      for(const y of [.334,.496])
        box(s<0?blue:gold,1.833*s,y,-2.019,.193,.025,.043,'cloth');
      box(cream,1.833*s,.42,-2.025,.184,.206,.034,'cloth');
      box(cream,1.833*s,.514,-2.061,.184,.043,.091,'cloth');
    }

    // The spare balls sit on a two-rail trolley. The other side holds a drinks cooler.
    const cx=-3.427;
    for(const v of signs){
      const z=.827+v*.407;
      box(iron,cx,.267,z,.325,.045,.035,'metal');
      for(const s of signs){
        const x=cx+s*.131;
        box(iron,x,.211,z,.034,.308,.031,'metal');
        rod(ink,[x-.029,.064,z],[x+.029,.064,z],.056,.056,'metal',8);
        box(brass,x,.376,z,.044,.043,.044,'metal');
      }
      for(const y of [.129,.338])box(iron,cx+v*.104,y,.827,.022,.027,.814,'metal');
    }
    for(let i=-1;i<=1;i++){
      const z=.827+i*.262;
      ball(0xd46025,cx,.222,z,.124,.124,.124,'paint',10);
      for(const axis of ['x','y','z'])ring(0x602c1c,cx,.222,z,.124,.006,'paint',axis,12);
    }
    box(blue,3.421,.216,.82,.424,.399,.702);
    box(cream,3.421,.421,.82,.447,.084,.719);
    box(iron,3.421,.293,1.184,.193,.042,.056,'metal');
    for(let i=0;i<3;i++){
      const z=.601+i*.214;
      rod(cream,[3.427,.457,z],[3.427,.616,z],.052,.069,'paint');
      rod(blue,[3.427,.521,z],[3.427,.576,z],.062,.067);
    }
  }

  function theater({box,rod,ball,ring,face}) {
    // Fit the three curved rows of the canopy to the Blender dome and leave
    // the gold radial ribs, light bulbs and finial visible.
    const radii=[[.192,.093,4.024],[1.716,.832,3.953],[2.808,1.361,3.722],[3.189,1.546,3.498]];
    const covers=[[0x173965,0x20436e],[0x265185,0x30649b],[0x3f83ad,0x468bb1]];
    function dome(i,a){
      const [x,z,y]=radii[i];
      return [x*cos(a),y,z*sin(a)];
    }
    for(let i=0;i<3;i++)for(let j=0;j<64;j++){
      const a=tau*j/64, b=tau*(j+1)/64;
      const p=dome(i+1,a), q=dome(i+1,b);
      face(covers[i][Math.floor(j/4)%2],dome(i,a),p,q,dome(i,b),'cloth');
      rod(i===0?brass:gold,p,q,.011,.011,'metal',5);
      if(i===2&&j%4===2)
        ball(gold,p[0],p[1]+.01,p[2],.046,.042,.043,'metal',7);
    }
    // The velvet hangs off a curved rail. Pleats bunch together at the
    // top and open slightly under their own weight above the stitched hem.
    const folds=19,segments=folds*10,rows=9;
    function curtain(i,row){
      const t=row/rows, u=i/segments, h=2*u-1;
      const x=h*(2.506+.068*(1-t));
      const a=tau*folds*u+.41*sin(6*h)+.37*sin(1.56*t+10*h);
      const z=-1.409*Math.sqrt(1-.684*h*h)+(.053+.014*(1-t))*cos(a)+.011*sin(2*a);
      return [x,.049+3.091*t+.026*(1-t)*sin(a+.7),z];
    }
    for(let i=0;i<segments;i++){
      let a=curtain(i,0),b=curtain(i+1,0);
      rod(0x284680,a,b,.01,.01,'cloth',4,false);
      for(let j=1;j<=rows;j++){
        const c=curtain(i+1,j),d=curtain(i,j);
        face(0x164881,a,b,c,d,'cloth');
        a=d;b=c;
      }
    }

    // An apron of fitted maple boards follows the curved front of the stage.
    const edge=z=>Math.min(2.76,3.67*Math.sqrt(Math.max(0,1-((z-.04)/1.814)**2)));
    const tones=[0xbc7a45,0xc58b54,0xb76c3f,0xc88d57,0xbf8148];
    for(let j=0;j<19;j++){
      const z=-1.487+.17*j, t=z+.168, x=edge(z), u=edge(t);
      for(const s of signs){
        const joint=s*(.28+(j*3%7)*.116);
        face(tones[(2*j+1+s)%5],[0,.021,z],[joint,.021,z],[joint,.021,t],[0,.021,t],'maple');
        face(tones[(j+2+s)%5],[joint,.021,z],[s*x,.021,z],[s*u,.021,t],[joint,.021,t],'maple');
        rod(brass,[s*x,.026,z],[s*u,.026,t+.002],.017,.017,'metal',5);
      }
    }
    box(brass,0,.023,1.746,2.5,.04,.047,'metal');

    for(const s of signs){
      const x=s*2.447;
      // Exposed drivers, vent slats and brass corner fasteners.
      for(const [y,r] of [[.179,.116],[.393,.057]]){
        rod(ink,[x,y,1.219],[x,y,1.255],r,r*.879,'metal',14);
        ring(iron,x,y,1.254,r*.78,.012,'metal','z',14);
        ball(0x546579,x,y,1.263,r*.363,r*.363,.028,'metal',8);
      }
      for(const y of [.051,.46])for(const v of signs)
        ball(brass,x+v*.18,y,1.242,.018,.018,.015,'metal',6);
      for(let j=-2;j<=2;j++)box(iron,x+.046*j,.514,.996,.022,.014,.203,'metal');
      // Gold tieback cords and tassels on the original drapes.
      for(const v of signs){
        const X=x+v*.064;
        rod(gold,[x,1.318,.825],[X,1.055,.913],.018,.017,'cloth',6);
        rod(gold,[X,1.071,.913],[X,.941,.919],.024,.057,'cloth');
        ball(brass,X,1.072,.913,.031,.034,.031,'metal',6);
      }
      // Adjustable downlights straddle the apron, clear of the microphone.
      const lamp=s*1.766;
      box(iron,lamp,.079,1.466,.306,.107,.191,'metal');
      for(const v of signs) box(iron,lamp+v*.132,.177,1.466,.026,.176,.059,'metal');
      rod(ink,[lamp,.183,1.552],[lamp,.315,1.377],.115,.13,'metal',12);
      rod(cream,[lamp,.315,1.377],[lamp,.324,1.363],.105,.105,'glow',12);
      // Snowflake pendants sit in the gaps between the existing stars.
      const sx=s<0?-.97:.941, sy=s<0?2.357:1.912;
      rod(gold,[sx,3.149,-.801],[sx,sy+.207,-.801],.007,.007,'metal',5);
      for(let i=0;i<6;i++){
        const a=tau*i/6, pos=r=>[sx+r*sin(a),sy+r*cos(a),-.801];
        rod(cream,pos(0),pos(.219),.011,.011,'glow',5);
        for(const v of signs){
          const p=pos(.126), b=a+v*.72;
          rod(cream,p,[p[0]+.083*sin(b),p[1]+.083*cos(b),p[2]],.009,.009,'glow',5);
        }
      }
    }

    // Stage piano with an X stand, two octaves, pedals and a padded bench.
    const px=-1.177;
    for(const s of signs){
      rod(iron,[px+.446*s,.045,.075],[px-.443*s,.739,.075],.034,.033,'metal');
      for(const y of [.056,.712])box(ink,px+.443*s,y,.075,.062,.067,.452,'metal');
      for(const v of signs)box(walnut,px+.266*s,.247,-.538+v*.134,.053,.441,.053,'wood');
    }
    box(0x37293b,px,.482,-.538,.661,.114,.371,'cloth');
    box(ink,px,.787,.075,1.329,.133,.447,'metal');
    for(let i=0;i<15;i++){
      const x=px+.077*(i-7);
      box(cream,x,.869,.038,.072,.038,.267);
      if([0,1,3,4,5].includes(i%7)&&i!==14)
        box(ink,x+.038,.905,.091,.04,.047,.142);
    }
    for(let i=-2;i<=2;i++)box(i===0?ruby:iron,px+i*.072,.866,.241,.046,.025,.037,'metal');
    for(const x of [px-.065,px+.065])box(brass,x,.053,-.13,.06,.077,.164,'metal');
    // Kick, toms, brass cymbals and tuning hardware.
    const redwood=0x953f2f, drumX=1.167;
    rod(redwood,[drumX,.35,-.147],[drumX,.35,.319],.331,.331,'wood',18);
    rod(cream,[drumX,.35,.318],[drumX,.35,.346],.326,.326,'cloth',18);
    ring(iron,drumX,.35,.351,.32,.029,'metal','z');
    ring(brass,drumX,.35,.354,.243,.008,'metal','z');
    for(let j=0;j<8;j++){
      const a=j*PI/4,x=drumX+.333*sin(a), y=.35+.333*cos(a);
      rod(brass,[x,y,-.144],[x,y,.304],.014,.014,'metal',5);
    }
    for(const s of signs){
      const x=drumX+s*.239, X=drumX+s*.58, y=s===1?1.286:1.113;
      rod(iron,[x,.496,.062],[x,.755,.062],.024,.024,'metal');
      rod(redwood,[x,.694,.062],[x,.916,.062],.191,.205,'wood',14);
      rod(cream,[x,.914,.062],[x,.934,.062],.2,.2,'cloth',14);
      for(const h of [.705,.925])ring(brass,x,h,.062,.201,.015,'metal','y',14);
      for(let i=0;i<3;i++){
        const a=tau*i/3;
        rod(iron,[X,.314,-.047],[X+.19*cos(a),.025,-.047+.222*sin(a)],.017,.017,'metal',6);
      }
      rod(iron,[X,.122,-.047],[X,y+.056,-.047],.019,.014,'metal');
      rod(gold,[X,y,-.047],[X,y+.058,-.047],.254,.052,'metal',16);
      ball(ink,X,y+.073,-.047,.03,.032,.03,'metal',7);
    }
    // Mesh head and cable on the original microphone.
    ball(iron,.215,1.47,.317,.094,.099,.096,'metal');
    ring(brass,0,.941,.315,.042,.009);
    const cable=[[0,.033,.415],[-.257,.033,.519],[-.636,.032,.732],[-1,.032,.711],[-1.882,.032,.902],[-2.315,.032,.939]];
    for(let i=1;i<cable.length;i++)rod(ink,cable[i-1],cable[i],.015,.015,'paint',6);
  }

  const stations={5:gallery,6:birthday,7:basketball,8:theater};
  for(const [id,build] of Object.entries(stations)){
    const station=model.children.find(o=>o.name.startsWith('Station_0'+id));
    if(!station)continue;
    const detail=kit(station,'山间活动 · '+id);
    build(detail);
    detail.finish();
  }
};
