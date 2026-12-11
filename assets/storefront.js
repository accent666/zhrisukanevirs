const filters = [['all','Все'],['классические','Классика'],['лимитированные','Лимитки'],['острые','Острые'],['мясные','Мясные'],['концептуальные','Необычные']];
const creators = {sus:'Супер Сус',lit:'Михаил Литвин',eclipse:'Влад А4',petrik:'Петрик · лимитка',kapusta:'Капусточка · лимитка',danik:'Даник · лимитка',lux:'Тжрисука · лимитка',siphon:'Сифон · лимитка','three-hairs':'Три волосины · лимитка'};
const photoSources = [
  ['Супер Сус · Фокус','https://focus.ua/ratings/481700-top-50-blogerov-ukrainy-rejting-fokusa/grupa-7/2758/super-sus-vitaliy-lushkov'],
  ['Михаил Литвин · 24СМИ','https://24smi.org/celebrity/100883-mikhail-litvin.html'],
  ['Влад А4 · Узнай Всё','https://uznayvse.ru/znamenitosti/biografiya-vlad-bumaga.html'],
];
export function storefront(React, Link, useLocation, useNavigate, Brand, products, useCart, useUser, icons, Wholesale, MapSection, useBuy) {
  const h=React.createElement;
  const {useState,useEffect}=React;
  const byId=id=>products.find(p=>p.id===id);
  const money=amount=>h('span',{className:'site-money'},h('span',{className:'site-coin','aria-hidden':true},'✦'),h('span',{className:'site-amount'},String(amount)));
  const link=(to,label,cls)=>h(Link,{to,className:cls},label);
  const games=[['/club/#cases','Кейсы'],['/club/#upgrade','Апгрейдер']];
  function Header() {
    const {pathname,hash,search}=useLocation();
    useEffect(()=>{if(pathname.startsWith("/club"))window.scrollTo({top:0,behavior:"instant"});},[pathname,search,hash]);
    const {setIsCartOpen}=useCart();
    const {user,setIsAuthOpen,chips,balance}=useUser();
    const [purchaseNotice,setPurchaseNotice]=useState('');
    const totalItems=Object.values(chips).reduce((sum,count)=>sum+count,0);
    useEffect(()=>{
      const listen=event=>setPurchaseNotice(event.detail||'');
      window.addEventListener('purchase-notice',listen);
      return ()=>window.removeEventListener('purchase-notice',listen);
    },[]);
    useEffect(()=>{
      if (pathname.startsWith("/club"))return;
      if (!hash) {window.scrollTo({top:0,behavior:'instant'});return;}
      const find=()=>{
        const target=document.getElementById(hash.slice(1));
        if(target){target.scrollIntoView({behavior:'instant'});return true;}
      };
      if(find())return;
      const observer=new MutationObserver(()=>{if(find())observer.disconnect();});
      observer.observe(document.getElementById('root'),{childList:true,subtree:true});
      return ()=>observer.disconnect();
    },[pathname,hash]);
    return h('header',{className:'store-head'},h('div',{className:'head-inner'},
      h(Brand),
      h('nav',{'aria-label':'Основная навигация'},...[['/catalog','Вкусы'],...games].map(([to,label])=>h(Link,{key:to,to,'aria-current':(pathname.replace(/\/$/,'')+hash)===(to.replace('/#','#'))?'page':undefined},
        h('span',{className:'mobile-nav-icon','aria-hidden':true},h(({Вкусы:icons.flavors,Кейсы:icons.cases,Апгрейдер:icons.up,Профиль:icons.user})[label])),label))),
      h('div',{className:'head-tools'},
        user && h(Link,{to:'/profile/#donate',className:'balance-pill','aria-label':'Баланс '+balance+' ₽. Донат'},money(balance)),
        h('button',{type:'button',onClick:()=>setIsCartOpen(true),'aria-label':'Корзина'},h(icons.cart),totalItems>0&&h('b',null,totalItems)),
        user?h(Link,{to:'/profile','aria-label':'Личный кабинет'},h(icons.user)):
          h('button',{type:'button',onClick:()=>setIsAuthOpen(true),'aria-label':'Войти или зарегистрироваться'},h(icons.user)))),
      purchaseNotice&&h('div',{className:'purchase-toast',role:'status'},h('span',null,purchaseNotice),
        h('button',{type:'button','aria-label':'Закрыть уведомление',onClick:()=>setPurchaseNotice('')},'×')));
  }
  function Hero(){
    return h('section',{className:'store-hero'},h('div',{className:'hero-copy'},
      h('span',{className:'hero-kicker'},'ФАН-ПРОЕКТ · НАЧОСЫ ИЗ БЕЗДНЫ'),
      h('h1',null,'Начос',h('br'),' из ',h('em',null,'бездны')),
      h('p',null,'Впился зубом — пропал рассудок!'),
      h('div',{className:'hero-actions'},
        link('/catalog','Выбрать вкус','acid-button'),
        link('/catalog?series=fan','Лимитированные вкусы','hero-secondary')),
      h('div',{className:'hero-highlights'},
        h('span',null,'Авторские вкусы'),
        h('span',null,'Лимитированные серии'),
        h('span',null,'Кейсы и апгрейдер'))),
      h(Link,{to:'/catalog?series=fan',className:'hero-packs','aria-label':'Открыть фанатскую серию'},
        h('img',{className:'pack-lit',src:byId('lit').image,alt:'LITЖрисука с Михаилом Литвиным',width:720,height:960}),
        h('img',{className:'pack-sus',src:byId('sus').image,alt:'ЖрисукаСус с Супер Сусом',width:720,height:960}),
        h('span',null,'Фанатская серия')));
  }
  function Product({item, back}) {
    const buyNow=useBuy();
    const {user,setIsAuthOpen,transact}=useUser();
    const [value,setValue]=useState('1');
    const [notice,setNotice]=useState('');
    async function addToCart() {
      if(!user){setIsAuthOpen(true);return;}
      try {
        await transact(record=>{record.chips ||= {};record.chips[item.id]=(record.chips[item.id]||0)+quantity;});
        setNotice('Добавлено в корзину: '+item.name+' ×'+quantity+'.');
      } catch(error) {setNotice(error.message||'Не удалось добавить товар.');}
    }
    const quantity=Number(value);
    const valid=Number.isInteger(quantity) && quantity>=1 && quantity<=99;
    useEffect(()=>{window.scrollTo({top:0,behavior:'instant'});},[item.id]);
    return h('section',{className:'store-width product-page'},
      link(back,'Все вкусы','product-back'),
      h('div',{className:'product-layout'},
        h('img',{className:'product-photo',src:item.image,alt:item.name}),
        h('div',{className:'product-details'},
          h('small',null,creators[item.id]?'Фан-серия / '+creators[item.id]:item.category),
          h('h1',null,item.name),h('p',null,item.description),
          h('p',null,item.weight+' · ',money(item.price),' за пачку'),
          h('div',{className:'product-purchase'},
            h('label',{htmlFor:'pack-quantity'},'Количество пачек'),
            h('div',{className:'quantity-stepper'},
              h('button',{type:'button','aria-label':'Уменьшить количество',disabled:quantity<=1,onClick:()=>setValue(String(valid?quantity-1:1))},'−'),
              h('input',{id:'pack-quantity',type:'number',inputMode:'numeric',min:1,max:99,step:1,required:true,value,onChange:e=>setValue(e.target.value)}),
              h('button',{type:'button','aria-label':'Увеличить количество',disabled:quantity>=99,onClick:()=>setValue(String(valid?quantity+1:1))},'+')),
            h('div',{className:'product-actions'},
              h('button',{type:'button',className:'outline-button',onClick:addToCart,disabled:!valid},'В корзину'),
              h('button',{type:'button',className:'acid-button',onClick:()=>valid&&buyNow(item,quantity),disabled:!valid},valid?h(React.Fragment,null,'Купить сразу · ',money(item.price*quantity)):'Купить сразу')),
            notice&&h('p',{className:'cart-notice',role:'status'},notice)))));
  }
  function Catalog(){
    const location=useLocation();
    const navigate=useNavigate();
    const params=new URLSearchParams(location.search);
    const requested=params.get('series')==='fan'?'лимитированные':params.get('taste');
    const filter=filters.some(([id])=>id===requested)?requested:'all';
    function setFilter(id) {
      params.delete('series');
      params.delete('taste');
      if (id==='лимитированные') params.set('series','fan');
      else if (id!=='all') params.set('taste',id);
      navigate({pathname:location.pathname,search:params.toString(),hash:location.hash},{replace:true,preventScrollReset:true});
    }
    const buyNow=useBuy();
    const {user,setIsAuthOpen,transact}=useUser();
    async function addToCart(item) {
      if(!user){setIsAuthOpen(true);return;}
      try {
        await transact(record=>{record.chips ||= {};record.chips[item.id]=(record.chips[item.id]||0)+1;});
      } catch(error) {
        window.dispatchEvent(new CustomEvent('purchase-notice',{detail:error.message||'Не удалось добавить товар в корзину.'}));
      }
    }
    const detail=byId(params.get('product'));
    const catalogParams=new URLSearchParams(params);
    catalogParams.delete('product');
    const back='/catalog/'+(catalogParams.size?'?'+catalogParams:'');
    if(detail)return h(Product,{key:detail.id,item:detail,back});
    function productUrl(id){
      const search=new URLSearchParams(catalogParams);
      search.set('product',id);
      return '/catalog/?'+search;
    }
    const sorted=['sus','lit','eclipse','petrik','kapusta','danik','lux','siphon','three-hairs',...products.filter(p=>p.category==='классические').map(p=>p.id),...products.filter(p=>!creators[p.id] && p.category!=='классические').map(p=>p.id)].map(byId);
    const visible=filter==='all'?sorted:sorted.filter(p=>p.category===filter);
    return h('section',{className:'store-catalog store-width',id:'catalog'},
      h('div',{className:'section-title'},h(location.pathname.startsWith('/catalog')?'h1':'h2',null,'Наши вкусы'),h('span',{'aria-live':'polite'},visible.length+' / '+products.length)),
      h('div',{className:'catalog-filter'},h('label',{htmlFor:'catalog-category'},'ФИЛЬТР ВКУСОВ'),h('select',{id:'catalog-category',value:filter,onChange:e=>setFilter(e.target.value),'aria-label':'Фильтр по категории'},...filters.map(([id,label])=>h('option',{key:id,value:id},label)))),
      h('div',{className:'pack-grid'},...visible.map(p=>h('article',{key:p.id,className:'den-catalog-card pack-card',style:{'--ink':p.color}},
        h('img',{src:p.image,alt:p.name,loading:'lazy',decoding:'async',width:480,height:640}),
        h('div',{className:'pack-body'},h('small',null,creators[p.id]?'Фан-серия / '+creators[p.id]:p.category+' / '+p.weight),h('h3',null,h(Link,{to:productUrl(p.id),className:'pack-detail-link'},p.name)),
          h('p',null,p.description),h('div',{className:'pack-buy'},h('strong',null,money(p.price)),
            h('div',{className:'pack-actions'},
              h('button',{className:'pack-add',onClick:()=>addToCart(p)},'В корзину'),
              h('button',{className:'pack-direct',onClick:()=>buyNow(p,1)},'Купить'))))))));
  }
  function WholesaleBlock(){
    return h('section',{id:'wholesale',className:'wholesale-block store-width'},
      h('div',{className:'wholesale-copy'},
        h('span',{className:'hero-kicker'},'ДЛЯ МАГАЗИНОВ И ПАРТНЁРОВ'),
        h('h2',null,'ОПТОВЫЕ ЗАКУПКИ'),
        h('p',null,'Хочешь продавать ЖРИСУКУ у себя? Давай обсудим сотрудничество.'),
        h('p',null,'Напиши нам — расскажем про ассортимент, условия и варианты поставки.'),
        h('a',{href:'https://t.me/zhrisuka',target:'_blank',rel:'noopener noreferrer',className:'acid-button'},'Обсудить опт в Telegram')),
      h('div',{className:'wholesale-art'},
        h('img',{src:'/zhrisukanevirs/images/mascot-hero.png',alt:'Маскот ЖРИСУКА'}),
        h('h3',null,'Стань частью безумия'),
        h('p',null,'Для магазинов, кафе и тех, кто хочет познакомить с нашими вкусами свою аудиторию.')));
  }
  function Home(){
    return h('main',null,h(Hero),h(Catalog),h(WholesaleBlock),h(MapSection),
      h('footer',{className:'store-foot',id:'footer'},
        h('div',{className:'store-footer-main'},
          h('div',{className:'store-footer-brand'},h(Brand),
            h('p',null,'Самые злые начос в галактике. Создано для тех, кто не боится вкуса.')),
          h('div',{className:'store-footer-col'},h('h3',null,'Навигация'),
            h(Link,{to:'/'},'Главная'),h(Link,{to:'/catalog'},'Каталог'),
            h('a',{href:'#wholesale'},'Оптовикам'),h('a',{href:'#map'},'Где купить')),
          h('div',{className:'store-footer-col'},h('h3',null,'Разделы'),
            h(Link,{to:'/club/#cases'},'Кейсы'),h(Link,{to:'/club/#upgrade'},'Апгрейдер'),
            h(Link,{to:'/profile'},'Личный кабинет')),
          h('div',{className:'store-footer-col'},h('h3',null,'Следи за безумием'),
            h('a',{href:'https://t.me/zhrisuka',target:'_blank',rel:'noopener noreferrer'},'Telegram'),
            h('a',{href:'https://vk.com/zhrisuka',target:'_blank',rel:'noopener noreferrer'},'ВКонтакте'),
            h('a',{href:'https://instagram.com/zhrisuka',target:'_blank',rel:'noopener noreferrer'},'Instagram'))),
        h('div',{className:'store-footer-bottom'},
          h('span',null,'ЖРИСУКА © 2026 · Фан-проект'),
          h('span',null,'Сделано с безумием в Мурино'))));
  }
  return {Header,Home,Catalog};
}
