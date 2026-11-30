const {useEffect,useState}=React;
const html=htm.bind(React.createElement);

function Switch({checked,onChange,label,detail,id}){
  return html`<label className="demo-switch-row" htmlFor=${id}><span><strong>${label}</strong><small>${detail}</small></span><input id=${id} type="checkbox" checked=${checked} onChange=${e=>onChange(e.target.checked)}/><i aria-hidden="true"></i></label>`;
}

function DemoControls(){
  const initial=window.sofDemo.getFlags();
  const [open,setOpen]=useState(false);
  const [flags,setFlags]=useState(initial);
  const update=(key,value)=>setFlags(current=>({...current,[key]:value}));
  useEffect(()=>window.sofDemo.setFlags(flags),[flags]);
  const reset=()=>{const next={delivery:true,onlinePayment:true,sbp:true,languages:['ru','en','uz'],theme:'light',restaurantOpen:true,networkOnline:true};setFlags(next);window.sofDemo.resetCart()};
  return html`<div className="demo-controls-root">
    <button className="demo-fab" type="button" onClick=${()=>setOpen(true)} aria-label="Открыть настройки демо">⚙</button>
    <button className=${'demo-scrim '+(open?'show':'')} type="button" onClick=${()=>setOpen(false)} aria-label="Закрыть настройки"></button>
    <aside className=${'demo-drawer '+(open?'open':'')} aria-hidden=${!open}>
      <div className="demo-drawer-head"><div><small>ПРОВЕРКА ФЛАГОВ</small><h2>Демо-настройки</h2></div><button type="button" onClick=${()=>setOpen(false)} aria-label="Закрыть">✕</button></div>
      <section><h3>Функции ресторана</h3>
        <${Switch} id="flag-delivery" checked=${flags.delivery} onChange=${v=>update('delivery',v)} label="Доставка" detail="Выключено — вкладки нет в DOM" />
        <${Switch} id="flag-online" checked=${flags.onlinePayment} onChange=${v=>update('onlinePayment',v)} label="Онлайн-карта" detail="Убирает оплату картой" />
        <${Switch} id="flag-sbp" checked=${flags.sbp} onChange=${v=>update('sbp',v)} label="СБП" detail="Убирает способ оплаты СБП" />
        <${Switch} id="flag-languages" checked=${flags.languages.length>0} onChange=${v=>update('languages',v?['ru','en','uz']:[])} label="Перевод меню" detail="Пустой массив удаляет кнопку" />
      </section>
      <section><h3>Состояние</h3>
        <${Switch} id="flag-open" checked=${flags.restaurantOpen} onChange=${v=>update('restaurantOpen',v)} label="Ресторан открыт" detail="Закрыто — заказ недоступен" />
        <${Switch} id="flag-network" checked=${flags.networkOnline} onChange=${v=>update('networkOnline',v)} label="Есть интернет" detail="Офлайн блокирует оформление" />
        <${Switch} id="flag-theme" checked=${flags.theme==='dark'} onChange=${v=>update('theme',v?'dark':'light')} label="Тёмная тема" detail="Переключается без перезагрузки" />
      </section>
      <div className="demo-proof">Перевод: <b>${flags.languages.length?'есть в DOM':'отсутствует в DOM'}</b><br/>Оплата: <b>${[flags.onlinePayment&&'карта',flags.sbp&&'СБП','на месте'].filter(Boolean).join(', ')}</b></div>
      <button className="demo-reset" type="button" onClick=${reset}>Сбросить демо</button>
    </aside>
  </div>`;
}

ReactDOM.createRoot(document.getElementById('demoControls')).render(html`<${DemoControls}/>`);
