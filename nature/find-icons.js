// Miniatures for the collection. The indices match the objects in keepsakes.js.
(() => {
  'use strict';
  const ink = '#193e4d', navy = '#395a78', blue = '#418cd8', sky = '#9ee4f9',
    teal = '#138884', mint = '#64daba', leaf = '#6cb954', lime = '#b6df61',
    paper = '#fff3d1', white = '#fffef8', coral = '#fd6b50', red = '#d44343',
    gold = '#ffb632', yellow = '#ffe259', wood = '#be7139', silver = '#c0dce2';

  const shape = (fill,d) => `<path fill="${fill}" d="${d}"/>`;
  const tint = (fill,d) => `<path fill="${fill}" stroke="none" d="${d}"/>`;
  const line = (d,color=ink,w=2) => `<path stroke="${color}" stroke-width="${w}" d="${d}"/>`;
  const dot = (fill,x,y,r,stroke=ink) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const box = (fill,x,y,w,h,r=2,stroke=ink) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const tilt = (angle,body,x=24,y=24) => `<g transform="rotate(${angle} ${x} ${y})">${body}</g>`;
  const repeat = (count,draw) => Array.from({length:count},(_,j)=>draw(j)).join('');
  const heart = (x,y) => `<g transform="translate(${x} ${y})">${tint(coral,'M0 5C-12-2-4-8 0-4C4-8 12-2 0 5Z')}</g>`;

  const icons = [
    '',
    // 01 · Motor
    line('M13 20C1 17 3 34 14 37M34 20C47 17 45 34 34 37',ink,4) +
    line('M13 20C1 17 3 34 14 37',blue) + line('M34 20C47 17 45 34 34 37',coral) +
    box(teal,15,26,18,13) + box(navy,8,36,32,7,3) + line('M21 39.5h6',gold) +
    dot(silver,24,21,11) + dot(navy,24,21,7) +
    repeat(3,j=>tilt(j*120,shape([coral,yellow,mint][j],'M24 21C2 1 39-5 24 21Z'),24,21)) +
    dot(gold,24,21,4) + dot(white,23,20,1,'none'),

    // 02 · Book
    shape(blue,'M4 12Q15 9 24 14Q33 9 44 12V39Q33 37 24 41Q15 37 4 39Z') +
    shape(paper,'M7 8Q17 6 24 11Q31 6 41 8V35Q31 33 24 38Q17 33 7 35Z') +
    line('M24 11V38') + line('M11 14Q15 13 20 15M28 15Q33 13 37 14',coral,2.6) +
    line('M11 20Q16 19 20 21M11 25Q16 24 20 26M28 21Q33 19 37 20M28 26Q33 24 37 25',navy,1.6) +
    shape(coral,'M30 29H36V42L33 39L30 42Z'),

    // 03 · Lemon
    tilt(-34,shape(yellow,'M7 22C14 9 33 9 39 22Q46 26 39 30C32 44 13 43 7 30Q0 26 7 22Z') +
      tint(gold,'M7 28Q21 39 38 26Q41 26 41 27L38 29C32 40 15 43 7 28Z') +
      line('M13 20Q17 16 23 16',white,3) + line('M31 25h.1M27 28h.1M32 30h.1',wood,2.3)) +
    shape(leaf,'M37 15Q29 16 22 5Q36 3 37 15Z') +
    shape(lime,'M37 15Q35 7 43 4Q45 12 37 15Z'),

    // 04 · Microphone
    line('M14 38Q10 45 4 40') +
    tilt(36,shape(navy,'M17 19H31L28 42Q24 44 20 42Z') +
      box(gold,16,19,16,6) + dot(silver,24,12,10) +
      line('M24 2Q15 12 24 22Q33 12 24 2M16 7H32M16 17H32','#638c9a',1.4) +
      box(gold,13,10,22,4) + box(mint,22,27,4,6,1,'none') +
      line('M21 39H27',silver) + line('M17 8L20 5',white)),

    // 05 · Blocks
    box(gold,20,3,8,5) + box(yellow,14,7,20,18,3) +
    box(paper,17,10,14,12,2,'none') + tint('#ee9021','M24 11L29 20H19Z') +
    box(coral,4,25,20,18,3) + box(blue,24,25,20,18,3) +
    box(paper,7,28,14,12,2,'none') + dot(red,14,34,4,'none') +
    box(paper,27,28,14,12,2,'none') + tint(blue,'M34 29L39 34L34 39L29 34Z'),

    // 06 · Chip
    tilt(-8,repeat(4,j=>tilt(j*90,repeat(4,k=>box(gold,12+k*7,3,3.5,9,1)))) +
      box(teal,8,8,32,32,4) + box(mint,11,11,26,26,2,'none') +
      repeat(4,j=>tilt(j*90,line('M18 12V17M24 12V17M30 12V17',paper))) +
      box(navy,15,15,18,18,3) + tint(sky,'M18 18h5v5h-5ZM25 25h5v5h-5Z') +
      tint(mint,'M25 18h5v5h-5ZM18 25h5v5h-5Z')),

    // 07 · Paint palette
    shape('#f4be75','M39 20C42 4 21 3 10 14C-5 29 10 46 25 41C41 36 27 28 39 20Z') +
    dot(wood,29,19,3.5) +
    [[coral,20,14],[yellow,12,21],[leaf,12,30],[blue,21,35]].map(([c,x,y])=>dot(c,x,y,3.6,'none')).join('') +
    shape(navy,'M21 43L36 18L40 21L24 44Z') + shape(silver,'M33 23L37 16L41 19L38 26Z') +
    shape(coral,'M37 18Q32 12 44 6Q46 23 37 18Z'),

    // 08 · Tent
    shape(yellow,'M24 14V3L36 6L24 10Z') +
    box(paper,7,22,34,20,1) + tint(coral,'M8 24H14V41H8ZM34 24H40V41H34Z') +
    shape(navy,'M16 42L24 23L32 42Z') +
    shape(coral,'M3 23Q14 20 24 11Q34 20 45 23Q43 30 37 25Q33 30 29 25Q24 30 19 25Q15 30 11 25Q5 30 3 23Z') +
    tint(paper,'M11 24L23 13L18 25Q14 28 11 24M37 24L25 13L30 25Q34 28 37 24'),

    // 09 · Broom
    dot(gold,37,7,4) + dot(ink,37,7,1,'none') +
    tilt(37,box(wood,21.5,4,5,25,2.5) +
      shape(gold,'M20 25H28Q30 34 36 40Q24 46 12 40Q18 34 20 25Z') +
      line('M22 31L19 40M26 31L29 40M24 36V42',paper) +
      box(coral,17,23,14,6) + dot(yellow,24,26,1.6,'none')) +
    tint(gold,'M11 8L13 13L18 15L13 17L11 22L9 17L4 15L9 13Z'),

    // 10 · Suitcase
    box(gold,17,6,14,10,3) + box(ink,19,9,10,6) +
    dot(navy,12,39,3.5) + dot(navy,36,39,3.5) + box(mint,4,13,40,26,5) +
    tint(teal,'M5 31Q9 36 43 33Q43 38 38 38H10Q5 38 5 31Z') +
    repeat(2,j=>box(wood,10+j*23,13,5,26,1) + box(gold,9+j*23,20,7,6,1)) +
    tilt(-13,box(paper,17,23,14,10,1,'none') + tint(teal,'M18 31L22 26L25 29L27 27L30 31Z') +
      dot(gold,27,25.5,1.5,'none')),

    // 11 · Coin
    dot('#dc8428',24,25,19) + dot(yellow,24,23,18) + dot(gold,24,23,14,wood) +
    line('M17 15L24 23L31 15M24 23V32M17 23H31M17 28H31',wood,4.8) +
    line('M17 14L24 22L31 14M24 22V31M17 22H31M17 27H31',paper,3) +
    line('M10 16Q14 8 22 7',white,2.5),

    // 12 · Snare
    shape(gold,'M6 21H42V38Q24 48 6 38Z') +
    shape(red,'M7 21H41V34Q24 44 7 34Z') +
    line('M8 34L13 25L18 37L24 26L30 37L35 25L40 34',yellow,2.4) +
    shape(gold,'M6 18H42V23C42 31 6 31 6 23Z') +
    shape(paper,'M6 18C6 10 42 10 42 18S6 26 6 18Z') +
    line('M8 19L37 8M40 19L11 8',ink,4.5) + line('M8 19L37 8M40 19L11 8',wood,2) +
    dot(gold,10,7,3.5) + dot(gold,38,7,3.5),

    // 13 · Class photo
    tilt(-5,box(gold,4,8,40,32,3) + box(paper,7,11,34,26,1,wood) +
      box(sky,9,13,30,21,0,'none') + dot(yellow,34,17,3,'none') +
      tint(leaf,'M9 34V25Q13 19 21 26Q32 18 39 23V34Z') +
      [coral,blue,mint].map((c,j)=>{
        const x=15+j*9, y=j===1 ? 21 : 24;
        return box(c,x-4,y+3,8,31-y,2) + dot('#ffcc95',x,y,4) +
          tint(ink,`M${x-4} ${y}a4 4 0 0 1 8 0l-3-2Z`);
      }).join('')),

    // 14 · Letter
    tilt(-9,box(paper,4,11,40,27,3) +
      shape('#ffdfa0','M6 36L24 21L42 36Z') +
      shape(white,'M5 13Q5 11 8 11H40Q43 11 43 13L26 26Q24 28 22 26Z') +
      dot(red,24,26,7) + tint('#ffcabc','M24 30C15 23 22 21 24 24C26 21 33 23 24 30Z')),

    // 15 · Water bottle
    tilt(9,shape(sky,'M18 8H30V13Q35 16 35 21V39Q35 44 30 44H18Q13 44 13 39V21Q13 16 18 13Z') +
      box(blue,17,4,14,7) + line('M21 6V9M25 6V9M29 6V9',sky,1.5) +
      box(teal,12,21,24,16) + box(paper,12,21,24,13) +
      tint(blue,'M24 22Q33 32 24 33Q15 32 24 22Z') +
      line('M17 19L19 16M17 40H21',white,2.6)),

    // 16 · Camera
    box(coral,8,10,8,6) + box(navy,18,7,17,10) + box(paper,22,10,9,4,1,'none') +
    box(navy,4,14,40,26,5) + box(silver,4,14,40,9,3) +
    box(ink,7,18,7,19,2) + dot(coral,39,18,1.8,'none') +
    dot(silver,26,27,11) + dot(teal,26,27,7.5) + dot(navy,26,27,4.5,'none') +
    dot(white,23,24,2,'none') + dot(sky,29,30,1.2,'none'),

    // 17 · Protractor
    tilt(-12,shape(yellow,'M4 33A20 20 0 0 1 44 33H35A11 11 0 0 0 13 33Z') +
      repeat(11,j=>tilt((j-5)*15,line('M24 15v'+(j%2?5:2),j%2?red:ink,1.6),24,33)) +
      box(gold,3,32,42,5) + line('M24 33L36 17',coral,3) + dot(white,24,33,3.5)),

    // 18 · Target
    line('M9 42L16 30M35 42L28 30',ink,6) + line('M9 42L16 30M35 42L28 30',wood,2.5) +
    dot(coral,22,23,17) + dot(white,22,23,13,'none') + dot(red,22,23,9,'none') +
    dot(white,22,23,6,'none') + dot(red,22,23,3,'none') +
    line('M22 23L39 7',ink,4.5) + line('M22 23L39 7',gold,2.2) +
    shape(blue,'M33 13V8L39 3L40 8L45 9L40 14Z'),

    // 19 · Pillow
    tilt(-10,shape('#ff9ea9','M5 10Q8 8 12 11Q24 7 36 11Q46 6 42 16Q45 24 42 32Q46 42 36 37Q24 41 12 37Q2 42 6 32Q3 24 6 16Q4 12 5 10Z') +
      tint('#e87688','M7 35Q25 35 41 27Q40 33 41 35Q36 34 35 35Q23 40 12 35L7 36Z') +
      line('M13 12Q10 24 13 36M35 12Q38 24 35 36',paper,3) + heart(24,24) +
      line('M18 14L23 13',paper)),

    // 20 · Glasses
    tilt(-10,line('M4 24L9 12Q13 9 14 15M44 24L39 12Q35 9 34 15',ink,3.5) +
      line('M19 26Q24 18 29 26',ink,5) + line('M19 26Q24 18 29 26',gold,2.2) +
      repeat(2,j=>dot(ink,13+j*22,9+18,9) + dot(sky,13+j*22,27,7,'none') +
        line(`M${8+j*22} 27l4-5m0 6l3-4`,white)) +
      dot(gold,4,24,2) + dot(gold,44,24,2)),

    // 21 · Notes
    shape('#9564d4','M16 31V12L40 5V31C40 38 24 41 24 33Q24 26 35 26V16L21 20V36C21 44 5 47 5 39Q5 31 16 31Z') +
    line('M20 15L36 10',paper,1.6) + line('M9 37L13 35M28 32L31 30','#f8baff',2.6) +
    tint(gold,'M8 6L10 12L15 14L10 16L8 22L6 16L1 14L6 12Z'),

    // 22 · Enamel cup
    shape(sky,'M30 14C51 8 49 37 30 34V29C43 29 43 15 30 20Z') +
    shape(blue,'M5 12H35L33 36Q33 43 19 42Q7 42 7 36Z') +
    line('M9 35Q17 39 31 35',sky,2.8) +
    shape(paper,'M4 12C4 5 36 5 36 12S4 19 4 12Z') +
    tint(navy,'M8 12C8 8 32 8 32 12S8 16 8 12Z') + line('M11 21L12 29',white,3),

    // 23 · Fig tree
    shape(leaf,'M14 32C1 32 2 16 11 15C10 2 32 0 34 13C47 13 48 34 32 32Z') +
    tint(lime,'M8 21Q8 17 14 16Q14 4 26 7Q34 10 29 18Q22 25 18 19Q15 26 8 21Z') +
    shape(wood,'M17 42Q22 38 22 31L15 24L22 27L24 19L26 27L34 23L26 32Q26 38 31 42Z') +
    [[12,23],[21,13],[30,18],[36,26]].map(([x,y])=>dot(coral,x,y,2.5,'none')).join('') +
    line('M17 14Q18 10 22 10',paper,2.2),

    // 24 · Summit
    shape(coral,'M21 17V3L34 7L21 10Z') + shape(navy,'M5 40L21 13L37 40Z') +
    shape(white,'M14 25L21 13L28 25L23 23L20 27L17 23Z') +
    shape('#779cae','M20 40L33 21L45 40Z') +
    shape(white,'M27 30L33 21L39 30L35 28L32 31L30 28Z') +
    shape(teal,'M3 40L12 28L20 40Z') + tint(white,'M8 35L12 30L16 35L12 34Z'),

    // 25 · Basketball
    tilt(27,dot('#ff9032',24,24,19) +
      tint('#e36528','M7 29Q29 44 41 18A17.7 17.7 0 0 1 7 29Z') +
      line('M5 24H43M24 5V43M13 9Q29 24 13 39M35 9Q19 24 35 39') +
      line('M10 18L12 14',paper,2.7)),

    // 26 · Spotlight
    box(navy,19,30,10,11) + box(navy,10,38,28,6) + line('M13 40H35',gold,2) +
    shape(silver,'M5 18H10V31H38V18H43V32Q43 36 39 36H9Q5 36 5 32Z') +
    tilt(-9,shape(navy,'M14 9L16 3H32L34 9L40 12V25L34 27L32 33H16L14 27L8 25V12Z') +
      dot(gold,24,18,13) + dot(yellow,24,18,10,wood) + dot(paper,24,18,7,'none') +
      line('M16 15Q17 11 21 10',white,2.6)) + dot(gold,6,21,3) + dot(gold,42,15,3),

    // 27 · Camellia
    line('M24 42q-3-8 0-19','#48824d',3) +
    shape(leaf,'M23 40Q12 42 6 32Q19 29 23 40ZM24 40Q31 30 43 32Q40 42 24 40Z') +
    line('M12 35l9 4m16-4-10 4','#d4eb98',1.3) +
    repeat(7,j=>tilt(j*360/7,`<path fill="#cf395b" stroke="#a9294b" stroke-width="1.2" d="M24 23C12 19 15 3 24 3C33 3 36 19 24 23Z"/>`,24,22)) +
    repeat(6,j=>tilt(12+j*60,`<path fill="#fa8099" stroke="#c53658" stroke-width="1.1" d="M24 23C16 20 18 9 24 9C30 9 32 20 24 23Z"/>`,24,22)) +
    dot('#f6b74c',24,22,4.8,'#b64b42') + repeat(6,j=>tilt(j*60,dot(paper,24,19,1.1,'none'),24,22)),

    // 28 · Two microphones
    [[15,-24,'#77385d','#ffb5c5'],[34,24,navy,sky]].map(([x,angle,body,band])=>
      tilt(angle,shape(body,`M${x-5} 17h10l-1 21q-4 4-8 0Z`) +
        dot(silver,x,13,7) + line(`M${x-5} 12h10M${x} 7q-5 6 0 12`,'#698793',1.3) +
        box(band,x-6,17,12,5,2) + dot(band,x,27,1.6,'none'),x,24)).join('')
  ];

  window.drawFindIcon = id => Number.isInteger(id) && icons[id]
    ? `<svg viewBox="0 0 48 48" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[id]}</g></svg>`
    : '';
})();
