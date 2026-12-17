# PowerlineTycoon

**Linjamaa 3D** on suomenkielinen sähkölinjojen rakennuspeli. Suunnittele reitti Särkilahden peltojen ja metsien läpi. Valitse pylväät, orret, eristimet ja harukset itse. Voit tehdä urakoita tai valita asetuksista vapaan rakentelun.

## Pelaaminen

1. Jos sait pelin ZIP-pakettina, pura se ensin.
2. Avaa `index.html` Chromessa tai Edgessä. Peli käyttää WebGL:ää ja toimii myös ilman verkkoyhteyttä.
3. Paina aloitusruudussa **Pylväsnäyttely** tai pelissä **B** ja valitse **Kulmapylväs**. Kokeile versioita A–D ja kääntele mallia hiirellä. Koko mallin ja lähikuvan välillä voi vaihtaa kaksoisnapsautuksella.
4. Valitse **Vedä linjaa**. Vedä nykyisestä pylväästä pellolle ja napsauta seuraavaa kulmaa. Päätä veto hiiren oikealla painikkeella tai Escillä. Voit myös valita **Sijoita pylväs** ja päättää paikat yksitellen.

Alapalkin **Kamera** palauttaa tarkasteluun. **Sijoita** avaa pylvään, muuntamon ja erottimen valinnat. Pidä Shift pohjassa sijoittaaksesi useita rakenteita peräkkäin. Oikean reunan työkalupainike avaa lisää kameran ja kartan toimintoja. **H** näyttää ohjeen.

Aloitusruudussa **Enter** käynnistää pelin. Taustalla näkyy tallennettu maailma iltavalossa. Urakan kello käynnistyy vasta pelissä. Peli tallentaa etenemisen selaimeen. Tallennukset eivät siirry automaattisesti toiseen selaimeen tai laitteeseen.

## Urakat ja maantiet

Avaa **Verkkoraportti** kassasta tai paina **Y**. Tarkista johdinpituudet, käytössä olevat osuudet, tulot, ylläpito ja seuraavat urakat. Valmiiden urakoiden palkkiot maksetaan kerran. Verkon laajentamisen lisäksi voit valaista maantien, rakentaa PAS-johtoa ja yhdistää maatiloja. Pelissä tievalaistus tuottaa 28 euroa päivässä valaisinta kohti, kun pylväs on jännitteinen ja enintään 16 metrin päässä maantien keskilinjasta.

Päätiet ovat asfalttia ja pihatiet soraa. Liikenteen määrän voi valita asetuksista. Välilyönti pysäyttää kellon ja autot. Liikenne pysähtyy myös pylväspajan ja kuvaustilan ajaksi.

## Pylväsnäyttely ja tekniset tiedot

**B** avaa näyttelyn. Vaihda mallia nuolinäppäimillä tai valitse kuva. Tähti lisää mallin suosikkeihin. Kokeile kiertoa ja pikakulmia. Hae esimerkiksi sanoilla *kolmio*, *koukku* tai *AMKA*. Avaa **Tekniset tiedot** mallistossa tai valitun pylvään kohdalla. Mitat kuvaavat pelin 3D-mallia. Korkeus mitataan pylvään keskikohdan maanpinnasta. Vaakasuora väli mitataan orren suunnassa, liitosväli suoraan pisteestä toiseen.

Paina pelissä **X** tai valitse näyttelyssä **Tutki osia**. Nuolinäppäimillä voit selata kahdeksaa alkuperäismalleista koottua osaa. Pyöritä hiirellä, lähennä rullalla osoittimen kohdalle ja siirrä kuvaa hiiren oikealla painikkeella. Kaksoisnapsautus tai **Home** sovittaa osan takaisin kuvaan. Voit kääntää valoa, vaihtaa taustaa ja tallentaa kuvan PNG-tiedostona. Näet myös osan lähdetiedoston, mitat ja alkuperäisten kolmioiden määrän.

Pelin SDI38 käyttää 20 kV:n pylväiden alkuperäisiä FBX-osia `Eristin_Valk` ja `Pidike`. Piirtoa varten eristimen kaksi avointa päätyä suljetaan olemassa olevien reunapisteiden kohdalta. Alkuperäiset kolmiot säilyvät. Vastaavasti suljetaan harusten, muuntamon kupariosien ja lasiketjun ylälenkin avoimet päät.

### Nimitykset ja lähteet

Näyttelyn haku tunnistaa myös vanhoja nimiä ja kirjoitusasuja. Esimerkiksi *SDI-38*, *SDI 38* ja *SDI38* löytävät saman tappieristimen. **Tekniset tiedot** kertoo, mitä osat tekevät juuri valitussa rakenteessa.

* [Koukkulinjassa](https://calm.iki.fi/tolpat/kuva/14651) on eristinkoukkuja ja latvatappi. [Kulmaorsi](https://calm.iki.fi/tolpat/kuva/11766) on orsirakenne. Kulmapylväs tarkoittaa pylvästä linjan kääntymiskohdassa.
* [Pylväsmuuntamo](https://calm.iki.fi/tolpat/kuva/13678) tarkoittaa kokonaisuutta, johon kuuluvat muuntaja ja muu varustus. [Tornimuuntamossa](https://calm.iki.fi/tolpat/kuva/13705) laitteet ovat rakennuksessa.
* PAS tarkoittaa päällystettyä avojohtoa. [PAS-orsi](https://calm.iki.fi/tolpat/kuva/8480) on siihen liittyvä rakenne. Pelissä johtimen ja orren saa valita toisistaan riippumatta.
* [Enston SDI38](https://www.ensto.com/fi/tuotteet/keskijanniteratkaisut-ja-verkostoautomaatio/ilmajohtotarvikkeet/eristimet/sdi38/) on vetoholkilla varustettu tappieristin. Pelimallin tiedostonimi ja ulkomitat kuvaavat mukana toimitettua mallia.
* Pelin kulmaorren rullallisen osan nimitys on [vetopyöräkannatin](https://www2.ensto.com/globalassets/brochures/brochures/overhead-lines/finnish/sahkonjakeluverkkojen-ilmajohtoratkaisut.pdf#page=55). Hakusanat *vekapyörä* ja *kulmarulla* toimivat myös. Mallille ei ole päätelty valmistajaa tai tuotekoodia.

Nimityksiä on tarkistettu [Enston orsimallistosta](https://www.ensto.com/fi/tuotteet/keskijanniteratkaisut-ja-verkostoautomaatio/ilmajohtotarvikkeet/orret/) ja [Carunan ilmajohto-oppaasta](https://caruna.fi/tuotteet-ja-palvelut/sahkoverkko/ilmajohtojen-tunnistaminen). Osien yhdistelmät, mitat ja jännitetasot kuuluvat peliin. Pelin tietoja ei ole tarkoitettu todellisen sähköverkon suunnitteluun.

## Mittaus ja tartunnat

* **7** avaa mittauksen. Valitse **Reitti** tai **Alue**, napsauta pisteet ja paina Enter. Askelpalautin poistaa viimeisen pisteen. Pituudet ovat vaakatasossa. Korkeusero ilmoitetaan erikseen.
* Valitse **Johdin** ja napsauta johtoa. Näet jännevälin, riippuman, johdinpituuden ja arvion pienimmästä maavarasta. Peli laskee maavaran 129 pisteessä jokaista johdinta kohti.
* **N** avaa tartunnat linjavedossa, sijoittamisessa ja pisteitä mitattaessa. Voit valita pylväät, johdot, jänteen keskipisteen, suoran jatkon, kohtisuoran suunnan tai tien vierustan. Ruudukko, kulmalukko ja pituusaskel toimivat myös yhdessä. Alt ohittaa tartunnat hetkeksi.
* Aseta ensin lähtöpiste ja paina **Syötä mitat**. Anna pituus metreinä ja suunta asteina. Pohjoinen on 0° ja itä 90°. Tarkista linjavedon hinta ennen osuuden rakentamista.

## Pylväspaja

Valitse pylväs hiirellä ja paina **U**. Vedä näkymää hiirellä ja zoomaa rullalla. Voit tarkastella runkoa, ortta, eristimiä ja tukia erikseen. Valitse **Eristimet** ja napsauta L1-, L2- tai L3-merkkiä. Voit vetää merkkiä ylös tai alas. **Kaikki** kohdistaa seuraavan muutoksen kaikkiin kolmeen vaiheeseen. Myös ketjun tyypin ja lasilautasten määrän voi valita vaiheittain. Oletusarvo on kaksi lautasta 20 kV:n mallissa ja kolme 45 kV:n mallissa.

Pidä **Vertaa** painettuna nähdäksesi alkuperäisen rakenteen. **Enter** asentaa osat, **Esc** peruu luonnoksen. 20 kV:n kannatus- ja kulmapylväiden alkuperäinen FBX-runko ja orsi säilyvät, kun vaihdat eristimen. Esimerkiksi orren vaihto siirtää pylvään osista koottavaan malliin. Johtimet ja tuet seuraavat esikatselua. Sijoita tuet suoraan **Tuenta**-välilehdellä. Valitse **Runko** siirtääksesi pylvästä kartalla.

**Tallenna malli** tallentaa luonnoksesta erillisen kopion. Anna sille nimi. Löydät sen näppäimellä **B** kohdasta **Omat** kaikissa saman selaimen pelimaailmoissa. Voit käyttää mallia uudessa linjassa, vaikka peruisit alkuperäisen pylvään muutokset. Mallin poistaminen näyttelystä jättää rakennetut pylväät ennalleen.

Uusista malleista pääset nopeasti alkuun valitsemalla mallistosta **Kolmio-orsi 1 200**. Pylväspajassa voit kokeilla esimerkiksi kuparikyllästettyä mäntyä ja sinkittyä kolmio-ortta tai vaihtaa kiristysorteen ja lasiketjuihin.

## Uudet varusteet

- Valitse **Orsi → Kulmaorsi** yksittäiselle puu- tai betonipylväälle. **Eristimet** avaa vaakasuuntaiset ketjut ja vaihekohtaiset lautaset. Ketjujen päissä on vetopyöräkannattimet. Vaihda kaikkien kolmen ketjun suunta kohdasta **Orsi → Vetosuunta**.
- **SDI38** löytyy jokaiselta orsityypiltä kohdasta **Eristimet**. Yksittäistä vaihetta voi vaihtaa erikseen. Ketjujen paikalle asetettu SDI38 on pelin vapaa sovitus.
- Valitse 20 kV:n linjanvedossa hopeinen alumiiniavojohto tai mattamusta PAS-johto orresta riippumatta. Muuta olemassa olevien jänteiden johdinta pylväspajan **Orsi**-välilehdeltä. Muutos koskee valittuun pylvääseen liittyviä 20 kV:n jänteitä.
- Valitse **Katuvalo**. Säädä suurpainenatriumvalaisimen suunta, korkeus ja ulottuma. **Katso yöllä** vaihtaa koko maailman valaistuksen. Erillinen valaisinpylväs löytyy näyttelystä. Pelin valot syttyvät yöllä myös keskeneräisissä verkoissa. Oranssit valokeilat lasketaan lähimmille valaisimille.
- Valitse **AMKA** ja yhdestä kolmeen rinnakkaista johtoa. Määrä vaikuttaa valitun pylvään AMKA-jänteisiin. Valitse **Vedä AMKA tästä** aloittaaksesi uuden vedon. Pihaliittymät ovat yksittäisiä. Kannattimet ilmestyvät linjan mukana ja katoavat viimeisen johdon purkamisen jälkeen.
- Valitse pylväs ja **Jatka linjaa**, kun haluat käyttää samaa rakennetta seuraavalla osuudella. **Kopioi** tekee yksittäisen kopion.

## Äänet

Musiikki alkaa ensimmäisestä painalluksesta, kun äänet ovat käytössä. Napsahdus kuuluu painikkeita käyttäessä. Linjanvetoääni toistuu sekä hiirellä vetäessä että aloituspisteen ja seuraavan napsautuksen välisen esikatselun aikana. Esc lopettaa vedon. Asetuksissa on erilliset säädöt musiikille, napsautuksille ja linjanvedolle. Kokeile tehosteita asetusten kuuntelupainikkeilla. Yläpalkin kaiutin mykistää kaiken. Peli käyttää mukana toimitettuja tiedostoja *Architect of the Grid*, *Dragon Studio Mouse Click 4* ja *Liecio Menu Beep Short Snap*.

## Grafiikka ja kuvaustila

Avaa **Asetukset ja pelit** ja valitse kohdassa **Grafiikka** vaihtoehto **4K UHD**. Peli sovittaa piirtotarkkuuden ikkunaan ja laitteeseen. Kuvasuhteella 16∶9 tavoite on 3840 × 2160. Nykyinen piirtotarkkuus näkyy valikossa. Jos kuva nykii, vaihda asetukseksi **Tarkka** tai **Normaali**.

**Auringonsäteet** säätää näkyvän taivaan ja maiseman peittävyyden perusteella laskettua valonsirontaa. Valitse auringonlasku ja käännä kamera kohti aurinkoa puiden lomassa. Kevyt tila ohittaa tehosteen pelatessa.

**O** avaa kuvaustilan myös kesken tuunauksen. Valitse kuvasuhde, polttoväli, kallistus, valotus, valo ja värisävy. Kierto pyörittää kameraa kohteen ympärillä. **Enter** tallentaa rajatun PNG-kuvan ilman käyttöliittymää. **Esc** palaa pajaan tai peliin. Kuvan pitkä sivu on enintään 3840 kuvapistettä myös kevyemmillä peliasetuksilla.

**L** lennättää kameraa valitun pylvään kautta kulkevaa linjaa pitkin. Välilyönti pysäyttää lennon ja **Esc** lopettaa sen. **K** vaihtaa päivän, iltavalon, auringonlaskun, yön ja pilvisen sään välillä. Jos haluat vähentää animaatioita, valitse asetus rataskuvakkeesta.

## Harukset ja tukipylväät

Valitse pylväs ja avaa **Pylväspaja → Tuenta**. Pikanäppäin on **T**. Valitse **Harus** tai **Tukipylväs** ja säädä kiinnityskorkeus. Kaksoispylväillä ja A-pylväillä voit valita tuettavan jalan.

Napsauta maastoa jokaisen uuden tuen kohdalla. Voit myös syöttää suunnan ja etäisyyden numeroin. Suunta mitataan pohjoisesta myötäpäivään. Ota kiinni numeroidusta ankkurista ja vedä se uuteen paikkaan. Napsauta listassa tuen nimeä, kun haluat muuttaa sen korkeutta tai tyyppiä. Roskakoripainike poistaa vain kyseisen tuen. Vahvista koko luonnos painamalla **Asenna**. **Ctrl + Z** kumoaa asennuksen.

## Siemen ja kartta

Valitse yläpalkista maailman nimi tai asetukset. Valitse tyhjä tallennuspaikka, kirjoita tai arvo siemen ja valitse pelitila. Maasto rakentuu matkan varrella. Sama siemen tuottaa saman maaston. Lähtökylän pihapiirit pysyvät samoilla paikoilla. Siemen ja kameran sijainti tallentuvat pelin mukana.

**M** avaa liikkuvan kartan. Siirry uuteen paikkaan napsauttamalla karttaa tai syöttämällä koordinaatit **J**-näppäimellä. **Home** palauttaa lähtöpisteelle.

## Ohjaus

| Toiminto | Ohjaus |
| --- | --- |
| Liiku ja muuta korkeutta | WASD ja Q / E |
| Kierrä, siirrä ja zoomaa kameraa | Hiiren oikea painike, keskipainike ja rulla |
| Lähikuva ja yleiskuva | F ja G |
| Avaa pylväspaja tai kuvaustila | U tai O |
| Linjalento tai valaistus | L tai K |
| Mittaa tai valitse tartunnat | 7 tai N |
| Mittaviivat ja pituusprofiili | I ja P |
| Kamera, linjaveto ja pylväs | 1, 2 ja 3 |
| Muuntamo, purku ja erotin | 4, 5 ja 6 |
| Avaa mallisto tai kopioi valittu rakenne | B tai C |
| Muokkaa tuentaa | T |
| Siirry koordinaatteihin tai lähtöpisteelle | J tai Home |
| Lukitse suunta tai ohita tarttuminen | Pidä Shift tai Alt painettuna |
| Käännä rakennetta | R tai Shift + R |
| Kumoa tai tee uudelleen | Ctrl + Z tai Ctrl + Y |
| Tarkista verkon tila tai avaa kartta | V tai M |
| Näytä ohje, piilota valikot tai pidä tauko | H, Tab tai välilyönti |

## Kehitys

Muokkaa tiedostoja kansiossa [src](src). Luo sitten uusi `index.html` projektin juuressa komennolla `node build.cjs`. Rakentamiseen tarvitaan Node.js. Riippuvuudet ovat mukana repossa.

Komento `node tests/check.cjs` tarkistaa pelilogiikan ja mallien rakenteen ilman selainta. Testi korvaa selaimen ja WebGL-piirron testiversioilla. Pakattujen mallien uudelleenluonti on valinnaista. Sitä varten sijoita uusimman mallipaketin yhdeksän GLB-tiedostoa kansioon `tools/glb` ja aja `node tools/pack-models.cjs` ennen pelin rakentamista.

Peliin muunnetut 20 kV:n mallit ovat tiedostoissa `realdata.js`, `realwood.js` ja `realpoles.js`. Mallipaketin GLB-tiedostoista muunnettu geometria on tiedostoissa `metalwork.js` ja `accessories.js`. Tiedosto `components.js` sisältää pelin materiaalit ja etäältä näkyvät kevyemmät muodot. Muut pylväät ja vapaasti sijoitettavat tuet syntyvät tiedostoissa `poles.js` ja `stays.js`.

Yhdeksässä GLB-mallissa on materiaalitiedot ilman upotettuja tekstuurikuvia. Peli käyttää puupinnoissa aiemman mallipaketin puukarttaa. Maastotekstuurit ovat Poly Havenin [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock), [Forest Ground 04](https://polyhaven.com/a/forest_ground_04), [Grass Path 2](https://polyhaven.com/a/grass_path_2) ja [Gravelly Sand](https://polyhaven.com/a/gravelly_sand), [CC0](https://polyhaven.com/license). IBM Plex Sans -fontti ja sen SIL OFL -lisenssi ovat tiedostossa `src/type.css`.

Peli käyttää [Three.js](https://threejs.org/)-kirjastoa (0.160.1, [MIT-lisenssi](vendor/three/LICENSE)). Pelin sähköverkko, tuenta ja talous ovat yksinkertaistettuja pelimekaniikkoja.
