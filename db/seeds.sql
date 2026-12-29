-- PawBid reference seeds. Safe to run repeatedly.

insert into countries (code,name_en,name_hu,name_ar,default_currency,active) values
  ('HU','Hungary','Magyarország','المجر','HUF',true),
  ('AT','Austria','Ausztria','النمسا','EUR',false),
  ('DE','Germany','Németország','ألمانيا','EUR',false),
  ('SK','Slovakia','Szlovákia','سلوفاكيا','EUR',false),
  ('RO','Romania','Románia','رومانيا','RON',false),
  ('RS','Serbia','Szerbia','صربيا','RSD',false),
  ('HR','Croatia','Horvátország','كرواتيا','EUR',false),
  ('UA','Ukraine','Ukrajna','أوكرانيا','UAH',false),
  ('SY','Syria','Szíria','سوريا','SYP',false),
  ('AE','United Arab Emirates','Egyesült Arab Emírségek','الإمارات','AED',false),
  ('GB','United Kingdom','Egyesült Királyság','المملكة المتحدة','GBP',false),
  ('US','United States','Egyesült Államok','الولايات المتحدة','USD',false)
on conflict (code) do update set
  name_en=excluded.name_en,name_hu=excluded.name_hu,name_ar=excluded.name_ar,
  default_currency=excluded.default_currency,active=excluded.active;

insert into cities (country_code,name,timezone,active,region,latitude,longitude) values
  ('HU','Budapest','Europe/Budapest',true,'Budapest',47.4979,19.0402),('HU','Debrecen','Europe/Budapest',true,'Hajdú-Bihar',47.5316,21.6273),
  ('HU','Szeged','Europe/Budapest',true,'Csongrád-Csanád',46.2530,20.1414),('HU','Miskolc','Europe/Budapest',true,'Borsod-Abaúj-Zemplén',48.1035,20.7784),
  ('HU','Pécs','Europe/Budapest',true,'Baranya',46.0727,18.2323),('HU','Győr','Europe/Budapest',true,'Győr-Moson-Sopron',47.6875,17.6504),
  ('HU','Nyíregyháza','Europe/Budapest',true,'Szabolcs-Szatmár-Bereg',47.9554,21.7167),('HU','Kecskemét','Europe/Budapest',true,'Bács-Kiskun',46.8964,19.6897),
  ('HU','Székesfehérvár','Europe/Budapest',true,'Fejér',47.1860,18.4221),('HU','Szombathely','Europe/Budapest',true,'Vas',47.2307,16.6218),
  ('HU','Érd','Europe/Budapest',true,'Pest',47.3919,18.9136),('HU','Szolnok','Europe/Budapest',true,'Jász-Nagykun-Szolnok',47.1621,20.1825),
  ('HU','Tatabánya','Europe/Budapest',true,'Komárom-Esztergom',47.5846,18.3937),('HU','Kaposvár','Europe/Budapest',true,'Somogy',46.3594,17.7968),
  ('HU','Veszprém','Europe/Budapest',true,'Veszprém',47.0929,17.9086),('HU','Békéscsaba','Europe/Budapest',true,'Békés',46.6736,21.0877),
  ('HU','Zalaegerszeg','Europe/Budapest',true,'Zala',46.8417,16.8416),('HU','Sopron','Europe/Budapest',true,'Győr-Moson-Sopron',47.6817,16.5845),
  ('HU','Eger','Europe/Budapest',true,'Heves',47.9025,20.3772),('HU','Szentendre','Europe/Budapest',true,'Pest',47.6694,19.0756),
  ('HU','Nagykanizsa','Europe/Budapest',true,'Zala',46.4590,16.9910),('HU','Dunakeszi','Europe/Budapest',true,'Pest',47.6326,19.1386),
  ('HU','Hódmezővásárhely','Europe/Budapest',true,'Csongrád-Csanád',46.4181,20.3292),('HU','Dunaújváros','Europe/Budapest',true,'Fejér',46.9619,18.9355),
  ('HU','Szigetszentmiklós','Europe/Budapest',true,'Pest',47.3466,19.0479),('HU','Cegléd','Europe/Budapest',true,'Pest',47.1726,19.7983),
  ('HU','Baja','Europe/Budapest',true,'Bács-Kiskun',46.1746,18.9564),('HU','Salgótarján','Europe/Budapest',true,'Nógrád',48.1035,19.8079),
  ('HU','Mosonmagyaróvár','Europe/Budapest',true,'Győr-Moson-Sopron',47.8700,17.2680),('HU','Gödöllő','Europe/Budapest',true,'Pest',47.5965,19.3595),
  ('HU','Vác','Europe/Budapest',true,'Pest',47.7759,19.1347),('HU','Pápa','Europe/Budapest',true,'Veszprém',47.3301,17.4674),
  ('HU','Gyöngyös','Europe/Budapest',true,'Heves',47.7826,19.9237),('HU','Ajka','Europe/Budapest',true,'Veszprém',47.1019,17.5565),
  ('HU','Ózd','Europe/Budapest',true,'Borsod-Abaúj-Zemplén',48.2167,20.2917),('HU','Szekszárd','Europe/Budapest',true,'Tolna',46.3500,18.7038),
  ('HU','Esztergom','Europe/Budapest',true,'Komárom-Esztergom',47.7859,18.7406),('HU','Hajdúböszörmény','Europe/Budapest',true,'Hajdú-Bihar',47.6725,21.5090),
  ('HU','Kiskunfélegyháza','Europe/Budapest',true,'Bács-Kiskun',46.7122,19.8445),('HU','Kazincbarcika','Europe/Budapest',true,'Borsod-Abaúj-Zemplén',48.2532,20.6208),
  ('HU','Orosháza','Europe/Budapest',true,'Békés',46.5667,20.6667),('HU','Szentes','Europe/Budapest',true,'Csongrád-Csanád',46.6589,20.2622),
  ('HU','Makó','Europe/Budapest',true,'Csongrád-Csanád',46.2167,20.4833),('HU','Keszthely','Europe/Budapest',true,'Zala',46.7681,17.2432),
  ('HU','Paks','Europe/Budapest',true,'Tolna',46.6265,18.8563),('HU','Fót','Europe/Budapest',true,'Pest',47.6179,19.1897),
  ('HU','Balatonfüred','Europe/Budapest',true,'Veszprém',46.9585,17.8895),('HU','Siófok','Europe/Budapest',true,'Somogy',46.9041,18.0580)
on conflict (country_code,name) do update set timezone=excluded.timezone,active=excluded.active,region=excluded.region,latitude=excluded.latitude,longitude=excluded.longitude;
