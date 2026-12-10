export const limitedChip = {
  id: 'lit', name: 'LITЖрисука', category: 'лимитированные', price: 199, weight: '100 г',
  description: 'Фиолетовая кукуруза, чёрная смородина и кислый лайм в фанатской серии с Михаилом Литвиным.',
  color: '#ff83dc', spiceLevel: 2, mascotPose: 'Светится в ультрафиолете',
  image: new URL('../images/drop-lit.webp', import.meta.url).href
};

const picture = name => new URL('../images/' + name + '.webp', import.meta.url).href;
const cases = [
  {name:'Классика чипсов', slug:'classic', price:99, ids:['cheese','cream','crab','tomato','salt','bacon']},
  {name:'Острые перцы', slug:'fire', price:149, ids:['dragon','mushroom','mango','cheddar']},
  {name:'Блогерские лимитки', slug:'underground', price:249, ids:['sus','lit','eclipse','petrik','kapusta','danik','lux','siphon','three-hairs']},
  {name:'Бекон и BBQ', slug:'meat', price:129, ids:['troll','bacon']},
  {name:'Морские вкусы', slug:'sea', price:179, ids:['crab','kraken','shark','salt']},
  {name:'Фрукты и васаби', slug:'orbit', price:159, ids:['alien','wasabi','mango']},
  {name:'Сырное ассорти', slug:'cheese', price:119, ids:['cheese','cheddar','troll','shark']},
  {name:'Зелень и овощи', slug:'garden', price:139, ids:['tomato','cream','mushroom','wasabi']}

];
const rarityLevels = {
  'классические': ['Обычная', 1],
  'мясные': ['Необычная', 2],
  'острые': ['Необычная', 2],
  'концептуальные': ['Редкая', 4],
  'лимитированные': ['Лимитка', 8]
};
const rarity = p => rarityLevels[p.category];
function offersFor(stake, products) {
  if (!stake) return [];
  const level = rarity(stake)[1];
  const used = new Set();
  const offers = [];
  for (const factor of [2,3,4,6]) {
    const candidates = products.filter(p => p.id !== stake.id && !used.has(p.id) &&
      rarity(p)[1] >= level && Number.isInteger(level * factor / rarity(p)[1]));
    candidates.sort((a,b) => rarity(b)[1] - rarity(a)[1] || a.id.localeCompare(b.id));
    const prize = candidates[0];
    if (!prize) continue;
    used.add(prize.id);
    offers.push({prize, factor, count:level * factor / rarity(prize)[1], chance:90 / factor});
  }
  return offers;
}
const percent = value => value.toLocaleString('ru-RU') + '%';
const empty = () => ({crumbs: 0, chips: {}});
const tiers = {2:[70,30],3:[55,30,15],4:[45,30,17,8],6:[33,25,18,12,8,4],9:[25,18,14,12,10,8,6,4,3]};
function dropFrom(box) {
  let roll=random()*100;
  const chances=tiers[box.ids.length];
  for (let i=0;i<chances.length;i++) {
    roll-=chances[i];
    if (roll<0) return box.ids[i];
  }
  return box.ids[box.ids.length-1];
}
const motionMs = 2800;
const winnerSlot = 28;
const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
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
    const ref=useRef(null);
    useEffect(()=>{const listen=e=>tell(e.detail);window.addEventListener('purchase-notice',listen);
      return ()=>window.removeEventListener('purchase-notice',listen);},[]);
    useEffect(()=>{if(isCartOpen)ref.current.showModal();else {ref.current.close();tell('');}},[isCartOpen]);
    const rows=products.filter(p=>chips[p.id]>0);
    async function remove(id,all) {
      try {await transact(record=>{
        if(all || record.chips[id]<=1)delete record.chips[id];else if(record.chips[id])record.chips[id]--;
      });tell('Товар удалён.');} catch(e){tell(e.message);}
    }
    const close=()=>setIsCartOpen(false);
    return h('dialog',{ref,className:'one-cart','aria-label':'Корзина',onCancel:close,onClick:e=>{if(e.target===ref.current)close();}},
      h('div',{className:'cart-shell'},h('header',null,h('h2',null,notice&&notice.startsWith('Покупка оформлена')?'Покупка оформлена':'Мои пачки'),h('button',{onClick:close,'aria-label':'Закрыть корзину'},'×')),
        h('div',{className:'cart-lines'},notice && h('p',{role:'status'},notice),
          !rows.length && h('p',null,'Корзина пуста.'),
          ...rows.map(p=>h('article',{key:p.id},h('img',{src:p.image,alt:''}),h('div',null,h('h3',null,p.name),
            h('small',null,chips[p.id]+' шт. · '+p.weight),h('div',{className:'cart-qty'},
            h('button',{onClick:()=>remove(p.id,false),'aria-label':'Убрать одну пачку '+p.name},'−1'),
            h('button',{onClick:()=>remove(p.id,true)},'Удалить')))))),
        h('footer',null,user && h('strong',null,'Баланс · '+balance+' ₽'),h('button',{onClick:close},'Готово'))));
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
          h('strong',null,item.name),h('small',null,'Набор из '+item.ids.length+' пачек · '+Math.round(item.ids.reduce((sum,id)=>sum+product(id).price,0)*0.9)+' ₽'),
          h('span',{className:'case-open'},'Смотреть набор →')))):
      restoring ? h('p',null,'Загрузка…') : !user ? h('button',{className:'club-action',onClick:()=>setIsAuthOpen(true)},'Войти или зарегистрироваться') : h(Album,{key:owner+view+(selectedCase?.slug||''),owner,view,box:selectedCase||cases[0]})));

  }

  function Album({owner, view, box}) {
    const {chips:items,transact,balance} = useAccount();
    const [sourceId,setSourceId]=useState('');
    const [targetId,setTargetId]=useState('');
    const [busy,setBusy]=useState(false);
    const [notice,setNotice]=useState('');
    const [error,setError]=useState('');
    const [quantity,setQuantity]=useState(1);
    const owned=products.filter(p=>(items[p.id]||0)>0);
    const source=products.find(p=>p.id===sourceId);
    const target=products.find(p=>p.id===targetId);
    const minimum=source&&target?Math.ceil(target.price/source.price):1;
    const count=Math.max(minimum,Math.min(Number(quantity)||minimum,source?(items[source.id]||0):0));
    const exchangeValue=source?source.price*count:0;
    const refund=target?exchangeValue-target.price:0;
    const caseItems=box.ids.map(id=>product(id)).filter(Boolean);
    const fullPrice=caseItems.reduce((sum,p)=>sum+p.price,0);
    const bundlePrice=Math.round(fullPrice*0.9);

    async function buyBundle(){
      if(busy||!caseItems.length)return;
      setBusy(true);setError('');setNotice('');
      try{
        await transact(record=>{
          if((record.balance||0)<bundlePrice)throw new Error('Недостаточно демо-баланса. Нужно '+bundlePrice+' ₽, доступно '+(record.balance||0)+' ₽.');
          record.balance-=bundlePrice;
          for(const item of caseItems)record.chips[item.id]=(record.chips[item.id]||0)+1;
          record.orders.unshift({id:crypto.randomUUID(),date:new Date().toLocaleDateString('ru-RU'),status:'Набор куплен',total:bundlePrice,
            items:caseItems.map(item=>({name:item.name,quantity:1,price:item.price}))});
          record.teeth+=Math.floor(bundlePrice/100);
        });
        setNotice('Набор «'+box.name+'» куплен. В коллекцию добавлено '+caseItems.length+' пачек. Списано '+bundlePrice+' ₽ демо-баланса.');
      }catch(e){setError(e.message||'Не удалось оформить покупку.');}
      finally{setBusy(false);}
    }

    async function exchange(){
      if(!source||!target||busy||count>(items[source.id]||0)||exchangeValue<target.price)return;
      setBusy(true);setError('');setNotice('');
      try{
        await transact(record=>{
          if((record.chips[source.id]||0)<count)throw new Error('В коллекции недостаточно выбранных пачек.');
          record.chips[source.id]-=count;
          if(!record.chips[source.id])delete record.chips[source.id];
          record.chips[target.id]=(record.chips[target.id]||0)+1;
          record.balance=(record.balance||0)+refund;
          record.orders.unshift({id:crypto.randomUUID(),date:new Date().toLocaleDateString('ru-RU'),status:'Обмен коллекции',
            total:0,items:[{name:source.name,quantity:-count,price:source.price},{name:target.name,quantity:1,price:target.price}]});
        });
        setNotice('Обмен завершён: '+count+' × '+source.name+' → 1 × '+target.name+'. Остаток стоимости возвращён на демо-баланс: '+refund+' ₽.');
        setSourceId('');setTargetId('');setQuantity(1);
      }catch(e){setError(e.message||'Не удалось выполнить обмен.');}
      finally{setBusy(false);}
    }

    if(view==='cases')return h('section',{className:'case-detail-panel'},
      h('p',{className:'case-intro'},'Фиксированный набор: состав известен заранее, случайных выпадений нет. Внутри — по одной пачке каждого вкуса.'),
      h('div',{className:'case-detail-grid'},...caseItems.map(item=>h('article',{key:item.id},
        h('img',{src:item.image,alt:item.name}),h('div',null,h('strong',null,item.name),h('small',null,item.price+' ₽'))))),
      h('div',{className:'case-price-summary'},h('span',null,'Сумма по отдельности'),h('s',null,fullPrice+' ₽'),
        h('span',null,'Цена набора со скидкой 10%'),h('strong',null,bundlePrice+' ₽')),
      h('p',{className:'demo-note'},'Оплата выполняется только игровым демо-балансом сайта, не реальными деньгами.'),
      h('button',{className:'club-action case-buy-button',disabled:busy,onClick:buyBundle},busy?'Оформляем…':'Купить набор · '+bundlePrice+' ₽'),
      notice&&h('p',{role:'status',className:'club-result-text'},notice),error&&h('p',{role:'alert',className:'club-error'},error)
    );

    return h('section',{className:'trade-panel'},
      h('p',{className:'case-intro'},'Обмен коллекции без случайности: выбери свои пачки и более дорогой вкус. Разница стоимости вернётся на демо-баланс.'),
      h('div',{className:'trade-grid'},
        h('label',null,'Отдаёшь',h('select',{value:sourceId,onChange:e=>{setSourceId(e.target.value);setTargetId('');setQuantity(1);},disabled:busy},
          h('option',{value:''},'Выбери пачку'),...owned.map(p=>h('option',{key:p.id,value:p.id},p.name+' · '+p.price+' ₽ · '+items[p.id]+' шт.')))),
        h('label',null,'Получаешь',h('select',{value:targetId,onChange:e=>setTargetId(e.target.value),disabled:busy||!source},
          h('option',{value:''},source?'Выбери вкус дороже':'Сначала выбери пачку'),
          ...products.filter(p=>source&&p.id!==source.id&&p.price>source.price).sort((a,b)=>a.price-b.price).map(p=>h('option',{key:p.id,value:p.id},p.name+' · '+p.price+' ₽'))))),
      source&&target&&h('div',{className:'trade-calculation'},
        h('label',null,'Количество пачек для обмена',h('input',{type:'number',min:minimum,max:items[source.id]||1,step:1,value:count,onChange:e=>setQuantity(e.target.value),disabled:busy})),
        h('div',null,h('span',null,'Стоимость отдаваемого'),h('strong',null,exchangeValue+' ₽')),
        h('div',null,h('span',null,'Стоимость приза'),h('strong',null,target.price+' ₽')),
        h('div',null,h('span',null,'Вернётся на баланс'),h('strong',null,refund+' ₽'))),
      !owned.length&&h('p',null,'В коллекции пока нет пачек. Сначала купи вкус в каталоге.'),
      source&&!products.some(p=>p.price>source.price)&&h('p',null,'Для выбранного вкуса нет более дорогого варианта.'),
      h('p',{className:'demo-note'},'Все значения — игровые цены. Обмен гарантированный: пачки не пропадают случайно.'),
      h('button',{className:'club-action trade-action',disabled:busy||!source||!target||count>(items[source.id]||0)||exchangeValue<target.price,onClick:exchange},busy?'Обмениваем…':'Обменять гарантированно'),
      notice&&h('p',{role:'status',className:'club-result-text'},notice),error&&h('p',{role:'alert',className:'club-error'},error),
      h('p',{className:'demo-balance'},'Демо-баланс: '+balance+' ₽')
    );
  }
  return {Workshop, Customers, Cart, useBuy};
}
