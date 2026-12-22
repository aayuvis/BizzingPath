// How lib/usa-map.json and public/art/usa.svg were made. In an empty folder: npm i us-atlas topojson-client, then node this file there.
// states → 12 work regions, as SVG paths (us-atlas, US Census shapes, Albers, 975×610)
const fs=require('fs'),t=require('topojson-client');
const s=JSON.parse(fs.readFileSync('node_modules/us-atlas/states-albers-10m.json')),c=JSON.parse(fs.readFileSync('node_modules/us-atlas/counties-albers-10m.json'));
const F={AL:'01',AK:'02',AZ:'04',AR:'05',CA:'06',CO:'08',CT:'09',DE:'10',DC:'11',FL:'12',GA:'13',HI:'15',ID:'16',IL:'17',IN:'18',IA:'19',KS:'20',KY:'21',LA:'22',ME:'23',MD:'24',MA:'25',MI:'26',MN:'27',MS:'28',MO:'29',MT:'30',NE:'31',NV:'32',NH:'33',NJ:'34',NM:'35',NY:'36',NC:'37',ND:'38',OH:'39',OK:'40',OR:'41',PA:'42',RI:'44',SC:'45',SD:'46',TN:'47',TX:'48',UT:'49',VT:'50',VA:'51',WA:'53',WV:'54',WI:'55',WY:'56'};
const R={'new-york':'NY NJ','new-england':'MA CT RI NH VT ME',capital:'DC MD VA DE PA WV',south:'NC SC GA TN AL MS KY AR',florida:'FL',texas:'TX OK LA',midwest:'IL MI OH IN WI MN IA MO KS NE SD ND',mountain:'CO UT ID MT WY',southwest:'AZ NM NV',northwest:'WA OR'};
const socal=['06037','06059','06065','06071','06073','06025','06111','06083','06079','06029'];
const topo=(T,gs)=>t.merge(T,gs);
const dp=(ring)=>{ // drop points closer than .9px to the last kept one
 const o=[ring[0]];for(const p of ring.slice(1,-1)){const q=o[o.length-1];if(Math.hypot(p[0]-q[0],p[1]-q[1])>=1.4)o.push(p)}return o};
const area=r=>{let a=0;for(let i=0;i<r.length;i++){const[x,y]=r[i],[u,v]=r[(i+1)%r.length];a+=x*v-u*y}return Math.abs(a/2)};
const path=g=>g.coordinates.flatMap(p=>p.slice(0,1)).map(dp).filter(r=>r.length>3&&area(r)>6).map(r=>'M'+r.map(p=>p.map(v=>Math.round(v*10)/10).join(' ')).join('L')+'Z').join('');
const out={};
for(const[k,v]of Object.entries(R)){const ids=v.split(' ').map(x=>F[x]);out[k]=path(topo(s,s.objects.states.geometries.filter(g=>ids.includes(g.id))))}
const ca=c.objects.counties.geometries.filter(g=>g.id.startsWith('06'));
out['southern-california']=path(topo(c,ca.filter(g=>socal.includes(g.id))));out['bay-area']=path(topo(c,ca.filter(g=>!socal.includes(g.id))));
const rest=path(topo(s,s.objects.states.geometries.filter(g=>[F.AK,F.HI].includes(g.id))));
const lines=t.mesh(s,s.objects.states,(a,b)=>a!==b).coordinates.map(dp).filter(r=>r.length>1).map(r=>'M'+r.map(p=>p.map(v=>Math.round(v*10)/10).join(' ')).join('L')).join('');
fs.writeFileSync('usa-map.json',JSON.stringify({view:'0 0 975 610',regions:out,rest,lines}));
console.log(fs.statSync('usa-map.json').size,Object.entries(out).map(([k,v])=>k+':'+v.length).join(' '));
// the small picture on the card: the same shapes, one tint each
const tint=['#D4FF3A','#2A2E33','#3A4047','#4B525B','#343A41','#5A626C','#2F343A','#434A52','#525A64','#3F464E','#AFCF3A','#484F58'];
fs.writeFileSync('usa.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 975 610">${Object.values(out).map((d,i)=>`<path d="${d.replace(/(\d+)\.\d/g,'$1')}" fill="${tint[i]}" stroke="#0B0D10" stroke-width="3"/>`).join('')}</svg>`);
