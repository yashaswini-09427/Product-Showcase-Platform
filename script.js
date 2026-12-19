/* ShowCase – frontend-only SPA (hash routing + LocalStorage). */
const $ = s => document.querySelector(s);
const ls = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CATS = {Electronics:'fa-headphones','Fashion':'fa-shirt','Books':'fa-book','Home & Living':'fa-couch','Sports & Outdoors':'fa-person-hiking','Gaming':'fa-gamepad'};

/* ---- Seed data: name|category|brand|price|rating|inStock|description|features|specs|tags ---- */
const SEED = `Aero ANC Headphones|Electronics|Sonara|199|4.7|1|Over-ear wireless headphones with active noise cancelling.|40h battery;ANC;Bluetooth 5.3|Weight:250 g;Driver:40 mm|audio,wireless
Pulse Smartwatch|Electronics|Voltix|149|4.4|1|Fitness smartwatch with heart-rate and GPS tracking.|GPS;7-day battery;Water resistant|Display:1.4" AMOLED;Battery:7 days|wearable,fitness
Beam 4K Projector|Electronics|Voltix|329|4.2|0|Compact 4K projector for movie nights.|4K;Wi-Fi;Auto keystone|Brightness:800 lumens;Throw:1.5-3 m|video,home
Linen Overshirt|Fashion|Threadly|59|4.5|1|Breathable linen overshirt for warm days.|100% linen;Relaxed fit;Machine washable|Sizes:S-XL;Material:Linen|clothing,summer
Trail City Sneakers|Fashion|Northlane|89|4.6|1|Everyday sneakers with cushioned soles.|Memory foam;Recycled mesh;Grippy sole|Sizes:6-12;Weight:300 g|shoes,casual
Canvas Weekender Bag|Fashion|Northlane|74|4.3|1|Durable canvas bag for short trips.|35 L;Leather handles;Shoe pocket|Capacity:35 L;Material:Waxed canvas|bag,travel
The Quiet Compiler|Books|Pagewise|18|4.8|1|A clear guide to how programming languages work.|320 pages;Illustrated;Exercises|Format:Paperback;Pages:320|tech,learning
Designing Everyday Things|Books|Pagewise|15|4.5|1|Principles of usable, human-centred design.|Case studies;Updated edition;Index|Format:Paperback;Pages:368|design,ux
Atlas of Small Places|Books|Pagewise|24|4.1|0|Photo essays on hidden towns around the world.|Full colour;Hardcover;200 photos|Format:Hardcover;Pages:240|travel,photography
Ember Ceramic Lamp|Home & Living|Hearth&Co|65|4.4|1|Handmade ceramic lamp with warm light.|Dimmable;Handmade;E27 bulb|Height:38 cm;Power:9 W|lighting,decor
Cloud Linen Duvet Set|Home & Living|Nestwell|110|4.7|1|Soft washed-linen duvet cover and pillowcases.|Washed linen;Hypoallergenic;4 colours|Size:Queen;Pieces:3|bedroom,linen
Brew Pour-Over Kit|Home & Living|Hearth&Co|45|4.6|1|Glass dripper, server and reusable filter.|Borosilicate glass;600 ml;Dishwasher safe|Capacity:600 ml;Material:Glass|kitchen,coffee
Ridge 40L Backpack|Sports & Outdoors|Summit Gear|129|4.7|1|Weatherproof hiking backpack with rain cover.|Rain cover;Hip belt;Hydration ready|Capacity:40 L;Weight:1.2 kg|hiking,bag
Flow Yoga Mat Pro|Sports & Outdoors|Stridex|49|4.3|1|Non-slip 6 mm yoga mat with carry strap.|6 mm;Non-slip;Eco TPE|Size:183x61 cm;Weight:1 kg|yoga,fitness
Peak Trekking Poles|Sports & Outdoors|Summit Gear|55|4.0|0|Lightweight adjustable carbon poles.|Carbon;Cork grips;Foldable|Length:100-130 cm;Weight:440 g/pair|hiking,gear
Nova Wireless Controller|Gaming|Joypad|59|4.5|1|Low-latency controller for PC and mobile.|Hall sensors;20h battery;Remappable|Connection:Bluetooth/USB;Weight:210 g|controller,pc
Forge Mechanical Keyboard|Gaming|Pixelforge|109|4.6|1|Hot-swappable 75% mechanical keyboard.|Hot-swap;RGB;PBT keycaps|Layout:75%;Switches:Linear|keyboard,rgb
Vector Gaming Mouse|Gaming|Pixelforge|69|4.4|1|Ultralight mouse with a 26K DPI sensor.|58 g;26K DPI;Wireless|Weight:58 g;Battery:70 h|mouse,esports`;
const mkImgs = (n, i) => [1,2,3].map(k => `https://picsum.photos/seed/showcase${i}x${k}/700/525`);
const seedProducts = () => SEED.split('\n').map((l, i) => { const [name,category,brand,price,rating,stock,description,f,s,t] = l.split('|');
  return {id:i+1,name,category,brand,price:+price,rating:+rating,inStock:stock==='1',description,images:mkImgs(name,i+1),
    features:f.split(';'),specs:Object.fromEntries(s.split(';').map(x=>x.split(':'))),tags:t.split(','),sales:(i*37)%50+10}; });

/* ---- State ---- */
let P = ls('sc_products', null) || seedProducts(); save('sc_products', P);
let wish = ls('sc_wish', []), cmp = ls('sc_cmp', []), reviews = ls('sc_reviews', {}), recent = ls('sc_recent', []);
let users = ls('sc_users', [{name:'Admin',email:'admin@showcase.com',pass:'Admin@123',role:'admin'}]); save('sc_users', users);
let me = ls('sc_session', null), view = 'grid';
const byId = id => P.find(p => p.id === +id);
const avg = p => { const r = reviews[p.id] || []; const all = [...r.map(x=>x.stars), p.rating]; return (all.reduce((a,b)=>a+b,0)/all.length).toFixed(1); };
const stars = n => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
const toast = m => { const t = $('#toast'); t.textContent = m; t.className = 'show'; setTimeout(() => t.className = '', 2200); };

/* ---- Reusable components ---- */
const card = p => `<article class="card"><a href="#/product/${p.id}"><img loading="lazy" src="${p.images[0]}" alt="${esc(p.name)}"></a>
 <div class="cb"><span class="tag">${esc(p.category)}</span><h3><a href="#/product/${p.id}">${esc(p.name)}</a></h3>
 <div class="mu">${esc(p.brand)} · <span class="stars">${stars(avg(p))}</span> ${avg(p)}</div>
 <div class="price">$${p.price} <small class="${p.inStock?'in':'out'}">${p.inStock?'In stock':'Out of stock'}</small></div>
 <div class="row" style="margin-top:.5rem"><button class="btn sm" onclick="toggleWish(${p.id})">${wish.includes(p.id)?'♥ Saved':'♡ Wishlist'}</button>
 <button class="btn sm alt" onclick="toggleCmp(${p.id})">${cmp.includes(p.id)?'Remove':'Compare'}</button></div></div></article>`;
const section = (t, arr, link) => `<h2>${t}</h2><div class="grid">${arr.map(card).join('')}</div>${link?`<p><a class="btn alt" href="${link}">View all</a></p>`:''}`;
const badges = () => { $('#wishN').textContent = wish.length; $('#cmpN').textContent = cmp.length;
  $('#authLinks').innerHTML = me ? `${me.role==='admin'?'<a href="#/admin">Admin</a>':''}<a href="#" onclick="logout();return false">Logout (${esc(me.name)})</a>` : '<a href="#/login">Login</a>'; };

/* ---- Actions ---- */
function toggleWish(id){ wish = wish.includes(id) ? wish.filter(x=>x!==id) : [...wish,id]; save('sc_wish',wish); toast('Wishlist updated'); route(); }
function toggleCmp(id){ if(!cmp.includes(id) && cmp.length>=3) return toast('You can compare up to 3 products'); cmp = cmp.includes(id)?cmp.filter(x=>x!==id):[...cmp,id]; save('sc_cmp',cmp); toast('Comparison updated'); route(); }
function share(id){ const u = location.href.split('#')[0]+'#/product/'+id; navigator.share ? navigator.share({title:byId(id).name,url:u}).catch(()=>{}) : navigator.clipboard.writeText(u).then(()=>toast('Link copied')); }
function logout(){ me=null; localStorage.removeItem('sc_session'); location.hash='#/home'; route(); }
function exportCSV(){ const rows=[['ID','Name','Category','Brand','Price','Rating','In stock']].concat(P.map(p=>[p.id,p.name,p.category,p.brand,p.price,p.rating,p.inStock]));
  const csv = rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n'); const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download='catalog.csv'; a.click(); }

/* ---- Views ---- */
const V = {};
V.home = () => `<section class="hero"><h1>Find products worth showing off</h1><p>Compare, save and review 18+ products across six categories.</p>
 <a class="btn alt" href="#/catalog">Browse catalog</a><a class="btn alt" href="#/categories">Shop categories</a></section>
 ${section('Featured products',[...P].sort((a,b)=>b.rating-a.rating).slice(0,4),'#/catalog')}
 ${section('Latest arrivals',[...P].sort((a,b)=>b.id-a.id).slice(0,4))}
 ${section('Best sellers',[...P].sort((a,b)=>b.sales-a.sales).slice(0,4))}
 <h2>Popular categories</h2>${V.categories(true)}
 <p style="text-align:center;margin-top:2rem"><a class="btn" href="#/contact">Ask us about a product</a></p>
 ${recent.length?section('Recently viewed',recent.map(byId).filter(Boolean).slice(0,4)):''}`;
V.categories = inner => `${inner===true?'':'<h2>Categories</h2>'}<div class="cats">${Object.entries(CATS).map(([c,i])=>`<a class="cat" href="#/catalog?cat=${encodeURIComponent(c)}"><i class="fa-solid ${i}"></i>${c}</a>`).join('')}</div>`;
V.catalog = q => { const f = Object.assign({cat:'',s:'',sort:'',stock:''}, q);
  let a = P.filter(p => (!f.cat||p.category===f.cat) && (!f.stock||(f.stock==='in')===p.inStock) &&
    (!f.s||(p.name+p.brand+p.tags.join(' ')).toLowerCase().includes(f.s.toLowerCase())));
  if(f.sort==='pa')a.sort((x,y)=>x.price-y.price); if(f.sort==='pd')a.sort((x,y)=>y.price-x.price); if(f.sort==='r')a.sort((x,y)=>avg(y)-avg(x));
  const sel=(v,c)=>v===c?'selected':'';
  return `<h2>Product catalog</h2><div class="bar"><input id="fs" placeholder="Search products, brands, tags" value="${esc(f.s)}" aria-label="Search">
  <select id="fc"><option value="">All categories</option>${Object.keys(CATS).map(c=>`<option ${sel(f.cat,c)}>${c}</option>`).join('')}</select>
  <select id="fo"><option value="">Sort</option><option value="pa" ${sel(f.sort,'pa')}>Price: low to high</option><option value="pd" ${sel(f.sort,'pd')}>Price: high to low</option><option value="r" ${sel(f.sort,'r')}>Top rated</option></select>
  <select id="fk"><option value="">Any stock</option><option value="in" ${sel(f.stock,'in')}>In stock</option><option value="out" ${sel(f.stock,'out')}>Out of stock</option></select>
  <button class="btn alt" onclick="view='grid';route()">Grid</button><button class="btn alt" onclick="view='list';route()">List</button></div>
  <p class="mu">${a.length} products</p><div class="grid ${view==='list'?'list':''}">${a.map(card).join('')||'<p>No products match. Try clearing a filter.</p>'}</div>`; };
V.product = id => { const p = byId(id); if(!p) return '<p>Product not found. <a href="#/catalog">Back to catalog</a></p>';
  recent = [p.id,...recent.filter(x=>x!==p.id)].slice(0,8); save('sc_recent',recent);
  const rv = reviews[p.id]||[];
  return `<div class="detail"><div><img id="big" src="${p.images[0]}" alt="${esc(p.name)}"><div class="thumbs">${p.images.map((s,i)=>`<img src="${s}" class="${i?'':'on'}" alt="View ${i+1}" onclick="$('#big').src=this.src;document.querySelectorAll('.thumbs img').forEach(x=>x.classList.remove('on'));this.classList.add('on')">`).join('')}</div></div>
  <div><span class="tag">${esc(p.category)}</span><h1>${esc(p.name)}</h1><p class="mu">By <a href="#/brands?b=${encodeURIComponent(p.brand)}"><u>${esc(p.brand)}</u></a> · <span class="stars">${stars(avg(p))}</span> ${avg(p)} (${rv.length} reviews)</p>
  <p class="price">$${p.price}</p><p class="${p.inStock?'in':'out'}">${p.inStock?'In stock':'Out of stock'}</p><p>${esc(p.description)}</p>
  <ul>${p.features.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>
  <table><tr><th colspan=2>Specifications</th></tr>${Object.entries(p.specs).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>
  <div class="row" style="margin-top:1rem"><button class="btn" onclick="toggleWish(${p.id})">${wish.includes(p.id)?'♥ Saved':'♡ Add to wishlist'}</button>
  <button class="btn alt" onclick="toggleCmp(${p.id})">${cmp.includes(p.id)?'Remove from compare':'Add to compare'}</button><button class="btn alt" onclick="share(${p.id})">Share</button></div></div></div>
  <h2>Customer reviews</h2>${rv.map(r=>`<div class="rev"><b>${esc(r.name)}</b> <span class="stars">${stars(r.stars)}</span><p>${esc(r.text)}</p></div>`).join('')||'<p class="mu">No reviews yet. Be the first to review this product.</p>'}
  <form class="form" onsubmit="return addReview(event,${p.id})" novalidate><h3>Write a review</h3><input name="name" placeholder="Your name" value="${me?esc(me.name):''}">
  <select name="stars"><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option></select>
  <textarea name="text" rows="3" placeholder="Your review (min 10 characters)"></textarea><span class="err"></span><button class="btn">Submit review</button></form>
  ${section('Related products',P.filter(x=>x.category===p.category&&x.id!==p.id).slice(0,4))}`; };
function addReview(e,id){ e.preventDefault(); const f=e.target, n=f.name.value.trim(), t=f.text.value.trim();
  if(!n||t.length<10){ f.querySelector('.err').textContent='Enter your name and a review of at least 10 characters.'; return false; }
  (reviews[id]=reviews[id]||[]).unshift({name:n,stars:+f.stars.value,text:t}); save('sc_reviews',reviews); toast('Review saved'); route(); return false; }
V.compare = () => { const a = cmp.map(byId).filter(Boolean); if(a.length<2) return `<h2>Compare products</h2><p>Select at least 2 products to compare (max 3). <a class="btn alt" href="#/catalog">Choose products</a></p>`;
  const keys=[...new Set(a.flatMap(p=>Object.keys(p.specs)))]; const r=(l,fn)=>`<tr><th>${l}</th>${a.map(p=>`<td>${fn(p)}</td>`).join('')}</tr>`;
  return `<h2>Compare products</h2><table>${r('Product',p=>`<a href="#/product/${p.id}"><b>${esc(p.name)}</b></a><br><button class="btn sm alt" onclick="toggleCmp(${p.id})">Remove</button>`)}
  ${r('Price',p=>'$'+p.price)}${r('Rating',p=>avg(p)+' ★')}${r('Stock',p=>p.inStock?'In stock':'Out of stock')}${r('Features',p=>p.features.map(esc).join('<br>'))}
  ${keys.map(k=>r(esc(k),p=>esc(p.specs[k]||'-'))).join('')}</table>`; };
V.wishlist = () => { const a=wish.map(byId).filter(Boolean); return `<h2>Your wishlist</h2>${a.length?`<div class="grid">${a.map(card).join('')}</div>`:'<p>Your wishlist is empty. <a href="#/catalog">Find something to save</a>.</p>'}`; };
V.brands = q => { const brands=[...new Set(P.map(p=>p.brand))]; if(q.b){ const a=P.filter(p=>p.brand===q.b);
  return `<h2>${esc(q.b)}</h2><p>${esc(q.b)} makes ${[...new Set(a.map(p=>p.category))].join(' and ')} products featured on ShowCase.</p>${a.length?`<div class="grid">${a.map(card).join('')}</div>`:'<p>No products listed for this brand.</p>'}<p><a href="#/brands">All brands</a></p>`; }
  return `<h2>Brands</h2><div class="cats">${brands.map(b=>`<a class="cat" href="#/brands?b=${encodeURIComponent(b)}"><i class="fa-solid fa-building"></i>${esc(b)}<div class="mu">${P.filter(p=>p.brand===b).length} products</div></a>`).join('')}</div>`; };
V.contact = () => `<h2>Contact / inquiry</h2><form class="form" onsubmit="return sendMsg(event)" novalidate>
  <input name="name" placeholder="Name"><input name="email" type="email" placeholder="Email"><input name="subject" placeholder="Subject"><textarea name="msg" rows="4" placeholder="Message"></textarea>
  <span class="err"></span><button class="btn">Send inquiry</button></form>`;
function sendMsg(e){ e.preventDefault(); const f=e.target; let m='';
  if(f.name.value.trim().length<2)m='Enter your name.'; else if(!/^\S+@\S+\.\S+$/.test(f.email.value))m='Enter a valid email address.'; else if(!f.subject.value.trim())m='Enter a subject.'; else if(f.msg.value.trim().length<10)m='Message must be at least 10 characters.';
  f.querySelector('.err').textContent=m; if(m)return false; const l=ls('sc_inquiries',[]); l.push({name:f.name.value,email:f.email.value,subject:f.subject.value,msg:f.msg.value}); save('sc_inquiries',l); f.reset(); toast('Inquiry sent. We will reply by email.'); return false; }
V.login = () => `<h2>Login / Register</h2><p class="note">Frontend-only demo: accounts and passwords are stored in your browser's LocalStorage and are <b>not secure</b>. Never use a real password. Demo admin: admin@showcase.com / Admin@123</p><br>
  <div class="row" style="align-items:flex-start;gap:2rem"><form class="form" onsubmit="return doLogin(event)" novalidate><h3>Login</h3><input name="email" type="email" placeholder="Email"><input name="pass" type="password" placeholder="Password"><span class="err"></span><button class="btn">Login</button></form>
  <form class="form" onsubmit="return doReg(event)" novalidate><h3>Register (User role)</h3><input name="name" placeholder="Name"><input name="email" type="email" placeholder="Email"><input name="pass" type="password" placeholder="Password (min 6)"><span class="err"></span><button class="btn">Create account</button></form></div>`;
function doLogin(e){ e.preventDefault(); const f=e.target, u=users.find(x=>x.email===f.email.value.trim().toLowerCase()&&x.pass===f.pass.value);
  if(!u){ f.querySelector('.err').textContent='Email or password is incorrect.'; return false; } me=u; save('sc_session',me); toast('Welcome, '+u.name); location.hash=u.role==='admin'?'#/admin':'#/home'; return false; }
function doReg(e){ e.preventDefault(); const f=e.target, em=f.email.value.trim().toLowerCase(); let m='';
  if(f.name.value.trim().length<2)m='Enter your name.'; else if(!/^\S+@\S+\.\S+$/.test(em))m='Enter a valid email.'; else if(f.pass.value.length<6)m='Password needs at least 6 characters.'; else if(users.some(x=>x.email===em))m='That email is already registered.';
  f.querySelector('.err').textContent=m; if(m)return false; const u={name:f.name.value.trim(),email:em,pass:f.pass.value,role:'user'}; users.push(u); save('sc_users',users); me=u; save('sc_session',me); toast('Account created'); location.hash='#/home'; return false; }
let editId = null;
V.admin = () => { if(!me||me.role!=='admin') return '<p>Admin access only. <a href="#/login">Login as admin</a>.</p>';
  const e = editId?byId(editId):{}, nrev=Object.values(reviews).reduce((a,r)=>a+r.length,0);
  return `<h2>Admin dashboard</h2><div class="grid"><div class="stat"><b>${P.length}</b>Products</div><div class="stat"><b>${new Set(P.map(p=>p.category)).size}</b>Categories</div><div class="stat"><b>${nrev}</b>Reviews</div><div class="stat"><b>${wish.length}</b>Wishlisted</div></div>
  <h3>Average rating by category</h3>${Object.keys(CATS).map(c=>{const a=P.filter(p=>p.category===c);const v=a.length?a.reduce((s,p)=>s+ +avg(p),0)/a.length:0;return `<div class="row"><span style="width:150px">${c}</span><div style="background:var(--p);height:12px;border-radius:6px;width:${v*18}%"></div> ${v.toFixed(1)}</div>`}).join('')}
  <h3>${editId?'Edit':'Add'} product</h3><form class="form" onsubmit="return saveProd(event)" novalidate><input name="name" placeholder="Name" value="${esc(e.name||'')}">
  <select name="category">${Object.keys(CATS).map(c=>`<option ${e.category===c?'selected':''}>${c}</option>`).join('')}</select><input name="brand" placeholder="Brand" value="${esc(e.brand||'')}">
  <input name="price" type="number" min="1" step="0.01" placeholder="Price" value="${e.price||''}"><input name="rating" type="number" min="1" max="5" step="0.1" placeholder="Rating (1-5)" value="${e.rating||''}">
  <input name="image" placeholder="Image URL (optional)" value="${esc(e.images?e.images[0]:'')}"><textarea name="description" placeholder="Description">${esc(e.description||'')}</textarea>
  <label><input type="checkbox" name="inStock" style="width:auto" ${e.inStock!==false?'checked':''}> In stock</label><span class="err"></span><button class="btn">${editId?'Save changes':'Add product'}</button></form>
  <h3>Manage products</h3><div class="row"><button class="btn alt" onclick="exportCSV()">Export CSV</button></div><table><tr><th>Name</th><th>Price</th><th>Stock</th><th>Actions</th></tr>
  ${P.map(p=>`<tr><td>${esc(p.name)}</td><td>$${p.price}</td><td>${p.inStock?'In stock':'Out'}</td><td class="row"><button class="btn sm alt" onclick="editId=${p.id};route()">Edit</button><button class="btn sm alt" onclick="flipStock(${p.id})">Toggle stock</button><button class="btn sm" onclick="delProd(${p.id})">Delete</button></td></tr>`).join('')}</table>`; };
function saveProd(ev){ ev.preventDefault(); const f=ev.target; let m='';
  if(f.name.value.trim().length<2)m='Enter a product name.'; else if(!f.brand.value.trim())m='Enter a brand.'; else if(!(+f.price.value>0))m='Enter a price above 0.'; else if(!(+f.rating.value>=1&&+f.rating.value<=5))m='Rating must be between 1 and 5.';
  f.querySelector('.err').textContent=m; if(m)return false;
  const id=editId||Math.max(0,...P.map(p=>p.id))+1, old=editId?byId(editId):null, img=f.image.value.trim()||(old?old.images[0]:`https://picsum.photos/seed/showcase${id}/700/525`);
  const np={id,name:f.name.value.trim(),category:f.category.value,brand:f.brand.value.trim(),price:+f.price.value,rating:+f.rating.value,inStock:f.inStock.checked,description:f.description.value.trim(),
    images:old?[img,...old.images.slice(1)]:[img],features:old?old.features:['Added by admin'],specs:old?old.specs:{Brand:f.brand.value.trim()},tags:old?old.tags:[],sales:old?old.sales:0};
  P=old?P.map(p=>p.id===id?np:p):[...P,np]; save('sc_products',P); toast(old?'Product updated':'Product added'); editId=null; route(); return false; }
function delProd(id){ if(!confirm('Delete this product?'))return; P=P.filter(p=>p.id!==id); wish=wish.filter(x=>x!==id); cmp=cmp.filter(x=>x!==id); save('sc_products',P); save('sc_wish',wish); save('sc_cmp',cmp); toast('Product deleted'); route(); }
function flipStock(id){ const p=byId(id); p.inStock=!p.inStock; save('sc_products',P); route(); }

/* ---- Router ---- */
function route(){ const [path,qs]=(location.hash||'#/home').slice(2).split('?'), q=Object.fromEntries(new URLSearchParams(qs||'')); const [name,arg]=path.split('/');
  const fn=V[name]||V.home; $('#app').innerHTML = name==='product'?fn(arg):fn(q); badges(); $('#menu').classList.remove('open');
  if(name==='catalog'){ const go=()=>{ location.hash=`#/catalog?${new URLSearchParams({s:$('#fs').value,cat:$('#fc').value,sort:$('#fo').value,stock:$('#fk').value})}`; };
    ['fc','fo','fk'].forEach(i=>$('#'+i).onchange=go); $('#fs').onkeydown=e=>{ if(e.key==='Enter')go(); }; $('#fs').onchange=go; } }
addEventListener('hashchange',()=>{ editId=null; route(); window.scrollTo(0,0); });
$('#burger').onclick=()=>$('#menu').classList.toggle('open');
$('#theme').onclick=()=>{ const d=document.documentElement.dataset.theme==='dark'?'light':'dark'; document.documentElement.dataset.theme=d; localStorage.setItem('sc_theme',d); };
document.documentElement.dataset.theme=localStorage.getItem('sc_theme')||'light'; route();