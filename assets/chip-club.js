export const limitedChip = {
  id: 'lit', name: 'LITЖрисука', category: 'лимитированные', price: 199, weight: '100 г',
  description: 'Фиолетовая кукуруза, чёрная смородина и кислый лайм в фанатской серии с Михаилом Литвиным.',
  color: '#ff83dc', spiceLevel: 2, mascotPose: 'Светится в ультрафиолете',
  image: new URL('../images/drop-lit.webp', import.meta.url).href
};

const picture = name => new URL('../images/' + name + '.webp', import.meta.url).href;
const cases = [
  {name:'Классика чипсов', slug:'classic', price:199, ids:['cheese','cream','crab','tomato','salt','bacon']},
  {name:'Острые перцы', slug:'fire', price:229, ids:['dragon','mushroom','mango','cheddar']},
  {name:'Блогерские лимитки', slug:'underground', price:299, ids:['sus','lit','eclipse','petrik','kapusta','danik','lux','siphon','three-hairs']},
  {name:'Бекон и BBQ', slug:'meat', price:199, ids:['troll','bacon']},
  {name:'Морские вкусы', slug:'sea', price:199, ids:['crab','kraken','shark','salt']},
  {name:'Фрукты и васаби', slug:'orbit', price:219, ids:['alien','wasabi','mango']},
  {name:'Сырное ассорти', slug:'cheese', price:199, ids:['cheese','cheddar','troll','shark']},
  {name:'Зелень и овощи', slug:'garden', price:199, ids:['tomato','cream','mushroom','wasabi']}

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
          h('strong',null,item.name),
          h('small',null,'Цена открытия · '+item.price+' ₽'),
          h('span',{className:'case-open'},'Открыть кейс →')))):
      restoring ? h('p',null,'Загрузка…') : !user ? h('button',{className:'club-action',onClick:()=>setIsAuthOpen(true)},'Войти или зарегистрироваться') :
        h(Album,{key:owner+view+(selectedCase?.slug||''),owner,view,box:selectedCase||cases[0]})));
  }

  function Album({owner, view, box}) {
    const {inventory:items = {},transact,balance} = useAccount();
    const [sourceId,setSourceId]=useState('');
    const [targetId,setTargetId]=useState('');
    const [chance,setChance]=useState(30);
    const [multiplier,setMultiplier]=useState(3);
    const [busy,setBusy]=useState(false);
    const [notice,setNotice]=useState('');
    const [error,setError]=useState('');
    const [lastPrize,setLastPrize]=useState(null);
    const owned=products.filter(p=>(items[p.id]||0)>0);
    const source=products.find(p=>p.id===sourceId);
    const target=products.find(p=>p.id===targetId);
    const eligible=source?products.filter(p=>p.id!==source.id&&p.price>source.price&&p.price<=source.price*multiplier):[];
    const caseItems=box.ids.map(id=>product(id)).filter(Boolean);

    function weightedPick(pool) {
      const weights=pool.map(item=>Math.max(1,280-item.price));
      const total=weights.reduce((sum,value)=>sum+value,0);
      let roll=Math.random()*total;
      for(let i=0;i<pool.length;i++){roll-=weights[i];if(roll<=0)return pool[i];}
      return pool[pool.length-1];
    }

    async function openCase() {
      if(busy||!caseItems.length)return;
      setBusy(true);setError('');setNotice('');setLastPrize(null);
      const prize=weightedPick(caseItems);
      try {
        await transact(record=>{
          if((record.balance||0)<box.price)throw new Error('Недостаточно демо-баланса. Нужно '+box.price+' ₽, доступно '+(record.balance||0)+' ₽.');
          record.balance-=box.price;
          record.inventory ||= {};
          record.inventory[prize.id]=(record.inventory[prize.id]||0)+1;
        });
        setLastPrize(prize);
        setNotice('Выпала одна пачка: '+prize.name+'. Она добавлена в инвентарь.');
      } catch(e){setError(e.message||'Не удалось открыть кейс.');}
      finally{setBusy(false);}
    }

    async function upgrade() {
      if(busy||!source||!target||(items[source.id]||0)<1)return;
      setBusy(true);setError('');setNotice('');setLastPrize(null);
      const won=Math.random()*100<chance;
      try {
        await transact(record=>{
          if((record.inventory?.[source.id]||0)<1)throw new Error('В инвентаре больше нет выбранной пачки.');
          record.inventory[source.id]--;
          if(!record.inventory[source.id])delete record.inventory[source.id];
          if(won){
            record.inventory[target.id]=(record.inventory[target.id]||0)+1;
          }
        });
        if(won){setLastPrize(target);setNotice('Успех! '+target.name+' добавлена в инвентарь.');}
        else setNotice('Не повезло. Ставка списана, приз не выпал.');
        setSourceId('');
        setTargetId('');
      } catch(e){setError(e.message||'Не удалось выполнить апгрейд.');}
      finally{setBusy(false);}
    }

    if(view==='cases')return h('section',{className:'case-detail-panel'},
      h('p',{className:'case-intro'},'При открытии выпадает ровно одна пачка из списка ниже. Стоимость и редкость вкусов влияют на шансы. Приз сразу попадает в инвентарь.'),
      h('div',{className:'case-detail-grid'},...caseItems.map(item=>{
        const weight=Math.max(1,280-item.price);
        const total=caseItems.reduce((sum,p)=>sum+Math.max(1,280-p.price),0);
        const probability=(weight/total*100).toFixed(1).replace('.',',');
        return h('article',{key:item.id},
          h('img',{src:item.image,alt:item.name}),
          h('strong',null,item.name),
          h('small',null,item.price+' ₽ · шанс '+probability+'%'));
      })),
      h('div',{className:'case-price-summary'},h('span',null,'Стоимость открытия'),h('strong',null,box.price+' ₽')),
      h('p',{className:'demo-note'},'Используется только игровой демо-баланс. Это не покупка за реальные деньги.'),
      h('button',{className:'club-action case-buy-button',disabled:busy,onClick:openCase},busy?'Открываем…':'Открыть · '+box.price+' ₽'),
      lastPrize&&h('div',{className:'club-prize-result'},h('img',{src:lastPrize.image,alt:''}),h('div',null,h('strong',null,'Твой приз'),h('span',null,lastPrize.name))),
      notice&&h('p',{role:'status',className:'club-result-text'},notice),
      error&&h('p',{role:'alert',className:'club-error'},error),
      h('p',{className:'demo-balance'},'Демо-баланс: '+balance+' ₽')
    );

    return h('section',{className:'trade-panel'},
      h('p',{className:'case-intro'},'Поставь одну пачку из инвентаря и выбери более дорогой приз. При неудаче ставка сгорает, при успехе в инвентарь добавляется ровно одна пачка.'),
      h('div',{className:'upgrade-columns'},
        h('div',{className:'upgrade-column'},
          h('h2',null,'Ставка'),
          h('label',null,'Выбираешь из инвентаря',h('select',{value:sourceId,onChange:e=>{setSourceId(e.target.value);setTargetId('');},disabled:busy},
            h('option',{value:''},'Выбери пачку'),...owned.map(p=>h('option',{key:p.id,value:p.id},p.name+' · '+p.price+' ₽ · '+items[p.id]+' шт.')))),
          h('div',{className:'upgrade-options'},h('span',null,'Шанс выигрыша'),
            ...[15,30,45].map(value=>h('button',{type:'button',key:value,className:chance===value?'is-selected':'', 'aria-pressed':chance===value,onClick:()=>setChance(value),disabled:busy},value+'%')))),
        h('div',{className:'upgrade-column'},
          h('h2',null,'Приз'),
          h('label',null,'Выбираешь более дорогой вкус',h('select',{value:targetId,onChange:e=>setTargetId(e.target.value),disabled:busy||!source},
            h('option',{value:''},source?'Выбери приз':'Сначала выбери ставку'),
            ...eligible.map(p=>h('option',{key:p.id,value:p.id},p.name+' · '+p.price+' ₽')))),
          h('div',{className:'upgrade-options'},h('span',null,'Множитель стоимости'),
            ...[2,3,4,6].map(value=>h('button',{type:'button',key:value,className:multiplier===value?'is-selected':'','aria-pressed':multiplier===value,onClick:()=>{setMultiplier(value);setTargetId('');},disabled:busy},'×'+value)))),
      ),
      source&&h('p',{className:'upgrade-value'},'Ставка: '+source.price+' ₽ · предел приза: '+(source.price*multiplier)+' ₽ · шанс: '+chance+'%'),
      !owned.length&&h('p',null,'В инвентаре пока нет пачек. Открой кейс, чтобы получить первую.'),
      source&&!eligible.length&&h('p',null,'Нет вкусов дороже этой пачки в выбранном диапазоне. Самую дорогую пачку улучшить нельзя.'),
      h('button',{className:'club-action trade-action',disabled:busy||!source||!target||!eligible.some(p=>p.id===target.id)||!items[source.id],onClick:upgrade},busy?'Крутим…':'Крутить'),
      lastPrize&&h('div',{className:'club-prize-result'},h('img',{src:lastPrize.image,alt:''}),h('div',null,h('strong',null,'Выигрыш'),h('span',null,lastPrize.name))),
      notice&&h('p',{role:'status',className:'club-result-text'},notice),
      error&&h('p',{role:'alert',className:'club-error'},error),
      h('p',{className:'demo-balance'},'Демо-баланс: '+balance+' ₽')
    );
  }
  return {Workshop, Customers, Cart, useBuy};
}
