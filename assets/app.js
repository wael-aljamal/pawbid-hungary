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
  ["US", {en:"United States", hu:"Egyesült Államok", ar:"الولايات المتحدة"}],
  ["OTHER", {en:"Other country", hu:"Más ország", ar:"دولة أخرى"}]
];

const hungarianCities = ["Budapest","Debrecen","Szeged","Miskolc","Pécs","Győr","Nyíregyháza","Kecskemét","Székesfehérvár","Szombathely","Érd","Szolnok","Tatabánya","Kaposvár","Veszprém","Békéscsaba","Zalaegerszeg","Sopron","Eger","Nagykanizsa","Dunakeszi","Hódmezővásárhely","Dunaújváros","Szigetszentmiklós","Cegléd","Baja","Salgótarján","Mosonmagyaróvár","Gödöllő","Vác","Pápa","Gyöngyös","Ajka","Ózd","Szekszárd","Esztergom","Hajdúböszörmény","Kiskunfélegyháza","Kazincbarcika","Orosháza","Szentendre","Szentes","Makó","Keszthely","Paks","Fót","Balatonfüred","Siófok"];

const profileTypes = [
  ["owner","O",{en:"Pet owner",hu:"Állattartó",ar:"صاحب حيوان أليف"},{en:"Post requests and compare offers for your pet.",hu:"Adj fel kérést, és hasonlítsd össze az ajánlatokat.",ar:"انشر طلبا وقارن العروض لحيوانك الأليف."}],
  ["vet","V",{en:"Veterinarian",hu:"Állatorvos",ar:"طبيب بيطري"},{en:"Offer examinations, vaccination, treatment and home visits.",hu:"Kínálj vizsgálatot, oltást, kezelést és házhoz menést.",ar:"قدّم الفحص واللقاح والعلاج والزيارات المنزلية."}],
  ["trainer","T",{en:"Trainer",hu:"Kutyakiképző",ar:"مدرب"},{en:"Offer puppy school, behaviour help and private training.",hu:"Kínálj kölyökiskolát, viselkedési segítséget és egyéni képzést.",ar:"قدّم تدريب الجراء والمساعدة السلوكية والتدريب الخاص."}],
  ["groomer","G",{en:"Groomer",hu:"Kozmetikus",ar:"مصفف حيوانات"},{en:"Offer bathing, haircuts, nail care and coat treatments.",hu:"Kínálj fürdetést, nyírást, körömápolást és szőrkezelést.",ar:"قدّم الاستحمام والقص والعناية بالأظافر والفراء."}],
  ["breeder","B",{en:"Breeder",hu:"Tenyésztő",ar:"مربي"},{en:"Present responsible breeding, litters and early care services.",hu:"Mutasd be a felelős tenyésztést, almokat és korai gondozást.",ar:"اعرض التربية المسؤولة والمواليد والرعاية المبكرة."}],
  ["sitter","S",{en:"Pet sitter",hu:"Állatfelügyelő",ar:"جليس حيوانات"},{en:"Offer home sitting, boarding and daily care.",hu:"Kínálj otthoni felügyeletet, panziót és napi gondozást.",ar:"قدّم الرعاية المنزلية والإقامة والعناية اليومية."}],
  ["walker","W",{en:"Dog walker",hu:"Kutyasétáltató",ar:"ممشي كلاب"},{en:"Offer individual or group walks in your city.",hu:"Kínálj egyéni vagy csoportos sétáltatást a városodban.",ar:"قدّم المشي الفردي أو الجماعي في مدينتك."}]
];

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
    trust1Title:"Full price upfront",trust1Text:"Base, extras, medicine and travel are shown separately.",trust2Title:"Local by city",trust2Text:"Start in Hungary, expand city by city worldwide.",trust3Title:"Profiles with proof",trust3Text:"Experience, service area and credentials stay visible.",trust4Title:"Owner chooses",trust4Text:"No auction pressure. Compare quality, not only price.",
    profilesEyebrow:"One account, the right profile",profilesTitle:"Who are you on PawBid?",profilesLead:"Choose a profile type, your country and city, then the services you need or offer. Hungary is the launch market, not a limit.",
    marketEyebrow:"Live marketplace prototype",marketTitle:"Open pet-care requests",marketLead:"Demo requests show the complete flow. Your new requests and offers are saved in this browser until the production backend is connected.",
    search:"Search",country:"Country",sort:"Sort",sortNewest:"Newest first",sortBudgetHigh:"Highest budget",sortBudgetLow:"Lowest budget",sortOffers:"Most offers",
    emptyTitle:"No requests match these filters yet.",emptyText:"Try another city, or post the first request there.",
    howEyebrow:"Simple, transparent, local",howTitle:"From request to booked care in four steps",
    step1Title:"Create profiles",step1Text:"Owner and pet, or a professional profile with city, services and experience.",step2Title:"Post the need",step2Text:"Service, pet details, location, timing, home or clinic, and a budget range.",step3Title:"Compare offers",step3Text:"Professionals send base price, extras, medicine, travel, timing and a personal note.",step4Title:"Choose with confidence",step4Text:"Accept the best total offer, then confirm details and care instructions together.",
    qualityEyebrow:"Built for quality",qualityTitle:"The cheapest offer should not hide the real cost.",qualityText:"PawBid makes every provider explain what is included, what is optional, which medicine or material they use, and how much travel costs. Owners compare the complete offer.",
    quality1:"Verified identity and professional credentials",quality2:"Reviews only after a completed booking",quality3:"Clear cancellation and rescheduling terms",quality4:"Emergency cases directed to urgent veterinary care",
    dashboardEyebrow:"Your local prototype data",dashboardTitle:"My dashboard",dashboardLead:"Profiles, requests and offers you create here stay on this device. Production accounts will sync securely across devices.",myProfile:"My profile",myRequests:"My requests",myOffers:"My offers",
    ctaEyebrow:"Hungary launch",ctaTitle:"Help build the fairest pet-care marketplace in your city.",ctaText:"Start with Budapest, Debrecen, Szeged, Győr, Pécs and every Hungarian city. The same profile and city system can grow worldwide.",
    footerText:"Transparent pet-care offers, city by city.",footerDemo:"Prototype data is clearly marked as demo.",
    profileFormEyebrow:"Create profile",profileFormTitle:"Tell PawBid who you are",profileType:"Profile type",displayName:"Display name",languagesSpoken:"Languages spoken",experienceYears:"Experience, years",servicesOffered:"Services needed or offered",about:"About",
    profileFormNote:"This prototype saves the profile only in your browser. No password or payment data is collected.",cancel:"Cancel",saveProfile:"Save profile",
    requestFormEyebrow:"New request",requestFormTitle:"What does your pet need?",requestTitle:"Request title",petName:"Pet name",petType:"Pet type",district:"District or area",preferredDate:"Preferred date",locationType:"Location",budgetMin:"Budget from, Ft",budgetMax:"Budget to, Ft",details:"Details professionals should know",
    requestFormNote:"Do not post an emergency here. Contact an emergency veterinarian immediately for urgent symptoms.",publishRequest:"Publish request",requestDetails:"Request details",
    allCities:"All cities",allServices:"All services",allPets:"All pets",allCountries:"All countries",budget:"Budget",offers:"offers",offer:"offer",viewOffers:"View offers",open:"Open",accepted:"Accepted",home:"Home",provider:"Provider",either:"Either",online:"Online",
    results:"requests found",result:"request found",noProfile:"No profile yet. Create one to start.",noRequests:"No requests created yet.",noOffers:"No offers sent yet.",profileSaved:"Profile saved in this browser.",requestPublished:"Request published in the prototype.",offerSent:"Offer sent and saved.",offerAccepted:"Offer accepted. The request is now marked as accepted.",
    compareOffers:"Compare offers",noOffersYet:"No offers yet. Professionals in this city can send the first transparent offer.",sendOffer:"Send an offer",providerName:"Your name or business",basePrice:"Base price, Ft",extrasPrice:"Extras, Ft",medicinePrice:"Medicine or materials, Ft",travelPrice:"Travel, Ft",available:"Available date or time",offerNote:"What is included?",submitOffer:"Submit offer",
    yearsExperience:"years experience",included:"Included",optionalExtras:"Extras",medicineMaterials:"Medicine or materials",acceptOffer:"Accept this offer",acceptedOffer:"Accepted offer",demoRequest:"Demo request",yourRequest:"Your request",
    searchPlaceholder:"Vaccination, grooming, Budapest...",servicesPlaceholder:"Vaccination, home visits, puppy training",aboutPlaceholder:"Experience, approach, service area and anything owners should know.",
    titlePlaceholder:"Annual vaccination at home",detailsPlaceholder:"Age, weight, temperament, health notes, preferred timing and what success looks like.",offerNotePlaceholder:"Explain exactly what the total includes, medicine or materials, timing and cancellation terms.",
    invalidBudget:"The maximum budget must be equal to or higher than the minimum.",close:"Close"
  },
  hu:{
    skip:"Ugrás a tartalomhoz",brandTag:"Először Magyarország, világszerte bővíthető",navMarketplace:"Piactér",navProfiles:"Profilok",navHow:"Így működik",navDashboard:"Irányítópultom",language:"Nyelv",join:"Ingyenes csatlakozás",
    heroEyebrow:"Most indul Magyarországon",heroTitle:"Írd le, mire van szüksége a kedvencednek. Hasonlíts össze valódi ajánlatokat. Ismerd a teljes árat előre.",heroLead:"A gazdik állatprofilt és kérést hoznak létre. A városuk állatorvosai, kiképzői, kozmetikusai, tenyésztői és felügyelői átlátható árakkal, extrákkal és tapasztalattal versenyeznek.",
    city:"Város",service:"Szolgáltatás",pet:"Állat",searchOffers:"Kérések keresése",postRequest:"Kérés feladása",createProfile:"Profil létrehozása",statProfiles:"profiltípus",statLanguages:"nyelv",statHidden:"rejtett ármeglepetés",
    previewTitle:"Mokka éves oltása",previewHome:"Házhoz menés előnyben",demo:"Demó",previewVet:"Állatorvos · 9 év",previewClinic:"Mobil rendelő · 6 év",totalPrice:"teljes ár",base:"Alap",vaccine:"Oltóanyag",travel:"Kiszállás",
    previewNote:"Minden ajánlat külön mutatja az alapárat, a gyógyszert vagy anyagot, az extrákat és a kiszállást, mielőtt elfogadod.",
    trust1Title:"Teljes ár előre",trust1Text:"Az alap, az extrák, a gyógyszer és a kiszállás külön szerepel.",trust2Title:"Városonként helyi",trust2Text:"Magyarországon indul, városonként bővül világszerte.",trust3Title:"Bizonyítékkal ellátott profilok",trust3Text:"A tapasztalat, a szolgáltatási terület és a végzettség látható.",trust4Title:"A gazdi dönt",trust4Text:"Nincs aukciós nyomás. A minőséget hasonlítsd össze, ne csak az árat.",
    profilesEyebrow:"Egy fiók, a megfelelő profil",profilesTitle:"Ki vagy a PawBiden?",profilesLead:"Válassz profiltípust, országot és várost, majd a szükséges vagy kínált szolgáltatásokat. Magyarország az induló piac, nem korlát.",
    marketEyebrow:"Élő piactér-prototípus",marketTitle:"Nyitott állatgondozási kérések",marketLead:"A demókérések bemutatják a teljes folyamatot. Az új kéréseid és ajánlataid ebben a böngészőben mentődnek, amíg az éles háttérrendszer elkészül.",
    search:"Keresés",country:"Ország",sort:"Rendezés",sortNewest:"Legújabb elöl",sortBudgetHigh:"Legnagyobb keret",sortBudgetLow:"Legkisebb keret",sortOffers:"Legtöbb ajánlat",
    emptyTitle:"Még nincs a szűrőknek megfelelő kérés.",emptyText:"Próbálj másik várost, vagy add fel ott az első kérést.",
    howEyebrow:"Egyszerű, átlátható, helyi",howTitle:"Kéréstől a lefoglalt gondozásig négy lépésben",
    step1Title:"Profilok létrehozása",step1Text:"Gazdi és állat, vagy szakmai profil várossal, szolgáltatásokkal és tapasztalattal.",step2Title:"Igény feladása",step2Text:"Szolgáltatás, állat adatai, hely, időpont, otthon vagy rendelő, és keret.",step3Title:"Ajánlatok összehasonlítása",step3Text:"A szakemberek alapárat, extrákat, gyógyszert, kiszállást, időpontot és személyes üzenetet küldenek.",step4Title:"Magabiztos választás",step4Text:"Fogadd el a legjobb teljes ajánlatot, majd egyeztessétek a részleteket és a gondozási utasításokat.",
    qualityEyebrow:"Minőségre építve",qualityTitle:"A legolcsóbb ajánlat ne rejtse el a valódi költséget.",qualityText:"A PawBid minden szolgáltatóval elmagyaráztatja, mi van benne, mi opcionális, milyen gyógyszert vagy anyagot használ, és mennyibe kerül a kiszállás. A gazdik a teljes ajánlatot hasonlítják össze.",
    quality1:"Ellenőrzött személyazonosság és szakmai végzettség",quality2:"Értékelés csak teljesített foglalás után",quality3:"Világos lemondási és időpont-módosítási feltételek",quality4:"Sürgős esetek azonnali állatorvosi ellátáshoz irányítva",
    dashboardEyebrow:"Helyi prototípusadataid",dashboardTitle:"Irányítópultom",dashboardLead:"Az itt létrehozott profilok, kérések és ajánlatok ezen az eszközön maradnak. Az éles fiókok biztonságosan szinkronizálnak majd.",myProfile:"Profilom",myRequests:"Kéréseim",myOffers:"Ajánlataim",
    ctaEyebrow:"Magyarországi indulás",ctaTitle:"Segíts felépíteni a legigazságosabb állatgondozási piacteret a városodban.",ctaText:"Induljunk Budapesttel, Debrecennel, Szegeddel, Győrrel, Péccsel és minden magyar várossal. Ugyanez a profil- és városrendszer világszerte nőhet.",
    footerText:"Átlátható állatgondozási ajánlatok, városonként.",footerDemo:"A prototípusadatok egyértelműen demóként vannak jelölve.",
    profileFormEyebrow:"Profil létrehozása",profileFormTitle:"Mondd el, ki vagy",profileType:"Profiltípus",displayName:"Megjelenített név",languagesSpoken:"Beszélt nyelvek",experienceYears:"Tapasztalat, év",servicesOffered:"Szükséges vagy kínált szolgáltatások",about:"Bemutatkozás",
    profileFormNote:"Ez a prototípus csak a böngésződben menti a profilt. Nem gyűjt jelszót vagy fizetési adatot.",cancel:"Mégse",saveProfile:"Profil mentése",
    requestFormEyebrow:"Új kérés",requestFormTitle:"Mire van szüksége a kedvencednek?",requestTitle:"Kérés címe",petName:"Állat neve",petType:"Állat típusa",district:"Kerület vagy környék",preferredDate:"Előnyben részesített dátum",locationType:"Helyszín",budgetMin:"Keret ettől, Ft",budgetMax:"Keret eddig, Ft",details:"Részletek a szakembereknek",
    requestFormNote:"Sürgős esetet ne ide írj. Sürgős tüneteknél azonnal fordulj ügyeletes állatorvoshoz.",publishRequest:"Kérés közzététele",requestDetails:"Kérés részletei",
    allCities:"Minden város",allServices:"Minden szolgáltatás",allPets:"Minden állat",allCountries:"Minden ország",budget:"Keret",offers:"ajánlat",offer:"ajánlat",viewOffers:"Ajánlatok megtekintése",open:"Nyitott",accepted:"Elfogadva",home:"Otthon",provider:"Szolgáltatónál",either:"Mindkettő",online:"Online",
    results:"kérés található",result:"kérés található",noProfile:"Még nincs profilod. Hozz létre egyet a kezdéshez.",noRequests:"Még nem hoztál létre kérést.",noOffers:"Még nem küldtél ajánlatot.",profileSaved:"A profil mentve ebben a böngészőben.",requestPublished:"A kérés közzétéve a prototípusban.",offerSent:"Az ajánlat elküldve és mentve.",offerAccepted:"Ajánlat elfogadva. A kérés most elfogadottként szerepel.",
    compareOffers:"Ajánlatok összehasonlítása",noOffersYet:"Még nincs ajánlat. A város szakemberei elküldhetik az első átlátható ajánlatot.",sendOffer:"Ajánlat küldése",providerName:"Neved vagy vállalkozásod",basePrice:"Alapár, Ft",extrasPrice:"Extrák, Ft",medicinePrice:"Gyógyszer vagy anyag, Ft",travelPrice:"Kiszállás, Ft",available:"Elérhető dátum vagy idő",offerNote:"Mit tartalmaz?",submitOffer:"Ajánlat beküldése",
    yearsExperience:"év tapasztalat",included:"Tartalmazza",optionalExtras:"Extrák",medicineMaterials:"Gyógyszer vagy anyag",acceptOffer:"Ajánlat elfogadása",acceptedOffer:"Elfogadott ajánlat",demoRequest:"Demókérés",yourRequest:"Saját kérésed",
    searchPlaceholder:"Oltás, kozmetika, Budapest...",servicesPlaceholder:"Oltás, házhoz menés, kölyökképzés",aboutPlaceholder:"Tapasztalat, megközelítés, szolgáltatási terület és minden, amit a gazdiknak tudniuk kell.",
    titlePlaceholder:"Éves oltás otthon",detailsPlaceholder:"Életkor, súly, vérmérséklet, egészségügyi megjegyzések, előnyben részesített időpont és a sikeres eredmény.",offerNotePlaceholder:"Írd le pontosan, mit tartalmaz a teljes ár, a gyógyszert vagy anyagot, az időpontot és a lemondási feltételeket.",
    invalidBudget:"A legnagyobb keret nem lehet kisebb a legkisebbnél.",close:"Bezárás"
  },
  ar:{
    skip:"تخط إلى المحتوى",brandTag:"المجر أولا، وجاهز للعالم",navMarketplace:"السوق",navProfiles:"الملفات",navHow:"كيف يعمل",navDashboard:"لوحتي",language:"اللغة",join:"انضم مجانا",
    heroEyebrow:"ينطلق الآن في المجر",heroTitle:"انشر ما يحتاجه حيوانك الأليف. قارن عروضا حقيقية. واعرف السعر الكامل أولا.",heroLead:"ينشئ أصحاب الحيوانات ملفا وطلبا، ويتنافس الأطباء البيطريون والمدربون والمصففون والمربون وجليسو الحيوانات في مدينتهم بأسعار وإضافات وخبرة شفافة.",
    city:"المدينة",service:"الخدمة",pet:"الحيوان",searchOffers:"ابحث عن الطلبات",postRequest:"انشر طلبا",createProfile:"أنشئ ملفي",statProfiles:"أنواع ملفات",statLanguages:"لغات",statHidden:"مفاجآت سعر مخفية",
    previewTitle:"اللقاح السنوي لموكا",previewHome:"يفضل الزيارة المنزلية",demo:"تجريبي",previewVet:"طبيبة بيطرية · 9 سنوات",previewClinic:"عيادة متنقلة · 6 سنوات",totalPrice:"السعر الكامل",base:"الأساسي",vaccine:"اللقاح",travel:"التنقل",
    previewNote:"يفصل كل عرض السعر الأساسي والدواء أو المواد والإضافات والتنقل قبل أن تقبل.",
    trust1Title:"السعر الكامل مقدما",trust1Text:"يظهر الأساسي والإضافات والدواء والتنقل بشكل منفصل.",trust2Title:"محلي حسب المدينة",trust2Text:"يبدأ في المجر ويتوسع مدينة بعد مدينة حول العالم.",trust3Title:"ملفات مع إثبات",trust3Text:"تبقى الخبرة ومنطقة الخدمة والمؤهلات ظاهرة.",trust4Title:"صاحب الحيوان يختار",trust4Text:"لا ضغط مزاد. قارن الجودة وليس السعر فقط.",
    profilesEyebrow:"حساب واحد، الملف الصحيح",profilesTitle:"من أنت على PawBid؟",profilesLead:"اختر نوع الملف والدولة والمدينة، ثم الخدمات التي تحتاجها أو تقدمها. المجر هي سوق الإطلاق وليست حدا.",
    marketEyebrow:"نموذج سوق مباشر",marketTitle:"طلبات رعاية حيوانات مفتوحة",marketLead:"تظهر الطلبات التجريبية العملية كاملة. تحفظ طلباتك وعروضك الجديدة في هذا المتصفح حتى يتم ربط النظام الإنتاجي.",
    search:"بحث",country:"الدولة",sort:"ترتيب",sortNewest:"الأحدث أولا",sortBudgetHigh:"أعلى ميزانية",sortBudgetLow:"أقل ميزانية",sortOffers:"أكثر العروض",
    emptyTitle:"لا توجد طلبات تطابق هذه المرشحات بعد.",emptyText:"جرب مدينة أخرى، أو انشر أول طلب هناك.",
    howEyebrow:"بسيط وشفاف ومحلي",howTitle:"من الطلب إلى الرعاية المحجوزة في أربع خطوات",
    step1Title:"أنشئ الملفات",step1Text:"صاحب الحيوان والحيوان، أو ملف مهني مع المدينة والخدمات والخبرة.",step2Title:"انشر الحاجة",step2Text:"الخدمة وتفاصيل الحيوان والموقع والوقت والمنزل أو العيادة ونطاق الميزانية.",step3Title:"قارن العروض",step3Text:"يرسل المهنيون السعر الأساسي والإضافات والدواء والتنقل والوقت ورسالة شخصية.",step4Title:"اختر بثقة",step4Text:"اقبل أفضل عرض كامل، ثم أكد التفاصيل وتعليمات الرعاية معا.",
    qualityEyebrow:"مبني للجودة",qualityTitle:"يجب ألا يخفي أرخص عرض التكلفة الحقيقية.",qualityText:"يجعل PawBid كل مقدم خدمة يشرح ما هو مشمول وما هو اختياري والدواء أو المادة المستخدمة وتكلفة التنقل. يقارن أصحاب الحيوانات العرض الكامل.",
    quality1:"هوية ومؤهلات مهنية موثقة",quality2:"تقييمات فقط بعد حجز مكتمل",quality3:"شروط إلغاء وتغيير موعد واضحة",quality4:"توجيه الحالات الطارئة إلى رعاية بيطرية عاجلة",
    dashboardEyebrow:"بيانات النموذج المحلية",dashboardTitle:"لوحتي",dashboardLead:"تبقى الملفات والطلبات والعروض التي تنشئها هنا على هذا الجهاز. ستتزامن الحسابات الإنتاجية بأمان بين الأجهزة.",myProfile:"ملفي",myRequests:"طلباتي",myOffers:"عروضي",
    ctaEyebrow:"إطلاق المجر",ctaTitle:"ساعد في بناء أعدل سوق لرعاية الحيوانات في مدينتك.",ctaText:"ابدأ ببودابست وديبريتسن وسيغيد وغيور وبيتش وكل مدينة مجرية. يمكن لنظام الملفات والمدن نفسه أن ينمو حول العالم.",
    footerText:"عروض رعاية حيوانات شفافة، مدينة بعد مدينة.",footerDemo:"بيانات النموذج موسومة بوضوح كتجريبية.",
    profileFormEyebrow:"إنشاء ملف",profileFormTitle:"أخبر PawBid من أنت",profileType:"نوع الملف",displayName:"اسم العرض",languagesSpoken:"اللغات المتحدثة",experienceYears:"الخبرة، سنوات",servicesOffered:"الخدمات المطلوبة أو المقدمة",about:"نبذة",
    profileFormNote:"يحفظ هذا النموذج الملف في متصفحك فقط. لا يجمع كلمة مرور أو بيانات دفع.",cancel:"إلغاء",saveProfile:"احفظ الملف",
    requestFormEyebrow:"طلب جديد",requestFormTitle:"ما الذي يحتاجه حيوانك الأليف؟",requestTitle:"عنوان الطلب",petName:"اسم الحيوان",petType:"نوع الحيوان",district:"الحي أو المنطقة",preferredDate:"التاريخ المفضل",locationType:"الموقع",budgetMin:"الميزانية من، فورنت",budgetMax:"الميزانية إلى، فورنت",details:"تفاصيل يجب أن يعرفها المهنيون",
    requestFormNote:"لا تنشر حالة طارئة هنا. اتصل بطبيب بيطري طارئ فورا للأعراض العاجلة.",publishRequest:"انشر الطلب",requestDetails:"تفاصيل الطلب",
    allCities:"كل المدن",allServices:"كل الخدمات",allPets:"كل الحيوانات",allCountries:"كل الدول",budget:"الميزانية",offers:"عروض",offer:"عرض",viewOffers:"عرض العروض",open:"مفتوح",accepted:"مقبول",home:"المنزل",provider:"عند مقدم الخدمة",either:"كلاهما",online:"عبر الإنترنت",
    results:"طلبات موجودة",result:"طلب موجود",noProfile:"لا يوجد ملف بعد. أنشئ واحدا للبدء.",noRequests:"لم تنشئ طلبات بعد.",noOffers:"لم ترسل عروضا بعد.",profileSaved:"تم حفظ الملف في هذا المتصفح.",requestPublished:"تم نشر الطلب في النموذج.",offerSent:"تم إرسال العرض وحفظه.",offerAccepted:"تم قبول العرض. الطلب موسوم الآن كمقبول.",
    compareOffers:"قارن العروض",noOffersYet:"لا عروض بعد. يمكن لمهنيي هذه المدينة إرسال أول عرض شفاف.",sendOffer:"أرسل عرضا",providerName:"اسمك أو نشاطك",basePrice:"السعر الأساسي، فورنت",extrasPrice:"الإضافات، فورنت",medicinePrice:"الدواء أو المواد، فورنت",travelPrice:"التنقل، فورنت",available:"التاريخ أو الوقت المتاح",offerNote:"ما الذي يشمله؟",submitOffer:"أرسل العرض",
    yearsExperience:"سنوات خبرة",included:"مشمول",optionalExtras:"إضافات",medicineMaterials:"دواء أو مواد",acceptOffer:"اقبل هذا العرض",acceptedOffer:"العرض المقبول",demoRequest:"طلب تجريبي",yourRequest:"طلبك",
    searchPlaceholder:"لقاح، تصفيف، بودابست...",servicesPlaceholder:"لقاح، زيارات منزلية، تدريب جراء",aboutPlaceholder:"الخبرة والأسلوب ومنطقة الخدمة وكل ما يجب أن يعرفه أصحاب الحيوانات.",
    titlePlaceholder:"لقاح سنوي في المنزل",detailsPlaceholder:"العمر والوزن والمزاج وملاحظات الصحة والوقت المفضل وما تعنيه النتيجة الناجحة.",offerNotePlaceholder:"اشرح بدقة ما يشمله السعر الكامل والدواء أو المواد والوقت وشروط الإلغاء.",
    invalidBudget:"يجب أن تكون الميزانية القصوى مساوية للدنيا أو أعلى منها.",close:"إغلاق"
  }
};

const demoRequests = [
  {
    id:"demo-mokka",demo:true,owner:"Demo owner",petName:"Mokka",petType:"dog",service:"vaccination",country:"HU",city:"Budapest",district:"District XI",date:"2027-01-05",locationType:"home",budgetMin:12000,budgetMax:18000,createdAt:"2026-12-28T10:00:00+01:00",status:"open",
    title:{en:"Annual vaccination at home for a calm dog",hu:"Éves oltás otthon egy nyugodt kutyának",ar:"لقاح سنوي في المنزل لكلب هادئ"},
    details:{en:"Mokka is 4 years old, 14 kg and friendly. We prefer a quiet home visit and need the vaccine type and total price in the offer.",hu:"Mokka 4 éves, 14 kg és barátságos. Nyugodt házhoz menést szeretnénk, az ajánlatban kérjük az oltóanyag típusát és a teljes árat.",ar:"موكا عمرها 4 سنوات ووزنها 14 كغ وودودة. نفضل زيارة منزلية هادئة ونحتاج نوع اللقاح والسعر الكامل في العرض."},
    offers:[
      {id:"demo-offer-1",provider:"Dr. Anna K.",profileType:"vet",experience:9,base:11900,extras:0,medicine:2000,travel:1000,available:"2027-01-05 10:00",note:{en:"Examination, annual vaccine, vaccination record and gentle handling included.",hu:"Vizsgálat, éves oltás, oltási bejegyzés és kíméletes bánásmód benne van.",ar:"يشمل الفحص واللقاح السنوي وتسجيل اللقاح والتعامل اللطيف."}},
      {id:"demo-offer-2",provider:"PetHome Budapest",profileType:"vet",experience:6,base:13500,extras:500,medicine:2000,travel:500,available:"2027-01-05 14:00",note:{en:"Mobile clinic visit with examination, vaccine and digital record.",hu:"Mobil rendelői látogatás vizsgálattal, oltással és digitális bejegyzéssel.",ar:"زيارة عيادة متنقلة مع فحص ولقاح وسجل رقمي."}}
    ]
  },
  {
    id:"demo-cirmi",demo:true,owner:"Demo owner",petName:"Cirmi",petType:"cat",service:"grooming",country:"HU",city:"Debrecen",district:"City centre",date:"2027-01-08",locationType:"provider",budgetMin:8000,budgetMax:14000,createdAt:"2026-12-28T09:00:00+01:00",status:"open",
    title:{en:"Gentle grooming and nail care for a long-haired cat",hu:"Kíméletes kozmetika és körömápolás hosszú szőrű macskának",ar:"تصفيف لطيف وعناية بالأظافر لقطة طويلة الشعر"},
    details:{en:"Cirmi is shy but not aggressive. Please explain your cat-only hours, products and whether bathing is included.",hu:"Cirmi félénk, de nem agresszív. Kérjük, írd le a macskás idősávot, a termékeket és hogy a fürdetés benne van-e.",ar:"تشيرمي خجولة لكنها ليست عدوانية. يرجى شرح ساعات القطط فقط والمنتجات وما إذا كان الاستحمام مشمولا."},
    offers:[
      {id:"demo-offer-3",provider:"Soft Paws Studio",profileType:"groomer",experience:7,base:9500,extras:1000,medicine:500,travel:0,available:"2027-01-08 11:00",note:{en:"Cat-only appointment, bath, brush-out, sanitary trim and nail care included.",hu:"Csak macskás időpont, fürdetés, kifésülés, higiéniai nyírás és körömápolás benne van.",ar:"موعد للقطط فقط، يشمل الاستحمام والتمشيط والقص الصحي والعناية بالأظافر."}}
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
      {id:"demo-offer-4",provider:"Réka P.",profileType:"sitter",experience:4,base:8000,extras:0,medicine:0,travel:1000,available:"2027-01-15",note:{en:"Two walks, feeding, medicine reminders and photo updates included.",hu:"Két séta, etetés, gyógyszeremlékeztető és fotós frissítések benne vannak.",ar:"يشمل مشيتين وإطعاما وتذكير دواء وتحديثات بالصور."}}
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
      {id:"demo-offer-5",provider:"Dani W.",profileType:"walker",experience:5,base:4500,extras:0,medicine:0,travel:500,available:"Weekdays 12:00",note:{en:"GPS route, water refill and a short behaviour report after every walk.",hu:"GPS-útvonal, víz utántöltése és rövid viselkedési jelentés minden séta után.",ar:"مسار GPS وإعادة تعبئة الماء وتقرير سلوك قصير بعد كل مشية."}}
    ]
  }
];

let language = localStorage.getItem(LANGUAGE_KEY) || "en";
if (!translations[language]) language = "en";
let state = loadState();
let selectedRequestId = null;

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      profile: parsed.profile || null,
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      accepted: parsed.accepted || {}
    };
  } catch {
    return {profile:null,requests:[],offers:[],accepted:{}};
  }
}
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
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
function allRequests() {
  const userOffersByRequest = {};
  state.offers.forEach(offer => {
    if (!userOffersByRequest[offer.requestId]) userOffersByRequest[offer.requestId] = [];
    userOffersByRequest[offer.requestId].push(offer);
  });
  const mergedDemo = demoRequests.map(request => ({
    ...request,
    offers:[...(request.offers || []), ...(userOffersByRequest[request.id] || [])],
    status: state.accepted[request.id] ? "accepted" : request.status,
    acceptedOfferId: state.accepted[request.id] || null
  }));
  const userRequests = state.requests.map(request => ({
    ...request,
    offers:userOffersByRequest[request.id] || [],
    status: state.accepted[request.id] ? "accepted" : request.status,
    acceptedOfferId: state.accepted[request.id] || null
  }));
  return [...userRequests, ...mergedDemo];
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
  setOptions(document.querySelector("#filterCountry"), countryOptions, t("allCountries"));
  setOptions(document.querySelector("#filterCity"), citySelectOptions, t("allCities"));
  setOptions(document.querySelector("#filterService"), serviceOptions, t("allServices"));
  setOptions(document.querySelector("#filterPet"), petOptions, t("allPets"));
  setOptions(document.querySelector("#profileType"), profileOptions);
  setOptions(document.querySelector("#profileCountry"), countryOptions);
  setOptions(document.querySelector("#requestPetType"), petOptions);
  setOptions(document.querySelector("#requestService"), serviceOptions);
  setOptions(document.querySelector("#requestCountry"), countryOptions);
  setOptions(document.querySelector("#requestLocation"), locationOptions);
  document.querySelector("#profileCountry").value = state.profile?.country || "HU";
  document.querySelector("#requestCountry").value = "HU";
  document.querySelector("#cityOptions").innerHTML = cityOptions.map(city => `<option value="${escapeHtml(city)}"></option>`).join("");
  document.querySelector("#filterSearch").placeholder = t("searchPlaceholder");
  document.querySelector("[name='services']").placeholder = t("servicesPlaceholder");
  document.querySelector("[name='about']").placeholder = t("aboutPlaceholder");
  document.querySelector("[name='title']").placeholder = t("titlePlaceholder");
  document.querySelector("[name='details']").placeholder = t("detailsPlaceholder");
}
function applyLanguage() {
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  document.querySelector("#languageSelect").value = language;
  document.querySelectorAll("[data-i18n]").forEach(element => {
    element.textContent = t(element.dataset.i18n);
  });
  populateControls();
  renderProfiles();
  renderRequests();
  renderDashboard();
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
    button.addEventListener("click", () => openProfile(button.dataset.profileType));
  });
}
function filteredRequests() {
  const query = document.querySelector("#filterSearch").value.trim().toLowerCase();
  const country = document.querySelector("#filterCountry").value;
  const city = document.querySelector("#filterCity").value;
  const service = document.querySelector("#filterService").value;
  const pet = document.querySelector("#filterPet").value;
  const sort = document.querySelector("#filterSort").value;
  let requests = allRequests().filter(request => {
    const haystack = [localized(request.title),localized(request.details),request.petName,request.city,request.district,labelFor(services,request.service),labelFor(petTypes,request.petType)].join(" ").toLowerCase();
    return (!query || haystack.includes(query)) &&
      (country === "all" || request.country === country) &&
      (city === "all" || request.city === city) &&
      (service === "all" || request.service === service) &&
      (pet === "all" || request.petType === pet);
  });
  requests.sort((a,b) => {
    if (sort === "budgetHigh") return b.budgetMax - a.budgetMax;
    if (sort === "budgetLow") return a.budgetMin - b.budgetMin;
    if (sort === "offers") return b.offers.length - a.offers.length;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
  return requests;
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
          <div class="request-meta">${escapeHtml(request.petName)} · ${escapeHtml(labelFor(petTypes,request.petType))}<br>${escapeHtml(request.city)}${request.district ? `, ${escapeHtml(request.district)}` : ""} · ${escapeHtml(countryLabel(request.country))}</div>
        </div>
        <span class="badge ${request.status === "accepted" ? "badge-accepted" : request.demo ? "badge-demo" : "badge-open"}">${request.status === "accepted" ? t("accepted") : request.demo ? t("demo") : t("open")}</span>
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
function renderDashboard() {
  const profileBox = document.querySelector("#dashboardProfile");
  profileBox.innerHTML = state.profile ? `
    <div class="dashboard-item"><strong>${escapeHtml(state.profile.name)}</strong><small>${escapeHtml(profileLabel(state.profile.type))} · ${escapeHtml(state.profile.city)}, ${escapeHtml(countryLabel(state.profile.country))}</small><small>${escapeHtml(state.profile.services || "")}</small></div>` :
    `<p class="dashboard-empty">${t("noProfile")}</p><button class="button button-primary button-small" data-open-profile>${t("createProfile")}</button>`;

  document.querySelector("#dashboardRequests").innerHTML = state.requests.length ? state.requests.map(request => `
    <div class="dashboard-item"><strong>${escapeHtml(localized(request.title))}</strong><small>${escapeHtml(request.city)} · ${money(request.budgetMin)} - ${money(request.budgetMax)}</small></div>`).join("") :
    `<p class="dashboard-empty">${t("noRequests")}</p>`;

  document.querySelector("#dashboardOffers").innerHTML = state.offers.length ? state.offers.map(offer => `
    <div class="dashboard-item"><strong>${escapeHtml(offer.provider)}</strong><small>${money(offerTotal(offer))} · ${escapeHtml(offer.available || "")}</small></div>`).join("") :
    `<p class="dashboard-empty">${t("noOffers")}</p>`;
  bindOpenButtons();
}
function openProfile(type) {
  const dialog = document.querySelector("#profileDialog");
  if (type) document.querySelector("#profileType").value = type;
  if (state.profile) {
    const form = document.querySelector("#profileForm");
    Object.entries(state.profile).forEach(([key,value]) => {
      if (form.elements[key]) form.elements[key].value = value || "";
    });
  }
  if (!dialog.open) dialog.showModal();
}
function openRequest() {
  const dialog = document.querySelector("#requestDialog");
  if (state.profile) {
    document.querySelector("#requestCountry").value = state.profile.country || "HU";
    document.querySelector("#requestCity").value = state.profile.city || "";
  }
  if (!dialog.open) dialog.showModal();
}
function openDetail(id) {
  selectedRequestId = id;
  renderDetail(id);
  const dialog = document.querySelector("#detailDialog");
  if (!dialog.open) dialog.showModal();
}
function renderDetail(id) {
  const request = allRequests().find(item => item.id === id);
  if (!request) return;
  document.querySelector("#detailTitle").textContent = localized(request.title);
  const offers = [...request.offers].sort((a,b) => offerTotal(a) - offerTotal(b));
  document.querySelector("#detailContent").innerHTML = `
    <div class="detail-meta">
      <span class="tag">${request.demo ? t("demoRequest") : t("yourRequest")}</span>
      <span class="tag">${escapeHtml(request.petName)} · ${escapeHtml(labelFor(petTypes,request.petType))}</span>
      <span class="tag">${escapeHtml(labelFor(services,request.service))}</span>
      <span class="tag">${escapeHtml(request.city)}, ${escapeHtml(countryLabel(request.country))}</span>
      <span class="tag">${escapeHtml(labelFor(locationTypes,request.locationType))}</span>
      ${request.date ? `<span class="tag">${escapeHtml(request.date)}</span>` : ""}
    </div>
    <div class="detail-grid">
      <section class="detail-box"><h3>${t("details")}</h3><p>${escapeHtml(localized(request.details))}</p></section>
      <section class="detail-box"><h3>${t("budget")}</h3><p><strong>${money(request.budgetMin)} - ${money(request.budgetMax)}</strong></p><p>${request.offers.length} ${request.offers.length === 1 ? t("offer") : t("offers")}</p></section>
    </div>
    <h3>${t("compareOffers")}</h3>
    ${offers.length ? `<div class="offer-list">${offers.map(offer => `
      <article class="offer-card ${request.acceptedOfferId === offer.id ? "accepted" : ""}">
        <div>
          <h4>${escapeHtml(offer.provider)}</h4>
          <p>${escapeHtml(profileLabel(offer.profileType))}${offer.experience ? ` · ${offer.experience} ${t("yearsExperience")}` : ""}${offer.available ? ` · ${escapeHtml(offer.available)}` : ""}</p>
          <p>${escapeHtml(localized(offer.note))}</p>
        </div>
        <div class="offer-total"><small>${t("totalPrice")}</small><strong>${money(offerTotal(offer))}</strong>
          ${request.acceptedOfferId === offer.id ? `<span class="badge badge-accepted">${t("acceptedOffer")}</span>` : `<button class="button button-primary button-small" type="button" data-accept-offer="${escapeHtml(offer.id)}">${t("acceptOffer")}</button>`}
        </div>
        <div class="offer-lines">
          <span>${t("base")}: ${money(offer.base)}</span>
          <span>${t("optionalExtras")}: ${money(offer.extras)}</span>
          <span>${t("medicineMaterials")}: ${money(offer.medicine)}</span>
          <span>${t("travel")}: ${money(offer.travel)}</span>
        </div>
      </article>`).join("")}</div>` : `<p class="dashboard-empty">${t("noOffersYet")}</p>`}
    <form class="offer-form" id="offerForm">
      <h3>${t("sendOffer")}</h3>
      <div class="form-grid">
        <label><span>${t("providerName")}</span><input name="provider" required maxlength="90" value="${escapeHtml(state.profile?.name || "")}"></label>
        <label><span>${t("profileType")}</span><select name="profileType">${profileTypes.filter(([id]) => id !== "owner").map(([id,,names]) => `<option value="${id}" ${state.profile?.type === id ? "selected" : ""}>${escapeHtml(localized(names))}</option>`).join("")}</select></label>
        <label><span>${t("basePrice")}</span><input name="base" type="number" min="0" step="100" required></label>
        <label><span>${t("extrasPrice")}</span><input name="extras" type="number" min="0" step="100" value="0"></label>
        <label><span>${t("medicinePrice")}</span><input name="medicine" type="number" min="0" step="100" value="0"></label>
        <label><span>${t("travelPrice")}</span><input name="travel" type="number" min="0" step="100" value="0"></label>
        <label><span>${t("experienceYears")}</span><input name="experience" type="number" min="0" max="70" value="${escapeHtml(state.profile?.experience || "")}"></label>
        <label><span>${t("available")}</span><input name="available" maxlength="80"></label>
        <label class="full"><span>${t("offerNote")}</span><textarea name="note" rows="4" maxlength="900" required placeholder="${escapeHtml(t("offerNotePlaceholder"))}"></textarea></label>
      </div>
      <div class="dialog-actions"><button class="button button-primary" type="submit">${t("submitOffer")}</button></div>
    </form>`;
  document.querySelectorAll("[data-accept-offer]").forEach(button => {
    button.addEventListener("click", () => {
      state.accepted[request.id] = button.dataset.acceptOffer;
      saveState();
      renderRequests();
      renderDetail(request.id);
      showToast(t("offerAccepted"));
    });
  });
  document.querySelector("#offerForm").addEventListener("submit", event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    state.offers.push({
      id:`offer-${Date.now()}`,
      requestId:request.id,
      provider:data.provider.trim(),
      profileType:data.profileType,
      experience:Number(data.experience || 0),
      base:Number(data.base || 0),
      extras:Number(data.extras || 0),
      medicine:Number(data.medicine || 0),
      travel:Number(data.travel || 0),
      available:data.available.trim(),
      note:data.note.trim(),
      createdAt:new Date().toISOString()
    });
    saveState();
    renderRequests();
    renderDashboard();
    renderDetail(request.id);
    showToast(t("offerSent"));
  });
}
function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 3600);
}
function bindOpenButtons() {
  document.querySelectorAll("[data-open-profile]").forEach(button => {
    if (button.dataset.bound) return;
    button.dataset.bound = "1";
    button.addEventListener("click", () => openProfile());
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
  document.querySelector("#filterCity").value = document.querySelector("#heroCity").value;
  document.querySelector("#filterService").value = document.querySelector("#heroService").value;
  document.querySelector("#filterPet").value = document.querySelector("#heroPet").value;
  renderRequests();
  document.querySelector("#marketplace").scrollIntoView({behavior:"smooth"});
});
["filterSearch","filterCountry","filterCity","filterService","filterPet","filterSort"].forEach(id => {
  document.querySelector(`#${id}`).addEventListener("input", renderRequests);
  document.querySelector(`#${id}`).addEventListener("change", renderRequests);
});
document.querySelector("#profileForm").addEventListener("submit", event => {
  const submitter = event.submitter;
  if (submitter && submitter.value === "cancel") return;
  const data = Object.fromEntries(new FormData(event.currentTarget).entries());
  state.profile = {
    type:data.type,
    name:data.name.trim(),
    country:data.country,
    city:data.city.trim(),
    languages:data.languages.trim(),
    experience:Number(data.experience || 0),
    services:data.services.trim(),
    about:data.about.trim()
  };
  saveState();
  renderDashboard();
  populateControls();
  showToast(t("profileSaved"));
});
document.querySelector("#requestForm").addEventListener("submit", event => {
  const submitter = event.submitter;
  if (submitter && submitter.value === "cancel") return;
  const data = Object.fromEntries(new FormData(event.currentTarget).entries());
  if (Number(data.budgetMax) < Number(data.budgetMin)) {
    event.preventDefault();
    showToast(t("invalidBudget"));
    return;
  }
  state.requests.unshift({
    id:`request-${Date.now()}`,
    demo:false,
    owner:state.profile?.name || "Owner",
    title:data.title.trim(),
    petName:data.petName.trim(),
    petType:data.petType,
    service:data.service,
    country:data.country,
    city:data.city.trim(),
    district:data.district.trim(),
    date:data.date,
    locationType:data.locationType,
    budgetMin:Number(data.budgetMin),
    budgetMax:Number(data.budgetMax),
    details:data.details.trim(),
    createdAt:new Date().toISOString(),
    status:"open"
  });
  saveState();
  event.currentTarget.reset();
  populateControls();
  renderRequests();
  renderDashboard();
  showToast(t("requestPublished"));
  document.querySelector("#marketplace").scrollIntoView({behavior:"smooth"});
});
document.querySelector("#closeDetail").addEventListener("click", () => document.querySelector("#detailDialog").close());
document.querySelector("#year").textContent = new Date().getFullYear();
bindOpenButtons();
applyLanguage();

if (typeof module !== "undefined") {
  module.exports = {translations, countries, profileTypes, services, petTypes, demoRequests, offerTotal};
}
