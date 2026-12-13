/* ===== CARGO EMPIRE · données du monde ===== */
const PAL={ink:'#000000',night:'#07030b',violet:'#3B0855',plum:'#852467',coral:'#FD8083',pink:'#EE227D',steel:'#498099',teal:'#30C0B7'};
const DAY_SEC=24;            // 1 jour de jeu = 24 s à ×1
const OFFLINE_CAP_H=8;       // gains hors-ligne plafonnés à 8 h
const OFFLINE_DAY_PER_H=1;   // hors-ligne : 1 jour de jeu par heure réelle

const FACTIONS={
  guild:{name:'Guilde Marchande',the:'la Guilde Marchande',de:'de la Guilde Marchande',a:'à la Guilde Marchande',short:'Guilde',col:'#FD8083',lawful:true},
  cons:{name:'Consortium',the:'le Consortium',de:'du Consortium',a:'au Consortium',short:'Consortium',col:'#498099',lawful:true},
  frat:{name:'Fraternité du Vide',the:'la Fraternité du Vide',de:'de la Fraternité du Vide',a:'à la Fraternité du Vide',short:'Fraternité',col:'#852467',lawful:false},
  build:{name:'Bâtisseurs',the:'les Bâtisseurs',de:'des Bâtisseurs',a:'aux Bâtisseurs',short:'Bâtisseurs',col:'#30C0B7',lawful:true},
  free:{name:'Ports libres',the:'les Ports libres',de:'des Ports libres',a:'aux Ports libres',short:'Libres',col:'#b9a6c9',lawful:false}};

// systèmes : coordonnées carte (unités), faction, population, ressources minables
const SYS=[
 {id:'prime',name:'Néon Prime',x:100,y:190,fac:'guild',pop:9,res:[],tint:'#EE227D',ring:true,
  st:[['halo','Station Halo'],['vega','Dock Vega'],['relais_p','Relais Prime']]},
 {id:'kest',name:'Kestrel',x:240,y:72,fac:'cons',pop:5,res:['ice'],tint:'#30C0B7',st:[['givre','Port Givre'],['banquise','Banquise']]},
 {id:'ombra',name:'Ombra',x:240,y:300,fac:'free',pop:6,res:['ore','gas'],tint:'#FD8083',st:[['forge','Forge Rouille'],['puits','Puits Cendre']]},
 {id:'vesper',name:'Vesper',x:400,y:190,fac:'guild',pop:7,res:[],tint:'#30C0B7',st:[['jardin','Jardin Vesper'],['serre','Serre Orbitale']]},
 {id:'thal',name:'Thalassa',x:100,y:330,fac:'cons',pop:5,res:['ice','gas'],tint:'#498099',st:[['abysse','Port Abysse'],['relais_t','Relais Thalassa']]},
 {id:'corvus',name:'Corvus',x:470,y:62,fac:'frat',pop:4,res:['crystal'],tint:'#852467',ring:true,st:[['sanct','Sanctuaire Corvus'],['fouilles','Camp des Fouilles']]},
 {id:'veil',name:'Le Voile',x:170,y:400,fac:'free',pop:3,res:['ore','crystal'],tint:'#852467',st:[['repaire','Repaire du Voile']]},
 {id:'lumen',name:'Lumen',x:565,y:150,fac:'build',pop:3,res:['crystal','gas'],tint:'#FD8083',ring:true,st:[['havre','Havre de Lumen']]},
 {id:'cendre',name:'Cendrelune',x:360,y:380,fac:'cons',pop:4,res:['ore'],tint:'#498099',st:[['fonderie','Fonderie Cendrelune']]},
 {id:'aube',name:'Aube-Noire',x:560,y:300,fac:'build',pop:3,res:['gas','ice'],tint:'#30C0B7',st:[['phare','Phare d\'Aube']]},
 {id:'nadir',name:'Nadir',x:680,y:220,fac:'frat',pop:2,res:['crystal','ore'],tint:'#EE227D',st:[['nadir_st','Bastion Nadir']]},
 {id:'orfeu',name:'Orfeu',x:650,y:400,fac:'guild',pop:5,res:[],tint:'#FD8083',ring:true,st:[['orfeu_st','Marché d\'Orfeu']]}];
const LINKS=[['prime','kest'],['prime','ombra'],['kest','vesper'],['ombra','vesper'],['prime','thal'],['ombra','thal'],['kest','corvus'],['vesper','corvus'],
 ['ombra','veil'],['thal','veil'],['corvus','lumen'],['veil','cendre'],['ombra','cendre'],['vesper','lumen'],['vesper','aube'],['cendre','aube'],
 ['lumen','nadir'],['aube','nadir'],['aube','orfeu'],['cendre','orfeu']];

const GOODS={
  food:{name:'Vivres',base:40,ill:false},
  meds:{name:'Médicaments',base:95,ill:false},
  chips:{name:'Puces quantiques',base:160,ill:false},
  silk:{name:'Soieries stellaires',base:230,ill:false},
  he3:{name:'Hélium-3',base:120,ill:false},
  ore:{name:'Minerai',base:30,ill:false,raw:true},
  ice:{name:'Glace',base:22,ill:false,raw:true},
  gas:{name:'Gaz rares',base:55,ill:false,raw:true},
  crystal:{name:'Cristaux de données',base:140,ill:false,raw:true},
  alloy:{name:'Alliages',base:90,ill:false},
  arms:{name:'Armes',base:320,ill:true},
  stims:{name:'Stimulants',base:260,ill:true}};
// usines : entrée -> sortie
const RECIPES={alloy:{in:'ore',ratio:2,name:'Fonderie d\'alliages'},he3:{in:'gas',ratio:2,name:'Raffinerie d\'hélium-3'},chips:{in:'crystal',ratio:2,name:'Fabrique de puces'},food:{in:'ice',ratio:1.5,name:'Fermes hydroponiques'}};

// vaisseaux (noms de l'univers Cargo Quest)
const MODELS={
  kestrel:{name:'Kestrel',maker:'Halo Works',role:'Coursier',price:90000,cargo:12,pax:4,speed:1.35,rel:0.9,upkeep:180,stealth:0.35,mine:0,col:'#30C0B7'},
  workhorse:{name:'Workhorse',maker:'Kael & Fils',role:'Cargo moyen',price:160000,cargo:40,pax:0,speed:1.0,rel:1.0,upkeep:300,stealth:0.1,mine:0,col:'#FD8083'},
  lumen:{name:'Lumen',maker:'Bâtisseurs',role:'Navette passagers',price:140000,cargo:4,pax:60,speed:1.15,rel:1.0,upkeep:320,stealth:0.05,mine:0,col:'#30C0B7'},
  scrapclaw:{name:'Scrapclaw',maker:'Forge Rouille',role:'Minier',price:150000,cargo:30,pax:0,speed:0.85,rel:0.85,upkeep:280,stealth:0.1,mine:9,col:'#FD8083'},
  voidstalker:{name:'Voidstalker',maker:'Atelier du Voile',role:'Rapide et discret',price:240000,cargo:18,pax:2,speed:1.5,rel:0.85,upkeep:420,stealth:0.75,mine:0,col:'#852467',tech:'stealth'},
  hauler:{name:'Hauler',maker:'Kael & Fils',role:'Gros cargo',price:380000,cargo:110,pax:0,speed:0.85,rel:1.0,upkeep:620,stealth:0.05,mine:0,col:'#498099',tech:'bigholds'},
  crown:{name:'Crown',maker:'Halo Works',role:'Paquebot',price:520000,cargo:10,pax:240,speed:1.0,rel:1.05,upkeep:900,stealth:0,mine:0,col:'#EE227D',tech:'liners'},
  goliath:{name:'Goliath',maker:'Chantiers Vega',role:'Super-cargo',price:900000,cargo:260,pax:0,speed:0.75,rel:1.1,upkeep:1300,stealth:0,mine:0,col:'#498099',tech:'megaholds'},
  astrum:{name:'Astrum',maker:'Bâtisseurs',role:'Minier lourd',price:620000,cargo:80,pax:0,speed:0.8,rel:1.05,upkeep:850,stealth:0,mine:26,col:'#30C0B7',tech:'deepmine'}};

const TRAITS={
  prudent:['Prudent','−30 % d\'incidents'],fonceur:['Fonceur','Trajets 12 % plus rapides, plus d\'incidents'],econome:['Économe','Salaire −20 %'],
  charmeur:['Charmeur','Recettes passagers +15 %'],passeur:['Passeur','Contrebande : contrôles −35 %'],mecano:['Mécano','Usure −35 %'],
  raleur:['Râleur','Moral qui baisse vite'],fidele:['Fidèle','Moral solide, ne part pas'],star:['Vedette','Recettes +8 %, exige plus'],tete:['Tête brûlée','Pirates : se défend, parfois trop']};
const FIRST=['Mira','Joss','Talia','Brek','Nadia','Oskar','Lune','Pavel','Sasha','Iris','Dario','Kenji','Zoé','Malo','Yara','Ivo','Nell','Rafe','Suki','Gaspard','Ada','Teo','Nima','Brann','Lior','Esme','Hugo','Inès'];
const LAST=['Varn','Okafor','Lind','Morel','Castell','Ruiz','Vega','Novak','Hale','Duret','Sato','Kowal','Blanc','Ferro','Moss','Achour','Brun','Laine'];

// infrastructures
const INFRA={
  hangar:{name:'Hangar',desc:'+3 places de flotte',cost:120000,upkeep:200,once:false,hqOnly:false},
  depot:{name:'Dépôt',desc:'Stocke minerai et production, vend au marché local',cost:90000,upkeep:120,once:true},
  mine:{name:'Concession minière',desc:'Extrait 120 t/j de la ressource locale',cost:200000,upkeep:260,once:false,needs:'depot',needRes:true},
  factory:{name:'Usine',desc:'Transforme 140 t/j de matières premières en produits',cost:260000,upkeep:340,once:false,needs:'depot'},
  workshop:{name:'Atelier de réparation',desc:'Révisions 2× plus rapides et −40 % ici',cost:150000,upkeep:180,once:true},
  station:{name:'Station privée',desc:'+25 % sur les contrats d\'ici, loyers passagers, influence',cost:1400000,upkeep:1500,once:true}};

// recherche
const TECH=[
 {id:'engines',name:'Moteurs à plasma',desc:'Vitesse +10 %',cost:60,pre:[]},
 {id:'holds',name:'Soutes modulaires',desc:'Capacité cargo +15 %',cost:60,pre:[]},
 {id:'predict',name:'Maintenance prédictive',desc:'Pannes −40 %',cost:80,pre:[]},
 {id:'training',name:'Académie de pilotes',desc:'Moral +10, XP ×1,5',cost:70,pre:[]},
 {id:'shields',name:'Boucliers de convoi',desc:'Attaques pirates −45 %',cost:110,pre:['engines']},
 {id:'stealth',name:'Brouilleurs',desc:'Débloque le Voidstalker, contrôles −25 %',cost:120,pre:['shields']},
 {id:'bigholds',name:'Coques lourdes',desc:'Débloque le Hauler',cost:100,pre:['holds']},
 {id:'megaholds',name:'Chantiers orbitaux',desc:'Débloque le Goliath',cost:260,pre:['bigholds']},
 {id:'liners',name:'Lignes de prestige',desc:'Débloque le Crown, passagers +10 %',cost:140,pre:['training']},
 {id:'deepmine',name:'Forage profond',desc:'Extraction +40 %, débloque l\'Astrum',cost:160,pre:['holds']},
 {id:'automate',name:'Usines automatisées',desc:'Production ×1,5',cost:180,pre:['deepmine']},
 {id:'brokers',name:'Courtiers',desc:'Récompenses des contrats +8 %',cost:150,pre:['training']},
 {id:'dispatch',name:'Répartiteur IA',desc:'Pilotes auto : meilleurs choix, trajets à vide −30 %',cost:200,pre:['brokers','predict']},
 {id:'lobby',name:'Lobbying',desc:'Réputation des factions +50 %',cost:170,pre:['brokers']}];

const RIVALS_DEF=[
 {id:'vega',name:'Consortium Vega',col:'#30C0B7',home:'corvus',zone:['corvus','kest','lumen','nadir'],aggr:0.7,cash:4e6,ships:7},
 {id:'kael',name:'Kael Logistique',col:'#498099',home:'thal',zone:['thal','veil','cendre','ombra'],aggr:0.5,cash:2.6e6,ships:5},
 {id:'orfeu',name:'Maison d\'Orfeu',col:'#FD8083',home:'orfeu',zone:['orfeu','aube','vesper'],aggr:0.4,cash:3.2e6,ships:6}];

const SCENARIOS=[
 {id:'s1',name:'L\'héritage d\'Ada',sub:'Chapitre 1',desc:'Ada t\'a laissé un vieux Workhorse et une licence de transport. Fais-en une vraie compagnie.',
  goal:'Atteindre 3 M cr de valeur d\'entreprise',limit:365,cash:220000,ships:['workhorse'],hq:'prime',rivals:['vega','kael'],
  check:g=>coValue()>=3e6,prog:g=>Math.min(1,coValue()/3e6),progTxt:()=>fmtCr(coValue())+' / 3 M cr'},
 {id:'s2',name:'La guerre des prix',sub:'Chapitre 2',desc:'Le Consortium Vega tient le nord. Prends-lui Corvus, Lumen et Kestrel.',
  goal:'Être n°1 des parts de marché à Corvus, Lumen et Kestrel pendant 30 jours',limit:540,cash:900000,ships:['workhorse','workhorse','kestrel'],hq:'vesper',rivals:['vega','orfeu'],
  check:g=>g.flags.s2streak>=30,prog:g=>Math.min(1,(g.flags.s2streak||0)/30),progTxt:g=>(g.flags.s2streak||0)+' / 30 jours en tête'},
 {id:'s3',name:'Le grand rachat',sub:'Chapitre 3',desc:'Kael Logistique vacille. Rachète plus de la moitié de ses actions avant tout le monde.',
  goal:'Prendre le contrôle de Kael Logistique',limit:730,cash:2500000,ships:['hauler','workhorse','lumen','kestrel'],hq:'ombra',rivals:['kael','vega','orfeu'],
  check:g=>!!g.flags.took_kael,prog:g=>{const r=g.rivals.find(r=>r.id==='kael');return r?Math.min(1,r.ownedByPlayer/0.5):1;},progTxt:g=>{const r=g.rivals.find(r=>r.id==='kael');return r?Math.round(r.ownedByPlayer*100)+' % / 51 % des actions':'Racheté'}}];
