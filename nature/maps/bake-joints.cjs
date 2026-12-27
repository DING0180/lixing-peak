// Bake a periodic tangent-gradient + cavity field from nested, sheared fracture planes.
// Run with node nature/maps/bake-joints.cjs. No network, images or external packages.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const N=1536, elev=new Float32Array(N*N), light=new Float32Array(N*N)
let seed=5911123
const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const sat=x=>Math.min(1,Math.max(0,x)),smooth=x=>x*x*(3-2*x)
const random=Float32Array.from({length:1024*1024},()=>rnd()-.5)
function noise(u,v,w,h=w,off=0){
 const a=u*w,b=v*h,x=Math.floor(a),y=Math.floor(b),dx=smooth(a-x),dy=smooth(b-y)
 const i=(x+3*w)%w,j=(y+3*h)%h,m=(i+1)%w,n=(j+1)%h
 return (1-dy)*(random[i+j*1024+off]*(1-dx)+random[m+j*1024+off]*dx)
       +dy*(random[i+n*1024+off]*(1-dx)+random[m+n*1024+off]*dx)
}
function fractures(w,h,stretch){
 const data=Array.from({length:w*h},()=>[.06+.88*rnd(),.06+.88*rnd(),rnd()-.5,.15+.85*rnd(),rnd()-.5,rnd()-.5])
 return function(u,v,depth,activity){
   const x=u*w,y=v*h,i=Math.floor(x),j=Math.floor(y)
   let first=1e4,second=1e4,panel,alt,edgeX=0,edgeY=0
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const cell=data[((j+dy+3*h)%h)*w+(i+dx+3*w)%w]
     const a=x-i-dx-cell[0],b=y-j-dy-cell[1]
     const d=a*a+b*b+stretch*Math.abs(.92*a+.13*b)+.12*Math.abs(b-.22*a)
     if(d<first){second=first;alt=panel;panel=cell;first=d;edgeX=a;edgeY=b}
     else if(d<second){second=d;alt=cell}
   }
   const distance=(second-first)*.6
   const strength=(.35+.65*Math.max(panel[3],alt[3]))*activity
   const fissure=1-smooth(sat(distance/(.016+.053*strength)))
   const lip=1-smooth(sat(distance/(.12+.15*strength)))
   const ledge=(panel[2]*.64+edgeX*panel[4]*.53+edgeY*panel[5]*.82)
   height+=depth*strength*(ledge-.26*lip-.36*fissure)
   tint+=Math.min(1,depth*.25)*strength*(ledge*.49-.31*lip-.46*fissure+.12*lip*(1-fissure))
 }
}
const blocks=fractures(9,5,.32), fractures2=fractures(17,15,.15), flakes=fractures(40,33,.16), tectonic=fractures(21,4,.53)
let height=0,tint=0
for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++,k++){
 const u=i/N,v=j/N
 const low=noise(u,v,5,7), flow=noise(u,v,32,5),mod=noise(u,v,9,13,344)
 const grain=.49*noise(u,v,84)+.34*noise(u,v,168)+.17*noise(u,v,395)
 const x=u+.025*low+.008*noise(u,v,17)+.004*noise(u,v,35)+.002*grain+.00045*rnd()
 const y=v+.023*noise(u,v,5,5,137)+.012*noise(u,v,13,19)+.004*noise(u,v,43,47)+.0022*grain+.00038*rnd()
 const fluted=noise(x,y,62,13)*.54+noise(x,y,123,23)*.24+flow*.45
 height=2.95*fluted+1.48*grain+.61*noise(x,y,47,51,201)+.19*rnd()
 tint=.033*grain+.13*fluted
 blocks(x,y,9.7,.33+.62*sat(.42+mod*2.9))
 tectonic(x+.018*flow,y,5.7,.12+.88*sat(.18+low*2.63))
 fractures2(x-.013*flow,y,3.2,.22+.78*sat(.51+noise(x,y,11,7)*3.3))
 flakes(x,y,1.21,.22+.76*sat(.37+noise(x,y,35)*2.6))
 elev[k]=height
 light[k]=tint
}
const raw=Buffer.alloc(N*(N*3+1))
function at(x,y){return elev[((y+N)%N)*N+((x+N)%N)]}
for(let j=0,k=0,ptr=0;j<N;j++){
 raw[ptr++]=0
 for(let i=0;i<N;i++,k++){
   const dx=(at(i+1,j)-at(i-1,j))*.52+(at(i+3,j)-at(i-3,j))*.105
   const dy=(at(i,j+1)-at(i,j-1))*.52+(at(i,j+3)-at(i,j-3))*.105
   const len=Math.sqrt(dx*dx+dy*dy+1)
   const cavity=elev[k]-.25*(at(i+6,j)+at(i-6,j)+at(i,j+6)+at(i,j-6))
   raw[ptr++]=Math.round(127.5*(1-dx/len))
   raw[ptr++]=Math.round(127.5*(1+dy/len))
   raw[ptr++]=Math.round(255*sat(.67+light[k]+.047*cavity))
 }
}
function chunk(name,data){
 const buf=Buffer.alloc(data.length+12)
 buf.writeUInt32BE(data.length);buf.write(name,4);data.copy(buf,8)
 let crc=-1
 for(let i=4;i<buf.length-4;i++){
   crc^=buf[i]
   for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
 }
 buf.writeUInt32BE((~crc)>>>0,buf.length-4)
 return buf
}
const h=Buffer.alloc(13);h.writeUInt32BE(N);h.writeUInt32BE(N,4);h[8]=8;h[9]=2
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
fs.writeFileSync(path.join(__dirname,'joints.png'),png)
console.log('Periodic joint field',N,N,png.length)
