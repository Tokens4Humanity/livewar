"""Editorial context for the dated maps in legacy.py and territory.py.

Each place locates a feature worth following, not necessarily a target or a
claim of control. Keys are theater + date so inserting new sheets can't shift
old captions. Town anchors live together in data/historical/places.json.
"""

NOTES = {}


def area(war, theater, inset, *rows):
    for dates, place, role in rows:
        for day in dates.split():
            key = (war, theater, day)
            assert key not in NOTES, key
            NOTES[key] = dict(place=place, role=role, inset=inset)


area('ww1', 'south', 'balkans',
     ('1914-07-28', 'Belgrade', 'Serbian capital'))
area('ww1', 'west', 'belgium14',
     ('1914-08-23', 'Mons', 'Canal crossings'),
     ('1914-11-22 1915-01-01', 'Ypres', 'Western Front'),
     ('1918-11-11', 'Mons', 'Armistice line'))
area('ww1', 'west', 'france14',
     ('1914-08-30', 'Amiens', 'Rail junction'),
     ('1914-09-05 1914-09-12', 'Paris', 'French capital'),
     ('1916-07-01', 'Albert', 'Somme front'),
     ('1917-04-05', 'Saint-Quentin', 'Hindenburg Line'),
     ('1918-03-20 1918-04-04', 'Amiens', 'Rail junction'),
     ('1918-04-29', 'Hazebrouck', 'Rail junction'),
     ('1918-06-11 1918-07-18 1918-08-06', 'Château-Thierry', 'Marne crossing'),
     ('1918-09-25', 'Cambrai', 'Rail junction'))
area('ww1', 'east', 'east14',
     ('1914-09-26', 'Przemyśl', 'Fortress city'),
     ('1915-05-01', 'Gorlice', 'Galician front'),
     ('1915-08-15', 'Warsaw', 'Vistula crossings'),
     ('1915-09-30', 'Vilna', 'Rail junction'),
     ('1916-06-04 1916-09-20', 'Lutsk', 'Styr crossing'),
     ('1917-12-15', 'Brest-Litovsk', 'Armistice talks'))
area('ww1', 'south', 'italy14',
     ('1917-10-24', 'Caporetto', 'Isonzo valley'),
     ('1917-11-04', 'Udine', 'Former Italian HQ'),
     ('1917-11-12', 'Venice', 'Adriatic port'),
     ('1918-10-24 1918-11-04', 'Vittorio Veneto', 'Road junction'))
area('ww1', 'middle', 'levant',
     ('1917-10-31', 'Beersheba', 'Water supply'),
     ('1917-12-30', 'Jerusalem', 'Judean hills'),
     ('1918-09-19', 'Nablus', 'Road junction'),
     ('1918-09-25', 'Haifa', 'Mediterranean port'))

area('ww2', 'west', 'belgium38',
     ('1940-05-10 1940-05-16', 'Brussels', 'Belgian capital'),
     ('1944-12-15 1944-12-25', 'Dinant', 'Meuse crossing'))
area('ww2', 'west', 'france38',
     ('1940-05-21', 'Abbeville', 'Channel approach'),
     ('1940-06-04 1940-06-12 1944-08-25', 'Paris', 'French capital'),
     ('1940-06-25', 'Tours', 'Loire crossing'),
     ('1944-06-06', 'Bayeux', 'Behind the beaches'),
     ('1944-06-12 1944-06-30', 'Cherbourg', 'Deep-water port'),
     ('1944-07-24', 'Saint-Lô', 'Road junction'),
     ('1944-08-13', 'Falaise', 'Escape route'))
area('ww2', 'west', 'germany',
     ('1944-09-14', 'Trier', 'Moselle crossing'),
     ('1945-03-21 1945-03-28', 'Frankfurt', 'Main crossings'),
     ('1945-04-18', 'Magdeburg', 'Elbe crossing'))
area('ww2', 'east', 'poland',
     ('1939-09-01 1939-09-14 1944-12-31', 'Warsaw', 'Polish capital'))
area('ww2', 'east', 'east38',
     ('1941-06-22 1941-08-25 1944-04-30 1944-08-19', 'Minsk', 'Belorussian capital'),
     ('1941-12-05 1942-05-07', 'Moscow', 'Soviet capital'),
     ('1942-07-23', 'Voronezh', 'Don crossings'),
     ('1942-11-18', 'Stalingrad', 'Volga port'),
     ('1943-03-18', 'Kharkiv', 'Rail junction'),
     ('1943-07-04', 'Kursk', 'Rail junction'),
     ('1943-12-01', 'Kyiv', 'Dnipro crossing'))
area('ww2', 'east', 'germany',
     ('1945-03-30 1945-04-18', 'Berlin', 'German capital'))
area('ww2', 'med', 'africa',
     ('1940-09-16', 'Sidi Barrani', 'Coastal road'),
     ('1942-10-23', 'El Alamein', 'Route to Alexandria'),
     ('1943-04-22', 'Tunis', 'Mediterranean port'))
area('ww2', 'med', 'italy38',
     ('1943-09-25', 'Naples', 'Supply port'),
     ('1944-01-17', 'Cassino', 'Route to Rome'),
     ('1944-05-30', 'Rome', 'Italian capital'),
     ('1944-12-31', 'Bologna', 'Edge of the Po Valley'))
area('ww2', 'asia', 'asia',
     ('1944-04-18', 'Imphal', 'Supply base'),
     ('1944-12-31', 'Changsha', 'Rail junction'))
area('ww2', 'pacific', 'okinawa',
     ('1945-04-09 1945-05-10', 'Shuri', 'Defensive line'),
     ('1945-06-18', 'Itoman', 'Southern coast'))

area('vietnam', 'all', 'vietnam',
     ('1955-11-01', 'Quảng Trị', 'South of the DMZ'),
     ('1972-05-01 1972-09-16', 'Quảng Trị', 'Provincial capital'),
     ('1973-01-27 1975-04-24 1975-04-30', 'Saigon', 'South Vietnamese capital'),
     ('1975-03-11', 'Buôn Ma Thuột', 'Highlands crossroads'),
     ('1975-03-17', 'Pleiku', 'Central Highlands'),
     ('1975-03-26', 'Huế', 'Former imperial capital'),
     ('1975-03-29', 'Đà Nẵng', 'Port and airbase'),
     ('1975-04-02', 'Nha Trang', 'Coastal city'),
     ('1975-04-16', 'Phan Rang', 'Coastal airbase'),
     ('1975-04-21', 'Xuân Lộc', 'Eastern approach to Saigon'))
area('gulf', 'all', 'kuwait',
     ('1990-08-02 1990-08-04 1991-02-24 1991-02-25 1991-02-26 1991-02-27', 'Kuwait City', 'Kuwaiti capital'))
area('falklands', 'all', 'islands',
     ('1982-04-02 1982-06-12 1982-06-13 1982-06-14', 'Stanley / Puerto Argentino', 'Island capital'),
     ('1982-05-21', 'San Carlos', 'Landing site'),
     ('1982-05-29', 'Goose Green', 'Southern isthmus'),
     ('1982-05-31', 'Teal Inlet', 'Northern route'),
     ('1982-06-05', 'Fitzroy', 'Southern approach'))
area('venezuela', 'all', 'venezuela',
     ('2026-01-03', 'Caracas', 'Venezuelan capital'))

# The map extent is separate from the comparison clip. Each clip must be
# crossed by BOTH mapped fronts. The two test locations are on the same
# respective sides in both observations. A third, when given, identifies
# which connected area of movement to show.
PAIRS = {}


def pair(war, theater, key, name, start, end, bounds, titles, *,
         sides=None, change=None, cut=None, anchors=None, probe=None,
         area=False, place=None, region=None, towns='', rivers='',
         source=None, detail=None):
    a, b = [NOTES[war, theater, date[:10]] for date in (start, end)]
    focus = a if place == a['place'] else b
    assert not place or place == focus['place']
    item = dict(id=key, name=name, theater=theater, dates=[start, end],
                bounds=bounds, titles=titles, focus=focus, towns=towns.split('|') if towns else [])
    if sides:
        item['sides'] = sides
    if change:
        item['gain'], item['movement'] = change
    if region:
        item['region'] = region
    if source:
        item['source'] = source
    if detail:
        item['detail'] = detail
    PAIRS.setdefault(war, []).append((item, cut, anchors, probe, area, rivers.split('|')))


def west1(*args, **kwargs):
    pair('ww1', 'west', *args, sides=['Allies', 'German forces'], **kwargs)


def west2(*args, **kwargs):
    pair('ww2', 'west', *args, sides=['Allies', 'German forces'], **kwargs)


victory = ('National Army Museum', 'https://www.nam.ac.uk/explore/1918-victory')
eastern = ('US Holocaust Memorial Museum', 'https://encyclopedia.ushmm.org/content/en/article/the-soviet-union-and-the-eastern-front')
west1('marne', 'Marne', '1914-09-05', '1914-09-12', (1.59, 48.26, 5.63, 49.8),
      ('German forces advance east of Paris', 'Paris holds as German forces retreat'),
      change=(0, 'Allied advance'), cut=(2.81, 47.73, 6.09, 50.43),
      anchors=((4.32, 48.48), (4.61, 49.57)), probe='Château-Thierry',
      region=('Marne valley', 3.64, 48.945),
      towns='Reims|Soissons|Meaux|Verdun|Compiègne|Épernay|Sézanne|Troyes|Laon|Beauvais',
      rivers='Seine|Marne|Meuse|Oise|Aisne|Aube',
      source=('National Army Museum', 'https://www.nam.ac.uk/explore/1914-mons-christmas'),
      detail='The 5 September map stops east of Paris. The stripes end at the western limit shared by both fronts.')
west1('amiens', 'Amiens', '1918-03-20', '1918-04-04', (1.52, 49.36, 3.8, 50.227),
      ('Amiens links the British and French armies by rail', 'The Allies hold the rail junction at Amiens'),
      change=(1, 'German advance'), cut=(.7, 48.4, 4.7, 50.86),
      anchors=((1.98, 50.135), (3.43, 50.078)), probe='Péronne',
      region=('Somme', 2.67, 49.767), towns='Péronne|Laon|Abbeville|Saint-Quentin|Cambrai|Albert|Noyon|Beauvais|Compiègne',
      rivers='Somme|Oise|Aisne',
      source=('Australian War Memorial', 'https://www.awm.gov.au/visit/exhibitions/1918/battles/michael'),
      detail='The first map is from the day before Operation Michael. The stripes follow the main German advance across the Somme sector.')
pair('ww1', 'east', 'warsaw', 'Warsaw', '1915-05-01', '1915-08-15', (18.35, 50.85, 24.44, 53.57),
     ('Russian forces hold Warsaw on the Vistula', 'The Central Powers take Warsaw as Russia retreats east'),
     sides=['Russia', 'Central Powers'], change=(1, 'Central Powers advance'),
     cut=(17, 49.98, 26, 54.07), anchors=((23.97, 52.75), (18.96, 52.3)), probe='Warsaw',
     towns='Łódź|Lublin|Radom|Brest-Litovsk|Białystok|Grodno', rivers='Vistula|Bug|Narew',
     source=('Museum of Warsaw', 'https://muzeumwarszawy.pl/en/obiekt/album-bound-in-blue-linen-with-white-eagle-twenty-four-sheets-and-incisions-for-inserting-postcards/'))
pair('ww1', 'east', 'brusilov', 'Brusilov offensive', '1916-06-04', '1916-09-20', (23.54, 48.24, 27.07, 51.62),
     ('Russia opens its offensive east of Lutsk', 'The front moves west past Lutsk'),
     sides=['Russia', 'Central Powers'], change=(0, 'Russian advance'),
     cut=(22.6, 48.365, 28.5, 52.19), anchors=((26.46, 49.78), (24.07, 50.45)), probe='Lutsk',
     towns='Lemberg|Równe|Tarnopol|Czernowitz', rivers='Styr|Dniester|Prut',
     source=('National Army Museum', 'https://ww1.nam.ac.uk/timeline/brusilov-offensive-begins/'))
pair('ww1', 'south', 'caporetto', 'Caporetto', '1917-10-24', '1917-11-04', (12.27, 45.52, 14.15, 46.49),
     ('The Central Powers break through at Caporetto', 'Italy retreats past Udine to the Tagliamento'),
     sides=['Italy', 'Central Powers'], change=(1, 'Central Powers advance'),
     cut=(11.82, 45.785, 14.65, 46.55), anchors=((12.74, 46.09), (13.94, 46.03)), probe='Udine',
     towns='Caporetto|Gorizia|Pordenone|Trieste|Treviso|Vittorio Veneto', rivers='Isonzo|Tagliamento|Piave',
     source=('HISTORY', 'https://www.history.com/this-day-in-history/october-24/battle-of-caporetto'),
     detail='Only the common stretch inland from the coast is compared.')
west1('lys', 'Lys', '1918-04-04', '1918-04-29', (2.05, 50.34, 3.4, 51.01),
      ('The line runs west of Lille', 'German forces approach the railway at Hazebrouck'),
      change=(1, 'German advance'), cut=(1.74, 50.22, 3.85, 51.04),
      anchors=((2.28, 50.58), (3.18, 50.82)), probe=(2.72, 50.67),
      towns='Ypres|Lille|Béthune|Armentières|Calais', region=('Flanders', 2.57, 50.91), rivers='Lys|Scheldt', source=victory)
west1('aisne', 'Aisne', '1918-04-29', '1918-06-11', (2.26, 48.77, 4.65, 49.78),
      ('Allied forces hold the approaches to the Marne', 'German forces reach the Marne at Château-Thierry'),
      change=(1, 'German advance'), cut=(2.48, 48.19, 5.11, 50.17),
      anchors=((3.07, 48.85), (3.85, 49.65)), probe=(3.45, 49.23),
      towns='Soissons|Reims|Meaux|Épernay|Compiègne|Paris|Laon', rivers='Marne|Oise|Aisne', source=victory)
west1('second-marne', 'Second Marne', '1918-07-18', '1918-08-06', (2.76, 48.78, 4.42, 49.65),
      ('The Allies counterattack along the Marne', 'German forces withdraw north from Château-Thierry'),
      change=(0, 'Allied advance'), cut=(2.47, 48.33, 5.12, 50.43),
      anchors=((3.87, 48.91), (3.54, 49.57)), probe=(3.46, 49.25),
      towns='Soissons|Reims|Meaux|Épernay|Laon|Compiègne', rivers='Marne|Oise|Aisne', source=victory)
west1('hundred-days', 'Hundred Days', '1918-08-06', '1918-09-25', (1.85, 49.41, 3.87, 50.48),
      ('The German front still threatens Amiens', 'The Allies push the front back toward Cambrai'),
      change=(0, 'Allied advance'), cut=(1.22, 48.82, 4.58, 50.47),
      anchors=((2.08, 49.75), (3.58, 49.99)), probe='Péronne',
      towns='Amiens|Péronne|Albert|Saint-Quentin|Noyon|Arras|Laon', rivers='Somme|Oise|Aisne', source=victory)
west1('armistice', 'Armistice', '1918-09-25', '1918-11-11', (2.24, 49.15, 5.5, 50.99),
      ('The Allies approach the Hindenburg Line', 'The guns fall silent as the Allies reach Mons'),
      change=(0, 'Allied advance'), cut=(1.35, 48.48, 6.22, 51.12),
      anchors=((2.54, 49.62), (4.94, 50.39)), probe='Cambrai',
      towns='Lille|Cambrai|Brussels|Namur|Reims|Ypres|Valenciennes|Charleroi', rivers='Somme|Scheldt|Meuse', source=victory)


pair('ww1', 'middle', 'megiddo', 'Megiddo', '1918-09-19', '1918-09-25', (34.55, 31.72, 36.1, 33.13),
     ('The Allies attack across the coastal plain', 'The Allies take Haifa and advance beyond Nazareth'),
     sides=['Allies', 'Ottoman forces'], change=(0, 'Allied advance'),
     cut=(35.014, 31.37, 35.587, 33.56), anchors=((35.18, 31.93), (35.37, 33.01)), probe='Nazareth',
     towns='Nablus|Jerusalem|Nazareth|Jaffa|Acre', region=('Jordan valley', 35.59, 32.27), rivers='Jordan',
     source=('National Army Museum', 'https://www.nam.ac.uk/explore/battle-megiddo'),
     detail='Both fronts cover the inland sector. The stripes stop short of the coast.')

west2('paris', 'Paris', '1940-06-04', '1940-06-12', (-.03, 48.28, 5.24, 50.55),
      ('The Allies defend the approaches to Paris', 'German forces close in on Paris, two days before its fall'),
      change=(1, 'German advance'), cut=(-.86, 47.6, 5.89, 51.25),
      anchors=((3.8, 48.57), (3.66, 50.26)), probe='Beauvais',
      region=('Picardy', 1.98, 49.51), towns='Rouen|Amiens|Reims|Compiègne|Évreux|Laon|Abbeville|Le Havre|Meaux',
      rivers='Seine|Somme|Marne|Oise|Aisne|Eure',
      source=('US Holocaust Memorial Museum', 'https://encyclopedia.ushmm.org/content/en/article/france'),
      detail='The comparison ends on 12 June. German troops entered Paris on 14 June 1940.')
west2('normandy', 'Normandy', '1944-06-12', '1944-06-30', (-2.27, 48.86, .34, 49.87),
      ('The Allies need Cherbourg to bring in supplies', 'The Allies capture Cherbourg’s damaged port'),
      change=(0, 'Allied advance'), cut=(-2.84, 48.25, .84, 50.42),
      anchors=((-1.02, 49.33), (-.75, 48.987)), probe='Cherbourg',
      region=('Cotentin', -1.57, 49.427), towns='Caen|Bayeux|Carentan|Saint-Lô|Coutances|Le Havre|Falaise',
      rivers='Orne|Vire|Dives|Seine',
      source=('National WWII Museum', 'https://www.nationalww2museum.org/war/articles/assault-on-fortress-cherbourg-june-1944'),
      detail='The coast closes the two mapped fronts on the Cotentin Peninsula. The port needed repairs before it could receive supplies.')
west2('belgium', 'Belgium', '1940-05-10', '1940-05-16', (3.53, 49.61, 6.99, 51.43),
      ('Germany invades Belgium from the east', 'German forces cross the Meuse and approach Brussels'),
      change=(1, 'German advance'), cut=(2.84, 49.65, 7.72, 51.215),
      anchors=((3.75, 50.62), (6.6, 50.44)), probe='Liège',
      towns='Namur|Antwerp|Liège|Dinant|Mons|Sedan|Luxembourg|Charleroi|Cologne', rivers='Meuse|Scheldt|Rhine',
      source=('National Army Museum', 'https://www.nam.ac.uk/explore/defeat-west'))
pair('ww2', 'east', 'barbarossa', 'Barbarossa', '1941-06-22', '1941-08-25', (20.37, 50.92, 33.23, 55.8),
     ('Germany invades the Soviet Union', 'Axis forces sweep past Minsk toward Smolensk'),
     sides=['Soviet forces', 'Axis'], change=(1, 'Axis advance'), cut=(16.64, 49.88, 37.08, 55.5),
     anchors=((32.34, 53.55), (21.09, 52.56)), probe='Minsk',
     towns='Warsaw|Smolensk|Brest|Orsha|Grodno|Vitebsk|Białystok|Gomel|Pinsk|Bobruisk|Mogilev',
     rivers='Dnieper|Daugava|Neman|Bug|Pripyat', source=eastern)
pair('ww2', 'east', 'moscow', 'Moscow', '1941-12-05', '1942-05-07', (32.06, 53.53, 39.17, 57.27),
     ('German troops reach the approaches to Moscow', 'The Soviet winter offensive pushes the line west'),
     sides=['Soviet forces', 'Axis'], change=(0, 'Soviet advance'), cut=(29.45, 53.1, 42, 57.88),
     anchors=((38.54, 55.67), (32.52, 54.83)), probe='Kaluga',
     towns='Tula|Rzhev|Kaluga|Smolensk|Bryansk', rivers='Volga|Oka|Moskva|Dnieper', source=eastern)
pair('ww2', 'east', 'stalingrad', 'Stalingrad', '1942-11-18', '1943-03-18', (34.3, 46.74, 46.15, 51.13),
     ('The Axis front reaches the Volga at Stalingrad', 'The Red Army pushes the front back to the Donbas'),
     sides=['Soviet forces', 'Axis'], change=(0, 'Soviet advance'), cut=(32.8, 47.29, 48.28, 51.48),
     anchors=((45.28, 49.13), (35.55, 48.75)), probe=(42, 48.72), place='Stalingrad',
     towns='Kharkiv|Rostov|Stalino|Voronezh', region=('Don basin', 40.64, 48.25), rivers='Volga|Don|Donets', source=eastern,
     detail='Stalingrad was contested on the first date. The diagram does not distinguish individual districts or isolated forces.')
pair('ww2', 'east', 'kursk', 'Kursk', '1943-07-04', '1943-12-01', (27.83, 49.64, 38.25, 53.89),
     ('The German front wraps around Kursk', 'Soviet forces drive west and retake Kyiv'),
     sides=['Soviet forces', 'Axis'], change=(0, 'Soviet advance'), cut=(25, 50.3, 40.74, 53.26),
     anchors=((37.64, 51.64), (28.6, 52.73)), probe=(33.06, 51.43),
     towns='Kursk|Gomel|Chernihiv|Kharkiv|Bryansk', rivers='Dnieper|Desna|Seym', source=eastern)
pair('ww2', 'east', 'bagration', 'Bagration', '1944-04-30', '1944-08-19', (19.8, 51.07, 32.85, 56.19),
     ('German forces hold Minsk behind the front', 'Soviet forces retake Minsk and reach the Vistula'),
     sides=['Soviet forces', 'Axis'], change=(0, 'Soviet advance'), cut=(17.42, 50.44, 35.75, 56.78),
     anchors=((31.92, 53.63), (20.73, 53.16)), probe='Minsk',
     towns='Warsaw|Brest|Smolensk|Orsha|Grodno|Gomel|Pinsk|Vitebsk|Mogilev|Bobruisk', rivers='Vistula|Neman|Bug|Dnieper|Pripyat',
     source=('US Holocaust Memorial Museum', 'https://encyclopedia.ushmm.org/content/en/article/minsk'))
west2('saint-lo', 'Saint-Lô', '1944-06-30', '1944-07-24', (-1.94, 48.73, .21, 49.54),
      ('The Allies face the Normandy hedgerows', 'The Allies take Saint-Lô and push south of Caen'),
      change=(0, 'Allied advance'), cut=(-2.52, 48.16, .94, 50.45),
      anchors=((-1.52, 49.45), (-.82, 48.886)), probe='Saint-Lô',
      towns='Caen|Bayeux|Carentan|Coutances|Vire|Falaise|Avranches', rivers='Orne|Vire|Seine',
      source=('American Battle Monuments Commission', 'https://www.abmc.gov/history/discover-the-history-of-brittany-american-cemetery/'))
west2('ardennes', 'Ardennes', '1944-12-15', '1944-12-25', (4.38, 49.52, 6.93, 50.93),
      ('The Allies hold the line east of the Ardennes', 'The German advance stops short of the Meuse'),
      change=(1, 'German advance'), cut=(3.47, 49.05, 7.92, 51.65),
      anchors=((4.65, 49.99), (6.61, 50.3)), probe=(5.41, 50.23),
      region=('Ardennes', 5.72, 50.14), towns='Liège|Luxembourg|Malmedy|Namur|Trier|Arlon|Marche|Saint-Vith|Neufchâteau',
      rivers='Meuse|Ourthe|Moselle',
      source=('National WWII Museum', 'https://www.nationalww2museum.org/war/topics/battle-bulge'),
      detail='The outer front omits pockets of resistance, including the American defense of Bastogne.')
west2('rhine', 'Rhine', '1945-03-21', '1945-03-28', (6.22, 49.29, 9.91, 51.13),
      ('The Allies hold a bridgehead at Remagen', 'The Allies push east across the Rhine'),
      change=(0, 'Allied advance'), cut=(4.61, 49.11, 11.41, 51.57),
      anchors=((6.69, 50.19), (9.47, 50.71)), probe=(8.21, 50.27),
      towns='Remagen|Cologne|Koblenz|Worms|Mainz|Bonn|Oppenheim|Würzburg|Trier', rivers='Rhine|Main|Moselle',
      source=('National Army Museum', 'https://www.nam.ac.uk/explore/march-1945'))
pair('ww2', 'east', 'vistula', 'Vistula–Oder', '1944-12-31', '1945-03-30', (12.36, 50.38, 23.27, 54.07),
     ('The Red Army holds the eastern bank at Warsaw', 'Soviet forces cross Poland and approach Berlin'),
     sides=['Soviet forces', 'Axis'], change=(0, 'Soviet advance'), cut=(11.2, 50.64, 25.89, 53.66),
     anchors=((22.62, 52.6), (13.47, 51.66)), probe='Poznań',
     towns='Warsaw|Breslau|Poznań|Łódź|Cottbus|Białystok|Lublin|Leipzig|Kraków',
     rivers='Oder|Vistula|Warta|Bug', source=eastern)
pair('ww2', 'pacific', 'okinawa', 'Okinawa', '1945-05-10', '1945-06-18', (127.58, 26.048, 127.85, 26.282),
     ('US forces approach the defenses at Shuri', 'Japanese forces fall back to the southern tip'),
     sides=['US forces', 'Japan'], change=(0, 'US advance'), cut=(127.683, 26.01, 127.741, 26.4),
     anchors=((127.714, 26.26), (127.712, 26.097)), probe='Shuri', place='Shuri',
     towns='Naha|Itoman', source=('National WWII Museum', 'https://www.nationalww2museum.org/war/articles/operation-iceberg-battle-okinawa'),
     detail='The two mapped lines stop at different longitudes. Stripes cover the overlapping part of the island only.')


pair('vietnam', 'all', 'quang-tri', 'Quảng Trị', '1972-05-01', '1972-09-16', (106.942, 16.52, 107.409, 16.91),
     ('North Vietnamese forces take Quảng Trị', 'South Vietnamese forces retake the provincial capital'),
     sides=['South Vietnam', 'North Vietnam'], change=(0, 'Southern advance'),
     cut=(107.071, 16.31, 107.275, 17.12), anchors=((107.165, 16.56), (107.142, 16.847)), probe='Quảng Trị',
     towns='Đông Hà|Huế|Khe Sanh', detail='The two maps show the same sector months apart. There is no continuous front record between them.')


def vietnam(key, title, days, bounds, captions, towns):
    pair('vietnam', 'all', key, title, *['1975-'+d for d in days], bounds, captions,
         change=(1, 'Newly mapped area'), area=True, towns=towns,
         detail='Stripes show additional ground marked as held by North Vietnamese or NLF forces. Blank ground on the first map has no assigned side.')


vietnam('pleiku', 'Pleiku', ('03-11', '03-17'), (107.36, 12.21, 109.63, 14.67),
        ('The offensive opens in the Central Highlands', 'North Vietnamese forces enter Pleiku and Kon Tum'),
        'Kon Tum|Buôn Ma Thuột|Quy Nhơn|Tuy Hòa|Nha Trang')
vietnam('hue', 'Huế', ('03-17', '03-26'), (106.79, 15.77, 108.66, 17.06),
        ('The front approaches Huế from the west', 'North Vietnamese forces take Huế'),
        'Quảng Trị|Đà Nẵng|Hội An|Đông Hà|Khe Sanh')
vietnam('da-nang', 'Đà Nẵng', ('03-26', '03-29'), (107.33, 14.76, 109.44, 16.69),
        ('After Huế, South Vietnamese forces fall back on Đà Nẵng', 'The port of Đà Nẵng falls'),
        'Huế|Hội An|Tam Kỳ|Quảng Ngãi|Quy Nhơn|Kon Tum')
vietnam('nha-trang', 'Nha Trang', ('03-29', '04-02'), (107.65, 11.61, 110.02, 14.98),
        ('The fighting moves south along the coast', 'The advance reaches Nha Trang'),
        'Quy Nhơn|Tuy Hòa|Cam Ranh|Pleiku|Kon Tum|Đà Lạt|Buôn Ma Thuột|Phan Rang')
vietnam('phan-rang', 'Phan Rang', ('04-02', '04-16'), (107.1, 10.96, 109.89, 12.69),
        ('Phan Rang stands between the advance and Saigon', 'North Vietnamese forces take Phan Rang'),
        'Nha Trang|Cam Ranh|Đà Lạt|Phan Thiết|Buôn Ma Thuột|Xuân Lộc')
vietnam('xuan-loc', 'Xuân Lộc', ('04-16', '04-21'), (106.04, 10.36, 108.81, 11.97),
        ('South Vietnamese forces defend Xuân Lộc', 'Xuân Lộc falls, opening the eastern route to Saigon'),
        'Saigon|Vũng Tàu|Phan Thiết|Biên Hòa|Tây Ninh|Phước Long')

pair('gulf', 'all', 'kuwait', 'Kuwait City', '1991-02-24', '1991-02-27', (46.34, 28.27, 49.03, 30.27),
     ('Coalition forces enter southern Kuwait', 'Iraqi forces withdraw and Kuwait declares liberation'),
     sides=['Kuwait and coalition', 'Iraq'], change=(0, 'Coalition advance'), area=True,
     towns='Jahra|Al Ahmadi|Wafra|Khafji|Safwan|Bubiyan|Basra')
pair('gulf', 'all', 'invasion', 'Invasion', '1990-08-02', '1990-08-04', (46.34, 28.27, 49.03, 30.27),
     ('Iraqi troops cross into Kuwait from the north', 'Iraq consolidates its occupation of Kuwait'),
     sides=['Kuwait', 'Iraq'], change=(1, 'Iraqi advance'), area=True,
     towns='Jahra|Al Ahmadi|Wafra|Khafji|Safwan|Bubiyan|Basra')

island_towns = 'Goose Green|San Carlos|Teal Inlet|Stanley / Puerto Argentino|Darwin|Fitzroy|Bluff Cove|Port Howard'
for key, name, dates, bounds, captions in [
        ('goose-green', 'Goose Green', ('05-21', '05-29'), (-59.58, -51.99, -58.47, -51.36),
         ('British forces land at San Carlos', 'Argentine troops surrender at Goose Green')),
        ('teal-inlet', 'Teal Inlet', ('05-29', '05-31'), (-59.47, -51.97, -57.92, -51.27),
         ('British troops hold the isthmus at Goose Green', 'The northern advance passes Teal Inlet')),
        ('fitzroy', 'Fitzroy', ('05-31', '06-05'), (-59.29, -52.1, -57.62, -51.31),
         ('The northern route leads toward the capital', 'British forces reach Fitzroy from the south')),
        ('stanley', 'Stanley', ('06-05', '06-13'), (-58.91, -52.02, -57.55, -51.34),
         ('British forces approach the capital from two directions', 'Fighting reaches the heights above Stanley'))]:
    pair('falklands', 'all', key, name, *['1982-'+d for d in dates], bounds, captions,
         sides=['United Kingdom', 'Argentina'], change=(0, 'British advance'), area=True,
         towns=island_towns, detail='The shaded routes reconstruct broad campaign phases on East Falkland / Isla Soledad.')

pair('venezuela', 'all', 'caracas', 'Caracas', '2026-01-03T03:46:00Z', '2026-01-03T08:29:00Z',
     (-67.75, 10.01, -66.06, 11.16),
     ('The US authorizes the operation in Venezuela', 'US forces report leaving with Maduro and Flores'),
     towns='La Guaira|Maracay|Los Teques|Charallave|Catia La Mar', region=('Caribbean Sea', -66.49, 10.94),
     source=('US briefing', 'https://www.govinfo.gov/content/pkg/DCPD-202600003/html/DCPD-202600003.htm'),
     detail='Both times are UTC on 3 January 2026. The movement paths are illustrative. No territorial front is documented.')

area('korea', 'central', 'korea',
     ('1950-06-25', 'Seoul', 'South Korean capital'),
     ('1951-07-10 1951-10-31', 'Yanggu', 'Eastern hills'))
area('korea', 'south', 'korea',
     ('1950-09-15 1950-09-22', 'Taegu', 'Northern perimeter'))
pair('korea', 'south', 'taegu', 'Taegu', '1950-09-15', '1950-09-22', (128.26, 35.77, 129.36, 36.46),
     ('The perimeter holds just north of Taegu', 'UN troops push north of the perimeter'),
     sides=['South Korea and UN', 'North Korea'], change=(0, 'UN advance'),
     cut=(128.49, 35.71, 129.09, 36.51), anchors=((128.64, 35.84), (128.69, 36.40)),
     probe=(128.81, 36.2), towns='Waegwan|Yongchon|Kyongju|Uisong|Pohang',
     rivers='Nakdong', detail='The comparison covers the northern edge of the Pusan perimeter. The source maps evening positions on both dates.')
pair('korea', 'central', 'yanggu', 'Yanggu', '1951-07-10', '1951-10-31', (127.40, 38.01, 128.33, 38.48),
     ('Talks begin with the front close to Yanggu', 'The UN line moves north in the eastern hills'),
     sides=['South Korea and UN', 'China and North Korea'], change=(0, 'UN advance'),
     cut=(127.55, 37.98, 128.15, 38.52), anchors=((127.87, 38.08), (127.87, 38.44)),
     probe=(127.91, 38.26), towns='Inje|Kumhwa', rivers='Bukhan',
     detail='Both positions come from the same US Army map. The two dates bracket several months of fighting.')

area('angola', 'all', 'angola', ('1975-11-23', 'Luanda', 'Capital held by the MPLA'))
area('angola', 'central', 'angola', ('1993-03-07 1994-11-06', 'Huambo', 'Central highlands'))
pair('angola', 'central', 'huambo', 'Huambo', '1993-03-07', '1994-11-06',
     (15.63, -12.86, 15.858, -12.682),
     ('UNITA holds Huambo after the government withdraws', 'Government troops regain Huambo'),
     sides=['Government', 'UNITA'], change=(0, 'Government control'), area=True,
     source=('DLR · World Settlement Footprint Evolution', 'https://geoservice.dlr.de/web/datasets/wsf_evo'),
     detail='Stripes show the city that changed hands. The UN reports describe control at city level. The same 1992 settlement outline is used on both dates.')

area('bosnia', 'west', 'bosnia', ('1995-09-07 1995-10-20', 'Jajce', 'Vrbas valley'))
pair('bosnia', 'west', 'jajce', 'Jajce', '1995-09-07', '1995-10-20', (16.71, 43.94, 17.68, 44.65),
     ('The front lies south of Jajce', 'The front moves north past Mrkonjić Grad'),
     sides=['Croatian forces and HVO', 'Bosnian Serb forces'], change=(0, 'Advance north'),
     cut=(16.94, 43.89, 17.36, 44.75), anchors=((17.16, 43.97), (17.08, 44.66)),
     probe='Jajce', towns='Mrkonjić Grad|Šipovo|Donji Vakuf|Bugojno|Ključ', rivers='Vrbas',
     source=('Library of Congress · Map 51', 'https://www.loc.gov/resource/g6841sm.gct00210/?sp=50&st=image'),
     detail='The Croatian Army and the Croatian Defence Council (HVO) advanced in this sector. The later line records the position after the ceasefire.')

area('spain', 'all', 'spain',
     ('1937-03-31', 'Bilbao', 'Basque port'),
     ('1937-10-31', 'Gijón', 'Northern port'))
spain_sheet = ('Spain: A Country Study · Figure 4', 'https://archive.org/details/spaincountrystud00sols_0/page/n79')
pair('spain', 'all', 'north', 'The north', '1937-03-31', '1937-10-31', (-7.2, 41.9, -1.6, 44.0),
     ('The Republic holds a strip along the northern coast', 'The whole northern coast is under Nationalist control'),
     sides=['Republic', 'Nationalists'], change=(1, 'Nationalist advance'), area=True,
     towns='Santander|Bilbao|Oviedo|Burgos|San Sebastián', source=spain_sheet,
     detail='The maps are dated March 1937 and October 1937. The stripes show the change between them, with no dates for the steps in between. Oviedo was already in Nationalist hands in March, at the end of a narrow corridor.')
