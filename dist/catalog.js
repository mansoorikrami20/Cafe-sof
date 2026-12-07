// One public projection for dishes, products and branch-specific availability.
let cafeSettings=null,catalogBranches=[],catalogCategories=[],productCategories=[],catalogRequest=0,catalogNotice='';
state.branch=new URLSearchParams(location.search).get('branch')||'';
function updateCatalogCategories(){
  const list=visibleItems(),categories=state.mode==='Продукты'?productCategories:catalogCategories;
  const items=categories.map(c=>({name:c.name,imageUrl:list.find(d=>d.categoryId===c.id)?.imageUrl||''}));
  const all={name:'Все',imageUrl:list[0]?.imageUrl||''};
  if(state.mode!=='Продукты'&&items.length===2)arcCategories=[items[0],{name:'Говядина',image:'roast'},all,items[1],{name:'Баранина'}];
  else arcCategories=[all,...items];
  if(!arcCategories.some(c=>c.name===state.category))state.category='Все';
}
let deliveryAddress=localStorage.getItem('sof-delivery-address')||'';
const addressBookKey='sof-delivery-address-book';
let addressBook={selected:'',items:[]};
try{
  const saved=JSON.parse(localStorage.getItem(addressBookKey));
  if(Array.isArray(saved?.items))addressBook=saved;
}catch{}
if(!addressBook.items.length&&deliveryAddress){
  addressBook={selected:'legacy',items:[{id:'legacy',label:'Дом',address:deliveryAddress}]};
}
let addressEditorCleanup=()=>{};
// Preview-only branch state. In production the backend/Yandex Maps supplies this result.
const branchPreviewScenario=new URLSearchParams(location.search).get('branchScenario')||'address';
const prototypeBranches=[
  {id:'center',name:'Соф · Центр',address:'ул. Ленина, 12',distance:'1.2 км',nearest:true,x:49,y:43},
  {id:'park',name:'Соф · Парковый',address:'Парковый проспект, 8',distance:'3.8 км',x:73,y:27},
  {id:'south',name:'Соф · Южный',address:'Южная улица, 41',distance:'6.4 км',x:31,y:72}
];
function shortDeliveryAddress(value){
  const cleaned=String(value||'').trim().replace(/^г\.?\s*[^,]+,\s*/i,'');
  return cleaned.length>34?cleaned.slice(0,33).trim()+'…':cleaned;
}
function updateAddressHeader(){
  const label=document.querySelector('#branchLabel');if(!label)return;
  label.innerHTML=safe(deliveryAddress?shortDeliveryAddress(deliveryAddress):'Укажите адрес доставки')+' <span>⌄</span>';
  label.title=deliveryAddress||'';
}
function applyCafeSettings(){
  updateAddressHeader();
  if(!cafeSettings){applyRestaurantBrand();return;}
  const s=cafeSettings;
  applyRestaurantBrand(s);
  document.title=s.name+' — любимая еда рядом';
  const headline=document.querySelector('.intro span');if(headline)headline.textContent=s.tagline||'Закажите в «'+s.name+'».';
  if(state.page==='menu'){
    const info=document.createElement('p');info.id='cafeContact';info.className='cafe-contact';
    info.textContent=[s.name,s.address,s.hours,s.phone,s.deliveryNote].filter(Boolean).join(' · ');
    document.querySelector('#view').append(info);
    const note=document.querySelector('#view .subtle');if(note&&catalogNotice)note.textContent=catalogNotice+' Заказы и оплата не подключены.';
  }
}
function prototypeBranchMap(selectedId='center',single=false){
  const branches=single?prototypeBranches.filter(branch=>branch.id===selectedId):prototypeBranches;
  return `<div class="branch-map" role="group" aria-label="Карта филиалов">
    <span class="map-park"></span><span class="map-water"></span>
    <i class="map-road road-one"></i><i class="map-road road-two"></i><i class="map-road road-three"></i><i class="map-road road-four"></i>
    <span class="map-building building-one"></span><span class="map-building building-two"></span><span class="map-building building-three"></span><span class="map-building building-four"></span>
    <span class="map-label label-one">ул. Ленина</span><span class="map-label label-two">Садовая ул.</span><span class="map-label label-three">Центральный парк</span>
    ${branches.map(branch=>`<button type="button" class="branch-pin ${branch.id===selectedId?'active':''}" style="left:${branch.x}%;top:${branch.y}%" data-prototype-branch="${branch.id}" aria-label="${safe(branch.name)}"><span>${svg('pin')}</span><em>${safe(branch.name)}</em></button>`).join('')}
  </div>`;
}
function renderManualBranchSelector(){
  const box=document.querySelector('#branchOptions');
  box.innerHTML=`<p class="branch-lead">Выберите ресторан, из которого хотите оформить заказ</p>
  <div class="prototype-branch-list">${prototypeBranches.map(branch=>`<button type="button" class="prototype-branch-card ${branch.nearest?'nearest active':''}" data-prototype-branch="${branch.id}"><span class="prototype-branch-icon">${svg('pin')}</span><span><strong>${safe(branch.name)}</strong><small>${safe(branch.address)}</small></span><span class="branch-distance">${branch.nearest?'<b>Ближайший</b>':''}<em>${branch.distance}</em></span></button>`).join('')}</div>
  ${prototypeBranchMap('center')}
  <button type="button" class="primary branch-confirm" data-confirm-prototype-branch="center">Выбрать Соф · Центр</button>
  <p class="address-prototype-note">Демонстрационные расстояния · реальные данные приходят с бэкенда</p>`;
}
function renderAutoBranchSelector(){
  const box=document.querySelector('#branchOptions');
  const branch=prototypeBranches[0];
  box.innerHTML=`<section class="auto-branch-result"><span class="auto-branch-check">${svg('check')}</span><small>ФИЛИАЛ ОПРЕДЕЛЁН</small><h3>Ваш филиал:<br>${safe(branch.name)}</h3><p>Подобран автоматически<br>по вашему адресу</p></section>
  <article class="auto-branch-card"><span>${svg('pin')}</span><div><strong>${safe(branch.address)}</strong><small>До филиала · ${branch.distance}</small></div><b>Ближайший</b></article>
  ${prototypeBranchMap(branch.id,true)}
  <button type="button" class="primary branch-confirm" data-close-prototype-branch>Продолжить с этим филиалом</button>
  <p class="address-prototype-note">Зона доставки и филиал рассчитаны через Яндекс Карты</p>`;
}
function openBranchSelector(){
  const dialog=document.querySelector('#branchDialog');
  const title=dialog.querySelector('.sheet-head h2');
  const kicker=dialog.querySelector('.address-kicker');
  if(branchPreviewScenario==='manual'){
    kicker.textContent='НЕСКОЛЬКО ФИЛИАЛОВ';title.textContent='Выбор филиала';renderManualBranchSelector();dialog.showModal();return;
  }
  if(branchPreviewScenario==='auto'){
    kicker.textContent='ДОСТАВКА';title.textContent='Филиал для заказа';renderAutoBranchSelector();dialog.showModal();return;
  }
  renderAddressBook(dialog);
  if(!dialog.open)dialog.showModal();
}
function renderAddressBook(dialog){
  addressEditorCleanup();
  dialog.querySelector('.address-kicker').textContent='ДОСТАВКА';
  dialog.querySelector('.sheet-head h2').textContent='Мои адреса';
  const box=document.querySelector('#branchOptions');
  box.innerHTML=`<div class="sof-address-list">${addressBook.items.map((item,index)=>`<div class="sof-address-row ${item.id===addressBook.selected?'active':''}"><button type="button" data-sof-address="${index}" aria-pressed="${item.id===addressBook.selected}"><b>${safe(item.label)}</b><span>${safe(item.address)}</span></button><button type="button" data-sof-edit="${index}" aria-label="Изменить: ${safe(item.label)}">✎</button></div>`).join('')||'<p class="muted">Сохранённых адресов пока нет</p>'}</div>
    <button class="primary address-confirm" type="button" data-sof-add>Выбрать другой адрес</button>`;
  box.querySelectorAll('[data-sof-address]').forEach(button=>button.onclick=()=>{
    const item=addressBook.items[Number(button.dataset.sofAddress)];
    if(saveDeliveryAddress(item,addressBook.items))dialog.close();
  });
  box.querySelectorAll('[data-sof-edit]').forEach(button=>button.onclick=()=>{
    showAddressEditor(dialog,addressBook.items[Number(button.dataset.sofEdit)]);
  });
  box.querySelector('[data-sof-add]').onclick=()=>showAddressEditor(dialog);
}
function saveDeliveryAddress(item,items){
  const next={selected:item.id,items};
  try{
    localStorage.setItem(addressBookKey,JSON.stringify(next));
  }catch{
    toast('Не удалось сохранить адрес в браузере');
    return false;
  }
  addressBook=next;
  deliveryAddress=item.address;
  try{localStorage.setItem('sof-delivery-address',deliveryAddress)}catch{}
  render();
  return true;
}
const activeDeliveryAddress=addressBook.items.find(item=>item.id===addressBook.selected);
if(activeDeliveryAddress)deliveryAddress=activeDeliveryAddress.address;
updateAddressHeader();

let leafletLoading;
let lastAddressLookup=0;
function loadAddressMapLibrary(){
  if(window.L)return Promise.resolve(window.L);
  if(leafletLoading)return leafletLoading;
  const origin='https://unpkg.com/leaflet@1.9.4/dist/';
  leafletLoading=new Promise((resolve,reject)=>{
    const styles=document.createElement('link');
    styles.rel='stylesheet';
    styles.href=origin+'leaflet.css';
    const script=document.createElement('script');
    script.src=origin+'leaflet.js';
    script.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
    script.crossOrigin='anonymous';
    let remaining=2;
    const loaded=()=>{if(--remaining===0)resolve(window.L)};
    const failed=()=>{
      script.remove();
      styles.remove();
      reject(new Error('Карта недоступна'));
    };
    script.onload=styles.onload=loaded;
    script.onerror=styles.onerror=failed;
    document.head.append(styles,script);
  }).catch(error=>{leafletLoading=null;throw error});
  return leafletLoading;
}
function showAddressEditor(dialog,item){
  dialog.querySelector('.sheet-head h2').textContent=item?'Изменить адрес':'Новый адрес';
  const box=document.querySelector('#branchOptions');
  const details=[['apartment','Квартира'],['entrance','Подъезд'],['floor','Этаж'],['intercom','Домофон']];
  box.innerHTML=`<button type="button" class="sof-address-back">‹ Мои адреса</button>
    <form class="sof-map-search"><label class="address-search">${svg('search')}<input name="query" type="search" aria-label="Поиск по улице и дому" placeholder="Город, улица, дом"></label><button class="primary" type="submit">Найти</button></form>
    <div class="sof-map-stage" hidden><div class="sof-map-canvas" aria-label="Карта адреса доставки"></div><span class="sof-map-pin" aria-hidden="true">${svg('pin')}</span></div>
    <p class="muted sof-map-status" role="status">Загружаем карту…</p>
    <form class="sof-address-form">
      <label>Адрес<input name="address" required maxlength="200" autocomplete="street-address" value="${safe(item?.address||'')}"></label>
      <label>Название<input name="label" maxlength="40" placeholder="Дом, работа…" value="${safe(item?.label||'')}"></label>
      <div class="sof-address-details">${details.map(([key,label])=>`<label>${label}<input name="${key}" maxlength="24" value="${safe(item?.[key]||'')}"></label>`).join('')}</div>
      <label>Комментарий курьеру<textarea name="comment" rows="2" maxlength="300">${safe(item?.comment||'')}</textarea></label>
      <button type="submit" class="primary address-confirm">Сохранить адрес</button>
    </form>`;
  const stage=box.querySelector('.sof-map-stage');
  const status=box.querySelector('.sof-map-status');
  const search=box.querySelector('.sof-map-search');
  const form=box.querySelector('.sof-address-form');
  const street=form.querySelector('[name=address]');
  let point=item?.point||null,map,request,timer,closed=false;
  addressEditorCleanup=()=>{
    closed=true;
    clearTimeout(timer);
    request?.abort();
    map?.remove();
    addressEditorCleanup=()=>{};
  };
  box.querySelector('.sof-address-back').onclick=()=>{
    renderAddressBook(dialog);
    box.querySelector('[data-sof-add]').focus();
  };
  street.addEventListener('input',()=>{
    request?.abort();
    clearTimeout(timer);
    point=null;
  });
  const geocode=async(endpoint,params)=>{
    const delay=1100-(Date.now()-lastAddressLookup);
    if(delay>0){
      clearTimeout(timer);
      timer=setTimeout(()=>geocode(endpoint,params),delay);
      return;
    }
    lastAddressLookup=Date.now();
    request?.abort();
    const current=new AbortController();
    request=current;
    status.textContent='Уточняем адрес…';
    try{
      const query=new URLSearchParams({format:'jsonv2','accept-language':'ru',...params});
      const response=await fetch('https://nominatim.openstreetmap.org/'+endpoint+'?'+query,{signal:current.signal});
      if(!response.ok)throw new Error();
      const data=await response.json();
      if(closed||current.signal.aborted)return;
      const result=Array.isArray(data)?data[0]:data;
      if(!result?.display_name){
        status.textContent='Адрес не найден. Попробуйте другой запрос или введите адрес вручную.';
        return;
      }
      point=[Number(result.lat),Number(result.lon)];
      street.value=result.display_name.slice(0,200);
      if(endpoint==='search')map?.setView(point,17);
      status.textContent='Адрес найден. Проверьте улицу и номер дома.';
    }catch{
      if(!closed&&!current.signal.aborted)status.textContent='Поиск недоступен. Можно ввести адрес вручную.';
    }
  };
  const reverse=()=>{
    const center=map.getCenter();
    point=null;
    request?.abort();
    clearTimeout(timer);
    timer=setTimeout(()=>geocode('reverse',{lat:center.lat,lon:center.lng,zoom:'18'}),1100);
  };
  search.onsubmit=event=>{
    event.preventDefault();
    const query=search.querySelector('input').value.trim();
    request?.abort();
    clearTimeout(timer);
    if(query)geocode('search',{q:query,limit:'1',countrycodes:'ru'});
  };
  form.onsubmit=event=>{
    event.preventDefault();
    const fields=Object.fromEntries(new FormData(form));
    const address=fields.address.trim();
    if(!address){street.focus();return;}
    const entry={...fields,id:item?.id||crypto.randomUUID?.()||String(Date.now()),address,label:fields.label.trim()||'Адрес',point};
    const items=item?addressBook.items.map(saved=>saved.id===item.id?entry:saved):[...addressBook.items,entry];
    if(saveDeliveryAddress(entry,items)){
      renderAddressBook(dialog);
      box.querySelector('[aria-pressed=true]')?.focus();
    }
  };
  loadAddressMapLibrary().then(leaflet=>{
    if(closed)return;
    stage.hidden=false;
    map=leaflet.map(stage.querySelector('.sof-map-canvas'),{scrollWheelZoom:false}).setView(point||[55.75,37.62],point?17:11);
    leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map).on('tileerror',()=>{
      status.textContent='Не удалось загрузить карту. Можно найти или ввести адрес вручную.';
    });
    map.on('dragend',reverse);
    map.on('click',event=>{map.panTo(event.latlng,{animate:false});reverse()});
    status.textContent='Нажмите на карту или переместите её под меткой.';
  }).catch(()=>{
    if(!closed)status.textContent='Карта недоступна. Можно найти или ввести адрес вручную.';
  });
}
document.querySelector('#branchDialog')?.addEventListener('close',()=>addressEditorCleanup());
const renderBeforeCatalog=render;
render=function(){renderBeforeCatalog();applyCafeSettings();};
function clearUnavailableCart(){
  for(const id of Object.keys(state.cart)){
    const item=allItems().find(d=>d.id===id&&d.available);
    if(!item)delete state.cart[id];
    else if(item.stock!=null&&qty(id)>item.stock)delete state.cart[id];
  }
  state.favorites=state.favorites.filter(id=>allItems().some(d=>d.id===id));persist();
}
async function refreshCatalog(force=false){
  if(!force&&(document.hidden||document.activeElement?.matches('input,textarea')||document.querySelector('dialog[open]')))return;
  const branch=state.branch,request=++catalogRequest;
  try{
    const response=await fetch('/api/catalog'+(branch?'?branch='+encodeURIComponent(branch):''),{cache:'no-store'});
    const data=await response.json();
    if(request!==catalogRequest||branch!==state.branch)return;
    if(!response.ok)throw new Error(data.error||'Каталог недоступен.');
    if(!Array.isArray(data.dishes)||!Array.isArray(data.categories))throw new Error('Каталог недоступен.');
    catalogCategories=data.categories;productCategories=data.productCategories||[];catalogBranches=data.branches||[];
    const enrich=(items,categories)=>items.map(d=>({...d,category:categories.find(c=>c.id===d.categoryId)?.name||'Каталог',weight:d.unit?(d.weight||'за 1 '+d.unit):d.weight}));
    dishes=enrich(data.dishes,catalogCategories);products=enrich(data.products||[],productCategories);
    updateCatalogCategories();clearUnavailableCart();cafeSettings=data.settings;if(!paymentPreviewOverride&&Array.isArray(cafeSettings?.enabledPaymentMethods))enabledPaymentMethods=[...cafeSettings.enabledPaymentMethods];if(!courierTipsPreviewOverride)showCourierTips=cafeSettings?.showCourierTips===true;catalogNotice=data.notice||'';render();
    return true;
  }catch(error){
    if(request!==catalogRequest||branch!==state.branch)return;
    if(branch){dishes=[];products=[];cafeSettings=null;clearUnavailableCart();updateCatalogCategories();render();const label=document.querySelector('#branchLabel');if(label){label.textContent='Филиал недоступен';label.title='';}}
    toast(error.message||'Не удалось обновить каталог.');return false;
  }
}
document.addEventListener('click',event=>{
  const branchChoice=event.target.closest('[data-prototype-branch]');
  if(branchChoice){
    const id=branchChoice.dataset.prototypeBranch;
    const branch=prototypeBranches.find(item=>item.id===id);if(!branch)return;
    document.querySelectorAll('[data-prototype-branch]').forEach(item=>item.classList.toggle('active',item.dataset.prototypeBranch===id));
    const confirm=document.querySelector('[data-confirm-prototype-branch]');
    if(confirm){confirm.dataset.confirmPrototypeBranch=id;confirm.textContent='Выбрать '+branch.name;}
    return;
  }
  const confirmBranch=event.target.closest('[data-confirm-prototype-branch]');
  if(confirmBranch){
    const branch=prototypeBranches.find(item=>item.id===confirmBranch.dataset.confirmPrototypeBranch)||prototypeBranches[0];
    document.querySelector('#branchDialog').close();toast('Выбран филиал: '+branch.name);return;
  }
  if(event.target.closest('[data-close-prototype-branch]')){
    document.querySelector('#branchDialog').close();toast('Филиал подтверждён');return;
  }
});
if(state.branch){dishes=[];render();}
refreshCatalog();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshCatalog();});
window.addEventListener('focus',()=>refreshCatalog());
setInterval(()=>refreshCatalog(),60000);
