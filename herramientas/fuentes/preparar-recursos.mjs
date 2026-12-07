import sharp from 'sharp';import fs from 'node:fs';import path from 'node:path';
const S='/home/user/src/definitivo-main/assets', O='/home/user/work/site/assets';
const mk=d=>fs.mkdirSync(d,{recursive:true});
const out=[];
async function conv(src,dst,{max=1000,q=80,thumb=480}={}){mk(path.dirname(dst));
  const img=sharp(src);const m=await img.metadata();
  await sharp(src).resize({width:max,height:max,fit:'inside',withoutEnlargement:true}).webp({quality:q,alphaQuality:90,effort:6}).toFile(dst);
  if(thumb){await sharp(src).resize({width:thumb,height:thumb,fit:'inside',withoutEnlargement:true}).webp({quality:q,alphaQuality:85,effort:6}).toFile(dst.replace(/\.webp$/,'-480.webp'))}
  out.push([path.relative(O,dst),m.width+'x'+m.height,(fs.statSync(src).size/1024|0)+'KB→'+(fs.statSync(dst).size/1024|0)+'KB'])}
for(const f of fs.readdirSync(S+'/catalogo-original-recortado'))await conv(`${S}/catalogo-original-recortado/${f}`,`${O}/img/oficial-recortado/${f}`,{max:1200});
for(const f of ['anillo-flor-oro','anillo-floral-circones','anillo-media-bolita','anillo-relieve-cristo','anillo-rombo-floral','anillo-solitario-circon','cintillo-cinco-rubies','colgante-cara-cristo','colgante-san-expedito','colgante-virgen-nina','pulsera-turbillon'])await conv(`${S}/catalogo-retocado/${f}.webp`,`${O}/img/retocado/${f}.webp`);
const R={'01':'anillo-6','02':'anillo-7','03':'anillo-8','04':'anillo-32'};
for(const [k,v] of Object.entries(R)){await conv(`${S}/real3d/${k}-preview.webp`,`${O}/img/render3d/${v}.webp`,{max:900});
  mk(`${O}/img/360`);await sharp(`${S}/real3d/${k}-360.webp`).resize(2400,2400).webp({quality:74,alphaQuality:80,effort:6}).toFile(`${O}/img/360/${v}.webp`);out.push(['img/360/'+v+'.webp','3600²→2400²',(fs.statSync(`${O}/img/360/${v}.webp`).size/1024|0)+'KB'])}
mk(O+'/fonts');for(const f of fs.readdirSync(S+'/fonts'))fs.copyFileSync(`${S}/fonts/${f}`,`${O}/fonts/${f}`);
fs.copyFileSync(S+'/favicon.svg',O+'/../favicon.svg');
mk(O+'/3d');for(const f of fs.readdirSync('/home/user/work/build3d'))if(f.endsWith('.glb'))fs.copyFileSync('/home/user/work/build3d/'+f,O+'/3d/'+f);
console.table(out);
