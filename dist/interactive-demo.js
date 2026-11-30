const {useEffect,useMemo,useState}=React;
const html=htm.bind(React.createElement);

const DISHES=[
  {id:'plov',name:'Плов по-ташкентски',price:490,weight:'350 г',emoji:'🍛',a:'#fff0db',b:'#f6d49b'},
  {id:'kazan',name:'Казан-кебаб',price:650,weight:'420 г',emoji:'🥘',a:'#f2e1d5',b:'#d7ae91'},
  {id:'manti',name:'Манты с говядиной',price:420,weight:'5 шт.',emoji:'🥟',a:'#f4ead2',b:'#dac28d'},
  {id:'shurpa',name:'Шурпа домашняя',price:390,weight:'400 мл',emoji:'🍲',a:'#ffe7ce',b:'#eac08d'},
  {id:'salad',name:'Салат Ачичук',price:260,weight:'180 г',emoji:'🥗',a:'#e4f0da',b:'#b9d3a6'},
  {id:'samsa',name:'Самса тандырная',price:190,weight:'1 шт.',emoji:'🥠',a:'#f8e4c4',b:'#ddb67b'}
];

const TEXT={
  RU:{menu:'Меню',cart:'Корзина',checkout:'Оформление',dishes:'Популярные блюда',add:'Добавить',empty:'Корзина пока пуста',order:'Оформить заказ'},
  EN:{menu:'Menu',cart:'Cart',checkout:'Checkout',dishes:'Popular dishes',add:'Add',empty:'Your cart is empty',order:'Checkout'},
  UZ:{menu:'Menyu',cart:'Savat',checkout:'Buyurtma',dishes:'Mashhur taomlar',add:"Qo‘shish",empty:"Savat bo‘sh",order:'Buyurtma berish'}
};

function Switch({on,onToggle,title,desc,testId}){
  return html`<div className="switch-row">
    <div className="switch-copy"><strong>${title}</strong><small>${desc}</small></div>
    <button type="button" data-testid=${testId} className=${'switch '+(on?'on':'')} role="switch" aria-checked=${on} onClick=${onToggle} aria-label=${title}></button>
  </div>`;
}

function Counter({value,onMinus,onPlus}){
  return html`<div className="counter">
    <button type="button" onClick=${onMinus} aria-label="Уменьшить количество">−</button>
    <span>${value}</span>
    <button type="button" onClick=${onPlus} aria-label="Увеличить количество">+</button>
  </div>`;
}

function App(){
  const [flags,setFlags]=useState({delivery:true,onlinePayment:true,sbp:true});
  const [languages,setLanguages]=useState(['RU','EN','UZ']);
  const [language,setLanguage]=useState('RU');
  const [theme,setTheme]=useState('light');
  const [restaurantOpen,setRestaurantOpen]=useState(true);
  const [networkOnline,setNetworkOnline]=useState(true);
  const [screen,setScreen]=useState('menu');
  const [cart,setCart]=useState({});
  const [promoInput,setPromoInput]=useState('');
  const [promo,setPromo]=useState({code:'',discount:0,message:'',ok:false});
  const [fulfillment,setFulfillment]=useState('delivery');
  const [payment,setPayment]=useState('card');
  const [loading,setLoading]=useState(false);
  const [lastOrder,setLastOrder]=useState(null);
  const [toast,setToast]=useState('');
  const [labOpen,setLabOpen]=useState(false);
  const t=TEXT[language]||TEXT.RU;

  const availableFulfillment=useMemo(()=>[
    ...(flags.delivery?[{id:'delivery',icon:'🛵',title:'Доставка',desc:'По вашему адресу'}]:[]),
    {id:'pickup',icon:'🥡',title:'Самовывоз',desc:'Забрать в филиале'},
    {id:'table',icon:'🍽️',title:'За столом',desc:'Подадим к столу'}
  ],[flags.delivery]);

  const availablePayments=useMemo(()=>[
    ...(flags.onlinePayment?[{id:'card',icon:'💳',title:'Онлайн-картой',desc:'Оплата сейчас'}]:[]),
    ...(flags.sbp?[{id:'sbp',icon:'◆',title:'СБП',desc:'Через приложение банка'}]:[]),
    {id:'onsite',icon:'💵',title:'Оплата на месте',desc:'Наличные или терминал'}
  ],[flags.onlinePayment,flags.sbp]);

  useEffect(()=>{
    if(!availableFulfillment.some(x=>x.id===fulfillment))setFulfillment(availableFulfillment[0].id);
  },[availableFulfillment,fulfillment]);

  useEffect(()=>{
    if(!availablePayments.some(x=>x.id===payment))setPayment(availablePayments[0].id);
  },[availablePayments,payment]);

  useEffect(()=>{
    if(languages.length&&!languages.includes(language))setLanguage(languages[0]);
  },[languages,language]);

  useEffect(()=>{
    if(!toast)return;
    const id=setTimeout(()=>setToast(''),2200);
    return()=>clearTimeout(id);
  },[toast]);

  const lineItems=DISHES.filter(d=>cart[d.id]).map(d=>({...d,qty:cart[d.id]}));
  const cartCount=Object.values(cart).reduce((sum,n)=>sum+n,0);
  const subtotal=lineItems.reduce((sum,d)=>sum+d.price*d.qty,0);
  const discount=promo.ok?(promo.code==='SOF10'?Math.round(subtotal*.1):Math.min(promo.discount,subtotal)):0;
  const finalTotal=Math.max(0,subtotal-discount);

  function toggleFlag(key){setFlags(prev=>({...prev,[key]:!prev[key]}))}
  function qty(id){return cart[id]||0}
  function updateQty(id,delta){
    if(!restaurantOpen){setToast('Ресторан сейчас закрыт');return}
    setCart(prev=>{
      const next=Math.max(0,(prev[id]||0)+delta);
      const updated={...prev};
      if(next)updated[id]=next;else delete updated[id];
      return updated;
    });
  }
  function removeItem(id){
    setCart(prev=>{const updated={...prev};delete updated[id];return updated});
    setToast('Позиция удалена');
  }
  function cycleLanguage(){
    if(!languages.length)return;
    const index=languages.indexOf(language);
    setLanguage(languages[(index+1)%languages.length]);
  }
  function applyPromo(){
    const code=promoInput.trim().toUpperCase();
    if(!networkOnline){setPromo({code:'',discount:0,message:'Нет соединения. Попробуйте позже.',ok:false});return}
    if(code==='SOF10'){
      setPromo({code,discount:Math.round(subtotal*.1),message:'Промокод SOF10: скидка 10%',ok:true});
    }else if(code==='WELCOME200'){
      setPromo({code,discount:200,message:'Промокод WELCOME200: скидка 200 ₽',ok:true});
    }else{
      setPromo({code,discount:0,message:code?'Промокод не найден':'Введите промокод',ok:false});
    }
  }
  function go(next){
    setScreen(next);
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function beginCheckout(){
    if(!networkOnline){setToast('Нет соединения с интернетом');return}
    if(!restaurantOpen){setToast('Ресторан закрыт');return}
    if(!cartCount)return;
    go('checkout');
  }
  function placeOrder(){
    if(!networkOnline){setToast('Нет соединения с интернетом');return}
    setLoading(true);
    const snapshot={
      number:String(Date.now()).slice(-6),
      items:lineItems,
      subtotal,discount,total:finalTotal,
      fulfillment:availableFulfillment.find(x=>x.id===fulfillment)?.title,
      payment:availablePayments.find(x=>x.id===payment)?.title,
      paid:payment!=='onsite'
    };
    setTimeout(()=>{
      setLastOrder(snapshot);
      setLoading(false);
      setScreen('success');
      setCart({});
      setPromoInput('');
      setPromo({code:'',discount:0,message:'',ok:false});
      window.scrollTo({top:0,behavior:'smooth'});
    },1000);
  }
  function resetDemo(){
    setFlags({delivery:true,onlinePayment:true,sbp:true});
    setLanguages(['RU','EN','UZ']);
    setLanguage('RU');
    setTheme('light');
    setRestaurantOpen(true);
    setNetworkOnline(true);
    setScreen('menu');
    setCart({});
    setPromoInput('');
    setPromo({code:'',discount:0,message:'',ok:false});
    setFulfillment('delivery');
    setPayment('card');
    setLastOrder(null);
    setLabOpen(false);
    setToast('Демо сброшено');
  }

  const controls=html`<aside className=${'lab-panel '+(labOpen?'open':'')} aria-label="Панель демо-флагов">
    <div className="lab-head">
      <div><small>REACT useState</small><h2>Демо-настройки</h2></div>
      <button className="lab-close" onClick=${()=>setLabOpen(false)} aria-label="Закрыть настройки">✕</button>
    </div>
    <section className="lab-section">
      <h3>Функциональные флаги</h3>
      <${Switch} on=${flags.delivery} onToggle=${()=>toggleFlag('delivery')} title="flags.delivery" desc="Показывает или удаляет доставку" testId="flag-delivery" />
      <${Switch} on=${flags.onlinePayment} onToggle=${()=>toggleFlag('onlinePayment')} title="flags.onlinePayment" desc="Онлайн-оплата картой" testId="flag-online-payment" />
      <${Switch} on=${flags.sbp} onToggle=${()=>toggleFlag('sbp')} title="flags.sbp" desc="Способ оплаты через СБП" testId="flag-sbp" />
      <${Switch} on=${languages.length>0} onToggle=${()=>setLanguages(prev=>prev.length?[]:['RU','EN','UZ'])} title="languages.available" desc="Пустой массив удаляет выбор языка из DOM" testId="flag-languages" />
      <div className="dom-proof"><span className="dom-dot"></span><span>#languageSelector: <b>${languages.length?'есть в DOM':'отсутствует в DOM'}</b></span></div>
    </section>
    <section className="lab-section">
      <h3>Состояние интерфейса</h3>
      <${Switch} on=${theme==='dark'} onToggle=${()=>setTheme(v=>v==='light'?'dark':'light')} title="Тёмная тема" desc="Меняет тему без перезагрузки" testId="theme-toggle" />
      <${Switch} on=${restaurantOpen} onToggle=${()=>setRestaurantOpen(v=>!v)} title="Ресторан открыт" desc="Закрытое состояние блокирует заказ" testId="restaurant-open" />
      <${Switch} on=${networkOnline} onToggle=${()=>setNetworkOnline(v=>!v)} title="Онлайн" desc="Офлайн блокирует оформление и промокод" testId="network-online" />
    </section>
    <section className="lab-section">
      <h3>Тестовые данные</h3>
      <div className="lab-proof"><b>Промокоды:</b><br/>SOF10 — скидка 10%<br/>WELCOME200 — скидка 200 ₽</div>
    </section>
    <button className="reset-button" type="button" onClick=${resetDemo}>Сбросить демо</button>
  </aside>`;

  const header=html`<header className="app-header">
    <div className="brand-lockup"><small>СОФ · REACT DEMO</small><strong>${restaurantOpen?'Открыто до 23:00':'Сейчас закрыто'}</strong></div>
    <div className="header-actions">
      ${languages.length>0?html`<button id="languageSelector" className="lang-btn" type="button" onClick=${cycleLanguage} aria-label="Сменить язык">${language}⌄</button>`:null}
      <button className="icon-btn" type="button" onClick=${()=>setToast('Новых уведомлений нет')} aria-label="Уведомления">♢</button>
      <button className="icon-btn" type="button" onClick=${()=>go('cart')} aria-label="Открыть корзину">🛍️${cartCount?html`<span className="cart-badge">${cartCount}</span>`:null}</button>
    </div>
  </header>`;

  function Menu(){
    return html`<main>
      <section className="hero"><small>ГОТОВИМ С ЛЮБОВЬЮ</small><h1>Вкус дома. В вашем ритме.</h1><p>Добавляйте блюда, меняйте количество и проверяйте живую корзину.</p></section>
      <div className="toolbar"><h2>${t.dishes}</h2><span>${DISHES.length} позиций</span></div>
      <div className="food-grid">
        ${DISHES.map(d=>html`<article className="food-card" key=${d.id}>
          <div className="food-visual" style=${{'--dish-a':d.a,'--dish-b':d.b}}>${d.emoji}</div>
          <h3>${d.name}</h3><p>${d.weight}</p>
          <div className="food-bottom"><span className="food-price">${d.price.toLocaleString('ru-RU')} ₽</span>
            ${qty(d.id)?html`<${Counter} value=${qty(d.id)} onMinus=${()=>updateQty(d.id,-1)} onPlus=${()=>updateQty(d.id,1)} />`:html`<button className="add-button" disabled=${!restaurantOpen} onClick=${()=>updateQty(d.id,1)}>${t.add}</button>`}
          </div>
        </article>`)}
      </div>
    </main>`;
  }

  function Cart(){
    if(!cartCount)return html`<main><div className="page-head"><button className="back-btn" onClick=${()=>go('menu')}>←</button><h1>${t.cart}</h1><span></span></div><div className="empty-state"><span>🛍️</span><h2>${t.empty}</h2><p>Добавьте блюда из меню — счётчик и сумма обновятся сразу.</p><button className="primary" onClick=${()=>go('menu')}>Открыть меню</button></div></main>`;
    return html`<main>
      <div className="page-head"><button className="back-btn" onClick=${()=>go('menu')}>←</button><h1>${t.cart}</h1><span>${cartCount}</span></div>
      <div className="cart-list">${lineItems.map(d=>html`<article className="cart-item" key=${d.id}>
        <div className="cart-emoji">${d.emoji}</div><div><h3>${d.name}</h3><strong>${(d.price*d.qty).toLocaleString('ru-RU')} ₽</strong><br/><button className="remove-btn" onClick=${()=>removeItem(d.id)}>Удалить</button></div>
        <${Counter} value=${d.qty} onMinus=${()=>updateQty(d.id,-1)} onPlus=${()=>updateQty(d.id,1)} />
      </article>`)}</div>
      <section className="panel"><h2>Промокод</h2><div className="promo-row"><input value=${promoInput} onInput=${e=>setPromoInput(e.target.value)} placeholder="SOF10 или WELCOME200" aria-label="Промокод"/><button onClick=${applyPromo} disabled=${!networkOnline}>Применить</button></div>${promo.message?html`<p className=${'promo-message '+(promo.ok?'ok':'error')} role="status">${promo.message}</p>`:null}</section>
      <section className="panel cart-panel"><h2>Ваш заказ</h2><div className="summary-row"><span>Блюда · ${cartCount}</span><strong>${subtotal.toLocaleString('ru-RU')} ₽</strong></div>${discount?html`<div className="summary-row"><span>Скидка</span><strong>−${discount.toLocaleString('ru-RU')} ₽</strong></div>`:null}<div className="summary-row total"><span>Итого</span><strong>${finalTotal.toLocaleString('ru-RU')} ₽</strong></div><button className="primary" onClick=${beginCheckout} disabled=${!networkOnline||!restaurantOpen}>${t.order}</button></section>
    </main>`;
  }

  function Checkout(){
    return html`<main>
      <div className="page-head"><button className="back-btn" onClick=${()=>go('cart')}>←</button><h1>${t.checkout}</h1><span></span></div>
      <div className="steps"><b>✓</b><i></i><b className="active">2</b><i></i><b>3</b></div>
      <section className="panel"><h2>Как получить заказ?</h2><div className="option-grid">${availableFulfillment.map(x=>html`<button key=${x.id} type="button" data-testid=${'fulfillment-'+x.id} className=${'option '+(fulfillment===x.id?'selected':'')} onClick=${()=>setFulfillment(x.id)}><span>${x.icon}</span><strong>${x.title}</strong><small>${x.desc}</small></button>`)}</div></section>
      <section className="panel"><h2>Способ оплаты</h2><div className="option-grid">${availablePayments.map(x=>html`<button key=${x.id} type="button" data-testid=${'payment-'+x.id} className=${'option '+(payment===x.id?'selected':'')} onClick=${()=>setPayment(x.id)}><span>${x.icon}</span><strong>${x.title}</strong><small>${x.desc}</small></button>`)}</div></section>
      <section className="panel cart-panel"><h2>Проверка заказа</h2><div className="summary-row"><span>${availableFulfillment.find(x=>x.id===fulfillment)?.title}</span><strong>${availablePayments.find(x=>x.id===payment)?.title}</strong></div><div className="summary-row total"><span>К оплате</span><strong>${finalTotal.toLocaleString('ru-RU')} ₽</strong></div><button className="primary accent" onClick=${placeOrder} disabled=${!networkOnline||!restaurantOpen}>${payment==='onsite'?'Подтвердить заказ':'Оплатить'} · ${finalTotal.toLocaleString('ru-RU')} ₽</button><p className="checkout-note">После нажатия появится загрузка на 1 секунду, затем результат заказа.</p></section>
    </main>`;
  }

  function Success(){
    const o=lastOrder;
    if(!o)return null;
    return html`<main className="success-screen"><div className="success-icon">✓</div><small>${o.paid?'ОПЛАТА ПОДТВЕРЖДЕНА':'ЗАКАЗ ПРИНЯТ'}</small><h1>${o.paid?'Оплата прошла':'Заказ принят'}</h1><p>${o.paid?'Заказ оплачен, электронный чек сформирован.':'Оплатите заказ на месте наличными или через терминал.'}</p><section className="receipt"><div className="summary-row"><span>Заказ № ${o.number}</span><strong>${o.fulfillment}</strong></div><div className="summary-row"><span>Способ оплаты</span><strong>${o.payment}</strong></div><div className="summary-row total"><span>Итого</span><strong>${o.total.toLocaleString('ru-RU')} ₽</strong></div></section><button className="primary" onClick=${()=>{setLastOrder(null);go('menu')}}>Вернуться в меню</button></main>`;
  }

  return html`<div className=${'demo-root '+theme}>
    <div className=${'mobile-scrim '+(labOpen?'open':'')} onClick=${()=>setLabOpen(false)}></div>
    <button className="mobile-lab-button" type="button" onClick=${()=>setLabOpen(true)} aria-label="Открыть демо-настройки">⚙</button>
    <div className="demo-layout">
      ${controls}
      <section className="phone">
        <div className="phone-inner">
          ${!networkOnline?html`<div className="status-banner offline">Нет соединения · оформление временно недоступно</div>`:!restaurantOpen?html`<div className="status-banner closed">Ресторан закрыт · заказ временно недоступен</div>`:null}
          ${header}
          ${screen==='menu'?html`<${Menu}/>`:screen==='cart'?html`<${Cart}/>`:screen==='checkout'?html`<${Checkout}/>`:html`<${Success}/>`}
          ${loading?html`<div className="loading-overlay" role="status" aria-live="polite"><div className="loader-card"><div className="spinner"></div><strong>${payment==='onsite'?'Создаём заказ':'Проверяем оплату'}</strong><small>Пожалуйста, подождите…</small></div></div>`:null}
          ${screen!=='success'?html`<nav className="bottom-nav" aria-label="Навигация"><button className=${screen==='menu'?'active':''} onClick=${()=>go('menu')} aria-label="Меню">⌂</button><button onClick=${()=>setToast('Избранное работает в полной теме')} aria-label="Избранное">♡</button><button className=${screen==='cart'?'active':''} onClick=${()=>go('cart')} aria-label="Корзина">🛍️${cartCount?html`<span className="cart-badge">${cartCount}</span>`:null}</button><button onClick=${()=>setLabOpen(true)} aria-label="Настройки">⚙</button></nav>`:null}
        </div>
      </section>
    </div>
    <div className=${'toast '+(toast?'show':'')} role="status">${toast}</div>
  </div>`;
}

ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);
