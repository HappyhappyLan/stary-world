'use strict';
// Original illustrations. The artwork is generated locally and never becomes
// a photograph in the journal. The same view is used in the tiny filmstrip.
const DayArt=(()=>{
  const cache=new Map();
  const skies={
    canal:['#315c72','#839e9e','#ffe4b1','#97b1a7','#305a63','#112e42'],
    golden:['#655878','#cb8480','#ffd28c','#e9a576','#885e60','#3b354f'],
    lake:['#081830','#224465','#8ba2a9','#65829a','#214660','#0a1c33'],
    tea:['#254354','#87a7a4','#ffdf97','#d6a06d','#895340','#2e2230']
  };
  function make(kind,plain){
    const [zenith,high,horizon,light,mid,low]=skies[kind];
    const night=kind==='lake',warm=kind==='golden';
    const sun=warm?684:kind==='canal'?744:708,sy=warm?115:84;
    let seed=2751;
    const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
    const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
    const steps=(colors)=>colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('');
    const ramp=(id,colors)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${steps(colors)}</linearGradient>`;
    const sparkle=many(night?174:25,()=>`<circle cx="${Math.round(random()*980)}" cy="${Math.round(random()*198)}" r="${(.36+random()*1.07).toFixed(2)}" fill="#fff3cf" opacity="${(.25+random()*.64).toFixed(2)}"/>`);
    const ripples=many(185,i=>{
      const x=Math.round(random()*990),y=234+Math.floor(161*random()),long=Math.round(5+random()**2*68),luminous=Math.abs(x-sun)<60+random()*36;
      return `<path d="M${x} ${y}h${long}" stroke="${luminous?'#fff4c2':i%3?'#fff8e1':'#12344d'}" stroke-width="${i%5?1:2}" opacity="${(random()*(luminous?.57:.26)).toFixed(2)}"/>`;
    });
    const layers=many(4,i=>{
      let trace='M-4 235';
      for(let x=-4;x<=1046;x+=35){
        const y=160+18*i+Math.cos(x*.012+i*4)*16+Math.cos(x*.025-i*.97)*8+random()*14;
        trace+=' L'+x+' '+Math.round(y);
      }
      return `<path d="${trace}V238H-4Z" fill="${['#8d969c','#657d84','#304d5d','#162f44'][i]}" opacity="${[.24,.4,.51,.85][i]}"/>`;
    });
    const pin=`<g fill="#112839" stroke="#172c39" stroke-width="1"><path d="M-8 0h16L5-62H-5Z"/><path stroke-width="1.8" d="M0-62V-91"/>
      ${many(6,i=>{
        const w=10+i*1.55,y=-70+i*11;
        return `<path d="M${-w} ${y}q${w*.6} 0 ${w} -8q${w*.4} 8 ${w} 8l-4 3H${-w+4}Z"/>
          <rect x="${-w*.49}" y="${y+3}" width="${w*.98}" height="9"/><path d="M${-w*.51} ${y+5}h${w*1.02}" stroke="#f5c273" stroke-width="2.8" stroke-dasharray="2 2.5"/>`;
      })}</g>`;
    const boat=`<g fill="#0c2231"><path d="M-52 0Q-12 7 56-3L43 8H-36Z"/><path d="M-32 0Q-11-29 12 1Z"/><path stroke="#152536" stroke-width="2" d="M24-25L5 17M24 -21v18"/><circle cx="24" cy="-27" r="3.5"/><path d="M17-5L21-24H27L30-5Z"/><circle cx="34" cy="-7" r="11" fill="url(#bulb)"/><circle cx="34" cy="-7" r="2.4" fill="#ffe295"/></g>`;
    const bridge=`<g>
      <path d="M0 12Q68 4 120-19Q214-66 304-19Q350 2 418 8V29H303Q287-22 214-22Q140-22 121 29H0Z" fill="#0e2537"/>
      <path d="M0 13Q73 3 121-20Q214-65 304-20Q380 10 418 8M124 28Q143-19 214-19Q285-19 300 28" fill="none" stroke="#b89270" stroke-width="2"/>
      ${many(25,i=>{
        const x=i*17,y=Math.round(10-53*Math.exp(-((x-213)**2)/15950));
        return `<path d="M${x} ${y-9}v15" stroke="#233545" stroke-width="3"/><circle cx="${x}" cy="${y-10}" r="9" fill="url(#bulb)"/><circle cx="${x}" cy="${y-10}" r="1.6" fill="#ffdb8c"/>`;
      })}
      <path d="M0 1Q66-8 121-32Q211-76 304-32Q350-9 418-3" fill="none" stroke="#eab87c" stroke-width="1.5"/></g>`;
    const houses=many(6,i=>{
      const x=548+i*72,y=239-(i%2)*3,tall=[61,77,57,66,82,70][i];
      return `<g transform="translate(${x},${y})"><rect width="78" height="${tall}" y="${-tall}" fill="${i%2?'#dbd4b7':'#ece2c6'}"/><path d="M-12 ${-tall+3}Q0 ${-tall+5} 16 ${-tall-14}H61Q79 ${-tall+3} 90 ${-tall+4}L82 ${-tall+8}H-3Z" fill="#25404b"/>
        <path d="M2 -33H75M10 -36V0M65 -36V0" stroke="#374d4a" stroke-width="4"/>
        ${many(4,k=>`<rect x="${11+k*15}" y="${-tall+12}" width="10" height="14" fill="#394749"/><path d="M${16+k*15} ${-tall+14}v11" stroke="#ffdc91" stroke-width="2"/>`)}
        <path d="M24 0v-28h23V0Z" fill="#283d43"/><ellipse cx="55" cy="-23" rx="5" ry="7" fill="#b7492e"/><path d="M55-16v6" stroke="#b7492e"/>
      </g>`;
    });
    const willow=many(19,i=>{
      const x=786+i*12,top=-16+i*.8,len=43+Math.round(random()*126);
      return `<g transform="translate(${x},${top})"><path d="M0 0Q-23 ${len*.45} -12 ${len}" stroke="#133541" stroke-width="1.8" fill="none"/>${many(11,j=>{
        const v=j/11,y=Math.round(len*v),a=Math.round(-46*(1-v)*v-12*v*v);
        return `<path d="M${a} ${y}q${j%2?7:-10} 4 ${j%2?9:-12} 18Q${a} ${y+10} ${a} ${y}" fill="#15353b" opacity="${(.52+random()*.45).toFixed(2)}"/>`;
      })}</g>`;
    });
    const birds=`<path d="M493 109q12-5 16 3 7-11 16-10m8-17q8-4 13 2 3-7 10-9m11 22q6-4 9 1 7-7 10-5" fill="none" stroke="#233d4d" stroke-width="1.8"/>`;
    const tea=`<g>
      <path d="M0 0H980V21H0ZM518 0h17v240h-17zM905 0h15v248h-15ZM0 236H980V319H0Z" fill="#362c2a"/>
      <path d="M536 231V37H901V231M549 135H891M601 40V227M845 40V227" fill="none" stroke="#4f3930" stroke-width="6" opacity=".65"/>
      <path d="M0 245H980V396H0Z" fill="url(#table)"/>
      ${many(25,i=>`<path d="M${i*41-122} 396l159-147" stroke="#2a2531" opacity=".14" stroke-width="2"/>`)}
      <ellipse cx="681" cy="333" rx="214" ry="26" fill="#341e28" opacity=".41"/>
      <ellipse cx="744" cy="311" rx="140" ry="26" fill="#2b464e"/>
      <ellipse cx="744" cy="305" rx="140" ry="24" fill="url(#china)" stroke="#e5e1be" stroke-width="3"/>
      <path d="M648 229Q659 294 706 305H779Q830 290 842 229Z" fill="url(#china)"/>
      <path d="M660 257Q735 279 832 258M667 269Q745 290 823 272" fill="none" stroke="#31636b" stroke-width="3"/>
      <ellipse cx="745" cy="226" rx="97" ry="20" fill="#fff6d7"/>
      <ellipse cx="745" cy="228" rx="88" ry="15" fill="#cfaa5c"/>
      <path d="M677 231q12-12 42-8-18 12-42 8m99 3q12-14 31-8-10 10-31 8" fill="#70713f"/>
      <path d="M717 219Q749 189 718 156T726 91M760 215Q739 182 762 159T766 108" stroke="#fff7d9" stroke-width="5" fill="none" opacity=".52" filter="url(#steam)"/>
      <path d="M505 369q86-31 141-10t54-4m-84 2q-62-3-75-35 61-4 75 35m-46 3Q531 397 470 386q38-31 100-26M861 285q-1-182 124-217m-76 77Q997 100 979 63q-74 30-70 82m-27 46Q868 119 840 108q-6 53 42 83" fill="#34483c" stroke="#34483c" stroke-width="3"/>
    </g>`;
    const art=kind==='canal'?`<g transform="translate(0 483) scale(1 -.995)" opacity=".18">${houses}</g>${houses}<path d="M492 240h488" stroke="#263e48" stroke-width="9"/><g transform="translate(513 246) scale(.81)">${bridge}</g><g transform="translate(721 307) scale(.86)">${boat}</g>${willow}${birds}`:
      kind==='golden'?`<g transform="translate(543 219) scale(.75)">${pin}</g>${willow}${birds}<g transform="translate(716 281)">${boat}</g><path d="M755 403Q975 332 990 218V396Z" fill="#182d38"/>`:
      kind==='tea'?tea:`<g transform="translate(855 215) scale(1.32)">${pin}</g>
      <g transform="translate(506 309) scale(1.18 -.86)" opacity=".24">${bridge}</g><g transform="translate(506 248) scale(1.18)">${bridge}</g>
      <g transform="translate(601 317) scale(.74)">${boat}</g><path d="M807 395Q876 387 907 344Q955 310 990 316V396Z" fill="#0a1c2b"/>`;
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 396" width="1470" height="594" preserveAspectRatio="xMidYMid slice">
      <defs>
        ${ramp('air',[zenith,high,horizon])}${ramp('water',[light,mid,low])}${ramp('table',['#c6935b','#754532','#402836'])}
        <linearGradient id="china">${steps(['#709697','#b6d1bc','#fff9d5','#96bbb1'])}</linearGradient>
        <radialGradient id="halo"><stop stop-color="#ffe59a" stop-opacity=".88"/><stop offset=".32" stop-color="#ffd58d" stop-opacity=".31"/><stop offset="1" stop-color="#ffc371" stop-opacity="0"/></radialGradient>
        <radialGradient id="bulb"><stop stop-color="#ffcd68"/><stop offset="1" stop-color="#f1a346" stop-opacity="0"/></radialGradient>
        <filter id="steam"><feGaussianBlur stdDeviation="4"/></filter>
      </defs>
      <path fill="url(#air)" d="M0 0h980v240H0z"/>${sparkle}
      <circle cx="${sun}" cy="${sy}" r="${night?88:161}" fill="url(#halo)"/>
      <circle cx="${sun}" cy="${sy}" r="${night?27:38}" fill="#ffefc7"/>
      <path d="M489 119q139-6 225-1t152 1Q684 126 489 119M790 69q126-4 169 0t-169 0" fill="#fff4d8" opacity=".23"/>
      ${layers}<rect y="235" width="980" height="161" fill="url(#water)"/>
      ${many(39,i=>`<ellipse cx="${Math.round(sun+(random()-.5)*(28+i*1.3))}" cy="${237+i*3.8}" rx="${2+random()*(18+i)}" ry="1.25" fill="#ffeab1" opacity="${(.55-i*.011).toFixed(2)}"/>`)}
      ${plain?'':art}${kind==='tea'?'':ripples}
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg).replaceAll("'","%27");
  }
  function scene(kind,plain=false){
    const key=kind+plain;
    if(!cache.has(key))cache.set(key,make(kind,plain));
    return cache.get(key);
  }
  return {scene};
})();
