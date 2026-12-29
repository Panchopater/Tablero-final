const g=async u=>{const r=await fetch(u);const t=await r.text();return [r.status,t,r.headers.get('content-encoding')]};
for (const [c,s] of [['U','U2026'],['E','E2026']]) {
 const [a,t]=await g(`https://api-live.euroleague.net/v2/competitions/${c}/seasons/${s}/games?limit=400`);const d=JSON.parse(t).data;const pl=d.filter(x=>x.played);const n=Math.max(...pl.map(x=>x.round));
 console.log('S',s,d.length,'jugados',pl.length,'ronda',n,[...new Set(d.map(x=>x.group?.name+'/'+x.phaseType?.code))],[...new Set(d.map(x=>x.gameStatus))]);
 const names=new Map();d.forEach(x=>[x.local,x.road].forEach(y=>names.set(y.club.tvCode+'/'+y.club.code,y.club.abbreviatedName)));console.log('S',[...names].map(x=>x.join('=')).join('; '));
 const [b,q]=await g(`https://api-live.euroleague.net/v3/competitions/${c}/seasons/${s}/rounds/${n}/basicstandings`);const j=JSON.parse(q);console.log('S tabla',b,Array.isArray(j)?'array '+j.length:Object.keys(j),JSON.stringify((Array.isArray(j)?j:[j]).map(z=>[z.group?.name||z.name,z.teams?.length,z.teams?.[0]?.groupName,z.teams?.[0]?.club?.abbreviatedName])));
 const ot=pl.find(x=>Object.keys(x.local.partials.extraPeriods||{}).length);if(ot){console.log('S OT',ot.gameCode,JSON.stringify(ot.local.partials));const [,bx]=await g(`https://live.euroleague.net/api/Boxscore?gamecode=${ot.gameCode}&seasoncode=${s}`);const B=JSON.parse(bx);console.log('S',JSON.stringify(B.ByQuarter),Object.keys(B.Stats[0]),JSON.stringify(B.Stats[0].totr),JSON.stringify(B.Stats[0].PlayersStats.filter(p=>!/:/.test(p.Minutes)).slice(0,1)))}
}
for (const n of [193,200]){const [a,t]=await g(`https://live.euroleague.net/api/Boxscore?gamecode=${n}&seasoncode=E2026`);console.log('S futuro',n,a,t.length,t.slice(0,200));}
