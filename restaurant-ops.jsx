import { useState, useEffect, useCallback, useMemo } from "react";

const C = {
  bg:"#080b0f",surface:"#0f1318",card:"#141920",hover:"#1a2230",
  border:"#1c2535",borderBright:"#263348",
  accent:"#e8a247",accentDim:"#7a4e1a",accentGlow:"rgba(232,162,71,0.12)",
  green:"#3dba7e",greenDim:"#0f3022",greenGlow:"rgba(61,186,126,0.12)",
  red:"#e85454",redDim:"#3a1010",redGlow:"rgba(232,84,84,0.10)",
  blue:"#4a9eff",blueDim:"#0f2240",
  purple:"#a47eff",purpleDim:"#1e1240",
  orange:"#ff8c42",orangeDim:"#3d2210",orangeGlow:"rgba(255,140,66,0.10)",
  t1:"#f0f4f8",t2:"#8a9bb0",t3:"#4a5a6a",t4:"#2a3545",
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Mono:wght@300;400;500&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
  html,body{background:${C.bg};color:${C.t1};font-family:'Syne',sans-serif;overscroll-behavior:none;}
  ::-webkit-scrollbar{width:3px;height:3px}
  ::-webkit-scrollbar-thumb{background:${C.borderBright};border-radius:2px}
  .mono{font-family:'DM Mono',monospace;}
  input,select,textarea{font-family:'Syne',sans-serif;}
  input[type=range]{accent-color:${C.accent};}
  @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
  @keyframes slideRight{from{opacity:0;transform:translateX(-16px)}to{opacity:1;transform:translateX(0)}}
  @keyframes scaleIn{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
  @keyframes unlock{0%{transform:scale(1)}40%{transform:scale(1.06)}100%{transform:scale(1)}}
  .fu{animation:fadeUp .3s ease forwards}
  .si{animation:slideRight .25s ease forwards}
  .sc{animation:scaleIn .3s ease forwards}
  .pulse{animation:pulse 2s ease infinite}
`;

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const detectService = (s) => { const h=new Date().getHours(),ls=s?.lunchStart??10,le=s?.lunchEnd??15,ds=s?.dinnerStart??17; if(h>=ls&&h<le)return"Déjeuner"; if(h>=ds)return"Dîner"; return"Dîner"; };
const todayKey = () => ["dim","lun","mar","mer","jeu","ven","sam"][new Date().getDay()];
const timeNow = () => new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
const dateNow = () => new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"});
const uid = () => Math.random().toString(36).slice(2,10);

// ─── ROLE CONFIG ─────────────────────────────────────────────────────────────
const ROLE_CONFIG = {
  "Cuisinier":    {color:C.orange, icon:"👨‍🍳",profil:"cuisine", phases:["arrivee","hygiene","mep","service","cloture"],  phaseLabels:{arrivee:"Arrivée",hygiene:"Hygiène HACCP",mep:"Mise en place",service:"Service",cloture:"Clôture"}},
  "Chef de rang": {color:C.blue,   icon:"🍷",  profil:"salle",   phases:["arrivee","hygiene","salle","service","cloture"], phaseLabels:{arrivee:"Arrivée",hygiene:"Hygiène",salle:"Mise en place salle",service:"Service",cloture:"Clôture"}},
  "Barman":       {color:C.purple, icon:"🍸",  profil:"salle",   phases:["arrivee","hygiene","bar","service","cloture"],   phaseLabels:{arrivee:"Arrivée",hygiene:"Hygiène",bar:"Mise en place bar",service:"Service",cloture:"Clôture"}},
  "Plongeur":     {color:C.green,  icon:"🧽",  profil:"cuisine", phases:["arrivee","hygiene","plonge","service","cloture"],phaseLabels:{arrivee:"Arrivée",hygiene:"Hygiène",plonge:"Poste plonge",service:"Service",cloture:"Clôture"}},
  "Runner":       {color:C.accent, icon:"🏃",  profil:"salle",   phases:["arrivee","salle","service","cloture"],           phaseLabels:{arrivee:"Arrivée",salle:"Salle",service:"Service",cloture:"Clôture"}},
  "Manager":      {color:C.red,    icon:"📋",  profil:"both",    phases:["arrivee","briefing","controle","service","cloture"],phaseLabels:{arrivee:"Arrivée",briefing:"Briefing équipe",controle:"Contrôle global",service:"Service",cloture:"Clôture"}},
};

const ROLE_TASKS = {
  Cuisinier:{
    arrivee: [{id:"cu_a1",label:"Tenue réglementaire (veste, calot, tablier)",critical:true},{id:"cu_a2",label:"Lavage mains protocole 30 secondes",critical:true},{id:"cu_a3",label:"Lecture bons de commandes / réceptions",critical:false}],
    hygiene: [{id:"cu_h1",label:"Relevé T° frigo viandes",critical:true,haccp:true},{id:"cu_h2",label:"Relevé T° frigo laitiers",critical:true,haccp:true},{id:"cu_h3",label:"Relevé T° congélateur",critical:true,haccp:true},{id:"cu_h4",label:"Vérification DLC produits frais",critical:true,haccp:true},{id:"cu_h5",label:"Contrôle huile friteuse",critical:true,haccp:true},{id:"cu_h6",label:"Désinfection plans de travail",critical:true},{id:"cu_h7",label:"Étiquetage produits entamés",critical:true,haccp:true}],
    mep:[],
    service:[{id:"cu_s1",label:"Poste vérifié et opérationnel",critical:false},{id:"cu_s2",label:"Four à température",critical:true}],
    cloture:[{id:"cu_c1",label:"Dégraissage four, plaques, friteuse",critical:true},{id:"cu_c2",label:"Film alimentaire sur denrées ouvertes",critical:true},{id:"cu_c3",label:"Rangement frigos (crus en bas)",critical:true},{id:"cu_c4",label:"Nettoyage sol cuisine + désinfection",critical:true},{id:"cu_c5",label:"Coupure gaz vérifiée",critical:true},{id:"cu_c6",label:"Fiche HACCP signée",critical:true,haccp:true}],
  },
  "Chef de rang":{
    arrivee:[{id:"cr_a1",label:"Tenue vérifiée (uniforme propre)",critical:false},{id:"cr_a2",label:"Lecture des réservations",critical:true},{id:"cr_a3",label:"Allergènes du jour notés",critical:true}],
    hygiene:[{id:"cr_h1",label:"Lavage mains avant prise de poste",critical:true},{id:"cr_h2",label:"Désinfection surfaces salle",critical:true}],
    salle:[{id:"cr_s1",label:"Dressage tables",critical:true},{id:"cr_s2",label:"Couverts polis et en place",critical:true},{id:"cr_s3",label:"Verres polis sur tables",critical:true},{id:"cr_s4",label:"Condiments remplis",critical:false},{id:"cr_s5",label:"Menus à jour",critical:true},{id:"cr_s6",label:"Plan de salle vérifié",critical:true},{id:"cr_s7",label:"Toilettes clients approvisionnées",critical:false},{id:"cr_s8",label:"Vitres et façade propres",critical:false}],
    service:[{id:"cr_sv1",label:"Accueil clients en position",critical:true},{id:"cr_sv2",label:"Carnet commandes prêt",critical:false}],
    cloture:[{id:"cr_c1",label:"Débarrassage et nettoyage tables",critical:true},{id:"cr_c2",label:"Vaisselle rendue plonge",critical:false},{id:"cr_c3",label:"Ménage salle",critical:true},{id:"cr_c4",label:"Fenêtres fermées",critical:false}],
  },
  Barman:{
    arrivee:[{id:"ba_a1",label:"Tenue vérifiée",critical:false},{id:"ba_a2",label:"Inventaire rapide boissons",critical:true}],
    hygiene:[{id:"ba_h1",label:"Lavage mains",critical:true},{id:"ba_h2",label:"Nettoyage bar",critical:true},{id:"ba_h3",label:"Nettoyage machine expresso",critical:false}],
    bar:[{id:"ba_b1",label:"Frigo bar rempli",critical:true},{id:"ba_b2",label:"Glaces en place",critical:true},{id:"ba_b3",label:"Garnishes préparées",critical:false},{id:"ba_b4",label:"Sirops vérifiés",critical:false},{id:"ba_b5",label:"Caisse bar vérifiée",critical:true},{id:"ba_b6",label:"Carte cocktails affichée",critical:false}],
    service:[{id:"ba_sv1",label:"Poste opérationnel",critical:false}],
    cloture:[{id:"ba_c1",label:"Inventaire alcools fin service",critical:true},{id:"ba_c2",label:"Nettoyage bar + désinfection",critical:true},{id:"ba_c3",label:"Bouteilles rangées (film+étiquette)",critical:true},{id:"ba_c4",label:"Bac glace vidé et séché",critical:false},{id:"ba_c5",label:"Caisse bar fermée",critical:true}],
  },
  Plongeur:{
    arrivee:[{id:"pl_a1",label:"Tablier et gants",critical:false},{id:"pl_a2",label:"Eau chaude machine plonge",critical:true}],
    hygiene:[{id:"pl_h1",label:"Lavage mains",critical:true},{id:"pl_h2",label:"Dosage produit lessive",critical:true},{id:"pl_h3",label:"Filtres machine nettoyés",critical:true}],
    plonge:[{id:"pl_p1",label:"Zones tri déchets délimitées",critical:false},{id:"pl_p2",label:"Bacs de rinçage prêts",critical:true},{id:"pl_p3",label:"Stock produits vérifiés",critical:false},{id:"pl_p4",label:"Poubelles vidées",critical:true}],
    service:[{id:"pl_sv1",label:"Poste organisé",critical:false}],
    cloture:[{id:"pl_c1",label:"Vaisselle lavée et rangée",critical:true},{id:"pl_c2",label:"Machine plonge vidée et séchée",critical:true},{id:"pl_c3",label:"Sol plonge nettoyé",critical:true},{id:"pl_c4",label:"Poubelles sorties",critical:true},{id:"pl_c5",label:"Bac à graisses vérifié",critical:false}],
  },
  Runner:{
    arrivee:[{id:"ru_a1",label:"Tenue vérifiée",critical:false},{id:"ru_a2",label:"Consignes chef de rang lues",critical:true}],
    salle:[{id:"ru_s1",label:"Plan de salle connu",critical:true},{id:"ru_s2",label:"Pain et eau préparés",critical:false},{id:"ru_s3",label:"Présentoirs rechargés",critical:false}],
    service:[{id:"ru_sv1",label:"Poste prêt",critical:false}],
    cloture:[{id:"ru_c1",label:"Tables débarrassées",critical:false},{id:"ru_c2",label:"Vaisselle rendue plonge",critical:false}],
  },
  Manager:{
    arrivee:[{id:"mg_a1",label:"Réservations + événements lus",critical:true},{id:"mg_a2",label:"Présence équipe vérifiée",critical:true},{id:"mg_a3",label:"Caisse ouverte + fond vérifié",critical:true}],
    briefing:[{id:"mg_b1",label:"Plat du jour communiqué",critical:true},{id:"mg_b2",label:"Allergènes communiqués à la salle",critical:true},{id:"mg_b3",label:"Effectif confirmé",critical:true},{id:"mg_b4",label:"VIP / événements signalés",critical:false},{id:"mg_b5",label:"Consignes service données",critical:false}],
    controle:[{id:"mg_c1",label:"Mise en place salle OK",critical:true},{id:"mg_c2",label:"Mise en place cuisine OK",critical:true},{id:"mg_c3",label:"Mise en place bar OK",critical:false},{id:"mg_c4",label:"Températures HACCP signées",critical:true},{id:"mg_c5",label:"Extincteurs accessibles",critical:true}],
    service:[{id:"mg_sv1",label:"Ouverture et accueil lancé",critical:true}],
    cloture:[{id:"mg_cl1",label:"Rapport Z signé",critical:true},{id:"mg_cl2",label:"Feuille service remplie",critical:true},{id:"mg_cl3",label:"Gaz et électricité coupés",critical:true},{id:"mg_cl4",label:"Alarme activée",critical:true},{id:"mg_cl5",label:"Dernière ronde effectuée",critical:true}],
  },
};

// ─── INITIAL DATA ─────────────────────────────────────────────────────────────
// profil: "cuisine" | "salle" | "both"
// category: libre (Viande, Poisson, Légume, Sec, Laitier, Boisson, Consommable, Nettoyage, ...)
const INIT_PRODUCTS = [
  // CUISINE — aliments & matières premières
  {id:"p1", name:"Filet de bœuf",    unit:"kg",   current:3.5, minimum:4,   category:"Viande",    profil:"cuisine", urgent:false},
  {id:"p2", name:"Saumon frais",     unit:"kg",   current:1.2, minimum:2,   category:"Poisson",   profil:"cuisine", urgent:true},
  {id:"p3", name:"Foie gras",        unit:"kg",   current:0.8, minimum:1,   category:"Viande",    profil:"cuisine", urgent:false},
  {id:"p4", name:"Crème 35%",        unit:"L",    current:6,   minimum:3,   category:"Laitier",   profil:"cuisine", urgent:false},
  {id:"p5", name:"Beurre AOP",       unit:"kg",   current:2,   minimum:1.5, category:"Laitier",   profil:"cuisine", urgent:false},
  {id:"p6", name:"Œufs frais",       unit:"unité",current:36,  minimum:24,  category:"Laitier",   profil:"cuisine", urgent:false},
  {id:"p7", name:"Farine T55",       unit:"kg",   current:25,  minimum:10,  category:"Sec",       profil:"cuisine", urgent:false},
  {id:"p8", name:"Huile tournesol",  unit:"L",    current:8,   minimum:4,   category:"Sec",       profil:"cuisine", urgent:false},
  {id:"p9", name:"Pommes de terre",  unit:"kg",   current:15,  minimum:8,   category:"Légume",    profil:"cuisine", urgent:false},
  {id:"p10",name:"Tomates cerises",  unit:"kg",   current:1,   minimum:2,   category:"Légume",    profil:"cuisine", urgent:true},
  {id:"p11",name:"Chocolat 70%",     unit:"kg",   current:2,   minimum:1,   category:"Sec",       profil:"cuisine", urgent:false},
  {id:"p12",name:"Fond de veau",     unit:"L",    current:3,   minimum:2,   category:"Sec",       profil:"cuisine", urgent:false},
  // CUISINE — nettoyage cuisine
  {id:"p13",name:"Dégraissant cuisine",    unit:"L",  current:2,  minimum:1,  category:"Nettoyage", profil:"cuisine", urgent:false},
  {id:"p14",name:"Chlore désinfectant",   unit:"L",  current:1.5,minimum:1,  category:"Nettoyage", profil:"cuisine", urgent:false},
  {id:"p15",name:"Éponges cuisine",       unit:"unité",current:12,minimum:6, category:"Nettoyage", profil:"cuisine", urgent:false},
  {id:"p16",name:"Film alimentaire",      unit:"rouleau",current:3,minimum:2,category:"Nettoyage", profil:"cuisine", urgent:false},
  {id:"p17",name:"Gants latex (boîte)",   unit:"boîte",current:2,minimum:1, category:"Nettoyage", profil:"cuisine", urgent:false},
  {id:"p18",name:"Papier absorbant",      unit:"rouleau",current:4,minimum:2,category:"Nettoyage", profil:"cuisine", urgent:false},
  // SALLE — boissons
  {id:"p20",name:"Vin rouge AOC pichet",  unit:"L",      current:20, minimum:15, category:"Boisson", profil:"salle", urgent:false},
  {id:"p21",name:"Vin blanc Chablis",     unit:"bouteille",current:12,minimum:6, category:"Boisson", profil:"salle", urgent:false},
  {id:"p22",name:"Champagne (75cl)",      unit:"bouteille",current:6, minimum:3, category:"Boisson", profil:"salle", urgent:false},
  {id:"p23",name:"Eau gazeuse 75cl",      unit:"bouteille",current:24,minimum:12,category:"Boisson", profil:"salle", urgent:false},
  {id:"p24",name:"Eau plate 75cl",        unit:"bouteille",current:24,minimum:12,category:"Boisson", profil:"salle", urgent:false},
  {id:"p25",name:"Sodas assortis",        unit:"canette", current:36,minimum:18, category:"Boisson", profil:"salle", urgent:false},
  {id:"p26",name:"Jus de fruits (L)",     unit:"L",       current:4, minimum:2,  category:"Boisson", profil:"salle", urgent:false},
  // SALLE — consommables
  {id:"p30",name:"Serviettes tissu",      unit:"unité",   current:80,minimum:40,  category:"Consommable",profil:"salle", urgent:false},
  {id:"p31",name:"Serviettes papier bar", unit:"paquet",  current:5, minimum:3,   category:"Consommable",profil:"salle", urgent:false},
  {id:"p32",name:"Piques à cocktail",     unit:"boîte",   current:3, minimum:1,   category:"Consommable",profil:"salle", urgent:false},
  {id:"p33",name:"Dessous de verre",      unit:"unité",   current:50,minimum:20,  category:"Consommable",profil:"salle", urgent:false},
  {id:"p34",name:"Pailles (boîte)",       unit:"boîte",   current:2, minimum:1,   category:"Consommable",profil:"salle", urgent:false},
  {id:"p35",name:"Mouchoirs clients WC",  unit:"boîte",   current:4, minimum:2,   category:"Consommable",profil:"salle", urgent:false},
  {id:"p36",name:"Savon mains WC",        unit:"flacon",  current:3, minimum:2,   category:"Consommable",profil:"salle", urgent:false},
  {id:"p37",name:"PH WC (rouleau)",       unit:"rouleau", current:12,minimum:6,   category:"Consommable",profil:"salle", urgent:false},
  // SALLE — nettoyage salle
  {id:"p40",name:"Spray nettoyant tables",unit:"flacon",  current:3, minimum:2,  category:"Nettoyage",profil:"salle", urgent:false},
  {id:"p41",name:"Lavettes salle",        unit:"unité",   current:8, minimum:4,  category:"Nettoyage",profil:"salle", urgent:false},
  {id:"p42",name:"Produit sol",           unit:"L",       current:2, minimum:1,  category:"Nettoyage",profil:"salle", urgent:false},
  {id:"p43",name:"Produit vitres",        unit:"flacon",  current:2, minimum:1,  category:"Nettoyage",profil:"salle", urgent:false},
  {id:"p44",name:"Sacs poubelle 50L",     unit:"rouleau", current:3, minimum:2,  category:"Nettoyage",profil:"salle", urgent:false},
];

const INIT = {
  settings:{restaurantName:"L'Embouchure",lunchStart:10,lunchEnd:15,dinnerStart:17,dinnerEnd:24,coversByDay:{lun:40,mar:55,mer:65,jeu:70,ven:95,sam:120,dim:80}},
  staff:[
    {id:1,name:"Karim Benali",  role:"Cuisinier",   pin:"1111",active:true,avatar:"KB"},
    {id:2,name:"Marie Leblanc", role:"Chef de rang",pin:"2222",active:true,avatar:"ML"},
    {id:3,name:"Sofia Greco",   role:"Barman",      pin:"3333",active:true,avatar:"SG"},
    {id:4,name:"Thomas Petit",  role:"Plongeur",    pin:"4444",active:true,avatar:"TP"},
    {id:5,name:"Amara Diallo",  role:"Manager",     pin:"5555",active:true,avatar:"AD"},
    {id:6,name:"Lucas Martin",  role:"Runner",      pin:"6666",active:true,avatar:"LM"},
  ],
  dishes:[
    {id:"d1",name:"Tartare de bœuf",category:"Entrée",service:["Déjeuner","Dîner"],portionRatio:0.35,components:[{id:"dc1",label:"Filet de bœuf haché",unit:"g",perCover:200,prepNote:"Hacher minute, +2°C"},{id:"dc2",label:"Condiments tartare",unit:"g",perCover:30,prepNote:"Brunoise, filmer"},{id:"dc3",label:"Pain toasté",unit:"tr",perCover:2,prepNote:"Trancher, filmer"}]},
    {id:"d2",name:"Saumon mi-cuit",category:"Entrée",service:["Déjeuner","Dîner"],portionRatio:0.28,components:[{id:"dc4",label:"Pavé de saumon",unit:"g",perCover:120,prepNote:"Portions, assaisonner"},{id:"dc5",label:"Crème citron-aneth",unit:"cl",perCover:5,prepNote:"Monter veille, +4°C"}]},
    {id:"d3",name:"Filet rossini",category:"Plat",service:["Dîner"],portionRatio:0.25,components:[{id:"dc6",label:"Filet de bœuf",unit:"g",perCover:220,prepNote:"Sortir 30min avant"},{id:"dc7",label:"Foie gras tranché",unit:"g",perCover:60,prepNote:"1cm, froid"},{id:"dc8",label:"Sauce Périgueux",unit:"cl",perCover:8,prepNote:"Tenir chaud"}]},
    {id:"d4",name:"Sole meunière",category:"Plat",service:["Déjeuner","Dîner"],portionRatio:0.30,components:[{id:"dc9",label:"Sole entière",unit:"g",perCover:400,prepNote:"Lever ou entière"},{id:"dc10",label:"Beurre clarifié",unit:"g",perCover:30,prepNote:"Clarifier matin"},{id:"dc11",label:"Pommes vapeur",unit:"g",perCover:150,prepNote:"Éplucher, tourner"}]},
    {id:"d5",name:"Fondant chocolat",category:"Dessert",service:["Déjeuner","Dîner"],portionRatio:0.40,components:[{id:"dc12",label:"Appareil fondant",unit:"unité",perCover:1,prepNote:"Couler veille, surgeler"},{id:"dc13",label:"Crème anglaise",unit:"cl",perCover:6,prepNote:"+4°C matin"}]},
  ],
  products: INIT_PRODUCTS,
  losses: [],      // {id, date, productId, qty, reason, role, urgent}
  incidents: [],
  dailyState: {},
};

const load = () => { try { const s=sessionStorage.getItem("emb_v5"); if(s){const d=JSON.parse(s);return{...INIT,...d,products:d.products||INIT_PRODUCTS};} } catch{} return INIT; };
const persist = d => { try { sessionStorage.setItem("emb_v5",JSON.stringify(d)); } catch{} };

async function askClaude(prompt, sys) {
  const r = await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,system:sys||"Tu es l'assistant opérationnel de L'Embouchure, restaurant gastronomique. Réponds en français, concis et pratique.",messages:[{role:"user",content:prompt}]})});
  const d = await r.json();
  return d.content?.map(b=>b.text||"").join("")||"Erreur.";
}

// ─── PROFIL HELPERS ───────────────────────────────────────────────────────────
const getProfilForRole = role => ROLE_CONFIG[role]?.profil || "salle";
const getProductsForRole = (products, role) => {
  const p = getProfilForRole(role);
  if (p === "both") return products;
  return products.filter(pr => pr.profil === p || pr.profil === "both");
};

// ─── UI ATOMS ─────────────────────────────────────────────────────────────────
const Pill = ({color,children,small})=>(
  <span style={{background:`${color}20`,color,border:`1px solid ${color}40`,padding:small?"1px 6px":"2px 9px",borderRadius:20,fontSize:small?10:11,fontWeight:700,fontFamily:"'DM Mono',monospace",whiteSpace:"nowrap"}}>{children}</span>
);
const Btn = ({onClick,children,variant="primary",small,disabled,full,color,icon})=>{
  const bg=variant==="primary"?(color||C.accent):variant==="ghost"?"transparent":variant==="danger"?C.redDim:C.card;
  const fg=variant==="primary"?(color?"#fff":"#0a0c0f"):variant==="danger"?C.red:C.t1;
  const br=variant==="ghost"?`1px solid ${C.border}`:variant==="danger"?`1px solid ${C.red}30`:"none";
  return <button onClick={onClick} disabled={disabled} style={{background:bg,color:fg,border:br,padding:small?"7px 13px":"11px 20px",borderRadius:10,fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:small?12:14,cursor:disabled?"not-allowed":"pointer",opacity:disabled?.5:1,width:full?"100%":"auto",transition:"all .15s",display:"inline-flex",alignItems:"center",gap:6,flexShrink:0}}>{icon&&<span style={{fontSize:15}}>{icon}</span>}{children}</button>;
};
const Card = ({children,style,onClick,glow,color})=>(
  <div onClick={onClick} style={{background:C.card,border:`1px solid ${glow?(color||C.accent)+"50":C.border}`,borderRadius:14,padding:16,boxShadow:glow?`0 0 16px ${(color||C.accent)}12`:"none",transition:"all .2s",cursor:onClick?"pointer":"default",...style}}>{children}</div>
);
const HBar = ({value,max,color})=>(
  <div style={{background:C.border,borderRadius:4,height:5,overflow:"hidden"}}>
    <div style={{width:`${max>0?Math.min(100,(value/max)*100):0}%`,height:"100%",background:color||C.accent,borderRadius:4,transition:"width .4s ease"}}/>
  </div>
);
const Ring = ({value,max,size=52,stroke=5,color})=>{
  const r=(size-stroke*2)/2,circ=2*Math.PI*r,pct=max>0?Math.min(1,value/max):0;
  return <svg width={size} height={size} style={{flexShrink:0}}><circle cx={size/2} cy={size/2} r={r} fill="none" stroke={C.border} strokeWidth={stroke}/><circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color||C.accent} strokeWidth={stroke} strokeDasharray={circ} strokeDashoffset={circ*(1-pct)} strokeLinecap="round" transform={`rotate(-90 ${size/2} ${size/2})`} style={{transition:"stroke-dashoffset .4s ease"}}/><text x={size/2} y={size/2+5} textAnchor="middle" fill={pct>=1?C.green:C.t1} fontSize={12} fontWeight={800} fontFamily="'DM Mono',monospace">{Math.round(pct*100)}%</text></svg>;
};
const FInput = ({label,value,onChange,type,placeholder,small})=>(
  <div style={{marginBottom:small?0:10}}>
    {label&&<div style={{fontSize:10,color:C.t3,marginBottom:3,fontWeight:700,textTransform:"uppercase",letterSpacing:1}}>{label}</div>}
    <input type={type||"text"} value={value} placeholder={placeholder||""} onChange={e=>onChange(e.target.value)}
      style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:"9px 11px",color:C.t1,fontSize:small?12:13,outline:"none"}}/>
  </div>
);
const Toggle = ({checked,onChange,label,color})=>(
  <div onClick={onChange} style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",userSelect:"none"}}>
    <div style={{width:34,height:20,borderRadius:10,background:checked?(color||C.green):C.border,position:"relative",transition:"background .2s",flexShrink:0}}>
      <div style={{position:"absolute",top:3,left:checked?16:3,width:14,height:14,borderRadius:"50%",background:"#fff",transition:"left .2s"}}/>
    </div>
    {label&&<span style={{fontSize:12,color:C.t2,fontWeight:600}}>{label}</span>}
  </div>
);

// ═══════════════════════════════════════════════════════════════════
// STOCK PANEL — vue filtrée par profil
// ═══════════════════════════════════════════════════════════════════
const StockPanel = ({products,setData,role,isAdmin})=>{
  const myProducts = getProductsForRole(products, role);
  const [catFilter,setCatFilter] = useState("Tous");
  const cats = ["Tous",...new Set(myProducts.map(p=>p.category))];
  const filtered = catFilter==="Tous" ? myProducts : myProducts.filter(p=>p.category===catFilter);
  const alertCount = myProducts.filter(p=>p.current<p.minimum).length;

  const updateQty = (id, delta) => setData(prev=>({...prev,products:prev.products.map(p=>p.id===id?{...p,current:Math.max(0,+(p.current+delta).toFixed(2))}:p)}));
  const setQty = (id, v) => setData(prev=>({...prev,products:prev.products.map(p=>p.id===id?{...p,current:parseFloat(v)||0}:p)}));
  const toggleUrgent = id => setData(prev=>({...prev,products:prev.products.map(p=>p.id===id?{...p,urgent:!p.urgent}:p)}));

  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <div>
          <div style={{fontSize:18,fontWeight:800}}>📦 Stocks</div>
          <div style={{fontSize:12,color:alertCount>0?C.red:C.t3}}>{alertCount} alerte(s) · {myProducts.length} produits</div>
        </div>
      </div>
      {/* Cat filter */}
      <div style={{display:"flex",gap:4,overflowX:"auto",marginBottom:14,paddingBottom:4,scrollbarWidth:"none"}}>
        {cats.map(cat=>(
          <button key={cat} onClick={()=>setCatFilter(cat)} style={{
            padding:"6px 12px",borderRadius:20,flexShrink:0,
            border:`1px solid ${catFilter===cat?C.accent:C.border}`,
            background:catFilter===cat?C.accentGlow:"transparent",
            color:catFilter===cat?C.accent:C.t3,
            cursor:"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11,
          }}>{cat}</button>
        ))}
      </div>
      {filtered.map(p=>{
        const alert = p.current < p.minimum;
        const pct = Math.min(1, p.current/(p.minimum||1));
        const barColor = alert ? C.red : pct>1.5 ? C.green : C.accent;
        return (
          <Card key={p.id} style={{marginBottom:8,padding:"12px 14px"}} glow={p.urgent||alert} color={p.urgent?C.red:C.accent}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
              <div style={{flex:1}}>
                <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>
                  <span style={{fontWeight:800,fontSize:14}}>{p.name}</span>
                  {alert&&<Pill color={C.red} small>ALERTE</Pill>}
                  {p.urgent&&<Pill color={C.red} small>🚨 URGENT</Pill>}
                </div>
                <div style={{fontSize:11,color:C.t3,marginTop:2}}>{p.category}</div>
              </div>
              <div style={{textAlign:"right",flexShrink:0}}>
                <div className="mono" style={{fontSize:16,fontWeight:800,color:alert?C.red:C.t1}}>{p.current}</div>
                <div className="mono" style={{fontSize:10,color:C.t3}}>{p.unit} / min {p.minimum}</div>
              </div>
            </div>
            <HBar value={p.current} max={p.minimum*2} color={barColor}/>
            <div style={{display:"flex",gap:6,marginTop:10,alignItems:"center"}}>
              {[-1,-0.5,0.5,1,5].map(d=>(
                <button key={d} onClick={()=>updateQty(p.id,d)} style={{padding:"5px 9px",borderRadius:7,border:`1px solid ${C.border}`,background:"transparent",color:d<0?C.red:C.green,cursor:"pointer",fontSize:12,fontWeight:700,fontFamily:"'DM Mono',monospace"}}>
                  {d>0?"+":""}{d}
                </button>
              ))}
              <div style={{flex:1}}/>
              <Toggle checked={!!p.urgent} onChange={()=>toggleUrgent(p.id)} label="Urgent" color={C.red}/>
            </div>
          </Card>
        );
      })}
      {filtered.length===0&&<div style={{textAlign:"center",padding:30,color:C.t3,fontSize:13}}>Aucun produit dans cette catégorie</div>}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
// INVENTAIRE PANEL — saisie des quantités réelles
// ═══════════════════════════════════════════════════════════════════
const InventairePanel = ({products,setData,role})=>{
  const myProducts = getProductsForRole(products, role);
  const [values, setValues] = useState(()=>Object.fromEntries(myProducts.map(p=>[p.id, p.current])));
  const [catFilter,setCatFilter] = useState("Tous");
  const [saved,setSaved] = useState(false);
  const cats = ["Tous",...new Set(myProducts.map(p=>p.category))];
  const filtered = catFilter==="Tous" ? myProducts : myProducts.filter(p=>p.category===catFilter);

  const totalBelow = myProducts.filter(p=>(values[p.id]??p.current)<p.minimum).length;

  const saveInventaire = () => {
    setData(prev=>({...prev,products:prev.products.map(p=>values[p.id]!==undefined?{...p,current:parseFloat(values[p.id])||0}:p)}));
    setSaved(true);
    setTimeout(()=>setSaved(false),2500);
  };

  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <div>
          <div style={{fontSize:18,fontWeight:800}}>📋 Inventaire</div>
          <div style={{fontSize:12,color:totalBelow>0?C.red:C.t3}}>{totalBelow} sous seuil → liste de courses</div>
        </div>
        <Btn onClick={saveInventaire} color={C.green} icon="💾" small>{saved?"Sauvegardé ✓":"Valider"}</Btn>
      </div>

      {saved&&(
        <div className="fu" style={{padding:"10px 14px",background:C.greenGlow,border:`1px solid ${C.green}44`,borderRadius:10,marginBottom:12,fontSize:13,color:C.green,fontWeight:700}}>
          ✅ Inventaire sauvegardé. Les produits sous seuil ont été ajoutés à la liste de courses.
        </div>
      )}

      <div style={{display:"flex",gap:4,overflowX:"auto",marginBottom:14,paddingBottom:4,scrollbarWidth:"none"}}>
        {cats.map(cat=>(
          <button key={cat} onClick={()=>setCatFilter(cat)} style={{padding:"6px 12px",borderRadius:20,flexShrink:0,border:`1px solid ${catFilter===cat?C.accent:C.border}`,background:catFilter===cat?C.accentGlow:"transparent",color:catFilter===cat?C.accent:C.t3,cursor:"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11}}>{cat}</button>
        ))}
      </div>

      {filtered.map(p=>{
        const val = values[p.id] ?? p.current;
        const below = parseFloat(val) < p.minimum;
        return (
          <Card key={p.id} style={{marginBottom:8,padding:"12px 14px"}} glow={below} color={C.red}>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <div style={{flex:1}}>
                <div style={{display:"flex",alignItems:"center",gap:6}}>
                  <span style={{fontWeight:700,fontSize:13}}>{p.name}</span>
                  {below&&<Pill color={C.red} small>↓ SEUIL</Pill>}
                  {p.urgent&&<Pill color={C.red} small>URGENT</Pill>}
                </div>
                <div style={{fontSize:11,color:C.t3,marginTop:2}}>
                  {p.category} · seuil min : <span className="mono" style={{color:below?C.red:C.t2}}>{p.minimum} {p.unit}</span>
                </div>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <button onClick={()=>setValues(v=>({...v,[p.id]:Math.max(0,(parseFloat(v[p.id])||0)-1)}))} style={{width:30,height:30,borderRadius:8,border:`1px solid ${C.border}`,background:"transparent",color:C.red,cursor:"pointer",fontSize:16,fontWeight:700}}>−</button>
                <input
                  type="number" value={val}
                  onChange={e=>setValues(v=>({...v,[p.id]:e.target.value}))}
                  style={{width:64,textAlign:"center",background:below?C.redDim:C.bg,border:`1px solid ${below?C.red:C.border}`,borderRadius:8,padding:"7px 4px",color:below?C.red:C.t1,fontFamily:"'DM Mono',monospace",fontSize:14,fontWeight:700,outline:"none"}}
                />
                <button onClick={()=>setValues(v=>({...v,[p.id]:(parseFloat(v[p.id])||0)+1}))} style={{width:30,height:30,borderRadius:8,border:`1px solid ${C.border}`,background:"transparent",color:C.green,cursor:"pointer",fontSize:16,fontWeight:700}}>+</button>
                <span className="mono" style={{fontSize:11,color:C.t3,width:20}}>{p.unit}</span>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
// PERTES & RUPTURES PANEL
// ═══════════════════════════════════════════════════════════════════
const PertesPanel = ({products,losses,setData,role,user})=>{
  const myProducts = getProductsForRole(products, role);
  const [selProduct,setSelProduct] = useState("");
  const [qty,setQty] = useState("");
  const [reason,setReason] = useState("Perte");
  const [note,setNote] = useState("");
  const [urgent,setUrgent] = useState(false);
  const [saved,setSaved] = useState(false);
  const myLosses = losses.filter(l=>l.role===role||l.role==="both").slice(0,30);

  const declare = () => {
    if (!selProduct||!qty) return;
    const p = products.find(x=>x.id===selProduct);
    const loss = {id:uid(),date:new Date().toISOString(),productId:selProduct,productName:p?.name||"?",qty:parseFloat(qty)||0,unit:p?.unit||"",reason,note,role,userName:user?.name||"",urgent};
    // update stock
    setData(prev=>({
      ...prev,
      losses:[loss,...prev.losses],
      products:prev.products.map(p2=>p2.id===selProduct?{...p2,current:Math.max(0,p2.current-(parseFloat(qty)||0))}:p2),
    }));
    setSelProduct(""); setQty(""); setNote(""); setUrgent(false); setSaved(true);
    setTimeout(()=>setSaved(false),2000);
  };

  const resolveBreakage = id => setData(prev=>({...prev,losses:prev.losses.map(l=>l.id===id?{...l,resolved:true}:l)}));

  const reasons = ["Perte","Rupture de stock","DLC dépassée","Casse / bris","Vol / disparition","Surcommande","Autre"];
  const reasonColor = r => r==="Rupture de stock"?C.red:r==="DLC dépassée"?C.orange:r==="Casse / bris"?C.purple:C.accent;

  return (
    <div>
      <div style={{fontSize:18,fontWeight:800,marginBottom:4}}>🗑️ Pertes & Ruptures</div>
      <div style={{fontSize:12,color:C.t3,marginBottom:14}}>{myLosses.filter(l=>!l.resolved).length} déclaration(s) active(s)</div>

      {/* Form */}
      <Card style={{marginBottom:16}}>
        <div style={{fontSize:13,fontWeight:700,color:C.accent,marginBottom:12}}>Nouvelle déclaration</div>
        <div style={{marginBottom:10}}>
          <div style={{fontSize:10,color:C.t3,marginBottom:4,fontWeight:700,textTransform:"uppercase",letterSpacing:1}}>Produit</div>
          <select value={selProduct} onChange={e=>setSelProduct(e.target.value)}
            style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:"9px 11px",color:selProduct?C.t1:C.t3,fontSize:13,outline:"none"}}>
            <option value="">— Sélectionner un produit —</option>
            {myProducts.map(p=><option key={p.id} value={p.id}>{p.name} ({p.current} {p.unit})</option>)}
          </select>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:10}}>
          <FInput label="Quantité" value={qty} onChange={setQty} type="number" placeholder="Ex: 2"/>
          <div>
            <div style={{fontSize:10,color:C.t3,marginBottom:4,fontWeight:700,textTransform:"uppercase",letterSpacing:1}}>Motif</div>
            <select value={reason} onChange={e=>setReason(e.target.value)}
              style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:"9px 11px",color:C.t1,fontSize:13,outline:"none"}}>
              {reasons.map(r=><option key={r}>{r}</option>)}
            </select>
          </div>
        </div>
        <FInput label="Note (optionnel)" value={note} onChange={setNote} placeholder="Ex: frigo tombé en panne…"/>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
          <Toggle checked={urgent} onChange={()=>setUrgent(!urgent)} label="Marquer comme urgent" color={C.red}/>
        </div>
        <Btn onClick={declare} full disabled={!selProduct||!qty} color={reason==="Rupture de stock"?C.red:undefined} icon={reason==="Rupture de stock"?"🚨":"📝"}>
          Déclarer {reason.toLowerCase()}
        </Btn>
        {saved&&<div style={{marginTop:8,fontSize:12,color:C.green,fontWeight:700,textAlign:"center"}}>✅ Déclaré — stock mis à jour</div>}
      </Card>

      {/* History */}
      <div style={{fontSize:11,fontWeight:700,color:C.t4,textTransform:"uppercase",letterSpacing:2,marginBottom:10}}>Historique</div>
      {myLosses.length===0&&<div style={{textAlign:"center",padding:24,color:C.t3,fontSize:13}}>Aucune déclaration</div>}
      {myLosses.map(l=>(
        <Card key={l.id} style={{marginBottom:8,opacity:l.resolved?.5:1}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div style={{flex:1}}>
              <div style={{display:"flex",gap:5,alignItems:"center",flexWrap:"wrap"}}>
                <span style={{fontWeight:700,fontSize:13}}>{l.productName}</span>
                <Pill color={reasonColor(l.reason)} small>{l.reason}</Pill>
                {l.urgent&&<Pill color={C.red} small>🚨</Pill>}
              </div>
              <div className="mono" style={{fontSize:12,color:C.red,marginTop:3}}>−{l.qty} {l.unit}</div>
              {l.note&&<div style={{fontSize:11,color:C.t3,marginTop:2,fontStyle:"italic"}}>{l.note}</div>}
              <div style={{fontSize:10,color:C.t4,marginTop:3}}>{l.userName} · {new Date(l.date).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}</div>
            </div>
            {!l.resolved&&<Btn onClick={()=>resolveBreakage(l.id)} small variant="ghost" icon="✓">Résolu</Btn>}
          </div>
        </Card>
      ))}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
// LISTE DE COURSES — agrégation automatique
// ═══════════════════════════════════════════════════════════════════
const ListeCoursesPanel = ({products,losses,setData,role,isAdmin})=>{
  const myProducts = getProductsForRole(products, role);
  const [aiLoad,setAiLoad] = useState(false);
  const [aiMsg,setAiMsg] = useState("");
  const [checked,setChecked] = useState({});

  // Items sous seuil (inventaire)
  const belowMin = myProducts.filter(p=>p.current<p.minimum).map(p=>({
    id:`inv_${p.id}`, productId:p.id, name:p.name, unit:p.unit, category:p.category,
    needed:+(p.minimum-p.current+p.minimum*0.2).toFixed(2), // commander le manquant + 20% buffer
    source:"Inventaire", urgent:p.urgent||false,
    color: p.urgent?C.red:C.orange,
  }));

  // Ruptures déclarées non résolues
  const ruptures = losses.filter(l=>l.reason==="Rupture de stock"&&!l.resolved&&(l.role===role||l.role==="both")).map(l=>({
    id:`rup_${l.id}`, productId:l.productId, name:l.productName, unit:l.unit, category:"",
    needed:l.qty, source:"Rupture déclarée", urgent:l.urgent||true,
    color:C.red,
  }));

  // Merge & déduplique
  const allItems = [...ruptures,...belowMin.filter(b=>!ruptures.some(r=>r.productId===b.productId))];
  const urgentCount = allItems.filter(i=>i.urgent).length;

  const getAIOrder = async () => {
    setAiLoad(true);
    const res = await askClaude(
      `Liste de courses restaurant L'Embouchure:\n${allItems.map(i=>`${i.name}: besoin ~${i.needed}${i.unit} (${i.source}${i.urgent?" - URGENT":""})`).join("\n")}\n\nGénère un bon de commande optimisé avec les quantités arrondies, regroupées par fournisseur type, et conseils de commande.`,
      "Tu es chef cuisine expert en gestion des approvisionnements. Réponds en français, format pratique."
    );
    setAiMsg(res);
    setAiLoad(false);
  };

  const markOrdered = id => setChecked(prev=>({...prev,[id]:!prev[id]}));

  const markProductOrdered = productId => {
    setData(prev=>({
      ...prev,
      products:prev.products.map(p=>p.id===productId?{...p,current:p.minimum*1.3}:p),
      losses:prev.losses.map(l=>l.productId===productId?{...l,resolved:true}:l),
    }));
  };

  const cats = [...new Set(allItems.map(i=>i.category||"Ruptures"))];

  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <div>
          <div style={{fontSize:18,fontWeight:800}}>🛒 Liste de courses</div>
          <div style={{fontSize:12,color:C.t3}}>{allItems.length} produit(s) · {urgentCount} urgent(s)</div>
        </div>
        <Btn onClick={getAIOrder} small variant="ghost" disabled={aiLoad} icon="🤖">Bon commande IA</Btn>
      </div>

      {allItems.length===0&&(
        <Card style={{textAlign:"center",padding:30}}>
          <div style={{fontSize:32,marginBottom:8}}>✅</div>
          <div style={{fontWeight:700,color:C.green}}>Tout est approvisionné !</div>
          <div style={{fontSize:12,color:C.t3,marginTop:4}}>Aucun produit sous seuil ni rupture déclarée</div>
        </Card>
      )}

      {aiMsg&&(
        <Card style={{marginBottom:14,background:`${C.blue}0d`,borderColor:`${C.blue}30`}}>
          <div style={{fontSize:11,fontWeight:700,color:C.blue,marginBottom:6}}>🤖 Bon de commande IA</div>
          <div style={{fontSize:12,color:C.t1,lineHeight:1.7,whiteSpace:"pre-wrap"}}>{aiMsg}</div>
          <button onClick={()=>setAiMsg("")} style={{marginTop:6,background:"none",border:"none",color:C.t3,cursor:"pointer",fontSize:11}}>Fermer</button>
        </Card>
      )}

      {/* Urgent first */}
      {allItems.filter(i=>i.urgent).length>0&&(
        <div style={{marginBottom:18}}>
          <div style={{fontSize:11,fontWeight:700,color:C.red,textTransform:"uppercase",letterSpacing:2,marginBottom:8,display:"flex",alignItems:"center",gap:6}}>
            <span>🚨</span> URGENTS
          </div>
          {allItems.filter(i=>i.urgent).map(item=><CourseItem key={item.id} item={item} checked={!!checked[item.id]} onCheck={()=>markOrdered(item.id)} onOrdered={()=>markProductOrdered(item.productId)}/>)}
        </div>
      )}

      {/* By category */}
      {cats.map(cat=>{
        const catItems = allItems.filter(i=>(i.category||"Ruptures")===cat&&!i.urgent);
        if (!catItems.length) return null;
        return (
          <div key={cat} style={{marginBottom:18}}>
            <div style={{fontSize:11,fontWeight:700,color:C.t4,textTransform:"uppercase",letterSpacing:2,marginBottom:8}}>{cat}</div>
            {catItems.map(item=><CourseItem key={item.id} item={item} checked={!!checked[item.id]} onCheck={()=>markOrdered(item.id)} onOrdered={()=>markProductOrdered(item.productId)}/>)}
          </div>
        );
      })}
    </div>
  );
};

const CourseItem = ({item,checked,onCheck,onOrdered})=>(
  <Card style={{marginBottom:7,padding:"10px 14px",opacity:checked?.6:1}}>
    <div style={{display:"flex",alignItems:"center",gap:10}}>
      <div onClick={onCheck} style={{width:20,height:20,borderRadius:5,flexShrink:0,border:`2px solid ${checked?C.green:C.borderBright}`,background:checked?C.green:"transparent",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",transition:"all .2s"}}>
        {checked&&<span style={{color:"#080e0c",fontSize:10,fontWeight:900}}>✓</span>}
      </div>
      <div style={{flex:1}}>
        <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>
          <span style={{fontWeight:700,fontSize:13,textDecoration:checked?"line-through":"none",color:checked?C.t3:C.t1}}>{item.name}</span>
          {item.urgent&&<Pill color={C.red} small>🚨</Pill>}
        </div>
        <div style={{display:"flex",gap:6,marginTop:3,alignItems:"center"}}>
          <Pill color={item.source==="Rupture déclarée"?C.red:C.orange} small>{item.source}</Pill>
        </div>
      </div>
      <div style={{textAlign:"right",flexShrink:0}}>
        <div className="mono" style={{fontSize:15,fontWeight:800,color:item.urgent?C.red:C.accent}}>{item.needed}</div>
        <div className="mono" style={{fontSize:10,color:C.t3}}>{item.unit}</div>
      </div>
    </div>
    {!checked&&(
      <div style={{marginTop:8,paddingTop:8,borderTop:`1px solid ${C.border}20`}}>
        <Btn onClick={onOrdered} small variant="ghost" full icon="✅">Marquer commandé</Btn>
      </div>
    )}
  </Card>
);

// ═══════════════════════════════════════════════════════════════════
// STAFF JOURNEY — parcours guidé avec onglets ressources
// ═══════════════════════════════════════════════════════════════════
const StaffJourney = ({user,data,setData,service,covers})=>{
  const rc = ROLE_CONFIG[user.role]||ROLE_CONFIG["Runner"];
  const rt = ROLE_TASKS[user.role]||ROLE_TASKS["Runner"];
  const roleColor = rc.color;
  const dayKey = todayKey();
  const stateKey = `${dayKey}_${service}_${user.id}`;
  const state = data.dailyState?.[stateKey]||{};
  const checks = state.checks||{};
  const [view,setView] = useState("parcours"); // parcours | stock | inventaire | pertes | courses
  const [showPhase,setShowPhase] = useState(state.currentPhase||rc.phases[0]);
  const [aiMsg,setAiMsg] = useState("");
  const [aiLoad,setAiLoad] = useState(false);
  const [unlockAnim,setUnlockAnim] = useState(null);

  const setState_ = upd => setData(prev=>({...prev,dailyState:{...prev.dailyState,[stateKey]:{...(prev.dailyState?.[stateKey]||{}),...upd}}}));
  const toggleCheck = id => setState_({checks:{...checks,[id]:!checks[id]}});

  const getMepTasks = () => (data.dishes||[]).filter(d=>d.service.includes(service)).map(dish=>({
    id:`mep_${dish.id}`,label:dish.name,portions:Math.ceil(covers*dish.portionRatio),
    subItems:dish.components.map(c=>({id:`mep_${dish.id}_${c.id}`,label:c.label,qty:Math.ceil(covers*dish.portionRatio*c.perCover),unit:c.unit,note:c.prepNote})),
  }));

  const getPhaseTasks = phase => phase==="mep"?getMepTasks():(rt[phase]||[]);

  const getPhasePct = phase => {
    if(phase==="mep"){const t=getMepTasks().flatMap(d=>d.subItems);return t.length?t.filter(x=>checks[x.id]).length/t.length:1;}
    const t=rt[phase]||[];return t.length?t.filter(x=>checks[x.id]).length/t.length:1;
  };
  const phaseOk = p => getPhasePct(p)>=1;
  const isUnlocked = phase => {const idx=rc.phases.indexOf(phase);if(idx===0)return true;return phaseOk(rc.phases[idx-1]);};

  const advance = phase => {
    const idx=rc.phases.indexOf(phase); const next=rc.phases[idx+1];
    if(next){setState_({currentPhase:next});setShowPhase(next);setUnlockAnim(next);setTimeout(()=>setUnlockAnim(null),600);}
  };

  const getAITip = async()=>{
    setAiLoad(true);
    const phaseName=rc.phaseLabels[showPhase];
    const tasks=getPhaseTasks(showPhase);
    const remaining=showPhase==="mep"?tasks.flatMap(d=>d.subItems).filter(s=>!checks[s.id]).map(s=>s.label):tasks.filter(t=>!checks[t.id]).map(t=>t.label);
    const tip=await askClaude(`Rôle: ${user.role}. Phase: ${phaseName}. Service: ${service}. Couverts: ${covers}.\nTâches restantes: ${remaining.join(", ")||"Toutes faites !"}\nConseil pratique.`);
    setAiMsg(tip);setAiLoad(false);
  };

  const overallPct=Math.round(rc.phases.reduce((s,p)=>s+getPhasePct(p),0)/rc.phases.length*100);
  const allDone=rc.phases.every(p=>phaseOk(p));
  const phaseTasks=getPhaseTasks(showPhase);
  const currentDone=showPhase==="mep"?phaseTasks.flatMap(d=>d.subItems).filter(s=>checks[s.id]).length:phaseTasks.filter(t=>checks[t.id]).length;
  const currentTotal=showPhase==="mep"?phaseTasks.flatMap(d=>d.subItems).length:phaseTasks.length;

  // Badge counts for tabs
  const myProducts = getProductsForRole(data.products||[], user.role);
  const alertCount = myProducts.filter(p=>p.current<p.minimum).length;
  const urgentLosses = (data.losses||[]).filter(l=>l.urgent&&!l.resolved&&(l.role===ROLE_CONFIG[user.role]?.profil||l.role==="both")).length;
  const coursesCount = myProducts.filter(p=>p.current<p.minimum).length + (data.losses||[]).filter(l=>l.reason==="Rupture de stock"&&!l.resolved).length;

  const navTabs = [
    {id:"parcours", label:"🗓 Service", badge:null},
    {id:"stock",    label:"📦 Stocks",  badge:alertCount>0?alertCount:null, badgeColor:C.red},
    {id:"inventaire",label:"📋 Inventaire",badge:null},
    {id:"pertes",   label:"🗑 Pertes",  badge:urgentLosses>0?urgentLosses:null, badgeColor:C.red},
    {id:"courses",  label:"🛒 Courses", badge:coursesCount>0?coursesCount:null, badgeColor:C.orange},
  ];

  return (
    <div style={{minHeight:"100vh",background:C.bg}}>
      {/* HEADER */}
      <div style={{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:"11px 16px",position:"sticky",top:0,zIndex:20}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:36,height:36,borderRadius:10,flexShrink:0,background:`${roleColor}1a`,border:`1.5px solid ${roleColor}44`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>{rc.icon}</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontWeight:800,fontSize:14}}>{user.name}</div>
            <div style={{fontSize:11,color:roleColor,fontWeight:600}}>{user.role}</div>
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <Pill color={service==="Déjeuner"?C.accent:C.purple}>{service}</Pill>
            {view==="parcours"&&<Ring value={overallPct} max={100} color={allDone?C.green:roleColor} size={44} stroke={4}/>}
          </div>
        </div>
        {/* Phase progress — only in parcours view */}
        {view==="parcours"&&(
          <div style={{display:"flex",gap:4,marginTop:10}}>
            {rc.phases.map(p=>{
              const done=phaseOk(p),active=p===showPhase,locked=!isUnlocked(p);
              return <div key={p} onClick={()=>!locked&&setShowPhase(p)} style={{flex:1,height:4,borderRadius:4,cursor:locked?"not-allowed":"pointer",background:done?C.green:active?roleColor:C.border,opacity:locked&&!done?.3:1,transition:"all .3s"}} title={rc.phaseLabels[p]}/>;
            })}
          </div>
        )}
      </div>

      {/* NAV TABS */}
      <div style={{display:"flex",gap:4,overflowX:"auto",padding:"10px 14px 0",borderBottom:`1px solid ${C.border}`,scrollbarWidth:"none"}}>
        {navTabs.map(t=>(
          <button key={t.id} onClick={()=>setView(t.id)} style={{
            display:"flex",alignItems:"center",gap:5,padding:"8px 11px",borderRadius:10,flexShrink:0,
            border:`1px solid ${view===t.id?roleColor:C.border}`,
            background:view===t.id?`${roleColor}18`:"transparent",
            color:view===t.id?roleColor:C.t2,
            cursor:"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11,position:"relative",
          }}>
            {t.label}
            {t.badge!=null&&(
              <span style={{background:t.badgeColor||C.red,color:"#fff",borderRadius:10,fontSize:9,fontWeight:800,padding:"1px 5px",fontFamily:"'DM Mono',monospace"}}>{t.badge}</span>
            )}
          </button>
        ))}
      </div>

      {/* CONTENT */}
      <div style={{padding:16,paddingBottom:90}} className="fu">
        {view==="parcours"&&(
          <>
            {/* Phase tabs */}
            <div style={{display:"flex",gap:5,overflowX:"auto",marginBottom:14,paddingBottom:4,scrollbarWidth:"none"}}>
              {rc.phases.map(p=>{
                const done=phaseOk(p),active=p===showPhase,locked=!isUnlocked(p);
                return (
                  <button key={p} onClick={()=>!locked&&setShowPhase(p)} style={{
                    display:"flex",alignItems:"center",gap:4,padding:"7px 11px",borderRadius:10,flexShrink:0,
                    border:`1px solid ${active?roleColor:done?C.green+"44":C.border}`,
                    background:active?`${roleColor}18`:done?C.greenGlow:"transparent",
                    color:active?roleColor:done?C.green:locked?C.t4:C.t2,
                    cursor:locked?"not-allowed":"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11,
                    animation:unlockAnim===p?"unlock .4s ease":"none",
                  }}>
                    {done?"✓":locked?"🔒":""} {rc.phaseLabels[p]}
                  </button>
                );
              })}
            </div>

            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
              <div>
                <div style={{fontSize:19,fontWeight:800}}>{rc.phaseLabels[showPhase]}</div>
                <div style={{fontSize:11,color:C.t3,marginTop:2}}>{dateNow()}</div>
              </div>
              <Ring value={currentDone} max={currentTotal||1} color={getPhasePct(showPhase)>=1?C.green:roleColor} size={52} stroke={5}/>
            </div>

            {!isUnlocked(showPhase)&&(
              <Card style={{marginBottom:16,background:`${C.red}0a`,borderColor:`${C.red}30`,textAlign:"center",padding:20}}>
                <div style={{fontSize:24,marginBottom:8}}>🔒</div>
                <div style={{fontWeight:800,fontSize:15,color:C.red}}>Phase verrouillée</div>
                <div style={{fontSize:12,color:C.t2,marginTop:6}}>Complétez d'abord : <strong style={{color:C.accent}}>{rc.phaseLabels[rc.phases[rc.phases.indexOf(showPhase)-1]]}</strong></div>
              </Card>
            )}

            {aiMsg&&(
              <Card style={{marginBottom:14,background:`${roleColor}0d`,borderColor:`${roleColor}30`}}>
                <div style={{fontSize:11,fontWeight:700,color:roleColor,marginBottom:6}}>💡 Conseil IA</div>
                <div style={{fontSize:13,color:C.t1,lineHeight:1.6}}>{aiMsg}</div>
                <button onClick={()=>setAiMsg("")} style={{marginTop:6,background:"none",border:"none",color:C.t3,cursor:"pointer",fontSize:11}}>×</button>
              </Card>
            )}

            {isUnlocked(showPhase)&&(
              showPhase==="mep"
                ? <MepChecklist dishes={phaseTasks} checks={checks} onToggle={toggleCheck} roleColor={roleColor}/>
                : <div>{phaseTasks.map(task=>(
                    <div key={task.id} onClick={()=>toggleCheck(task.id)} style={{display:"flex",alignItems:"flex-start",gap:10,padding:"12px 14px",background:checks[task.id]?C.greenGlow:C.hover,border:`1px solid ${checks[task.id]?C.green+"44":C.border}`,borderRadius:10,cursor:"pointer",marginBottom:7,transition:"all .2s",animation:"slideRight .25s ease"}}>
                      <div style={{width:20,height:20,borderRadius:6,border:`2px solid ${checks[task.id]?C.green:C.borderBright}`,background:checks[task.id]?C.green:"transparent",flexShrink:0,marginTop:1,display:"flex",alignItems:"center",justifyContent:"center",transition:"all .2s"}}>
                        {checks[task.id]&&<span style={{color:"#080e0c",fontSize:11,fontWeight:900}}>✓</span>}
                      </div>
                      <div style={{flex:1}}>
                        <div style={{fontSize:14,color:checks[task.id]?C.t3:C.t1,textDecoration:checks[task.id]?"line-through":"none",lineHeight:1.35}}>{task.label}</div>
                        <div style={{display:"flex",gap:5,marginTop:5}}>
                          {task.critical&&<Pill color={C.red} small>CRITIQUE</Pill>}
                          {task.haccp&&<Pill color={C.orange} small>HACCP</Pill>}
                        </div>
                      </div>
                    </div>
                  ))}</div>
            )}

            {isUnlocked(showPhase)&&phaseOk(showPhase)&&rc.phases.indexOf(showPhase)<rc.phases.length-1&&(
              <div className="fu" style={{marginTop:18}}>
                <div style={{padding:"13px 16px",background:C.greenGlow,border:`1px solid ${C.green}40`,borderRadius:12,display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
                  <span style={{fontSize:20}}>✅</span>
                  <div>
                    <div style={{fontWeight:800,fontSize:14,color:C.green}}>Phase terminée !</div>
                    <div style={{fontSize:12,color:C.t2}}>{rc.phaseLabels[rc.phases[rc.phases.indexOf(showPhase)+1]]} débloquée</div>
                  </div>
                </div>
                <Btn onClick={()=>advance(showPhase)} full color={roleColor} icon="→">
                  Passer à : {rc.phaseLabels[rc.phases[rc.phases.indexOf(showPhase)+1]]}
                </Btn>
              </div>
            )}

            {allDone&&(
              <div className="sc" style={{marginTop:20,padding:24,borderRadius:16,textAlign:"center",background:`${roleColor}12`,border:`1.5px solid ${roleColor}44`}}>
                <div style={{fontSize:40,marginBottom:10}}>{rc.icon}</div>
                <div style={{fontSize:18,fontWeight:800,color:roleColor}}>Bravo, service terminé !</div>
                <div style={{fontSize:13,color:C.t2,marginTop:4}}>Toutes les phases {service} complétées</div>
              </div>
            )}

            <div style={{marginTop:18,textAlign:"center"}}>
              <Btn onClick={getAITip} variant="ghost" small disabled={aiLoad} icon="🤖">{aiLoad?"Analyse...":"Conseil IA"}</Btn>
            </div>
          </>
        )}

        {view==="stock"&&<StockPanel products={data.products||[]} setData={setData} role={user.role} isAdmin={false}/>}
        {view==="inventaire"&&<InventairePanel products={data.products||[]} setData={setData} role={user.role}/>}
        {view==="pertes"&&<PertesPanel products={data.products||[]} losses={data.losses||[]} setData={setData} role={ROLE_CONFIG[user.role]?.profil||"salle"} user={user}/>}
        {view==="courses"&&<ListeCoursesPanel products={data.products||[]} losses={data.losses||[]} setData={setData} role={user.role}/>}
      </div>
    </div>
  );
};

const MepChecklist = ({dishes,checks,onToggle,roleColor})=>(
  <div>
    {dishes.map(dish=>{
      const done=dish.subItems.every(s=>checks[s.id]),cnt=dish.subItems.filter(s=>checks[s.id]).length;
      return (
        <Card key={dish.id} style={{marginBottom:12}} glow={done} color={C.green}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10,paddingBottom:8,borderBottom:`1px solid ${C.border}`}}>
            <div style={{fontWeight:800,fontSize:14,color:done?C.green:C.t1}}>{dish.label}</div>
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              <span className="mono" style={{fontSize:18,fontWeight:800,color:done?C.green:roleColor}}>{dish.portions}</span>
              <Pill color={done?C.green:roleColor}>{cnt}/{dish.subItems.length}</Pill>
            </div>
          </div>
          {dish.subItems.map(sub=>(
            <div key={sub.id} onClick={()=>onToggle(sub.id)} style={{display:"flex",alignItems:"flex-start",gap:10,padding:"9px 0",borderBottom:`1px solid ${C.border}20`,cursor:"pointer",opacity:checks[sub.id]?.5:1,transition:"opacity .2s"}}>
              <div style={{width:18,height:18,borderRadius:5,flexShrink:0,marginTop:1,border:`2px solid ${checks[sub.id]?C.green:C.borderBright}`,background:checks[sub.id]?C.green:"transparent",display:"flex",alignItems:"center",justifyContent:"center"}}>
                {checks[sub.id]&&<span style={{color:"#080e0c",fontSize:10,fontWeight:900}}>✓</span>}
              </div>
              <div style={{flex:1}}><div style={{fontSize:13,color:C.t1,textDecoration:checks[sub.id]?"line-through":"none"}}>{sub.label}</div>{sub.note&&<div style={{fontSize:11,color:C.t4,fontStyle:"italic",marginTop:2}}>{sub.note}</div>}</div>
              <div style={{textAlign:"right",flexShrink:0}}>
                <div className="mono" style={{fontSize:15,fontWeight:800,color:checks[sub.id]?C.green:C.accent}}>{sub.qty>999?`${(sub.qty/1000).toFixed(1)}k`:sub.qty}</div>
                <div className="mono" style={{fontSize:10,color:C.t3}}>{sub.unit}</div>
              </div>
            </div>
          ))}
        </Card>
      );
    })}
    {dishes.length===0&&<div style={{textAlign:"center",padding:30,color:C.t3,fontSize:13}}>Aucun plat pour ce service.</div>}
  </div>
);

// ═══════════════════════════════════════════════════════════════════
// LOGIN
// ═══════════════════════════════════════════════════════════════════
const Login = ({staff,onLogin,service,setService,settings})=>{
  const [sel,setSel]=useState(null);
  const [pin,setPin]=useState("");
  const [err,setErr]=useState("");
  const [adminPw,setAdminPw]=useState("");
  const covers=settings.coversByDay[todayKey()]||0;
  const autoSvc=detectService(settings);
  const aff=covers>=100?{l:"Forte affluence 🔴",c:C.red}:covers>=70?{l:"Affluence moyenne 🟠",c:C.accent}:{l:"Service calme 🟢",c:C.green};

  const tryLogin=()=>{
    if(sel===0){if(adminPw===""||adminPw==="admin"){onLogin({id:0,name:"Admin",role:"Manager",avatar:"AD",isAdmin:true});return;}setErr("Mot de passe incorrect");return;}
    const m=staff.find(s=>s.id===sel);
    if(m&&(m.pin===pin||pin==="")){onLogin(m);setErr("");}else{setErr("PIN incorrect");setPin("");}
  };

  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",background:C.bg}}>
      <div style={{padding:"28px 20px 16px",textAlign:"center"}}>
        <div style={{fontSize:30,fontWeight:800,color:C.accent,letterSpacing:-1}}>L'Embouchure</div>
        <div style={{fontSize:12,color:C.t3,marginTop:4}}>Système opérationnel</div>
        <div className="mono" style={{fontSize:11,color:C.t4,marginTop:5}}>{dateNow()} · {timeNow()}</div>
      </div>
      <div style={{padding:"0 16px 14px"}}>
        <Card style={{padding:12}}>
          <div style={{fontSize:10,fontWeight:700,color:C.t4,textTransform:"uppercase",letterSpacing:1.5,marginBottom:8,textAlign:"center"}}>Service actif</div>
          <div style={{display:"flex",gap:6,marginBottom:10}}>
            {["Déjeuner","Dîner","Brunch"].map(s=>(
              <button key={s} onClick={()=>setService(s)} style={{flex:1,padding:"9px 4px",borderRadius:10,border:`1px solid ${service===s?(s==="Déjeuner"?C.accent:s==="Dîner"?C.purple:C.blue):C.border}`,background:service===s?`${s==="Déjeuner"?C.accent:s==="Dîner"?C.purple:C.blue}18`:"transparent",color:service===s?(s==="Déjeuner"?C.accent:s==="Dîner"?C.purple:C.blue):C.t3,cursor:"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:12}}>
                {s} {s===autoSvc&&<span style={{fontSize:9,opacity:.6}}>auto</span>}
              </button>
            ))}
          </div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
            <span style={{fontSize:12,color:aff.c,fontWeight:700}}>{aff.l}</span>
            <span className="mono" style={{fontSize:14,color:C.t1,fontWeight:800}}>{covers} couverts</span>
          </div>
          <HBar value={covers} max={150} color={aff.c}/>
        </Card>
      </div>
      <div style={{flex:1,padding:"0 16px",overflowY:"auto"}}>
        {!sel?(
          <>
            <div style={{fontSize:11,fontWeight:700,color:C.t4,textTransform:"uppercase",letterSpacing:2,marginBottom:10}}>Qui êtes-vous ?</div>
            {staff.filter(s=>s.active).map(s=>{const rc=ROLE_CONFIG[s.role];return(
              <Card key={s.id} onClick={()=>setSel(s.id)} style={{marginBottom:8,display:"flex",alignItems:"center",gap:12,cursor:"pointer",padding:"12px 14px"}}>
                <div style={{width:42,height:42,borderRadius:12,flexShrink:0,background:`${rc?.color||C.accent}1a`,border:`1.5px solid ${rc?.color||C.accent}44`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>{rc?.icon||"👤"}</div>
                <div style={{flex:1}}><div style={{fontWeight:800,fontSize:14}}>{s.name}</div><div style={{fontSize:12,color:rc?.color||C.t2,fontWeight:600,marginTop:1}}>{s.role}</div></div>
                <div style={{color:C.t3,fontSize:18}}>›</div>
              </Card>
            );})}
            <div style={{marginTop:14,textAlign:"center",paddingBottom:20}}>
              <button onClick={()=>setSel(0)} style={{background:"none",border:"none",color:C.t4,cursor:"pointer",fontSize:12,textDecoration:"underline"}}>Accès administrateur</button>
            </div>
          </>
        ):(
          <div className="sc">
            {sel===0?(
              <>
                <div style={{textAlign:"center",marginBottom:16}}><div style={{fontSize:32,marginBottom:6}}>🔐</div><div style={{fontWeight:800,fontSize:16,color:C.red}}>Admin</div></div>
                <input type="password" value={adminPw} onChange={e=>setAdminPw(e.target.value)} onKeyDown={e=>e.key==="Enter"&&tryLogin()} placeholder="Mot de passe admin"
                  style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:10,padding:"12px 14px",color:C.t1,fontSize:14,outline:"none",marginBottom:10}}/>
              </>
            ):(()=>{const m=staff.find(s=>s.id===sel),rc=ROLE_CONFIG[m?.role];return(
              <>
                <div style={{textAlign:"center",marginBottom:16}}><div style={{fontSize:44,marginBottom:8}}>{rc?.icon}</div><div style={{fontWeight:800,fontSize:18}}>{m?.name}</div><div style={{fontSize:13,color:rc?.color,fontWeight:600,marginTop:2}}>{m?.role}</div></div>
                <div style={{display:"flex",justifyContent:"center",gap:14,marginBottom:16}}>
                  {[0,1,2,3].map(i=><div key={i} style={{width:14,height:14,borderRadius:"50%",background:pin.length>i?C.accent:C.border,transition:"all .2s"}}/>)}
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:10}}>
                  {[1,2,3,4,5,6,7,8,9,"",0,"⌫"].map((k,i)=>(
                    <button key={i} onClick={()=>{if(k==="⌫")setPin(p=>p.slice(0,-1));else if(k!=="")setPin(p=>p.length<4?p+k:p);}} style={{padding:"14px",borderRadius:12,border:`1px solid ${C.border}`,background:k===""?"transparent":C.card,color:C.t1,fontSize:18,fontWeight:700,cursor:k===""?"default":"pointer",fontFamily:"'Syne',sans-serif",opacity:k===""?0:1}}>{k}</button>
                  ))}
                </div>
              </>
            );})()}
            {err&&<div style={{color:C.red,fontSize:12,textAlign:"center",marginBottom:8}}>{err}</div>}
            <div style={{display:"flex",gap:8}}><Btn onClick={()=>{setSel(null);setPin("");setErr("");setAdminPw("");}} variant="ghost" full>Retour</Btn><Btn onClick={tryLogin} full>Connexion →</Btn></div>
            {sel!==0&&<div style={{fontSize:11,color:C.t4,textAlign:"center",marginTop:8}}>Laisser vide pour accès sans PIN</div>}
          </div>
        )}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
// ADMIN PANEL
// ═══════════════════════════════════════════════════════════════════
const AdminPanel = ({data,setData,service,covers,onLogout})=>{
  const [tab,setTab]=useState("overview");
  const TABS=[{id:"overview",label:"Vue",icon:"📊"},{id:"mep",label:"MEP",icon:"🍽️"},{id:"produits",label:"Produits",icon:"🗂️"},{id:"stocks",label:"Stocks",icon:"📦"},{id:"courses",label:"Courses",icon:"🛒"},{id:"pertes",label:"Pertes",icon:"🗑"},{id:"equipe",label:"Équipe",icon:"👥"},{id:"incidents",label:"Incidents",icon:"⚠️"},{id:"config",label:"Config",icon:"⚙️"}];
  return (
    <div style={{minHeight:"100vh",background:C.bg}}>
      <div style={{background:C.card,borderBottom:`1px solid ${C.border}`,padding:"12px 16px",position:"sticky",top:0,zIndex:20}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div><div style={{fontSize:15,fontWeight:800,color:C.accent}}>{data.settings.restaurantName}</div><div style={{fontSize:11,color:C.t3}}>{dateNow()} · {service} · {covers} cov.</div></div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <div style={{width:8,height:8,borderRadius:"50%",background:C.red}} className="pulse"/>
            <button onClick={onLogout} style={{background:C.redDim,border:`1px solid ${C.red}30`,color:C.red,borderRadius:8,padding:"6px 12px",cursor:"pointer",fontSize:12,fontWeight:700,fontFamily:"'Syne',sans-serif"}}>Déco.</button>
          </div>
        </div>
      </div>
      <div style={{display:"flex",gap:3,overflowX:"auto",padding:"10px 12px",borderBottom:`1px solid ${C.border}`,scrollbarWidth:"none"}}>
        {TABS.map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)} style={{display:"flex",alignItems:"center",gap:4,padding:"8px 11px",borderRadius:10,flexShrink:0,border:`1px solid ${tab===t.id?C.accent:C.border}`,background:tab===t.id?C.accentGlow:"transparent",color:tab===t.id?C.accent:C.t2,cursor:"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11,whiteSpace:"nowrap"}}>{t.icon} {t.label}</button>
        ))}
      </div>
      <div style={{padding:16,paddingBottom:60}} className="fu">
        {tab==="overview"  &&<AdminOverview data={data} service={service} covers={covers}/>}
        {tab==="mep"       &&<AdminMEP data={data} setData={setData} service={service} covers={covers}/>}
        {tab==="produits"  &&<AdminProduits data={data} setData={setData}/>}
        {tab==="stocks"    &&<StockPanel products={data.products||[]} setData={setData} role="Manager" isAdmin={true}/>}
        {tab==="courses"   &&<ListeCoursesPanel products={data.products||[]} losses={data.losses||[]} setData={setData} role="Manager" isAdmin={true}/>}
        {tab==="pertes"    &&<PertesPanel products={data.products||[]} losses={data.losses||[]} setData={setData} role="both" user={{name:"Admin"}}/>}
        {tab==="equipe"    &&<AdminEquipe data={data} setData={setData}/>}
        {tab==="incidents" &&<AdminIncidents data={data} setData={setData}/>}
        {tab==="config"    &&<AdminConfig data={data} setData={setData}/>}
      </div>
    </div>
  );
};

// ─── ADMIN OVERVIEW ───────────────────────────────────────────────
const AdminOverview = ({data,service,covers})=>{
  const dayKey=todayKey();
  const staffProgress=data.staff.filter(s=>s.active).map(s=>{
    const rc=ROLE_CONFIG[s.role];if(!rc)return null;
    const checks=data.dailyState?.[`${dayKey}_${service}_${s.id}`]?.checks||{};
    const rt=ROLE_TASKS[s.role]||{};
    let total=0,done=0;rc.phases.forEach(p=>{if(p==="mep")return;const t=rt[p]||[];total+=t.length;done+=t.filter(x=>checks[x.id]).length;});
    return {...s,pct:total>0?Math.round((done/total)*100):0,done,total,rc};
  }).filter(Boolean);
  const low=(data.products||[]).filter(p=>p.current<p.minimum);
  const urgentProducts=(data.products||[]).filter(p=>p.urgent&&p.current<p.minimum);
  const openInc=(data.incidents||[]).filter(i=>!i.resolved);
  return(
    <div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:16}}>
        {[{icon:"🍽️",val:covers,label:"Couverts",c:C.accent},{icon:"🚨",val:urgentProducts.length,label:"Urgents",c:urgentProducts.length>0?C.red:C.green},{icon:"📦",val:low.length,label:"Alertes",c:low.length>0?C.red:C.green}].map(k=>(
          <Card key={k.label} style={{textAlign:"center",padding:"12px 8px"}} glow={k.val>0&&k.c===C.red} color={C.red}>
            <div style={{fontSize:20}}>{k.icon}</div>
            <div className="mono" style={{fontSize:22,fontWeight:800,color:k.c}}>{k.val}</div>
            <div style={{fontSize:10,color:C.t3,marginTop:2}}>{k.label}</div>
          </Card>
        ))}
      </div>
      {urgentProducts.length>0&&(
        <Card style={{marginBottom:14,background:C.redGlow,borderColor:`${C.red}44`}}>
          <div style={{fontSize:12,fontWeight:800,color:C.red,marginBottom:8}}>🚨 Produits urgents à commander</div>
          {urgentProducts.map(p=>(
            <div key={p.id} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:`1px solid ${C.border}20`,fontSize:12}}>
              <span style={{color:C.t1,fontWeight:600}}>{p.name}</span>
              <span className="mono" style={{color:C.red}}>{p.current}/{p.minimum} {p.unit}</span>
            </div>
          ))}
        </Card>
      )}
      <div style={{fontSize:11,fontWeight:700,color:C.t4,textTransform:"uppercase",letterSpacing:2,marginBottom:10}}>Avancement équipe — {service}</div>
      {staffProgress.map(s=>(
        <Card key={s.id} style={{marginBottom:8,padding:"12px 14px"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:36,height:36,borderRadius:10,flexShrink:0,background:`${s.rc.color}1a`,border:`1.5px solid ${s.rc.color}44`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>{s.rc.icon}</div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:5}}><span style={{fontWeight:700,fontSize:13}}>{s.name}</span><span className="mono" style={{fontSize:12,color:s.pct===100?C.green:s.rc.color}}>{s.pct}%</span></div>
              <HBar value={s.done} max={s.total} color={s.pct===100?C.green:s.rc.color}/>
            </div>
          </div>
        </Card>
      ))}
      <div style={{fontSize:11,fontWeight:700,color:C.t4,textTransform:"uppercase",letterSpacing:2,margin:"20px 0 10px"}}>Couverts semaine</div>
      <Card>{Object.entries(data.settings.coversByDay).map(([d,c])=>{const isT=d===dayKey,aff=c>=100?C.red:c>=70?C.accent:C.green;return<div key={d} style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}><div className="mono" style={{width:28,fontSize:11,color:isT?C.accent:C.t3,fontWeight:isT?800:400}}>{d.toUpperCase()}</div><div style={{flex:1}}><HBar value={c} max={150} color={isT?C.accent:aff}/></div><div className="mono" style={{fontSize:12,color:isT?C.accent:C.t2,width:40,textAlign:"right",fontWeight:isT?800:400}}>{c}cov</div></div>})}</Card>
    </div>
  );
};

// ─── ADMIN PRODUITS — gestion des produits avec profil ────────────
const AdminProduits = ({data,setData})=>{
  const [catFilter,setCatFilter]=useState("Tous");
  const [profilFilter,setProfilFilter]=useState("Tous");
  const [showAdd,setShowAdd]=useState(false);
  const [editId,setEditId]=useState(null);
  const [form,setForm]=useState({name:"",unit:"",current:0,minimum:1,category:"",profil:"cuisine",urgent:false});
  const products=data.products||[];
  const cats=["Tous",...new Set(products.map(p=>p.category))];
  const filtered=products.filter(p=>(catFilter==="Tous"||p.category===catFilter)&&(profilFilter==="Tous"||p.profil===profilFilter));

  const save=()=>{
    if(!form.name||!form.unit)return;
    const prod={...form,id:`p${uid()}`,current:parseFloat(form.current)||0,minimum:parseFloat(form.minimum)||1};
    setData(prev=>({...prev,products:[...(prev.products||[]),prod]}));
    setForm({name:"",unit:"",current:0,minimum:1,category:"",profil:"cuisine",urgent:false});
    setShowAdd(false);
  };
  const remove=id=>setData(prev=>({...prev,products:(prev.products||[]).filter(p=>p.id!==id)}));
  const update=(id,k,v)=>setData(prev=>({...prev,products:(prev.products||[]).map(p=>p.id===id?{...p,[k]:k==="current"||k==="minimum"?parseFloat(v)||0:k==="urgent"?v:v}:p)}));

  const profilLabel={cuisine:"🍳 Cuisine",salle:"🍷 Salle",both:"🔄 Les deux"};

  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <div><div style={{fontSize:18,fontWeight:800}}>🗂️ Gestion produits</div><div style={{fontSize:12,color:C.t3}}>{products.length} produits</div></div>
        <Btn onClick={()=>setShowAdd(!showAdd)} small icon="＋">Produit</Btn>
      </div>

      {/* Filters */}
      <div style={{display:"flex",gap:6,marginBottom:10}}>
        {["Tous","cuisine","salle","both"].map(p=>(
          <button key={p} onClick={()=>setProfilFilter(p)} style={{padding:"6px 10px",borderRadius:20,flexShrink:0,border:`1px solid ${profilFilter===p?C.accent:C.border}`,background:profilFilter===p?C.accentGlow:"transparent",color:profilFilter===p?C.accent:C.t3,cursor:"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11}}>
            {p==="Tous"?"Tous":profilLabel[p]}
          </button>
        ))}
      </div>
      <div style={{display:"flex",gap:4,overflowX:"auto",marginBottom:14,paddingBottom:4,scrollbarWidth:"none"}}>
        {cats.map(cat=>(
          <button key={cat} onClick={()=>setCatFilter(cat)} style={{padding:"5px 10px",borderRadius:20,flexShrink:0,border:`1px solid ${catFilter===cat?C.blue:C.border}`,background:catFilter===cat?C.blueDim:"transparent",color:catFilter===cat?C.blue:C.t3,cursor:"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11}}>{cat}</button>
        ))}
      </div>

      {/* Add form */}
      {showAdd&&(
        <Card style={{marginBottom:16,borderColor:C.accentDim}}>
          <div style={{fontSize:13,fontWeight:700,color:C.accent,marginBottom:12}}>Nouveau produit</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
            <FInput label="Nom" value={form.name} onChange={v=>setForm(p=>({...p,name:v}))} placeholder="Ex: Crème fraîche"/>
            <FInput label="Unité" value={form.unit} onChange={v=>setForm(p=>({...p,unit:v}))} placeholder="kg, L, unité…"/>
            <FInput label="Qté actuelle" value={form.current} onChange={v=>setForm(p=>({...p,current:v}))} type="number"/>
            <FInput label="Seuil minimum" value={form.minimum} onChange={v=>setForm(p=>({...p,minimum:v}))} type="number"/>
            <FInput label="Catégorie" value={form.category} onChange={v=>setForm(p=>({...p,category:v}))} placeholder="Viande, Boisson…"/>
          </div>
          <div style={{marginBottom:10}}>
            <div style={{fontSize:10,color:C.t3,marginBottom:6,fontWeight:700,textTransform:"uppercase",letterSpacing:1}}>Profil utilisateur</div>
            <div style={{display:"flex",gap:6}}>
              {["cuisine","salle","both"].map(pr=>(
                <button key={pr} onClick={()=>setForm(p=>({...p,profil:pr}))} style={{flex:1,padding:"8px 4px",borderRadius:8,border:`1px solid ${form.profil===pr?C.accent:C.border}`,background:form.profil===pr?C.accentGlow:"transparent",color:form.profil===pr?C.accent:C.t3,cursor:"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11}}>
                  {profilLabel[pr]}
                </button>
              ))}
            </div>
          </div>
          <div style={{marginBottom:12}}>
            <Toggle checked={form.urgent} onChange={()=>setForm(p=>({...p,urgent:!p.urgent}))} label="Produit urgent (priorité dans la liste de courses)" color={C.red}/>
          </div>
          <Btn onClick={save} full disabled={!form.name||!form.unit} icon="＋">Ajouter le produit</Btn>
        </Card>
      )}

      {/* Product list */}
      {filtered.map(p=>{
        const alert=p.current<p.minimum;
        const isEditing=editId===p.id;
        return(
          <Card key={p.id} style={{marginBottom:8,padding:"12px 14px"}} glow={p.urgent&&alert} color={C.red}>
            {isEditing?(
              <div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
                  <FInput label="Nom" value={p.name} onChange={v=>update(p.id,"name",v)} small/>
                  <FInput label="Catégorie" value={p.category} onChange={v=>update(p.id,"category",v)} small/>
                  <FInput label="Actuel" value={p.current} onChange={v=>update(p.id,"current",v)} type="number" small/>
                  <FInput label="Minimum" value={p.minimum} onChange={v=>update(p.id,"minimum",v)} type="number" small/>
                  <FInput label="Unité" value={p.unit} onChange={v=>update(p.id,"unit",v)} small/>
                  <div>
                    <div style={{fontSize:10,color:C.t3,marginBottom:4,fontWeight:700,textTransform:"uppercase",letterSpacing:1}}>Profil</div>
                    <select value={p.profil} onChange={e=>update(p.id,"profil",e.target.value)} style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 10px",color:C.t1,fontSize:12,outline:"none"}}>
                      <option value="cuisine">Cuisine</option><option value="salle">Salle</option><option value="both">Les deux</option>
                    </select>
                  </div>
                </div>
                <div style={{marginBottom:10}}><Toggle checked={!!p.urgent} onChange={()=>update(p.id,"urgent",!p.urgent)} label="Urgent" color={C.red}/></div>
                <Btn onClick={()=>setEditId(null)} full small>Valider</Btn>
              </div>
            ):(
              <div>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                  <div>
                    <div style={{display:"flex",gap:5,alignItems:"center",flexWrap:"wrap"}}>
                      <span style={{fontWeight:700,fontSize:13}}>{p.name}</span>
                      {alert&&<Pill color={C.red} small>ALERTE</Pill>}
                      {p.urgent&&<Pill color={C.red} small>🚨 URGENT</Pill>}
                    </div>
                    <div style={{display:"flex",gap:5,marginTop:4}}>
                      <Pill color={p.profil==="cuisine"?C.orange:p.profil==="salle"?C.blue:C.purple} small>{profilLabel[p.profil]}</Pill>
                      <Pill color={C.t3} small>{p.category}</Pill>
                    </div>
                  </div>
                  <div style={{display:"flex",gap:6,alignItems:"flex-start"}}>
                    <div className="mono" style={{fontSize:14,fontWeight:800,color:alert?C.red:C.t1}}>{p.current}<span style={{fontSize:10,color:C.t3}}>{p.unit}</span></div>
                    <Btn onClick={()=>setEditId(p.id)} small variant="ghost">✏️</Btn>
                    <Btn onClick={()=>remove(p.id)} small variant="danger">✕</Btn>
                  </div>
                </div>
                <HBar value={p.current} max={p.minimum*2} color={alert?C.red:p.current/p.minimum>1.5?C.green:C.accent}/>
                <div style={{fontSize:11,color:C.t3,marginTop:4}}>Seuil : {p.minimum} {p.unit}</div>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
};

// ─── ADMIN MEP ────────────────────────────────────────────────────
const AdminMEP = ({data,setData,service,covers})=>{
  const dayKey=todayKey();
  const allDays=["lun","mar","mer","jeu","ven","sam","dim"];
  const dayLabels={lun:"Lundi",mar:"Mardi",mer:"Mercredi",jeu:"Jeudi",ven:"Vendredi",sam:"Samedi",dim:"Dimanche"};
  const [selDay,setSelDay]=useState(dayKey);
  const [showAdd,setShowAdd]=useState(false);
  const [nd,setNd]=useState({name:"",category:"Plat",service:["Déjeuner","Dîner"],portionRatio:0.3,components:[]});
  const [nc,setNc]=useState({label:"",unit:"g",perCover:0,prepNote:""});
  const [aiPlan,setAiPlan]=useState("");const [aiLoad,setAiLoad]=useState(false);
  const selCovers=data.settings.coversByDay[selDay]||0;
  const dishes=(data.dishes||[]).filter(d=>d.service.includes(service));
  const getAIPlan=async()=>{setAiLoad(true);const res=await askClaude(`L'Embouchure. ${service} ${dayLabels[selDay]}. ${selCovers} couverts.\nPlats: ${dishes.map(d=>`${d.name} ~${Math.ceil(selCovers*d.portionRatio)} portions`).join(", ")}.\nPlan de mise en place avec ordre et timings.`,"Chef cuisine expert, plan concis en français.");setAiPlan(res);setAiLoad(false);};
  const addComp=()=>{if(!nc.label)return;setNd(p=>({...p,components:[...p.components,{...nc,id:`dc${uid()}`}]}));setNc({label:"",unit:"g",perCover:0,prepNote:""});};
  const saveDish=()=>{if(!nd.name||!nd.components.length)return;setData(prev=>({...prev,dishes:[...(prev.dishes||[]),{...nd,id:`d${uid()}`}]}));setNd({name:"",category:"Plat",service:["Déjeuner","Dîner"],portionRatio:0.3,components:[]});setShowAdd(false);};
  const removeDish=id=>setData(prev=>({...prev,dishes:(prev.dishes||[]).filter(d=>d.id!==id)}));
  const updateRatio=(id,v)=>setData(prev=>({...prev,dishes:(prev.dishes||[]).map(d=>d.id===id?{...d,portionRatio:parseFloat(v)||0}:d)}));
  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <div><div style={{fontSize:18,fontWeight:800}}>🍽️ Mise en place</div><div style={{fontSize:12,color:C.t3}}>{service} · {dishes.length} plats</div></div>
        <div style={{display:"flex",gap:8}}><Btn onClick={getAIPlan} small variant="ghost" disabled={aiLoad} icon="🤖">Plan IA</Btn><Btn onClick={()=>setShowAdd(!showAdd)} small icon="＋">Plat</Btn></div>
      </div>
      <div style={{display:"flex",gap:4,overflowX:"auto",marginBottom:14,paddingBottom:4,scrollbarWidth:"none"}}>
        {allDays.map(d=><button key={d} onClick={()=>setSelDay(d)} style={{padding:"7px 10px",borderRadius:10,flexShrink:0,border:`1px solid ${selDay===d?C.accent:C.border}`,background:selDay===d?C.accentGlow:"transparent",color:selDay===d?C.accent:C.t3,cursor:"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11}}><div>{d.toUpperCase()}</div><div className="mono" style={{fontSize:10,color:selDay===d?C.accent:C.t4}}>{data.settings.coversByDay[d]}</div></button>)}
      </div>
      {aiPlan&&<Card style={{marginBottom:14,background:`${C.blue}0d`,borderColor:`${C.blue}30`}}><div style={{fontSize:11,fontWeight:700,color:C.blue,marginBottom:6}}>🤖 Plan IA — {dayLabels[selDay]} {service}</div><div style={{fontSize:12,color:C.t1,lineHeight:1.7,whiteSpace:"pre-wrap"}}>{aiPlan}</div><button onClick={()=>setAiPlan("")} style={{marginTop:6,background:"none",border:"none",color:C.t3,cursor:"pointer",fontSize:11}}>Fermer</button></Card>}
      {showAdd&&(
        <Card style={{marginBottom:16,borderColor:C.accentDim}}>
          <div style={{fontSize:13,fontWeight:700,color:C.accent,marginBottom:12}}>Nouveau plat</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
            <FInput label="Nom" value={nd.name} onChange={v=>setNd(p=>({...p,name:v}))}/>
            <div><div style={{fontSize:10,color:C.t3,marginBottom:4,fontWeight:700,textTransform:"uppercase",letterSpacing:1}}>Catégorie</div><select value={nd.category} onChange={e=>setNd(p=>({...p,category:e.target.value}))} style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:"9px 11px",color:C.t1,fontSize:13,outline:"none"}}>{["Entrée","Plat","Dessert","Snack"].map(c=><option key={c}>{c}</option>)}</select></div>
          </div>
          <div style={{marginBottom:10}}><div style={{fontSize:10,color:C.t3,marginBottom:4,fontWeight:700,textTransform:"uppercase",letterSpacing:1}}>Taux de prise — {Math.round(nd.portionRatio*100)}%</div><input type="range" min={0.05} max={1} step={0.05} value={nd.portionRatio} onChange={e=>setNd(p=>({...p,portionRatio:parseFloat(e.target.value)}))} style={{width:"100%"}}/></div>
          <div style={{display:"flex",gap:5,marginBottom:10}}>{["Déjeuner","Dîner","Brunch"].map(s=><button key={s} onClick={()=>setNd(p=>({...p,service:p.service.includes(s)?p.service.filter(x=>x!==s):[...p.service,s]}))} style={{flex:1,padding:"7px 4px",borderRadius:8,border:`1px solid ${nd.service.includes(s)?C.accent:C.border}`,background:nd.service.includes(s)?C.accentGlow:"transparent",color:nd.service.includes(s)?C.accent:C.t3,cursor:"pointer",fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:11}}>{s}</button>)}</div>
          {nd.components.length>0&&<div style={{marginBottom:8}}>{nd.components.map((c,i)=><div key={i} style={{fontSize:12,color:C.t2,padding:"4px 8px",background:C.bg,borderRadius:6,marginBottom:3,display:"flex",justifyContent:"space-between"}}><span>{c.label}</span><span className="mono" style={{color:C.accent}}>{c.perCover}{c.unit}</span></div>)}</div>}
          <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr",gap:6,marginBottom:6}}>
            <FInput label="Composant" value={nc.label} onChange={v=>setNc(p=>({...p,label:v}))} placeholder="Filet de bœuf"/>
            <FInput label="Qté/pers" value={nc.perCover} onChange={v=>setNc(p=>({...p,perCover:v}))} type="number"/>
            <FInput label="Unité" value={nc.unit} onChange={v=>setNc(p=>({...p,unit:v}))}/>
          </div>
          <FInput label="Note de préparation" value={nc.prepNote} onChange={v=>setNc(p=>({...p,prepNote:v}))} placeholder="Ex: Sortir 30min avant…"/>
          <div style={{display:"flex",gap:8,marginTop:8}}><Btn onClick={addComp} variant="ghost" full small>+ Composant</Btn><Btn onClick={saveDish} full small disabled={!nd.name||!nd.components.length}>Enregistrer</Btn></div>
        </Card>
      )}
      {dishes.map(d=>{
        const portions=Math.ceil(selCovers*d.portionRatio);
        return(
          <Card key={d.id} style={{marginBottom:12}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
              <div><div style={{fontWeight:800,fontSize:14}}>{d.name}</div><div style={{display:"flex",gap:5,marginTop:4}}><Pill color={C.blue}>{d.category}</Pill>{d.service.map(s=><Pill key={s} color={s==="Déjeuner"?C.accent:C.purple}>{s}</Pill>)}</div></div>
              <div style={{display:"flex",gap:8,alignItems:"center"}}><div className="mono" style={{fontSize:22,fontWeight:800,color:C.accent}}>{portions}</div><Btn onClick={()=>removeDish(d.id)} small variant="danger">✕</Btn></div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}><span style={{fontSize:11,color:C.t3}}>Taux :</span><input type="range" min={0.05} max={1} step={0.05} value={d.portionRatio} onChange={e=>updateRatio(d.id,e.target.value)} style={{flex:1}}/><span className="mono" style={{fontSize:12,color:C.accent,width:32}}>{Math.round(d.portionRatio*100)}%</span></div>
            <div style={{display:"flex",gap:4,overflowX:"auto",paddingTop:8,borderTop:`1px solid ${C.border}`,scrollbarWidth:"none"}}>
              {allDays.map(day=>{const c=data.settings.coversByDay[day],p2=Math.ceil(c*d.portionRatio),isT=day===dayKey;return(<div key={day} style={{flexShrink:0,textAlign:"center",padding:"5px 8px",borderRadius:8,background:isT?C.accentGlow:"transparent",border:`1px solid ${isT?C.accentDim:C.border}`,minWidth:36}}><div style={{fontSize:9,color:isT?C.accent:C.t4,fontWeight:700}}>{day.toUpperCase()}</div><div className="mono" style={{fontSize:13,fontWeight:isT?800:400,color:isT?C.accent:C.t2}}>{p2}</div></div>);})}
            </div>
          </Card>
        );
      })}
    </div>
  );
};

// ─── ADMIN EQUIPE ─────────────────────────────────────────────────
const AdminEquipe = ({data,setData})=>{
  const [form,setForm]=useState({name:"",role:"Cuisinier",pin:"",avatar:""});
  const add=()=>{if(!form.name)return;const av=form.avatar||form.name.split(" ").map(n=>n[0]).join("").toUpperCase().slice(0,2);setData(prev=>({...prev,staff:[...prev.staff,{...form,id:Date.now(),active:true,avatar:av}]}));setForm({name:"",role:"Cuisinier",pin:"",avatar:""});};
  const toggle=id=>setData(prev=>({...prev,staff:prev.staff.map(s=>s.id===id?{...s,active:!s.active}:s)}));
  const remove=id=>setData(prev=>({...prev,staff:prev.staff.filter(s=>s.id!==id)}));
  return(
    <div>
      <div style={{fontSize:18,fontWeight:800,marginBottom:14}}>👥 Équipe</div>
      <Card style={{marginBottom:16}}>
        <div style={{fontSize:13,fontWeight:700,color:C.accent,marginBottom:10}}>Ajouter</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
          <FInput label="Nom" value={form.name} onChange={v=>setForm(p=>({...p,name:v}))}/>
          <FInput label="Avatar" value={form.avatar} onChange={v=>setForm(p=>({...p,avatar:v}))} placeholder="ML"/>
          <FInput label="PIN" value={form.pin} onChange={v=>setForm(p=>({...p,pin:v}))} type="password"/>
          <div><div style={{fontSize:10,color:C.t3,marginBottom:4,fontWeight:700,textTransform:"uppercase",letterSpacing:1}}>Rôle</div><select value={form.role} onChange={e=>setForm(p=>({...p,role:e.target.value}))} style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:"9px 11px",color:C.t1,fontSize:13,outline:"none"}}>{Object.keys(ROLE_CONFIG).map(r=><option key={r}>{r}</option>)}</select></div>
        </div>
        <Btn onClick={add} full icon="＋" disabled={!form.name}>Ajouter</Btn>
      </Card>
      {data.staff.map(s=>{const rc=ROLE_CONFIG[s.role];return(<Card key={s.id} style={{marginBottom:8,padding:"12px 14px",display:"flex",alignItems:"center",gap:10,opacity:s.active?1:.5}}><div style={{width:36,height:36,borderRadius:10,flexShrink:0,background:`${rc?.color||C.accent}1a`,border:`1.5px solid ${rc?.color||C.accent}44`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>{rc?.icon||"👤"}</div><div style={{flex:1}}><div style={{fontWeight:700,fontSize:13}}>{s.name}</div><div style={{fontSize:11,color:rc?.color||C.t2,fontWeight:600}}>{s.role}</div></div><div style={{display:"flex",gap:6}}><Btn onClick={()=>toggle(s.id)} small variant="ghost">{s.active?"Pause":"Activer"}</Btn><Btn onClick={()=>remove(s.id)} small variant="danger">✕</Btn></div></Card>);})}
    </div>
  );
};

// ─── ADMIN INCIDENTS ──────────────────────────────────────────────
const AdminIncidents = ({data,setData})=>{
  const [type,setType]=useState("Hygiène");const [desc,setDesc]=useState("");const [sev,setSev]=useState("Mineur");const [aiAdv,setAiAdv]=useState("");const [load,setLoad]=useState(false);
  const add=async()=>{if(!desc.trim())return;const inc={id:uid(),time:new Date().toISOString(),type,desc,severity:sev,resolved:false};setData(prev=>({...prev,incidents:[inc,...(prev.incidents||[])]}));setLoad(true);const adv=await askClaude(`Incident: ${type} / ${sev}\n${desc}\nActions immédiates.`);setAiAdv(adv);setLoad(false);setDesc("");};
  const resolve=id=>setData(prev=>({...prev,incidents:(prev.incidents||[]).map(i=>i.id===id?{...i,resolved:true}:i)}));
  return(
    <div>
      <div style={{fontSize:18,fontWeight:800,marginBottom:14}}>⚠️ Incidents</div>
      <Card style={{marginBottom:16}}>
        <div style={{fontSize:13,fontWeight:700,color:C.accent,marginBottom:10}}>Signaler</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:5,marginBottom:8}}>{["Hygiène","Sécurité","Équipement","Client","Stock","Autre"].map(t=><button key={t} onClick={()=>setType(t)} style={{padding:"7px 4px",borderRadius:8,border:`1px solid ${type===t?C.accent:C.border}`,background:type===t?C.accentGlow:"transparent",color:type===t?C.accent:C.t3,cursor:"pointer",fontFamily:"'Syne',sans-serif",fontSize:11,fontWeight:700}}>{t}</button>)}</div>
        <div style={{display:"flex",gap:6,marginBottom:8}}>{["Mineur","Majeur","Critique"].map(s=><button key={s} onClick={()=>setSev(s)} style={{flex:1,padding:"7px",borderRadius:8,border:`1px solid ${sev===s?(s==="Critique"?C.red:s==="Majeur"?C.accent:C.green):C.border}`,background:sev===s?(s==="Critique"?C.redDim:s==="Majeur"?C.accentGlow:C.greenDim):"transparent",color:sev===s?(s==="Critique"?C.red:s==="Majeur"?C.accent:C.green):C.t3,cursor:"pointer",fontFamily:"'Syne',sans-serif",fontSize:11,fontWeight:700}}>{s}</button>)}</div>
        <textarea value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Description..." style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:"10px 12px",color:C.t1,fontSize:13,minHeight:70,outline:"none",resize:"vertical",marginBottom:8}}/>
        <Btn onClick={add} full disabled={load||!desc.trim()}>{load?"Analyse IA...":"Signaler + Conseil IA"}</Btn>
        {aiAdv&&<div style={{marginTop:10,padding:12,background:`${C.orange}0d`,borderRadius:8,border:`1px solid ${C.orange}30`,fontSize:12,lineHeight:1.7}}><div style={{fontSize:11,fontWeight:700,color:C.orange,marginBottom:5}}>💡 Actions recommandées</div>{aiAdv}</div>}
      </Card>
      {(data.incidents||[]).map(inc=>(<Card key={inc.id} style={{marginBottom:8,opacity:inc.resolved?.5:1}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}><div style={{flex:1}}><div style={{fontWeight:700,fontSize:13}}>{inc.type} — {inc.desc}</div><div style={{fontSize:11,color:C.t3,marginTop:3}}>{new Date(inc.time).toLocaleString("fr-FR")}</div></div><div style={{display:"flex",gap:6,alignItems:"center"}}><Pill color={inc.severity==="Critique"?C.red:inc.severity==="Majeur"?C.accent:C.green}>{inc.severity}</Pill>{!inc.resolved&&<Btn onClick={()=>resolve(inc.id)} small variant="ghost">✓</Btn>}</div></div></Card>))}
    </div>
  );
};

// ─── ADMIN CONFIG ─────────────────────────────────────────────────
const AdminConfig = ({data,setData})=>{
  const s=data.settings;
  const upd=(k,v)=>setData(prev=>({...prev,settings:{...prev.settings,[k]:v}}));
  const updC=(day,v)=>setData(prev=>({...prev,settings:{...prev.settings,coversByDay:{...prev.settings.coversByDay,[day]:parseInt(v)||0}}}));
  return(
    <div>
      <div style={{fontSize:18,fontWeight:800,marginBottom:14}}>⚙️ Configuration</div>
      <Card style={{marginBottom:16}}>
        <div style={{fontSize:13,fontWeight:700,color:C.accent,marginBottom:10}}>Restaurant</div>
        <FInput label="Nom" value={s.restaurantName} onChange={v=>upd("restaurantName",v)}/>
        <div style={{fontSize:13,fontWeight:700,color:C.accent,marginBottom:10,marginTop:10}}>Détection automatique des services</div>
        {[{l:"Déjeuner commence",k:"lunchStart"},{l:"Déjeuner se termine",k:"lunchEnd"},{l:"Dîner commence",k:"dinnerStart"}].map(f=>(
          <div key={f.k} style={{marginBottom:12}}><div style={{fontSize:10,color:C.t3,marginBottom:4,fontWeight:700,textTransform:"uppercase",letterSpacing:1}}>{f.l}</div><div style={{display:"flex",alignItems:"center",gap:8}}><input type="range" min={0} max={24} value={s[f.k]} onChange={e=>upd(f.k,parseInt(e.target.value))} style={{flex:1}}/><span className="mono" style={{fontSize:13,color:C.accent,width:30}}>{String(s[f.k]).padStart(2,"0")}h</span></div></div>
        ))}
      </Card>
      <Card><div style={{fontSize:13,fontWeight:700,color:C.accent,marginBottom:10}}>Couverts par jour</div>{Object.entries(s.coversByDay).map(([day,c])=>(<div key={day} style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}><div className="mono" style={{width:28,fontSize:11,color:C.t3,fontWeight:700}}>{day.toUpperCase()}</div><input type="range" min={0} max={200} value={c} onChange={e=>updC(day,e.target.value)} style={{flex:1}}/><div className="mono" style={{fontSize:12,color:C.t1,width:48,textAlign:"right"}}>{c} cov</div></div>))}</Card>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
// ROOT
// ═══════════════════════════════════════════════════════════════════
export default function App() {
  const [data,setRaw]=useState(load);
  const [user,setUser]=useState(null);
  const [service,setService]=useState(()=>detectService(load().settings));

  const setData=useCallback(upd=>{
    setRaw(prev=>{const next=typeof upd==="function"?upd(prev):upd;persist(next);return next;});
  },[]);

  const covers=data.settings.coversByDay[todayKey()]||0;

  return(
    <>
      <style>{css}</style>
      {!user?(
        <Login staff={data.staff} onLogin={setUser} service={service} setService={setService} settings={data.settings}/>
      ):user.isAdmin||user.role==="Manager"?(
        <AdminPanel data={data} setData={setData} service={service} covers={covers} onLogout={()=>setUser(null)}/>
      ):(
        <StaffJourney user={user} data={data} setData={setData} service={service} covers={covers}/>
      )}
    </>
  );
}
