// Small architectural components stay in the parent model's local coordinates.
// Bake once per finish: one indexed mesh per surface, including the UVs and stain colours.
window.createMountainKit = function(T) {
  const materials = new Map(), transform = new T.Object3D(), tint = new T.Color();
  const pi=Math.PI, tau=2*pi, {sin,cos,hypot}=Math;
  const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
  const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
  const unit=v=>v.map(a=>a/(hypot(...v)||1));
  const len=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  function grain(kind){
    if(typeof document==='undefined')return null;
    const canvas=document.createElement('canvas'), n=256;
    canvas.width=canvas.height=n;
    const ctx=canvas.getContext('2d');
    if(!ctx?.createImageData)return null;
    const img=ctx.createImageData(n,n), d=img.data;
    let seed=23913;
    function noise(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296-.5}
    for(let i=0;i<d.length;i+=4){
      const x=((i/4)%n)*tau/n, y=Math.floor(i/4/n)*tau/n;
      const v=y+.051*sin(x+sin(y*4))+.017*sin(2*x+7*y)+.006*sin(x*5-y*19);
      const grit=noise(), blotch=sin(x*3+sin(y*2))+cos(y*7+sin(x*4))*sin(x*9-y*3);
      let value;
      if(kind==='wood') value=219+31*grit+11*sin(v*17)+10*sin(v*47+sin(v*7))+12*sin(v*99)-46*Math.pow(.5+.5*sin(v*9+.4*sin(x)),8);
      else if(kind==='cloth') value=217+16*sin(x*105)+15*cos(y*105)+21*grit;
      else value=kind==='tile'?224+10*blotch+40*grit:206+18*blotch+79*grit-38*(grit<-.42);
      d[i]=d[i+1]=d[i+2]=value;d[i+3]=255;
    }
    ctx.putImageData(img,0,0);
    const map=new T.CanvasTexture(canvas);
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
    return map;
  }
  function material(k){
    if(materials.has(k))return materials.get(k);
    const opt={vertexColors:true,side:T.DoubleSide,metalness:k==='metal'?.38:0,
      roughness:({wood:.72,metal:.35,tile:.48,cloth:.97,stone:.94})[k]??.68};
    if(['wood','stone','tile','cloth'].includes(k))opt.map=grain(k);
    if(k==='glow'){opt.emissive=0xffa447;opt.emissiveIntensity=.63}
    const m=new T.MeshStandardMaterial(opt);m.name='山居 · '+k;
    materials.set(k,m);return m;
  }
  function kit(parent,name){
    const bins=new Map();
    function start(col,k){
      if(!bins.has(k))bins.set(k,{p:[],uv:[],c:[],i:[]});
      tint.setHex(col);return bins.get(k);
    }
    function point(b,p,u,v){
      b.p.push(...p);b.uv.push(u,v);b.c.push(tint.r,tint.g,tint.b);
    }
    function quad(b,a,x,y,z){b.i.push(a,x,y,a,y,z)}
    function face(col,a,p,q,r=null,k='paint'){
      const b=start(col,k), t=b.p.length/3, u=len(p,a), v=len(a,r||q);
      const s=.71*a[0]+.43*a[2], h=.37*a[1]+.18*a[0];
      function emit(pos,x,y){point(b,pos,s+(v>u?y:x),h+(v>u?x:y))}
      emit(a,0,0);emit(p,u,0);emit(q,r?u:0,v);
      if(r){emit(r,0,v);quad(b,t,t+1,t+2,t+3)}else b.i.push(t,t+1,t+2);
    }
    function box(col,x,y,z,w,h,d,k='paint',rx=0,ry=0,rz=0){
      transform.rotation.set(rx,ry,rz);transform.updateMatrix();
      const e=transform.matrix.elements, v=[];
      for(let i=0;i<8;i++){
        const a=(i&1?.5:-.5)*w,b=(i&2?.5:-.5)*h,c=(i&4?.5:-.5)*d;
        v.push([x+a*e[0]+b*e[4]+c*e[8],y+a*e[1]+b*e[5]+c*e[9],z+a*e[2]+b*e[6]+c*e[10]]);
      }
      for(const [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]])
        face(col,v[a],v[b],v[c],v[d],k);
    }
    function rod(col,a,z,r,R=r,k='paint',n=8){
      const b=start(col,k),t=b.p.length/3,delta=add(z,a,-1),L=hypot(...delta);
      if(L<1e-7)return;
      const w=unit(delta),u=unit(cross(Math.abs(w[1])>.92?[1,0,0]:[0,1,0],w)),v=cross(w,u);
      const circle=Array.from({length:n},(_,i)=>add(u.map(h=>h*cos(i*tau/n)),v,sin(i*tau/n)));
      for(let i=0;i<n;i++){
        const dir=circle[i],j=t+i*2,h=t+((i+1)%n)*2;
        point(b,add(a,dir,r),a[1],tau*i*r/n); point(b,add(z,dir,R),a[1]+L,tau*i*r/n);
        quad(b,j,h,h+1,j+1);
      }
      for(const sign of [0,1]){
        const rad=sign?R:r;if(!rad)continue;
        const off=b.p.length/3;
        for(const p of circle)point(b,add(sign?z:a,p,rad),p[0]*rad,p[2]*rad);
        for(let j=1;j<n-1;j++) b.i.push(off,off+j+1-sign,off+j+sign);
      }
    }
    function ball(col,x,y,z,rx,ry,rz,k='paint',n=10){
      const b=start(col,k),t=b.p.length/3,m=Math.max(3,Math.ceil(n/2));
      for(let j=0;j<=m;j++){
        const a=pi*j/m;
        for(let i=0;i<n;i++){
          const p=tau*i/n,l=t+j*n+i,r=t+j*n+(i+1)%n;
          point(b,[x+rx*sin(a)*cos(p),y+ry*cos(a),z+rz*sin(a)*sin(p)],i/n,j/m);
          if(j<m){if(j)b.i.push(l,r,r+n);if(j<m-1)b.i.push(l,r+n,l+n)}
        }
      }
    }
    function ring(col,x,y,z,R,r,k='metal',axis='y',n=18){
      const b=start(col,k),t=b.p.length/3,m=6;
      for(let i=0;i<n;i++)for(let j=0;j<m;j++){
        const a=tau*i/n,h=tau*j/m,rho=R+r*cos(h),u=rho*cos(a),v=rho*sin(a),w=r*sin(h);
        const xyz=axis==='y'?[u,w,v]:axis==='x'?[w,v,u]:[v,u,w];
        point(b,add([x,y,z],xyz),tau*R*i/n,tau*r*j/m);
        const here=t+i*m,next=t+((i+1)%n)*m,o=(j+1)%m;
        quad(b,here+j,here+o,next+o,next+j);
      }
    }
    function finish(){
      const parts=[];
      for(const [k,b] of bins){
        if(!b.i.length)continue;
        const g=new T.BufferGeometry();
        for(const [key,data,size] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2]])
          g.setAttribute(key,new T.BufferAttribute(new Float32Array(data),size));
        g.setIndex(b.i);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
        const mesh=new T.Mesh(g,material(k));mesh.name=name+' · '+k;
        mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);parts.push(mesh);
      }
      bins.clear();return parts;
    }
    return {box,rod,ball,face,ring,finish};
  }
  kit.surface=material;
  return kit;
};
