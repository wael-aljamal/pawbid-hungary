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

insert into cities (country_code,name,timezone,active) values
  ('HU','Budapest','Europe/Budapest',true),('HU','Debrecen','Europe/Budapest',true),
  ('HU','Szeged','Europe/Budapest',true),('HU','Miskolc','Europe/Budapest',true),
  ('HU','Pécs','Europe/Budapest',true),('HU','Győr','Europe/Budapest',true),
  ('HU','Nyíregyháza','Europe/Budapest',true),('HU','Kecskemét','Europe/Budapest',true),
  ('HU','Székesfehérvár','Europe/Budapest',true),('HU','Szombathely','Europe/Budapest',true),
  ('HU','Érd','Europe/Budapest',true),('HU','Szolnok','Europe/Budapest',true),
  ('HU','Tatabánya','Europe/Budapest',true),('HU','Kaposvár','Europe/Budapest',true),
  ('HU','Veszprém','Europe/Budapest',true),('HU','Békéscsaba','Europe/Budapest',true),
  ('HU','Zalaegerszeg','Europe/Budapest',true),('HU','Sopron','Europe/Budapest',true),
  ('HU','Eger','Europe/Budapest',true),('HU','Szentendre','Europe/Budapest',true)
on conflict (country_code,name) do update set timezone=excluded.timezone,active=excluded.active;
