'use strict';
let brand = 'all', favoriteOnly = false, STORES = []; let revision = '', datasets=[], selectedYear='';
let favorites = new Set();
try { const cached=JSON.parse(localStorage.getItem('store-wages-2027-favorites')||'[]'); if(Array.isArray(cached))favorites=new Set(cached); } catch {}
const $=id=>document.getElementById(id);
const regions=['台北','新北','基隆','桃園','新竹','苗栗','台中','台南','高雄','宜蘭'];
const normal=s=>String(s??'').toLowerCase().replace(/臺/g,'台').replace(/\s/g,'');
function syncRegions(){const sel=$('region'),old=sel.value;const available=new Set(STORES.filter(s=>brand==='all'||s.brand===brand).map(s=>s.region));sel.replaceChildren(new Option('所有地區',''),...[...regions.filter(r=>available.has(r)),...[...available].filter(r=>!regions.includes(r))].map(r=>new Option(r,r)));if(available.has(old))sel.value=old;}
const storeKey=s=>[s.brand,s.id,s.name].join('|');
const isFav=s=>favorites.has(storeKey(s))||(favorites.has(s.id)&&STORES.filter(t=>t.id===s.id).length===1);
function toggleFav(s){const key=storeKey(s);if(isFav(s)){favorites.delete(key);favorites.delete(s.id);}else favorites.add(key);try{localStorage.setItem('store-wages-2027-favorites',JSON.stringify([...favorites]));}catch{}render();}
function render(){
 const q=normal($('query').value),r=$('region').value,sort=$('sort').value;
 $('clear').hidden=!q;
 let list=STORES.filter(s=>(brand==='all'||s.brand===brand)&&(!r||s.region===r)&&(!favoriteOnly||isFav(s))&&(!q||normal([s.name,s.id,s.region,s.brand,s.brand==='SK'?'SUKIYA':'HAMASUSHI'].join(' ')).includes(q)));
 list.sort((a,b)=>sort==='high'?b.wage-a.wage||a.id-b.id:sort==='low'?a.wage-b.wage||a.id-b.id:sort==='name'?a.name.localeCompare(b.name,'zh-Hant')||a.id-b.id:a.id-b.id);
 $('count').textContent=list.length+' 家門市'+(list.length?' · NT$ '+Math.min(...list.map(x=>x.wage))+(Math.min(...list.map(x=>x.wage))===Math.max(...list.map(x=>x.wage))?'':'–'+Math.max(...list.map(x=>x.wage))):'');
 $('favfilter').innerHTML='<span>'+(favoriteOnly?'★':'☆')+'</span> 我的收藏'+(favorites.size?' ('+favorites.size+')':'');
 $('favfilter').setAttribute('aria-pressed',String(favoriteOnly));
 $('empty').hidden=!!list.length;
 const frag=document.createDocumentFragment();
 for(const s of list){
 const card=document.createElement('article');card.className='store';
 const info=document.createElement('div');info.className='store-main';
 const meta=document.createElement('div');meta.className='meta';
 const tag=document.createElement('span');tag.className='tag '+s.brand.toLowerCase();tag.textContent=s.brand;
 const desc=document.createElement('span');desc.textContent=s.region+' · '+s.id;
 const name=document.createElement('h2');name.textContent=s.name;
 meta.append(tag,desc);info.append(meta,name);
 const pay=document.createElement('div');pay.className='pay';pay.setAttribute('aria-label','時薪 '+s.wage+' 元');const val=document.createElement('strong');val.textContent=s.wage;const unit=document.createElement('small');unit.textContent='元/時';pay.append(val,unit);
 const fav=document.createElement('button');fav.className='fav';fav.textContent=isFav(s)?'★':'☆';fav.setAttribute('aria-label',(isFav(s)?'取消收藏':'收藏')+s.name);fav.setAttribute('aria-pressed',String(isFav(s)));fav.onclick=()=>toggleFav(s);
 card.append(info,pay,fav);frag.append(card);
 }
 $('list').replaceChildren(frag);
}
document.querySelectorAll('[data-brand]').forEach(b=>b.onclick=()=>{brand=b.dataset.brand;document.querySelectorAll('[data-brand]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});syncRegions();render();});
$('query').addEventListener('input',render);$('region').addEventListener('change',render);$('sort').addEventListener('change',render);
$('clear').onclick=()=>{$('query').value='';render();$('query').focus();};$('favfilter').onclick=()=>{favoriteOnly=!favoriteOnly;render();};
$('reset').onclick=()=>{$('query').value='';favoriteOnly=false;$('sort').value='id';document.querySelector('[data-brand=all]').click();$('region').value='';render();};
function displayYear(year){
 const data=datasets.find(s=>s.year===year);if(!data)return;
 selectedYear=year;$('yearSelect').value=year;STORES=data.stores;
 $('year').textContent=year;$('sourceYear').textContent=year;document.title=year+' 門市時薪查詢';
 document.querySelectorAll('[data-brand]').forEach(b=>{b.querySelector('span').textContent=STORES.filter(s=>b.dataset.brand==='all'||s.brand===b.dataset.brand).length;});
 $('updated').textContent='最後更新：'+new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',dateStyle:'medium',timeStyle:'short'}).format(new Date(data.updatedAt));
 const dups=STORES.filter((s,i,a)=>a.some((t,j)=>j!==i&&t.id===s.id&&t.brand===s.brand));const warnings=[...new Set(dups.map(s=>s.brand+' '+s.id))];$('dataWarning').hidden=!warnings.length;$('dataWarning').textContent=warnings.length?'原表店號重複：'+warnings.join('、')+'（門市仍各自顯示）':'';
 syncRegions();render();
}
$('yearSelect').addEventListener('change',()=>displayYear($('yearSelect').value));
let refreshing=false;
async function refresh(){
 if(refreshing)return;refreshing=true;
 try{
 const data=await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='./data.js?v='+Date.now();script.onload=()=>{script.remove();resolve(window.WAGE_DATA);};script.onerror=()=>{script.remove();reject(Error('資料載入失敗'));};document.head.append(script);});
 const loaded=Array.isArray(data?.years)?data.years:(Array.isArray(data?.stores)&&data?.year?[data]:[]);
 if(!loaded.length||loaded.some(s=>typeof s.year!=='string'||!s.year||!Array.isArray(s.stores)||Number.isNaN(Date.parse(s.updatedAt))))throw Error();
 if(data.revision!==revision){
 revision=data.revision;datasets=loaded.slice().sort((a,b)=>a.year.localeCompare(b.year,'zh-Hant',{numeric:true}));
 const preferred=new Intl.DateTimeFormat('en',{timeZone:'Asia/Taipei',year:'numeric'}).format(new Date());
 const target=datasets.some(d=>d.year===selectedYear)?selectedYear:(datasets.some(d=>d.year===preferred)?preferred:datasets[datasets.length-1].year);
 $('yearSelect').replaceChildren(...datasets.map(d=>new Option(d.year,d.year)));displayYear(target);
 }else if(selectedYear){const d=datasets.find(d=>d.year===selectedYear);if(d)$('updated').textContent='最後更新：'+new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',dateStyle:'medium',timeStyle:'short'}).format(new Date(d.updatedAt));}
 }catch{ $('updated').textContent=STORES.length?'目前無法同步，顯示上次載入資料':'無法載入資料，請重新整理'; }finally{refreshing=false;}
}
refresh();window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});setInterval(()=>{if(!document.hidden)refresh();},60000);
