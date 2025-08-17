
// Trocount MVP app.js - frontend only localStorage
const STORE_KEYS = { CART: 'trocount_cart', ORDERS: 'trocount_orders', RFQS: 'trocount_rfqs', CUSTOM: 'trocount_custom_products' };

// --- Firebase helpers (loaded if window.db is defined) ---
async function fbAddOrder(order){
  try{
    if(!window.db) return null;
    const { addDoc, collection } = await import("https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js");
    const ref = await addDoc(collection(window.db, "orders"), order);
    return ref.id;
  }catch(e){ console.error("Firebase add order failed:", e); return null; }
}

async function fbGetOrders(){
  try{
    if(!window.db) return [];
    const { getDocs, collection, query, orderBy } = await import("https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js");
    // Order by date desc if available
    let q = query(collection(window.db, "orders"));
    const snap = await getDocs(q);
    const arr = [];
    snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    // Local sort by date desc if present
    arr.sort((a,b)=> new Date(b.date||0) - new Date(a.date||0));
    return arr;
  }catch(e){ console.error("Firebase get orders failed:", e); return []; }
}



const BASE_PRODUCTS = [
  {id:'p1', name:'Trocount Laptop Pro 14"', brand:'Trocount', price:699, category:'laptops', image:'assets/products/laptop-pro.png', delivery:'3 days', warranty:'1 Year Warranty', specs:'14" FHD, i5, 8GB, 512GB SSD'},
  {id:'p2', name:'HP LaserJet 1020', brand:'HP', price:179, category:'printers', image:'assets/products/printer-lj1020.png', delivery:'3 days', warranty:'1 Year Warranty', specs:'Mono laser, 14 ppm'},
  {id:'p3', name:'Oraimo FreePods 4', brand:'Oraimo', price:29, category:'accessories', image:'assets/products/oraimo-freepods4.png', delivery:'1 day', warranty:'6 Months Warranty', specs:'ENC mic, BT 5.3'},
  {id:'p4', name:'Logitech M185 Mouse', brand:'Logitech', price:12, category:'accessories', image:'assets/products/logi-m185.png', delivery:'1 day', warranty:'6 Months Warranty', specs:'2.4G wireless, nano receiver'},
  {id:'p5', name:'Samsung Galaxy A15', brand:'Samsung', price:199, category:'phones', image:'assets/products/samsung-a15.png', delivery:'2 days', warranty:'1 Year Warranty', specs:'6.5" AMOLED, 4GB/128GB'},
  {id:'p6', name:'TP-Link Archer C6 Router', brand:'TP-Link', price:49, category:'networking', image:'assets/products/tplink-c6.png', delivery:'2 days', warranty:'1 Year Warranty', specs:'AC1200 MU-MIMO'},
  {id:'p7', name:'SanDisk 64GB USB 3.0', brand:'SanDisk', price:9, category:'storage', image:'assets/products/sandisk-64gb.png', delivery:'1 day', warranty:'5 Years Warranty', specs:'Up to 130MB/s'},
  {id:'p8', name:'Dell 24" FHD Monitor', brand:'Dell', price:139, category:'monitors', image:'assets/products/dell-24-monitor.png', delivery:'2 days', warranty:'3 Years Warranty', specs:'24" 1080p, IPS, 75Hz'}
];

function getCustom(){ try{ return JSON.parse(localStorage.getItem(STORE_KEYS.CUSTOM)||'[]'); }catch{ return []; } }
function getAll(){ return BASE_PRODUCTS.concat(getCustom()); }

function saveCart(c){ localStorage.setItem(STORE_KEYS.CART, JSON.stringify(c)); }
function loadCart(){ try{ return JSON.parse(localStorage.getItem(STORE_KEYS.CART)||'[]'); }catch{return [];} }
function saveOrders(o){ localStorage.setItem(STORE_KEYS.ORDERS, JSON.stringify(o)); }
function loadOrders(){ try{ return JSON.parse(localStorage.getItem(STORE_KEYS.ORDERS)||'[]'); }catch{return [];} }
function saveRFQs(r){ localStorage.setItem(STORE_KEYS.RFQS, JSON.stringify(r)); }
function loadRFQs(){ try{ return JSON.parse(localStorage.getItem(STORE_KEYS.RFQS)||'[]'); }catch{return [];} }

function updateMiniCart(){ const el=document.querySelector('[data-cart-count]'); if(!el) return; const cart=loadCart(); let cnt=0; cart.forEach(i=>cnt+=i.qty); el.textContent=cnt; }

function addToCart(id){
  const cart = loadCart();
  const ex = cart.find(x=>x.id===id);
  if(ex) ex.qty++;
  else cart.push({id, qty:1});
  saveCart(cart);
  updateMiniCart();
  toast('Added to cart');
}

function changeQty(id,delta){
  const cart = loadCart();
  const it = cart.find(x=>x.id===id);
  if(!it) return;
  it.qty = Math.max(1, it.qty + delta);
  saveCart(cart);
  if(typeof renderCartPage==='function') renderCartPage();
  updateMiniCart();
}

function removeFromCart(id){ saveCart(loadCart().filter(x=>x.id!==id)); if(typeof renderCartPage==='function') renderCartPage(); updateMiniCart(); }

function clearCart(){ saveCart([]); if(typeof renderCartPage==='function') renderCartPage(); updateMiniCart(); }

function getCartDetailed(){
  const cart = loadCart();
  const all = getAll();
  return cart.map(ci=>{ const p = all.find(x=>x.id===ci.id); if(!p) return null; return {...p, qty:ci.qty, lineTotal: +(p.price*ci.qty).toFixed(2)} }).filter(Boolean);
}

function subtotal(items){ return +items.reduce((a,c)=>a+c.lineTotal,0).toFixed(2); }
function estimateDelivery(items){ const del = items.map(i=>i.delivery); if(del.includes('3 days')) return '3 days'; if(del.includes('2 days')) return '2 days'; return '1 day'; }

function toast(msg){
  const t=document.createElement('div');
  t.textContent=msg;
  t.style.position='fixed'; t.style.right='20px'; t.style.bottom='20px';
  t.style.background='linear-gradient(135deg,#E53935,#ff7a70)'; t.style.color='white'; t.style.padding='10px 14px'; t.style.borderRadius='999px'; t.style.fontWeight='700'; document.body.appendChild(t);
  setTimeout(()=>t.remove(),1400);
}

function placeOrder(customer,payment){
  const items = getCartDetailed(); if(items.length===0) return null;
  const orders = loadOrders();
  const id = 'TRC-'+Math.random().toString(36).slice(2,8).toUpperCase();
  const order = { id, date:new Date().toISOString(), items, total: subtotal(items), delivery: estimateDelivery(items), customer, payment };
  orders.push(order); saveOrders(orders); clearCart(); try{ fbAddOrder(order); }catch(e){ console.warn('FB save skipped', e);}
  return order;
}

// Product modal
function showDetails(id){
  const p = getAll().find(x=>x.id===id); if(!p) return;
  const modal = document.getElementById('details-modal'); if(!modal) return;
  modal.querySelector('.title').textContent = p.name;
  modal.querySelector('.brand').textContent = p.brand;
  modal.querySelector('.price').textContent = '$'+p.price.toFixed(2);
  modal.querySelector('.specs').textContent = p.specs || '—';
  modal.querySelector('.warranty').textContent = p.warranty || '';
  modal.querySelector('.delivery').textContent = p.delivery || '';
  modal.querySelector('img').src = p.image;
  modal.querySelector('.add').onclick = ()=>{ addToCart(p.id); hideDetails(); };
  modal.classList.add('show');
}

function hideDetails(){ const m=document.getElementById('details-modal'); if(m) m.classList.remove('show'); }

function renderProducts(container, opts={}){
  const q = (opts.query||'').toLowerCase();
  const cat = opts.category || null;
  let list = getAll();
  if(cat) list = list.filter(p=>p.category===cat);
  if(q) list = list.filter(p=> (p.name+' '+p.brand+' '+(p.specs||'')).toLowerCase().includes(q));
  container.innerHTML = list.map(p=>`
    <div class="card" data-id="${p.id}">
      <img src="${p.image}" alt="${p.name}">
      <div class="p"><div class="kicker-brand">${p.brand}</div><div style="font-weight:700;margin-top:6px">${p.name}</div><div class="meta"><div class="price">$${p.price.toFixed(2)}</div><div class="tag">${p.delivery}</div></div><div class="meta" style="margin-top:10px"><div class="small">${p.warranty||''}</div><div style="display:flex;gap:8px"><button class="button" onclick="showDetails('${p.id}')">Details</button><button class="cta" onclick="addToCart('${p.id}')">Add to Cart</button></div></div></div></div>
  `).join('');
  // reveal animation
  setTimeout(()=>{ document.querySelectorAll('.card').forEach((c,i)=>{ setTimeout(()=>c.classList.add('show'), i*60); }); }, 50);
}

function renderCartPage(){
  const tbody = document.getElementById('cart-rows'); if(!tbody) return;
  const items = getCartDetailed(); const empty = document.getElementById('cart-empty'); const totals = document.getElementById('cart-totals');
  if(items.length===0){ empty.classList.remove('hidden'); totals.classList.add('hidden'); tbody.innerHTML=''; return; }
  empty.classList.add('hidden'); totals.classList.remove('hidden');
  tbody.innerHTML = items.map(i=>`
    <tr>
      <td><div style="display:flex;gap:10px;align-items:center"><img src="${i.image}" style="width:80px;height:60px;object-fit:cover;border-radius:8px"><div><div style="font-weight:700">${i.name}</div><div class="small">${i.brand}</div><div class="small">Delivery: ${i.delivery}</div></div></div></td>
      <td>$${i.price.toFixed(2)}</td>
      <td><div style="display:flex;gap:8px;align-items:center"><button onclick="changeQty('${i.id}',-1)">-</button><span>${i.qty}</span><button onclick="changeQty('${i.id}',1)">+</button></div></td>
      <td>$${i.lineTotal.toFixed(2)}</td>
      <td><button onclick="removeFromCart('${i.id}')">Remove</button></td>
    </tr>
  `).join('');
  document.getElementById('subtotal').textContent = '$'+ subtotal(items).toFixed(2);
  document.getElementById('delivery-estimate').textContent = estimateDelivery(items);
}

document.addEventListener('DOMContentLoaded', ()=>{ updateMiniCart(); const modal=document.getElementById('details-modal'); if(modal) modal.addEventListener('click', e=>{ if(e.target.classList.contains('modal')) hideDetails(); }); });

