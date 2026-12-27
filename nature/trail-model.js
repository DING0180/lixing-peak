// Mark the original Blender objects before the renderer combines meshes by material.
window.prepareStoryTrail = function (model, ground, T) {
  const trees = [];
  function tag(root, key) {
    root.traverse(child => {
      if (child.isMesh) child.userData.trailKey = key;
    });
  }
  model.traverse(node => {
    const name = node.name.replace(/[\s_]/g, '');
    if (node.userData.sample_tree) trees.push(node);
    else if (name.startsWith('进山口') || name.includes('迎宾石阶')) tag(node,'gate');
    else if (/^02·茶舍$|^回忆屋|^茶径·门前02/.test(name)) tag(node,'house');
    else if (/^03·小院与木篱|^营地·蓝金路标|^茶径·院内/.test(name)) tag(node,'yard');
    else if (/^友谊桥·全桥|^相伴小径·营地/.test(name)) tag(node,'bridge');
    else if (/^成长林·林间|^相伴小径·纪念林/.test(name)) tag(node,'grove');
    else if (name.startsWith('远眺台')) tag(node,'outlook');
    else if (name === '砺行碑') tag(node,'motto');
    else if (name === '砺行·峰顶') tag(node,'flag');
    else if (/^途标0[1-7]/.test(name)) tag(node,'sign'+Number(name[3]));
  });

  // Keep the original twelve trees and extend the grove along the higher bank.
  trees.sort((a,b) => a.name.localeCompare(b.name));
  const originals = trees.slice();
  if (originals.length !== 12) throw Error('纪念林模型与当前山峰版本不符');
  for (let row = 0; row < 3; row++) {
    const count = row === 1 ? 6 : 5;
    for (let col = 0; col < count; col++) {
      const tree = originals[(trees.length * 5) % originals.length].clone();
      const x = 48.8 + col * 2.18 + (row === 1 ? 0 : 1.05);
      const z = 54.25 - row * 2.32 + Math.sin(col * 8 + row) * .31;
      const y = ground(x,z);
      if (!Number.isFinite(y)) throw Error('纪念树超出了山谷的地面范围');
      tree.position.set(x,y,z);
      tree.scale.setScalar(.93 + .08 * Math.cos(col + row));
      tree.name = '同龄纪念树 · '+(trees.length + 1);
      model.add(tree);
      trees.push(tree);
    }
  }

  const atlas = document.createElement('canvas');
  const tileW=208, tileH=384, columns=5, rows=6;
  atlas.width = columns*tileW;
  atlas.height = rows*tileH;
  const ctx = atlas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 68px Georgia';
  ctx.fillStyle = '#12354a';
  ctx.fillRect(0,0,atlas.width,atlas.height);
  ctx.fillStyle = '#ffe6a7';
  const map = new T.CanvasTexture(atlas);
  map.colorSpace = 'srgb';
  const material = new T.MeshBasicMaterial({map, toneMapped:false});
  const positions = trees.map((tree,index) => {
    const col=index%columns, row=Math.floor(index/columns);
    const left=col*tileW, top=row*tileH;
    const label=String(index+1).padStart(2,'0');
    ctx.fillText(label,left+104,top+44);
    ctx.fillRect(left+4,top+83,200,297);
    const photo=new Image();
    photo.onload=()=>{
      ctx.drawImage(photo,left+9,top+88,190,286);
      map.needsUpdate=true;
    };
    const url='album/trail/leaf'+label+'.jpg';
    if(location.protocol!=='file:' || window.peakLocalAssets?.[url]) {
      photo.src=window.peakLocalAssets?.[url]||url;
    }
    const face = new T.PlaneGeometry(.45,.83);
    const uv = face.attributes.uv;
    for (let i=0; i<uv.count; i++) {
      uv.setXY(i,(col+uv.getX(i))/columns,1-(row+1-uv.getY(i))/rows);
    }
    const number = new T.Mesh(face,material);
    number.name = '树牌 '+(index+1);
    number.position.set(0,.68,.196);
    tree.add(number);
    tag(tree,'tree'+(index+1));
    return tree.position.toArray();
  });
  model.updateMatrixWorld(true);
  return {positions};
};

// Face ranges keep clicks on different landmarks distinct even in a shared draw call.
window.retainStoryHits = function (batch, parts) {
  if (!parts.some(part => part.userData.trailKey)) return;
  let offset = 0;
  batch.userData.trailRanges = [];
  parts.forEach(part => {
    const start = offset;
    offset += batch.isInstancedMesh ? 1 : part.geometry.index.count / 3;
    if (part.userData.trailKey) batch.userData.trailRanges.push([start,offset,part.userData.trailKey]);
  });
};
