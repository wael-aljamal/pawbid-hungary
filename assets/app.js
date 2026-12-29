"use strict";

const STORAGE_KEY = "pawbid-hungary-v1";
const LANGUAGE_KEY = "pawbid-language";

const countries = [
  ["HU", {en:"Hungary", hu:"Magyarország", ar:"المجر"}],
  ["AT", {en:"Austria", hu:"Ausztria", ar:"النمسا"}],
  ["DE", {en:"Germany", hu:"Németország", ar:"ألمانيا"}],
  ["SK", {en:"Slovakia", hu:"Szlovákia", ar:"سلوفاكيا"}],
  ["RO", {en:"Romania", hu:"Románia", ar:"رومانيا"}],
  ["RS", {en:"Serbia", hu:"Szerbia", ar:"صربيا"}],
  ["HR", {en:"Croatia", hu:"Horvátország", ar:"كرواتيا"}],
  ["UA", {en:"Ukraine", hu:"Ukrajna", ar:"أوكرانيا"}],
  ["SY", {en:"Syria", hu:"Szíria", ar:"سوريا"}],
  ["AE", {en:"United Arab Emirates", hu:"Egyesült Arab Emírségek", ar:"الإمارات"}],
  ["GB", {en:"United Kingdom", hu:"Egyesült Királyság", ar:"المملكة المتحدة"}],
  ["US", {en:"United States", hu:"Egyesült Államok", ar:"الولايات المتحدة"}]
];

const hungarianCities = ["Budapest","Debrecen","Szeged","Miskolc","Pécs","Győr","Nyíregyháza","Kecskemét","Székesfehérvár","Szombathely","Érd","Szolnok","Tatabánya","Kaposvár","Veszprém","Békéscsaba","Zalaegerszeg","Sopron","Eger","Nagykanizsa","Dunakeszi","Hódmezővásárhely","Dunaújváros","Szigetszentmiklós","Cegléd","Baja","Salgótarján","Mosonmagyaróvár","Gödöllő","Vác","Pápa","Gyöngyös","Ajka","Ózd","Szekszárd","Esztergom","Hajdúböszörmény","Kiskunfélegyháza","Kazincbarcika","Orosháza","Szentendre","Szentes","Makó","Keszthely","Paks","Fót","Balatonfüred","Siófok"];

// All 19 Hungarian counties and the capital, which is also a county. Names are proper nouns
// and stay the same in every language. Other countries use a free text region until we have
// a verified list for them, so no place data is invented.
const hungarianCounties = ["Bács-Kiskun","Baranya","Békés","Borsod-Abaúj-Zemplén","Budapest","Csongrád-Csanád","Fejér","Győr-Moson-Sopron","Hajdú-Bihar","Heves","Jász-Nagykun-Szolnok","Komárom-Esztergom","Nógrád","Pest","Somogy","Szabolcs-Szatmár-Bereg","Tolna","Vas","Veszprém","Zala"];
const cityCounty = {
  "Budapest":"Budapest","Debrecen":"Hajdú-Bihar","Szeged":"Csongrád-Csanád","Miskolc":"Borsod-Abaúj-Zemplén","Pécs":"Baranya","Győr":"Győr-Moson-Sopron",
  "Nyíregyháza":"Szabolcs-Szatmár-Bereg","Kecskemét":"Bács-Kiskun","Székesfehérvár":"Fejér","Szombathely":"Vas","Érd":"Pest","Szolnok":"Jász-Nagykun-Szolnok",
  "Tatabánya":"Komárom-Esztergom","Kaposvár":"Somogy","Veszprém":"Veszprém","Békéscsaba":"Békés","Zalaegerszeg":"Zala","Sopron":"Győr-Moson-Sopron",
  "Eger":"Heves","Nagykanizsa":"Zala","Dunakeszi":"Pest","Hódmezővásárhely":"Csongrád-Csanád","Dunaújváros":"Fejér","Szigetszentmiklós":"Pest",
  "Cegléd":"Pest","Baja":"Bács-Kiskun","Salgótarján":"Nógrád","Mosonmagyaróvár":"Győr-Moson-Sopron","Gödöllő":"Pest","Vác":"Pest","Pápa":"Veszprém",
  "Gyöngyös":"Heves","Ajka":"Veszprém","Ózd":"Borsod-Abaúj-Zemplén","Szekszárd":"Tolna","Esztergom":"Komárom-Esztergom","Hajdúböszörmény":"Hajdú-Bihar",
  "Kiskunfélegyháza":"Bács-Kiskun","Kazincbarcika":"Borsod-Abaúj-Zemplén","Orosháza":"Békés","Szentendre":"Pest","Szentes":"Csongrád-Csanád","Makó":"Csongrád-Csanád",
  "Keszthely":"Zala","Paks":"Tolna","Fót":"Pest","Balatonfüred":"Veszprém","Siófok":"Somogy"
};
// Approximate coordinates of the listed Hungarian cities, used only when the visitor taps
// "Use my location" to pick the nearest county and city. Nothing is sent anywhere.
const hungarianCoords = {
  "Budapest":[47.4979,19.0402],"Debrecen":[47.5316,21.6273],"Szeged":[46.2530,20.1414],"Miskolc":[48.1035,20.7784],"Pécs":[46.0727,18.2323],
  "Győr":[47.6875,17.6504],"Nyíregyháza":[47.9554,21.7167],"Kecskemét":[46.8964,19.6897],"Székesfehérvár":[47.1860,18.4221],"Szombathely":[47.2307,16.6218],
  "Érd":[47.3919,18.9136],"Szolnok":[47.1621,20.1825],"Tatabánya":[47.5846,18.3937],"Kaposvár":[46.3594,17.7968],"Veszprém":[47.0929,17.9086],
  "Békéscsaba":[46.6736,21.0877],"Zalaegerszeg":[46.8417,16.8416],"Sopron":[47.6817,16.5845],"Eger":[47.9025,20.3772],"Nagykanizsa":[46.4590,16.9910],
  "Dunakeszi":[47.6326,19.1386],"Hódmezővásárhely":[46.4181,20.3292],"Dunaújváros":[46.9619,18.9355],"Szigetszentmiklós":[47.3466,19.0479],"Cegléd":[47.1726,19.7983],
  "Baja":[46.1746,18.9564],"Salgótarján":[48.1035,19.8079],"Mosonmagyaróvár":[47.8700,17.2680],"Gödöllő":[47.5965,19.3595],"Vác":[47.7759,19.1347],
  "Pápa":[47.3301,17.4674],"Gyöngyös":[47.7826,19.9237],"Ajka":[47.1019,17.5565],"Ózd":[48.2167,20.2917],"Szekszárd":[46.3500,18.7038],
  "Esztergom":[47.7859,18.7406],"Hajdúböszörmény":[47.6725,21.5090],"Kiskunfélegyháza":[46.7122,19.8445],"Kazincbarcika":[48.2532,20.6208],"Orosháza":[46.5667,20.6667],
  "Szentendre":[47.6694,19.0756],"Szentes":[46.6589,20.2622],"Makó":[46.2167,20.4833],"Keszthely":[46.7681,17.2432],"Paks":[46.6265,18.8563],
  "Fót":[47.6179,19.1897],"Balatonfüred":[46.9585,17.8895],"Siófok":[46.9041,18.0580]
};
const timezoneCountries = {
  "Europe/Budapest":"HU","Europe/Vienna":"AT","Europe/Berlin":"DE","Europe/Bratislava":"SK","Europe/Bucharest":"RO","Europe/Belgrade":"RS","Europe/Zagreb":"HR",
  "Europe/Kyiv":"UA","Europe/Kiev":"UA","Asia/Damascus":"SY","Asia/Dubai":"AE","Europe/London":"GB","America/New_York":"US","America/Chicago":"US","America/Denver":"US","America/Los_Angeles":"US"
};
const languageCountries = {hu:"HU",sk:"SK",ro:"RO",hr:"HR",sr:"RS",uk:"UA",de:"DE"};
const DEFAULT_COUNTRY = "HU";
const COUNTRY_KEY = "pawbid-country";
// Country suggestion without any permission popup: browser timezone first, then interface language,
// then the launch market. The visitor can always change it and the manual choice is remembered.
function detectCountry(info) {
  const timezone = cleanText(info?.timezone);
  const language = cleanText(info?.language).toLowerCase().split("-")[0];
  if (timezone && timezoneCountries[timezone]) return timezoneCountries[timezone];
  if (language && languageCountries[language]) return languageCountries[language];
  return DEFAULT_COUNTRY;
}
function browserCountry() {
  let timezone = "";
  let language = "";
  try { timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch {}
  try { language = typeof navigator !== "undefined" ? (navigator.language || "") : ""; } catch {}
  return detectCountry({timezone, language});
}
function preferredCountry() {
  const saved = cleanText(localStorage.getItem(COUNTRY_KEY)).toUpperCase();
  return countries.some(([code]) => code === saved) ? saved : browserCountry();
}
function rememberCountry(code) {
  const value = cleanText(code).toUpperCase();
  if (countries.some(([id]) => id === value)) localStorage.setItem(COUNTRY_KEY, value);
}
function countyForCity(city) { return cityCounty[cleanText(city)] || ""; }
function distanceKm(a, b) {
  const toRad = value => value * Math.PI / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(h)));
}
function nearestHungarianPlace(latitude, longitude) {
  let best = null;
  Object.entries(hungarianCoords).forEach(([city, coords]) => {
    const km = distanceKm([latitude, longitude], coords);
    if (!best || km < best.km) best = {city, region:countyForCity(city), km};
  });
  return best;
}
// The city list is only 48 Hungarian cities. Beyond roughly 60 km from the nearest listed city the
// visitor is outside the launch market (for example Vienna or Bratislava), so do not guess a county.
const LOCATION_RADIUS_KM = 60;

const profileTypes = [
  ["owner","O",{en:"Pet owner",hu:"Állattartó",ar:"صاحب حيوان أليف"},{en:"Post requests and compare offers for your pet.",hu:"Adj fel kérést, és hasonlítsd össze az ajánlatokat.",ar:"انشر طلبا وقارن العروض لحيوانك الأليف."}],
  ["vet","V",{en:"Veterinarian",hu:"Állatorvos",ar:"طبيب بيطري"},{en:"Offer examinations, vaccination, treatment and home visits.",hu:"Kínálj vizsgálatot, oltást, kezelést és házhoz menést.",ar:"قدّم الفحص واللقاح والعلاج والزيارات المنزلية."}],
  ["trainer","T",{en:"Trainer",hu:"Kutyakiképző",ar:"مدرب"},{en:"Offer puppy school, behaviour help and private training.",hu:"Kínálj kölyökiskolát, viselkedési segítséget és egyéni képzést.",ar:"قدّم تدريب الجراء والمساعدة السلوكية والتدريب الخاص."}],
  ["groomer","G",{en:"Groomer",hu:"Kozmetikus",ar:"مصفف حيوانات"},{en:"Offer bathing, haircuts, nail care and coat treatments.",hu:"Kínálj fürdetést, nyírást, körömápolást és szőrkezelést.",ar:"قدّم الاستحمام والقص والعناية بالأظافر والفراء."}],
  ["breeder","B",{en:"Breeder",hu:"Tenyésztő",ar:"مربي"},{en:"Present responsible breeding, litters and early care services.",hu:"Mutasd be a felelős tenyésztést, almokat és korai gondozást.",ar:"اعرض التربية المسؤولة والمواليد والرعاية المبكرة."}],
  ["sitter","S",{en:"Pet sitter",hu:"Állatfelügyelő",ar:"جليس حيوانات"},{en:"Offer home sitting, boarding and daily care.",hu:"Kínálj otthoni felügyeletet, panziót és napi gondozást.",ar:"قدّم الرعاية المنزلية والإقامة والعناية اليومية."}],
  ["walker","W",{en:"Dog walker",hu:"Kutyasétáltató",ar:"ممشي كلاب"},{en:"Offer individual or group walks in your city.",hu:"Kínálj egyéni vagy csoportos sétáltatást a városodban.",ar:"قدّم المشي الفردي أو الجماعي في مدينتك."}],
  ["center","C",{en:"Center or clinic",hu:"Központ vagy rendelő",ar:"مركز أو عيادة"},{en:"One center account with a vet, walker and other specialists under it.",hu:"Egy központi fiók állatorvossal, sétáltatóval és más szakemberekkel.",ar:"حساب مركز واحد يضم طبيبا بيطريا وممشي كلاب واختصاصيين آخرين."}]
];
// Which request services each provider role can serve. A center covers every specialist service;
// the specialist profiles under the same account still complete separately.
const roleServices = {
  vet:["vaccination","examination","dental","other"],
  trainer:["training","other"],
  groomer:["grooming","other"],
  breeder:["breeding","other"],
  sitter:["sitting","boarding","other"],
  walker:["walking","other"],
  center:["vaccination","examination","dental","grooming","training","sitting","walking","boarding","breeding","transport","other"]
};
function providerProfiles() { return allProfiles().filter(profile => profile.type !== "owner"); }
function requestMatchesProfile(request, profile) {
  if (!profile || profile.type === "owner") return false;
  if (!(roleServices[profile.type] || []).includes(request.service)) return false;
  if (profile.country && request.country && profile.country !== request.country) return false;
  const city = cleanText(profile.city).toLowerCase();
  const region = cleanText(profile.region).toLowerCase();
  const requestCity = cleanText(request.city).toLowerCase();
  const requestCounty = requestRegion(request).toLowerCase();
  return !city || city === requestCity || (region && region === requestCounty);
}
function requestMatchesMyProfiles(request) {
  if (request.ownerUserId && request.ownerUserId === currentUserId()) return false;
  return providerProfiles().some(profile => requestMatchesProfile(request, profile));
}
function matchingRoleTypes(request) {
  return providerProfiles().filter(profile => requestMatchesProfile(request, profile)).map(profile => profile.type);
}

const services = [
  ["vaccination",{en:"Vaccination",hu:"Oltás",ar:"لقاح"}],
  ["examination",{en:"Examination",hu:"Vizsgálat",ar:"فحص"}],
  ["dental",{en:"Dental care",hu:"Fogápolás",ar:"عناية بالأسنان"}],
  ["grooming",{en:"Grooming",hu:"Kozmetika",ar:"تصفيف وعناية"}],
  ["training",{en:"Training",hu:"Kiképzés",ar:"تدريب"}],
  ["sitting",{en:"Pet sitting",hu:"Állatfelügyelet",ar:"رعاية مؤقتة"}],
  ["walking",{en:"Dog walking",hu:"Kutyasétáltatás",ar:"تمشية الكلاب"}],
  ["boarding",{en:"Boarding",hu:"Panzió",ar:"إقامة"}],
  ["breeding",{en:"Breeding advice",hu:"Tenyésztési tanácsadás",ar:"استشارة تربية"}],
  ["transport",{en:"Pet transport",hu:"Állatszállítás",ar:"نقل الحيوانات"}],
  ["other",{en:"Other care",hu:"Egyéb gondozás",ar:"رعاية أخرى"}]
];

const petTypes = [
  ["dog",{en:"Dog",hu:"Kutya",ar:"كلب"}],
  ["cat",{en:"Cat",hu:"Macska",ar:"قطة"}],
  ["rabbit",{en:"Rabbit",hu:"Nyúl",ar:"أرنب"}],
  ["bird",{en:"Bird",hu:"Madár",ar:"طائر"}],
  ["small",{en:"Small pet",hu:"Kisállat",ar:"حيوان صغير"}],
  ["other",{en:"Other pet",hu:"Más állat",ar:"حيوان آخر"}]
];

const locationTypes = [
  ["home",{en:"At my home",hu:"Az otthonomban",ar:"في منزلي"}],
  ["provider",{en:"At provider or clinic",hu:"Szolgáltatónál vagy rendelőben",ar:"عند مقدم الخدمة أو العيادة"}],
  ["either",{en:"Either works",hu:"Mindkettő jó",ar:"كلاهما مناسب"}],
  ["online",{en:"Online consultation",hu:"Online konzultáció",ar:"استشارة عبر الإنترنت"}]
];

const translations = {
  en:{
    skip:"Skip to content",brandTag:"Hungary first, worldwide ready",navMarketplace:"Marketplace",navProfiles:"Profiles",navHow:"How it works",navDashboard:"My dashboard",language:"Language",join:"Join free",
    heroEyebrow:"Now launching in Hungary",heroTitle:"Post what your pet needs. Compare real offers. Know the full price first.",heroLead:"Owners create a pet profile and request. Vets, trainers, groomers, breeders and sitters in their city compete with transparent prices, extras and experience.",
    city:"City",service:"Service",pet:"Pet",searchOffers:"Find requests",postRequest:"Post a request",createProfile:"Create my profile",statProfiles:"profile types",statLanguages:"languages",statHidden:"hidden price surprises",
    previewTitle:"Annual vaccination for Mokka",previewHome:"Home visit preferred",demo:"Demo",previewVet:"Veterinarian · 9 years",previewClinic:"Mobile clinic · 6 years",totalPrice:"total price",base:"Base",vaccine:"Vaccine",travel:"Travel",
    previewNote:"Every offer separates the base price, medicine or materials, extras and travel before you accept.",
    trust1Title:"Full price upfront",trust1Text:"Base, extras, medicine and travel are shown separately.",trust2Title:"Local by city",trust2Text:"Start in Hungary, expand city by city worldwide.",trust3Title:"Profiles with full detail",trust3Text:"Experience, service area and services offered stay visible.",trust4Title:"Owner chooses",trust4Text:"No auction pressure. Compare quality, not only price.",
    profilesEyebrow:"One account, the right profile",profilesTitle:"Who are you on PawBid?",profilesLead:"Choose a profile type, your country and city, then the services you need or offer. Hungary is the launch market, not a limit.",
    marketEyebrow:"Live marketplace",marketTitle:"Open pet-care requests",marketLead:"Real requests from signed-in owners. Labelled demo examples are separate below.",
    search:"Search",country:"Country",sort:"Sort",sortNewest:"Newest first",sortBudgetHigh:"Highest budget",sortBudgetLow:"Lowest budget",sortOffers:"Most offers",
    emptyTitle:"No real requests match these filters yet.",emptyText:"Try another city, or sign in and post the first real request there. Demo examples are below.",
    howEyebrow:"Simple, transparent, local",howTitle:"From request to booked care in four steps",
    step1Title:"Create profiles",step1Text:"Owner and pet, or a professional profile with city, services and experience.",step2Title:"Post the need",step2Text:"Service, pet details, location, timing, home or clinic, and a budget range.",step3Title:"Compare offers",step3Text:"Professionals send base price, extras, medicine, travel, timing, what is included and their cancellation terms.",step4Title:"Choose with confidence",step4Text:"Accept the best total offer, confirm details and care instructions together, then agree payment directly with the provider.",
    qualityEyebrow:"Built for quality",qualityTitle:"The cheapest offer should not hide the real cost.",qualityText:"PawBid makes every provider explain what is included, what is optional, which medicine or material they use, and how much travel costs. Owners compare the complete offer.",
    quality1:"Experience, services and service area shown on every profile",quality2:"Reviews only after a completed booking",quality3:"Clear cancellation and rescheduling terms",quality4:"Emergency cases directed to urgent veterinary care",
    dashboardEyebrow:"Your PawBid data",dashboardTitle:"My dashboard",dashboardLead:"Signed-in data syncs across devices. Anything saved while signed out stays on this device until you sign in.",myProfile:"My profile",myRequests:"My requests",myOffers:"My offers",
    ctaEyebrow:"Hungary launch",ctaTitle:"Help build the fairest pet-care marketplace in your city.",ctaText:"Start with Budapest, Debrecen, Szeged, Győr, Pécs and every Hungarian city. The same profile and city system can grow worldwide.",
    footerText:"Transparent pet-care offers, city by city.",footerDemo:"Demo examples are clearly labelled and kept separate from real listings.",
    profileFormEyebrow:"Create profile",profileFormTitle:"Tell PawBid who you are",profileType:"Profile type",displayName:"Display name",languagesSpoken:"Languages spoken",experienceYears:"Experience, years",servicesOffered:"Services needed or offered",about:"About",
    profileFormNote:"Complete the minimum profile before posting a request or sending an offer. Signed-in profiles sync to your account.",cancel:"Cancel",saveProfile:"Save profile",
    requestFormEyebrow:"New request",requestFormTitle:"What does your pet need?",requestTitle:"Request title",petName:"Pet name",petType:"Pet type",district:"District or area",preferredDate:"Preferred date",locationType:"Location",budgetMin:"Budget from, Ft",budgetMax:"Budget to, Ft",details:"Details professionals should know",
    requestFormNote:"Do not post an emergency here. Contact an emergency veterinarian immediately for urgent symptoms.",publishRequest:"Publish request",requestDetails:"Request details",
    allCities:"All cities",allServices:"All services",allPets:"All pets",allCountries:"All countries",budget:"Budget",offers:"offers",offer:"offer",viewOffers:"View offers",open:"Open",accepted:"Accepted",home:"Home",provider:"Provider",either:"Either",online:"Online",
    results:"requests found",result:"request found",noProfile:"No profile yet. Create one to start.",noRequests:"No requests created yet.",noOffers:"No offers sent yet.",profileSaved:"Profile saved on this device.",requestPublished:"Request saved on this device.",offerSent:"Offer sent and saved.",offerAccepted:"Offer accepted. The request is now marked as accepted.",
    compareOffers:"Compare offers",noOffersYet:"No offers yet. Professionals in this city can send the first transparent offer.",sendOffer:"Send an offer",providerName:"Your name or business",basePrice:"Base price, Ft",extrasPrice:"Extras, Ft",medicinePrice:"Medicine or materials, Ft",travelPrice:"Travel, Ft",available:"Available date or time",offerNote:"What is included?",submitOffer:"Submit offer",
    yearsExperience:"years experience",included:"Included",optionalExtras:"Extras",medicineMaterials:"Medicine or materials",acceptOffer:"Accept this offer",acceptedOffer:"Accepted offer",demoRequest:"Demo request",yourRequest:"Your request",
    searchPlaceholder:"Vaccination, grooming, Budapest...",servicesPlaceholder:"Vaccination, home visits, puppy training",aboutPlaceholder:"Experience, approach, service area and anything owners should know.",
    titlePlaceholder:"Annual vaccination at home",detailsPlaceholder:"Age, weight, temperament, health notes, preferred timing and what success looks like.",offerNotePlaceholder:"Explain exactly what the total includes, medicine or materials, and timing.",
    invalidBudget:"The maximum budget must be equal to or higher than the minimum.",close:"Close"
  },
  hu:{
    skip:"Ugrás a tartalomhoz",brandTag:"Először Magyarország, világszerte bővíthető",navMarketplace:"Piactér",navProfiles:"Profilok",navHow:"Így működik",navDashboard:"Irányítópultom",language:"Nyelv",join:"Csatlakozás",
    heroEyebrow:"Most indul Magyarországon",heroTitle:"Írd le, mire van szüksége a kedvencednek. Hasonlíts össze valódi ajánlatokat. Ismerd a teljes árat előre.",heroLead:"A gazdik állatprofilt és kérést hoznak létre. A városuk állatorvosai, kiképzői, kozmetikusai, tenyésztői és felügyelői átlátható árakkal, extrákkal és tapasztalattal versenyeznek.",
    city:"Város",service:"Szolgáltatás",pet:"Állat",searchOffers:"Kérések keresése",postRequest:"Kérés feladása",createProfile:"Profil létrehozása",statProfiles:"profiltípus",statLanguages:"nyelv",statHidden:"rejtett ármeglepetés",
    previewTitle:"Mokka éves oltása",previewHome:"Házhoz menés előnyben",demo:"Demó",previewVet:"Állatorvos · 9 év",previewClinic:"Mobil rendelő · 6 év",totalPrice:"teljes ár",base:"Alap",vaccine:"Oltóanyag",travel:"Kiszállás",
    previewNote:"Minden ajánlat külön mutatja az alapárat, a gyógyszert vagy anyagot, az extrákat és a kiszállást, mielőtt elfogadod.",
    trust1Title:"Teljes ár előre",trust1Text:"Az alap, az extrák, a gyógyszer és a kiszállás külön szerepel.",trust2Title:"Városonként helyi",trust2Text:"Magyarországon indul, városonként bővül világszerte.",trust3Title:"Részletes profilok",trust3Text:"A tapasztalat, a szolgáltatási terület és a kínált szolgáltatások láthatók.",trust4Title:"A gazdi dönt",trust4Text:"Nincs aukciós nyomás. A minőséget hasonlítsd össze, ne csak az árat.",
    profilesEyebrow:"Egy fiók, a megfelelő profil",profilesTitle:"Ki vagy a PawBiden?",profilesLead:"Válassz profiltípust, országot és várost, majd a szükséges vagy kínált szolgáltatásokat. Magyarország az induló piac, nem korlát.",
    marketEyebrow:"Élő piactér",marketTitle:"Nyitott állatgondozási kérések",marketLead:"Valódi kérések bejelentkezett gazdiktól. A jelölt demópéldák külön, lent találhatók.",
    search:"Keresés",country:"Ország",sort:"Rendezés",sortNewest:"Legújabb elöl",sortBudgetHigh:"Legnagyobb keret",sortBudgetLow:"Legkisebb keret",sortOffers:"Legtöbb ajánlat",
    emptyTitle:"Még nincs a szűrőknek megfelelő kérés.",emptyText:"Próbálj másik várost, vagy add fel ott az első kérést.",
    howEyebrow:"Egyszerű, átlátható, helyi",howTitle:"Kéréstől a lefoglalt gondozásig négy lépésben",
    step1Title:"Profilok létrehozása",step1Text:"Gazdi és állat, vagy szakmai profil várossal, szolgáltatásokkal és tapasztalattal.",step2Title:"Igény feladása",step2Text:"Szolgáltatás, állat adatai, hely, időpont, otthon vagy rendelő, és keret.",step3Title:"Ajánlatok összehasonlítása",step3Text:"A szakemberek alapárat, extrákat, gyógyszert, kiszállást, időpontot, a benne foglaltakat és a lemondási feltételeiket küldenek.",step4Title:"Magabiztos választás",step4Text:"Fogadd el a legjobb teljes ajánlatot, egyeztesd a részleteket és a gondozási utasításokat, majd a fizetésben közvetlenül a szolgáltatóval állapodj meg.",
    qualityEyebrow:"Minőségre építve",qualityTitle:"A legolcsóbb ajánlat ne rejtse el a valódi költséget.",qualityText:"A PawBid minden szolgáltatóval elmagyaráztatja, mi van benne, mi opcionális, milyen gyógyszert vagy anyagot használ, és mennyibe kerül a kiszállás. A gazdik a teljes ajánlatot hasonlítják össze.",
    quality1:"A tapasztalat, a szolgáltatások és a szolgáltatási terület minden profilban látható",quality2:"Értékelés csak teljesített foglalás után",quality3:"Világos lemondási és időpont-módosítási feltételek",quality4:"Sürgős esetek azonnali állatorvosi ellátáshoz irányítva",
    dashboardEyebrow:"PawBid adataid",dashboardTitle:"Irányítópultom",dashboardLead:"A bejelentkezett adatok eszközök között szinkronizálnak. A kijelentkezve mentett adatok ezen az eszközön maradnak, amíg be nem jelentkezel.",myProfile:"Profilom",myRequests:"Kéréseim",myOffers:"Ajánlataim",
    ctaEyebrow:"Magyarországi indulás",ctaTitle:"Segíts felépíteni a legigazságosabb állatgondozási piacteret a városodban.",ctaText:"Induljunk Budapesttel, Debrecennel, Szegeddel, Győrrel, Péccsel és minden magyar várossal. Ugyanez a profil- és városrendszer világszerte nőhet.",
    footerText:"Átlátható állatgondozási ajánlatok, városonként.",footerDemo:"A demópéldák egyértelműen jelölve vannak, és külön állnak a valódi hirdetésektől.",
    profileFormEyebrow:"Profil létrehozása",profileFormTitle:"Mondd el, ki vagy",profileType:"Profiltípus",displayName:"Megjelenített név",languagesSpoken:"Beszélt nyelvek",experienceYears:"Tapasztalat, év",servicesOffered:"Szükséges vagy kínált szolgáltatások",about:"Bemutatkozás",
    profileFormNote:"Kérés feladása vagy ajánlat küldése előtt töltsd ki a minimumprofilt. A bejelentkezett profil szinkronizál a fiókoddal.",cancel:"Mégse",saveProfile:"Profil mentése",
    requestFormEyebrow:"Új kérés",requestFormTitle:"Mire van szüksége a kedvencednek?",requestTitle:"Kérés címe",petName:"Állat neve",petType:"Állat típusa",district:"Kerület vagy környék",preferredDate:"Előnyben részesített dátum",locationType:"Helyszín",budgetMin:"Keret ettől, Ft",budgetMax:"Keret eddig, Ft",details:"Részletek a szakembereknek",
    requestFormNote:"Sürgős esetet ne ide írj. Sürgős tüneteknél azonnal fordulj ügyeletes állatorvoshoz.",publishRequest:"Kérés közzététele",requestDetails:"Kérés részletei",
    allCities:"Minden város",allServices:"Minden szolgáltatás",allPets:"Minden állat",allCountries:"Minden ország",budget:"Keret",offers:"ajánlat",offer:"ajánlat",viewOffers:"Ajánlatok megtekintése",open:"Nyitott",accepted:"Elfogadva",home:"Otthon",provider:"Szolgáltatónál",either:"Mindkettő",online:"Online",
    results:"kérés található",result:"kérés található",noProfile:"Még nincs profilod. Hozz létre egyet a kezdéshez.",noRequests:"Még nem hoztál létre kérést.",noOffers:"Még nem küldtél ajánlatot.",profileSaved:"A profil mentve ezen az eszközön.",requestPublished:"A kérés mentve ezen az eszközön.",offerSent:"Az ajánlat elküldve és mentve.",offerAccepted:"Ajánlat elfogadva. A kérés most elfogadottként szerepel.",
    compareOffers:"Ajánlatok összehasonlítása",noOffersYet:"Még nincs ajánlat. A város szakemberei elküldhetik az első átlátható ajánlatot.",sendOffer:"Ajánlat küldése",providerName:"Neved vagy vállalkozásod",basePrice:"Alapár, Ft",extrasPrice:"Extrák, Ft",medicinePrice:"Gyógyszer vagy anyag, Ft",travelPrice:"Kiszállás, Ft",available:"Elérhető dátum vagy idő",offerNote:"Mit tartalmaz?",submitOffer:"Ajánlat beküldése",
    yearsExperience:"év tapasztalat",included:"Tartalmazza",optionalExtras:"Extrák",medicineMaterials:"Gyógyszer vagy anyag",acceptOffer:"Ajánlat elfogadása",acceptedOffer:"Elfogadott ajánlat",demoRequest:"Demókérés",yourRequest:"Saját kérésed",
    searchPlaceholder:"Oltás, kozmetika, Budapest...",servicesPlaceholder:"Oltás, házhoz menés, kölyökképzés",aboutPlaceholder:"Tapasztalat, megközelítés, szolgáltatási terület és minden, amit a gazdiknak tudniuk kell.",
    titlePlaceholder:"Éves oltás otthon",detailsPlaceholder:"Életkor, súly, vérmérséklet, egészségügyi megjegyzések, előnyben részesített időpont és a sikeres eredmény.",offerNotePlaceholder:"Írd le pontosan, mit tartalmaz a teljes ár, a gyógyszert vagy anyagot, és az időpontot.",
    invalidBudget:"A legnagyobb keret nem lehet kisebb a legkisebbnél.",close:"Bezárás"
  },
  ar:{
    skip:"تخط إلى المحتوى",brandTag:"المجر أولا، وجاهز للعالم",navMarketplace:"السوق",navProfiles:"الملفات",navHow:"كيف يعمل",navDashboard:"لوحتي",language:"اللغة",join:"انضم مجانا",
    heroEyebrow:"ينطلق الآن في المجر",heroTitle:"انشر ما يحتاجه حيوانك الأليف. قارن عروضا حقيقية. واعرف السعر الكامل أولا.",heroLead:"ينشئ أصحاب الحيوانات ملفا وطلبا، ويتنافس الأطباء البيطريون والمدربون والمصففون والمربون وجليسو الحيوانات في مدينتهم بأسعار وإضافات وخبرة شفافة.",
    city:"المدينة",service:"الخدمة",pet:"الحيوان",searchOffers:"ابحث عن الطلبات",postRequest:"انشر طلبا",createProfile:"أنشئ ملفي",statProfiles:"أنواع ملفات",statLanguages:"لغات",statHidden:"مفاجآت سعر مخفية",
    previewTitle:"اللقاح السنوي لموكا",previewHome:"يفضل الزيارة المنزلية",demo:"تجريبي",previewVet:"طبيبة بيطرية · 9 سنوات",previewClinic:"عيادة متنقلة · 6 سنوات",totalPrice:"السعر الكامل",base:"الأساسي",vaccine:"اللقاح",travel:"التنقل",
    previewNote:"يفصل كل عرض السعر الأساسي والدواء أو المواد والإضافات والتنقل قبل أن تقبل.",
    trust1Title:"السعر الكامل مقدما",trust1Text:"يظهر الأساسي والإضافات والدواء والتنقل بشكل منفصل.",trust2Title:"محلي حسب المدينة",trust2Text:"يبدأ في المجر ويتوسع مدينة بعد مدينة حول العالم.",trust3Title:"ملفات بتفاصيل كاملة",trust3Text:"تبقى الخبرة ومنطقة الخدمة والخدمات المقدمة ظاهرة.",trust4Title:"صاحب الحيوان يختار",trust4Text:"لا ضغط مزاد. قارن الجودة وليس السعر فقط.",
    profilesEyebrow:"حساب واحد، الملف الصحيح",profilesTitle:"من أنت على PawBid؟",profilesLead:"اختر نوع الملف والدولة والمدينة، ثم الخدمات التي تحتاجها أو تقدمها. المجر هي سوق الإطلاق وليست حدا.",
    marketEyebrow:"السوق المباشر",marketTitle:"طلبات رعاية حيوانات مفتوحة",marketLead:"طلبات حقيقية من أصحاب مسجلين. الأمثلة التجريبية الموسومة منفصلة في الأسفل.",
    search:"بحث",country:"الدولة",sort:"ترتيب",sortNewest:"الأحدث أولا",sortBudgetHigh:"أعلى ميزانية",sortBudgetLow:"أقل ميزانية",sortOffers:"أكثر العروض",
    emptyTitle:"لا توجد طلبات تطابق هذه المرشحات بعد.",emptyText:"جرب مدينة أخرى، أو انشر أول طلب هناك.",
    howEyebrow:"بسيط وشفاف ومحلي",howTitle:"من الطلب إلى الرعاية المحجوزة في أربع خطوات",
    step1Title:"أنشئ الملفات",step1Text:"صاحب الحيوان والحيوان، أو ملف مهني مع المدينة والخدمات والخبرة.",step2Title:"انشر الحاجة",step2Text:"الخدمة وتفاصيل الحيوان والموقع والوقت والمنزل أو العيادة ونطاق الميزانية.",step3Title:"قارن العروض",step3Text:"يرسل المهنيون السعر الأساسي والإضافات والدواء والتنقل والوقت وما يشمله العرض وشروط الإلغاء.",step4Title:"اختر بثقة",step4Text:"اقبل أفضل عرض كامل، وأكد التفاصيل وتعليمات الرعاية معا، ثم اتفق على الدفع مباشرة مع مقدم الخدمة.",
    qualityEyebrow:"مبني للجودة",qualityTitle:"يجب ألا يخفي أرخص عرض التكلفة الحقيقية.",qualityText:"يجعل PawBid كل مقدم خدمة يشرح ما هو مشمول وما هو اختياري والدواء أو المادة المستخدمة وتكلفة التنقل. يقارن أصحاب الحيوانات العرض الكامل.",
    quality1:"الخبرة والخدمات ومنطقة الخدمة ظاهرة في كل ملف",quality2:"تقييمات فقط بعد حجز مكتمل",quality3:"شروط إلغاء وتغيير موعد واضحة",quality4:"توجيه الحالات الطارئة إلى رعاية بيطرية عاجلة",
    dashboardEyebrow:"بياناتك على PawBid",dashboardTitle:"لوحتي",dashboardLead:"تتزامن بيانات المسجلين بين الأجهزة. أي شيء يحفظ أثناء تسجيل الخروج يبقى على هذا الجهاز حتى تسجل الدخول.",myProfile:"ملفي",myRequests:"طلباتي",myOffers:"عروضي",
    ctaEyebrow:"إطلاق المجر",ctaTitle:"ساعد في بناء أعدل سوق لرعاية الحيوانات في مدينتك.",ctaText:"ابدأ ببودابست وديبريتسن وسيغيد وغيور وبيتش وكل مدينة مجرية. يمكن لنظام الملفات والمدن نفسه أن ينمو حول العالم.",
    footerText:"عروض رعاية حيوانات شفافة، مدينة بعد مدينة.",footerDemo:"الأمثلة التجريبية موسومة بوضوح ومنفصلة عن القوائم الحقيقية.",
    profileFormEyebrow:"إنشاء ملف",profileFormTitle:"أخبر PawBid من أنت",profileType:"نوع الملف",displayName:"اسم العرض",languagesSpoken:"اللغات المتحدثة",experienceYears:"الخبرة، سنوات",servicesOffered:"الخدمات المطلوبة أو المقدمة",about:"نبذة",
    profileFormNote:"أكمل الحد الأدنى للملف قبل نشر طلب أو إرسال عرض. تتزامن ملفات المسجلين مع حسابك.",cancel:"إلغاء",saveProfile:"احفظ الملف",
    requestFormEyebrow:"طلب جديد",requestFormTitle:"ما الذي يحتاجه حيوانك الأليف؟",requestTitle:"عنوان الطلب",petName:"اسم الحيوان",petType:"نوع الحيوان",district:"الحي أو المنطقة",preferredDate:"التاريخ المفضل",locationType:"الموقع",budgetMin:"الميزانية من، فورنت",budgetMax:"الميزانية إلى، فورنت",details:"تفاصيل يجب أن يعرفها المهنيون",
    requestFormNote:"لا تنشر حالة طارئة هنا. اتصل بطبيب بيطري طارئ فورا للأعراض العاجلة.",publishRequest:"انشر الطلب",requestDetails:"تفاصيل الطلب",
    allCities:"كل المدن",allServices:"كل الخدمات",allPets:"كل الحيوانات",allCountries:"كل الدول",budget:"الميزانية",offers:"عروض",offer:"عرض",viewOffers:"عرض العروض",open:"مفتوح",accepted:"مقبول",home:"المنزل",provider:"عند مقدم الخدمة",either:"كلاهما",online:"عبر الإنترنت",
    results:"طلبات موجودة",result:"طلب موجود",noProfile:"لا يوجد ملف بعد. أنشئ واحدا للبدء.",noRequests:"لم تنشئ طلبات بعد.",noOffers:"لم ترسل عروضا بعد.",profileSaved:"تم حفظ الملف على هذا الجهاز.",requestPublished:"تم حفظ الطلب على هذا الجهاز.",offerSent:"تم إرسال العرض وحفظه.",offerAccepted:"تم قبول العرض. الطلب موسوم الآن كمقبول.",
    compareOffers:"قارن العروض",noOffersYet:"لا عروض بعد. يمكن لمهنيي هذه المدينة إرسال أول عرض شفاف.",sendOffer:"أرسل عرضا",providerName:"اسمك أو نشاطك",basePrice:"السعر الأساسي، فورنت",extrasPrice:"الإضافات، فورنت",medicinePrice:"الدواء أو المواد، فورنت",travelPrice:"التنقل، فورنت",available:"التاريخ أو الوقت المتاح",offerNote:"ما الذي يشمله؟",submitOffer:"أرسل العرض",
    yearsExperience:"سنوات خبرة",included:"مشمول",optionalExtras:"إضافات",medicineMaterials:"دواء أو مواد",acceptOffer:"اقبل هذا العرض",acceptedOffer:"العرض المقبول",demoRequest:"طلب تجريبي",yourRequest:"طلبك",
    searchPlaceholder:"لقاح، تصفيف، بودابست...",servicesPlaceholder:"لقاح، زيارات منزلية، تدريب جراء",aboutPlaceholder:"الخبرة والأسلوب ومنطقة الخدمة وكل ما يجب أن يعرفه أصحاب الحيوانات.",
    titlePlaceholder:"لقاح سنوي في المنزل",detailsPlaceholder:"العمر والوزن والمزاج وملاحظات الصحة والوقت المفضل وما تعنيه النتيجة الناجحة.",offerNotePlaceholder:"اشرح بدقة ما يشمله السعر الكامل والدواء أو المواد والوقت.",
    invalidBudget:"يجب أن تكون الميزانية القصوى مساوية للدنيا أو أعلى منها.",close:"إغلاق"
  }
};

const demoRequests = [
  {
    id:"demo-mokka",demo:true,owner:"Demo owner",petName:"Mokka",petType:"dog",service:"vaccination",country:"HU",city:"Budapest",district:"District XI",date:"2027-01-05",locationType:"home",budgetMin:12000,budgetMax:18000,createdAt:"2026-12-28T10:00:00+01:00",status:"open",
    title:{en:"Annual vaccination at home for a calm dog",hu:"Éves oltás otthon egy nyugodt kutyának",ar:"لقاح سنوي في المنزل لكلب هادئ"},
    details:{en:"Mokka is 4 years old, 14 kg and friendly. We prefer a quiet home visit and need the vaccine type and total price in the offer.",hu:"Mokka 4 éves, 14 kg és barátságos. Nyugodt házhoz menést szeretnénk, az ajánlatban kérjük az oltóanyag típusát és a teljes árat.",ar:"موكا عمرها 4 سنوات ووزنها 14 كغ وودودة. نفضل زيارة منزلية هادئة ونحتاج نوع اللقاح والسعر الكامل في العرض."},
    offers:[
      {id:"demo-offer-1",provider:"Dr. Anna K.",profileType:"vet",experience:9,base:11900,extras:0,medicine:2000,travel:1000,available:"2027-01-05 10:00",note:{en:"Examination, annual vaccine, vaccination record and gentle handling included.",hu:"Vizsgálat, éves oltás, oltási bejegyzés és kíméletes bánásmód benne van.",ar:"يشمل الفحص واللقاح السنوي وتسجيل اللقاح والتعامل اللطيف."},cancellation:{en:"Free cancellation or rescheduling up to 24 hours before the visit.",hu:"Ingyenes lemondás vagy átütemezés legkésőbb 24 órával a látogatás előtt.",ar:"إلغاء أو تغيير موعد مجاني حتى 24 ساعة قبل الزيارة."}},
      {id:"demo-offer-2",provider:"PetHome Budapest",profileType:"vet",experience:6,base:13500,extras:500,medicine:2000,travel:500,available:"2027-01-05 14:00",note:{en:"Mobile clinic visit with examination, vaccine and digital record.",hu:"Mobil rendelői látogatás vizsgálattal, oltással és digitális bejegyzéssel.",ar:"زيارة عيادة متنقلة مع فحص ولقاح وسجل رقمي."},cancellation:{en:"Free rescheduling up to 12 hours before. Cancellation within 12 hours costs 30 percent.",hu:"Ingyenes átütemezés legkésőbb 12 órával előtte. Lemondás 12 órán belül 30 százalék díjjal.",ar:"تغيير الموعد مجاني حتى 12 ساعة قبل الموعد. الإلغاء خلال 12 ساعة يكلف 30 بالمئة."}}
    ]
  },
  {
    id:"demo-cirmi",demo:true,owner:"Demo owner",petName:"Cirmi",petType:"cat",service:"grooming",country:"HU",city:"Debrecen",district:"City centre",date:"2027-01-08",locationType:"provider",budgetMin:8000,budgetMax:14000,createdAt:"2026-12-28T09:00:00+01:00",status:"open",
    title:{en:"Gentle grooming and nail care for a long-haired cat",hu:"Kíméletes kozmetika és körömápolás hosszú szőrű macskának",ar:"تصفيف لطيف وعناية بالأظافر لقطة طويلة الشعر"},
    details:{en:"Cirmi is shy but not aggressive. Please explain your cat-only hours, products and whether bathing is included.",hu:"Cirmi félénk, de nem agresszív. Kérjük, írd le a macskás idősávot, a termékeket és hogy a fürdetés benne van-e.",ar:"تشيرمي خجولة لكنها ليست عدوانية. يرجى شرح ساعات القطط فقط والمنتجات وما إذا كان الاستحمام مشمولا."},
    offers:[
      {id:"demo-offer-3",provider:"Soft Paws Studio",profileType:"groomer",experience:7,base:9500,extras:1000,medicine:500,travel:0,available:"2027-01-08 11:00",note:{en:"Cat-only appointment, bath, brush-out, sanitary trim and nail care included.",hu:"Csak macskás időpont, fürdetés, kifésülés, higiéniai nyírás és körömápolás benne van.",ar:"موعد للقطط فقط، يشمل الاستحمام والتمشيط والقص الصحي والعناية بالأظافر."},cancellation:{en:"Free cancellation up to 48 hours before. Later cancellation costs 50 percent.",hu:"Ingyenes lemondás legkésőbb 48 órával előtte. Későbbi lemondás 50 százalék díjjal.",ar:"إلغاء مجاني حتى 48 ساعة قبل الموعد. الإلغاء المتأخر يكلف 50 بالمئة."}}
    ]
  },
  {
    id:"demo-buksi",demo:true,owner:"Demo owner",petName:"Buksi",petType:"dog",service:"training",country:"HU",city:"Szeged",district:"Újszeged",date:"2027-01-10",locationType:"either",budgetMin:10000,budgetMax:20000,createdAt:"2026-12-27T16:00:00+01:00",status:"open",
    title:{en:"Puppy training plan and first private session",hu:"Kölyökképzési terv és első egyéni alkalom",ar:"خطة تدريب جرو وأول جلسة خاصة"},
    details:{en:"Buksi is 5 months old. We need recall, loose-leash walking and calm greetings. Please include your method and follow-up plan.",hu:"Buksi 5 hónapos. Behívásra, laza pórázas sétára és nyugodt üdvözlésre van szükségünk. Írd le a módszeredet és az utánkövetést.",ar:"بوكشي عمره 5 أشهر. نحتاج الاستدعاء والمشي بمقود مرخي والتحية الهادئة. يرجى تضمين أسلوبك وخطة المتابعة."},
    offers:[]
  },
  {
    id:"demo-luna",demo:true,owner:"Demo owner",petName:"Luna",petType:"dog",service:"sitting",country:"HU",city:"Győr",district:"Nádorváros",date:"2027-01-15",locationType:"home",budgetMin:6000,budgetMax:10000,createdAt:"2026-12-27T12:00:00+01:00",status:"open",
    title:{en:"Weekend home sitting and two walks per day",hu:"Hétvégi otthoni felügyelet és napi két séta",ar:"رعاية منزلية في عطلة نهاية الأسبوع ومشيتان يوميا"},
    details:{en:"Luna is a gentle senior dog. Feeding, medicine at 8:00 and 20:00, two calm walks and photo updates.",hu:"Luna szelíd idős kutya. Etetés, gyógyszer 8:00-kor és 20:00-kor, két nyugodt séta és fotós frissítések.",ar:"لونا كلبة مسنة لطيفة. إطعام ودواء في 8:00 و20:00 ومشيتان هادئتان وتحديثات بالصور."},
    offers:[
      {id:"demo-offer-4",provider:"Réka P.",profileType:"sitter",experience:4,base:8000,extras:0,medicine:0,travel:1000,available:"2027-01-15",note:{en:"Two walks, feeding, medicine reminders and photo updates included.",hu:"Két séta, etetés, gyógyszeremlékeztető és fotós frissítések benne vannak.",ar:"يشمل مشيتين وإطعاما وتذكير دواء وتحديثات بالصور."},cancellation:{en:"Free cancellation up to 24 hours before the first visit.",hu:"Ingyenes lemondás legkésőbb 24 órával az első látogatás előtt.",ar:"إلغاء مجاني حتى 24 ساعة قبل الزيارة الأولى."}}
    ]
  },
  {
    id:"demo-pisti",demo:true,owner:"Demo owner",petName:"Pisti",petType:"rabbit",service:"examination",country:"HU",city:"Pécs",district:"Kertváros",date:"2027-01-06",locationType:"provider",budgetMin:9000,budgetMax:16000,createdAt:"2026-12-26T15:00:00+01:00",status:"open",
    title:{en:"Rabbit health and teeth examination",hu:"Nyúl egészség- és fogvizsgálata",ar:"فحص صحة وأسنان أرنب"},
    details:{en:"Pisti eats well but needs a routine check. Experience with rabbits is essential.",hu:"Pisti jól eszik, de rutinellenőrzésre van szüksége. A nyulakkal szerzett tapasztalat elengedhetetlen.",ar:"بيشتي يأكل جيدا لكنه يحتاج فحصا روتينيا. الخبرة مع الأرانب ضرورية."},
    offers:[]
  },
  {
    id:"demo-rocky",demo:true,owner:"Demo owner",petName:"Rocky",petType:"dog",service:"walking",country:"HU",city:"Budapest",district:"District XIII",date:"2027-01-03",locationType:"home",budgetMin:3500,budgetMax:6000,createdAt:"2026-12-26T10:00:00+01:00",status:"open",
    title:{en:"Individual weekday walk for an energetic young dog",hu:"Egyéni hétköznapi séta energikus fiatal kutyának",ar:"مشية فردية في أيام الأسبوع لكلب شاب نشيط"},
    details:{en:"One hour, individual walk only. Rocky pulls when excited, so experience with strong dogs matters.",hu:"Egy óra, csak egyéni séta. Rocky izgatottan húz, ezért fontos az erős kutyákkal szerzett tapasztalat.",ar:"ساعة واحدة ومشية فردية فقط. روكي يشد عندما يتحمس، لذا تهم الخبرة مع الكلاب القوية."},
    offers:[
      {id:"demo-offer-5",provider:"Dani W.",profileType:"walker",experience:5,base:4500,extras:0,medicine:0,travel:500,available:"Weekdays 12:00",note:{en:"GPS route, water refill and a short behaviour report after every walk.",hu:"GPS-útvonal, víz utántöltése és rövid viselkedési jelentés minden séta után.",ar:"مسار GPS وإعادة تعبئة الماء وتقرير سلوك قصير بعد كل مشية."},cancellation:{en:"Cancel any walk up to 6 hours before at no cost.",hu:"Bármely séta legkésőbb 6 órával előtte díjmentesen lemondható.",ar:"يمكن إلغاء أي مشية حتى 6 ساعات قبلها دون أي تكلفة."}}
    ]
  }
];

const extraTranslations = {
  en:{
    navReviews:"Reviews",signIn:"Sign in",signOut:"Sign out",createAccount:"Create account",email:"Email",password:"Password",authEyebrow:"Real account",authTitle:"Sign in to PawBid",
    authNote:"Your account keeps profiles, requests, offers and reviews synced. PawBid never stores your password in the browser.",
    backendLive:"Real backend connected. Accounts, profiles, requests, offers and reviews sync to the database.",
    backendDemo:"Demo mode: no backend is configured, so data stays in this browser and demo content is labelled.",
    backendError:"Backend connection needs attention. Demo and local data remain available.",
    signedInAs:"Signed in",guestMode:"Guest demo",authRequired:"Create or sign in to a real account first.",authWelcome:"Welcome. Your account is ready.",authCheckEmail:"Account created. Check your email to confirm, then sign in.",authSignedOut:"Signed out.",authFailed:"Account action failed. Check the details and try again.",
    minimumProfile:"Minimum profile",profileComplete:"Minimum profile complete",profileIncomplete:"Complete your minimum profile first.",providerProfileIncomplete:"Complete your provider minimum profile before sending an offer.",
    checkType:"Correct profile type",checkName:"Display name",checkCountry:"Country",checkCity:"City",checkLanguages:"Languages",checkServices:"Services",checkAbout:"About, at least 30 characters",checkExperience:"Experience years",checkPetName:"Pet name",checkPetType:"Pet type",checkPetAge:"Pet age",checkPetWeight:"Pet weight",checkTemperament:"Pet temperament",
    petAge:"Pet age, years",petWeight:"Pet weight, kg",petTemperament:"Pet temperament",
    reviewsEyebrow:"From the community",reviewsTitle:"Reviews from pet owners and providers",reviewsLead:"Real reviews come only from completed bookings. Labelled demo reviews are examples.",
    writeReview:"Write a review",yourName:"Your name",providerName:"Provider or business",reviewContext:"Request or service context",rating:"Rating",reviewTitle:"Review title",reviewBody:"Your review",publishReview:"Publish review",
    reviewNote:"Be specific and fair. Mention price clarity, timing, communication and how your pet was treated.",noReviewsTitle:"No reviews yet.",noReviewsText:"The first honest review helps the whole city choose better.",
    reviewPublished:"Review published.",reviewInvalid:"Add your name, provider, a 1 to 5 rating, a title and at least 20 characters of review text.",averageRating:"average rating",reviewsCount:"reviews",myReviews:"My reviews",noMyReviews:"No reviews written yet.",
    heroChipCity:"Budapest to Debrecen, city by city",heroChipReview:"Reviews only after completed care",realRequest:"Real request",localRequest:"Local demo request",synced:"Synced",profileSynced:"Profile saved and synced.",requestSynced:"Request published and synced.",offerSynced:"Offer sent and synced."
    ,syncFailed:"Could not confirm the save with PawBid. Check your connection, refresh, and check before trying again.",syncUncertain:"Connection interrupted. PawBid checked whether the save landed before asking you to retry.",addOwnerProfile:"Add owner profile",addProviderProfile:"Add provider profile",editProfile:"Edit profile",dualProfileNote:"One account can hold many profiles: owner, center, vet, walker and other specialists. Creating one does not replace the others.",authResetSent:"Password reset email sent. Check your inbox.",forgotPassword:"Forgot password?",sendReset:"Send reset link",resendConfirmation:"Resend confirmation email",confirmationResent:"Confirmation email sent again.",passwordTooShort:"Password must be at least 10 characters.",passwordHint:"At least 10 characters.",bookings:"Bookings",noBookings:"No bookings yet.",bookingPending:"Waiting for confirmation",bookingConfirmed:"Confirmed",bookingCompleted:"Completed",bookingCancelled:"Cancelled",confirmBooking:"Confirm booking",completeBooking:"Mark completed",cancelBooking:"Cancel booking",cancelRequest:"Cancel request",withdrawOffer:"Withdraw offer",declineOffer:"Decline offer",offerDeclined:"Offer declined.",myPets:"My pets",noPets:"No pets saved yet.",addPet:"Add pet",petSaved:"Pet saved.",careInstructions:"Care instructions",careInstructionsPlaceholder:"Feeding, medicine, behaviour and access notes for this booking.",saveCare:"Save care instructions",careSaved:"Care instructions saved.",savePassword:"Save new password",resetTitle:"Set a new password",reviewNeedsBooking:"Reviews are only possible after a completed booking.",selectBooking:"Completed booking",loading:"Loading...",reportContent:"Report",reportReason:"What is wrong?",reportSent:"Report sent to moderation.",offerWithdrawn:"Offer withdrawn.",requestCancelled:"Request cancelled.",bookingUpdated:"Booking updated.",notSignedIn:"Sign in to continue.",localOnly:"Saved on this device only. Sign in to sync with PawBid.",signedOutLocal:"Signed out. Local data stays on this device.",paymentNote:"PawBid does not take payment yet. Owner and provider agree payment directly and confirm the total before care starts.",cancellationTerms:"Cancellation and rescheduling terms",cancellationTermsPlaceholder:"For example: free cancellation up to 24 hours before. One free reschedule.",cancellationMissing:"Add your cancellation and rescheduling terms, at least 10 characters.",cancellationNotStated:"Not stated by the provider",signupTitle:"Create your PawBid account",accountRole:"I am joining as (choose all that apply)",joiningAsHint:"One account can be a center with a vet, a dog walker and other specialists. Each role gets its own profile to complete.",matchesMyProfiles:"Matches my profiles",notifications:"Notifications",noNotifications:"No matching requests yet. New requests for your roles and area will appear here.",markAllRead:"Mark all read",newMatchingRequest:"New request matching your {role} profile",addRoleProfile:"Add {role} profile",termsAgree:"I agree to use PawBid honestly, with real details and fair prices.",termsRequired:"Please agree to use PawBid honestly first.",demoExamplesTitle:"Demo examples",demoExamplesLead:"These labelled examples show how requests and competing offers look. They are not real listings and never mix with the marketplace above.",reviewGate:"Reviews open only after a completed booking, from that booking. Sign in to see your bookings.",productSpec:"Product spec",architecture:"Architecture",mainNav:"Main navigation",footerNav:"Footer",changeLanguage:"Change language",
    county:"County or region",countyPlaceholder:"County, state or region",allCounties:"All counties",useMyLocation:"Use my location",locating:"Finding your city...",locationFound:"Location set to {place}. You can change it any time.",locationDenied:"Location was not shared. Choose your country, county and city manually.",locationUnavailable:"Location is not available in this browser. Choose your country, county and city manually.",locationFar:"You seem to be about {km} km from {place}. Choose your city manually.",nearestFirst:"Nearest first",oauthOr:"or use email",continueGoogle:"Continue with Google",continueApple:"Continue with Apple",oauthGoogleOff:"Google sign-in is not enabled yet. Use email and password for now.",oauthAppleOff:"Apple sign-in is not enabled yet. Use email and password for now.",oauthFailed:"Could not start {provider} sign-in. Use email and password for now.",oauthOpening:"Opening {provider}...",oauthCancelled:"Sign-in was cancelled. Try again or use email and password.",oauthProfilePrompt:"Signed in. Check your county and city to finish your profile.",signInMethods:"Sign-in methods",methodEmail:"Email and password",methodGoogle:"Google",methodApple:"Apple",linkedBadge:"Linked",verifiedBadge:"Verified",unverifiedBadge:"Not verified",linkGoogle:"Link Google",linkApple:"Link Apple",linkNote:"Linking a Google or Apple account with a different email signs it in to this same account and keeps your profiles, pets, requests and offers.",linkNeedsVerifiedEmail:"Verify your email first, then link Google or Apple here. Check your inbox for the confirmation link, or resend it below.",linkNotEnabled:"Linking Google or Apple is not enabled yet in PawBid settings.",linkAlreadyLinked:"This Google or Apple account is already linked to a PawBid account.",linkFailed:"Could not link {provider}. Try again or use email and password.",linkSuccess:"{provider} is now linked. You can sign in with it to this same account.",oauthExistingUnverified:"An account with this email already exists, but its email is not verified yet. Sign in with your email and password, or verify your email, then link Google or Apple from Account settings.",oauthProviderUnverified:"{provider} did not confirm this email address, so it was not linked. Sign in with your email and password first, then link {provider} from Account settings.",oauthEmailExists:"An account with this email already exists. Sign in with your email and password first, then link Google or Apple from Account settings.",oauthLinkBlocked:"We could not link Google or Apple automatically. If an account with this email already exists but its email is not verified yet, sign in with your email and password, or verify your email first, then link Google or Apple from Account settings.",menu:"Menu"
  },
  hu:{
    navReviews:"Értékelések",signIn:"Bejelentkezés",signOut:"Kijelentkezés",createAccount:"Fiók létrehozása",email:"Email",password:"Jelszó",authEyebrow:"Valódi fiók",authTitle:"Bejelentkezés a PawBidbe",
    authNote:"A fiókod szinkronban tartja a profilokat, kéréseket, ajánlatokat és értékeléseket. A PawBid sosem tárolja a jelszavadat a böngészőben.",
    backendLive:"Valódi háttérrendszer csatlakoztatva. A fiókok, profilok, kérések, ajánlatok és értékelések szinkronizálnak az adatbázisba.",
    backendDemo:"Demó mód: nincs háttérrendszer beállítva, ezért az adatok ebben a böngészőben maradnak, a demótartalom jelölve van.",
    backendError:"A háttérrendszer kapcsolatát ellenőrizni kell. A demó és helyi adatok elérhetők maradnak.",
    signedInAs:"Bejelentkezve",guestMode:"Vendég demó",authRequired:"Először hozz létre valódi fiókot vagy jelentkezz be.",authWelcome:"Üdvözlünk. A fiókod kész.",authCheckEmail:"Fiók létrehozva. Erősítsd meg emailben, majd jelentkezz be.",authSignedOut:"Kijelentkezve.",authFailed:"A fiókművelet nem sikerült. Ellenőrizd az adatokat, és próbáld újra.",
    minimumProfile:"Minimumprofil",profileComplete:"A minimumprofil kész",profileIncomplete:"Először töltsd ki a minimumprofilodat.",providerProfileIncomplete:"Ajánlat küldése előtt töltsd ki a szolgáltatói minimumprofilodat.",
    checkType:"Megfelelő profiltípus",checkName:"Megjelenített név",checkCountry:"Ország",checkCity:"Város",checkLanguages:"Nyelvek",checkServices:"Szolgáltatások",checkAbout:"Bemutatkozás, legalább 30 karakter",checkExperience:"Tapasztalati évek",checkPetName:"Állat neve",checkPetType:"Állat típusa",checkPetAge:"Állat életkora",checkPetWeight:"Állat súlya",checkTemperament:"Állat vérmérséklete",
    petAge:"Állat életkora, év",petWeight:"Állat súlya, kg",petTemperament:"Állat vérmérséklete",
    reviewsEyebrow:"A közösségtől",reviewsTitle:"Gazdik és szolgáltatók értékelései",reviewsLead:"Valódi értékelés csak befejezett foglalásból származik. A jelölt demóértékelések példák.",
    writeReview:"Értékelés írása",yourName:"Neved",providerName:"Szolgáltató vagy vállalkozás",reviewContext:"Kérés vagy szolgáltatás",rating:"Értékelés",reviewTitle:"Értékelés címe",reviewBody:"Értékelésed",publishReview:"Értékelés közzététele",
    reviewNote:"Légy konkrét és igazságos. Írj az ár átláthatóságáról, időzítésről, kommunikációról és arról, hogyan bántak a kedvenceddel.",noReviewsTitle:"Még nincs értékelés.",noReviewsText:"Az első őszinte értékelés segít az egész városnak jobban választani.",
    reviewPublished:"Értékelés közzétéve.",reviewInvalid:"Add meg a neved, a szolgáltatót, 1 és 5 közötti értékelést, címet és legalább 20 karakteres szöveget.",averageRating:"átlagos értékelés",reviewsCount:"értékelés",myReviews:"Értékeléseim",noMyReviews:"Még nem írtál értékelést.",
    heroChipCity:"Budapesttől Debrecenig, városonként",heroChipReview:"Értékelés csak teljesített gondozás után",realRequest:"Valódi kérés",localRequest:"Helyi demókérés",synced:"Szinkronizálva",profileSynced:"Profil mentve és szinkronizálva.",requestSynced:"Kérés közzétéve és szinkronizálva.",offerSynced:"Ajánlat elküldve és szinkronizálva.",syncFailed:"Nem sikerült megerősíteni a mentést a PawBiddel. Ellenőrizd a kapcsolatot, frissíts, és ellenőrizz újrapróbálás előtt.",syncUncertain:"A kapcsolat megszakadt. A PawBid ellenőrizte, hogy a mentés megérkezett-e, mielőtt újrapróbálást kérne.",addOwnerProfile:"Gazdi profil hozzáadása",addProviderProfile:"Szolgáltatói profil hozzáadása",editProfile:"Profil szerkesztése",dualProfileNote:"Egy fiókhoz sok profil tartozhat: gazdi, központ, állatorvos, sétáltató és más szakemberek. Az egyik létrehozása nem írja felül a többit.",authResetSent:"Jelszó-visszaállítási e-mail elküldve. Nézd meg a postaládádat.",forgotPassword:"Elfelejtett jelszó?",sendReset:"Visszaállítási link küldése",resendConfirmation:"Megerősítő e-mail újraküldése",confirmationResent:"A megerősítő e-mailt újra elküldtük.",passwordTooShort:"A jelszónak legalább 10 karakter hosszúnak kell lennie.",passwordHint:"Legalább 10 karakter.",bookings:"Foglalások",noBookings:"Még nincs foglalás.",bookingPending:"Megerősítésre vár",bookingConfirmed:"Megerősítve",bookingCompleted:"Befejezve",bookingCancelled:"Törölve",confirmBooking:"Foglalás megerősítése",completeBooking:"Megjelölés befejezettként",cancelBooking:"Foglalás törlése",cancelRequest:"Kérés törlése",withdrawOffer:"Ajánlat visszavonása",declineOffer:"Ajánlat elutasítása",offerDeclined:"Ajánlat elutasítva.",myPets:"Kedvenceim",noPets:"Még nincs mentett kedvenc.",addPet:"Kedvenc hozzáadása",petSaved:"Kedvenc mentve.",careInstructions:"Gondozási utasítások",careInstructionsPlaceholder:"Etetés, gyógyszer, viselkedés és bejutás ehhez a foglaláshoz.",saveCare:"Gondozási utasítások mentése",careSaved:"Gondozási utasítások elmentve.",savePassword:"Új jelszó mentése",resetTitle:"Új jelszó beállítása",reviewNeedsBooking:"Értékelés csak befejezett foglalás után lehetséges.",selectBooking:"Befejezett foglalás",loading:"Betöltés...",reportContent:"Jelentés",reportReason:"Mi a probléma?",reportSent:"A jelentést elküldtük a moderálásnak.",offerWithdrawn:"Ajánlat visszavonva.",requestCancelled:"Kérés törölve.",bookingUpdated:"Foglalás frissítve.",notSignedIn:"Jelentkezz be a folytatáshoz.",localOnly:"Csak ezen az eszközön mentve. Jelentkezz be a PawBid szinkronhoz.",signedOutLocal:"Kijelentkezve. A helyi adatok ezen az eszközön maradnak.",paymentNote:"A PawBid még nem szed be fizetést. A gazdi és a szolgáltató közvetlenül egyeztetik a fizetést, és a gondozás megkezdése előtt megerősítik a teljes összeget.",cancellationTerms:"Lemondási és időpont-módosítási feltételek",cancellationTermsPlaceholder:"Például: ingyenes lemondás legkésőbb 24 órával előtte. Egy ingyenes átütemezés.",cancellationMissing:"Add meg a lemondási és időpont-módosítási feltételeket, legalább 10 karakter.",cancellationNotStated:"A szolgáltató nem adta meg",signupTitle:"PawBid fiók létrehozása",accountRole:"Így csatlakozom (jelöld mindet, ami igaz)",joiningAsHint:"Egy fiók lehet központ állatorvossal, kutyasétáltatóval és más szakemberekkel. Minden szerep külön profilt kap.",matchesMyProfiles:"Illik a profiljaimhoz",notifications:"Értesítések",noNotifications:"Még nincs illő kérés. A szerepeidhez és környékedhez illő új kérések itt jelennek meg.",markAllRead:"Mind olvasottnak jelölése",newMatchingRequest:"Új kérés illik a(z) {role} profilodhoz",addRoleProfile:"{role} profil hozzáadása",termsAgree:"Vállalom, hogy a PawBidet őszintén, valódi adatokkal és tisztességes árakkal használom.",termsRequired:"Először vállald az őszinte használatot.",demoExamplesTitle:"Demópéldák",demoExamplesLead:"Ezek a jelölt példák mutatják, hogyan néznek ki a kérések és a versengő ajánlatok. Nem valódi hirdetések, és sosem keverednek a fenti piactérrel.",reviewGate:"Értékelés csak befejezett foglalás után, abból a foglalásból nyílik. Jelentkezz be a foglalásaidhoz.",productSpec:"Termékleírás",architecture:"Architektúra",mainNav:"Fő navigáció",footerNav:"Lábléc",changeLanguage:"Nyelv váltása",
    county:"Vármegye vagy régió",countyPlaceholder:"Megye, állam vagy régió",allCounties:"Minden vármegye",useMyLocation:"Saját helyzet használata",locating:"Város keresése...",locationFound:"Helyzet beállítva: {place}. Bármikor módosíthatod.",locationDenied:"A helyzetet nem osztottad meg. Válaszd ki kézzel az országot, megyét és várost.",locationUnavailable:"A helyzetmeghatározás nem elérhető ebben a böngészőben. Válaszd ki kézzel az országot, megyét és várost.",locationFar:"Úgy tűnik, körülbelül {km} km-re vagy ettől: {place}. Válaszd ki kézzel a várost.",nearestFirst:"Legközelebbi elöl",oauthOr:"vagy használj emailt",continueGoogle:"Folytatás Google-fiókkal",continueApple:"Folytatás Apple-fiókkal",oauthGoogleOff:"A Google-bejelentkezés még nincs bekapcsolva. Egyelőre használd az emailt és a jelszót.",oauthAppleOff:"Az Apple-bejelentkezés még nincs bekapcsolva. Egyelőre használd az emailt és a jelszót.",oauthFailed:"Nem sikerült elindítani a(z) {provider} bejelentkezést. Egyelőre használd az emailt és a jelszót.",oauthOpening:"{provider} megnyitása...",oauthCancelled:"A bejelentkezést megszakítottad. Próbáld újra, vagy használj emailt és jelszót.",oauthProfilePrompt:"Bejelentkeztél. Ellenőrizd a megyét és a várost a profil befejezéséhez.",signInMethods:"Bejelentkezési módok",methodEmail:"Email és jelszó",methodGoogle:"Google",methodApple:"Apple",linkedBadge:"Összekapcsolva",verifiedBadge:"Megerősítve",unverifiedBadge:"Nincs megerősítve",linkGoogle:"Google összekapcsolása",linkApple:"Apple összekapcsolása",linkNote:"Ha egy másik email-címmel létrehozott Google- vagy Apple-fiókot kapcsolsz ide, azzal is ebbe a fiókba jelentkezel be, és megmaradnak a profiljaid, kedvenceid, kéréseid és ajánlataid.",linkNeedsVerifiedEmail:"Először erősítsd meg az emailed, utána kapcsolhatsz ide Google- vagy Apple-fiókot. Keresd a megerősítő linket a postaládádban, vagy kérj újat alább.",linkNotEnabled:"A Google- vagy Apple-fiók összekapcsolása még nincs bekapcsolva a PawBid beállításaiban.",linkAlreadyLinked:"Ez a Google- vagy Apple-fiók már egy PawBid-fiókhoz van kapcsolva.",linkFailed:"Nem sikerült összekapcsolni: {provider}. Próbáld újra, vagy használj emailt és jelszót.",linkSuccess:"{provider} összekapcsolva. Ezzel is ebbe a fiókba jelentkezhetsz be.",oauthExistingUnverified:"Ezzel az email-címmel már létezik fiók, de az email még nincs megerősítve. Jelentkezz be az emaileddel és jelszavaddal, vagy erősítsd meg az emailed, majd kapcsold össze a Google- vagy Apple-fiókot a fiókbeállításokban.",oauthProviderUnverified:"A(z) {provider} nem erősítette meg ezt az email-címet, ezért nem kapcsoltuk össze. Először jelentkezz be az emaileddel és jelszavaddal, majd kapcsold össze a(z) {provider} fiókot a fiókbeállításokban.",oauthEmailExists:"Ezzel az email-címmel már létezik fiók. Először jelentkezz be az emaileddel és jelszavaddal, majd kapcsold össze a Google- vagy Apple-fiókot a fiókbeállításokban.",oauthLinkBlocked:"Nem sikerült a Google- vagy Apple-fiók automatikus összekapcsolása. Ha ezzel az email-címmel már létezik fiók, de az email még nincs megerősítve, jelentkezz be az emaileddel és jelszavaddal, vagy előbb erősítsd meg az emailed, majd kapcsold össze a Google- vagy Apple-fiókot a fiókbeállításokban.",menu:"Menü"
  },
  ar:{
    navReviews:"التقييمات",signIn:"تسجيل الدخول",signOut:"تسجيل الخروج",createAccount:"إنشاء حساب",email:"البريد الإلكتروني",password:"كلمة المرور",authEyebrow:"حساب حقيقي",authTitle:"تسجيل الدخول إلى PawBid",
    authNote:"يبقي حسابك الملفات والطلبات والعروض والتقييمات متزامنة. لا يخزن PawBid كلمة مرورك في المتصفح أبدا.",
    backendLive:"الخلفية الحقيقية متصلة. تتزامن الحسابات والملفات والطلبات والعروض والتقييمات مع قاعدة البيانات.",
    backendDemo:"وضع تجريبي: لا خلفية معدة، لذا تبقى البيانات في هذا المتصفح والمحتوى التجريبي موسوم.",
    backendError:"يحتاج اتصال الخلفية إلى انتباه. تبقى البيانات التجريبية والمحلية متاحة.",
    signedInAs:"مسجل الدخول",guestMode:"تجريبي كضيف",authRequired:"أنشئ حسابا حقيقيا أو سجل الدخول أولا.",authWelcome:"مرحبا. حسابك جاهز.",authCheckEmail:"تم إنشاء الحساب. تحقق من بريدك للتأكيد ثم سجل الدخول.",authSignedOut:"تم تسجيل الخروج.",authFailed:"فشل إجراء الحساب. تحقق من التفاصيل وحاول مجددا.",
    minimumProfile:"الحد الأدنى للملف",profileComplete:"اكتمل الحد الأدنى للملف",profileIncomplete:"أكمل الحد الأدنى لملفك أولا.",providerProfileIncomplete:"أكمل الحد الأدنى لملف مقدم الخدمة قبل إرسال عرض.",
    checkType:"نوع ملف صحيح",checkName:"اسم العرض",checkCountry:"الدولة",checkCity:"المدينة",checkLanguages:"اللغات",checkServices:"الخدمات",checkAbout:"نبذة لا تقل عن 30 حرفا",checkExperience:"سنوات الخبرة",checkPetName:"اسم الحيوان",checkPetType:"نوع الحيوان",checkPetAge:"عمر الحيوان",checkPetWeight:"وزن الحيوان",checkTemperament:"مزاج الحيوان",
    petAge:"عمر الحيوان، سنوات",petWeight:"وزن الحيوان، كغ",petTemperament:"مزاج الحيوان",
    reviewsEyebrow:"من المجتمع",reviewsTitle:"تقييمات من أصحاب الحيوانات ومقدمي الخدمة",reviewsLead:"التقييمات الحقيقية تأتي فقط من حجوزات مكتملة. التقييمات التجريبية الموسومة أمثلة.",
    writeReview:"اكتب تقييما",yourName:"اسمك",providerName:"مقدم الخدمة أو النشاط",reviewContext:"سياق الطلب أو الخدمة",rating:"التقييم",reviewTitle:"عنوان التقييم",reviewBody:"تقييمك",publishReview:"انشر التقييم",
    reviewNote:"كن محددا وعادلا. اذكر وضوح السعر والتوقيت والتواصل وكيف عومل حيوانك.",noReviewsTitle:"لا تقييمات بعد.",noReviewsText:"أول تقييم صادق يساعد المدينة كلها على الاختيار بشكل أفضل.",
    reviewPublished:"تم نشر التقييم.",reviewInvalid:"أضف اسمك ومقدم الخدمة وتقييما من 1 إلى 5 وعنوانا ونصا لا يقل عن 20 حرفا.",averageRating:"متوسط التقييم",reviewsCount:"تقييمات",myReviews:"تقييماتي",noMyReviews:"لم تكتب تقييمات بعد.",
    heroChipCity:"من بودابست إلى ديبريتسن، مدينة بعد مدينة",heroChipReview:"تقييمات فقط بعد رعاية مكتملة",realRequest:"طلب حقيقي",localRequest:"طلب تجريبي محلي",synced:"متزامن",profileSynced:"تم حفظ الملف ومزامنته.",requestSynced:"تم نشر الطلب ومزامنته.",offerSynced:"تم إرسال العرض ومزامنته.",syncFailed:"تعذر تأكيد الحفظ مع PawBid. تحقق من الاتصال وحدث الصفحة وتحقق قبل المحاولة مجددا.",syncUncertain:"انقطع الاتصال. تحقق PawBid مما إذا كان الحفظ قد وصل قبل أن يطلب منك المحاولة مجددا.",addOwnerProfile:"إضافة ملف صاحب حيوان",addProviderProfile:"إضافة ملف مقدم خدمة",editProfile:"تحرير الملف",dualProfileNote:"يمكن أن يحتوي حساب واحد على ملفات كثيرة: صاحب حيوان ومركز وطبيب بيطري وممشي كلاب واختصاصيون آخرون. إنشاء واحد لا يستبدل الباقي.",authResetSent:"تم إرسال بريد إعادة تعيين كلمة المرور. تحقق من بريدك.",forgotPassword:"نسيت كلمة المرور؟",sendReset:"إرسال رابط إعادة التعيين",resendConfirmation:"إعادة إرسال بريد التأكيد",confirmationResent:"تم إرسال بريد التأكيد مرة أخرى.",passwordTooShort:"يجب أن تكون كلمة المرور 10 أحرف على الأقل.",passwordHint:"10 أحرف على الأقل.",bookings:"الحجوزات",noBookings:"لا حجوزات بعد.",bookingPending:"بانتظار التأكيد",bookingConfirmed:"مؤكد",bookingCompleted:"مكتمل",bookingCancelled:"ملغى",confirmBooking:"تأكيد الحجز",completeBooking:"تحديد كمكتمل",cancelBooking:"إلغاء الحجز",cancelRequest:"إلغاء الطلب",withdrawOffer:"سحب العرض",declineOffer:"رفض العرض",offerDeclined:"تم رفض العرض.",myPets:"حيواناتي",noPets:"لا حيوانات محفوظة بعد.",addPet:"إضافة حيوان",petSaved:"تم حفظ الحيوان.",careInstructions:"تعليمات الرعاية",careInstructionsPlaceholder:"ملاحظات الطعام والدواء والسلوك والوصول لهذا الحجز.",saveCare:"حفظ تعليمات الرعاية",careSaved:"تم حفظ تعليمات الرعاية.",savePassword:"حفظ كلمة المرور الجديدة",resetTitle:"تعيين كلمة مرور جديدة",reviewNeedsBooking:"التقييم متاح فقط بعد اكتمال الحجز.",selectBooking:"حجز مكتمل",loading:"جار التحميل...",reportContent:"إبلاغ",reportReason:"ما المشكلة؟",reportSent:"تم إرسال البلاغ إلى المراجعة.",offerWithdrawn:"تم سحب العرض.",requestCancelled:"تم إلغاء الطلب.",bookingUpdated:"تم تحديث الحجز.",notSignedIn:"سجل الدخول للمتابعة.",localOnly:"محفوظ على هذا الجهاز فقط. سجل الدخول للمزامنة مع PawBid.",signedOutLocal:"تم تسجيل الخروج. البيانات المحلية تبقى على هذا الجهاز.",paymentNote:"لا يتقاضى PawBid الدفع بعد. يتفق صاحب الحيوان ومقدم الخدمة على الدفع مباشرة ويؤكدان المبلغ الكامل قبل بدء الرعاية.",cancellationTerms:"شروط الإلغاء وتغيير الموعد",cancellationTermsPlaceholder:"مثال: إلغاء مجاني حتى 24 ساعة قبل الموعد. تغيير الموعد مرة واحدة مجانا.",cancellationMissing:"أضف شروط الإلغاء وتغيير الموعد، 10 أحرف على الأقل.",cancellationNotStated:"لم يذكرها مقدم الخدمة",signupTitle:"أنشئ حسابك على PawBid",accountRole:"أنضم بصفتي (اختر كل ما ينطبق)",joiningAsHint:"يمكن أن يكون حساب واحد مركزا يضم طبيبا بيطريا وممشي كلاب واختصاصيين آخرين. كل دور له ملف منفصل يكمل لوحده.",matchesMyProfiles:"يناسب ملفاتي",notifications:"الإشعارات",noNotifications:"لا طلبات مناسبة بعد. الطلبات الجديدة المناسبة لأدوارك ومنطقتك ستظهر هنا.",markAllRead:"تحديد الكل كمقروء",newMatchingRequest:"طلب جديد يناسب ملفك بصفة {role}",addRoleProfile:"إضافة ملف {role}",termsAgree:"أوافق على استخدام PawBid بصدق، بتفاصيل حقيقية وأسعار عادلة.",termsRequired:"يرجى الموافقة أولا على الاستخدام الصادق.",demoExamplesTitle:"أمثلة تجريبية",demoExamplesLead:"تظهر هذه الأمثلة الموسومة شكل الطلبات والعروض المتنافسة. ليست قوائم حقيقية ولا تختلط أبدا بالسوق في الأعلى.",reviewGate:"يفتح التقييم فقط بعد حجز مكتمل، من ذلك الحجز. سجل الدخول لرؤية حجوزاتك.",productSpec:"مواصفات المنتج",architecture:"المعمارية",mainNav:"التنقل الرئيسي",footerNav:"التذييل",changeLanguage:"تغيير اللغة",
    county:"المقاطعة أو المنطقة",countyPlaceholder:"المقاطعة أو الولاية أو المنطقة",allCounties:"كل المقاطعات",useMyLocation:"استخدم موقعي",locating:"جار تحديد مدينتك...",locationFound:"تم تحديد الموقع: {place}. يمكنك تغييره في أي وقت.",locationDenied:"لم تتم مشاركة الموقع. اختر الدولة والمقاطعة والمدينة يدويا.",locationUnavailable:"تحديد الموقع غير متاح في هذا المتصفح. اختر الدولة والمقاطعة والمدينة يدويا.",locationFar:"يبدو أنك على بعد نحو {km} كم من {place}. اختر مدينتك يدويا.",nearestFirst:"الأقرب أولا",oauthOr:"أو استخدم البريد الإلكتروني",continueGoogle:"المتابعة باستخدام Google",continueApple:"المتابعة باستخدام Apple",oauthGoogleOff:"تسجيل الدخول عبر Google غير مفعل بعد. استخدم البريد الإلكتروني وكلمة المرور حاليا.",oauthAppleOff:"تسجيل الدخول عبر Apple غير مفعل بعد. استخدم البريد الإلكتروني وكلمة المرور حاليا.",oauthFailed:"تعذر بدء تسجيل الدخول عبر {provider}. استخدم البريد الإلكتروني وكلمة المرور حاليا.",oauthOpening:"جار فتح {provider}...",oauthCancelled:"تم إلغاء تسجيل الدخول. حاول مجددا أو استخدم البريد الإلكتروني وكلمة المرور.",oauthProfilePrompt:"تم تسجيل الدخول. تحقق من المقاطعة والمدينة لإكمال ملفك.",signInMethods:"طرق تسجيل الدخول",methodEmail:"البريد الإلكتروني وكلمة المرور",methodGoogle:"Google",methodApple:"Apple",linkedBadge:"مرتبط",verifiedBadge:"موثق",unverifiedBadge:"غير موثق",linkGoogle:"ربط Google",linkApple:"ربط Apple",linkNote:"ربط حساب Google أو Apple ببريد مختلف يسجل الدخول إلى هذا الحساب نفسه ويحافظ على ملفاتك وحيواناتك وطلباتك وعروضك.",linkNeedsVerifiedEmail:"أكد بريدك الإلكتروني أولا، ثم اربط Google أو Apple من هنا. ابحث عن رابط التأكيد في بريدك، أو أعد إرساله أدناه.",linkNotEnabled:"ربط Google أو Apple غير مفعل بعد في إعدادات PawBid.",linkAlreadyLinked:"حساب Google أو Apple هذا مرتبط بالفعل بحساب PawBid.",linkFailed:"تعذر ربط {provider}. حاول مجددا أو استخدم البريد الإلكتروني وكلمة المرور.",linkSuccess:"تم ربط {provider}. يمكنك تسجيل الدخول به إلى هذا الحساب نفسه.",oauthExistingUnverified:"يوجد حساب بهذا البريد الإلكتروني بالفعل، لكن بريده لم يتم تأكيده بعد. سجل الدخول ببريدك وكلمة المرور، أو أكد بريدك، ثم اربط Google أو Apple من إعدادات الحساب.",oauthProviderUnverified:"لم يؤكد {provider} هذا البريد الإلكتروني، لذلك لم يتم الربط. سجل الدخول أولا ببريدك وكلمة المرور، ثم اربط {provider} من إعدادات الحساب.",oauthEmailExists:"يوجد حساب بهذا البريد الإلكتروني بالفعل. سجل الدخول أولا ببريدك وكلمة المرور، ثم اربط Google أو Apple من إعدادات الحساب.",oauthLinkBlocked:"تعذر ربط Google أو Apple تلقائيا. إذا كان هناك حساب بهذا البريد الإلكتروني لكن بريده لم يتم تأكيده بعد، سجل الدخول ببريدك وكلمة المرور، أو أكد بريدك أولا، ثم اربط Google أو Apple من إعدادات الحساب.",menu:"القائمة"
  }
};
Object.keys(extraTranslations).forEach(code => Object.assign(translations[code], extraTranslations[code]));
const centerTranslations = {
  en:{
    roleFilter:"Role",allRoles:"All roles",
    centerLink:"Part of a center or clinic",centerNone:"Not linked to a center",centerSpecialists:"Specialists at this center",noCenterSpecialists:"No linked specialists yet. Add a specialist role and choose this center."
  },
  hu:{
    roleFilter:"Szerep",allRoles:"Minden szerep",
    centerLink:"Központ vagy klinika tagja",centerNone:"Nincs központhoz kapcsolva",centerSpecialists:"Szakemberek ebben a központban",noCenterSpecialists:"Még nincs kapcsolt szakember. Adj hozzá szakemberi szerepet, és válaszd ezt a központot."
  },
  ar:{
    roleFilter:"الدور",allRoles:"كل الأدوار",
    centerLink:"تتبع مركزا أو عيادة",centerNone:"غير مرتبط بمركز",centerSpecialists:"المختصون في هذا المركز",noCenterSpecialists:"لا مختصين مرتبطين بعد. أضف دور مختص واختر هذا المركز."
  }
};
Object.keys(centerTranslations).forEach(code => Object.assign(translations[code], centerTranslations[code]));

const demoReviews = [
  {id:"demo-review-1",demo:true,reviewerName:"Demo owner",providerName:"Dr. Anna K.",context:"Budapest vaccination",rating:5,title:{en:"Clear total, calm visit",hu:"Világos teljes ár, nyugodt látogatás",ar:"سعر كامل واضح وزيارة هادئة"},body:{en:"Demo review. The vaccine, travel and total were clear before I accepted, and my dog stayed relaxed at home.",hu:"Demóértékelés. Az oltóanyag, kiszállás és teljes ár elfogadás előtt világos volt, a kutyám nyugodt maradt otthon.",ar:"تقييم تجريبي. كان اللقاح والتنقل والسعر الكامل واضحا قبل القبول، وبقي كلبي مرتاحا في المنزل."},createdAt:"2026-12-28T08:00:00+01:00"},
  {id:"demo-review-2",demo:true,reviewerName:"Demo owner",providerName:"Soft Paws Studio",context:"Debrecen cat grooming",rating:5,title:{en:"Gentle with a shy cat",hu:"Kíméletes egy félénk macskával",ar:"لطيف مع قطة خجولة"},body:{en:"Demo review. Cat-only timing, products and extras were explained in the offer, with no surprise at payment.",hu:"Demóértékelés. A macskás idősáv, termékek és extrák szerepeltek az ajánlatban, fizetésnél nem volt meglepetés.",ar:"تقييم تجريبي. شرح توقيت القطط فقط والمنتجات والإضافات في العرض، ولم تكن هناك مفاجأة عند الدفع."},createdAt:"2026-12-27T18:00:00+01:00"}
];

function backendMode(config) {
  if (config && typeof config.apiBaseUrl === "string" && /^https?:\/\//.test(config.apiBaseUrl.trim())) return "api";
  if (config && typeof config.supabaseUrl === "string" && config.supabaseUrl.startsWith("https://") && typeof config.supabaseAnonKey === "string" && config.supabaseAnonKey.trim().length >= 20) return "supabase";
  return "demo";
}
function isBackendConfigured(config) { return backendMode(config) !== "demo"; }
function cleanText(value) { return String(value ?? "").trim(); }
function profileCompletion(profile, mode) {
  const p = profile || {};
  const providerMode = mode === "provider" || (mode !== "owner" && p.type && p.type !== "owner");
  const checks = [
    ["checkType", providerMode ? Boolean(p.type && p.type !== "owner") : p.type === "owner"],
    ["checkName", cleanText(p.name).length >= 2],
    ["checkCountry", Boolean(cleanText(p.country))],
    ["checkCity", cleanText(p.city).length >= 2],
    ["checkLanguages", cleanText(p.languages).length >= 2],
    ["checkServices", cleanText(p.services).length >= 3],
    ["checkAbout", cleanText(p.about).length >= 30]
  ];
  if (providerMode) {
    checks.push(["checkExperience", p.experience !== "" && p.experience !== null && p.experience !== undefined && Number(p.experience) >= 0]);
  } else {
    checks.push(
      ["checkPetName", cleanText(p.petName).length >= 1],
      ["checkPetType", Boolean(cleanText(p.petType))],
      ["checkPetAge", p.petAge !== "" && p.petAge !== null && p.petAge !== undefined && Number(p.petAge) >= 0],
      ["checkPetWeight", Number(p.petWeight) > 0],
      ["checkTemperament", cleanText(p.petTemperament).length >= 3]
    );
  }
  const done = checks.filter(([,ok]) => ok).length;
  return {complete:done === checks.length, percent:Math.round((done / checks.length) * 100), checks, missing:checks.filter(([,ok]) => !ok).map(([key]) => key)};
}
function validateReview(review) {
  const r = review || {};
  const rating = Number(r.rating);
  return Boolean(cleanText(r.reviewerName).length >= 2 && cleanText(r.providerName).length >= 2 && Number.isInteger(rating) && rating >= 1 && rating <= 5 && cleanText(r.title).length >= 3 && cleanText(r.body).length >= 20);
}
function averageRating(reviews) {
  const valid = (reviews || []).filter(review => Number(review.rating) >= 1 && Number(review.rating) <= 5);
  if (!valid.length) return 0;
  return Math.round((valid.reduce((sum,review) => sum + Number(review.rating),0) / valid.length) * 10) / 10;
}

let language = localStorage.getItem(LANGUAGE_KEY) || "en";
if (!translations[language]) language = "en";
let state = loadState();
let selectedRequestId = null;
let authMode = "signin";
let supabaseClient = null;
let apiToken = localStorage.getItem("pawbid-api-token") || "";
let authSession = null;
let backendStatus = backendMode(window.PAWBID_CONFIG) === "demo" ? "demo" : "loading";
let remoteRequests = [];
let remoteOffers = [];
let remoteReviews = [];
let remoteBookings = [];
let remoteNotifications = null;
let remotePets = [];
let remoteProfileId = null;
let remoteProfileIds = {};

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const profiles = parsed.profiles && typeof parsed.profiles === "object" ? parsed.profiles : {};
    if (parsed.profile?.type && !profiles[parsed.profile.type]) profiles[parsed.profile.type] = parsed.profile;
    return {
      profile: parsed.profile || Object.values(profiles)[0] || null,
      profiles,
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      pets: Array.isArray(parsed.pets) ? parsed.pets : [],
      declinedOffers: Array.isArray(parsed.declinedOffers) ? parsed.declinedOffers : [],
      accepted: parsed.accepted || {}
    };
  } catch {
    return {profile:null,profiles:{},requests:[],offers:[],reviews:[],pets:[],declinedOffers:[],accepted:{}};
  }
}
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
// One account may hold an owner profile and one profile per provider type. state.profile is only
// the active profile for shared form defaults; state.profiles is the durable map keyed by type.
function allProfiles() {
  if (!state.profiles || typeof state.profiles !== "object") state.profiles = {};
  if (state.profile?.type && !state.profiles[state.profile.type]) state.profiles[state.profile.type] = state.profile;
  return Object.values(state.profiles).filter(Boolean);
}
function profileByType(type) { return allProfiles().find(profile => profile.type === type) || null; }
function centerProfile() { return profileByType("center"); }
function centerLinkValue() { return remoteProfileIds.center || "center"; }
function isLinkedToCenter(profile) {
  const value = cleanText(profile?.centerId);
  if (!value || !profile || profile.type === "owner" || profile.type === "center") return false;
  return value === "center" || value === remoteProfileIds.center;
}
function ownerProfile() { return profileByType("owner"); }
function providerProfile() { return allProfiles().find(profile => profile.type !== "owner") || null; }
function profileForMode(mode) { return mode === "owner" ? ownerProfile() : providerProfile(); }
function setProfile(profile) {
  if (!profile?.type) return null;
  if (!state.profiles || typeof state.profiles !== "object") state.profiles = {};
  state.profiles[profile.type] = profile;
  state.profile = profile;
  return profile;
}
function isNetworkError(error) {
  const text = `${error?.name || ""} ${error?.message || error || ""}`.toLowerCase();
  return error?.name === "TypeError" || /failed to fetch|networkerror|network request failed|load failed|fetch failed|connection.*(reset|closed|interrupted)|err_network|err_connection/.test(text);
}
function clientUuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
  const hex = [...bytes].map(byte => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
// Retry only transport failures. Callers that write first reconcile by a stable id or desired
// state, so a response lost after the database committed is reported as success, not failure.
async function retryNetwork(operation, verify = null, attempts = 3) {
  let lastError = null;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try { return await operation(attempt); }
    catch (error) {
      lastError = error;
      if (!isNetworkError(error)) throw error;
      if (verify) {
        try { const found = await verify(); if (found) return found; } catch (verifyError) { if (!isNetworkError(verifyError)) throw verifyError; }
      }
      if (attempt < attempts - 1) await sleep(350 * (attempt + 1));
    }
  }
  throw lastError;
}

function t(key) { return translations[language][key] || translations.en[key] || key; }
function localized(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value[language] || value.en || Object.values(value)[0] || "";
}
function labelFor(list, id) {
  const item = list.find(entry => entry[0] === id);
  return item ? localized(item[1]) : id;
}
function profileLabel(id) {
  const item = profileTypes.find(entry => entry[0] === id);
  return item ? localized(item[2]) : id;
}
function countryLabel(code) { return labelFor(countries, code); }
function money(value) {
  return `${new Intl.NumberFormat(language === "hu" ? "hu-HU" : language === "ar" ? "ar-EG" : "en-GB").format(Number(value || 0))} Ft`;
}
function offerTotal(offer) {
  return ["base","extras","medicine","travel"].reduce((sum,key) => sum + Number(offer[key] || 0), 0);
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[char]));
}
function demoMode() { return backendMode(window.PAWBID_CONFIG) === "demo"; }
function currentUserId() { return authSession?.user?.id || null; }
function allRequests() {
  const userOffersByRequest = {};
  [...remoteOffers, ...state.offers].forEach(offer => {
    if (!userOffersByRequest[offer.requestId]) userOffersByRequest[offer.requestId] = [];
    userOffersByRequest[offer.requestId].push(offer);
  });
  const local = [...state.requests, ...demoRequests];
  const localMapped = local.map(request => ({
    ...request,
    offers:[...(request.offers || []), ...(userOffersByRequest[request.id] || [])].filter(offer => !state.declinedOffers.includes(offer.id)),
    status: state.accepted[request.id] ? "accepted" : request.status,
    acceptedOfferId: state.accepted[request.id] || request.acceptedOfferId || null
  }));
  const remote = remoteRequests.map(request => ({
    ...request,
    offers:userOffersByRequest[request.id] || [],
    status: request.status,
    acceptedOfferId: request.acceptedOfferId || null
  }));
  return [...remote, ...localMapped];
}
function setOptions(select, options, includeAllLabel) {
  const current = select.value;
  select.innerHTML = "";
  if (includeAllLabel) {
    const option = document.createElement("option");
    option.value = "all";
    option.textContent = includeAllLabel;
    select.append(option);
  }
  options.forEach(([value,label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.append(option);
  });
  if ([...select.options].some(option => option.value === current)) select.value = current;
}
function setCountySelect(select, allLabel) {
  if (!select) return;
  const current = select.value;
  select.innerHTML = "";
  const first = document.createElement("option");
  first.value = allLabel ? "all" : "";
  first.textContent = allLabel || t("county");
  select.append(first);
  hungarianCounties.forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    select.append(option);
  });
  if ([...select.options].some(option => option.value === current)) select.value = current;
}
// Hungary lists all 19 counties plus Budapest in a select. Other countries type the county or
// region as free text until a verified list exists for them.
function applyCountyMode(country, select, text) {
  const hungarian = country === "HU";
  if (select) {
    select.hidden = !hungarian; select.disabled = !hungarian;
    const wrap = document.querySelector(`#${select.id}Field`);
    if (wrap) wrap.hidden = !hungarian;
  }
  if (text) {
    text.hidden = hungarian; text.disabled = hungarian; text.placeholder = t("countyPlaceholder");
    const wrap = document.querySelector(`#${text.id}Field`);
    if (wrap) wrap.hidden = hungarian;
  }
}
function countyFilterValue(country, select, text) {
  if (country === "HU" || country === "all" || !country) return select?.value || "all";
  return cleanText(text?.value).toLowerCase();
}
function regionFromFormData(data) {
  return data.country === "HU" ? cleanText(data.region) : cleanText(data.regionText).slice(0, 120);
}
function selectedRoleTypes() {
  const checked = [...document.querySelectorAll("#authRoles input:checked")].map(input => input.value);
  return checked.length ? checked : pendingRoleTypes();
}
function pendingRoleTypes() {
  try {
    const list = JSON.parse(localStorage.getItem("pawbid-pending-profile-types") || "[]");
    if (Array.isArray(list) && list.length) return list.filter(type => profileTypes.some(([id]) => id === type));
  } catch {}
  const single = localStorage.getItem("pawbid-pending-profile-type");
  return single ? [single] : ["owner"];
}
function setPendingRoleTypes(types) {
  const clean = [...new Set((types || []).filter(type => profileTypes.some(([id]) => id === type)))];
  // A center profile is created before its specialists so each specialist can link to it straight away.
  const rank = type => type === "center" ? -1 : profileTypes.findIndex(([id]) => id === type);
  clean.sort((a, b) => rank(a) - rank(b));
  localStorage.setItem("pawbid-pending-profile-types", JSON.stringify(clean.length ? clean : ["owner"]));
  localStorage.setItem("pawbid-pending-profile-type", (clean[0] || "owner"));
  return clean;
}
function populateControls() {
  const countryOptions = countries.map(([code,names]) => [code, localized(names)]);
  const serviceOptions = services.map(([id,names]) => [id, localized(names)]);
  const petOptions = petTypes.map(([id,names]) => [id, localized(names)]);
  const profileOptions = profileTypes.map(([id,,names]) => [id, localized(names)]);
  const locationOptions = locationTypes.map(([id,names]) => [id, localized(names)]);
  const cityOptions = [...new Set([...hungarianCities, ...allRequests().map(request => request.city)])].sort((a,b) => a.localeCompare(b));
  const citySelectOptions = cityOptions.map(city => [city,city]);

  setOptions(document.querySelector("#heroCity"), citySelectOptions, t("allCities"));
  setOptions(document.querySelector("#heroService"), serviceOptions, t("allServices"));
  setOptions(document.querySelector("#heroPet"), petOptions, t("allPets"));
  const filterCountry = document.querySelector("#filterCountry");
  setOptions(filterCountry, countryOptions, t("allCountries"));
  if (filterCountry.dataset.userChosen !== "1") filterCountry.value = preferredCountry();
  setCountySelect(document.querySelector("#heroCounty"), t("allCounties"));
  setCountySelect(document.querySelector("#filterCounty"), t("allCounties"));
  setOptions(document.querySelector("#filterCity"), citySelectOptions, t("allCities"));
  setOptions(document.querySelector("#filterService"), serviceOptions, t("allServices"));
  setOptions(document.querySelector("#filterPet"), petOptions, t("allPets"));
  setOptions(document.querySelector("#profileType"), profileOptions);
  setOptions(document.querySelector("#profileCountry"), countryOptions);
  setOptions(document.querySelector("#requestPetType"), petOptions);
  setOptions(document.querySelector("#requestService"), serviceOptions);
  setOptions(document.querySelector("#requestCountry"), countryOptions);
  setOptions(document.querySelector("#requestLocation"), locationOptions);
  setOptions(document.querySelector("#profilePetType"), petOptions);
  const filterRole = document.querySelector("#filterRole");
  if (filterRole) {
    const current = filterRole.value || "all";
    setOptions(filterRole, profileTypes.filter(([id]) => id !== "owner").map(([id,,names]) => [id, localized(names)]), t("allRoles"));
    filterRole.value = [...filterRole.options].some(option => option.value === current) ? current : "all";
  }
  const centerSelect = document.querySelector("#profileCenter");
  if (centerSelect) {
    const center = centerProfile();
    centerSelect.innerHTML = `<option value="">${escapeHtml(t("centerNone"))}</option>` + (center ? `<option value="${escapeHtml(centerLinkValue())}">${escapeHtml(center.name || profileLabel("center"))}</option>` : "");
  }
  const authRoles = document.querySelector("#authRoles");
  if (authRoles) {
    const checked = new Set([...authRoles.querySelectorAll("input:checked")].map(input => input.value));
    if (!checked.size) pendingRoleTypes().forEach(type => checked.add(type));
    authRoles.innerHTML = profileTypes.map(([id,,names]) => `<label class="role-option"><input type="checkbox" name="roles" value="${id}" ${checked.has(id) ? "checked" : ""}> ${escapeHtml(localized(names))}</label>`).join("");
  }
  const profileCountry = document.querySelector("#profileCountry");
  if (!profileCountry.dataset.userChosen) profileCountry.value = state.profile?.country || preferredCountry();
  const requestCountry = document.querySelector("#requestCountry");
  if (!requestCountry.dataset.userChosen) requestCountry.value = state.profile?.country || preferredCountry();
  setCountySelect(document.querySelector("#profileCounty"), "");
  setCountySelect(document.querySelector("#requestCounty"), "");
  document.querySelector("#cityOptions").innerHTML = cityOptions.map(city => `<option value="${escapeHtml(city)}"></option>`).join("");
  document.querySelector("#filterSearch").placeholder = t("searchPlaceholder");
  document.querySelector("[name='services']").placeholder = t("servicesPlaceholder");
  document.querySelector("[name='about']").placeholder = t("aboutPlaceholder");
  document.querySelector("[name='title']").placeholder = t("titlePlaceholder");
  document.querySelector("[name='details']").placeholder = t("detailsPlaceholder");
  const reviewBody = document.querySelector("#reviewForm [name='body']");
  if (reviewBody) reviewBody.placeholder = t("reviewNote");
  const locationButton = document.querySelector("#useMyLocation");
  if (locationButton) locationButton.textContent = t("useMyLocation");
  const heroCountyLabel = document.querySelector("#heroCountyField");
  if (heroCountyLabel) {
    heroCountyLabel.hidden = filterCountry.value !== "HU" && filterCountry.value !== "all";
    const heroCounty = document.querySelector("#heroCounty");
    if (heroCounty) heroCounty.disabled = heroCountyLabel.hidden;
  }
  applyCountyMode(filterCountry.value === "all" ? "HU" : filterCountry.value, document.querySelector("#filterCounty"), document.querySelector("#filterCountyText"));
  applyCountyMode(profileCountry.value, document.querySelector("#profileCounty"), document.querySelector("#profileCountyText"));
  applyCountyMode(requestCountry.value, document.querySelector("#requestCounty"), document.querySelector("#requestCountyText"));
  document.querySelectorAll("#filterSort option[value='nearest']").forEach(option => { option.textContent = t("nearestFirst"); });
  const sortSelect = document.querySelector("#filterSort");
  if (sortSelect && !sortSelect.dataset.userChosen) sortSelect.value = visitorLocation() ? "nearest" : "newest";
  renderOAuthButtons();
}
function applyLanguage() {
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  document.querySelector("#languageSelect").value = language;
  document.querySelectorAll("[data-i18n]").forEach(element => {
    element.textContent = t(element.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach(element => {
    element.setAttribute("aria-label", t(element.dataset.i18nAria));
  });
  populateControls();
  renderProfiles();
  renderRequests();
  renderDemoRequests();
  renderReviews();
  renderDashboard();
  renderAuthState();
  updateProfileProgress();
  if (selectedRequestId && document.querySelector("#detailDialog").open) renderDetail(selectedRequestId);
}
function renderProfiles() {
  document.querySelector("#profileGrid").innerHTML = profileTypes.map(([id,icon,names,descriptions]) => `
    <button class="profile-card" type="button" data-profile-type="${id}">
      <span class="profile-icon" aria-hidden="true">${icon}</span>
      <strong>${escapeHtml(localized(names))}</strong>
      <p>${escapeHtml(localized(descriptions))}</p>
    </button>`).join("");
  document.querySelectorAll("[data-profile-type]").forEach(button => {
    button.addEventListener("click", () => {
      if (isBackendConfigured(window.PAWBID_CONFIG) && !authSession) openAuth("signup", button.dataset.profileType);
      else openProfile(button.dataset.profileType);
    });
  });
}
function visitorLocation() {
  try {
    const saved = JSON.parse(localStorage.getItem("pawbid-location") || "null");
    if (saved && Number.isFinite(saved.latitude) && Number.isFinite(saved.longitude)) return saved;
  } catch {}
  return null;
}
function requestDistance(request) {
  const here = visitorLocation();
  const coords = hungarianCoords[request.city];
  if (!here || !coords || request.country !== "HU") return null;
  return distanceKm([here.latitude, here.longitude], coords);
}
// County is matched from the request's own region, or derived from the city for older Hungarian
// requests saved before counties existed, so existing requests keep working.
function requestRegion(request) {
  return cleanText(request.region) || (request.country === "HU" ? countyForCity(request.city) : "");
}
function filteredRequests() {
  const query = document.querySelector("#filterSearch").value.trim().toLowerCase();
  const country = document.querySelector("#filterCountry").value;
  const regionSelect = document.querySelector("#filterCounty");
  const regionText = document.querySelector("#filterCountyText");
  const region = countyFilterValue(country, regionSelect, regionText);
  const city = document.querySelector("#filterCity").value;
  const service = document.querySelector("#filterService").value;
  const pet = document.querySelector("#filterPet").value;
  const mineOnly = document.querySelector("#filterMine")?.checked;
  const role = document.querySelector("#filterRole")?.value || "all";
  const sort = document.querySelector("#filterSort").value;
  let requests = allRequests().filter(request => {
    if (isBackendConfigured(window.PAWBID_CONFIG) && !request.remote) return false;
    const haystack = [localized(request.title),localized(request.details),request.petName,request.city,request.region,requestRegion(request),request.district,labelFor(services,request.service),labelFor(petTypes,request.petType)].join(" ").toLowerCase();
    const requestCounty = requestRegion(request).toLowerCase();
    return (!query || haystack.includes(query)) &&
      (country === "all" || request.country === country) &&
      (region === "all" || !region || (country !== "all" && country !== "HU" ? requestCounty.includes(region) : requestCounty === region.toLowerCase())) &&
      (city === "all" || request.city === city) &&
      (service === "all" || request.service === service) &&
      (pet === "all" || request.petType === pet) &&
      (!mineOnly || requestMatchesMyProfiles(request)) &&
      (role === "all" || (roleServices[role] || []).includes(request.service));
  });
  requests.sort((a,b) => {
    // Nearest first ranks by distance; requests without coordinates, or at the same distance, fall back to newest.
    if (sort === "nearest") {
      const da = requestDistance(a), db = requestDistance(b);
      if (da != null && db != null && da !== db) return da - db;
      if (da != null && db == null) return -1;
      if (da == null && db != null) return 1;
    }
    if (sort === "budgetHigh") return b.budgetMax - a.budgetMax;
    if (sort === "budgetLow") return a.budgetMin - b.budgetMin;
    if (sort === "offers") return b.offers.length - a.offers.length;
    const newest = new Date(b.createdAt) - new Date(a.createdAt);
    if (newest) return newest;
    return (a.id || "").localeCompare(b.id || "");
  });
  return requests;
}
function requestPlaceLabel(request) {
  const region = requestRegion(request);
  const city = cleanText(request.city);
  const place = region && region !== city ? `${city}, ${region}` : city;
  return `${place} · ${countryLabel(request.country)}`;
}
function renderRequests() {
  const requests = filteredRequests();
  document.querySelector("#resultCount").textContent = `${requests.length} ${requests.length === 1 ? t("result") : t("results")}`;
  document.querySelector("#emptyState").hidden = requests.length !== 0;
  document.querySelector("#requestGrid").innerHTML = requests.map(request => `
    <article class="request-card">
      <div class="request-card-head">
        <span class="pet-avatar" aria-hidden="true">${escapeHtml((request.petName || "P").slice(0,1).toUpperCase())}</span>
        <div>
          <h3>${escapeHtml(localized(request.title))}</h3>
          <div class="request-meta">${escapeHtml(request.petName)} · ${escapeHtml(labelFor(petTypes,request.petType))}<br>${escapeHtml(requestPlaceLabel(request))}${request.district ? ` · ${escapeHtml(request.district)}` : ""}</div>
        </div>
        <span class="badge ${request.status === "accepted" || request.status === "completed" ? "badge-accepted" : request.demo ? "badge-demo" : "badge-open"}">${request.status === "accepted" ? t("accepted") : request.status === "completed" ? t("bookingCompleted") : request.demo ? t("demo") : request.remote ? t("realRequest") : t("open")}</span>
      </div>
      <p class="request-details">${escapeHtml(localized(request.details))}</p>
      <div class="tag-row">
        <span class="tag">${escapeHtml(labelFor(services,request.service))}</span>
        <span class="tag">${escapeHtml(labelFor(locationTypes,request.locationType))}</span>
        ${request.date ? `<span class="tag">${escapeHtml(request.date)}</span>` : ""}
      </div>
      <div class="request-foot">
        <div class="budget"><small>${t("budget")}</small><strong>${money(request.budgetMin)} - ${money(request.budgetMax)}</strong></div>
        <div>
          <div class="offers-count">${request.offers.length} ${request.offers.length === 1 ? t("offer") : t("offers")}</div>
          <button class="button button-secondary button-small" type="button" data-view-request="${escapeHtml(request.id)}">${t("viewOffers")}</button>
        </div>
      </div>
    </article>`).join("");
  document.querySelectorAll("[data-view-request]").forEach(button => {
    button.addEventListener("click", () => openDetail(button.dataset.viewRequest));
  });
}
function renderDemoRequests() {
  const grid = document.querySelector("#demoGrid");
  if (!grid) return;
  const demos = allRequests().filter(request => request.demo);
  grid.innerHTML = demos.map(request => `
    <article class="request-card demo-card">
      <div class="request-card-head">
        <span class="pet-avatar" aria-hidden="true">${escapeHtml((request.petName || "P").slice(0,1).toUpperCase())}</span>
        <div>
          <h3>${escapeHtml(localized(request.title))}</h3>
          <div class="request-meta">${escapeHtml(request.petName)} · ${escapeHtml(labelFor(petTypes,request.petType))}<br>${escapeHtml(requestPlaceLabel(request))}${request.district ? ` · ${escapeHtml(request.district)}` : ""}</div>
        </div>
        <span class="badge badge-demo">${t("demo")}</span>
      </div>
      <p class="request-details">${escapeHtml(localized(request.details))}</p>
      <div class="tag-row">
        <span class="tag">${escapeHtml(labelFor(services,request.service))}</span>
        <span class="tag">${escapeHtml(labelFor(locationTypes,request.locationType))}</span>
        ${request.date ? `<span class="tag">${escapeHtml(request.date)}</span>` : ""}
      </div>
      <div class="request-foot">
        <div class="budget"><small>${t("budget")}</small><strong>${money(request.budgetMin)} - ${money(request.budgetMax)}</strong></div>
        <div>
          <div class="offers-count">${request.offers.length} ${request.offers.length === 1 ? t("offer") : t("offers")}</div>
          <button class="button button-secondary button-small" type="button" data-view-request="${escapeHtml(request.id)}">${t("viewOffers")}</button>
        </div>
      </div>
    </article>`).join("");
  grid.querySelectorAll("[data-view-request]").forEach(button => {
    button.addEventListener("click", () => openDetail(button.dataset.viewRequest));
  });
}
function localNotifications() {
  // Fallback until migration 0008 notifications exist: derive matching requests locally.
  // This is separate from the marketplace filter, which only narrows browsing.
  return remoteRequests.filter(request => request.status === "open" && requestMatchesMyProfiles(request))
    .map(request => ({id:`local-${request.id}`,requestId:request.id,roleTypes:matchingRoleTypes(request),title:localized(request.title),city:request.city,service:request.service,createdAt:request.createdAt,readAt:null}));
}
function renderNotifications() {
  const box = document.querySelector("#dashboardNotifications");
  if (!box) return;
  const items = remoteNotifications || localNotifications();
  if (!items.length) { box.innerHTML = `<p class="dashboard-empty">${t("noNotifications")}</p>`; return; }
  box.innerHTML = items.slice(0, 20).map(item => `
    <div class="dashboard-item"><strong>${escapeHtml(t("newMatchingRequest").replace("{role}", (item.roleTypes || []).map(profileLabel).join(", ") || profileLabel(item.profileType || "center")))}</strong>
    <small>${escapeHtml(item.title || "")} · ${escapeHtml(labelFor(services, item.service))} · ${escapeHtml(item.city || "")}${item.readAt ? "" : " · ●"}</small>
    <button class="button button-secondary button-small" type="button" data-view-request="${escapeHtml(item.requestId)}">${t("viewOffers")}</button></div>`).join("") +
    (remoteNotifications && items.some(item => !item.readAt) ? `<div class="dialog-actions"><button class="button button-secondary button-small" type="button" id="markNotificationsRead">${t("markAllRead")}</button></div>` : "");
  box.querySelectorAll("[data-view-request]").forEach(button => button.addEventListener("click", () => openDetail(button.dataset.viewRequest)));
  box.querySelector("#markNotificationsRead")?.addEventListener("click", async () => {
    try {
      if (backendMode(window.PAWBID_CONFIG) === "api") {
        await apiRequest("/api/notifications/read", {method:"POST", body:{}});
      } else {
        const result = await supabaseClient.rpc("mark_notifications_read");
        if (result.error) throw result.error;
      }
      remoteNotifications = (remoteNotifications || []).map(item => ({...item,readAt:item.readAt || new Date().toISOString()}));
      renderNotifications();
    } catch (error) { console.error(error); toastError(error); }
  });
}
function renderDashboard() {
  const profileBox = document.querySelector("#dashboardProfile");
  const profiles = allProfiles();
  const center = centerProfile();
  const specialists = profiles.filter(profile => isLinkedToCenter(profile));
  const profileCards = profiles.map(profile => {
    const completion = profileCompletion(profile, profile.type === "owner" ? "owner" : "provider");
    const centerLine = isLinkedToCenter(profile) ? `<small>${escapeHtml(t("centerLink"))}: ${escapeHtml(center?.name || profileLabel("center"))}</small>` : "";
    const centerTeam = profile.type === "center" ? `<small>${escapeHtml(t("centerSpecialists"))}: ${specialists.length ? escapeHtml(specialists.map(item => `${item.name} (${profileLabel(item.type)})`).join(", ")) : escapeHtml(t("noCenterSpecialists"))}</small>` : "";
    return `<div class="dashboard-item"><strong>${escapeHtml(profile.name)}</strong><small>${escapeHtml(profileLabel(profile.type))} · ${escapeHtml([profile.city, profile.region].filter(Boolean).join(", "))}, ${escapeHtml(countryLabel(profile.country))}</small><small>${escapeHtml(profile.services || "")}</small>${centerLine}${centerTeam}<div class="mini-progress"><span style="width:${completion.percent}%"></span></div><small>${t("minimumProfile")}: ${completion.percent}%</small><button class="button button-secondary button-small" type="button" data-edit-profile="${escapeHtml(profile.type)}">${t("editProfile")}</button></div>`;
  }).join("");
  const addButtons = profileTypes.filter(([id]) => !profileByType(id)).map(([id]) =>
    `<button class="button button-secondary button-small" type="button" data-edit-profile="${id}">${escapeHtml(t("addRoleProfile").replace("{role}", profileLabel(id)))}</button>`
  ).join(" ");
  profileBox.innerHTML = `${profiles.length ? profileCards : `<p class="dashboard-empty">${t("noProfile")}</p>`}<p class="dashboard-empty">${t("dualProfileNote")}</p><div class="dialog-actions">${addButtons}</div>`;
  profileBox.querySelectorAll("[data-edit-profile]").forEach(button => button.addEventListener("click", () => {
    if (isBackendConfigured(window.PAWBID_CONFIG) && !authSession) openAuth("signup", button.dataset.editProfile);
    else openProfile(button.dataset.editProfile);
  }));

  // In demo mode the dashboard lists what this browser stored. With a real backend it lists
  // the signed-in user's own records from the database (requests they own, offers they sent, reviews they wrote).
  const demo = demoMode();
  const me = currentUserId();
  const myRequests = demo || !me ? state.requests : remoteRequests.filter(request => request.ownerUserId === me);
  const myOffers = demo || !me ? state.offers : remoteOffers.filter(offer => offer.providerUserId === me);
  const myReviews = demo || !me ? state.reviews : remoteReviews.filter(review => review.reviewerUserId === me);
  const signedIn = Boolean(authSession?.user);
  const signInCta = !demo && !signedIn ? `<button class="button button-primary button-small" type="button" data-open-signin>${t("signIn")}</button>` : "";
  document.querySelector("#dashboardRequests").innerHTML = myRequests.length ? myRequests.map(request => `
    <div class="dashboard-item"><strong>${escapeHtml(localized(request.title))}</strong><small>${escapeHtml(request.city)} · ${money(request.budgetMin)} - ${money(request.budgetMax)}</small></div>`).join("") :
    `<p class="dashboard-empty">${t("noRequests")}</p>${signInCta}`;

  document.querySelector("#dashboardOffers").innerHTML = myOffers.length ? myOffers.map(offer => `
    <div class="dashboard-item"><strong>${escapeHtml(offer.provider)}</strong><small>${money(offerTotal(offer))} · ${escapeHtml(offer.available || "")}</small></div>`).join("") :
    `<p class="dashboard-empty">${t("noOffers")}</p>${signInCta}`;
  document.querySelector("#dashboardReviews").innerHTML = myReviews.length ? myReviews.map(review => `
    <div class="dashboard-item"><strong>${escapeHtml(review.title)}</strong><small>${"★".repeat(Number(review.rating))} · ${escapeHtml(review.providerName)}</small></div>`).join("") :
    `<p class="dashboard-empty">${t("noMyReviews")}</p>`;
  const petsBox = document.querySelector("#dashboardPets");
  if (petsBox) {
    const owner = ownerProfile();
    const profilePet = owner?.petName ? [{name:owner.petName,petType:owner.petType || "dog"}] : [];
    const seenPets = new Set();
    const myPets = [...remotePets, ...state.pets, ...profilePet].filter(pet => {
      const key = `${cleanText(pet.name).toLowerCase()}|${pet.petType || pet.pet_type || "dog"}`;
      if (seenPets.has(key)) return false;
      seenPets.add(key);
      return true;
    });
    petsBox.innerHTML = (myPets.length ? myPets.map(pet => `
      <div class="dashboard-item"><strong>${escapeHtml(pet.name)}</strong><small>${escapeHtml(labelFor(petTypes,pet.petType || pet.pet_type || "dog"))}</small></div>`).join("") :
      `<p class="dashboard-empty">${t("noPets")}</p>`) + `
      <form id="addPetForm" class="add-pet-form">
        <label><span>${t("petName")}</span><input name="name" required maxlength="80"></label>
        <label><span>${t("petType")}</span><select name="petType">${petTypes.map(([id,names]) => `<option value="${id}">${escapeHtml(localized(names))}</option>`).join("")}</select></label>
        <button class="button button-primary button-small" type="submit">${t("addPet")}</button>
      </form>`;
    const petForm = petsBox.querySelector("#addPetForm");
    if (petForm) petForm.addEventListener("submit", async event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(event.currentTarget).entries());
      try {
        if (!demoMode() && authSession) await addPet(cleanText(data.name), data.petType);
        else { state.pets.push({name:cleanText(data.name),petType:data.petType}); saveState(); renderDashboard(); }
        showToast(t("petSaved"));
      }
      catch (error) { console.error(error); toastError(error); }
    });
  }
  renderNotifications();
  renderSignInMethods();
  bindOpenButtons();
}
function clearDialogError(dialog) {
  const alert = dialog?.querySelector("[data-dialog-error]");
  if (alert) { alert.textContent = ""; alert.hidden = true; }
}
function openProfile(type) {
  const dialog = document.querySelector("#profileDialog");
  clearDialogError(dialog);
  const form = document.querySelector("#profileForm");
  const targetType = type || state.profile?.type || "owner";
  const existing = profileByType(targetType);
  const shared = existing || state.profile || ownerProfile() || providerProfile();
  form.reset();
  const draft = existing || (shared ? {name:shared.name,country:shared.country,city:shared.city,region:shared.region,languages:shared.languages,services:"",about:"",experience:"",petName:"",petType:"dog",petAge:"",petWeight:"",petTemperament:""} : null);
  if (draft) Object.entries(draft).forEach(([key,value]) => { if (form.elements[key]) form.elements[key].value = value ?? ""; });
  document.querySelector("#profileType").value = targetType;
  const centerSelect = document.querySelector("#profileCenter");
  if (centerSelect) {
    const desiredCenter = existing?.centerId === "center" ? centerLinkValue() : (existing?.centerId || "");
    centerSelect.value = [...centerSelect.options].some(option => option.value === desiredCenter) ? desiredCenter : "";
  }
  const country = document.querySelector("#profileCountry").value || draft?.country || preferredCountry();
  document.querySelector("#profileCountry").value = country;
  const regionSelect = document.querySelector("#profileCounty");
  const regionText = document.querySelector("#profileCountyText");
  const saved = draft?.region || "";
  setCountySelect(regionSelect, "");
  regionSelect.value = country === "HU" && hungarianCounties.includes(saved) ? saved : (country === "HU" ? countyForCity(draft?.city) : "");
  regionText.value = country === "HU" ? "" : saved;
  applyCountyMode(country, regionSelect, regionText);
  updateProfileProgress();
  if (!dialog.open) dialog.showModal();
}
function profileFromForm() {
  const data = Object.fromEntries(new FormData(document.querySelector("#profileForm")).entries());
  const country = data.country || preferredCountry();
  const city = cleanText(data.city);
  return {
    type:data.type || "owner", name:cleanText(data.name), country, city,
    region:country === "HU" ? (countyForCity(city) || cleanText(data.region)) : cleanText(data.regionText).slice(0, 120),
    languages:cleanText(data.languages), experience:data.experience === "" ? "" : Number(data.experience || 0),
    services:cleanText(data.services), about:cleanText(data.about), petName:cleanText(data.petName), petType:data.petType || "dog",
    petAge:data.petAge === "" ? "" : Number(data.petAge), petWeight:data.petWeight === "" ? "" : Number(data.petWeight),
    petTemperament:cleanText(data.petTemperament),
    centerId:["owner","center"].includes(data.type || "owner") ? "" : cleanText(data.center)
  };
}
function updateProfileProgress() {
  const list = document.querySelector("#profileChecklist");
  if (!list) return;
  const profile = document.querySelector("#profileDialog")?.open || state.profile ? profileFromForm() : state.profile;
  const result = profileCompletion(profile, profile?.type === "owner" ? "owner" : "provider");
  document.querySelector("#profileProgressText").textContent = `${result.percent}%`;
  const bar = document.querySelector("#profileProgressBar");
  bar.setAttribute("aria-valuenow", String(result.percent));
  bar.querySelector("span").style.width = `${result.percent}%`;
  list.innerHTML = result.checks.map(([key,ok]) => `<li class="${ok ? "done" : "missing"}"><span aria-hidden="true">${ok ? "✓" : "○"}</span>${t(key)}</li>`).join("");
  const isOwnerType = (profile?.type || "owner") === "owner";
  document.querySelectorAll(".pet-field").forEach(field => { field.hidden = !isOwnerType; });
  document.querySelectorAll(".provider-field").forEach(field => { field.hidden = isOwnerType; });
  // A specialist profile can link to the center or clinic profile of the same account.
  const centerField = document.querySelector("#profileCenterField");
  if (centerField) centerField.hidden = !(!isOwnerType && profile?.type !== "center" && centerProfile());
}
function requireMinimumProfile(mode) {
  if (isBackendConfigured(window.PAWBID_CONFIG) && !authSession) {
    showToast(t("authRequired"));
    openAuth("signin");
    return false;
  }
  const profile = profileForMode(mode);
  const result = profileCompletion(profile, mode);
  if (!result.complete) {
    showToast(mode === "provider" ? t("providerProfileIncomplete") : t("profileIncomplete"));
    openProfile(mode === "provider" ? (profile?.type || "vet") : "owner");
    return false;
  }
  return true;
}
function openRequest() {
  if (!requireMinimumProfile("owner")) return;
  const dialog = document.querySelector("#requestDialog");
  clearDialogError(dialog);
  const country = ownerProfile().country || preferredCountry();
  document.querySelector("#requestCountry").value = country;
  document.querySelector("#requestCountry").dataset.userChosen = "1";
  document.querySelector("#requestCity").value = ownerProfile().city || "";
  document.querySelector("#requestCounty").value = ownerProfile().region || countyForCity(ownerProfile().city) || "";
  document.querySelector("#requestCountyText").value = country === "HU" ? "" : (ownerProfile().region || "");
  applyCountyMode(country, document.querySelector("#requestCounty"), document.querySelector("#requestCountyText"));
  document.querySelector("#requestForm [name='petName']").value = ownerProfile().petName || "";
  document.querySelector("#requestPetType").value = ownerProfile().petType || "dog";
  if (!dialog.open) dialog.showModal();
}
function openDetail(id) {
  selectedRequestId = id;
  renderDetail(id);
  const dialog = document.querySelector("#detailDialog");
  if (!dialog.open) dialog.showModal();
}
function bookingForRequest(requestId) { return remoteBookings.find(item => item.requestId === requestId) || null; }
function bookingStatusLabel(status) {
  return {pending_confirmation:t("bookingPending"), confirmed:t("bookingConfirmed"), completed:t("bookingCompleted"),
    cancelled_by_owner:t("bookingCancelled"), cancelled_by_provider:t("bookingCancelled"), cancelled:t("bookingCancelled")}[status] || status;
}
function renderDetail(id) {
  const request = allRequests().find(item => item.id === id);
  if (!request) return;
  const me = currentUserId();
  const isOwner = Boolean(me && request.ownerUserId === me);
  const isDemo = Boolean(request.demo) || !request.remote;
  const booking = bookingForRequest(request.id);
  const isProvider = Boolean(me && booking && booking.providerUserId === me);
  const canOffer = isDemo ? request.status === "open" : Boolean(me && !isOwner && request.status === "open");
  document.querySelector("#detailTitle").textContent = localized(request.title);
  const offers = [...request.offers].sort((a,b) => offerTotal(a) - offerTotal(b));
  const canReviewHere = !isDemo && booking && booking.status === "completed";
  document.querySelector("#detailContent").innerHTML = `
    <div class="detail-meta">
      <span class="tag">${request.demo ? t("demoRequest") : isOwner ? t("yourRequest") : t("realRequest")}</span>
      <span class="tag">${escapeHtml(request.petName)} · ${escapeHtml(labelFor(petTypes,request.petType))}</span>
      <span class="tag">${escapeHtml(labelFor(services,request.service))}</span>
      <span class="tag">${escapeHtml(requestPlaceLabel(request))}</span>
      <span class="tag">${escapeHtml(labelFor(locationTypes,request.locationType))}</span>
      ${request.date ? `<span class="tag">${escapeHtml(request.date)}</span>` : ""}
    </div>
    <div class="detail-grid">
      <section class="detail-box"><h3>${t("details")}</h3><p>${escapeHtml(localized(request.details))}</p></section>
      <section class="detail-box"><h3>${t("budget")}</h3><p><strong>${money(request.budgetMin)} - ${money(request.budgetMax)}</strong></p><p>${request.offers.length} ${request.offers.length === 1 ? t("offer") : t("offers")}</p>
        ${!isDemo && isOwner && request.status === "open" ? `<button class="button button-secondary button-small" type="button" data-cancel-request="${escapeHtml(request.id)}">${t("cancelRequest")}</button>` : ""}
        ${!isDemo && isOwner && request.status === "accepted" ? `<span class="badge badge-accepted">${t("accepted")}</span>` : ""}
      </section>
    </div>
    ${booking ? `<section class="detail-box booking-box">
      <h3>${t("bookings")}</h3>
      <p><span class="badge badge-accepted">${escapeHtml(bookingStatusLabel(booking.status))}</span> · ${money(booking.acceptedTotal)}</p>
      <div class="dialog-actions booking-actions">
        ${booking.status === "pending_confirmation" && isProvider ? `<button class="button button-primary button-small" type="button" data-booking-action="confirm" data-booking-id="${escapeHtml(booking.id)}">${t("confirmBooking")}</button>` : ""}
        ${booking.status === "confirmed" && isOwner ? `<button class="button button-primary button-small" type="button" data-booking-action="complete" data-booking-id="${escapeHtml(booking.id)}">${t("completeBooking")}</button>` : ""}
        ${["pending_confirmation","confirmed"].includes(booking.status) ? `<button class="button button-secondary button-small" type="button" data-booking-action="cancel" data-booking-id="${escapeHtml(booking.id)}">${t("cancelBooking")}</button>` : ""}
      </div>
      <label class="care-field"><span>${t("careInstructions")}</span><textarea rows="3" maxlength="2000" data-care-input="${escapeHtml(booking.id)}" placeholder="${escapeHtml(t("careInstructionsPlaceholder"))}" ${["pending_confirmation","confirmed"].includes(booking.status) ? "" : "disabled"}>${escapeHtml(booking.careInstructions || "")}</textarea></label>
      ${["pending_confirmation","confirmed"].includes(booking.status) ? `<div class="dialog-actions"><button class="button button-secondary button-small" type="button" data-save-care="${escapeHtml(booking.id)}">${t("saveCare")}</button></div>` : ""}
    </section>` : ""}
    <h3>${t("compareOffers")}</h3>
    <p class="form-note payment-note">${t("paymentNote")}</p>
    ${offers.length ? `<div class="offer-list">${offers.map(offer => `
      <article class="offer-card ${request.acceptedOfferId === offer.id ? "accepted" : ""}">
        <div>
          <h4>${escapeHtml(offer.provider)}</h4>
          <p>${escapeHtml(profileLabel(offer.profileType))}${offer.experience ? ` · ${offer.experience} ${t("yearsExperience")}` : ""}${offer.available ? ` · ${escapeHtml(offer.available)}` : ""}</p>
          <p>${escapeHtml(localized(offer.note))}</p>
          <p class="offer-cancellation"><strong>${t("cancellationTerms")}:</strong> ${escapeHtml(offer.cancellation ? localized(offer.cancellation) : t("cancellationNotStated"))}</p>
        </div>
        <div class="offer-total"><small>${t("totalPrice")}</small><strong>${money(offerTotal(offer))}</strong>
          ${request.acceptedOfferId === offer.id ? `<span class="badge badge-accepted">${t("acceptedOffer")}</span>` : (request.status === "open" && (isDemo || isOwner) && offer.status !== "declined" ? `<button class="button button-primary button-small" type="button" data-accept-offer="${escapeHtml(offer.id)}">${t("acceptOffer")}</button> <button class="button button-secondary button-small" type="button" data-decline-offer="${escapeHtml(offer.id)}">${t("declineOffer")}</button>` : "")}
          ${!isDemo && me && offer.providerUserId === me && offer.status === "submitted" ? `<button class="button button-secondary button-small" type="button" data-withdraw-offer="${escapeHtml(offer.id)}">${t("withdrawOffer")}</button>` : ""}
        </div>
        <div class="offer-lines">
          <span>${t("base")}: ${money(offer.base)}</span>
          <span>${t("optionalExtras")}: ${money(offer.extras)}</span>
          <span>${t("medicineMaterials")}: ${money(offer.medicine)}</span>
          <span>${t("travel")}: ${money(offer.travel)}</span>
        </div>
      </article>`).join("")}</div>` : `<p class="dashboard-empty">${t("noOffersYet")}</p>`}
    ${canOffer ? (isDemo ? `<form class="offer-form" id="offerForm">
      <h3>${t("sendOffer")}</h3>
      <div class="form-grid">
        <label><span>${t("providerName")}</span><input name="provider" required maxlength="90" value="${escapeHtml(providerProfile()?.name || "")}"></label>
        <label><span>${t("profileType")}</span><select name="profileType">${profileTypes.filter(([id]) => id !== "owner").map(([id,,names]) => `<option value="${id}" ${providerProfile()?.type === id ? "selected" : ""}>${escapeHtml(localized(names))}</option>`).join("")}</select></label>
        <label><span>${t("basePrice")}</span><input name="base" type="number" min="0" step="100" required></label>
        <label><span>${t("extrasPrice")}</span><input name="extras" type="number" min="0" step="100" value="0"></label>
        <label><span>${t("medicinePrice")}</span><input name="medicine" type="number" min="0" step="100" value="0"></label>
        <label><span>${t("travelPrice")}</span><input name="travel" type="number" min="0" step="100" value="0"></label>
        <label><span>${t("experienceYears")}</span><input name="experience" type="number" min="0" max="70" value="${escapeHtml(providerProfile()?.experience || "")}"></label>
        <label><span>${t("available")}</span><input name="available" maxlength="80"></label>
        <label class="full"><span>${t("offerNote")}</span><textarea name="note" rows="4" maxlength="900" required placeholder="${escapeHtml(t("offerNotePlaceholder"))}"></textarea></label>
        <label class="full"><span>${t("cancellationTerms")}</span><textarea name="cancellation" rows="2" maxlength="300" required minlength="10" placeholder="${escapeHtml(t("cancellationTermsPlaceholder"))}"></textarea></label>
      </div>
      <div class="dialog-actions"><button class="button button-primary" type="submit">${t("submitOffer")}</button></div>
    </form>` : `<form class="offer-form" id="offerForm">
      <h3>${t("sendOffer")}</h3>
      <div class="form-grid">
        <label><span>${t("profileType")}</span><select name="profileType">${(providerProfiles().length ? providerProfiles() : [{type:"vet"}]).map(profile => `<option value="${profile.type}" ${matchingRoleTypes(request)[0] === profile.type ? "selected" : ""}>${escapeHtml(profileLabel(profile.type))}${profile.name ? ` · ${escapeHtml(profile.name)}` : ""}</option>`).join("")}</select></label>
        <label><span>${t("basePrice")}</span><input name="base" type="number" min="0" step="100" required></label>
        <label><span>${t("extrasPrice")}</span><input name="extras" type="number" min="0" step="100" value="0"></label>
        <label><span>${t("medicinePrice")}</span><input name="medicine" type="number" min="0" step="100" value="0"></label>
        <label><span>${t("travelPrice")}</span><input name="travel" type="number" min="0" step="100" value="0"></label>
        <label><span>${t("available")}</span><input name="available" maxlength="80"></label>
        <label class="full"><span>${t("offerNote")}</span><textarea name="note" rows="4" maxlength="900" required placeholder="${escapeHtml(t("offerNotePlaceholder"))}"></textarea></label>
        <label class="full"><span>${t("cancellationTerms")}</span><textarea name="cancellation" rows="2" maxlength="300" required minlength="10" placeholder="${escapeHtml(t("cancellationTermsPlaceholder"))}"></textarea></label>
      </div>
      <div class="dialog-actions"><button class="button button-primary" type="submit">${t("submitOffer")}</button></div>
    </form>`) : !me ? `<p class="form-note">${t("authRequired")}</p>` : ""}
    ${canReviewHere ? `<form class="report-form" id="reviewFormInline"><h3>${t("writeReview")}</h3>
      <p class="form-note">${t("reviewNeedsBooking")} · ${escapeHtml(bookingStatusLabel(booking.status))}</p>
      <input type="hidden" name="bookingId" value="${escapeHtml(booking.id)}">
      <div class="form-grid">
        <label><span>${t("yourName")}</span><input name="reviewerName" required maxlength="80" value="${escapeHtml((isProvider ? providerProfile() : ownerProfile())?.name || state.profile?.name || "")}"></label>
        ${isProvider ? `<input type="hidden" name="providerName" value="${escapeHtml(request.owner || "")}">` : `<label><span>${t("providerName")}</span><input name="providerName" required maxlength="90"></label>`}
        <label class="full"><span>${t("reviewTitle")}</span><input name="title" required maxlength="100"></label>
        <label class="full"><span>${t("reviewBody")}</span><textarea name="body" required rows="3" maxlength="900"></textarea></label>
        <label><span>${t("rating")}</span><select name="rating"><option value="5">5 ★</option><option value="4">4 ★</option><option value="3">3 ★</option><option value="2">2 ★</option><option value="1">1 ★</option></select></label>
      </div>
      <div class="dialog-actions"><button class="button button-primary button-small" type="submit">${t("publishReview")}</button></div>
    </form>` : ""}
    ${!isDemo && isBackendConfigured(window.PAWBID_CONFIG) ? `<details class="report-details"><summary>${t("reportContent")}</summary>
      <form id="reportFormInline" class="report-form"><label><span>${t("reportReason")}</span><textarea name="reason" rows="2" maxlength="1000" required minlength="5"></textarea></label>
      <div class="dialog-actions"><button class="button button-secondary button-small" type="submit">${t("reportContent")}</button></div></form></details>` : ""}`;
  bindDetailHandlers(request);
}
function bindDetailHandlers(request) {
  document.querySelectorAll("[data-accept-offer]").forEach(button => {
    button.addEventListener("click", async () => {
      if (backendMode(window.PAWBID_CONFIG) === "api" && authSession && request.remote) {
        try { await acceptOffer(request, button.dataset.acceptOffer); showToast(t("offerAccepted")); }
        catch (error) { console.error(error); toastError(error); }
        return;
      }
      if (supabaseClient && authSession && request.remote) {
        try { await acceptOffer(request, button.dataset.acceptOffer); showToast(t("offerAccepted")); }
        catch (error) { console.error(error); toastError(error); }
        return;
      }
      if (!isBackendConfigured(window.PAWBID_CONFIG) || request.demo) {
        state.accepted[request.id] = button.dataset.acceptOffer;
        saveState();
        renderRequests(); renderDemoRequests(); renderDashboard();
        renderDetail(request.id);
        showToast(t("offerAccepted"));
      }
    });
  });
  document.querySelectorAll("[data-withdraw-offer]").forEach(button => {
    button.addEventListener("click", async () => {
      const offer = remoteOffers.find(item => item.id === button.dataset.withdrawOffer);
      if (!offer) return;
      try { await withdrawOffer(offer); showToast(t("offerWithdrawn")); }
      catch (error) { console.error(error); toastError(error); }
    });
  });
  document.querySelectorAll("[data-decline-offer]").forEach(button => {
    button.addEventListener("click", async () => {
      try { await declineOffer(request, button.dataset.declineOffer); showToast(t("offerDeclined")); }
      catch (error) { console.error(error); toastError(error); }
    });
  });
  const cancelButton = document.querySelector("[data-cancel-request]");
  if (cancelButton) cancelButton.addEventListener("click", async () => {
    try { await cancelRequest(request); showToast(t("requestCancelled")); }
    catch (error) { console.error(error); toastError(error); }
  });
  document.querySelectorAll("[data-booking-action]").forEach(button => {
    button.addEventListener("click", async () => {
      const booking = remoteBookings.find(item => item.id === button.dataset.bookingId);
      if (!booking) return;
      try { await bookingAction(booking, button.dataset.bookingAction); showToast(t("bookingUpdated")); }
      catch (error) { console.error(error); toastError(error); }
    });
  });
  document.querySelectorAll("[data-save-care]").forEach(button => {
    button.addEventListener("click", async () => {
      const booking = remoteBookings.find(item => item.id === button.dataset.saveCare);
      const input = document.querySelector(`[data-care-input="${button.dataset.saveCare}"]`);
      if (!booking || !input) return;
      try { await saveCareInstructions(booking, input.value.trim()); showToast(t("careSaved")); }
      catch (error) { console.error(error); toastError(error); }
    });
  });
  const inlineReview = document.querySelector("#reviewFormInline");
  if (inlineReview) inlineReview.addEventListener("submit", async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const review = {bookingId:data.bookingId, reviewerName:cleanText(data.reviewerName), providerName:cleanText(data.providerName), context:"", rating:Number(data.rating), title:cleanText(data.title), body:cleanText(data.body)};
    if (!validateReview(review)) { showToast(t("reviewInvalid")); return; }
    try { await syncReviewToSupabase(review); showToast(t("reviewPublished")); inlineReview.reset(); await refreshRemote(); }
    catch (error) { console.error(error); toastError(error); }
  });
  const reportForm = document.querySelector("#reportFormInline");
  if (reportForm) reportForm.addEventListener("submit", async event => {
    event.preventDefault();
    const reason = cleanText(new FormData(event.currentTarget).get("reason"));
    if (reason.length < 5) { showToast(t("reportReason")); return; }
    try { await submitReport("request", request.id, reason); reportForm.reset(); showToast(t("reportSent")); }
    catch (error) { console.error(error); toastError(error); }
  });
  const offerForm = document.querySelector("#offerForm");
  if (offerForm) offerForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (request.demo) {
      const localResult = profileCompletion(providerProfile(), "provider");
      if (!localResult.complete) {
        showToast(t("providerProfileIncomplete"));
        openProfile(providerProfile()?.type || "vet");
        return;
      }
    } else if (!requireMinimumProfile("provider")) return;
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const cancellation = cleanText(data.cancellation);
    if (cancellation.length < 10) { showToast(t("cancellationMissing")); return; }
    const offer = {
      id:`offer-${Date.now()}`,
      requestId:request.id,
      provider:cleanText(data.provider || profileByType(data.profileType)?.name || providerProfile()?.name),
      profileType:data.profileType || providerProfile()?.type,
      experience:Number(data.experience || profileByType(data.profileType)?.experience || providerProfile()?.experience || 0),
      base:Number(data.base || 0),
      extras:Number(data.extras || 0),
      medicine:Number(data.medicine || 0),
      travel:Number(data.travel || 0),
      available:cleanText(data.available),
      note:cleanText(data.note),
      cancellation,
      createdAt:new Date().toISOString()
    };
    if (!isBackendConfigured(window.PAWBID_CONFIG) || request.demo) {
      state.offers.push(offer);
      saveState();
      renderRequests(); renderDemoRequests(); renderDashboard(); renderDetail(request.id);
      showToast(t("offerSent"));
      return;
    }
    try {
      await syncOfferToSupabase(offer, request);
      showToast(t("offerSynced"));
      await refreshRemote();
    } catch (error) {
      console.error(error);
      toastError(error);
    }
  });
}
function allReviews() {
  if (demoMode()) return [...state.reviews, ...demoReviews];
  return [...remoteReviews, ...demoReviews];
}
function stars(rating) {
  const value = Math.max(0, Math.min(5, Math.round(Number(rating || 0))));
  return `<span class="stars" aria-label="${value} / 5">${"★".repeat(value)}<span class="stars-empty">${"★".repeat(5 - value)}</span></span>`;
}
function renderReviews() {
  const grid = document.querySelector("#reviewGrid");
  if (!grid) return;
  const reviews = allReviews();
  const realReviews = reviews.filter(review => !review.demo);
  const average = averageRating(realReviews);
  document.querySelector("#ratingSummary").innerHTML = realReviews.length ? `<strong>${average.toFixed(1)}</strong>${stars(average)}<span>${realReviews.length} ${t("reviewsCount")} · ${t("averageRating")}</span>` : "";
  document.querySelector("#reviewEmpty").hidden = reviews.length !== 0;
  const gate = document.querySelector("#reviewGateNote");
  const gateButton = document.querySelector("#reviewSignIn");
  const gated = isBackendConfigured(window.PAWBID_CONFIG);
  if (gate) { gate.hidden = !gated; gate.textContent = t("reviewGate"); }
  if (gateButton) gateButton.hidden = !gated || Boolean(authSession);
  document.querySelectorAll("#reviewForm input, #reviewForm textarea, #reviewForm button[type='submit'], #starInput button").forEach(field => { field.disabled = gated; });
  grid.innerHTML = reviews.map(review => `
    <article class="review-card">
      <div class="review-head"><span class="pet-avatar" aria-hidden="true">${escapeHtml(cleanText(review.reviewerName).slice(0,1).toUpperCase() || "P")}</span>
      <div><strong>${escapeHtml(review.reviewerName)}</strong><small>${escapeHtml(review.providerName)}${review.context ? ` · ${escapeHtml(localized(review.context))}` : ""}</small></div>
      <span class="badge ${review.demo || !review.remote ? "badge-demo" : "badge-open"}">${review.demo ? t("demo") : review.remote ? t("synced") : t("localRequest")}</span></div>
      ${stars(review.rating)}<h3>${escapeHtml(localized(review.title))}</h3><p>${escapeHtml(localized(review.body))}</p>
    </article>`).join("");
}
function renderAuthState() {
  const status = document.querySelector("#authStatus");
  const button = document.querySelector("#authButton");
  const banner = document.querySelector("#backendBanner");
  if (!status || !button || !banner) return;
  const configured = isBackendConfigured(window.PAWBID_CONFIG);
  status.textContent = authSession?.user?.email ? `${t("signedInAs")}: ${authSession.user.email}` : configured ? "" : t("guestMode");
  button.textContent = authSession ? t("signOut") : t("signIn");
  document.querySelectorAll("[data-open-signup]").forEach(joinButton => { joinButton.hidden = Boolean(authSession); });
  banner.textContent = backendStatus === "live" ? t("backendLive") : backendStatus === "error" ? t("backendError") : backendStatus === "loading" ? "" : t("backendDemo");
  banner.hidden = backendStatus === "loading";
  banner.dataset.status = backendStatus;
}
let passwordRecovery = false;
let oauthProviders = {google:null, apple:null};
let oauthPending = false;
let oauthGuardBlocked = false;
function oauthLabel(provider) { return provider === "google" ? "Google" : provider === "apple" ? "Apple" : "Google / Apple"; }
// Which identity provider an account was created or signed in with, as far as the public user object shows.
function authRedirectProvider(session) {
  const user = session?.user;
  const meta = user?.app_metadata?.provider;
  if (meta && meta !== "email" && meta !== "phone") return meta;
  const external = (Array.isArray(user?.identities) ? user.identities : []).filter(item => item.provider && item.provider !== "email" && item.provider !== "phone");
  return external.length ? external[external.length - 1].provider : "google";
}
// Account linking rule as one pure function (tested in tests/validate.mjs):
// "linked" means the provider sign-in landed in an acceptable account (a brand new one, or an existing one
// whose email is verified). "provider-unverified" means the provider did not confirm the email.
// "existing-unverified" means an older account was merged even though its email was not verified.
function oauthLinkVerdict(provider, user, identities) {
  const list = Array.isArray(identities) ? identities : (Array.isArray(user?.identities) ? user.identities : []);
  const providerIdentity = list.find(item => item && item.provider === provider);
  if (!providerIdentity) return "none";
  const providerVerified = providerIdentity.identity_data?.email_verified === true;
  if (!providerVerified) return "provider-unverified";
  const emailIdentity = list.find(item => item && item.provider === "email");
  if (emailIdentity) {
    const emailVerified = emailIdentity.identity_data?.email_verified === true || Boolean(user?.email_confirmed_at);
    return emailVerified ? "linked" : "existing-unverified";
  }
  // No email identity: a returning Google or Apple user is fine. A password account created earlier and merged by
  // the provider sign-in shows up as a provider identity created well after the user row itself.
  const userCreated = Date.parse(user?.created_at || "");
  const identityCreated = Date.parse(providerIdentity.created_at || "");
  if (Number.isFinite(userCreated) && Number.isFinite(identityCreated) && identityCreated - userCreated > 60000) return "existing-unverified";
  return "linked";
}
function oauthErrorKey(code, description, error) {
  const c = String(code || "").toLowerCase();
  const d = String(description || "");
  const e = String(error || "").toLowerCase();
  if (c === "provider_email_needs_verification") return "oauthProviderUnverified";
  if (c === "email_exists") return "oauthEmailExists";
  if (c === "identity_already_exists") return "linkAlreadyLinked";
  if (c === "manual_linking_disabled") return "linkNotEnabled";
  if (/error creating identity|existing email is not verified|provider email is not verified/i.test(d)) return "oauthLinkBlocked";
  if (/unverified email with/i.test(d)) return "oauthProviderUnverified";
  if (/already linked/i.test(d)) return "linkAlreadyLinked";
  if (/manual linking is disabled/i.test(d)) return "linkNotEnabled";
  if (/cancel|denied/i.test(d) || e === "access_denied") return "oauthCancelled";
  return "oauthFailed";
}
function authErrorCopy(params, provider) {
  const key = oauthErrorKey(params.get("error_code"), params.get("error_description") || params.get("error"), params.get("error"));
  return t(key).replace(/\{provider\}/g, oauthLabel(provider));
}
function oauthModeAvailable() { return backendMode(window.PAWBID_CONFIG) === "supabase" && Boolean(window.supabase?.createClient); }
// Ask Supabase which external providers are switched on. /auth/v1/settings is public. When the
// provider is off, the button says so plainly instead of sending the visitor to an error page.
async function refreshOAuthProviders() {
  if (!oauthModeAvailable()) { renderOAuthButtons(); return; }
  try {
    const base = window.PAWBID_CONFIG.supabaseUrl.replace(/\/$/, "");
    const response = await fetch(`${base}/auth/v1/settings`, {headers:{apikey:window.PAWBID_CONFIG.supabaseAnonKey}});
    const settings = await response.json();
    const external = settings.external || {};
    oauthProviders = {google:external.google === true, apple:external.apple === true};
  } catch { oauthProviders = {google:null, apple:null}; }
  renderOAuthButtons();
  renderSignInMethods();
}
function renderOAuthButtons() {
  const box = document.querySelector("#oauthButtons");
  if (!box) return;
  const available = oauthModeAvailable() && !passwordRecovery;
  box.hidden = !available;
  box.querySelectorAll("[data-oauth]").forEach(button => {
    const provider = button.dataset.oauth;
    const on = oauthProviders[provider];
    button.disabled = oauthPending || !available;
    button.classList.toggle("oauth-off", on === false);
    const label = button.querySelector("[data-oauth-label]");
    if (label) label.textContent = t(provider === "google" ? "continueGoogle" : "continueApple");
  });
  const status = document.querySelector("#oauthStatus");
  if (status) {
    const notes = [oauthProviders.google === false ? t("oauthGoogleOff") : "", oauthProviders.apple === false ? t("oauthAppleOff") : ""].filter(Boolean);
    status.textContent = notes.join(" ");
    status.hidden = !available || notes.length === 0;
  }
}
async function startOAuth(provider) {
  if (!oauthModeAvailable()) { showToast(t("backendDemo")); return; }
  if (oauthPending) return;
  const key = provider === "google" ? "oauthGoogleOff" : "oauthAppleOff";
  if (oauthProviders[provider] === false) { showToast(t(key)); return; }
  // Remember the role and name chosen in the join form so the profile dialog can open prefilled after the redirect.
  setPendingRoleTypes(selectedRoleTypes());
  const name = cleanText(document.querySelector("#authForm [name='name']")?.value);
  if (name) localStorage.setItem("pawbid-pending-profile-name", name);
  localStorage.setItem("pawbid-oauth-return", provider);
  oauthPending = true;
  renderOAuthButtons();
  try {
    const result = await supabaseClient.auth.signInWithOAuth({provider, options:{redirectTo:SITE_URL}});
    if (result?.error) throw result.error;
    if (result?.data?.url) {
      // Some browsers block the automatic redirect; navigating explicitly keeps the flow honest.
      window.location.assign(result.data.url);
      // If the browser refuses to leave the page, unlock the buttons after a while.
      setTimeout(() => { if (oauthPending) { oauthPending = false; localStorage.removeItem("pawbid-oauth-return"); renderOAuthButtons(); } }, 15000);
      return;
    }
    // Nothing to open: unlock the buttons and say so instead of leaving them stuck.
    localStorage.removeItem("pawbid-oauth-return");
    oauthPending = false;
    renderOAuthButtons();
    showToast(t("oauthFailed").replace("{provider}", oauthLabel(provider)));
  } catch (error) {
    console.error("OAuth start failed", error);
    const message = String(error?.message || "");
    localStorage.removeItem("pawbid-oauth-return");
    oauthPending = false;
    renderOAuthButtons();
    if (/not enabled|unsupported provider/i.test(message)) { oauthProviders[provider] = false; renderOAuthButtons(); showToast(t(key)); }
    else showToast(t("oauthFailed").replace("{provider}", oauthLabel(provider)));
  }
}
// Coming back with the browser's back button restores the page from cache; unlock the buttons.
if (typeof window.addEventListener === "function") window.addEventListener("pageshow", event => {
  if (!event.persisted || !oauthPending) return;
  oauthPending = false;
  localStorage.removeItem("pawbid-oauth-return");
  renderOAuthButtons();
});
// After an OAuth redirect the visitor lands on the live site with a session. Load the existing
// PawBid profile, or open the profile dialog prefilled with the name from the provider.
let authRedirect = {mode:null, provider:""};
function readAuthRedirectParams() {
  return new URLSearchParams((window.location.hash || "").replace(/^#/, "") + "&" + (window.location.search || "").replace(/^\?/, ""));
}
function clearAuthRedirectUrl() {
  if (window.history?.replaceState) window.history.replaceState(null, "", window.location.pathname);
}
function handleOAuthReturn(session) {
  const oauthFlag = localStorage.getItem("pawbid-oauth-return");
  const linkFlag = localStorage.getItem("pawbid-link-return");
  const params = readAuthRedirectParams();
  const hasError = Boolean(params.get("error") || params.get("error_description") || params.get("error_code"));
  const urlReturn = /[?#&](code|error|error_description)=/.test(window.location.search + window.location.hash);
  const returned = Boolean(oauthFlag) || urlReturn;
  authRedirect = {mode:null, provider:""};
  if (!returned && !linkFlag) return false;
  const provider = (oauthFlag && oauthFlag !== "1" ? oauthFlag : "") || linkFlag || authRedirectProvider(session);
  localStorage.removeItem("pawbid-oauth-return");
  localStorage.removeItem("pawbid-link-return");
  if (hasError) {
    clearAuthRedirectUrl();
    showToast(authErrorCopy(params, provider));
    return false;
  }
  if (linkFlag) {
    clearAuthRedirectUrl();
    if (!session) return false;
    authRedirect = {mode:"link", provider};
    return true;
  }
  if (!oauthFlag && !urlReturn) { clearAuthRedirectUrl(); return false; }
  clearAuthRedirectUrl();
  if (!session) return false;
  authRedirect = {mode:"oauth", provider};
  return true;
}
// Signed-in sign-in methods: which providers are linked and which can still be linked from account settings.
function signInMethodsFor(user) {
  const identities = Array.isArray(user?.identities) ? user.identities : [];
  const emailIdentity = identities.find(item => item && item.provider === "email");
  const emailVerified = Boolean(user?.email_confirmed_at) || Boolean(emailIdentity && emailIdentity.identity_data?.email_verified === true);
  const methods = [];
  if (emailIdentity || user?.email) {
    methods.push({provider:"email", label:t("methodEmail"), email:(emailIdentity && emailIdentity.identity_data?.email) || user?.email || "", verified:emailIdentity ? Boolean(emailIdentity.identity_data?.email_verified === true || user?.email_confirmed_at) : emailVerified, linked:Boolean(emailIdentity)});
  }
  for (const provider of ["google","apple"]) {
    const identity = identities.find(item => item && item.provider === provider);
    if (identity) methods.push({provider, label:t(provider === "google" ? "methodGoogle" : "methodApple"), email:identity.identity_data?.email || "", verified:identity.identity_data?.email_verified === true, linked:true});
  }
  return {emailVerified, methods, identities};
}
let linkPending = false;
function renderSignInMethods() {
  const box = document.querySelector("#dashboardSignIn");
  if (!box) return;
  if (backendMode(window.PAWBID_CONFIG) !== "supabase" || !authSession?.user) {
    box.innerHTML = `<p class="dashboard-empty">${t("notSignedIn")}</p>`;
    return;
  }
  const info = signInMethodsFor(authSession.user);
  const rows = info.methods.map(method => {
    const isEmail = method.provider === "email";
    const badgeClass = isEmail ? (method.verified ? "badge-open" : "badge-demo") : "badge-accepted";
    const badgeText = isEmail ? (method.verified ? t("verifiedBadge") : t("unverifiedBadge")) : t("linkedBadge");
    return `
    <div class="dashboard-item sign-in-method"><strong>${escapeHtml(method.label)}</strong><small>${escapeHtml(method.email || "")}</small><span class="badge ${badgeClass}">${badgeText}</span></div>`;
  }).join("");
  const linkable = ["google","apple"].filter(provider => !info.methods.some(method => method.provider === provider && method.linked));
  const buttons = linkable.map(provider => {
    const off = oauthProviders[provider] === false;
    const disabled = !info.emailVerified || off || linkPending;
    return `<button class="button button-secondary button-small" type="button" data-link-provider="${provider}" ${disabled ? "disabled" : ""}>${t(provider === "google" ? "linkGoogle" : "linkApple")}</button>`;
  }).join(" ");
  const notes = [];
  if (!info.emailVerified) notes.push(t("linkNeedsVerifiedEmail"));
  else {
    notes.push(t("linkNote"));
    if (linkable.some(provider => oauthProviders[provider] === false)) notes.push(t("linkNotEnabled"));
  }
  box.innerHTML = `${rows}${buttons ? `<div class="link-actions">${buttons}</div>` : ""}<p class="form-note" id="signInMethodsNote">${escapeHtml(notes.join(" "))}</p>`;
  box.querySelectorAll("[data-link-provider]").forEach(button => button.addEventListener("click", () => startLinkIdentity(button.dataset.linkProvider)));
}
async function startLinkIdentity(provider) {
  if (!oauthModeAvailable() || !authSession) { showToast(t("notSignedIn")); return; }
  if (linkPending) return;
  const info = signInMethodsFor(authSession.user);
  if (!info.emailVerified) { showToast(t("linkNeedsVerifiedEmail")); return; }
  if (oauthProviders[provider] === false) { showToast(t("linkNotEnabled")); return; }
  localStorage.setItem("pawbid-link-return", provider);
  linkPending = true;
  renderSignInMethods();
  try {
    const result = await supabaseClient.auth.linkIdentity({provider, options:{redirectTo:SITE_URL}});
    if (result?.error) throw result.error;
    if (result?.data?.url) {
      window.location.assign(result.data.url);
      setTimeout(() => { if (linkPending) { linkPending = false; localStorage.removeItem("pawbid-link-return"); renderSignInMethods(); } }, 15000);
      return;
    }
    localStorage.removeItem("pawbid-link-return");
    linkPending = false;
    renderSignInMethods();
    showToast(t("linkFailed").replace(/\{provider\}/g, oauthLabel(provider)));
  } catch (error) {
    console.error("Link identity failed", error);
    localStorage.removeItem("pawbid-link-return");
    linkPending = false;
    renderSignInMethods();
    const message = String(error?.message || "");
    const code = String(error?.code || error?.error_code || "");
    if (code === "manual_linking_disabled" || /manual linking is disabled/i.test(message)) showToast(t("linkNotEnabled"));
    else if (code === "identity_already_exists" || /already linked/i.test(message)) showToast(t("linkAlreadyLinked"));
    else showToast(t("linkFailed").replace(/\{provider\}/g, oauthLabel(provider)));
  }
}
function setAuthAlert(message) {
  const alert = document.querySelector("#authAlert");
  if (!alert) return;
  alert.textContent = message || "";
  alert.hidden = !message;
}
function openAuth(mode, pendingType) {
  authMode = mode || authMode;
  setAuthAlert("");
  if (pendingType) setPendingRoleTypes([pendingType, ...pendingRoleTypes().filter(type => type !== pendingType)]);
  populateControls();
  document.querySelectorAll("[data-auth-mode]").forEach(button => button.classList.toggle("active", button.dataset.authMode === authMode));
  renderAuthMode();
  const dialog = document.querySelector("#authDialog");
  if (!dialog.open) dialog.showModal();
}
function renderAuthMode() {
  const recovery = passwordRecovery;
  const signup = authMode === "signup" && !recovery;
  document.querySelector("#authSubmit").textContent = recovery ? t("savePassword") : signup ? t("createAccount") : t("signIn");
  document.querySelector("#authTitleText").textContent = recovery ? t("resetTitle") : signup ? t("signupTitle") : t("authTitle");
  ["#signupNameField","#signupRoleField","#signupTermsField"].forEach(selector => {
    const field = document.querySelector(selector);
    if (field) field.hidden = !signup;
  });
  const terms = document.querySelector("#authTerms");
  if (terms) terms.required = signup;
  document.querySelectorAll("[data-auth-mode]").forEach(button => button.classList.toggle("active", !recovery && button.dataset.authMode === authMode));
  const tabs = document.querySelector(".auth-tabs");
  if (tabs) tabs.hidden = recovery;
  const passwordInput = document.querySelector("#authForm [name='password']");
  passwordInput.setAttribute("minlength", "10");
  passwordInput.setAttribute("autocomplete", recovery ? "new-password" : signup ? "new-password" : "current-password");
  document.querySelector("#authPasswordHint").textContent = t("passwordHint");
  document.querySelector("#forgotPassword").hidden = recovery || authMode === "signup" || backendMode(window.PAWBID_CONFIG) !== "supabase";
  document.querySelector("#resendConfirmation").hidden = recovery || backendMode(window.PAWBID_CONFIG) !== "supabase" || !localStorage.getItem("pawbid-confirmation-pending");
  document.querySelector("#authNote").textContent = t("authNote");
  const oauthBox = document.querySelector("#oauthButtons");
  if (oauthBox) oauthBox.hidden = !oauthModeAvailable() || recovery;
  renderOAuthButtons();
}
async function apiRequest(path, options = {}) {
  const base = window.PAWBID_CONFIG.apiBaseUrl.replace(/\/$/, "");
  const method = options.method || "GET";
  const run = async () => {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {"content-type":"application/json", ...(apiToken ? {authorization:`Bearer ${apiToken}`} : {})},
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || `API ${response.status}`);
      error.userFacing = response.status < 500;
      throw error;
    }
    return data;
  };
  // Reads are safe to retry. Writes are reconciled by their callers before any repeat.
  return method === "GET" ? retryNetwork(run) : run();
}
const SITE_URL = "https://wael-aljamal.github.io/pawbid-hungary/";
function userError(message) {
  const error = new Error(message);
  error.userFacing = true;
  return error;
}
function backendRequired() {
  if (!isBackendConfigured(window.PAWBID_CONFIG)) return false;
  if (!authSession) throw userError(t("notSignedIn"));
  return true;
}
async function syncProfileToApi(profile = state.profile) {
  if (!apiToken || !profile) return false;
  const data = await retryNetwork(
    () => apiRequest("/api/profiles/me", {method:"PUT", body:profile}),
    async () => {
      const found = await apiRequest(`/api/profiles/me?type=${encodeURIComponent(profile.type)}`);
      return found.profile?.type === profile.type ? found : null;
    }
  );
  remoteProfileId = data.profile?.id || null;
  if (data.profile?.type) remoteProfileIds[data.profile.type] = data.profile.id;
  return true;
}
function normalizeApiProfile(row) {
  return {...row, experience:row.experience ?? "", petAge:row.petAge ?? "", petWeight:row.petWeight ?? ""};
}
async function loadApiProfile() {
  if (!apiToken) return;
  const data = await apiRequest("/api/profiles/me");
  const rows = Array.isArray(data.profiles) ? data.profiles : data.profile ? [data.profile] : [];
  const activeType = state.profile?.type;
  rows.forEach(row => {
    const profile = normalizeApiProfile(row);
    state.profiles[profile.type] = profile;
    remoteProfileIds[profile.type] = row.id;
  });
  if (rows.length) {
    state.profile = profileByType(activeType) || ownerProfile() || providerProfile();
    remoteProfileId = remoteProfileIds[state.profile.type] || null;
    saveState();
  }
}
async function loadApiData() {
  const jobs = [
    ["requests", () => apiRequest("/api/requests"), data => { remoteRequests = (data.requests || []).map(row => ({...row,remote:true,demo:false,offers:[]})); }],
    ["offers", () => apiRequest("/api/offers"), data => { remoteOffers = (data.offers || []).map(row => ({...row,remote:true})); }],
    ["reviews", () => apiRequest("/api/reviews"), data => { remoteReviews = (data.reviews || []).map(row => ({...row,remote:true,demo:false})); }]
  ];
  if (authSession) {
    jobs.push(["bookings", () => apiRequest("/api/bookings"), data => { remoteBookings = data.bookings || []; }]);
    jobs.push(["pets", () => apiRequest("/api/pets"), data => { remotePets = (data.pets || []).map(pet => ({...pet,petType:pet.pet_type})); }]);
    jobs.push(["notifications", () => apiRequest("/api/notifications"), data => { remoteNotifications = (data.notifications || []).map(row => ({id:row.id,requestId:row.request_id,profileType:row.profile_type,roleTypes:[row.profile_type],title:row.request_title,city:row.city_name,service:row.service,createdAt:row.created_at,readAt:row.read_at})); }]);
  }
  const results = await Promise.allSettled(jobs.map(async ([,run,apply]) => apply(await run())));
  const failures = results.filter(result => result.status === "rejected");
  failures.forEach(result => console.error(result.reason));
  if (failures.length === jobs.length) throw failures[0].reason;
}
async function syncProfileToSupabase(profile = state.profile) {
  if (backendMode(window.PAWBID_CONFIG) === "api") return syncProfileToApi(profile);
  if (!supabaseClient || !profile || !authSession) throw userError(t("notSignedIn"));
  setProfile(profile);
  // minimum_complete and verification_status are computed by the database, never sent by the browser.
  // Insert and update are separate so an update never tries to rewrite user_id or profile_type,
  // which column-level grants correctly forbid.
  // A specialist profile can link to the center or clinic profile of the same account. The
  // local "center" placeholder is replaced by the center profile's real id once synced.
  let centerIdValue = null;
  if (profile.type !== "owner" && profile.type !== "center" && profile.centerId) {
    if (profile.centerId === "center") {
      if (!remoteProfileIds.center && centerProfile()) await syncProfileToSupabase(centerProfile());
      setProfile(profile);
      centerIdValue = remoteProfileIds.center || null;
    } else {
      centerIdValue = profile.centerId;
    }
  }
  const baseFields = {
    display_name:profile.name, country_code:profile.country,
    city_name:profile.city, region:cleanText(profile.region) || null, languages:cleanText(profile.languages).split(",").map(item => item.trim()).filter(Boolean),
    experience_years:profile.experience === "" ? null : Number(profile.experience),
    services:cleanText(profile.services).split(",").map(item => item.trim()).filter(Boolean), about:profile.about,
    pet_name:profile.petName || null, pet_type:profile.petType || null,
    pet_age_years:profile.petAge === "" ? null : Number(profile.petAge),
    pet_weight_kg:profile.petWeight === "" ? null : Number(profile.petWeight),
    pet_temperament:profile.petTemperament || null
  };
  const withCenter = profile.type !== "owner";
  const fields = withCenter ? {...baseFields, center_profile_id:centerIdValue} : baseFields;
  // Migration 0007 revoked direct SELECT on profiles (pet columns included), so existence
  // checks and save confirmation go through the my_profiles() RPC, never a table select.
  const findExisting = async () => {
    const {data,error} = await supabaseClient.rpc("my_profiles");
    if (error) throw error;
    const rows = Array.isArray(data) ? data : data ? [data] : [];
    return rows.find(row => row.profile_type === profile.type) || null;
  };
  const matchesSaved = row => row && row.display_name === profile.name && row.city_name === profile.city &&
    (row.region || "") === cleanText(profile.region) &&
    (row.services || []).join(", ") === cleanText(profile.services) &&
    (row.about || "") === cleanText(profile.about) &&
    (!withCenter || !("center_profile_id" in row) || (row.center_profile_id || null) === centerIdValue);
  const data = await retryNetwork(async () => {
    const existing = await findExisting();
    // No .select() returning: that would need direct SELECT on profiles, revoked by 0007.
    const write = async payload => existing
      ? supabaseClient.from("profiles").update(payload).eq("id",existing.id).eq("user_id",authSession.user.id)
      : supabaseClient.from("profiles").insert({user_id:authSession.user.id,profile_type:profile.type,...payload});
    let result = await write(fields);
    // Older projects without the center link column reject it; save the rest of the profile instead.
    if (result.error && withCenter && /center_profile_id/.test(result.error.message || "")) {
      delete fields.center_profile_id;
      result = await write(fields);
    }
    if (result.error) {
      // A concurrent first save can win the unique key. Re-read via RPC and update that row once.
      if (!existing && result.error.code === "23505") {
        const winner = await findExisting();
        if (winner) {
          const updated = await supabaseClient.from("profiles").update(fields).eq("id",winner.id).eq("user_id",authSession.user.id);
          if (!updated.error) {
            const confirmed = await findExisting();
            if (matchesSaved(confirmed)) return confirmed;
            throw userError(t("syncFailed"));
          }
          throw updated.error;
        }
      }
      throw result.error;
    }
    const confirmed = await findExisting();
    if (!matchesSaved(confirmed)) throw userError(t("syncFailed"));
    return confirmed;
  }, async () => {
    const found = await findExisting();
    return matchesSaved(found) ? found : null;
  });
  remoteProfileId = data.id;
  remoteProfileIds[profile.type] = data.id;
  return true;
}
function mapRemoteProfile(row) {
  return {type:row.profile_type,name:row.display_name,country:row.country_code,city:row.city_name,region:row.region || "",languages:(row.languages || []).join(", "),experience:row.experience_years ?? "",services:(row.services || []).join(", "),about:row.about || "",petName:row.pet_name || "",petType:row.pet_type || "dog",petAge:row.pet_age_years ?? "",petWeight:row.pet_weight_kg ?? "",petTemperament:row.pet_temperament || "",centerId:row.center_profile_id || ""};
}
async function loadRemoteProfile() {
  if (backendMode(window.PAWBID_CONFIG) === "api") return loadApiProfile();
  if (!supabaseClient || !authSession) return;
  let result = await retryNetwork(async () => {
    const response = await supabaseClient.rpc("my_profiles");
    if (response.error && !/my_profiles|function|schema cache|PGRST202/i.test(`${response.error.message || ""} ${response.error.code || ""}`)) throw response.error;
    return response;
  }).catch(error => ({error}));
  if (result.error) {
    // Live projects that have not run migration 0007 yet still expose the single-profile RPC.
    result = await supabaseClient.rpc("my_profile");
  }
  if (result.error) { console.error(result.error); return; }
  const rows = Array.isArray(result.data) ? result.data : result.data ? [result.data] : [];
  if (!rows.length) return;
  const activeType = state.profile?.type;
  rows.forEach(row => {
    const profile = mapRemoteProfile(row);
    state.profiles[profile.type] = profile;
    remoteProfileIds[profile.type] = row.id;
  });
  state.profile = profileByType(activeType) || ownerProfile() || providerProfile();
  remoteProfileId = remoteProfileIds[state.profile.type] || null;
  saveState();
}
async function syncMissingLocalProfiles() {
  for (const profile of allProfiles()) {
    if (!remoteProfileIds[profile.type]) {
      try { await syncProfileToSupabase(profile); } catch (error) { console.error(error); }
    }
  }
}
function mapRemoteRequest(row) {
  return {id:row.id,remote:true,demo:false,owner:row.owner_name || "Owner",ownerUserId:row.owner_user_id || null,title:row.title,details:row.details,petName:row.pet_name,petType:row.pet_type,service:row.service,country:row.country_code,city:row.city_name,region:row.region || "",district:row.district || "",date:row.preferred_date || "",locationType:row.location_type,budgetMin:Number(row.budget_min_ft),budgetMax:Number(row.budget_max_ft),status:row.status,acceptedOfferId:row.accepted_offer_id,createdAt:row.created_at,offers:[]};
}
function mapRemoteOffer(row) {
  return {id:row.id,remote:true,requestId:row.request_id,provider:row.provider_name,profileType:row.profile_type,experience:row.experience_years || 0,base:Number(row.base_ft),extras:Number(row.extras_ft),medicine:Number(row.medicine_ft),travel:Number(row.travel_ft),available:row.available_text || "",note:row.included_text,cancellation:row.cancellation_terms || "",status:row.status || "submitted",providerUserId:row.provider_user_id || null,createdAt:row.created_at};
}
function mapRemoteReview(row) {
  return {id:row.id,remote:true,demo:false,reviewerName:row.reviewer_name,providerName:row.provider_name,reviewerUserId:row.reviewer_user_id || null,context:row.context || "",rating:row.rating,title:row.title,body:row.body,createdAt:row.created_at};
}
function mapRemoteBooking(row) {
  return {id:row.id,requestId:row.request_id,offerId:row.offer_id,ownerUserId:row.owner_user_id,providerUserId:row.provider_user_id,status:row.status,acceptedTotal:Number(row.accepted_total_ft),currency:row.currency || "HUF",careInstructions:row.care_instructions || "",createdAt:row.created_at,completedAt:row.completed_at};
}
async function supabaseRead(factory) {
  return retryNetwork(async () => {
    const result = await factory();
    if (result.error) throw result.error;
    return result.data || [];
  });
}
async function loadRemoteData() {
  if (backendMode(window.PAWBID_CONFIG) === "api") return loadApiData();
  if (!supabaseClient) return;
  const jobs = [
    ["requests", () => supabaseRead(() => supabaseClient.from("requests").select("*").order("created_at",{ascending:false}).limit(100)), rows => { remoteRequests = rows.map(mapRemoteRequest); }],
    ["offers", () => supabaseRead(() => supabaseClient.from("offers").select("*").order("created_at",{ascending:false}).limit(300)), rows => { remoteOffers = rows.map(mapRemoteOffer); }],
    ["reviews", () => supabaseRead(() => supabaseClient.from("reviews").select("*").order("created_at",{ascending:false}).limit(100)), rows => { remoteReviews = rows.map(mapRemoteReview); }]
  ];
  if (authSession) {
    jobs.push(["bookings", () => supabaseRead(() => supabaseClient.from("bookings").select("*").order("created_at",{ascending:false}).limit(100)), rows => { remoteBookings = rows.map(mapRemoteBooking); }]);
    jobs.push(["pets", () => supabaseRead(() => supabaseClient.from("pets").select("*").order("created_at",{ascending:false}).limit(50)), rows => { remotePets = rows.map(pet => ({...pet,petType:pet.pet_type})); }]);
    jobs.push(["notifications", async () => {
      const result = await supabaseClient.rpc("my_notifications");
      if (result.error) {
        // Migration 0008 not run yet: keep null so the dashboard derives matches locally.
        if (/my_notifications|function|schema cache|PGRST202/i.test(`${result.error.message || ""} ${result.error.code || ""}`)) return null;
        throw result.error;
      }
      return result.data || [];
    }, rows => { remoteNotifications = rows === null ? null : rows.map(row => ({id:row.id,requestId:row.request_id,profileType:row.profile_type,roleTypes:[row.profile_type],title:row.request_title,city:row.city_name,service:row.service,createdAt:row.created_at,readAt:row.read_at})); }]);
  } else {
    remoteBookings = []; remotePets = []; remoteNotifications = null;
  }
  // One intermittent read must not blank the other collections or erase the last good data.
  const results = await Promise.allSettled(jobs.map(async ([,run,apply]) => apply(await run())));
  const failures = results.filter(result => result.status === "rejected");
  failures.forEach(result => console.error(result.reason));
  if (failures.length === jobs.length) throw failures[0].reason;
  backendStatus = "live";
}
async function refreshRemote() {
  try { await loadRemoteData(); } catch (error) { console.error(error); }
  renderRequests(); renderDemoRequests(); renderReviews(); renderDashboard(); renderAuthState(); populateControls();
  const detailDialog = document.querySelector("#detailDialog");
  if (selectedRequestId && detailDialog.open) {
    // A cancelled request leaves the public list, so its detail view is closed instead of staying stale.
    if (allRequests().some(request => request.id === selectedRequestId)) renderDetail(selectedRequestId);
    else { selectedRequestId = null; detailDialog.close(); }
  }
}
async function initBackend() {
  const mode = backendMode(window.PAWBID_CONFIG);
  if (mode === "demo" || (mode === "supabase" && !window.supabase?.createClient)) {
    backendStatus = "demo";
    renderAuthState();
    return;
  }
  try {
    if (mode === "api") {
      if (apiToken) {
        try { const me = await apiRequest("/api/auth/me"); authSession = {user:me.user}; await loadRemoteProfile(); }
        catch { apiToken = ""; localStorage.removeItem("pawbid-api-token"); authSession = null; }
      }
      await loadRemoteData();
      backendStatus = "live";
      populateControls(); renderRequests(); renderReviews(); renderDashboard(); renderAuthState();
      return;
    }
    supabaseClient = window.supabase.createClient(window.PAWBID_CONFIG.supabaseUrl, window.PAWBID_CONFIG.supabaseAnonKey, {
      global:{fetch:async (input, init = {}) => {
        const method = String(init.method || (typeof input === "object" && input.method) || "GET").toUpperCase();
        const run = () => fetch(input, init);
        // Only idempotent reads retry at transport level. Writes reconcile above this layer.
        return method === "GET" || method === "HEAD" ? retryNetwork(run) : run();
      }}
    });
    const {data,error} = await supabaseClient.auth.getSession();
    if (error) throw error;
    authSession = data.session;
    supabaseClient.auth.onAuthStateChange(async (event,session) => {
      if (oauthGuardBlocked && event === "SIGNED_IN") return;
      if (event === "SIGNED_OUT") oauthGuardBlocked = false;
      authSession = session;
      if (event === "PASSWORD_RECOVERY") { passwordRecovery = true; openAuth("signin"); renderAuthMode(); }
      if (session) await loadRemoteProfile();
      try { await loadRemoteData(); } catch (error) { console.error(error); }
      renderAuthState(); renderDashboard(); updateProfileProgress(); populateControls(); renderReviews(); renderRequests();
    });
    await loadRemoteData();
    if (authSession) await loadRemoteProfile();
    backendStatus = "live";
    refreshOAuthProviders();
    // Provider errors and cancelled sign-ins come back without a session, so check before requiring one.
    const oauthReturned = handleOAuthReturn(authSession);
    if (authSession && oauthReturned) {
      const provider = authRedirect.provider || authRedirectProvider(authSession);
      // Account linking guard: auto-link only when both the existing account email and the provider email are verified.
      // A verified provider email for an unverified existing account, or an unverified provider email, is not linked:
      // the session is closed at once and nothing is written, so no duplicate profile, pet, request or offer is created.
      if (authRedirect.mode === "oauth") {
        const verdict = oauthLinkVerdict(provider, authSession.user, authSession.user.identities);
        if (verdict === "provider-unverified" || verdict === "existing-unverified") {
          oauthGuardBlocked = true;
          try { await supabaseClient.auth.signOut(); } catch (signOutError) { console.error(signOutError); }
          authSession = null; remoteProfileId = null; remoteProfileIds = {}; remoteBookings = []; remotePets = [];
          const dialog = document.querySelector("#authDialog");
          if (dialog?.open) dialog.close();
          renderAuthState(); renderDashboard(); updateProfileProgress(); populateControls();
          showToast(t(verdict === "provider-unverified" ? "oauthProviderUnverified" : "oauthExistingUnverified").replace(/\{provider\}/g, oauthLabel(provider)));
          return;
        }
      }
      document.querySelector("#authDialog").close();
      if (authRedirect.mode === "link") {
        try {
          const userResult = await supabaseClient.auth.getUser();
          if (userResult?.data?.user) authSession = {...authSession, user:userResult.data.user};
        } catch (userError) { console.error(userError); }
        await refreshRemote();
        renderSignInMethods();
        showToast(t("linkSuccess").replace(/\{provider\}/g, oauthLabel(provider)));
        return;
      }
      await refreshRemote();
      if (state.profile) { showToast(t("authWelcome")); }
      else {
        const meta = authSession.user.user_metadata || {};
        const providerName = cleanText(meta.full_name || meta.name || (authSession.user.email || "").split("@")[0]);
        if (providerName && !localStorage.getItem("pawbid-pending-profile-name")) localStorage.setItem("pawbid-pending-profile-name", providerName);
        if (!localStorage.getItem("pawbid-pending-profile-types")) setPendingRoleTypes(["owner"]);
        showToast(t("oauthProfilePrompt"));
        finishAuthProfile();
      }
    }
  } catch (error) {
    console.error("PawBid backend init failed", error);
    backendStatus = "error";
  }
  populateControls(); renderRequests(); renderReviews(); renderDashboard(); renderAuthState();
}
async function syncRequestToSupabase(request) {
  const owner = ownerProfile();
  if (!owner) throw userError(t("profileIncomplete"));
  if (backendMode(window.PAWBID_CONFIG) === "api") {
    if (!authSession) throw userError(t("notSignedIn"));
    await syncProfileToApi(owner);
    if (!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(request.remoteId || "")) request.remoteId = clientUuid();
    const data = await retryNetwork(
      () => apiRequest("/api/requests", {method:"POST", body:{...request,id:request.remoteId}}),
      async () => {
        const found = await apiRequest("/api/requests");
        const row = (found.requests || []).find(item => item.id === request.remoteId);
        return row ? {request:row} : null;
      }
    );
    remoteRequests = remoteRequests.filter(item => item.id !== data.request.id);
    remoteRequests.unshift({...data.request,remote:true,demo:false,offers:[]});
    return data.request.id;
  }
  if (!supabaseClient || !authSession) throw userError(t("notSignedIn"));
  await syncProfileToSupabase(owner);
  const ownerProfileId = remoteProfileIds.owner;
  if (!ownerProfileId) throw userError(t("profileIncomplete"));
  const id = request.remoteId || (/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(request.id || "") ? request.id : clientUuid());
  request.remoteId = id;
  const payload = {id,owner_profile_id:ownerProfileId,owner_user_id:authSession.user.id,owner_name:owner.name,pet_name:request.petName,pet_type:request.petType,service:request.service,title:request.title,details:request.details,country_code:request.country,city_name:request.city,region:cleanText(request.region) || null,district:request.district || null,location_type:request.locationType,preferred_date:request.date || null,budget_min_ft:request.budgetMin,budget_max_ft:request.budgetMax,currency:"HUF"};
  const find = async () => {
    const {data,error} = await supabaseClient.from("requests").select("*").eq("id",id).maybeSingle();
    if (error) throw error;
    return data;
  };
  const data = await retryNetwork(async () => {
    const result = await supabaseClient.from("requests").insert(payload).select("*").single();
    if (result.error) {
      if (result.error.code === "23505") { const found = await find(); if (found) return found; }
      throw result.error;
    }
    return result.data;
  }, find);
  remoteRequests = remoteRequests.filter(item => item.id !== data.id);
  remoteRequests.unshift(mapRemoteRequest(data));
  return data.id;
}
async function syncOfferToSupabase(offer, request) {
  const provider = profileByType(offer.profileType) || providerProfile();
  if (!provider) throw userError(t("providerProfileIncomplete"));
  if (backendMode(window.PAWBID_CONFIG) === "api") {
    if (!authSession || !request.remote) throw userError(t("notSignedIn"));
    await syncProfileToApi(provider);
    const data = await retryNetwork(
      () => apiRequest("/api/offers", {method:"POST", body:{...offer,requestId:request.id}}),
      async () => {
        const found = await apiRequest(`/api/offers?requestId=${encodeURIComponent(request.id)}`);
        const row = (found.offers || []).find(item => item.providerUserId === currentUserId() && item.status === "submitted");
        return row ? {offer:row} : null;
      }
    );
    remoteOffers = remoteOffers.filter(item => item.id !== data.offer.id);
    remoteOffers.unshift({...data.offer,remote:true});
    return true;
  }
  if (!supabaseClient || !authSession || !request.remote) throw userError(t("notSignedIn"));
  await syncProfileToSupabase(provider);
  const args = {
    p_request_id:request.id, p_base_ft:Number(offer.base), p_extras_ft:Number(offer.extras || 0),
    p_medicine_ft:Number(offer.medicine || 0), p_travel_ft:Number(offer.travel || 0),
    p_available_text:offer.available || null, p_included_text:offer.note,
    p_cancellation_terms:offer.cancellation || null
  };
  const find = async () => {
    const {data,error} = await supabaseClient.from("offers").select("*").eq("request_id",request.id).eq("provider_user_id",authSession.user.id).maybeSingle();
    if (error) throw error;
    return data && data.status === "submitted" && Number(data.base_ft) === args.p_base_ft ? data : null;
  };
  // submit_offer upserts on request and provider, so repeating it cannot create a second offer.
  const data = await retryNetwork(async () => {
    // submit_offer_as (migration 0008) sends the offer from the chosen role profile, so a
    // center account can offer as its vet or its walker. Older projects fall back to submit_offer.
    let result = await supabaseClient.rpc("submit_offer_as", {...args, p_profile_type:provider.type});
    if (result.error && /submit_offer_as|function|schema cache|PGRST202/i.test(`${result.error.message || ""} ${result.error.code || ""}`)) {
      result = await supabaseClient.rpc("submit_offer", args);
    }
    if (result.error) throw result.error;
    return result.data;
  }, find);
  remoteOffers = remoteOffers.filter(item => item.id !== data.id);
  remoteOffers.unshift(mapRemoteOffer(data));
  return true;
}
async function syncReviewToSupabase(review) {
  const booking = remoteBookings.find(item => item.id === review.bookingId);
  const reviewerProfile = booking && booking.providerUserId === currentUserId() ? providerProfile() : ownerProfile() || state.profile;
  if (backendMode(window.PAWBID_CONFIG) === "api") {
    if (!authSession) throw userError(t("notSignedIn"));
    if (!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(review.remoteId || "")) review.remoteId = clientUuid();
    const data = await retryNetwork(
      () => apiRequest("/api/reviews", {method:"POST", body:{...review,id:review.remoteId}}),
      async () => {
        const found = await apiRequest("/api/reviews");
        const row = (found.reviews || []).find(item => item.bookingId === review.bookingId && item.reviewerUserId === currentUserId());
        return row ? {review:row} : null;
      }
    );
    remoteReviews = remoteReviews.filter(item => item.id !== data.review.id);
    remoteReviews.unshift({...data.review,remote:true,demo:false});
    return true;
  }
  if (!supabaseClient || !authSession) throw userError(t("notSignedIn"));
  if (reviewerProfile) await syncProfileToSupabase(reviewerProfile);
  const id = review.remoteId || (/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(review.id || "") ? review.id : clientUuid());
  review.remoteId = id;
  const payload = {id,booking_id:review.bookingId,reviewer_profile_id:reviewerProfile ? remoteProfileIds[reviewerProfile.type] || null : null,reviewer_name:review.reviewerName,provider_name:review.providerName,context:review.context || null,rating:Number(review.rating),title:review.title,body:review.body};
  const find = async () => {
    const byId = await supabaseClient.from("reviews").select("*").eq("id",id).maybeSingle();
    if (byId.error) throw byId.error;
    if (byId.data) return byId.data;
    const byBooking = await supabaseClient.from("reviews").select("*").eq("booking_id",review.bookingId).eq("reviewer_user_id",authSession.user.id).maybeSingle();
    if (byBooking.error) throw byBooking.error;
    return byBooking.data;
  };
  const data = await retryNetwork(async () => {
    const result = await supabaseClient.from("reviews").insert(payload).select("*").single();
    if (result.error) {
      if (result.error.code === "23505") { const found = await find(); if (found) return found; }
      throw result.error;
    }
    return result.data;
  }, find);
  remoteReviews = remoteReviews.filter(item => item.id !== data.id);
  remoteReviews.unshift(mapRemoteReview(data));
  return true;
}
async function rpcWithReconcile(fn, args, verify) {
  return retryNetwork(async () => {
    const result = await supabaseClient.rpc(fn, args);
    if (result.error) throw result.error;
    return result.data;
  }, verify);
}
async function fetchRemoteRow(table, id) {
  const {data,error} = await supabaseClient.from(table).select("*").eq("id",id).maybeSingle();
  if (error) throw error;
  return data;
}
async function acceptOffer(request, offerId) {
  if (backendMode(window.PAWBID_CONFIG) === "api") {
    await retryNetwork(
      () => apiRequest(`/api/requests/${request.id}/accept`, {method:"POST", body:{offerId}}),
      async () => {
        const data = await apiRequest("/api/bookings");
        return (data.bookings || []).some(item => item.requestId === request.id && item.offerId === offerId) ? true : null;
      }
    );
  } else if (supabaseClient) {
    await rpcWithReconcile("accept_offer", {p_request_id:request.id, p_offer_id:offerId}, async () => {
      const row = await fetchRemoteRow("requests", request.id);
      return row && row.status === "accepted" && row.accepted_offer_id === offerId ? row : null;
    });
  } else throw userError(t("notSignedIn"));
  await refreshRemote();
}
async function withdrawOffer(offer) {
  if (backendMode(window.PAWBID_CONFIG) === "api") {
    await retryNetwork(() => apiRequest(`/api/offers/${offer.id}/withdraw`, {method:"POST"}), async () => {
      const data = await apiRequest("/api/offers");
      return !(data.offers || []).some(item => item.id === offer.id) ? true : null;
    });
  } else {
    await rpcWithReconcile("withdraw_offer", {p_offer_id:offer.id}, async () => {
      const row = await fetchRemoteRow("offers", offer.id);
      return row?.status === "withdrawn" ? row : null;
    });
  }
  await refreshRemote();
}
async function declineOffer(request, offerId) {
  if (!isBackendConfigured(window.PAWBID_CONFIG) || !request.remote) {
    state.offers = state.offers.filter(offer => offer.id !== offerId);
    if (!state.declinedOffers.includes(offerId)) state.declinedOffers.push(offerId);
    saveState(); renderRequests(); renderDemoRequests(); renderDashboard(); renderDetail(request.id);
    return;
  }
  if (backendMode(window.PAWBID_CONFIG) === "api") {
    await retryNetwork(() => apiRequest(`/api/offers/${offerId}/decline`, {method:"POST"}), async () => {
      const data = await apiRequest(`/api/offers?requestId=${encodeURIComponent(request.id)}`);
      return !(data.offers || []).some(item => item.id === offerId) ? true : null;
    });
  } else {
    await rpcWithReconcile("decline_offer", {p_offer_id:offerId}, async () => {
      const row = await fetchRemoteRow("offers", offerId);
      return row?.status === "declined" ? row : null;
    });
  }
  await refreshRemote();
}
async function addPet(name, petType) {
  if (!name) throw userError(t("petName"));
  const owner = ownerProfile();
  if (!owner) { openProfile("owner"); throw userError(t("profileIncomplete")); }
  if (backendMode(window.PAWBID_CONFIG) === "api") {
    const id = clientUuid();
    await retryNetwork(
      () => apiRequest("/api/pets", {method:"POST", body:{id,name,petType}}),
      async () => {
        const data = await apiRequest("/api/pets");
        return (data.pets || []).some(pet => pet.id === id) ? true : null;
      }
    );
  } else {
    await syncProfileToSupabase(owner);
    const id = clientUuid();
    const payload = {id,owner_profile_id:remoteProfileIds.owner,owner_user_id:authSession.user.id,name,pet_type:petType};
    const find = async () => fetchRemoteRow("pets", id);
    await retryNetwork(async () => {
      const result = await supabaseClient.from("pets").insert(payload).select("*").single();
      if (result.error) {
        if (result.error.code === "23505") { const found = await find(); if (found) return found; }
        throw result.error;
      }
      return result.data;
    }, find);
  }
  await refreshRemote();
}
async function cancelRequest(request) {
  if (backendMode(window.PAWBID_CONFIG) === "api") {
    await retryNetwork(() => apiRequest(`/api/requests/${request.id}/cancel`, {method:"POST"}), async () => {
      const data = await apiRequest("/api/requests");
      return !(data.requests || []).some(item => item.id === request.id) ? true : null;
    });
  } else {
    await rpcWithReconcile("cancel_request", {p_request_id:request.id}, async () => {
      const row = await fetchRemoteRow("requests", request.id);
      return row?.status === "cancelled" ? row : null;
    });
  }
  await refreshRemote();
}
async function bookingAction(booking, action) {
  const desired = {confirm:["confirmed"], complete:["completed"], cancel:["cancelled_by_owner","cancelled_by_provider"]}[action] || [];
  if (backendMode(window.PAWBID_CONFIG) === "api") {
    await retryNetwork(() => apiRequest(`/api/bookings/${booking.id}/${action}`, {method:"POST", body:{}}), async () => {
      const data = await apiRequest("/api/bookings");
      const row = (data.bookings || []).find(item => item.id === booking.id);
      return row && desired.includes(row.status) ? row : null;
    });
  } else {
    const fn = {confirm:"confirm_booking", complete:"complete_booking", cancel:"cancel_booking"}[action];
    await rpcWithReconcile(fn, {p_booking_id:booking.id}, async () => {
      const row = await fetchRemoteRow("bookings", booking.id);
      return row && desired.includes(row.status) ? row : null;
    });
  }
  await refreshRemote();
}
async function saveCareInstructions(booking, text) {
  if (backendMode(window.PAWBID_CONFIG) === "api") {
    await retryNetwork(() => apiRequest(`/api/bookings/${booking.id}/care`, {method:"POST", body:{careInstructions:text}}), async () => {
      const data = await apiRequest("/api/bookings");
      const row = (data.bookings || []).find(item => item.id === booking.id);
      return row && (row.careInstructions || "") === text ? row : null;
    });
  } else {
    await rpcWithReconcile("save_care_instructions", {p_booking_id:booking.id, p_text:text}, async () => {
      const row = await fetchRemoteRow("bookings", booking.id);
      return row && (row.care_instructions || "") === text ? row : null;
    });
  }
  await refreshRemote();
}
async function submitReport(targetType, targetId, reason) {
  if (backendMode(window.PAWBID_CONFIG) === "api") {
    await retryNetwork(() => apiRequest("/api/reports", {method:"POST", body:{targetType,targetId,reason}}), async () => true);
  } else {
    await retryNetwork(async () => {
      const result = await supabaseClient.from("reports").insert({reporter_user_id:authSession.user.id,target_type:targetType,target_id:targetId,reason});
      if (result.error && result.error.code !== "23505") throw result.error;
      return true;
    }, async () => {
      const {data,error} = await supabaseClient.from("reports").select("id").eq("reporter_user_id",authSession.user.id).eq("target_type",targetType).eq("target_id",targetId).maybeSingle();
      if (error) throw error;
      return data;
    });
  }
}
function showToast(message) {
  const toast = document.querySelector("#toast");
  if (!toast) return;
  // A modal dialog sits in the browser top layer above any z-index, so the toast joins the open dialog while one is open.
  const openDialog = document.querySelector("dialog[open]");
  const host = openDialog || document.body;
  if (host && toast.parentElement !== host) host.appendChild(toast);
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 4200);
}
function errorMessage(error) {
  if (!error) return t("syncFailed");
  if (isNetworkError(error)) return `${t("syncUncertain")} ${t("syncFailed")}`;
  if (error.userFacing && error.message) return error.message;
  const detail = [error.message, error.details, error.hint].filter(Boolean).join(" ");
  if (detail) return `${t("syncFailed")} ${detail}${error.code ? ` (${error.code})` : ""}`;
  return t("syncFailed");
}
// Show the server's own explanation for rule errors (for example a too short offer note)
// instead of a connection message. Technical backend errors stay generic.
function toastError(error) {
  const message = errorMessage(error);
  const alert = document.querySelector("dialog[open] [data-dialog-error]");
  if (alert) { alert.textContent = message; alert.hidden = false; }
  showToast(message);
  return message;
}
function bindOpenButtons() {
  document.querySelectorAll("[data-open-signup]").forEach(button => {
    if (button.dataset.bound) return;
    button.dataset.bound = "1";
    button.addEventListener("click", () => openAuth("signup", localStorage.getItem("pawbid-pending-profile-type") || "owner"));
  });
  document.querySelectorAll("[data-open-signin]").forEach(button => {
    if (button.dataset.bound) return;
    button.dataset.bound = "1";
    button.addEventListener("click", () => openAuth("signin"));
  });
  document.querySelectorAll("[data-open-profile]").forEach(button => {
    if (button.dataset.bound) return;
    button.dataset.bound = "1";
    button.addEventListener("click", () => {
      if (isBackendConfigured(window.PAWBID_CONFIG) && !authSession) openAuth("signup", "owner");
      else openProfile();
    });
  });
  document.querySelectorAll("[data-open-request]").forEach(button => {
    if (button.dataset.bound) return;
    button.dataset.bound = "1";
    button.addEventListener("click", openRequest);
  });
}

document.querySelector("#languageSelect").addEventListener("change", event => {
  language = event.target.value;
  localStorage.setItem(LANGUAGE_KEY, language);
  applyLanguage();
});
document.querySelector("#heroSearch").addEventListener("submit", event => {
  event.preventDefault();
  const country = document.querySelector("#filterCountry").value;
  if (country === "HU" || country === "all") {
    const heroCounty = document.querySelector("#heroCounty").value;
    document.querySelector("#filterCounty").value = heroCounty || "all";
    document.querySelector("#filterCountyText").value = "";
  }
  document.querySelector("#filterCity").value = document.querySelector("#heroCity").value;
  document.querySelector("#filterService").value = document.querySelector("#heroService").value;
  document.querySelector("#filterPet").value = document.querySelector("#heroPet").value;
  renderRequests();
  document.querySelector("#marketplace").scrollIntoView({behavior:"smooth"});
});
["filterSearch","filterCity","filterService","filterPet","filterCounty","filterRole","filterMine"].forEach(id => {
  document.querySelector(`#${id}`).addEventListener("input", renderRequests);
  document.querySelector(`#${id}`).addEventListener("change", renderRequests);
});
document.querySelector("#filterCountyText").addEventListener("input", renderRequests);
document.querySelector("#filterCountry").addEventListener("change", event => {
  const country = event.target.value;
  event.target.dataset.userChosen = "1";
  if (country !== "all") rememberCountry(country);
  const countySelect = document.querySelector("#filterCounty");
  const countyText = document.querySelector("#filterCountyText");
  setCountySelect(countySelect, t("allCounties"));
  countySelect.value = "all";
  countyText.value = "";
  applyCountyMode(country === "all" ? "HU" : country, countySelect, countyText);
  const heroField = document.querySelector("#heroCountyField");
  if (heroField) heroField.hidden = country !== "HU" && country !== "all";
  const heroCountySelect = document.querySelector("#heroCounty");
  if (heroCountySelect) heroCountySelect.disabled = country !== "HU" && country !== "all";
  renderRequests();
});
document.querySelector("#filterSort").addEventListener("change", event => { event.target.dataset.userChosen = "1"; renderRequests(); });
document.querySelector("#filterSort").addEventListener("input", renderRequests);
document.querySelector("#useMyLocation").addEventListener("click", () => {
  const button = document.querySelector("#useMyLocation");
  if (typeof navigator === "undefined" || !navigator.geolocation) { showToast(t("locationUnavailable")); return; }
  button.disabled = true;
  button.textContent = t("locating");
  const restore = () => { button.disabled = false; button.textContent = t("useMyLocation"); };
  navigator.geolocation.getCurrentPosition(position => {
    restore();
    const {latitude, longitude} = position.coords;
    const place = nearestHungarianPlace(latitude, longitude);
    if (!place) { showToast(t("locationUnavailable")); return; }
    if (place.km > LOCATION_RADIUS_KM) { showToast(t("locationFar").replace("{km}", String(place.km)).replace("{place}", `${place.city}, ${place.region}`)); return; }
    try { localStorage.setItem("pawbid-location", JSON.stringify({latitude, longitude})); } catch {}
    rememberCountry("HU");
    const filterCountry = document.querySelector("#filterCountry");
    filterCountry.value = "HU";
    filterCountry.dataset.userChosen = "1";
    const countySelect = document.querySelector("#filterCounty");
    const countyText = document.querySelector("#filterCountyText");
    applyCountyMode("HU", countySelect, countyText);
    setCountySelect(countySelect, t("allCounties"));
    countySelect.value = place.region;
    countyText.value = "";
    const heroField = document.querySelector("#heroCountyField");
    if (heroField) heroField.hidden = false;
    const heroCounty = document.querySelector("#heroCounty");
    heroCounty.disabled = false;
    setCountySelect(heroCounty, t("allCounties"));
    heroCounty.value = place.region;
    const citySelect = document.querySelector("#filterCity");
    if ([...citySelect.options].some(option => option.value === place.city)) citySelect.value = place.city;
    const sortSelect = document.querySelector("#filterSort");
    sortSelect.value = "nearest";
    sortSelect.dataset.userChosen = "1";
    renderRequests();
    showToast(t("locationFound").replace("{place}", `${place.city}, ${place.region}`));
  }, error => {
    restore();
    showToast(error && error.code === 1 ? t("locationDenied") : t("locationUnavailable"));
  }, {enableHighAccuracy:false, timeout:10000, maximumAge:600000});
});
document.querySelector("#profileCountry").addEventListener("change", event => {
  const country = event.target.value;
  event.target.dataset.userChosen = "1";
  const countySelect = document.querySelector("#profileCounty");
  const countyText = document.querySelector("#profileCountyText");
  setCountySelect(countySelect, "");
  countySelect.value = "";
  countyText.value = "";
  applyCountyMode(country, countySelect, countyText);
  updateProfileProgress();
});
document.querySelector("#profileCity").addEventListener("input", event => {
  if (document.querySelector("#profileCountry").value !== "HU") return;
  const county = countyForCity(event.target.value);
  if (county) document.querySelector("#profileCounty").value = county;
});
document.querySelector("#requestCountry").addEventListener("change", event => {
  const country = event.target.value;
  event.target.dataset.userChosen = "1";
  const countySelect = document.querySelector("#requestCounty");
  const countyText = document.querySelector("#requestCountyText");
  setCountySelect(countySelect, "");
  countySelect.value = "";
  countyText.value = "";
  applyCountyMode(country, countySelect, countyText);
});
document.querySelector("#requestCity").addEventListener("input", event => {
  if (document.querySelector("#requestCountry").value !== "HU") return;
  const county = countyForCity(event.target.value);
  if (county) document.querySelector("#requestCounty").value = county;
});
document.querySelector("#profileForm").addEventListener("input", updateProfileProgress);
document.querySelector("#profileForm").addEventListener("change", updateProfileProgress);
document.querySelector("#profileForm").addEventListener("submit", async event => {
  event.preventDefault();
  const dialog = document.querySelector("#profileDialog");
  const submitter = event.submitter;
  if (submitter && submitter.value === "cancel") { dialog.close(); return; }
  clearDialogError(dialog);
  const previous = state.profile;
  setProfile(profileFromForm());
  saveState();
  const result = profileCompletion(state.profile, state.profile.type === "owner" ? "owner" : "provider");
  let synced = false;
  if (isBackendConfigured(window.PAWBID_CONFIG)) {
    if (!authSession) {
      renderDashboard(); populateControls(); updateProfileProgress();
      toastError(userError(t("localOnly")));
      return;
    }
    try {
      synced = await syncProfileToSupabase();
      saveState();
    } catch (error) {
      console.error(error);
      // Keep the dialog open with the visitor's input and say exactly what the server refused.
      renderDashboard(); populateControls(); updateProfileProgress();
      toastError(error);
      return;
    }
  } else {
    saveState();
  }
  if (dialog.open) dialog.close();
  renderDashboard();
  populateControls();
  updateProfileProgress();
  showToast(result.complete ? (synced ? t("profileSynced") : t("profileComplete")) : `${t("minimumProfile")}: ${result.percent}%`);
  // Multi-role signup: complete each selected role profile separately, one after another.
  const remaining = pendingRoleTypes().filter(type => type !== state.profile.type && !profileByType(type));
  if (remaining.length && authSession) {
    setPendingRoleTypes(remaining);
    openProfile(remaining[0]);
  } else if (!remaining.length) {
    localStorage.removeItem("pawbid-pending-profile-types");
  }
});
document.querySelector("#requestForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const submitter = event.submitter;
  if (submitter && submitter.value === "cancel") return;
  clearDialogError(document.querySelector("#requestDialog"));
  if (!requireMinimumProfile("owner")) return;
  const data = Object.fromEntries(new FormData(form).entries());
  if (Number(data.budgetMax) < Number(data.budgetMin)) {
    toastError(userError(t("invalidBudget")));
    return;
  }
  const request = {
    id:`request-${Date.now()}`, demo:false, owner:ownerProfile().name, title:cleanText(data.title), petName:cleanText(data.petName),
    petType:data.petType, service:data.service, country:data.country, city:cleanText(data.city), region:regionFromFormData(data), district:cleanText(data.district),
    date:data.date, locationType:data.locationType, budgetMin:Number(data.budgetMin), budgetMax:Number(data.budgetMax),
    details:cleanText(data.details), createdAt:new Date().toISOString(), status:"open"
  };
  if (isBackendConfigured(window.PAWBID_CONFIG)) {
    try {
      await syncRequestToSupabase(request);
    } catch (error) {
      console.error(error);
      toastError(error);
      return;
    }
    form.reset();
    document.querySelector("#requestCountry").dataset.userChosen = "";
    document.querySelector("#requestDialog").close();
    populateControls();
    renderRequests(); renderDashboard();
    showToast(t("requestSynced"));
  } else {
    state.requests.unshift(request);
    saveState();
    form.reset();
    document.querySelector("#requestCountry").dataset.userChosen = "";
    document.querySelector("#requestDialog").close();
    populateControls();
    renderRequests(); renderDashboard();
    showToast(t("requestPublished"));
  }
  document.querySelector("#marketplace").scrollIntoView({behavior:"smooth"});
});
function finishAuthProfile() {
  localStorage.removeItem("pawbid-confirmation-pending");
  const pendingName = localStorage.getItem("pawbid-pending-profile-name");
  const missing = pendingRoleTypes().filter(type => !profileByType(type));
  if (missing.length) {
    setPendingRoleTypes(missing);
    openProfile(missing[0]);
    if (pendingName && !document.querySelector("#profileForm [name='name']").value) document.querySelector("#profileForm [name='name']").value = pendingName;
    updateProfileProgress();
    return;
  }
  localStorage.removeItem("pawbid-pending-profile-type");
  localStorage.removeItem("pawbid-pending-profile-types");
  localStorage.removeItem("pawbid-pending-profile-name");
}
document.querySelector("#authButton").addEventListener("click", async () => {
  if (authSession && backendMode(window.PAWBID_CONFIG) === "api") {
    try { await apiRequest("/api/auth/logout", {method:"POST"}); } catch {}
    apiToken = ""; localStorage.removeItem("pawbid-api-token");
    authSession = null; remoteProfileId = null; remoteProfileIds = {}; remoteBookings = [];
    await refreshRemote();
    showToast(t("authSignedOut"));
  } else if (authSession && supabaseClient) {
    await supabaseClient.auth.signOut();
    oauthGuardBlocked = false;
    authSession = null;
    remoteProfileId = null;
    remoteProfileIds = {};
    remoteBookings = [];
    await refreshRemote();
    showToast(t("authSignedOut"));
  } else if (isBackendConfigured(window.PAWBID_CONFIG)) {
    openAuth("signin");
  } else {
    showToast(t("backendDemo"));
    openAuth("signin");
  }
});
document.querySelectorAll("[data-auth-mode]").forEach(button => button.addEventListener("click", () => openAuth(button.dataset.authMode)));
document.querySelectorAll("[data-oauth]").forEach(button => button.addEventListener("click", () => startOAuth(button.dataset.oauth)));
document.querySelector("#closeAuth").addEventListener("click", () => document.querySelector("#authDialog").close());
document.querySelector("#cancelAuth").addEventListener("click", () => document.querySelector("#authDialog").close());
function authFailureCopy(error) {
  const code = String(error?.code || error?.error_code || "");
  const message = String(error?.message || "");
  if (code === "email_not_confirmed" || /email not confirmed/i.test(message)) return t("authCheckEmail");
  if (code === "invalid_credentials" || /invalid login credentials/i.test(message)) return t("authFailed");
  if (/already registered|already exists|user_already_exists/i.test(message) || code === "user_already_exists") return t("oauthEmailExists");
  if (/rate limit|too many/i.test(message)) return t("authFailed");
  return t("authFailed");
}
document.querySelector("#authForm").addEventListener("submit", async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget).entries());
  const email = cleanText(data.email).toLowerCase();
  const password = String(data.password || "");
  setAuthAlert("");
  if (authMode === "signup" && !passwordRecovery) {
    if (!data.terms) { setAuthAlert(t("termsRequired")); showToast(t("termsRequired")); return; }
    setPendingRoleTypes(selectedRoleTypes());
    if (cleanText(data.name)) localStorage.setItem("pawbid-pending-profile-name", cleanText(data.name));
  }
  if (passwordRecovery) {
    if (!supabaseClient) { showToast(t("backendDemo")); return; }
    if (password.length < 10) { setAuthAlert(t("passwordTooShort")); showToast(t("passwordTooShort")); return; }
    const {error} = await supabaseClient.auth.updateUser({password});
    if (error) { console.error(error); setAuthAlert(errorMessage(error)); showToast(errorMessage(error)); return; }
    passwordRecovery = false;
    document.querySelector("#authForm").reset();
    document.querySelector("#authDialog").close();
    renderAuthMode();
    showToast(t("authWelcome"));
    return;
  }
  if (backendMode(window.PAWBID_CONFIG) === "api") {
    try {
      const result = await apiRequest(authMode === "signup" ? "/api/auth/register" : "/api/auth/login", {method:"POST", body:{email,password}});
      apiToken = result.token; localStorage.setItem("pawbid-api-token", apiToken);
      authSession = {user:result.user};
      document.querySelector("#authDialog").close();
      await loadRemoteProfile();
      await syncMissingLocalProfiles();
      await refreshRemote();
      showToast(t("authWelcome"));
      finishAuthProfile();
    } catch (error) { console.error(error); setAuthAlert(t("authFailed")); showToast(t("authFailed")); }
    return;
  }
  if (!supabaseClient) { showToast(t("backendDemo")); return; }
  if (authMode === "signup" && password.length < 10) { setAuthAlert(t("passwordTooShort")); showToast(t("passwordTooShort")); return; }
  try {
    const result = authMode === "signup"
      ? await supabaseClient.auth.signUp({email,password,options:{emailRedirectTo:SITE_URL}})
      : await supabaseClient.auth.signInWithPassword({email,password});
    if (result.error) throw result.error;
    authSession = result.data.session;
    document.querySelector("#authDialog").close();
    if (authSession) {
      await loadRemoteProfile();
      await syncMissingLocalProfiles();
      await refreshRemote();
      showToast(t("authWelcome"));
      finishAuthProfile();
    } else {
      localStorage.setItem("pawbid-confirmation-pending", email);
      showToast(t("authCheckEmail"));
    }
    renderAuthState(); renderDashboard();
  } catch (error) {
    console.error(error);
    const message = authFailureCopy(error);
    setAuthAlert(message);
    showToast(message);
  }
});
document.querySelector("#forgotPassword").addEventListener("click", async () => {
  if (!supabaseClient) { showToast(t("backendDemo")); return; }
  const email = cleanText(document.querySelector("#authForm [name='email']").value).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { showToast(t("authFailed")); return; }
  try {
    const {error} = await supabaseClient.auth.resetPasswordForEmail(email, {redirectTo:SITE_URL});
    if (error) throw error;
    showToast(t("authResetSent"));
  } catch (error) { console.error(error); showToast(t("authFailed")); }
});
document.querySelector("#resendConfirmation").addEventListener("click", async () => {
  if (!supabaseClient) { showToast(t("backendDemo")); return; }
  const email = cleanText(document.querySelector("#authForm [name='email']").value).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { showToast(t("authFailed")); return; }
  try {
    const {error} = await supabaseClient.auth.resend({type:"signup", email, options:{emailRedirectTo:SITE_URL}});
    if (error) throw error;
    showToast(t("confirmationResent"));
  } catch (error) { console.error(error); showToast(t("authFailed")); }
});
document.querySelectorAll("#starInput button").forEach(button => {
  button.addEventListener("click", () => {
    const rating = Number(button.dataset.rating);
    document.querySelector("#reviewRating").value = rating;
    document.querySelectorAll("#starInput button").forEach(item => item.classList.toggle("active", Number(item.dataset.rating) <= rating));
  });
});
document.querySelectorAll("#starInput button").forEach(item => item.classList.toggle("active", Number(item.dataset.rating) <= 5));
document.querySelector("#reviewForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (isBackendConfigured(window.PAWBID_CONFIG)) {
    showToast(t("reviewNeedsBooking"));
    return;
  }
  const data = Object.fromEntries(new FormData(event.currentTarget).entries());
  const review = {
    id:`review-${Date.now()}`, demo:false, reviewerName:cleanText(data.reviewerName || state.profile?.name),
    providerName:cleanText(data.providerName), context:cleanText(data.context), rating:Number(data.rating),
    title:cleanText(data.title), body:cleanText(data.body), createdAt:new Date().toISOString()
  };
  if (!validateReview(review)) { showToast(t("reviewInvalid")); return; }
  state.reviews.unshift(review);
  saveState();
  event.currentTarget.reset();
  document.querySelector("#reviewRating").value = 5;
  document.querySelectorAll("#starInput button").forEach(item => item.classList.add("active"));
  renderReviews();
  renderDashboard();
  showToast(t("reviewPublished"));
});
document.querySelector("#closeDetail").addEventListener("click", () => document.querySelector("#detailDialog").close());
document.querySelector("#year").textContent = new Date().getFullYear();
bindOpenButtons();
applyLanguage();
initBackend();

if (typeof module !== "undefined") {
  module.exports = {translations, countries, profileTypes, services, petTypes, demoRequests, demoReviews, offerTotal, isBackendConfigured, backendMode, profileCompletion, validateReview, averageRating, hungarianCities, hungarianCounties, cityCounty, hungarianCoords, detectCountry, nearestHungarianPlace, distanceKm, countyForCity, countyFilterValue, oauthLinkVerdict, oauthErrorKey, isNetworkError, clientUuid, retryNetwork, profileByType, ownerProfile, providerProfile, providerProfiles, setProfile, allProfiles, roleServices, requestMatchesProfile, requestMatchesMyProfiles, matchingRoleTypes};
}
