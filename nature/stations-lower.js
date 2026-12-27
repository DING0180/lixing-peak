// Local coordinates of the four lower stops in the mountain model.
// Retain the sculpted students, registration desk, cooking fire, class flag and letter.
window.refineLowerStations = function({model, THREE:T, forest, kit}) {
  const stations = [];
  model.traverse(o=>{
    const match=/^Station_0([1-4])_/.exec(o.name);
    if(match)stations[+match[1]]=o;
  });
  const sides=[-1,1], pi=Math.PI;
  const beam=0x75432d, oak=0xab693b, cedar=0x925030, umber=0x502920;
  const brass=0xca9144, ink=0x233e49, blue=0x2f6078, paper=0xffedc4, vermilion=0xb33d27;
  const wood='wood', metal='metal', cloth='cloth', stone='stone';

  // Preserve the imported curved ridges, glazed tile rolls and scalloped awning.
  // Only their stripped-down, untextured blues need to match the new roof finish.
  function glaze(group,endName,colors,edge) {
    const mesh=group.children.find(o=>o.name.endsWith(endName)), g=mesh?.geometry;
    if(!g?.attributes.color)return;
    const color=g.attributes.color.clone(), c=new T.Color();
    for(let i=0;i<color.count;i++) {
      const chosen=colors[c.fromBufferAttribute(color,i).getHex()] ?? edge?.(g.attributes.position,i);
      if(chosen===undefined)continue;
      c.setHex(chosen);
      color.setXYZ(i,c.r,c.g,c.b);
    }
    g.setAttribute('color',color);
  }
  function planter({box,rod,ball,face},x,y,z,w,flowers) {
    box(beam,x,y+.16,z,w-.06,.27,.39,wood);
    for(const s of sides){
      box(oak,x,y+.17,z+s*.205,w,.105,.04,wood);
      box(cedar,x,y+.28,z+s*.205,w,.085,.04,wood);
      box(umber,x+s*(w/2-.06),y+.17,z,.072,.34,.47,wood);
      box(brass,x+s*(w/2-.06),y+.25,z+.24,.03,.03,.02,metal);
    }
    box(0x483429,x,y+.31,z,w-.15,.026,.34,stone);
    for(let i=0;i<9;i++) {
      const u=x+w*(i-4)/11,v=z+Math.sin(i*4)*.105,h=y+.49+.13*(1+Math.cos(i*4));
      rod(0x465b31,[u,y+.3,v],[u,h,v],.011,.007,'paint',5);
      for(let j=0;j<7;j++) {
        const a=j*2.4+i,l=.125+.077*Math.sin(i+j*4),dx=Math.cos(a),dz=Math.sin(a);
        const p=[u,y+.32,v],tip=[u+dx*l,h-.07+j*.012,v+dz*l];
        const b=[u+dx*l*.35,h-.15,v+dz*l*.35];
        for(const s of sides)
          face(s<0?0x56713e:0x829445,p,[b[0]-s*dz*.05,b[1],b[2]+s*dx*.05],tip);
      }
      const col=flowers[i%flowers.length];
      for(let j=0;j<6;j++) {
        const a=j*pi/3,dx=Math.cos(a),dz=Math.sin(a);
        face(col,[u,h-.03,v],[u+.055*dx-.032*dz,h+.012,v+.055*dz+.032*dx],
             [u+.085*dx,h+.034,v+.085*dz],[u+.055*dx+.032*dz,h+.012,v+.055*dz-.032*dx]);
      }
      ball(0xffb536,u,h+.008,v,.033,.028,.033,'paint',6);
    }
  }

  function gate(group) {
    const k=kit(group,'山门 · 飞檐花窗与报到处'), {box,rod,ball,face,ring}=k;
    glaze(group,'_gate',{0x165cc1:0x264b60,0x1655a9:0x314e59,0x1656b5:0x2c536b,
      0x409af4:0x50788b,0x327cd8:0x436f8a,0x2670ee:0x376276,0x358ee2:0x466c78,
      0xc4ecff:0xaac4bc,0xb8def0:0x98b1b3,0xde9045:0xb67742,0xb5652e:0x945127,
      0xffe1a1:0x234958,0x3582bc:0x356c77});
    // The inscription is a separate text mesh, originally dark blue on ivory.
    const title=group.children.find(o=>o.name.includes('铭牌'));
    if(title?.material) {
      title.material=title.material.clone();
      title.material.color.setHex(0xffda80);
      title.material.emissive.setHex(0xffb834);
      title.material.emissiveIntensity=.35;
      title.material.roughness=.48;
    }
    // The original tile rolls repeat 26 times. Lay the channels between them
    // on the measured, concave eave profile, with a raised lip at each course.
    const levels=[4.310,4.139,3.976,3.828,3.702,3.600,3.522,3.465,3.423,3.390];
    const tiles=[0x405568,0x4a6471,0x43616a,0x355566,0x405f71];
    for(const s of sides)for(let i=-13;i<13;i++) {
      function tilePoint(n,row,offset) {
        const x=3.105*n/13;
        return [x,levels[row]+.293*(x/3.105)**4+offset,s*.21*row];
      }
      for(let j=0;j<9;j++) {
        const a=tilePoint(i,j,.014),b=tilePoint(i+1,j,.014),
              c=tilePoint(i+1,j+1,.037),d=tilePoint(i,j+1,.037);
        face(tiles[(i*7+j*3+i*j+208)%5],a,b,c,d,'tile');
        face(0x263f49,d,c,tilePoint(i+1,j+1,.002),tilePoint(i,j+1,.002),'tile');
      }
    }
    for(const s of sides) {
      const x=s*2.34;
      // Mortised stiles, paneled skirting and open fretwork in both side walls.
      for(let i=-4;i<=4;i++)box(i%2?oak:cedar,x,.58,i*.202,.112,.87,.195,wood);
      for(const y of [.17,.88,1.02,2.37,2.54])box(beam,x,y,0,.18,.085,1.97,wood);
      for(const z of [-.84,-.42,0,.42,.84])box(cedar,x,1.73,z,.088,1.44,.045,wood);
      for(const z of [-.63,-.21,.21,.63]) {
        for(const a of sides) {
          box(brass,x,1.70,z+a*.137,.048,1.31,.024,wood);
          box(oak,x,1.70+a*.435,z,.065,.042,.41,wood);
        }
        box(beam,x,1.7,z,.077,.046,.344,wood,pi*.25);
        box(beam,x,1.7,z,.077,.046,.344,wood,-pi*.25);
      }
      for(const f of sides) {
        const z=1.09*f;
        box(cedar,x,1.62,z,.36,2.41,.36,wood);
        for(const h of [.53,.66,2.49,2.73])box(h===.53||h===2.73?umber:brass,x,h,z,.371,.043,.371,metal);
        for(let i=0;i<3;i++) {
          const y=2.74+i*.13;
          box([beam,oak,cedar][i],x,y,z,.43+.29*i,.135,.435+.105*i,wood);
          box(i===1?ink:beam,x,y+.043,z,.316,.113,.56+i*.34,wood);
          for(const a of sides)box(brass,x+a*(.18+i*.14),y,z+f*(.225+i*.05),.06,.055,.028,metal);
        }
        rod(beam,[x,2.28,z],[s*1.72,3.05,z],.068,.068,wood,6);
        rod(oak,[x,2.53,z],[s*1.72,3.05,z],.045,.045,wood,6);
      }
      // Bronze caps, pendant knots and fine silk fringes on the two existing lamps.
      const lx=s*2.13;
      for(const h of [2.04,2.44])rod(brass,[lx,h-.043,1.51],[lx,h+.043,1.51],.117,.113,metal,12);
      rod(0xf09c31,[lx,2.07,1.51],[lx,2.40,1.51],.166,.166,'glow',12);
      for(let i=0;i<6;i++) {
        const a=i*pi/3,x=lx+.165*Math.cos(a),z=1.51+.165*Math.sin(a);
        rod(cedar,[x,2.066,z],[x,2.406,z],.008,.008,wood,4);
      }
      for(const h of [2.078,2.394])ring(brass,lx,h,1.51,.163,.012,metal,'y',12);
      rod(vermilion,[lx,2.04,1.51],[lx,1.835,1.51],.014,.022,cloth);
      ball(vermilion,lx,1.89,1.51,.055,.069,.055,cloth,8);
      rod(vermilion,[lx,1.84,1.51],[lx,1.599,1.51],.029,.072,cloth,10);
      ring(brass,lx,1.823,1.51,.031,.011,metal,'y',8);
      for(let i=0;i<7;i++) {
        const a=i*2*pi/7;
        rod(i%3?vermilion:brass,[lx+.029*Math.cos(a),1.81,1.51+.029*Math.sin(a)],
          [lx+.07*Math.cos(a),1.57,1.51+.07*Math.sin(a)],.008,.011,cloth,4);
      }
      planter(k,s*3.034,.012,.46,.835,[0xffde68,0xffae34,0xfff0c9]);
    }
    for(let j=-6;j<=6;j++)for(const s of sides){
      const x=j*.44, rise=.293*(x/3.105)**4;
      rod(beam,[x,3.25+rise,s*1.02],[x,3.27+rise,s*1.72],.067,.067,wood,6);
      rod(brass,[x,3.27+rise,s*1.69],[x,3.27+rise,s*1.745],.055,.055,metal,6);
    }
    for(const s of sides){
      box(cedar,s*.99,.75,0,.078,.136,.74,wood);
      box(brass,s*1.44,.562,.437,.052,.36,.012,cloth);
      for(let i=0;i<4;i++)box(paper,s*1.24,.896+i*.06,.22,.28,.014,.022);
    }
    box(blue,.842,.875,-.085,.335,.055,.43,cloth,0,.15);
    box(paper,.842,.911,-.085,.264,.02,.351,'paint',0,.15);
    box(vermilion,.842,.924,-.085,.172,.009,.018,'paint',0,.15);
    for(const x of [-.814,.74]){
      box(brass,x,.906,.255,.317,.14,.037,metal,-.21);
      box(paper,x,.906,.276,.261,.093,.009,'paint',-.21);
      rod(ink,[x-.084,.905,.283],[x+.084,.905,.283],.012,.012);
    }
    k.finish();
  }

  function kitchen(group) {
    const k=kit(group,'家政课 · 布篷木厨与备菜架'),{box,rod,ball,face,ring}=k;

    // Stretch canvas panels over the existing curved tent, seams at .35 intervals.
    const roof=[3.36,3.216,3.081,2.965,2.872,2.806,2.764,2.739,2.725];
    const stripes=[0x487982,0xf7efd9,0x275663,0x81a7a9,0x385f70,0xf5e8c8,0x416f75];
    // Border triangles on each scallop have several baked blue shades.
    // Match the lower fringe to the cloth by its local .35-wide panel.
    glaze(group,'_kitchen',{0x2676de:stripes[0],0xfdfbef:stripes[1],0x0d5cc5:stripes[2],
      0x66bdfb:stripes[3],0x1665dd:stripes[4],0xc9ebff:stripes[5],0x226ade:stripes[6],
      0xde9045:0xb57540,0xd18740:0xaa6b35},(p,i)=>{
      if(p.getY(i)>2.4 && Math.abs(p.getZ(i)+.31)>1.389)
        return stripes[Math.max(0,Math.min(13,Math.floor(p.getX(i)/.35+7)))%7];
    });
    for(const s of sides)for(let i=-7;i<7;i++){
      const point=(a,j)=>[a*.35,roof[j]+.011+.178*(a/7)**4,-.31+.17875*j*s];
      for(let j=0;j<8;j++)face(stripes[(i+7)%7],point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),cloth);
      const l=point(i,8),r=point(i+1,8);
      face(stripes[(i+7)%7],l,r,[r[0],r[1]-.059,r[2]+.03*s],[l[0],l[1]-.059,l[2]+.03*s],cloth);
      rod(0xddccaa,l,r,.009,.009,cloth,5);
      for(let j=0;j<8;j+=2)rod(0xb4ab88,point(i,j),point(i,j+2),.009,.009,cloth,4);
    }
    for(const s of sides) {
      const x=s*2.23;
      for(const z of [-1.41,.79]) {
        box(beam,x,1.34,z,.144,2.68,.145,wood);
        box(0x778182,x,.135,z,.216,.265,.222,stone);
        box(brass,x,.291,z,.182,.052,.19,metal);
        rod(oak,[x,2.045,z],[x-s*.54,2.54,z],.07,.063,wood,6);
        rod(oak,[x,2.045,z],[x,2.52,z+(z<0?.43:-.43)],.067,.056,wood,6);
        box(brass,x,2.135,z,.16,.066,.17,metal);
      }
      box(beam,0,2.514,s===1?.79:-1.41,4.59,.129,.145,wood);
      box(cedar,x,2.52,-.31,.138,.135,2.21,wood);
      // Shutter and lower panel on the left, hinged lattice door beside the tripod.
      const start=-1.33, end=s===1?-.398:.68;
      for(let i=0;i<6;i++)box(i%2?oak:cedar,x,.094+.148*i,(start+end)/2,.084,.139,end-start,wood);
      for(const y of [.09,.89,2.39])box(beam,x,y,(start+end)/2,.156,.094,end-start,wood);
      const panes=s===1?4:8;
      for(let i=0;i<=panes;i++)
        box(i%2?oak:beam,x,1.627,start+(end-start)*i/panes,.073,1.49,i%2?.032:.062,wood);
      for(const y of [1.16,2.135])box(cedar,x,y,(start+end)/2,.08,.04,end-start,wood);
    }
    // Right door swings outward. Rotate the frame, lattice and bronze pull
    // about the same hinge so the open edge clears the phone stand.
    const a=.71, dx=Math.sin(a), dz=Math.cos(a);
    const door=(color,t,y,w,h,d,mat=wood)=>box(color,2.23+t*dx,y,-.38+t*dz,w,h,d,mat,0,a);
    box(beam,2.23,1.226,-.385,.133,2.451,.137,wood);
    for(const t of [.025,.972])door(beam,t,1.18,.102,2.29,.105);
    for(const y of [.13,.92,2.275])door(cedar,.5,y,.10,.128,.95);
    for(let i=0;i<5;i++)door(i%2?oak:cedar,.158+i*.17,.524,.057,.693,.165);
    for(const t of [.286,.5,.714])door(oak,t,1.607,.067,1.31,.033);
    for(const y of [1.313,1.84])door(oak,.5,y,.067,.033,.86);
    door(brass,.969,1.083,.145,.125,.074,metal);
    ball(brass,2.23+.97*dx+.114*dz,1.088,-.38+.97*dz-.114*dx,.054,.054,.054,metal);
    for(let i=0;i<=18;i++)box(i%3===0?oak:cedar,(i-9)*.229,.492,-1.414,.223,.964,.075,wood);
    for(const x of [-1.96,-1.34,-.72,-.1,.52,1.14,1.76])
      box(beam,x,1.69,-1.406,.068,1.52,.079,wood);
    for(const y of [.94,2.14,2.36])box(beam,0,y,-1.41,4.46,.068,.104,wood);
    // Shelves, crockery, seasoning jars and a rail of drying chilies.
    for(const y of [1.06,1.724]){
      box(oak,.97,y,-1.214,2.24,.067,.344,wood);
      for(const x of [0,1.864])rod(beam,[x,y-.249,-1.386],[x,y-.037,-1.11],.035,.04,wood,5);
      for(let i=0;i<5;i++) {
        const x=.11+i*.428, height=.233+.045*(i%3), z=-1.195;
        const c=[0x668f82,0xdaab6a,0xe9d8a6,0x974c34,blue][(i+(y>1.5?3:0))%5];
        rod(c,[x,y+.032,z],[x,y+height,z],.111,.132,'paint',10);
        rod(c,[x,y+height,z],[x,y+height+.06,z],.132,.068,'paint',10);
        rod(umber,[x,y+height+.05,z],[x,y+height+.101,z],.086,.082,wood,10);
        box(paper,x,y+.145,z+.126,.124,.107,.014);
        box(i%2?vermilion:ink,x,y+.145,z+.135,.043,.046,.006,'paint',0,0,.785);
      }
    }
    box(beam,-1.204,2.284,-1.16,1.84,.08,.097,wood);
    for(const x of [-2,-.38])box(brass,x,2.283,-1.29,.05,.058,.32,metal);
    for(let i=0;i<5;i++){
      const x=-1.93+i*.333;
      rod(0x897247,[x,2.3,-1.16],[x,1.66,-1.16],.013,.009,cloth,5);
      for(let j=0;j<6;j++) {
        const y=2.167-j*.092;
        rod(j%2?vermilion:0xd45621,[x,y,-1.16],[x+(j%2?.11:-.11),y-.185,-1.065],.048,.009,'paint',6);
      }
    }
    // Stove trim, split logs, cooking implements and bowls.
    box(oak,-.42,.971,-.05,3.30,.031,1.187,wood);
    box(umber,-.42,.828,.54,3.31,.074,.057,wood);
    for(const x of [-1.97,1.15])box(beam,x,.424,-.07,.101,.839,1.081,wood);
    for(const x of [-.676,.296])box(0x4f4742,x,.344,.575,.091,.61,.075,stone);
    box(0x534b43,-.19,.705,.575,1.064,.126,.075,stone);
    for(let i=0;i<4;i++) {
      const x=-.477+i*.187;
      rod(umber,[x,.137,.51],[x+.048,.135,.749],.074,.07,wood,7);
      rod(0xcb8848,[x+.048,.135,.749],[x+.048,.135,.756],.054,.053,wood,7);
    }
    rod(brass,[-.2,1.47,0],[-.2,1.498,0],.544,.553,metal,24);
    rod(oak,[.072,1.62,-.13],[.567,2.164,-.24],.033,.027,wood);
    ball(0x9aa6a2,.061,1.615,-.122,.122,.063,.104,metal);
    for(const x of [-1.42,.72])ring(blue,x,1.16,0,.278,.014,'paint','y',18);
    // Lens and integrated lamp above the original phone.
    box(ink,1.727,2.08,.822,.096,.225,.052,metal);
    box(ink,1.727,2.195,.822,.603,.15,.117,metal);
    box(0xffeec2,1.727,2.195,.757,.574,.111,.014,'glow');
    ring(0x738285,1.966,1.798,.731,.056,.014,metal,'z',12);
    for(const x of [1.374,2.069])box(0x192735,x,1.675,.909,.024,.32,.013,metal);
    rod(ink,[1.719,1.214,.82],[1.719,1.409,.82],.055,.056,metal);
    // Produce crates occupy the rear and the foreground to the left of the fire.
    for(const [x,z,layer] of [[-2.877,-.32,0],[-2.877,-.32,1],[-2.868,.534,0],[-1.384,1.206,0]]) {
      const y=.02+.49*layer;
      box(beam,x,y+.062,z,.869,.108,.645,wood);
      for(const s of sides){
        for(let j=0;j<3;j++) {
          box(j===1?cedar:oak,x,y+.138+j*.134,z+s*.351,.938,.109,.044,wood);
          box(oak,x+s*.452,y+.138+j*.134,z,.047,.11,.673,wood);
        }
        for(const f of sides)box(beam,x+s*.4,y+.23,z+f*.305,.088,.459,.08,wood);
      }
      if(!layer&&z<0)continue;
      for(let i=0;i<9;i++) {
        const u=x+(i%3-1)*.253,v=z+(Math.floor(i/3)-1)*.192,h=y+.388+.04*(i%2);
        ball(z>1?0xc74723:z>0?0xe49a31:0x77964a,u,h,v,.119,.107,.102,'paint',8);
        rod(0x52652d,[u,h+.1,v],[u+.04,h+.157,v-.02],.03,.008,'paint',5);
      }
    }
    k.finish();
  }

  function climb(group) {
    const k=kit(group,'金佛山 · 训练绳、结网和路标'), {box,rod,ball,ring,face}=k;
    // The stairs climb .16 for every .4. Their two rope rails dip midway
    // between posts, so each lashing has to follow the two straight spans.
    const grade=x=>x*.4;
    for(const s of sides)for(let span=-4;span<4;span+=2){
      const z=s*.96;
      function rail(t,upper){
        const dip=Math.min(t,2-t),x=t+span;
        return [x,grade(x)+(upper?.56-.078*dip:.341-.082*dip),z];
      }
      for(let i=0;i<10;i++) {
        const t=i*.2;
        rod(0xb08a54,rail(t,true),rail(t+.2,false),.012,.012,cloth,5);
        rod(0x976738,rail(t+.2,true),rail(t,false),.012,.012,cloth,5);
        if(i>0)ball(0x8f6536,...rail(t,true),.036,.035,.035,cloth,6);
      }
    }
    const anchors=[-3.6,-.8,3.6], rope=0xc99c55;
    for(const x of anchors){
      const y=grade(x), z=-.921;
      box(0x7e7971,x,y+.079,z,.26,.224,.284,stone);
      rod(beam,[x,y+.148,z],[x,y+2.235,z],.103,.094,wood,10);
      for(const h of [.21,.862,1.712,2.083,2.231])
        rod(h===2.231?brass:ink,[x,y+h-.034,z],[x,y+h+.034,z],.111,.109,metal,10);
      for(let i=0;i<4;i++)ring(rope,x,y+1.895+.043*i,z,.101,.023,cloth,'y',10);
      rod(ink,[x,y+2.04,z],[x,y+2.04,z+.19],.035,.033,metal,6);
      ring(brass,x,y+2.04,z+.207,.078,.022,metal,'z',12);
    }
    // Double training rope, hanging timber rungs and clipped direction pennants.
    const pennants=[0xc04429,0xe5b244,0x34777c,0xf2dfae,0x3f6173];
    for(let j=0;j<2;j++){
      const a=anchors[j],end=anchors[j+1],n=j?16:10;
      function line(t,h=0) {
        const x=a+(end-a)*t;
        return [x,grade(x)+2.04-.43*t*(1-t)+h,-.714];
      }
      for(let i=0;i<n;i++) {
        const p=line(i/n),q=line((i+1)/n);
        rod(0x433525,p,q,.022,.022,metal,6);
        rod(rope,line(i/n,-.05),line((i+1)/n,-.05),.021,.021,cloth,5);
        if(i%2===1)continue;
        const l=line((i+.17)/n,-.053), r=line((i+1.49)/n,-.053), tip=line((i+1.02)/n,-.405);
        tip[2]+=.117*Math.cos(j+i*.7);
        face(pennants[(i/2+j)%5],l,r,tip,null,cloth);
        rod(0xede2bc,l,r,.014,.014,cloth,4);
      }
      for(const t of [.013,.984]){
        const [x,y,z]=line(t);
        box(0x979489,x,y-.028,z,.059,.122,.08,metal);
        ball(brass,x,y-.02,z+.043,.023,.024,.014,metal,6);
      }
    }
    for(const x of [.977,1.62]){
      const t=(x-anchors[1])/(anchors[2]-anchors[1]), y=grade(x)+2.04-.43*t*(1-t);
      ring(brass,x,y-.09,-.709,.096,.022,metal,'z',12);
      rod(rope,[x,y-.165,-.714],[x,grade(x)+.303,-.916],.023,.023,cloth,6);
    }
    for(let i=0;i<5;i++) {
      const h=.982+i*.246,z=-.883+i*.033;
      rod(oak,[.917,h,z],[1.68,h,z],.05,.05,wood,8);
      for(const x of [.975,1.62])ring(rope,x,h,z,.051,.014,cloth,'x',8);
    }
    // A double-sided trail arrow and a coil ready to use at the lower anchor.
    const y=grade(3.6)+1.425;
    box(beam,3.465,y,-.782,.86,.273,.096,wood);
    for(const s of sides) {
      const z=-.782+s*.053;
      face(oak,[3.88,y+.22,z],[4.157,y,z],[3.88,y-.22,z],null,wood);
      box(paper,3.51,y,z,.58,.039,.012);
      for(const d of sides)box(paper,3.75,y+d*.049,z,.154,.034,.016,'paint',0,0,-d*.725);
      for(const x of [3.098,3.858])ball(brass,x,y,z,.026,.027,.015,metal,6);
    }
    for(const s of sides)face(cedar,[3.88,y+s*.22,-.835],[4.157,y,-.835],
      [4.157,y,-.729],[3.88,y+s*.22,-.729],wood);
    box(umber,3.903,y,-.782,.083,.311,.089,wood);
    const low=grade(-3.6);
    rod(ink,[-3.6,low+1.223,-.917],[-3.6,low+1.223,-.61],.037,.037,metal);
    for(let i=0;i<4;i++)ring(rope,-3.603,low+.981,-.794+i*.048,.247+i*.007,.024,cloth,'z',16);
    box(vermilion,-3.599,low+.734,-.708,.083,.101,.227,cloth);
    k.finish();
  }

  function ceremony(group) {
    const k=kit(group,'入班仪式 · 讲台、信件架与花礼'),{box,rod,ball,ring,face}=k;
    const navy=0x234758,gold=0xe7b861,red=0x9f3831;
    // Low pile runner, woven border and fringe laid within the oval landing.
    box(red,.164,.024,1.52,1.622,.027,2.035,cloth);
    for(const s of sides) {
      for(const h of [.677,.766])box(gold,.164+h*s,.042,1.52,h>.7?.034:.015,.008,2.031,cloth);
      for(let i=0;i<11;i++)box(gold,.164+s*.72,.045,.579+.185*i,.049,.009,.049,cloth,0,.785);
      planter(k,s*2.705,.009,.956,1.242,[0xd84a36,0xffdb73,0xfff7da,0xe27853]);
    }
    for(let i=-21;i<=21;i++)box(gold,.164+i*.037,.021,2.584,.026,.018,.107,cloth);
    // Drapery around the original letter table, gathered under the front edge.
    box(beam,.689,.94,0,2.817,.152,1.005,wood);
    box(navy,.689,.524,0,2.724,.823,.927,cloth);
    for(let i=0;i<22;i++) {
      const x=-.677+i*.124;
      for(const s of sides) {
        const a=x+(s===1?.124:0),b=x+.062;
        face(i%3?0x275466:0x2d596b,[a,.122,.46],[b,.122,.516],[b,.92,.501],[a,.92,.46],cloth);
      }
    }
    for(const h of [.164,.219,.807])box(gold,.688,h,.52,2.759,h===.164?.056:.015,.015,cloth);
    for(const s of sides){
      box(cedar,.689+s*1.32,.527,.494,.084,.816,.082,wood);
      box(brass,.689+s*1.32,.164,.497,.097,.093,.101,metal);
      box(gold,.689+s*.675,.884,.531,1.36,.034,.016,cloth);
    }
    // Rosette and two satin ribbons under the wax seal.
    {
      const x=.684;
      for(const s of sides)box(vermilion,x+s*.095,.493,.553,.122,.355,.027,cloth,0,0,s*.329);
      for(let i=0;i<12;i++){
        const a=pi*i/6;
        box(i%2?vermilion:0xd84a36,x+.114*Math.cos(a),.682+.114*Math.sin(a),.588,.156,.08,.044,cloth,0,0,a);
      }
      rod(brass,[x,.682,.595],[x,.682,.633],.102,.102,metal,16);
      rod(ink,[x,.682,.634],[x,.682,.643],.077,.077,metal,16);
    }
    ring(brass,.66,1.501,.176,.126,.012,metal,'z',20);
    for(const h of [.26,.421,1.04,1.202,3.919])
      rod(ink,[-1.738,h,-.469],[-1.738,h+.035,-.469],.072,.072,metal,12);
    rod(gold,[-1.809,.586,-.469],[-1.809,3.801,-.469],.012,.012,cloth);
    // Lectern with a mountain inlay, gooseneck microphone and folded speech notes.
    const x=-1.368,z=.691;
    box(beam,x,.092,z,.858,.151,.617,wood);
    box(cedar,x,.598,z,.715,.943,.457,wood);
    box(ink,x,.627,z+.244,.614,.752,.036,cloth);
    for(const s of sides)box(oak,x+s*.349,.61,z+.17,.082,.999,.194,wood);
    for(const h of [.224,.989])box(brass,x,h,z+.257,.666,.034,.038,metal);
    ring(gold,x,.644,z+.276,.209,.014,metal,'z',20);
    face(gold,[x-.169,.573,z+.285],[x-.041,.751,z+.285],[x+.092,.573,z+.285],null,metal);
    face(gold,[x,.573,z+.287],[x+.074,.681,z+.287],[x+.168,.573,z+.287],null,metal);
    box(beam,x,1.095,z,.976,.103,.653,wood,-.206);
    box(brass,x,1.066,z-.284,.973,.056,.036,metal);
    for(const s of sides) {
      box(paper,x+s*.121,1.155,z,.232,.012,.321,'paint',-.206);
      for(let i=0;i<5;i++)box(0x615241,x+s*.121,1.163+i*.009-.022,z-.101+i*.043,.154,.004,.008,'paint',-.206);
    }
    rod(ink,[x-.323,1.144,z+.129],[x-.323,1.209,z+.129],.075,.051,metal);
    rod(ink,[x-.323,1.195,z+.129],[x-.278,1.482,z+.127],.019,.017,metal);
    rod(ink,[x-.278,1.482,z+.127],[x-.075,1.592,z-.055],.017,.018,metal);
    ball(0x293438,x-.067,1.599,z-.062,.067,.064,.079,'paint',8);
    // Two rows of clipped keepsakes behind the letter table, each with an
    // individually tilted envelope, contrasting flap, seal and wooden peg.
    const bx=2.161,bz=-1.143;
    for(const s of sides) {
      const u=bx+s*.786;
      box(beam,u,1.414,bz,.098,2.808,.116,wood);
      box(beam,u,.088,bz,.196,.147,.817,wood);
      box(brass,u,2.839,bz,.132,.087,.153,metal);
      for(const d of sides)rod(oak,[u,.155,bz+d*.345],[u,.603,bz],.042,.042,wood,6);
    }
    for(let i=0;i<10;i++)box(i%2?0x975831:0xb77547,bx+(i-4.5)*.15,1.834,bz-.016,.144,1.578,.073,wood);
    for(const h of [1.051,2.598])box(beam,bx,h,bz+.022,1.769,.094,.137,wood);
    for(let row=0;row<2;row++) {
      const h=2.37-.65*row;
      for(const s of sides)rod(brass,[bx+s*.797,h,bz+.11],[bx,h-.085,bz+.11],.013,.013,cloth,5);
      for(let i=-1;i<=1;i++) {
        const u=bx+i*.464,y=h-.22+.051*Math.abs(i),angle=.115*Math.sin(row*7+i*4+.1);
        const at=(t,v,d)=>[u+t*Math.cos(angle)-v*Math.sin(angle),y+t*Math.sin(angle)+v*Math.cos(angle),bz+d];
        const tone=[0xe6c588,0x9aada5,0xf0dcad,0xdf9c65,0xe9c28b,0xecdbb2][i+1+row*3];
        box(tone,u,y,bz+.129,.403,.313,.022,'paint',0,0,angle);
        face(paper,at(-.193,.151,.145),at(0,-.035,.162),at(.193,.151,.145));
        ball(i===row?blue:vermilion,...at(0,-.031,.168),.035,.035,.014,'paint',8);
        box(oak,...at(0,.19,.157),.036,.136,.068,wood,0,0,angle);
        box(ink,...at(0,.187,.194),.039,.028,.009,metal,0,0,angle);
      }
    }
    k.finish();
  }

  ;[gate, kitchen, climb, ceremony].forEach((build,i)=>{
    if(stations[i+1])build(stations[i+1]);
  });
};
