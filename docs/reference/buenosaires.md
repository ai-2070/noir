# Buenos Aires and Verne — reference for ch05

Researched for `src/content/ch05.ts`, `src/sets/villa.ts` and
`src/sets/buenos-street*.ts`. The house, its
owner, the bartender and the teahouse are invented. No real address is used.

## Used in the game

- **Recoleta**: an affluent district of town houses and mansions, many French in
  style, built around the turn of the 20th century; the Recoleta cemetery is its
  landmark.
  - https://turismo.buenosaires.gob.ar/en/article/architecture-buenos-aires
  - https://en.wikipedia.org/wiki/Comuna_2
- **Porteño bar look** (notable cafés and bars): boiserie (dark wood
  panelling), mirrors, black-and-white chequered floor, cortado.
  - https://turismo.buenosaires.gob.ar/en/article/historic-cafes
  - https://turismo.buenosaires.gob.ar/es/atractivo/confiter%C3%ADa-las-violetas
- **July is winter** there (southern hemisphere).
- **Verne, Hungarian first edition**: Franklin-Társulat, translated by Szász
  Károly.
  - https://hu.wikipedia.org/wiki/Jules_Verne_magyarul_kiadott_m%C5%B1veinek_list%C3%A1ja
    (gives **1875**)
  - https://web.kshkonyvtar.hu/article/72/1077/150-eve-1873-januar-30-an-jelent-meg-eloszoer-koenyvkent-jules-verne-legnepszerubb-regenye-a-nyolcvan-nap-alatt-a-foeld-koeruel
    (gives **1876**)
- **Plot facts used in Aldana's test**: wager of 20 000 pounds at the Reform
  Club; detective Fix takes Fogg for a wanted bank robber from Suez on; the
  elephant and the rescued widow in India; Passepartout drugged with opium in
  Hong Kong; the circus in Japan; the Indian attack on the American train; the
  ship's woodwork burned as fuel; arrest at Liverpool, after which it turns out
  the real thief had been caught three days earlier; travelling east, Fogg gains
  a day (four minutes per degree).
  - https://en.wikipedia.org/wiki/Around_the_World_in_Eighty_Days
  - https://hu.wikipedia.org/wiki/Nyolcvan_nap_alatt_a_F%C3%B6ld_k%C3%B6r%C3%BCl_(reg%C3%A9ny)

## Could not verify / kept vague

- The year of the Hungarian first edition: sources disagree (1875 vs 1876). The
  story fixes 1875. **The author should check the OSZK catalogue.**
- The spelling "nyolczvan" on the original title page comes from the story
  draft; no source with the original title page was found.
- Nothing about the physical book (binding, illustrations, page count, print
  run, price) is stated in ch05.
- Specific bars, houses and interiors: none is copied; the villa is a generic
  composition of the elements above.

## Outdoor place

Set `buenos_street`: the square before the Recoleta cemetery (Plaza Intendente
Alvear, "Plaza Francia"). Chosen over San Telmo, Corrientes and La Boca because
the story already puts Aldana in Recoleta, beside the cemetery wall. Its
landmarks sit side by side: the cemetery portico, the Pilar church and the great
rubber tree.

### Photographs looked at

Wikimedia Commons unless noted. Used only for reference; none is in the
repository or the build.

| File                                                                                                                                                   | Licence, author, date         | Taken from it                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Buenos Aires - Recoleta - Entrada Cementerio](https://commons.wikimedia.org/wiki/File:Buenos_Aires_-_Recoleta_-_Entrada_Cementerio.jpg)               | public domain, Galio, 2006    | four fluted Doric columns, three iron gates with grilles above, gilt emblems on the frieze, REQUIESCANT IN PACE, two dark urns, white scored wall, black lamp posts, low hoop fence round the grass                    |
| [Cementerio de la Recoleta](https://commons.wikimedia.org/wiki/File:Cementerio_de_la_Recoleta.jpg)                                                     | CC BY-SA 3.0, Sking, 2006     | cobbled paving before the portico, the church standing to its right                                                                                                                                                    |
| [Cementerio de la Recoleta, Buenos Aires, Argentina](https://commons.wikimedia.org/wiki/File:Cementerio_de_la_Recoleta_-_Buenos_Aires_-_Argentina.jpg) | CC BY-SA 3.0                  | vault domes, crosses and spires above the wall, tall flats beyond                                                                                                                                                      |
| [Pilar-frente 02-HDR](https://en.wikipedia.org/wiki/File:Pilar-frente_02-HDR.jpg) (English Wikipedia)                                                  | CC BY-SA 3.0                  | bright white front, tower on the left with arched belfry, blue and white tiles, bell-shaped tiled cupola with a cross, pediment, small portal, two-arched espadaña with a clock on the right, railing with white posts |
| [Buenos Aires - Recoleta - Junín](https://commons.wikimedia.org/wiki/File:Buenos_Aires_-_Recoleta_-_Jun%C3%ADn.jpg)                                    | public domain, Aleposta, 2006 | French-style flats with iron balconies and shutters, the number 60 bus (yellow and black, "Constitución – Tigre"), bare winter trees, brick planters, pale pavement tiles, yellow kerbs                                |
| [La biela](https://commons.wikimedia.org/wiki/File:La_biela.JPG)                                                                                       | CC BY-SA 3.0, Sking, 2006     | café corner with striped awnings, red telephone box, a clock on an iron post with a lantern                                                                                                                            |
| [Recoleta Late Afternoon](https://commons.wikimedia.org/wiki/File:Recoleta_Late_Afternoon.jpg)                                                         | CC BY 2.0, David, 2007        | low warm sun, cream towers and mansards on the skyline, a palm, dog walkers                                                                                                                                            |

### Written sources

- Church: front, clock made in London in 1740, cupola tiled in 1866.
  https://es.wikipedia.org/wiki/Bas%C3%ADlica_Nuestra_Se%C3%B1ora_del_Pilar_(Buenos_Aires)
- Cemetery: neoclassical gate with Doric columns, portico of 1881.
  https://en.wikipedia.org/wiki/La_Recoleta_Cemetery
- Weekend craft fair in the square, since 1970.
  https://turismo.buenosaires.gob.ar/en/atractivo/plaza-francia-craft-fair
- Gran Gomero: a very large rubber tree with long, nearly level boughs, which
  stood on wooden supports before 2014.
  https://billiken.lat/interesante/gomero-de-la-recoleta-uno-de-los-arboles-mas-antiguos-de-la-ciudad-de-buenos-aires/
  and https://buenosaires.gob.ar/gcaba_historico/gobierno/gestion-comunal/arbopedia/gomero-de-la-recoleta
  (seen only as search-result text; the city's page refused a direct fetch). The
  Atlas statue that now holds a bough is from 2014 and is not shown.
- July: cool, grey and damp, highs about 15 °C.
  https://en.wikipedia.org/wiki/Climate_of_Buenos_Aires
- Taxis: black below, yellow from the window line up (city law 2148, as
  summarised by a web search).
  https://www.argentina.gob.ar/node/117866
- Argentina went out of the 2006 World Cup to Germany on penalties on 30 June.

### Invented or arranged

- Aldana's house, garden gate and nameplate; Café El Gomero; the stalls, the
  newsstand, the peanut cart and everyone in the square.
- The layout is compressed: the house does not exist, and the café stands under
  the tree rather than across the street from it (La Biela, the real café there,
  is a private business and is not shown or named).
- The flags still hanging after the World Cup, the dog walker, the telephone
  box's place, the taxi and the flight that leaves before midnight.
- The "London style" of the telephone box and the reading of the street clock.

### Not verified

- Where exactly the number 60 stops by the square.
- Whether the church's railing and atrium gate looked as drawn in 2006.
- The skyline painted behind the square is generic Recoleta, not a view from a
  real spot.
