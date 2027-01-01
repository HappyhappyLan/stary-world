'use strict';
// node build.cjs — re-create the private, standalone entry file from local source.
// No package install, network, telemetry, template execution or access to the old project.
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const root=__dirname;
const text=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/^\uFEFF/,'');
const uri=file=>{
  const type={'.png':'image/png','.svg':'image/svg+xml'}[path.extname(file)];
  if(!type)throw Error('Unexpected asset '+file);
  return 'data:'+type+';base64,'+fs.readFileSync(path.join(root,file)).toString('base64');
};
const declarations=['vendor/leaflet-license.txt','vendor/exifr-license.txt'].map(text).join('\n');
const licenses='<!-- Stary World v1.6 · Private local edition\nMap and populated place data: Natural Earth, public domain. https://www.naturalearthdata.com/\n'+declarations.replace(/--/g,'—')+'\n-->';
let html=text('src/shell.html.in');
html=html.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>{
  const css=text(file).replace(/url\(([^)]+)\)/g,(token,ref)=>{
    if(ref.startsWith('#')||ref.startsWith('data:'))return token;
    const src=path.join(path.dirname(file),ref.replace(/["']/g,''));
    return 'url("'+uri(src)+'")';
  });
  if(/<\/style/i.test(css))throw Error(file);
  return '<style>\n'+css+'\n</style>';
});
html=html.replace(/(href|src)="(assets\/[^"]+\.svg)"/g,(_,key,file)=>key+'="'+uri(file)+'"');
html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
  let code=text(file);
  if(file==='data/legacy.js'){
    // Treat the seed as JSON only. Never run arbitrary code from a data file.
    const raw=code.trim().replace(/^(?:const|var|let)\s+travelData\s*=\s*/,'').replace(/;\s*$/,'');
    code='const travelData = '+JSON.stringify(JSON.parse(raw)).replace(/</g,'\\u003c')+';';
  }
  code=code.replace(/\/\/# sourceMappingURL=[^\n]*$/gm,'').replace(/<\/script/gi,'<\\/script');
  new vm.Script(code,{filename:file});
  return '<script>\n'+code+'\n</script>';
});
html=html.replace('</head>',()=>licenses+'\n</head>');
const markup=html.replace(/<script>[\s\S]*?<\/script>/gi,'');
if(/<(?:script|img)\b[^>]* src="(?!data:)|<link[^>]*href="(?!data:)/i.test(markup))throw Error('Unexpected dependency');
const out=path.join(root,'index.html');
if(!fs.existsSync(out)||fs.readFileSync(out,'utf8')!==html)fs.writeFileSync(out,html,'utf8');
console.log('Stary World v1.6 · index.html · '+Buffer.byteLength(html)+' bytes');
// Small independent practice edition. Only original illustrations and the
// sample reader are bundled. No data store, user metadata or photo payloads.
const demo=text('src/example.html.in')
 .replace('href="assets/mark.svg"',()=> 'href="'+uri('assets/mark.svg')+'"')
 .replace('<link rel="stylesheet" href="src/folio.css">',()=>'<style>'+text('src/folio.css')+'</style>')
 .replace(/<script src="(src\/(?:folio(?:-art)?|leaf)\.js)"><\/script>/g,(_,f)=>'<script>'+text(f)+'</script>');
if(/indexedDB|localStorage|travelData|<script src=|data:image\/jpeg/.test(demo))throw Error('Unexpected dependencies in demo');
const demoPath=path.join(root,'体验江南一日.html');
if(!fs.existsSync(demoPath)||fs.readFileSync(demoPath,'utf8')!==demo)fs.writeFileSync(demoPath,demo,'utf8');
console.log('独立体验手账 · '+Buffer.byteLength(demo)+' bytes');
