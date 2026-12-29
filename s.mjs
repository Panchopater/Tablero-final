const UA='TableroFinalBot/1.0 (+https://panchopater.github.io/Tablero-final/)';
async function g(u){try{const c=new AbortController();setTimeout(()=>c.abort(),25000);const r=await fetch(u,{signal:c.signal,headers:{'User-Agent':UA,Origin:'https://panchopater.github.io'}});return [r.status,await r.text(),r.headers.get('access-control-allow-origin')]}catch(e){return ['ERR',String(e.cause?.code||e.message)]}}
const nx=t=>[...t.matchAll(/self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)<\/script>/g)].map(m=>{try{return JSON.parse('"'+m[1]+'"')}catch{return ''}}).join('');
const strip=h=>h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ');
const around=(tag,t,re,a=300,b=1500)=>{const i=t.search(re);console.log('S '+tag,i,i<0?'-':t.slice(Math.max(0,i-a),i+b).replace(/\s+/g,' '))};
const links=(t,re)=>[...new Set([...t.matchAll(/href="([^"]+)"/g)].map(m=>m[1]).filter(x=>re.test(x)))];
for(const u of ['https://www.thesportsdb.com/api/v1/json/123/eventsround.php?id=4578&r=13&s=2026-2027','https://api-live.euroleague.net/v3/competitions/E/seasons/E2026/rounds/20/basicstandings','https://api-live.euroleague.net/v2/competitions/E/seasons/E2026/games/193','https://www.aba-liga.com/calendar/26/1/']){const [s,t,c]=await g(u);console.log('S',s,'cors',c,t.length,u,t.slice(0,160).replace(/\s+/g,' '));}
