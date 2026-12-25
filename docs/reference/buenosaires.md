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
- Specific bars, houses and interiors: none is copied; the villa is
  composed from the photographs under "Reference pass".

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
- The layout is compressed and turned out into one line: the house does not
  exist, the church is closer to the gate than its 85 m, the rubber tree stands
  to the right of the church instead of out in front of the gate, and the café
  corner is beside the tree instead of across the street (La Biela, the real café
  there, is a private business and is not shown or named).
- The flags still hanging after the World Cup, the dog walker, the taxi and the flight that leaves before midnight.
- The reading of the street clock. (The British-pattern telephone box is real: see
  "Reference pass".)

### Not verified

- Where exactly the number 60 stops by the square.
- Whether the church's railing and atrium gate looked as drawn in 2006.
- The buildings painted behind the square are of kinds photographed around it, but
  not where they really stand.

## Reference pass

Photographs opened and compared with the sets as they were. Wikimedia Commons;
reference only, none is shipped. Distances in the square are from OpenStreetMap
(ODbL).

### The house (`villa`)

| Photograph                                                                                                                                                                                                                                   | Licence, date                 | What it shows                                                                                                                                                                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Jockey Club, Biblioteca](https://commons.wikimedia.org/wiki/File:Jockey_Club._Biblioteca._Buenos_Aires..jpg)                                                                                                                                | public domain, Witcomb, 1916  | two storeys of dark bookcases, a gallery with a turned balustrade on brackets, a stair up to it at the end, tall white-curtained windows between the cases, wide herringbone parquet, one long runner, long tables on patterned rugs |
| [Palacio Paz, interior 3](https://commons.wikimedia.org/wiki/File:Palacio_Paz_Interior3.JPG)                                                                                                                                                 | CC BY-SA 4.0, 2010            | carved walnut to above a man's head, ochre silk over it, the chimneypiece in the middle of the end wall and rising to the cornice, one great chandelier                                                                              |
| [Palacio Paz, interior 1](https://commons.wikimedia.org/wiki/File:Palacio_Paz_Interior1.JPG) and [5](https://commons.wikimedia.org/wiki/File:Palacio_Paz_Interior5.JPG)                                                                      | CC BY-SA 4.0, 2010            | white and gilt panels, tall double doors, a balustraded gallery, bare waxed parquet                                                                                                                                                  |
| [Biblioteca Nacional Militar, Palacio Paz](https://commons.wikimedia.org/wiki/File:Biblioteca_Nacional_Militar_en_el_Palacio_Paz.jpg), also [2](https://commons.wikimedia.org/wiki/File:Biblioteca_Nacional_Militar_en_el_Palacio_Paz_2.jpg) | CC BY 4.0, 2024               | leather-topped tables, a bust on a column, glazed double doors from room to room, small brass lamps                                                                                                                                  |
| [Museo de Arte Decorativo, great hall](https://commons.wikimedia.org/wiki/File:Museo_Nacional_de_Arte_Decorativo_03_interior.jpg) and [a mantel](https://commons.wikimedia.org/wiki/File:Museo_Nacional_de_Arte_Decorativo_18.jpg)           | CC BY 4.0, 2025               | boiserie below, plain ochre wall above, red-brown marble mantel, pairs of ornaments on it                                                                                                                                            |
| [Museo Mitre, the shelves](https://commons.wikimedia.org/wiki/File:Colecci%C3%B3n_de_la_biblioteca_del_Museo_Mitre.jpg)                                                                                                                      | CC BY-SA 2.0, 2024            | long runs of one binding, brown, black and parchment, hardly any bright colour                                                                                                                                                       |
| [Bar El Federal](https://commons.wikimedia.org/wiki/File:Bar_El_Federal_1200.jpg)                                                                                                                                                            | CC BY-SA 2.5, before 2022     | the carved wooden arch over the bar, filled with green and amber glass; a long counter crowded with siphons and bottles, stools, tables along the other side, tiled floor                                                            |
| [Las Violetas, the bar](https://commons.wikimedia.org/wiki/File:Las_Violetas_-_Barra.JPG)                                                                                                                                                    | CC BY 3.0, 2012               | mirror and bottles between columns, stained glass in the arch heads, a pale marble counter with a wooden edge, glasses upside down in rows                                                                                           |
| [El Federal, the back room](https://commons.wikimedia.org/wiki/File:Post_safari_fotografico_en_el_Bar_el_Federal.jpg), [Café Iberia](https://commons.wikimedia.org/wiki/File:Caf%C3%A9_Iberia_Avenida_de_Mayo_interior.jpg)                  | CC0, 2017; CC BY-SA 4.0, 2015 | dark partition of wood and engraved glass, posters in a row high on the wall, small tables close together                                                                                                                            |

What was wrong, in the order a visitor would notice it:

1. One large rectangle with a blue rug and two armchairs askew in the middle. A
   town palace has a hall, then rooms in a row with their doors in one line, and
   its furniture stands in groups: at the hearth, at the window, down the middle.
2. No gallery and no second storey of books, though the draft promises a library
   "a small town would fit into".
3. A garden gate with stone pillars standing on the parquet. The iron door of
   such a house is the _puerta cancel_ between the vestibule and the rooms.
4. Fireplace squeezed between shelves; here it is the middle of the wall.
5. Neon outside the library window. The house stands beside the cemetery.
6. The bar was a counter in an empty hall: no marble, no arch, no crowd of
   tables, a rug on a café floor.

What changes: hall, library and bar in a row with their double doors on one
axis; a marble hall with the stair; the chimneypiece to the cornice; a gallery
on brackets with a spiral stair; the window with the cemetery's domes in it;
ochre silk, not green; a shorter, fuller bar with the carved and glazed arch.

### The square (`buenos_street`)

Looking west at the cemetery gate: the wall runs away to the left, the Pilar
stands about 85 m to the right of the gate and set back, the rubber tree about
75 m out in front of the gate, the café corner with its terrace 45 m beyond the
tree (OpenStreetMap).

| Photograph                                                                                                                                                                                                                                                                                | Licence, date                                      | What it shows                                                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Entrada Cementerio](https://commons.wikimedia.org/wiki/File:Buenos_Aires_-_Recoleta_-_Entrada_Cementerio.jpg), [Cementerio](https://commons.wikimedia.org/wiki/File:Cementerio_de_la_Recoleta.jpg)                                                                                       | public domain, 2006; CC BY-SA 3.0, 2006            | square-headed iron gates between the columns, a row of round gilt emblems, gilt letters, two urns on top of the attic and scrolls at its ends; a lawn with hoops round it before the gate; a dark tree on the right with the church's lantern over it |
| [Plaza Intendente Alvear 4](https://commons.wikimedia.org/wiki/File:Plaza_Intendente_Alvear4.jpg)                                                                                                                                                                                         | public domain, August 2008                         | the church small and white beyond lawns, low red-tiled roofs beside it, lamps with two lanterns, hoop fences, blue and white pansies in winter                                                                                                        |
| [Rubber tree](https://commons.wikimedia.org/wiki/File:Rubber_Tree_in_Recoleta.jpg), [El Gomero](https://commons.wikimedia.org/wiki/File:El_Gomero,_Buenos_Aires.jpg), [1994](https://commons.wikimedia.org/wiki/File:Buenos_Aires,_varios_1994_09.jpg)                                    | CC BY 2.0, December 2006 and 2008; CC BY-SA 4.0    | one dome of leaves as big as a block of flats, down to head height; people under it are specks; brick slab behind                                                                                                                                     |
| [Under the tree](<https://commons.wikimedia.org/wiki/File:A_tree_near_Necropolis_(Recoleta).jpg>), [its trunk](https://commons.wikimedia.org/wiki/File:Buenos_Aires_-_Recoleta_-_panoramio.jpg)                                                                                           | CC BY 3.0, 2012; 2008                              | a trunk like a curtain of roots inside a railed stone ring, setts laid round it, a level bough on a post, the café's tables behind                                                                                                                    |
| [La Biela](https://commons.wikimedia.org/wiki/File:La_biela.JPG)                                                                                                                                                                                                                          | CC BY-SA 3.0, October 2006                         | the red telephone box with TELECOM on it, beside the lantern clock and in front of the café; pink paving, iron bollards, planters, green and white awnings, a yellow stop sign on a white post                                                        |
| [Junín](https://commons.wikimedia.org/wiki/File:Buenos_Aires_-_Recoleta_-_Jun%C3%ADn.jpg)                                                                                                                                                                                                 | public domain, 2006                                | the 60: black above, cream below, a red and yellow flash, white number board; large pale paving slabs; brick planters                                                                                                                                 |
| [Late afternoon](https://commons.wikimedia.org/wiki/File:Recoleta_Late_Afternoon.jpg), [the palms](https://commons.wikimedia.org/wiki/File:Buenos_Aires_-_Recoleta_-_Plaza_Intendente_Alvear.jpg), [the fair](https://commons.wikimedia.org/wiki/File:Buenos_Aires-Recoleta-P2090049.JPG) | CC BY 2.0, 2007; public domain, 2006; CC BY-SA 3.0 | a stepped white tower, ochre palaces with mansards, date palms; picture stands with white tops along a hoop fence                                                                                                                                     |

What was wrong, in the same order:

1. The rubber tree was a bush off the right edge, not in the arrival view.
2. The square was one paved strip. The real one is lawns with hooped edges.
3. The skyline was a comb of equal towers with dotted windows.
4. The gate had round arches and brown letters.
5. The telephone box does belong (October 2006), but at the café corner beside
   the clock, not by the house. The café had no building.
6. The church stood in line with the wall; it is set back.
7. The 60 lacked its white number board and the black and red lines along its side
   ([December 2006](https://commons.wikimedia.org/wiki/File:Buenos_Aires_-_Colectivo_60_-_20061207a.jpg),
   CC BY-SA 3.0).

### After the rebuild

- The house: hall, library and bar stand in a row with the doorways on one line;
  the partitions are cut open at the doorways, so the line shows from above. The
  library has its second storey of books, gallery and spiral stair, the chimney
  breast to the cornice with Fogg's route where a mirror would hang, the window on
  the cemetery, and the hearth group, desk and cabinets each in their place. The
  bar has the glazed arch, marble counter and five tables.
- The square is at true scale (docs/OUTDOOR.md, "Scale"; one metre is 1.77
  units). Heights were taken from the photographs against the people in them:

  | Thing        | From the photographs         | In the set                          |
  | ------------ | ---------------------------- | ----------------------------------- |
  | Portico      | columns 7 m, 16 m wide       | columns 12 units, 28 wide (full)    |
  | Pilar church | tower about 27 m             | 30 units (62 %)                     |
  | Rubber tree  | 35 m across, about 20 m high | 62 units across, 35 high (full)     |
  | House fronts | storeys 3 to 3.8 m           | storeys 5 to 6.2, ground 6.6 to 6.8 |

  Positions, `scale` factors and the mounds of the lawns are named at the top of
  `buenos-street.ts`; `TREE_SCALE` and `SPREAD` are in `buenos-street-parts.ts`.

- One walks about 112 by 40 units: pale slabs, open lawns that rise and fall, the
  oval lawn and the cobbles before the gate, the fair, the paving under the tree,
  the café's terrace. Junín comes in on the left with flats, the cemetery wall,
  bare planes, taxis and the 60; Quintana runs off on the right beside the café.
  Each is some sixty units deep and closed by a pale block in the haze.
- The roof of leaves is lifted out of the frame when the camera itself comes in
  under its back edge, and lamps, stalls and the kiosk are left out once he is
  well past them, or they would stand between him and the camera.
- Trees in July: planes and ashes are bare, their leaves brown on the ground. The
  city's pages put the jacaranda's flowers in November
  (https://buenosaires.gob.ar/noticias/comenzaron-florecer-los-jacarandas-en-las-calles-y-los-parques-portenos),
  so there is no purple.
- The red pillar box is of the kind in front of
  [El Federal](https://commons.wikimedia.org/wiki/File:Bar_El_Federal.jpg); its
  place here is invented.

Arranged: Junín runs across the front of the gate in reality and only then between
houses; here it comes straight in, and Quintana leaves the square beside the church.

Invented here: the plan of the house (no floor plan of a private house was
found), its stair and bust, the arch over Aldana's bar, the café's name.
Not verified: whether the red telephone box still had a working telephone in
July 2006, and which trees round the square are bare in that month (bare ones are
in the August photographs).

Also opened: [Biblioteca Nacional de Maestros](https://commons.wikimedia.org/wiki/File:CABA_-_Biblioteca_Nacional_de_Maestros_01.JPG)
(CC BY-SA 4.0, 2015), Café Tortoni in
[2006](<https://commons.wikimedia.org/wiki/File:Buenos_Aires_-_Argentina_(9145721291).jpg>)
(CC BY-SA 2.0): round marble tables, walls hung with frames, opal lamps on the
bar. A [Télam report](https://www.ellitoral.com/informacion-general/telefonos-publicos-no-se-usan-atraccion-turistica-vendenmweb-coleccionistas_0_OCubddA9DO.html),
seen only as a search summary, places the red box at Ortiz and Quintana.

### Second round

The rubber tree has a braided root curtain and five crooked, forking boughs with props; the 60
stops, waits and leaves; taxis stand at the rank; the plane trees are bare, as in July. Invented
or arranged: the dog walker, the strollers, the flower stand's place beside the gate and the
background traffic.
