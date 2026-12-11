export const limitedChip = {
  id: 'lit', name: 'LITЖрисука', category: 'лимитированные', price: 199, weight: '100 г',
  description: 'Фиолетовая кукуруза, чёрная смородина и кислый лайм в фанатской серии с Михаилом Литвиным.',
  color: '#ff83dc', spiceLevel: 2, mascotPose: 'Светится в ультрафиолете',
  image: new URL('../images/drop-lit.webp', import.meta.url).href
};

const picture = name => new URL('../images/' + name + '.webp', import.meta.url).href;
const cases = [
  {name:'Классика чипсов', slug:'classic', price:146, ids:['cheese','cream','crab','tomato','salt','bacon'], odds:[10,25,18,12,30,5]},
  {name:'Острые перцы', slug:'fire', price:164, ids:['dragon','mushroom','mango','cheddar'], odds:[40,30,20,10]},
  {name:'Блогерские лимитки', slug:'underground', price:230, ids:['sus','lit','eclipse','petrik','kapusta','danik','lux','siphon','three-hairs'], odds:[15,3,7,18,18,18,2,9,10]},
  {name:'Бекон и BBQ', slug:'meat', price:179, ids:['troll','bacon'], odds:[70,30]},
  {name:'Морские вкусы', slug:'sea', price:139, ids:['crab','kraken','shark','salt'], odds:[30,20,10,40]},
  {name:'Фрукты и васаби', slug:'orbit', price:166, ids:['alien','wasabi','mango'], odds:[40,30,30]},
  {name:'Сырное ассорти', slug:'cheese', price:174, ids:['cheese','cheddar','troll','shark'], odds:[30,15,35,20]},
  {name:'Зелень и овощи', slug:'garden', price:144, ids:['tomato','cream','mushroom','wasabi'], odds:[20,40,25,15]}
];
const empty = () => ({crumbs: 0, chips: {}});
export function createClub(React, products, useAccount, useCart, useLocation, Link) {
  const h = React.createElement;
  const {useState, useEffect, useRef} = React;
  const money = amount => h('span',{className:'site-money'},h('span',{className:'site-coin','aria-hidden':true},'₽'),h('span',{className:'site-amount'},String(amount)));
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
    return async (item,count=1) => {
      if (!user) { setIsAuthOpen(true); return; }
      let notice;
      try {
        await transact(record => {
          const details = product(item.id);
          if (!details) throw new Error('Товар не найден.');
          const price = details.price;
          if (!Number.isSafeInteger(count) || count < 1 || count > 99) throw new Error('Проверь количество.');
          const total = price * count;
          if (record.balance < total) throw new Error('Недостаточно средств. Нужно '+total+' ₽, на балансе '+record.balance+' ₽.');
          record.balance -= total;
          record.inventory ||= {};
          record.inventory[item.id] = (record.inventory[item.id] || 0) + count;
          record.orders ||= [];
          record.orders.unshift({id:crypto.randomUUID(),date:new Date().toLocaleDateString('ru-RU'),status:'Куплено · в инвентаре',
            total,items:[{name:details.name,quantity:count,price}]});
          record.teeth = (record.teeth || 0) + Math.floor(total / 100);
        });
        notice = 'Куплено: '+item.name+' ×'+count+'. Товар добавлен в инвентарь.';
      } catch (error) { notice=error.message; }
      window.dispatchEvent(new CustomEvent('purchase-notice',{detail:notice}));
    };
  }

  function Cart() {
    const {isCartOpen,setIsCartOpen}=useCart();
    const {user,chips,balance,transact}=useAccount();
    const [notice,tell]=useState('');
    const [busy,setBusy]=useState(false);
    const [busyItem,setBusyItem]=useState('');
    const ref=useRef(null);
    useEffect(()=>{
      if(!isCartOpen)return;
      const listen=e=>tell(e.detail);
      window.addEventListener('purchase-notice',listen);
      return ()=>window.removeEventListener('purchase-notice',listen);
    },[isCartOpen]);
    useEffect(()=>{if(isCartOpen)ref.current.showModal();else {ref.current.close();tell('');}},[isCartOpen]);
    const rows=products.filter(p=>chips[p.id]>0);
    const total=rows.reduce((sum,p)=>sum+p.price*(chips[p.id]||0),0);
    async function remove(id) {
      try {await transact(record=>{ delete record.chips[id]; });tell('Товар удалён из корзины.');}
      catch(e){tell(e.message);}
    }
    async function buyItem(p) {
      const quantity=chips[p.id]||0;
      if(!quantity||busy||busyItem)return;
      if(!user){tell('Войди в аккаунт, чтобы купить товар.');return;}
      setBusyItem(p.id);tell('');
      try {
        await transact(record=>{
          const count=record.chips?.[p.id]||0;
          if(!count)throw new Error('Этого товара уже нет в корзине.');
          const amount=p.price*count;
          if((record.balance||0)<amount)throw new Error('Не хватает баланса. Нужно '+amount+' ₽, доступно '+(record.balance||0)+' ₽.');
          record.balance-=amount;
          record.inventory ||= {};
          record.inventory[p.id]=(record.inventory[p.id]||0)+count;
          delete record.chips[p.id];
          record.orders ||= [];
          record.orders.unshift({id:crypto.randomUUID(),date:new Date().toLocaleDateString('ru-RU'),status:'Куплено · в инвентаре',total:amount,items:[{name:p.name,quantity:count,price:p.price}]});
          record.teeth=(record.teeth||0)+Math.floor(amount/100);
        });
        tell(p.name+' ×'+quantity+' добавлено в инвентарь.');
      } catch(e){tell(e.message||'Не удалось купить товар.');}
      finally{setBusyItem('');}
    }
    async function checkout() {
      if(busy||busyItem||!rows.length)return;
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
          record.inventory ||= {};
          for(const p of current) record.inventory[p.id]=(record.inventory[p.id]||0)+(record.chips[p.id]||0);
          record.chips={};
          record.orders ||= [];
          record.orders.unshift({id:crypto.randomUUID(),date:new Date().toLocaleDateString('ru-RU'),status:'Куплено · добавлено в инвентарь',total:amount,items:orderItems});
          record.teeth=(record.teeth||0)+Math.floor(amount/100);
        });
        tell('Покупка успешна! Все товары из корзины добавлены в инвентарь.');
      } catch(e){tell(e.message||'Не удалось оформить покупку.');}
      finally{setBusy(false);}
    }
    const close=()=>setIsCartOpen(false);
    return h('dialog',{ref,className:'one-cart','aria-label':'Корзина',onCancel:close,onClick:e=>{if(e.target===ref.current)close();}},
      h('div',{className:'cart-shell'},h('header',null,h('h2',null,'Корзина'),h('button',{onClick:close,'aria-label':'Закрыть корзину'},'×')),
        h('div',{className:'cart-lines'},notice&&h('p',{role:'status',className:'cart-notice'},notice),
          !rows.length&&h('p',null,'Корзина пуста.'),
          ...rows.map(p=>h('article',{key:p.id},h('img',{src:p.image,alt:''}),h('div',null,h('h3',null,p.name),
            h('small',null,chips[p.id]+' шт. · '+p.weight+' · ',money(p.price*chips[p.id])),
            h('div',{className:'cart-qty'},
              h('button',{onClick:()=>buyItem(p),className:'cart-buy',disabled:busy||!!busyItem},busyItem===p.id?'Покупаем…':h(React.Fragment,null,'Купить · ',money(p.price*chips[p.id]))),
              h('button',{onClick:()=>remove(p.id),className:'cart-remove',disabled:busy||!!busyItem},'Удалить')))))),
        h('footer',null,user&&h('strong',null,'Баланс · ',money(balance)),
          h('strong',null,'Итого · ',money(total)),
          h('button',{type:'button',className:'cart-checkout',onClick:checkout,disabled:busy||!!busyItem||!rows.length,'aria-label':'Купить товары из корзины на '+total+' рублей'},busy?'Оформляем…':h(React.Fragment,null,'Купить всё · ',money(total))))));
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
          h('small',null,h('span',{className:'club-coin'},'Ж'),' '+item.price+' ₽'),
          h('span',{className:'case-open'},'Открыть кейс →')))):
      restoring ? h('p',null,'Загрузка…') : !user ? h('button',{className:'club-action',onClick:()=>setIsAuthOpen(true)},'Войти или зарегистрироваться') :
        h(Album,{key:owner+view+(selectedCase?.slug||''),owner,view,box:selectedCase||cases[0]})));
  }

  function Album({owner, view, box}) {
    const {inventory:items = {},transact,balance} = useAccount();
    const [sourceId,setSourceId]=useState('');
    const [chance,setChance]=useState(30);
    const [multiplier,setMultiplier]=useState(3);
    const [busy,setBusy]=useState(false);
    const [notice,setNotice]=useState('');
    const [error,setError]=useState('');
    const [lastPrize,setLastPrize]=useState(null);
    const [reel,setReel]=useState(null);
    const [wheel,setWheel]=useState(null);
    const [round,setRound]=useState(0);
    const [winner,setWinner]=useState(null);
    const source=products.find(p=>p.id===sourceId);
    const owned=products.filter(p=>(items[p.id]||0)>0);
    const targetOptions=source?products.filter(p=>p.id!==source.id&&p.price>source.price).sort((a,b)=>a.price-b.price): [];
    const multiplierIndex=[2,3,4,6].indexOf(multiplier);
    const target=targetOptions.length?targetOptions[Math.round((Math.max(0,multiplierIndex)/3)*(targetOptions.length-1))]:null;
    const caseItems=box.ids.map(id=>product(id)).filter(Boolean);
    const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

    async function openCase() {
      if(busy||!caseItems.length)return;
      setBusy(true);setError('');setNotice('');setLastPrize(null);setWinner(null);
      const roll=Math.random()*100;
      let edge=0, prizeIndex=box.odds.findIndex(weight=>{edge+=weight;return roll<edge;});
      if(prizeIndex<0)prizeIndex=box.odds.length-1;
      const prize=caseItems[prizeIndex];
      const center=24;
      const strip=Array.from({length:33},()=>caseItems[Math.floor(Math.random()*caseItems.length)]);
      strip[center]=prize.id;
      const key=round+1;setRound(key);setReel({key,strip,duration:2600});
      try {
        await delay(2650);
        await transact(record=>{
          if((record.balance||0)<box.price)throw new Error('Не хватает баланса для открытия кейса. Нужно '+box.price+' ₽, доступно '+(record.balance||0)+' ₽.');
          record.balance-=box.price;
          record.inventory ||= {};
          record.inventory[prize.id]=(record.inventory[prize.id]||0)+1;
        });
        setWinner(prize);setLastPrize(prize);setNotice('Выпала одна пачка: '+prize.name+'. Она добавлена в инвентарь.');
      } catch(e){setError(e.message||'Не удалось открыть кейс.');}
      finally{setBusy(false);}
    }

    async function upgrade() {
      if(busy||!source||!target||(items[source.id]||0)<1)return;
      setBusy(true);setError('');setNotice('');setLastPrize(null);setWinner(null);
      const won=Math.random()*100<chance;
      const sector=chance*3.6;
      const roll=won?Math.random()*sector:sector+Math.random()*(360-sector);
      const key=round+1;setRound(key);setWheel({key,angle:1440+roll,duration:2600});
      try {
        await delay(2650);
        await transact(record=>{
          if((record.inventory?.[source.id]||0)<1)throw new Error('В инвентаре больше нет выбранной пачки.');
          record.inventory[source.id]--;
          if(!record.inventory[source.id])delete record.inventory[source.id];
          if(won)record.inventory[target.id]=(record.inventory[target.id]||0)+1;
        });
        if(won){setWinner(target);setLastPrize(target);setNotice('Успех! Получена одна пачка «'+target.name+'». Она добавлена в инвентарь.');}
        else setNotice('Не повезло: ставка «'+source.name+'» потеряна. Попробуй ещё раз.');
      } catch(e){setError(e.message||'Не удалось выполнить апгрейд.');}
      finally{setBusy(false);}
    }

    if(view==='cases')return h('section',{className:'case-detail-panel'},
      h('p',{className:'case-intro'},'Кейс открывается за указанную цену. Внутри случайно выпадает одна пачка из списка. Все призы сразу попадают в инвентарь, не в корзину.'),
      h('div',{className:'drop-reel case-drop-reel','aria-label':'Рулетка выпадения'},h('div',{key:reel?.key||'idle',className:reel?'drop-track rolling':'drop-track',
        style:{'--travel':(-24*86-40)+'px','--run':(reel?.duration||0)+'ms'}},
        ...(reel?.strip||[...caseItems.map(p=>p.id),...caseItems.map(p=>p.id),...caseItems.map(p=>p.id)]).map((id,i)=>
          h('div',{key:i,className:'drop-slot','data-chip':id,style:{'--glow':product(id).color}},h('img',{src:product(id).image,alt:''}))))),
      h('div',{className:'case-detail-grid'},...caseItems.map(item=>
        h('article',{key:item.id},h('img',{src:item.image,alt:item.name}),h('strong',null,item.name),h('small',null,'Стоимость вкуса · '+item.price+' ₽'),h('span',{className:'case-odds'},'Шанс · '+box.odds[box.ids.indexOf(item.id)]+'%')))),
      h('div',{className:'case-price-summary'},h('span',null,'Цена открытия'),h('strong',null,h('span',{className:'club-coin'},'Ж'), ' '+box.price+' ₽')),
      h('button',{className:'club-action case-buy-button',disabled:busy||balance<box.price,onClick:openCase},busy?'Крутим рулетку…':'Открыть кейс · '+box.price+' ₽'),
      lastPrize&&h('div',{className:'club-prize-result'},h('img',{src:lastPrize.image,alt:''}),h('div',null,h('strong',null,'Приз в инвентаре'),h('span',null,lastPrize.name))),
      notice&&h('p',{role:'status',className:'club-result-text'},notice),error&&h('p',{role:'alert',className:'club-error'},error),
      h('p',{className:'demo-balance'},'Демо-баланс: '+balance+' ₽'));

    const eligible=source?products.filter(p=>p.id!==source.id&&p.price>source.price).sort((a,b)=>a.price-b.price):[];
    const prize=eligible.length?eligible[Math.round((Math.max(0,[2,3,4,6].indexOf(multiplier))/3)*(eligible.length-1))]:null;
    const sectors=chance;
    const selectedAngle=wheel?.angle||0;
    return h('section',{className:'trade-panel'},
      h('p',{className:'case-intro'},'Поставь одну пачку из инвентаря. Выбери шанс и множитель приза. При успехе получишь одну более дорогую пачку, при неудаче ставка сгорает.'),
      h('div',{className:'upgrade-dial','aria-label':'Колесо шанса '+chance+' процентов,' ,style:{'--arc':chance+'%'}},
        h('div',{className:'dial-face'},prize&&h('img',{src:prize.image,alt:''}),h('strong',null,chance+'%'),h('small',null,'шанс выигрыша')),
        h('div',{key:wheel?.key||'idle',className:wheel?'dial-arm spinning':'dial-arm','aria-hidden':true,style:{'--angle':selectedAngle+'deg','--run':(wheel?.duration||0)+'ms'}})),
      h('div',{className:'upgrade-columns'},
        h('div',{className:'upgrade-column'},
          h('h2',null,'Ставка'),
          h('label',null,'Отдаёшь',h('select',{value:sourceId,onChange:e=>setSourceId(e.target.value),disabled:busy},
            h('option',{value:''},'Выбери пачку из инвентаря'),
            ...owned.map(p=>h('option',{key:p.id,value:p.id},p.name+' · '+p.price+' ₽ · '+items[p.id]+' шт.')))),
          h('div',{className:'upgrade-options'},h('span',null,'Шанс'),...[15,30,45,60].map(v=>
            h('button',{key:v,type:'button',disabled:busy,'aria-pressed':chance===v,className:chance===v?'is-selected':'',onClick:()=>setChance(v)},v+'%'))),
          source&&h('p',{className:'upgrade-value'},'Ставка: '+source.name+' · '+source.price+' ₽')),
        h('div',{className:'upgrade-column'},
          h('h2',null,'Приз'),
          h('div',{className:'upgrade-options'},h('span',null,'Множитель стоимости'),...[2,3,4,6].map(v=>
            h('button',{key:v,type:'button',disabled:busy,'aria-pressed':multiplier===v,className:multiplier===v?'is-selected':'',onClick:()=>setMultiplier(v)},'×'+v))),
          prize?h('div',{className:'upgrade-prize-card'},h('img',{src:prize.image,alt:''}),h('strong',null,prize.name),h('span',null,prize.price+' ₽ · не дешевле ×'+multiplier)):
            h('p',null,source?'Нет вкуса с такой стоимостью. Выбери меньший множитель.':'Сначала выбери ставку.'))),
      h('button',{className:'club-action trade-action',disabled:busy||!source||!prize||balance<0,onClick:upgrade},busy?'Крутим…':'Крутить'),
      lastPrize&&h('div',{className:'club-prize-result'},h('img',{src:lastPrize.image,alt:''}),h('div',null,h('strong',null,'Выигрыш'),h('span',null,lastPrize.name))),
      notice&&h('p',{role:'status',className:'club-result-text'},notice),error&&h('p',{role:'alert',className:'club-error'},error),
      h('p',{className:'demo-balance'},'Демо-баланс: '+balance+' ₽'));
  }
  return {Workshop, Customers, Cart, useBuy};
}
