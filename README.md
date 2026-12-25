# Fokus 3.0

Bu paket şəxsi planlarını kompüter və telefonda eyni ünvandan açmaq üçündür. Bir server bir şəxsi plana xidmət edir. Sadəcə kompüterdə işləmək üçün ayrıca verilən `Fokus.html` faylını brauzerdə açmaq kifayətdir.

## İlk addımlar

1. Əvvəlki versiyada planların varsa, **Ayarlar → Nüsxə yüklə** ilə JSON faylını saxla. Yeni versiyada **Ayarlar → Bərpa et** seç. Bu əməliyyat cari planı əvəz edir. Köhnə faylı nəticəni yoxlayana qədər saxla.
2. Sürətli əlavə sahəsinə `Sabah 15:00-da hesabat hazırla` yaz. Əvvələ `!` qoysan, iş vacib kimi qeyd olunacaq.
3. **Günə başla** bölməsində başlama saatını, boş vaxtı dəqiqə ilə, enerjini və əsas işini seç. Təklif olunan planı yoxla. **Tətbiq et** vaxtları saxlayır. **Başla** taymeri də işə salır. Gün dəyişsə, **Günü xilas et** ilə vaxtı keçmiş işləri yenidən bölüşdür.
4. Saatın üzərinə basaraq günün proqramını aç. **Görünüş** bölməsində yan panellərin enini və sağdakı bölmələrin sırasını dəyiş. Dar ekranda saat və proqram üçün yuxarıdakı saat işarəsinə toxun.
5. Hər fokus seansı 25 XP, tamamlanan iş 10 XP, vərdiş qeydi 5 XP qazandırır. **Nailiyyətlər** bölməsində üç xüsusi fonu topladığın xallarla aç.
6. **Ayarlar → Bildirişlər** bölməsində xatırlatmaları seç. Bildirişlər üçün səhifəni açıq saxla. Ekranı oyaq saxlamaq və kiçik taymeri digər pəncərələrin üstündə göstərmək brauzerin imkanlarından və icazələrindən asılıdır. Ayrı pəncərə dəstəklənməyəndə taymer səhifənin içində açılır.

## Kompüterdə serveri işə salmaq

Node.js 20 və ya daha yeni versiya lazımdır. Əlavə paket yükləməyə ehtiyac yoxdur. ZIP faylını ayrıca qovluğa çıxar. Həmin qovluqda terminal açıb bu əmri icra et.

```sh
node server.mjs
```

Brauzerdə [Fokus](http://127.0.0.1:4317/) ünvanını aç. Terminalı açıq saxla. Dayandırmaq üçün Ctrl+C düymələrini bas. Bu ünvan həmin kompüter üçündür.

## Telefona quraşdırmaq və sinxronizasiya

1. Node.js xidmətini davamlı işləyən serverdə işə sal. HTTPS sertifikatı olan ayrıca domen və ya subdomenin kök ünvanını əks proksi ilə `http://127.0.0.1:4317/` ünvanına yönləndir. Proksi `/api/vault` üçün GET və PUT sorğularını, `Authorization` və `If-Match` başlıqlarını ötürməlidir. Paket qovluğunu bütövlükdə ictimai veb qovluğuna yerləşdirmə.
2. Eyni qovluqda, eyni mühit dəyişənləri ilə ikinci terminalda `node server.mjs key` əmrini icra et. Göstərilən 64 simvolluq açarı məxfi saxla. Açarı bilən şəxsin plana çıxışı olur.
3. Əsas cihazda HTTPS ünvanını aç. Planlarını JSON-dan bərpa et. **Ayarlar → Sync** bölməsində açarı daxil et və **Qoşul** seç. Server boşdursa, cari plan orada şifrələnərək saxlanacaq.
4. Telefonunda eyni HTTPS ünvanını aç. Brauzer menyusundan tətbiqi quraşdır və ya ana ekrana əlavə et. Quraşdırılmış tətbiqi açıb **Ayarlar → Sync** bölməsində eyni açarı daxil et. Qoşulmazdan əvvəl cihazda ayrıca plan varsa, onun da JSON nüsxəsini saxla. Mövcud server nüsxəsi cihazın cari planını əvəz edəcək.
5. İlk onlayn açılışdan sonra proqram internet kəsiləndə də işləyir. Sinxronizasiya üçün serverə bağlantı lazımdır. Taymer hər cihazda ayrıca işləyir. Eyni plan iki cihazda paralel dəyişibsə, əvvəlcə hər ikisindən nüsxə götür, sonra **Sync** bölməsində saxlanacaq variantı seç. İki nüsxə avtomatik birləşdirilmir.

Standart olaraq server `127.0.0.1` ünvanında `4317` portunu dinləyir. `PORT` portu, `FOKUS_DATA` isə şəxsi məlumatların qovluğunu dəyişir. Daimi yaddaş üçün ayrıca qorunan qovluq seç. Birbaşa HTTPS üçün `TLS_CERT` və `TLS_KEY` fayl yollarını, `HOST` üçün uyğun şəbəkə ünvanını göstər. Lokal kompüterdən kənara çıxan bağlantılarda etibarlı HTTPS istifadə et.

## Nüsxələr və məxfilik

- **Ayarlar → Avtomatik nüsxələr** bölməsində yeddi günlük dövr üzrə ilk açılış nüsxələri saxlanır. Brauzer məlumatlarını təmizləmək yerli nüsxələri də silir. Vaxtaşırı ayrıca JSON faylı saxla.
- PIN hər cihazda ayrıca qurulur. Yerli plan və avtomatik nüsxələr PIN ilə şifrələnir. İxrac edilmiş JSON faylı şifrələnmir. Onu məxfi saxla. PIN unudulduqda başqa brauzerdə ayrıca nüsxədən və ya qoşulmuş serverdən bərpa edə bilərsən.
- Serverdə `private` qovluğunun və ya seçdiyin `FOKUS_DATA` qovluğunun qorunan ehtiyat nüsxəsini saxla. Həm `device.key`, həm də `vault.json` lazımdır. Şəxsi açarı və server məlumatlarını paylaşma.

## Təqvim

**Təqvim → Google Calendar** bölməsində işi seç. Başlıq və vaxt Google Calendar-da açılacaq. Tədbiri orada təsdiqlə. Saatı olmayan işə ilkin olaraq 09:00 təklif olunur.

**Təqvimi yüklə** aktiv işləri `.ics` faylına yazır. **İdxal (.ics)** təqvim faylından bir dəfəyə 500-dək yeni işi oxuyur. Fayl həddi 5 MB-dır. Təkrarlanan tədbirin ilk tarixi götürülür. Eyni identifikatorlu tədbirlər təkrar gətirilmir. Google hesabı ilə dəyişikliklər avtomatik mübadilə edilmir.
