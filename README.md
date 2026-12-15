# PowerlineTycoon

**Linjamaa 3D** on suomenkielinen sähkölinjojen rakennuspeli. Suunnittele reitti Särkilahden peltojen ja metsien läpi. Valitse pylväät, orret, eristimet ja harukset itse. Voit tehdä urakoita tai valita asetuksista vapaan rakentelun.

## Pelaaminen

1. Lataa [peli ZIP-pakettina](https://github.com/KSPKtechStudios/PowerlineTycoon/archive/refs/heads/main.zip) ja pura se.
2. Avaa `index.html` Chromessa tai Edgessä. Peli käyttää WebGL:ää ja toimii myös ilman verkkoyhteyttä.
3. Paina **B** ja valitse esimerkiksi **Koukkulinja**. Vedä hiirellä nykyisestä pylväästä pellolle. Napsauta seuraavaa kulmaa ja lopeta veto hiiren oikealla painikkeella tai Escillä.

Peli tallentaa etenemisen selaimeen. Tallennukset eivät siirry automaattisesti toiseen selaimeen tai laitteeseen.

## Ohjaus

| Toiminto | Ohjaus |
| --- | --- |
| Liiku ja muuta korkeutta | WASD ja Q / E |
| Kierrä, siirrä ja zoomaa kameraa | Hiiren oikea painike, keskipainike ja rulla |
| Lähikuva ja yleiskuva | F ja G |
| Kamera, linjaveto ja pylväs | 1, 2 ja 3 |
| Muuntamo, purku ja erotin | 4, 5 ja 6 |
| Avaa rakennekirjasto tai kopioi valittu rakenne | B tai C |
| Lukitse suunta tai ohita tarttuminen | Pidä Shift tai Alt painettuna |
| Käännä rakennetta | R tai Shift + R |
| Kumoa tai tee uudelleen | Ctrl + Z tai Ctrl + Y |
| Tarkista verkon tila tai avaa kartta | V tai M |
| Näytä ohje, piilota valikot tai pidä tauko | H, Tab tai välilyönti |

## Kehitys

Muokkaa tiedostoja kansiossa [src](src). Luo sitten uusi `index.html` projektin juuressa komennolla `node build.cjs`. Rakentamiseen tarvitaan Node.js. Riippuvuudet ovat mukana repossa.

Peli käyttää [Three.js](https://threejs.org/)-kirjastoa (0.160.1, [MIT-lisenssi](vendor/three/LICENSE)). Pelin sähköverkko ja talous ovat yksinkertaistettuja pelimekaniikkoja.
