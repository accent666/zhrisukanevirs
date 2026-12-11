const editions = [
  {
    id: 'sus', name: 'ЖрисукаСус', price: 209, color: '#c5e960', spiceLevel: 2,
    description: 'Рифлёные начос с укропным рассолом и копчёным чесноком. Фанатская пачка с Супер Сусом в свете налобного фонаря.',
    mascotPose: 'Освещает дорогу под землёй'
  },
  {
    id: 'eclipse', name: 'Хруст А4', price: 219, color: '#ff9866', spiceLevel: 3,
    description: 'Угольные треугольники из чёрной кукурузы. Сначала цедра красного апельсина, затем дымная паприка.',
    mascotPose: 'Ягуар глотает солнечную корону'
  },
  {
    id: 'petrik', name: 'Жри сука Петрик', price: 199, color: '#a5ed24', spiceLevel: 1,
    description: 'Лимитированный выпуск с зайцем Петриком, который держит большой лист капусты.',
    mascotPose: 'Уплетает капустный лист'
  },
  {
    id: 'kapusta', name: 'Жри сука Капусточка', price: 199, color: '#a5ed24', spiceLevel: 0,
    description: 'Лимитированный выпуск с мальчиком с упаковки — любителем хрустящей капусточки.',
    mascotPose: 'Хрустит капусточкой'
  },
  {
    id: 'danik', name: 'Жри сука Даник', price: 199, color: '#ff6a1a', spiceLevel: 1,
    description: 'Лимитированный выпуск с Даником в яркой оранжевой упаковке. Отдельный вкус из новой серии.',
    mascotPose: 'Держит треугольник начос'
  },
  {
    id: 'lux', name: 'Тжрисука', price: 399, color: '#ffe14a', spiceLevel: 1,
    description: 'Самая редкая и дорогая пачка серии — жёлтый выпуск с Олегом Тиньковым.',
    mascotPose: 'Олег Тиньков представляет золотую лимитку'
  },
  {
    id: 'siphon', name: 'Жрисука Сифон', price: 229, color: '#21d5e8', spiceLevel: 2,
    description: 'Электрическая лимитированная серия с Сифоном, яркими молниями и насыщенным хрустом.',
    mascotPose: 'Заряжает пачку энергией'
  },
  {
    id: 'three-hairs', name: 'Три волосины · Уличный', price: 219, color: '#f04bba', spiceLevel: 1,
    description: 'Уличная лимитка с фирменным дерзким оформлением и треугольными начос.',
    mascotPose: 'Хрустит начос на районе'
  },
];
const art = {
  petrik: new URL('../drop-petrik.webp', import.meta.url).href,
  kapusta: new URL('../drop-danik.webp', import.meta.url).href,
  danik: new URL('../drop-kapusta.webp', import.meta.url).href,
  lux: new URL('../Gemini_Generated_Image_iq02udiq02udiq02.jpeg', import.meta.url).href,
  siphon: new URL('../Gemini_Generated_Image_3mrujb3mrujb3mru.jpeg', import.meta.url).href,
  'three-hairs': new URL('../Gemini_Generated_Image_u98pz7u98pz7u98p.jpeg', import.meta.url).href
};
export const limitedDrops = editions.map(item => ({
  ...item, weight:'100 г', category:'лимитированные',
  image: art[item.id] || new URL('../images/drop-' + ({sus:'sus-portrait', eclipse:'a4'})[item.id] + '.webp', import.meta.url).href
}));

const everyday = [
  ['cheese','Сырный хруст','Выдержанный сыр и тонкие золотистые ломтики.','#ffbd36',179],
  ['cream','Сметана и зелень','Нежная сметана, укроп и немного зелёного лука.','#a3e466',109],
  ['crab','Краб','Сладковатый вкус краба с морской солью.','#ff847d',139],
  ['tomato','Томат и паприка','Спелые томаты и дымная сладкая паприка.','#ff735e',149],
  ['salt','Морская соль','Тонкий картофельный ломтик и хрустящие кристаллы соли.','#7ddcff',99],
  ['bacon','Бекон и лук','Копчёный бекон и сладкий жареный лук.','#ffac66',199]
];
export const everydayChips = everyday.map(([id,name,description,color,price])=>({
  id,name,description,color,category:'классические',weight:'100 г',price,spiceLevel:0,
  image:new URL('../images/drop-'+id+'.webp', import.meta.url).href
}));
