import type { KategorieId } from "./kategorie";
import { normalizuj } from "./text";
import { DATA_EN } from "./katalog-data-en";
import { aktualniJazyk, type Jazyk } from "./preklad";

// Katalog běžně kupovaných věcí: obecné názvy bez značek, emoji a kategorie.
// Struktura podle sortimentu velkých e-shopů s potravinami (Rohlík a spol.), data vlastní.
// Slouží k tomu, aby položka dostala emoji a rovnou se zařadila do kategorie.
// Formát řádku: Název|emoji|další tvary a synonyma oddělená čárkou

const DATA: Record<KategorieId, string> = {
  ovoce_zelenina: `
Jablka|🍎|jablko,jablicka
Hrušky|🍐|hruska
Banány|🍌|banan
Pomeranče|🍊|pomeranc
Mandarinky|🍊|mandarinka,klementinky,klementinka
Citrony|🍋|citron
Limetky|🍋|limetka
Grapefruit|🍊|grep
Hroznové víno|🍇|hrozny,vino hroznove,hroznove vino
Jahody|🍓|jahoda
Maliny|🫐|malina
Borůvky|🫐|boruvka
Ostružiny|🫐|ostruzina
Rybíz|🍇|rybiz
Třešně|🍒|tresne,tresen
Višně|🍒|visne
Meruňky|🍑|merunka
Broskve|🍑|broskev
Nektarinky|🍑|nektarinka
Švestky|🫐|svestka,slivky
Meloun|🍉|vodni meloun
Žlutý meloun|🍈|cukrovy meloun,ananasovy meloun
Ananas|🍍|
Mango|🥭|
Kiwi|🥝|
Avokádo|🥑|avokada
Granátové jablko|🍎|granatove jablko
Fíky|🍈|fik
Datle|🌴|datle cerstve
Kokos|🥥|
Rajčata|🍅|rajce,rajcata,rajcatka,cherry rajcata
Okurka|🥒|okurky,salatova okurka,hadovka
Paprika|🫑|papriky,paprika cervena,paprika zluta
Chilli papričky|🌶️|chilli,chili,feferonky,feferonka
Cibule|🧅|cibulka,cervena cibule
Jarní cibulka|🧅|jarni cibule
Česnek|🧄|cesnek
Pórek|🥬|porek
Brambory|🥔|brambora,nove brambory
Batáty|🍠|batat,sladke brambory
Mrkev|🥕|mrkve,mrkvicka
Petržel|🥕|petrzel koren,petrzelka
Celer|🥬|celer bulvovy,celerova nat,rapikat
Červená řepa|🫜|repa,cervena repa
Ředkvičky|🌸|redkvicky,redkvicka
Kedlubny|🥬|kedluben,kedlubna
Zelí|🥬|zeli bile,cervene zeli,kysane zeli
Čínské zelí|🥬|cinske zeli
Kapusta|🥬|kaderava kapusta,kale
Brokolice|🥦|brokolice
Květák|🥦|kvetak,karfiol
Růžičková kapusta|🥬|ruzickova kapusta
Cuketa|🥒|cukety
Lilek|🍆|baklazan
Dýně|🎃|dyne,hokaido
Kukuřice|🌽|kukurice klas
Hrášek|🫛|hrasek cerstvy
Fazolky|🫛|zelene fazolky
Ledový salát|🥬|ledovy salat,salat
Hlávkový salát|🥬|hlavkovy salat,salat hlavkovy
Polníček|🥬|polnicek
Rukola|🥬|rucola
Baby špenát|🥬|spenat cerstvy,baby spenat
Mix salátů|🥗|salatovy mix,mix salatu
Žampiony|🍄|zampion,houby
Hlíva ústřičná|🍄|hliva
Zázvor|🫚|zazvor
Bylinky|🌿|bylinky cerstve
Bazalka|🌿|
Petrželka nať|🌿|petrzelova nat
Pažitka|🌿|pazitka
Koriandr|🌿|
Máta|🌿|mata
Kopr|🌿|
Rozmarýn|🌿|rozmaryn
Klíčky|🌱|klicky
`,
  pecivo: `
Rohlíky|🥖|rohlik
Chléb|🍞|chleba,chlebicek,chleb kmin
Toustový chléb|🍞|toustak,toustovy chleb,tousty
Bageta|🥖|bagety
Kaiserka|🥯|kaiserky
Housky|🥯|houska
Dalamánky|🥖|dalaman,dalamanek
Croissant|🥐|croissanty,croissan,kroasan
Koláče|🥧|kolac
Buchty|🥐|buchta
Loupáky|🥐|loupak
Vánočka|🍞|vanocka
Mazanec|🍞|
Bábovka|🧁|babovka
Donuty|🍩|donut,kobliha,koblihy
Muffiny|🧁|muffin
Tortilly|🫓|tortilla,wrapy,wrap
Pita|🫓|pita chleb
Knäckebrot|🍘|knackebrot,krehky chleb
Rýžové chlebíčky|🍘|ryzove chlebicky
Strouhanka|🍞|
Pizza těsto|🍕|testo na pizzu
Listové těsto|🥐|listove testo
Piškoty|🍪|piskoty
Perník|🍪|pernik
`,
  mlecne: `
Mléko|🥛|mliko,mleko polotucne,mleko plnotucne,trvanlive mleko
Rostlinné mléko|🥛|ovesne mleko,mandlove mleko,sojove mleko,ovesne napoj
Kefír|🥛|kefir
Acidofilní mléko|🥛|acidko,acidofilni mleko
Podmáslí|🥛|podmasli
Jogurt|🥣|jogurty,bily jogurt,ovocny jogurt,recky jogurt
Skyr|🥣|
Tvaroh|🥣|tvarohy,mekky tvaroh,tvrdy tvaroh
Tvarohový dezert|🍮|tvarohovy dezert,termix
Pudink|🍮|pudinky
Smetana|🥛|smetana na vareni,smetana ke slehani,slehacka
Zakysaná smetana|🥛|zakysana smetana,zakysanka
Crème fraîche|🥛|creme fraiche
Šlehačka ve spreji|🥛|slehacka sprej
Máslo|🧈|masla,maslo
Margarín|🧈|margarin,rama,tuk na peceni
Vejce|🥚|vajicka,vajicko,vajca
Mléčná rýže|🍚|mlecna ryze
Žervé|🧀|zerve,cerstvy syr
`,
  maso: `
Kuřecí prsa|🍗|kureci prsa,kureci prso,kureci prsni rizky,kureci filety
Kuřecí stehna|🍗|kureci stehna,kureci stehno,kureci stehynka,stehynka
Kuřecí křídla|🍗|kureci kridla
Celé kuře|🐔|kure,kurata
Krůtí maso|🦃|kruti,kruti prsa
Vepřová krkovice|🥩|krkovice,veprova krkovice
Vepřová plec|🥩|veprova plec,plec
Vepřová kotleta|🥩|kotlety,veprova panenka,panenka
Vepřový bůček|🥓|bucek
Hovězí maso|🥩|hovezi,hovezi zadni,hovezi predni,hovezi licka
Hovězí steak|🥩|steak,steaky,rostenec
Mleté maso|🥩|mlete maso,mlete hovezi,mlete veprove
Kachna|🦆|kachni prsa
Králík|🐇|kralik
Jehněčí|🐑|jehneci
Klobásy|🌭|klobasa,klobasky
Párky|🌭|parek,parky,vinerky
Špekáčky|🌭|spekacek,spekacky
Slanina|🥓|anglicka slanina
Šunka|🍖|sunky,sunka nejvyssi jakosti,kureci sunka
Salám|🍖|salamy,vysocina,cabajka
Debrecínka|🍖|debrecinka
Tlačenka|🍖|tlacenka
Paštika|🥫|pastika
Losos|🐟|lososa,losos filet,uzeny losos
Treska|🐟|treskovy filet
Pstruh|🐟|
Kapr|🐟|
Tuňák|🐟|tunak,tunak v konzerve
Krevety|🦐|kreveta
Mořské plody|🦑|morske plody
Sardinky|🐟|sardinky v oleji
Rybí prsty|🐟|rybi prsty
`,
  syry: `
Sýr|🧀|syry
Eidam|🧀|eidam platky
Gouda|🧀|
Ementál|🧀|emental
Čedar|🧀|cedar,cheddar
Parmazán|🧀|parmazan,grana padano
Mozzarella|🧀|mozarela,mozzarela
Niva|🧀|plisnovy syr,gorgonzola
Hermelín|🧀|hermelin,camembert,brie
Balkánský sýr|🧀|balkansky syr,feta,salatovy syr
Cottage|🧀|cottage cheese
Ricotta|🧀|
Mascarpone|🧀|
Tavený sýr|🧀|taveny syr,taveny syry,lucina,smetanovy syr
Strouhaný sýr|🧀|strouhany syr
Olomoucké tvarůžky|🧀|tvaruzky
Hummus|🫘|humus
Pomazánka|🥪|pomazanky,pomazankove maslo
Olivy|🫒|oliva,olivy cerne,olivy zelene
Pesto|🌿|
Saláty lahůdkové|🥗|vlasky salat,bramborovy salat,lahudkovy salat
Chlebíčky|🥪|chlebicky
`,
  trvanlive: `
Těstoviny|🍝|testoviny,spagety,spaghetti,penne,fusilli,kolinka,vretena,lasagne,makarony,nudle
Rýže|🍚|ryze,ryze jasminova,ryze basmati,ryze arborio,risotova ryze
Kuskus|🍚|kuskus,couscous
Bulgur|🍚|
Quinoa|🍚|kinoa
Jáhly|🍚|jahly
Pohanka|🍚|
Ovesné vločky|🥣|vlocky,ovesne vlocky
Müsli|🥣|musli,granola
Cornflakes|🥣|kukuricne lupinky,cerealie,lupinky
Mouka|🌾|mouka hladka,mouka polohruba,mouka hruba,mouka celozrnna
Cukr|🍬|cukr krupice,cukr moucka,moucka,trtinovy cukr
Sůl|🧂|sul
Pepř|🧂|pepr
Koření|🧂|koreni,paprika mleta,kmin,majoranka,oregano,skorice,bobkovy list
Droždí|🍞|drozdi,susene drozdi
Prášek do pečiva|🍞|prasek do peciva,kypridlo
Vanilkový cukr|🍬|vanilkovy cukr
Kakao|🍫|kakao na peceni
Med|🍯|
Džem|🍓|dzem,marmelada,povidla
Nutella|🍫|cokoladova pomazanka,orisková pomazanka
Arašídové máslo|🥜|arasidove maslo
Olej|🫗|slunecnicovy olej,repkovy olej,olej na smazeni
Olivový olej|🫒|olivovy olej
Ocet|🫗|ocet,balzamikovy ocet,balsamico
Kečup|🥫|kecup,ketchup
Hořčice|🌭|horcice
Majonéza|🥚|majoneza,tatarka,tatarska omacka
Sójová omáčka|🥢|sojovka,sojova omacka
Rajčatový protlak|🥫|protlak,pasirovana rajcata,rajcata v konzerve,drcena rajcata
Omáčka na těstoviny|🥫|omacka na testoviny,boloneza
Kokosové mléko|🥥|kokosove mleko
Vývar|🍲|bujon,kostky na vyvar,vyvar
Instantní polévka|🍜|polevka,instantni polevka,pytlikova polevka
Luštěniny|🫘|lustenina
Čočka|🫘|cocka
Fazole|🫘|fazole v konzerve,cervene fazole
Cizrna|🫘|
Hrách|🫛|hrach,pulky hrachu
Kukuřice v konzervě|🌽|kukurice konzerva,kukurice sterilovana
Konzervy|🥫|konzerva,konzervy
Sterilované okurky|🥒|kyselé okurky,kysele okurky,okurky sterilovane,cornichons
Ořechy|🥜|orechy,vlasske orechy,lieskove orechy
Mandle|🥜|
Kešu|🥜|kesu
Arašídy|🥜|arasidy,burske orisky
Semínka|🌻|seminka,slunecnicova seminka,dynova seminka,chia,lnene seminko
Rozinky|🍇|rozinky
Sušené ovoce|🍑|susene ovoce,susene svestky,susene merunky
Káva|☕|kava,zrnkova kava,mleta kava,kapsle,kavove kapsle
Instantní káva|☕|instantni kava
Čaj|🍵|caj,caje,zeleny caj,cerny caj,ovocny caj,bylinkovy caj
Kešu máslo|🥜|kesu maslo
Strouhaný kokos|🥥|kokos strouhany
Želatina|🍮|zelatina
`,
  sladkosti: `
Čokoláda|🍫|cokolada,cokolady,mlecna cokolada,horka cokolada
Bonbony|🍬|bonbon,lizatka,lizatko
Gumové bonbony|🍬|gumidci,gumove bonbony,medvidci
Sušenky|🍪|susenky,susenka
Oplatky|🧇|oplatka,tatranky
Tyčinky|🍫|tycinka,tycinky,musli tycinky,proteinove tycinky
Chipsy|🥔|chipsy,chips,brambůrky,bramburky
Tyčinky slané|🥨|slane tycinky,preclíky,precliky,precle
Krekry|🍘|krekry,kreker
Popcorn|🍿|
Zmrzlinové kornoutky|🍦|kornoutky
Dort|🎂|dorty,dortik
Zákusky|🍰|zakusky,zakusek,vetrnik,laskonky
Perníčky|🍪|pernicky
Marcipán|🍬|marcipan
Žvýkačky|🫧|zvykacky,zvykacka
Rýžové chlebíčky v čokoládě|🍫|
`,
  mrazene: `
Zmrzlina|🍦|zmrzliny,nanuk,nanuky
Mražená zelenina|🧊|mrazena zelenina,mrazeny hrasek,mrazena smes
Mražené ovoce|🧊|mrazene ovoce,mrazene jahody,mrazene maliny
Hranolky|🍟|hranolky,americke brambory,krokety
Pizza mražená|🍕|pizza,mrazena pizza
Mražené ryby|🐟|mrazene ryby
Knedlíky|🥟|knedlik,houskove knedliky,bramborove knedliky
Pirohy|🥟|pirohy,ravioli,tortellini,gnocchi,noky
Led|🧊|kostky ledu
Mražené kuře|🍗|mrazene kure
`,
  napoje: `
Voda|💧|voda neperliva,voda perliva,minerálka,mineralka,mineralky,sodovka,kojenecka voda
Džus|🧃|dzus,pomerancovy dzus,jablecny dzus,dzusy
Smoothie|🥤|
Limonáda|🥤|limonada,limca,limonady
Kofola|🥤|cola,koka kola,coca cola,pepsi
Sirup|🧃|sirup,sirupy,sirup malinovy
Ledový čaj|🧋|ledovy caj,ice tea
Energetický nápoj|⚡|energetak,energy drink,redbull
Pivo|🍺|piva,lahvace,plechovky piva,nealko pivo
Víno|🍷|vino cervene,vino bile,cervene vino,bile vino,rose
Prosecco|🥂|sekt,sampanske,bohemia sekt
Rum|🥃|tuzemak
Vodka|🍸|
Gin|🍸|
Whisky|🥃|whiskey
Slivovice|🥃|slivovice,palenka
Tonik|🥤|tonic
`,
  drogerie: `
Toaletní papír|🧻|toaletak,toalak,toaletni papir,hajzlpapir
Kapesníky|🤧|kapesniky,papirove kapesniky
Papírové utěrky|🧻|kuchynske utěrky,kuchynske uterky,papirove uterky
Zubní pasta|🪥|zubni pasta,pasta na zuby
Zubní kartáček|🪥|kartacek,zubni kartacek
Dentální nit|🪥|dentalni nit,mezizubni kartacky
Ústní voda|🪥|ustni voda
Šampon|🧴|sampon,sampony
Kondicionér|🧴|kondicioner,balzam na vlasy
Sprchový gel|🧴|sprchac,sprchovy gel
Mýdlo|🧼|mydlo,tekute mydlo
Deodorant|🧴|deo,deodorant,antiperspirant
Krém|🧴|krem,krem na ruce,pletovy krem,telove mleko
Opalovací krém|🧴|opalovaci krem
Holítka|🪒|holitko,ziletky,pena na holeni
Odličovací tamponky|🧴|tamponky,odlicovaci tamponky,vatove tycinky,usni tycinky
Vložky|🩲|vlozky,slipove vlozky
Tampony|🩲|tampony
Pleny|👶|pleny,plenky,pleny pro deti
Vlhčené ubrousky|🧻|vlhcene ubrousky
Dětská výživa|👶|prikrm,detska vyziva,kasicka
Lak na vlasy|🧴|lak na vlasy,gel na vlasy
`,
  domacnost: `
Prostředek na nádobí|🧽|jar,prostredek na nadobi,saponat
Tablety do myčky|🧽|tablety do mycky,kapsle do mycky,leštidlo do mycky,sul do mycky
Prášek na praní|🧺|prasek na prani,praci prasek,praci gel,gel na prani,kapsle na prani,praci kapsle
Aviváž|🧺|avivaz
Odstraňovač skvrn|🧺|odstranovac skvrn,vanish
Čistič na koupelnu|🧴|cistic koupelny,cistic,savo,wc gel,wc blok
Čistič na okna|🪟|cistic na okna
Houbičky|🧽|houbicka,houbicky na nadobi,dratenka
Hadříky|🧽|hadrik,hadriky,mikrovlakno
Pytle na odpadky|🗑️|pytle,pytle na odpad,sacky na odpadky
Alobal|🧻|alobal
Potravinová fólie|🧻|potravinova folie,stretch folie
Pečicí papír|🧻|pecici papir
Sáčky|🛍️|sacky,sacky na svaciny,mikrotenove sacky,zip sacky
Ubrousky|🧻|ubrousky,papirove ubrousky
Baterie|🔋|baterky,baterie aa,baterie aaa
Žárovka|💡|zarovka,zarovky
Svíčky|🕯️|svicky,svicka,cajove svicky
Zápalky|🔥|zapalky,zapalovac
Krmivo pro psa|🐶|granule pro psa,krmivo pro psa,psi granule
Krmivo pro kočku|🐱|granule pro kocku,kapsicky pro kocku,kocici krmivo
Stelivo|🐱|stelivo pro kocky
`,
  lekarna: `
Paralen|💊|paracetamol,paralen
Ibuprofen|💊|ibalgin,nurofen,brufen
Léky na bolest|💊|prasky na bolest,lek na bolest
Náplasti|🩹|naplast,naplasti
Vitamíny|💊|vitaminy,vitamin c,vitamin d,magnesium,horcik,zinek
Kapky do nosu|💧|kapky do nosu,sprej do nosu,nosni sprej
Pastilky na krk|🍬|pastilky,strepsils,na krk
Sirup na kašel|🧴|sirup na kasel
Teploměr|🌡️|teplomer
Dezinfekce|🧴|dezinfekce,gel na ruce
Kondomy|📦|kondomy
`,
  ostatni: `
Květiny|💐|kvetiny,kytka,kytice
Dárek|🎁|darek,darky
Noviny|📰|noviny,casopis
`,
};

// Emoji pro položky, které katalog nezná, podle kategorie.
export const EMOJI_KATEGORIE: Record<KategorieId, string> = {
  ovoce_zelenina: "🥬",
  pecivo: "🥖",
  mlecne: "🥛",
  maso: "🥩",
  syry: "🧀",
  trvanlive: "🥫",
  sladkosti: "🍫",
  mrazene: "🧊",
  napoje: "🧃",
  drogerie: "🧴",
  domacnost: "🧽",
  lekarna: "💊",
  ostatni: "🛒",
};

export type ZaznamKatalogu = { nazev: string; emoji: string; kategorie: KategorieId };

type Klic = { slova: string[]; delka: number; z: ZaznamKatalogu };
type Index = { presne: Map<string, ZaznamKatalogu>; klice: Klic[]; cache: Map<string, ZaznamKatalogu | null> };

// Katalog pro každý jazyk zvlášť (D33), postaví se až při prvním použití.
const INDEXY: Partial<Record<Jazyk, Index>> = {};

function index(j: Jazyk = aktualniJazyk()): Index {
  const hotovy = INDEXY[j];
  if (hotovy) return hotovy;
  const presne = new Map<string, ZaznamKatalogu>();
  const klice: Klic[] = [];
  for (const [kategorie, blok] of Object.entries(j === "en" ? DATA_EN : DATA) as [KategorieId, string][]) {
    for (const radek of blok.split("\n")) {
      if (!radek.trim()) continue;
      const [nazev, emoji, aliasy = ""] = radek.split("|");
      const z: ZaznamKatalogu = { nazev: nazev.trim(), emoji: emoji.trim(), kategorie };
      for (const tvar of [nazev, ...aliasy.split(",")]) {
        const n = normalizuj(tvar);
        if (!n) continue;
        if (!presne.has(n)) presne.set(n, z);
        klice.push({ slova: n.split(" "), delka: n.length, z });
      }
    }
  }
  const novy = { presne, klice, cache: new Map<string, ZaznamKatalogu | null>() };
  INDEXY[j] = novy;
  return novy;
}

// Shoda dvou slov s ohledem na české koncovky: rohlík/rohlíky, jablko/jablka, mrkev/mrkve.
function shodaSlov(a: string, b: string): boolean {
  if (a === b) return true;
  let spolecne = 0;
  while (spolecne < a.length && spolecne < b.length && a[spolecne] === b[spolecne]) spolecne++;
  const kratsi = Math.min(a.length, b.length);
  const delsi = Math.max(a.length, b.length);
  if (spolecne < Math.max(3, kratsi - 2) || spolecne < 0.6 * delsi) return false;
  // Koncovky se liší samohláskou (jablko/jablka, mrkev/mrkve) nebo jedno slovo
  // pokračuje dál (rohlík/rohlíky). Dvě různé souhlásky znamenají jiné slovo
  // (mletý není mléko, pepř není pepsi).
  if (spolecne === kratsi) return true;
  return SAMOHLASKY.has(a[spolecne]) || SAMOHLASKY.has(b[spolecne]);
}
const SAMOHLASKY = new Set("aeiouy");

// Najde položku v katalogu podle názvu, jak ho kdo napsal („rohlíky 10“, „kuřecí prsní řízky“).
export function najdiVKatalogu(nazev: string, jazyk?: Jazyk): ZaznamKatalogu | null {
  const { presne, klice, cache } = index(jazyk);
  const n = normalizuj(nazev);
  if (cache.has(n)) return cache.get(n)!;

  let vysledek = presne.get(n) ?? null;
  if (!vysledek) {
    const slova = n.split(" ");
    let nejlepsi: { delka: number; pozice: number } | null = null;
    for (const k of klice) {
      for (let i = 0; i + k.slova.length <= slova.length; i++) {
        if (!k.slova.every((s, j) => shodaSlov(slova[i + j], s))) continue;
        // Delší shoda vyhrává („kuřecí prsa“ před „kuře“), při shodě ta dřív v názvu.
        if (!nejlepsi || k.delka > nejlepsi.delka || (k.delka === nejlepsi.delka && i < nejlepsi.pozice)) {
          nejlepsi = { delka: k.delka, pozice: i };
          vysledek = k.z;
        }
        break;
      }
    }
  }
  cache.set(n, vysledek);
  return vysledek;
}

// Položka z katalogu jazyka appky, a když tam není, z toho druhého. V jednom košíku
// může jeden psát česky s appkou v angličtině (Gabi: „Mléko“ skončilo v Ostatních).
export function zaznamPolozky(nazev: string): ZaznamKatalogu | null {
  const druhy: Jazyk = aktualniJazyk() === "en" ? "cs" : "en";
  return najdiVKatalogu(nazev) ?? najdiVKatalogu(nazev, druhy);
}

// Emoji: nejdřív katalog jazyka appky, pak toho druhého (smíšené košíky, starší položky).
export function emojiPolozky(nazev: string, kategorie: string): string {
  return zaznamPolozky(nazev)?.emoji ?? EMOJI_KATEGORIE[kategorie as KategorieId] ?? "🛒";
}

export const POCET_V_KATALOGU = new Set([...index("cs").presne.values()]).size;

// Našeptávač: položky katalogu, jejichž název nebo tvar začíná napsaným textem
// (nebo jím začíná některé slovo). Nejdřív shody od začátku názvu, pak kratší názvy.
export function hledatVKatalogu(text: string, limit = 6): ZaznamKatalogu[] {
  const n = normalizuj(text);
  if (n.length < 2) return [];
  const nalezene = new Map<ZaznamKatalogu, number>();
  for (const [tvar, z] of index().presne) {
    let skore = -1;
    if (tvar.startsWith(n)) skore = tvar === normalizuj(z.nazev) ? 0 : 1;
    else if (tvar.includes(" " + n)) skore = 2;
    if (skore < 0) continue;
    const dosavadni = nalezene.get(z);
    if (dosavadni === undefined || skore < dosavadni) nalezene.set(z, skore);
  }
  return [...nalezene.entries()]
    .sort((a, b) => a[1] - b[1] || a[0].nazev.length - b[0].nazev.length)
    .slice(0, limit)
    .map(([z]) => z);
}
