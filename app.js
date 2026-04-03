/* Minimal interactive demo for Nexus Game Store concept.
   - Renders carousel slides, product cards
   - Simple cart with subtotal + "falta X para frete grátis"
   - Mock shipping calculation by CEP (simulated carriers and prices)
*/

const products = window.NEXUS_PRODUCTS || [];
const state = { cart: {}, subtotal: 0 };

function q(sel){return document.querySelector(sel)}
function qa(sel){return Array.from(document.querySelectorAll(sel))}

function money(v){ return v.toLocaleString('pt-BR',{style:'currency', currency:'BRL'}); }

function initCarousel(){
  const carousel = q('#carousel');
  products.forEach((p, i)=>{
    const slide = document.createElement('div');
    slide.className = 'slide';
    slide.innerHTML = `
      <div class="banner">
        <div style="flex:1">
          <h2 style="margin:0">${p.title}</h2>
          <p style="color:var(--muted);margin-top:8px">Lançamento AAA — Oferta por tempo limitado</p>
          <div style="margin-top:12px">
            <button class="cta" data-buy="${p.id}">Compre Agora</button>
          </div>
        </div>
        <div style="width:260px">
          <img src="${p.img}" alt="${p.title}" />
        </div>
      </div>
    `;
    carousel.appendChild(slide);
  });

  let idx = 0;
  function show(i){
    carousel.style.transform = `translateX(-${i*100}%)`;
  }
  q('#nextSlide').addEventListener('click',()=>{ idx = (idx+1)%products.length; show(idx); });
  q('#prevSlide').addEventListener('click',()=>{ idx = (idx-1+products.length)%products.length; show(idx); });
  // autoplay
  setInterval(()=>{ idx=(idx+1)%products.length; show(idx); },7000);

  // buy from hero
  carousel.addEventListener('click',e=>{
    const id = e.target.dataset.buy;
    if(id) addToCart(id,1);
  });
}

function renderProducts(){
  const container = q('#productsGrid');
  const tpl = q('#productCardTpl');
  container.innerHTML = '';
  products.forEach(p=>{
    const node = tpl.content.cloneNode(true);
    const card = node.querySelector('.card');
    card.querySelector('img').src = p.img;
    card.querySelector('img').alt = p.title;
    card.querySelector('.badge').textContent = p.badge || '';
    card.querySelector('.card-title').textContent = p.title;
    card.querySelector('.old-price').textContent = p.oldPrice ? money(p.oldPrice) : '';
    card.querySelector('.new-price').textContent = money(p.price);
    card.querySelector('.buy').dataset.id = p.id;
    card.querySelector('.frete').dataset.id = p.id;
    container.appendChild(node);
  });

  // events
  container.addEventListener('click', (e)=>{
    const id = e.target.dataset.id;
    if(!id) return;
    if(e.target.classList.contains('buy')){
      addToCart(id,1);
    } else if(e.target.classList.contains('frete')){
      showShippingWidget();
    }
  });
}

function addToCart(id, qty=1){
  state.cart[id] = (state.cart[id]||0)+qty;
  updateCart();
  flashCartCount();
}

function updateCart(){
  const cartItems = q('#cartItems');
  cartItems.innerHTML = '';
  let subtotal = 0;
  Object.entries(state.cart).forEach(([id,qty])=>{
    const p = products.find(x=>x.id===id);
    if(!p) return;
    const item = document.createElement('div');
    item.className = 'cart-item';
    item.innerHTML = `
      <img src="${p.img}" alt="${p.title}" />
      <div style="flex:1">
        <div style="font-weight:700">${p.title}</div>
        <div style="color:var(--muted);font-size:13px">${qty} x ${money(p.price)}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
        <button class="small-cta remove" data-id="${id}">Remover</button>
      </div>
    `;
    cartItems.appendChild(item);
    subtotal += p.price * qty;
  });

  state.subtotal = subtotal;
  q('#cartSubtotal').textContent = `Subtotal: ${money(subtotal)}`;
  const missing = Math.max(0, 50 - subtotal);
  q('#missingFree').textContent = missing > 0 ? `Faltam ${money(missing)} para Frete Grátis!` : 'Você tem frete grátis!';
  const pct = Math.min(100, (subtotal/50)*100);
  q('#progressBar').style.width = pct + '%';

  q('#cartCount').textContent = Object.values(state.cart).reduce((a,b)=>a+b,0);
  if(Object.keys(state.cart).length) q('#cartCount').classList.remove('hidden'); else q('#cartCount').classList.add('hidden');

  // remove handlers
  qa('.remove').forEach(btn=>btn.addEventListener('click', (e)=>{
    const id = e.target.dataset.id;
    delete state.cart[id];
    updateCart();
  }));
}

function flashCartCount(){
  const el = q('#cartCount');
  el.classList.remove('pulse');
  void el.offsetWidth;
  el.classList.add('pulse');
  setTimeout(()=>el.classList.remove('pulse'),700);
}

function setupCartPanel(){
  q('#cartBtn').addEventListener('click', ()=>{
    const panel = q('#cartPanel');
    panel.classList.toggle('hidden');
    panel.setAttribute('aria-hidden', panel.classList.contains('hidden'));
  });
  q('#checkoutBtn').addEventListener('click', ()=>{
    alert('Checkout simulado — integração com gateway necessária.');
  });
}

function showShippingWidget(){ q('#floatingShipping').classList.remove('hidden'); }

function mockCalculateFreight(cep){
  // Very simple mock: return three carriers with random-ish prices based on cep digits
  const digits = cep.replace(/\D/g,'').slice(0,5);
  const seed = parseInt(digits || '10000',10);
  const base = (seed % 50) + 15;
  const carriers = [
    {name:'Sedex', price: (base+Math.round(seed%20))/1.0, days:2},
    {name:'Loggi', price: (base+Math.round((seed%10)/2))/1.0, days:3},
    {name:'Jadlog', price: (base+Math.round((seed%15)/1.5))/1.0, days:4}
  ];
  return carriers;
}

function setupShipping(){
  q('#calcFrete').addEventListener('click', ()=>{
    const cep = q('#cepInput').value.trim();
    if(!cep.match(/\d{5}-?\d{3}/)){
      q('#freteResults').innerHTML = '<div style="color:tomato">CEP inválido. Use 00000-000</div>';
      return;
    }
    q('#freteResults').innerHTML = '<div style="color:var(--muted)">Calculando...</div>';
    setTimeout(()=>{
      const list = mockCalculateFreight(cep);
      q('#freteResults').innerHTML = list.map(c=>`
        <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.02)">
          <div>
            <div style="font-weight:700">${c.name}</div>
            <div style="color:var(--muted);font-size:13px">${c.days} dias úteis</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;justify-content:center">
            <div style="font-weight:700">${money(c.price)}</div>
            <button class="small-cta choose" data-price="${c.price}">Escolher</button>
          </div>
        </div>
      `).join('');
      qa('.choose').forEach(b=>b.addEventListener('click', (e)=>{
        const p = Number(e.target.dataset.price);
        alert(`Frete selecionado: ${money(p)} — integração real com transportadora necessária.`);
      }));
    },900);
  });
}

function setupSearch(){
  const input = q('#searchInput');
  input.addEventListener('input', ()=>{
    const v = input.value.trim().toLowerCase();
    const auto = q('#searchAuto');
    if(!v){ auto.classList.add('hidden'); return; }
    const hits = products.filter(p=>p.title.toLowerCase().includes(v)).slice(0,6);
    if(!hits.length){ auto.classList.add('hidden'); return; }
    auto.innerHTML = hits.map(h=>`<div class="auto-item" data-id="${h.id}" style="padding:8px;border-radius:6px;">${h.title}</div>`).join('');
    auto.classList.remove('hidden');
  });

  q('#searchAuto').addEventListener('click', (e)=>{
    const id = e.target.dataset.id;
    if(id){ addToCart(id,1); q('#searchAuto').classList.add('hidden'); q('#searchInput').value=''; }
  });

  document.addEventListener('click', (e)=>{
    if(!q('#searchInput').contains(e.target) && !q('#searchAuto').contains(e.target)) q('#searchAuto').classList.add('hidden');
  });
}

function init(){
  initCarousel();
  renderProducts();
  setupCartPanel();
  setupShipping();
  setupSearch();
  updateCart();
  // show shipping on product frete buttons via event delegation on productsGrid
  q('#productsGrid').addEventListener('click', (e)=>{
    if(e.target.classList.contains('frete')) showShippingWidget();
  });
}

document.addEventListener('DOMContentLoaded', init);