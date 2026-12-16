# PowerlineTycoon

**Linjamaa 3D** on suomenkielinen sähkölinjojen rakennuspeli. Suunnittele reitti Särkilahden peltojen ja metsien läpi. Valitse pylväät, orret, eristimet ja harukset itse. Voit tehdä urakoita tai valita asetuksista vapaan rakentelun.

## Pelaaminen

1. Jos sait pelin ZIP-pakettina, pura se ensin.
2. Avaa `index.html` Chromessa tai Edgessä. Peli käyttää WebGL:ää ja toimii myös ilman verkkoyhteyttä.
3. Paina **B** ja valitse **Kulmapylväs**. Kokeile versioita A–D ja kääntele mallia hiirellä. Koko mallin ja lähikuvan välillä voi vaihtaa kaksoisnapsautuksella.
4. Valitse **Vedä linjaa**. Vedä nykyisestä pylväästä pellolle ja napsauta seuraavaa kulmaa. Päätä veto hiiren oikealla painikkeella tai Escillä. Voit myös valita **Sijoita pylväs** ja päättää paikat yksitellen.

Alapalkin **Kamera** palauttaa tarkasteluun. **Sijoita** avaa pylvään, muuntamon, erottimen ja tuennan valinnat. Oikean reunan työkalupainike avaa lisää kameran ja kartan toimintoja. **H** näyttää ohjeen.

Peli tallentaa etenemisen selaimeen. Tallennukset eivät siirry automaattisesti toiseen selaimeen tai laitteeseen.

## Mallisto ja tekniset tiedot

**B** avaa malliston. Hae esimerkiksi sanoilla *kolmio*, *koukku* tai *AMKA*. Avaa **Tekniset tiedot** mallistossa tai valitun pylvään kohdalla. Mitat kuvaavat pelin 3D-mallia. Korkeus mitataan pylvään keskikohdan maanpinnasta. Vaakasuora väli mitataan orren suunnassa, liitosväli suoraan pisteestä toiseen.

Nimityksiä on tarkistettu [Enston orsimallistosta](https://www.ensto.com/fi/tuotteet/keskijanniteratkaisut-ja-verkostoautomaatio/ilmajohtotarvikkeet/orret/) ja [Carunan ilmajohto-oppaasta](https://caruna.fi/tuotteet-ja-palvelut/sahkoverkko/ilmajohtojen-tunnistaminen). Osien yhdistelmät, mitat ja jännitetasot kuuluvat peliin. Pelin tietoja ei ole tarkoitettu todellisen sähköverkon suunnitteluun.

## Mittaus ja tartunnat

* **7** avaa mittauksen. Valitse **Reitti** tai **Alue**, napsauta pisteet ja paina Enter. Askelpalautin poistaa viimeisen pisteen. Pituudet ovat vaakatasossa. Korkeusero ilmoitetaan erikseen.
* Valitse **Johdin** ja napsauta johtoa. Näet jännevälin, riippuman, johdinpituuden ja arvion pienimmästä maavarasta. Peli laskee maavaran 129 pisteessä jokaista johdinta kohti.
* **N** avaa tartunnat linjavedossa, sijoittamisessa ja pisteitä mitattaessa. Voit valita pylväät, johdot, jänteen keskipisteen, suoran jatkon, kohtisuoran suunnan tai tien vierustan. Ruudukko, kulmalukko ja pituusaskel toimivat myös yhdessä. Alt ohittaa tartunnat hetkeksi.
* Aseta ensin lähtöpiste ja paina **Syötä mitat**. Anna pituus metreinä ja suunta asteina. Pohjoinen on 0° ja itä 90°. Tarkista linjavedon hinta ennen osuuden rakentamista.

## Pylväspaja

Valitse pylväs hiirellä ja paina **U**. Vedä näkymää hiirellä ja zoomaa rullalla. Voit tarkastella runkoa, ortta, eristimiä ja tukia erikseen. Valitse **Eristimet** ja napsauta L1-, L2- tai L3-merkkiä. Voit vetää merkkiä ylös tai alas. **Kaikki** kohdistaa seuraavan muutoksen kaikkiin kolmeen vaiheeseen. Myös ketjun tyypin ja lasilautasten määrän voi valita vaiheittain. Oletusarvo on kaksi lautasta 20 kV:n mallissa ja kolme 45 kV:n mallissa.

Pidä **Vertaa** painettuna nähdäksesi alkuperäisen rakenteen. **Enter** asentaa osat, **Esc** peruu luonnoksen. Kiinteä FBX-pylväs vaihtuu muokattavaksi rakenteeksi, kun vaihdat siihen osia. Johtimet ja tuet seuraavat esikatselua. Tuennan maastotyökalu avautuu erikseen asennuksen jälkeen.

Uusista malleista pääset nopeasti alkuun valitsemalla mallistosta **Kolmio-orsi 1 200**. Pylväspajassa voit kokeilla esimerkiksi kuparikyllästettyä mäntyä ja sinkittyä kolmio-ortta tai vaihtaa kiristysorteen ja lasiketjuihin.

## Grafiikka ja kuvaustila

Avaa **Asetukset ja pelit** ja valitse kohdassa **Grafiikka** vaihtoehto **4K UHD**. Peli sovittaa piirtotarkkuuden ikkunaan ja laitteeseen. Kuvasuhteella 16∶9 tavoite on 3840 × 2160. Nykyinen piirtotarkkuus näkyy valikossa. Jos kuva nykii, vaihda asetukseksi **Tarkka** tai **Normaali**.

**Auringonsäteet** säätää näkyvän taivaan ja maiseman peittävyyden perusteella laskettua valonsirontaa. Valitse auringonlasku ja käännä kamera kohti aurinkoa puiden lomassa. Kevyt tila ohittaa tehosteen pelatessa.

**O** avaa kuvaustilan myös kesken tuunauksen. Valitse kuvasuhde, polttoväli, kallistus, valotus, valo ja värisävy. Kierto pyörittää kameraa kohteen ympärillä. **Enter** tallentaa rajatun PNG-kuvan ilman käyttöliittymää. **Esc** palaa pajaan tai peliin. Kuvan pitkä sivu on enintään 3840 kuvapistettä myös kevyemmillä peliasetuksilla.

**L** lennättää kameraa valitun pylvään kautta kulkevaa linjaa pitkin. Välilyönti pysäyttää lennon ja **Esc** lopettaa sen. **K** vaihtaa päivän, iltavalon, auringonlaskun ja pilvisen sään välillä. Jos haluat vähentää animaatioita, valitse asetus rataskuvakkeesta.

## Harukset ja tukipylväät

Valitse kameratilassa pylväs ja paina **T**. Valitse **Harus** tai **Tukipylväs** ja säädä kiinnityskorkeus. Kaksoispylväillä ja A-pylväillä voit valita tuettavan jalan.

Napsauta maastoa jokaisen uuden tuen kohdalla. Voit myös syöttää suunnan ja etäisyyden numeroin. Suunta mitataan pohjoisesta myötäpäivään. Ota kiinni numeroidusta ankkurista ja vedä se uuteen paikkaan. Napsauta listassa tuen nimeä, kun haluat muuttaa sen korkeutta tai tyyppiä. Roskakoripainike poistaa vain kyseisen tuen. **Ctrl + Z** kumoaa muutoksen.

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

Komento `node tests/check.cjs` tarkistaa pelilogiikan ja mallien rakenteen ilman selainta. Testi korvaa selaimen ja WebGL-piirron testiversioilla. Pakattujen mallien uudelleenluonti on valinnaista. Sitä varten sijoita alkuperäisen ZIP-paketin kuusi GLB-tiedostoa kansioon `tools/glb` ja aja `node tools/pack-models.cjs` ennen pelin rakentamista.

Peliin muunnetut 20 kV:n mallit ovat tiedostoissa `realdata.js`, `realwood.js` ja `realpoles.js`. Mallipaketin GLB-tiedostoista muunnettu geometria on tiedostossa `metalwork.js`. Tiedosto `components.js` sisältää pelin materiaalit ja etäältä näkyvät kevyemmät muodot. Muut pylväät ja vapaasti sijoitettavat tuet syntyvät tiedostoissa `poles.js` ja `stays.js`.

Peli käyttää [Three.js](https://threejs.org/)-kirjastoa (0.160.1, [MIT-lisenssi](vendor/three/LICENSE)). Pelin sähköverkko, tuenta ja talous ovat yksinkertaistettuja pelimekaniikkoja.
