export const limitedChip = {
  id: 'lit', name: 'LITЖрисука', category: 'лимитированные', price: 199, weight: '100 г',
  description: 'Фиолетовая кукуруза, чёрная смородина и кислый лайм в фанатской серии с Михаилом Литвиным.',
  color: '#ff83dc', spiceLevel: 2, mascotPose: 'Светится в ультрафиолете',
  image: new URL('../images/drop-lit.webp', import.meta.url).href
};

const picture = name => new URL('../images/' + name + '.webp', import.meta.url).href;
const cases = [
  {name:'Классика чипсов', slug:'classic', price:139, ids:['cheese','cream','crab','tomato','salt','bacon']},
  {name:'Острые перцы', slug:'fire', price:169, ids:['dragon','mushroom','mango','cheddar']},
  {name:'Блогерские лимитки', slug:'underground', price:249, ids:['sus','lit','eclipse','petrik','kapusta','danik','lux','siphon','three-hairs']},
  {name:'Бекон и BBQ', slug:'meat', price:159, ids:['troll','bacon']},
  {name:'Морские вкусы', slug:'sea', price:169, ids:['crab','kraken','shark','salt']},
  {name:'Фрукты и васаби', slug:'orbit', price:179, ids:['alien','wasabi','mango']},
  {name:'Сырное ассорти', slug:'cheese', price:169, ids:['cheese','cheddar','troll','shark']},
  {name:'Зелень и овощи', slug:'garden', price:169, ids:['tomato','cream','mushroom','wasabi']}

];
const empty = () => ({crumbs: 0, chips: {}});
export function createClub(React, products, useAccount, useCart, useLocation, Link) {
  const h = React.createElement;
  const {useState, useEffect, useRef} = React;
  const product = id => products.find(item => item.id === id);

  function Customers() {
    const buy = useBuy();
    return h('main', {className:'club-page'},
      h('div', {className:'club-wrap'},
        h('h1', null, 'Наши постоянные покупатели'),
        h('article', {className:'club-person'},
          h('img', {src:picture('belov-alien'), alt:'Инопланетянин в лаймовой куртке с начос'}),
          h('div', {className:'club-bio'},
            h('h2', null, 'Ярослав Белов'),
            h('p', null, 'Лимитированная серия клуба'),
            h('div', {className:'club-pick'},
              h('img', {src:limitedChip.image, alt:'Лимитированная пачка LITЖрисука'}),
              h('div', null, h('h3', null, limitedChip.name), h('p', null, 'Смородина и лайм · 100 г'),
                h('button', {className:'club-action', onClick:()=>buy(limitedChip)}, 'Купить · 199 ₽')))))));
  }

  function useBuy() {
    const {user, setIsAuthOpen, transact} = useAccount();
    const {setIsCartOpen} = useCart();
    return async (item,count=1) => {
      if (!user) { setIsAuthOpen(true); return; }
      let notice;
      try {
        await transact(record => {
          const price = product(item.id).price;
          if (!Number.isSafeInteger(count) || count < 1 || count > 99) throw new Error('Проверь количество.');
          const total = price * count;
          if (record.balance < total) throw new Error('Недостаточно средств. Нужно '+total+' ₽, на балансе '+record.balance+' ₽.');
          record.balance -= total;
          record.chips[item.id] = (record.chips[item.id] || 0) + count;
          record.orders.unshift({id:crypto.randomUUID(),date:new Date().toLocaleDateString('ru-RU'),status:'Куплено',
            total,items:[{name:item.name,quantity:count,price}]});
          record.teeth += Math.floor(total / 100);
        });
        notice = 'Покупка оформлена: '+item.name+' ×'+count+'. Списано '+(item.price*count)+' ₽ демо-баланса.';
      } catch (error) { notice=error.message; }
      window.dispatchEvent(new CustomEvent('purchase-notice',{detail:notice}));
      setIsCartOpen(true);
    };
  }

  function Cart() {
    const {isCartOpen,setIsCartOpen}=useCart();
    const {user,chips,balance,transact}=useAccount();
    const [notice,tell]=useState('');
    const [busy,setBusy]=useState(false);
    const ref=useRef(null);
    useEffect(()=>{const listen=e=>tell(e.detail);window.addEventListener('purchase-notice',listen);
      return ()=>window.removeEventListener('purchase-notice',listen);},[]);
    useEffect(()=>{if(isCartOpen)ref.current.showModal();else {ref.current.close();tell('');}},[isCartOpen]);
    const rows=products.filter(p=>chips[p.id]>0);
    const total=rows.reduce((sum,p)=>sum+p.price*(chips[p.id]||0),0);
    async function remove(id) {
      try {await transact(record=>{ delete record.chips[id]; });tell('Товар удалён из корзины.');}
      catch(e){tell(e.message);}
    }
    async function checkout() {
      if(busy||!rows.length)return;
      if(!user){tell('Войди в аккаунт, чтобы оформить покупку.');return;}
      setBusy(true);tell('');
      try {
        await transact(record=>{
          const current=products.filter(p=>(record.chips?.[p.id]||0)>0);
          const amount=current.reduce((sum,p)=>sum+p.price*record.chips[p.id],0);
          if(!current.length)throw new Error('Корзина пуста.');
          if((record.balance||0)<amount)throw new Error('Не хватает баланса для покупки товаров из корзины. Нужно '+amount+' ₽, доступно '+(record.balance||0)+' ₽.');
          const orderItems=current.map(p=>({name:p.name,quantity:record.chips[p.id],price:p.price}));
          record.balance-=amount;
          record.chips={};
          record.orders ||= [];
          record.orders.unshift({id:crypto.randomUUID(),date:new Date().toLocaleDateString('ru-RU'),status:'Куплено',total:amount,items:orderItems});
          record.teeth=(record.teeth||0)+Math.floor(amount/100);
        });
        tell('Покупка успешно оформлена! Товары добавлены в заказы.');
      } catch(e){tell(e.message||'Не удалось оформить покупку.');}
      finally{setBusy(false);}
    }
    const close=()=>setIsCartOpen(false);
    return h('dialog',{ref,className:'one-cart','aria-label':'Корзина',onCancel:close,onClick:e=>{if(e.target===ref.current)close();}},
      h('div',{className:'cart-shell'},h('header',null,h('h2',null,'Корзина'),h('button',{onClick:close,'aria-label':'Закрыть корзину'},'×')),
        h('div',{className:'cart-lines'},notice&&h('p',{role:'status',className:'cart-notice'},notice),
          !rows.length&&h('p',null,'Корзина пуста.'),
          ...rows.map(p=>h('article',{key:p.id},h('img',{src:p.image,alt:''}),h('div',null,h('h3',null,p.name),
            h('small',null,chips[p.id]+' шт. · '+p.weight+' · '+(p.price*chips[p.id])+' ₽'),
            h('div',{className:'cart-qty'},h('button',{onClick:()=>remove(p.id),className:'cart-remove'},'Удалить')))))),
        h('footer',null,user&&h('strong',null,'Баланс · '+balance+' ₽'),
          h('strong',null,'Итого · '+total+' ₽'),
          h('button',{type:'button',className:'cart-checkout',onClick:checkout,disabled:busy||!rows.length,'aria-label':'Купить товары из корзины на '+total+' рублей'},busy?'Оформляем…':'Купить товары · '+total+' ₽'))));
  }

  function Workshop() {
    const {hash,search} = useLocation();
    const selectedCase=cases.find(box=>box.slug===new URLSearchParams(search).get("case"));
    const view = hash === "#upgrade" ? "upgrade" : "cases";
    const {user, restoring,setIsAuthOpen} = useAccount();
    const owner = user ? 'account:' + user.email : 'guest';
    return h('main', {className:'club-page'}, h('div', {className:'club-wrap'},
      view==='cases' && selectedCase && h(Link,{to:'/club/#cases',className:'product-back'},'← Назад к кейсам'),
      h('h1', null, view==='upgrade'?'Апгрейдер':selectedCase?'Кейс «'+selectedCase.name+'»':'Кейсы'),
      view==='cases' && !selectedCase ? h('div',{className:'crate-grid case-gallery',id:'cases'},...cases.map(item=>
        h(Link,{key:item.slug,to:'/club/?case='+item.slug+'#cases',style:{'--accent':product(item.ids[0]).color}},
          h('div',{className:'crate-stack'},...item.ids.slice(0,4).map(id=>h('img',{key:id,src:product(id).image,alt:''}))),
          h('strong',null,item.name),
          h('small',null,'Цена открытия · '+item.price+' ₽'),
          h('span',{className:'case-open'},'Открыть кейс →')))):
      restoring ? h('p',null,'Загрузка…') : !user ? h('button',{className:'club-action',onClick:()=>setIsAuthOpen(true)},'Войти или зарегистрироваться') :
        h(Album,{key:owner+view+(selectedCase?.slug||''),owner,view,box:selectedCase||cases[0]})));
  }

  function Album({owner, view, box}) {
    const {inventory:items = {},transact,balance} = useAccount();
    const [selectedPrizeId,setSelectedPrizeId]=useState('');
    const [sourceId,setSourceId]=useState('');
    const [targetId,setTargetId]=useState('');
    const [busy,setBusy]=useState(false);
    const [notice,setNotice]=useState('');
    const [error,setError]=useState('');
    const [lastPrize,setLastPrize]=useState(null);
    const [reel,setReel]=useState(null);
    const [round,setRound]=useState(0);
    const owned=products.filter(p=>(items[p.id]||0)>0);
    const source=products.find(p=>p.id===sourceId);
    const target=products.find(p=>p.id===targetId);
    const caseItems=box.ids.map(id=>product(id)).filter(Boolean);
    const selectedPrize=caseItems.find(item=>item.id===selectedPrizeId);
    const eligible=source?products.filter(p=>p.id!==source.id&&p.price>source.price).sort((a,b)=>a.price-b.price):[];
    const extra=source&&target?target.price-source.price:0;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

    async function openCase() {
      if(busy||!selectedPrize)return;
      setBusy(true);setError('');setNotice('');setLastPrize(null);
      try {
        await transact(record=>{
          if((record.balance||0)<box.price)throw new Error('Недостаточно демо-баланса. Нужно '+box.price+' ₽, доступно '+(record.balance||0)+' ₽.');
          record.balance-=box.price;
          record.inventory ||= {};
          record.inventory[selectedPrize.id]=(record.inventory[selectedPrize.id]||0)+1;
        });
        setLastPrize(selectedPrize);
        setNotice('Получена одна пачка: '+selectedPrize.name+'. Она добавлена в инвентарь.');
      } catch(e){setError(e.message||'Не удалось оформить получение.');}
      finally{setBusy(false);}
    }

    async function upgrade() {
      if(busy||!source||!target||(items[source.id]||0)<1)return;
      if(balance<extra){setError('Не хватает демо-баланса для доплаты: '+extra+' ₽.');return;}
      setBusy(true);setError('');setNotice('');setLastPrize(null);
      const strip=Array.from({length:33},(_,i)=>i===24?target.id:products[Math.floor(Math.random()*products.length)].id);
      const key=round+1;
      setRound(key);
      setReel({key,strip,duration:reduced?0:2600});
      try {
        if(!reduced)await delay(2650);
        await transact(record=>{
          if((record.inventory?.[source.id]||0)<1)throw new Error('В инвентаре больше нет выбранной пачки.');
          if((record.balance||0)<extra)throw new Error('Не хватает демо-баланса для доплаты: '+extra+' ₽.');
          record.inventory[source.id]--;
          if(!record.inventory[source.id])delete record.inventory[source.id];
          record.balance-=extra;
          record.inventory[target.id]=(record.inventory[target.id]||0)+1;
        });
        setLastPrize(target);
        setNotice('Апгрейд завершён: '+source.name+' → '+target.name+'. Доплата: '+extra+' ₽. Пачка добавлена в инвентарь.');
        setSourceId('');setTargetId('');
      } catch(e){setError(e.message||'Не удалось выполнить апгрейд.');}
      finally{setBusy(false);}
    }

    if(view==='cases')return h('section',{className:'case-detail-panel'},
      h('p',{className:'case-intro'},'Выбери один конкретный вкус из кейса. Состав приза известен до оформления: случайных выпадений и скрытых шансов нет. Полученная пачка сразу попадёт в инвентарь.'),
      h('div',{className:'case-detail-grid'},...caseItems.map(item=>
        h('button',{type:'button',key:item.id,className:'case-prize-choice'+(selectedPrizeId===item.id?' is-selected':''), 'aria-pressed':selectedPrizeId===item.id,onClick:()=>setSelectedPrizeId(item.id),disabled:busy},
          h('img',{src:item.image,alt:item.name}),
          h('strong',null,item.name),
          h('small',null,item.price+' ₽ · выбрать')))),
      h('div',{className:'case-price-summary'},h('span',null,'Стоимость получения выбранной пачки'),h('strong',null,box.price+' ₽')),
      h('p',{className:'demo-note'},'Используется только игровой демо-баланс. Реальные деньги не списываются.'),
      h('button',{className:'club-action case-buy-button',disabled:busy||!selectedPrize,onClick:openCase},busy?'Оформляем…':'Получить выбранную пачку · '+box.price+' ₽'),
      lastPrize&&h('div',{className:'club-prize-result'},h('img',{src:lastPrize.image,alt:''}),h('div',null,h('strong',null,'Добавлено в инвентарь'),h('span',null,lastPrize.name))),
      notice&&h('p',{role:'status',className:'club-result-text'},notice),
      error&&h('p',{role:'alert',className:'club-error'},error),
      h('p',{className:'demo-balance'},'Демо-баланс: '+balance+' ₽')
    );

    const idleStrip=Array.from({length:33},(_,i)=>products[i%products.length].id);
    return h('section',{className:'trade-panel'},
      h('p',{className:'case-intro'},'Выбери пачку из инвентаря и более дорогой вкус. Рулетка прокрутится под неподвижной стрелкой и остановится на выбранном результате. Апгрейд проходит за доплату демо-балансом.'),
      h('div',{className:'drop-reel upgrade-drop-reel','aria-label':'Рулетка апгрейдера'},
        h('div',{key:reel?.key||'idle',className:reel?'drop-track rolling':'drop-track',
          style:{'--travel':(-24*86-40)+'px','--run':(reel?.duration||0)+'ms'}},
          ...(reel?.strip||idleStrip).map((id,i)=>
            h('div',{key:i,className:'drop-slot','data-chip':id,style:{'--glow':product(id).color}},h('img',{src:product(id).image,alt:''}))))),
      h('div',{className:'trade-grid'},
        h('label',null,'Отдаёшь',h('select',{value:sourceId,onChange:e=>{setSourceId(e.target.value);setTargetId('');setError('');},disabled:busy},
          h('option',{value:''},'Выбери пачку из инвентаря'),
          ...owned.map(p=>h('option',{key:p.id,value:p.id},p.name+' · '+p.price+' ₽ · '+items[p.id]+' шт.')))),
        h('label',null,'Получаешь',h('select',{value:targetId,onChange:e=>{setTargetId(e.target.value);setError('');},disabled:busy||!source},
          h('option',{value:''},source?'Выбери более дорогой вкус':'Сначала выбери пачку'),
          ...eligible.map(p=>h('option',{key:p.id,value:p.id},p.name+' · '+p.price+' ₽'))))),
      source&&target&&h('div',{className:'trade-calculation'},
        h('div',null,h('span',null,'Стоимость пачки'),h('strong',null,source.price+' ₽')),
        h('div',null,h('span',null,'Стоимость приза'),h('strong',null,target.price+' ₽')),
        h('div',null,h('span',null,'Доплата'),h('strong',null,extra+' ₽'))),
      !owned.length&&h('p',null,'В инвентаре пока нет пачек. Выбери вкус в кейсе, чтобы добавить первую.'),
      source&&!eligible.length&&h('p',null,'Для выбранной пачки нет более дорогого вкуса.'),
      target&&h('div',{className:'upgrade-prize-card'},h('img',{src:target.image,alt:''}),h('strong',null,target.name),h('span',null,target.price+' ₽ · выбранный результат')),
      h('button',{className:'club-action trade-action',disabled:busy||!source||!target||!eligible.some(p=>p.id===target.id),onClick:upgrade},busy?'Крутится…':'Крутить рулетку'),
      lastPrize&&h('div',{className:'club-prize-result'},h('img',{src:lastPrize.image,alt:''}),h('div',null,h('strong',null,'Получено'),h('span',null,lastPrize.name))),
      notice&&h('p',{role:'status',className:'club-result-text'},notice),
      error&&h('p',{role:'alert',className:'club-error'},error),
      h('p',{className:'demo-balance'},'Демо-баланс: '+balance+' ₽')
    );
  }
  return {Workshop, Customers, Cart, useBuy};
}
