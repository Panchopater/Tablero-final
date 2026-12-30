const UA='TableroFinalBot/1.0 (+https://panchopater.github.io/Tablero-final/)';
async function g(u){try{const c=new AbortController();setTimeout(()=>c.abort(),25000);const r=await fetch(u,{signal:c.signal,headers:{'User-Agent':UA,Origin:'https://panchopater.github.io'}});return [r.status,await r.text(),r.headers.get('access-control-allow-origin')]}catch(e){return ['ERR',String(e.cause?.code||e.message)]}}
const nx=t=>[...t.matchAll(/self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)<\/script>/g)].map(m=>{try{return JSON.parse('"'+m[1]+'"')}catch{return ''}}).join('');
const strip=h=>h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ');
const around=(tag,t,re,a=300,b=1500)=>{const i=t.search(re);console.log('S '+tag,i,i<0?'-':t.slice(Math.max(0,i-a),i+b).replace(/\s+/g,' '))};
const links=(t,re)=>[...new Set([...t.matchAll(/href="([^"]+)"/g)].map(m=>m[1]).filter(x=>re.test(x)))];
const J=JSON.stringify,B='https://www.thesportsdb.com/api/v1/json/123/',W=ms=>new Promise(r=>setTimeout(r,ms));
async function q(p){for(let i=0;i<3;i++){const [s,t]=await g(B+p);await W(3500);if(s===429){await W(62000);continue}try{return JSON.parse(t)||{}}catch{return {}}}return {}}
for(const c of ['World','Europe','South America','International','Africa','Asia','Americas','Argentina','North America']){const j=await q('search_all_leagues.php?s=Basketball&c='+encodeURIComponent(c));console.log('S C',c,J((j.countries||j.leagues||[]).map(l=>l.idLeague+'='+l.strLeague+'/'+l.strCurrentSeason)));}
