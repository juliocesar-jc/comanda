import type { Banner, Category, Product, Store, StoreContent } from "@/domain/types";

/* Fictional demo stores. Photos were checked by eye; a dish without a matching photo stays "". */

type Opt = [id: string, name: string, priceCents?: number];
type Group = { id: string; name: string; min?: number; max?: number; options: Opt[] };
type Item = {
  id: string;
  cat: string;
  name: string;
  desc: string;
  price: number;
  promo?: number;
  img?: string;
  featured?: boolean;
  groups?: Group[];
};
type Meta = {
  slug: string;
  name: string;
  tagline: string;
  about: string;
  segment: string;
  cover: string;
  accent: string;
  background: string;
  ink: string;
  font: Store["theme"]["font"];
  radius: Store["theme"]["radius"];
  menuLayout: Store["theme"]["menuLayout"];
  phone: string;
  instagram: string;
  street: string;
  neighborhood: string;
  city: string;
  state: string;
  pixKey: string;
  pickupEta: number;
  hours: { open: string; close: string; off?: number[] };
  zones: [id: string, name: string, feeCents: number, minOrderCents: number, etaMinutes: number][];
};

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=75`;

const group = (g: Group) => ({
  id: g.id,
  name: g.name,
  min: g.min ?? 0,
  max: g.max ?? 1,
  options: g.options.map(([id, name, priceCents = 0]) => ({ id, name, priceCents, available: true })),
});

const week = (open: string, close: string, off: number[] = []) =>
  [0, 1, 2, 3, 4, 5, 6]
    .filter((d) => !off.includes(d))
    .map((weekday) => ({ weekday, open, close }));

const SECTIONS: Store["sections"] = [
  { kind: "banners", enabled: true, title: "" },
  { kind: "destaques", enabled: true, title: "Os mais pedidos" },
  { kind: "cardapio", enabled: true, title: "Cardápio" },
  { kind: "sobre", enabled: true, title: "Sobre a casa" },
  { kind: "horarios", enabled: true, title: "Horários" },
];

const PAYMENTS: Store["fulfillment"]["payments"] = ["pix", "dinheiro", "credito", "debito"];

const BURGER: Group[] = [
  {
    id: "ponto",
    name: "Ponto da carne",
    min: 1,
    max: 1,
    options: [
      ["ponto-mal", "Mal passado"],
      ["ponto-ao", "Ao ponto"],
      ["ponto-bem", "Bem passado"],
    ],
  },
  {
    id: "adicionais",
    name: "Adicionais",
    min: 0,
    max: 5,
    options: [
      ["adic-bacon", "Bacon extra", 400],
      ["adic-cheddar", "Cheddar extra", 300],
      ["adic-ovo", "Ovo", 250],
      ["adic-cebola", "Cebola caramelizada", 200],
      ["adic-jalapeno", "Jalapeños", 150],
    ],
  },
];

const PIZZA: Group[] = [
  {
    id: "tamanho",
    name: "Tamanho",
    min: 1,
    max: 1,
    options: [
      ["tam-media", "Média, 6 fatias"],
      ["tam-grande", "Grande, 8 fatias", 1500],
      ["tam-familia", "Família, 12 fatias", 3200],
    ],
  },
  {
    id: "borda",
    name: "Borda",
    min: 0,
    max: 1,
    options: [
      ["borda-catupiry", "Borda de catupiry", 800],
      ["borda-cheddar", "Borda de cheddar", 700],
    ],
  },
];

const COBERTURAS: Group = {
  id: "coberturas",
  name: "Coberturas",
  min: 0,
  max: 5,
  options: [
    ["cob-granola", "Granola"],
    ["cob-banana", "Banana"],
    ["cob-mel", "Mel", 300],
    ["cob-pacoca", "Paçoca", 300],
    ["cob-leite-condensado", "Leite condensado", 250],
  ],
};

const BOWL: Group[] = [
  {
    id: "base",
    name: "Base",
    min: 1,
    max: 1,
    options: [
      ["base-arroz", "Arroz integral"],
      ["base-folhas", "Folhas verdes"],
      ["base-quinoa", "Quinoa", 400],
    ],
  },
  {
    id: "coberturas",
    name: "Coberturas",
    min: 0,
    max: 5,
    options: [
      ["cob-granola", "Granola"],
      ["cob-mel", "Mel", 300],
      ["cob-coco", "Coco ralado"],
      ["cob-castanhas", "Castanhas", 500],
    ],
  },
];

const ACAI: Group[] = [
  {
    id: "base",
    name: "Base",
    min: 1,
    max: 1,
    options: [
      ["base-acai", "Açaí tradicional"],
      ["base-zero", "Açaí zero açúcar"],
      ["base-iogurte", "Iogurte natural"],
    ],
  },
  COBERTURAS,
];

function build(m: Meta, cats: [string, string][], items: Item[], banners: [string, string, string][]): StoreContent {
  const pre = m.slug;
  const categories: Category[] = cats.map(([id, name], i) => ({
    id: `${pre}-${id}`,
    name,
    position: i,
    visible: true,
  }));
  const products: Product[] = items.map((it, i) => ({
    id: `${pre}-${it.id}`,
    name: it.name,
    description: it.desc,
    priceCents: it.price,
    promoPriceCents: it.promo ?? null,
    imageUrl: it.img ? photo(it.img) : "",
    available: true,
    featured: it.featured ?? false,
    position: i,
    tags: [],
    optionGroups: (it.groups ?? []).map(group),
    categoryId: `${pre}-${it.cat}`,
  }));
  const bannerList: Banner[] = banners.map(([title, subtitle, img], i) => ({
    id: `${pre}-banner-${i + 1}`,
    title,
    subtitle,
    imageUrl: photo(img),
    position: i,
    active: true,
  }));
  const digits = m.phone.replace(/\D/g, "");
  const store: Store = {
    id: `demo-${pre}`,
    slug: pre,
    name: m.name,
    tagline: m.tagline,
    about: m.about,
    segment: m.segment,
    logoUrl: "",
    coverUrl: photo(m.cover),
    live: true,
    theme: {
      accent: m.accent,
      background: m.background,
      ink: m.ink,
      font: m.font,
      radius: m.radius,
      menuLayout: m.menuLayout,
    },
    contact: {
      phone: digits,
      whatsapp: digits,
      instagram: m.instagram,
      street: m.street,
      neighborhood: m.neighborhood,
      city: m.city,
      state: m.state,
    },
    hours: {
      timezone: "America/Sao_Paulo",
      paused: false,
      windows: week(m.hours.open, m.hours.close, m.hours.off),
    },
    fulfillment: {
      delivery: true,
      pickup: true,
      pickupEtaMinutes: m.pickupEta,
      dineIn: true,
      tables: 12,
      zones: m.zones.map(([id, name, feeCents, minOrderCents, etaMinutes]) => ({
        id,
        name,
        feeCents,
        minOrderCents,
        etaMinutes,
      })),
      payments: PAYMENTS,
      pixKey: m.pixKey,
    },
    sections: SECTIONS,
  };
  return { store, categories, products, banners: bannerList };
}

const brasa = build(
  {
    slug: "brasa-burger",
    name: "Brasa Burger",
    tagline: "Hambúrguer na chapa, do jeito que você gosta.",
    about:
      "Hamburgueria de bairro em Bauru. Carne moída na hora, pão macio feito na casa e molho da casa. Aberta 24 horas.",
    segment: "Hamburgueria",
    cover: "1568901346375-23c9450c58cd",
    accent: "#C8371B",
    background: "#FFF8EF",
    ink: "#24130C",
    font: "moderna",
    radius: "suave",
    menuLayout: "lista",
    phone: "14990000001",
    instagram: "@brasaburger.demo",
    street: "Rua Exemplo, 123",
    neighborhood: "Centro",
    city: "Bauru",
    state: "SP",
    pixKey: "14990000001",
    pickupEta: 20,
    hours: { open: "00:00", close: "00:00" },
    zones: [
      ["centro", "Centro", 400, 2000, 30],
      ["vila-falcao", "Vila Falcão", 600, 2500, 40],
      ["jardim-europa", "Jardim Europa", 700, 3000, 45],
      ["vila-universitaria", "Vila Universitária", 500, 2500, 35],
      ["jardim-estoril", "Jardim Estoril", 800, 3500, 50],
      ["higienopolis", "Higienópolis", 600, 3000, 40],
    ],
  },
  [
    ["hamb", "Hambúrgueres"],
    ["porc", "Porções"],
    ["beb", "Bebidas"],
    ["doc", "Sobremesas"],
  ],
  [
    { id: "classica", cat: "hamb", name: "Clássico da Brasa", desc: "Pão de gergelim, carne grelhada, queijo, alface, tomate e cebola. A receita de sempre.", price: 2990, promo: 2790, img: "1571091718767-18b5b1457add", groups: BURGER },
    { id: "duplo-cheddar", cat: "hamb", name: "Duplo Cheddar", desc: "Duas carnes smash, cheddar derretido, picles e molho da casa.", price: 3890, promo: 3490, img: "1568901346375-23c9450c58cd", featured: true, groups: BURGER },
    { id: "bacon-crocante", cat: "hamb", name: "Bacon Crocante", desc: "Carne, bacon bem crocante, cheddar, cebola roxa e molho defumado.", price: 3690, img: "1550317138-10000687a72b", groups: BURGER },
    { id: "smash-cheddar", cat: "hamb", name: "Smash Cheddar", desc: "Carne prensada na chapa, cheddar cremoso e picles em pão macio.", price: 3490, promo: 3190, img: "1607013251379-e6eecfffe234", groups: BURGER },
    { id: "brasa-especial", cat: "hamb", name: "Brasa Especial", desc: "Hambúrguer com queijo, tomate e alface, servido com batata frita na caixinha.", price: 4590, img: "1594212699903-ec8a3eca50f5", featured: true, groups: BURGER },
    { id: "duplo-bacon", cat: "hamb", name: "Duplo Bacon", desc: "Duas carnes, cheddar e cebola roxa caramelizada, com bacon por cima.", price: 4290, img: "1553979459-d2229ba7433b", groups: BURGER },
    { id: "classico-salada", cat: "hamb", name: "Clássico Salada", desc: "Alface, tomate, cebola, queijo e carne bem temperada. Leve sem perder o sabor.", price: 2790, img: "1586816001966-79b736744398", groups: BURGER },
    { id: "combo-batata", cat: "hamb", name: "Combo Batata", desc: "Hambúrguer da casa com uma porção de batata frita.", price: 4990, img: "1561758033-d89a9ad46330", groups: BURGER },
    { id: "costela", cat: "porc", name: "Costela Barbecue", desc: "Costela defumada com molho barbecue, tomate e picles. Serve duas pessoas.", price: 5490, img: "1544025162-d76694265947", featured: true },
    { id: "frango", cat: "porc", name: "Frango Empanado", desc: "Tiras de frango empanadas, com molho de mostarda e mel.", price: 2990 },
    { id: "batata", cat: "porc", name: "Batata com Parmesão", desc: "Batata crocante com parmesão ralado e salsinha.", price: 1890, img: "1573080496219-bb080dd4f877" },
    { id: "anel-cebola", cat: "porc", name: "Anéis de Cebola", desc: "Anéis de cebola empanados, servidos com molho defumado.", price: 1690 },
    { id: "refri", cat: "beb", name: "Refrigerante lata", desc: "Lata de 350 ml, gelada, à sua escolha.", price: 600 },
    { id: "limonada", cat: "beb", name: "Limonada suíça", desc: "Limão, leite condensado e gelo, batidos na hora.", price: 1290 },
    { id: "milk-shake", cat: "doc", name: "Milk-shake de Chocolate", desc: "Milk-shake de chocolate batido na hora, com chantili.", price: 1890, img: "1577805947697-89e18249d767", featured: true },
  ],
  [
    ["Abertos 24 horas", "Hambúrguer quente a qualquer hora.", "1553979459-d2229ba7433b"],
    ["Duplo Cheddar em promoção", "Duas carnes smash por um preço que cabe no bolso.", "1586190848861-99aa4a171e90"],
  ],
);

const forno = build(
  {
    slug: "forno-da-vila",
    name: "Forno da Vila",
    tagline: "Pizza de massa longa, do forno para a sua mesa.",
    about:
      "Pizzaria de bairro na Vila Madalena, em São Paulo. Massa fermentada por 48 horas, molhos caseiros e ingredientes frescos.",
    segment: "Pizzaria",
    cover: "1574071318508-1cdbab80d002",
    accent: "#1F6B45",
    background: "#F7F4EA",
    ink: "#1C2119",
    font: "classica",
    radius: "reto",
    menuLayout: "grade",
    phone: "11990000002",
    instagram: "@fornodavila.demo",
    street: "Rua Modelo, 450",
    neighborhood: "Vila Madalena",
    city: "São Paulo",
    state: "SP",
    pixKey: "11990000002",
    pickupEta: 25,
    hours: { open: "18:00", close: "23:30", off: [1] },
    zones: [
      ["pinheiros", "Pinheiros", 800, 4000, 50],
      ["vila-madalena", "Vila Madalena", 900, 4000, 55],
      ["perdizes", "Perdizes", 1000, 4500, 60],
      ["jardins", "Jardins", 1200, 5000, 60],
      ["itaim-bibi", "Itaim Bibi", 1100, 5000, 60],
      ["vila-mariana", "Vila Mariana", 900, 4000, 55],
    ],
  },
  [
    ["trad", "Pizzas tradicionais"],
    ["esp", "Pizzas especiais"],
    ["ent", "Entradas"],
    ["beb", "Bebidas"],
  ],
  [
    { id: "margherita", cat: "trad", name: "Margherita", desc: "Molho de tomate, mussarela de búfala, manjericão fresco e azeite.", price: 3890, img: "1574071318508-1cdbab80d002", featured: true, groups: PIZZA },
    { id: "pepperoni", cat: "trad", name: "Pepperoni", desc: "Mussarela e pepperoni fatiado, com toque picante e orégano.", price: 4290, img: "1628840042765-356cda07504e", featured: true, groups: PIZZA },
    { id: "portuguesa", cat: "trad", name: "Portuguesa", desc: "Presunto, ovo, cebola, azeitona e mussarela, como na casa da vó.", price: 4290, groups: PIZZA },
    { id: "quatro-queijos", cat: "trad", name: "Quatro Queijos", desc: "Mussarela, provolone, parmesão e gorgonzola em uma camada generosa.", price: 4590, groups: PIZZA },
    { id: "rucula-burrata", cat: "esp", name: "Rúcula com Burrata", desc: "Burrata cremosa, rúcula fresca e tomate sobre a massa ainda quente.", price: 5390, promo: 4990, img: "1593560708920-61dd98c46a4e", featured: true, groups: PIZZA },
    { id: "frango-abacaxi", cat: "esp", name: "Frango com Abacaxi", desc: "Frango desfiado, abacaxi, cebola roxa e molho barbecue.", price: 4790, promo: 4490, img: "1565299624946-b28f40a0ae38", featured: true, groups: PIZZA },
    { id: "tomate-cereja", cat: "esp", name: "Tomate-cereja e Alecrim", desc: "Mussarela, tomate-cereja assado e alecrim fresco.", price: 4290, img: "1513104890138-7c749659a591", groups: PIZZA },
    { id: "calabresa-cogumelos", cat: "esp", name: "Calabresa com Cogumelos", desc: "Calabresa fatiada, cogumelos salteados e cebola.", price: 4690, img: "1590947132387-155cc02f3212", groups: PIZZA },
    { id: "calabresa-azeitonas", cat: "esp", name: "Calabresa com Azeitonas", desc: "Calabresa, azeitonas pretas e cogumelos sobre molho de tomate.", price: 4790, img: "1604382354936-07c5d9983bd3", groups: PIZZA },
    { id: "homus", cat: "ent", name: "Homus com Pão Sírio", desc: "Homus cremoso, pão sírio crocante, tomate-cereja e salsinha.", price: 2490, promo: 2190, img: "1546039907-7fa05f864c02" },
    { id: "batata-parmesao", cat: "ent", name: "Batata com Parmesão", desc: "Batata frita crocante com parmesão e salsinha.", price: 2190, img: "1573080496219-bb080dd4f877" },
    { id: "batata-frita", cat: "ent", name: "Batata Frita", desc: "Batata frita crocante com sal de ervas, servida na cestinha.", price: 1790, img: "1576107232684-1279f390859f" },
    { id: "refri", cat: "beb", name: "Refrigerante lata", desc: "Lata de 350 ml, gelada, à sua escolha.", price: 600 },
    { id: "agua", cat: "beb", name: "Água mineral", desc: "Garrafa de 500 ml, sem gás ou com gás.", price: 400 },
  ],
  [
    ["Forno quente desde as 18h", "Massa de 48 horas, do forno para a mesa.", "1574071318508-1cdbab80d002"],
    ["Rúcula com burrata chegou", "Um clássico da casa, com ingredientes frescos.", "1628840042765-356cda07504e"],
  ],
);

const tigela = build(
  {
    slug: "tigela-clara",
    name: "Tigela Clara",
    tagline: "Bowls e açaí leves, montados na hora.",
    about:
      "Tigelas e açaí feitos com ingredientes frescos, em Florianópolis. Monte do seu jeito, sem pressa e sem excesso.",
    segment: "Bowls e açaí",
    cover: "1600335895229-6e75511892c8",
    accent: "#6B2FA0",
    background: "#FAF6FD",
    ink: "#21142E",
    font: "editorial",
    radius: "redondo",
    menuLayout: "destaque",
    phone: "48990000003",
    instagram: "@tigelaclara.demo",
    street: "Rua Fictícia, 80",
    neighborhood: "Trindade",
    city: "Florianópolis",
    state: "SC",
    pixKey: "48990000003",
    pickupEta: 20,
    hours: { open: "10:00", close: "21:00" },
    zones: [
      ["centro", "Centro", 700, 2500, 40],
      ["lagoa", "Lagoa da Conceição", 1000, 3000, 55],
      ["trindade", "Trindade", 600, 2000, 35],
      ["campeche", "Campeche", 1200, 4000, 60],
      ["joao-paulo", "João Paulo", 600, 2000, 40],
      ["itacorubi", "Itacorubi", 800, 3000, 45],
    ],
  },
  [
    ["bowls", "Bowls"],
    ["acai", "Açaí"],
    ["beb", "Bebidas"],
    ["doc", "Sobremesas"],
    ["comp", "Complementos"],
  ],
  [
    { id: "mediterraneo", cat: "bowls", name: "Bowl Mediterrâneo", desc: "Grão-de-bico, figo, pepino, tomate-cereja e iogurte com hortelã.", price: 2990, img: "1511690656952-34342bb7c2f2", featured: true, groups: BOWL },
    { id: "abacate-legumes", cat: "bowls", name: "Bowl de Abacate e Legumes", desc: "Legumes assados, abacate e folhas verdes com molho cítrico.", price: 3190, promo: 2890, img: "1543339308-43e59d6b73a6", groups: BOWL },
    { id: "oriental", cat: "bowls", name: "Bowl Oriental", desc: "Legumes frescos, ovo, cenoura, espinafre e pasta de pimenta.", price: 3290, img: "1590301157890-4810ed352733", groups: BOWL },
    { id: "aveia-vermelhas", cat: "bowls", name: "Bowl de Aveia com Frutas Vermelhas", desc: "Aveia, mirtilo, amora, morango e granola crocante.", price: 2790, promo: 2490, img: "1494390248081-4e521a5940db", groups: BOWL },
    { id: "verde", cat: "bowls", name: "Bowl Verde da Casa", desc: "Mix de folhas, legumes frescos e grão-de-bico tostado.", price: 2890, img: "1600335895229-6e75511892c8", featured: true, groups: BOWL },
    { id: "matinal", cat: "bowls", name: "Bowl Matinal", desc: "Frutas da estação, aveia, mel e castanhas.", price: 2690, img: "1610832958506-aa56368176cf", groups: BOWL },
    { id: "colorido", cat: "bowls", name: "Bowl Colorido", desc: "Repolho roxo, cenoura, milho, tomate e molho de iogurte.", price: 2790, img: "1600335895229-6e75511892c8", groups: BOWL },
    { id: "acai-300", cat: "acai", name: "Açaí 300 ml", desc: "Açaí cremoso na tigela pequena, com granola.", price: 1890, groups: ACAI },
    { id: "acai-500", cat: "acai", name: "Açaí 500 ml", desc: "Açaí com banana, granola e mel, na medida certa.", price: 2390, promo: 2190, featured: true, groups: ACAI },
    { id: "acai-morango", cat: "acai", name: "Açaí com Morango", desc: "Açaí cremoso com morangos frescos e granola.", price: 2490, groups: ACAI },
    { id: "acai-ninho", cat: "acai", name: "Açaí com Ninho", desc: "Açaí com leite em pó integral, granola e banana.", price: 2590, groups: ACAI },
    { id: "acai-tropical", cat: "acai", name: "Açaí Tropical", desc: "Açaí com manga, kiwi e granola.", price: 2690, groups: ACAI },
    { id: "vitamina-banana", cat: "beb", name: "Vitamina de Banana com Granola", desc: "Banana, leite e granola, batidos e servidos gelados.", price: 1590, img: "1505252585461-04db1eb84625", featured: true },
    { id: "vitamina-frutas", cat: "beb", name: "Vitamina de Frutas da Estação", desc: "Frutas da estação com leite e um toque de mel.", price: 1690, img: "1505252585461-04db1eb84625" },
    { id: "suco-manga", cat: "beb", name: "Suco de Manga com Limão", desc: "Manga madura com limão e gelo, sem açúcar extra.", price: 1290, img: "1546173159-315724a31696" },
    { id: "pudim-chia", cat: "doc", name: "Pudim de Chia com Leite de Coco", desc: "Pudim de chia cremoso, com leite de coco e calda leve de frutas.", price: 1390 },
    { id: "granola-extra", cat: "comp", name: "Granola Extra", desc: "Porção de 50 g de granola caseira, sem glúten.", price: 500 },
    { id: "mel", cat: "comp", name: "Mel Extra", desc: "Porção de 30 g de mel puro.", price: 300 },
  ],
  [
    ["Bowls frescos todo dia", "Monte do seu jeito, com ingredientes do dia.", "1494390248081-4e521a5940db"],
    ["Açaí na tigela, sem pressa", "Base, coberturas e uma colher de paciência.", "1511690656952-34342bb7c2f2"],
  ],
);

export const demoStores: StoreContent[] = [brasa, forno, tigela];
