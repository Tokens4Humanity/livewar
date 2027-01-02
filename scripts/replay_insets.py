"""Small independent locator outlines for the archive. See historical/NOTICE.md."""
import json
from pathlib import Path
import math
import shapely as sh
from shapely.geometry import box, Point, shape
from comparisons import parts, PLACES
from replay_notes import NOTES
from geography import load

HISTORY = Path('public/maps/historical')
outlines = {}


def locator(key, title, raw, *, borders=None, year=None):
    """Equirectangular inset with a local standard parallel, 128 x 88 units."""
    w, s, e, n = raw.bounds
    lng, lat = (w+e)/2, (s+n)/2
    aspect = math.cos(math.radians(lat))
    scale = min(116/((e-w)*aspect), 78/(n-s))

    def point(p):
        return f'{64+(p[0]-lng)*scale*aspect:.1f} {44-(p[1]-lat)*scale:.1f}'

    def trace(g):
        return 'M'+'L'.join(point(p) for p in g.coords)

    shape_data = ''.join(trace(g.exterior)+'Z' for g in parts(raw.simplify(.41/scale))
                         if g.area*scale*scale > .5)
    assert shape_data, key
    data = dict(title=title, path=shape_data, center=[lng, lat], scale=[scale*aspect, scale])
    if year:
        data['year'] = year
    if borders is not None:
        borders = borders.intersection(raw.envelope).simplify(.35/scale)
        data['lines'] = ''.join(trace(g) for g in parts(borders, 'LineString') if g.length*scale > 1)
    outlines[key] = data


def build():
    land = load('10m_land')
    countries = load('countries')

    def clip(rect):
        return sh.union_all(land.geometry.clip_by_rect(*rect))

    for year in (1914, 1938):
        tables = json.loads((HISTORY/f'world_{year}.geojson').read_text())
        borders = shape(json.loads((HISTORY/f'borders_{year}.geojson').read_text())['geometry'])

        def national(key, title, point):
            country = next(shape(f['geometry']) for f in tables['features']
                           if f['geometry'] and shape(f['geometry']).covers(Point(*point)))
            mainland = max(parts(country), key=lambda x: x.area)
            locator(key, title, mainland, year=year)

        def region(key, title, extent):
            locator(key, title, clip(extent), borders=borders, year=year)

        suffix = str(year)[2:]
        national('france'+suffix, 'France', [2.35, 48.86])
        national('italy'+suffix, 'Italy', [12.49, 41.9])
        region('belgium'+suffix, 'Belgium', (-.5, 47.1, 10.1, 53.1))
        if year == 1914:
            region('balkans', 'Balkans', (12, 38, 29, 48))
            region('east14', 'Eastern Europe', (12, 42, 37, 58))
            region('levant', 'Levant', (29, 28, 41, 37))
        else:
            national('germany', 'Germany', [13.4, 52.52])
            national('poland', 'Poland', [21, 52.2])
            region('east38', 'Eastern Europe', (13, 39, 53, 61))
            region('africa', 'North Africa', (-2, 20, 42, 43))
            region('asia', 'Asia', (70, 5, 132, 43))

    for name, title, code in [('vietnam', 'Vietnam', 'VNM'), ('venezuela', 'Venezuela', 'VEN'),
                              ('kuwait', 'Kuwait', 'KWT')]:
        country = countries[countries.ADM0_A3 == code].geometry.iloc[0]
        if code == 'VNM':
            country = max(parts(country), key=lambda p: p.area)
        locator(name, title, country)
    locator('okinawa', 'Okinawa', max(parts(clip((127.4, 25.9, 128.5, 27.1))), key=lambda p: p.area))
    locator('islands', 'Falklands / Malvinas', clip((-62.25, -53.1, -57.2, -50.6)))

    # Use one peninsula outline. Today's demarcation would misrepresent 1950.
    for key, title, codes in [('korea', 'Korea', ['PRK', 'KOR']),
                              ('angola', 'Angola', ['AGO']), ('bosnia', 'Bosnia', ['BIH'])]:
        outline = sh.union_all(countries[countries.ADM0_A3.isin(codes)].geometry.values)
        locator(key, title, outline)
        layer = dict(type='Feature', properties={'name': title},
                     geometry=json.loads(sh.to_geojson(sh.set_precision(outline.simplify(.003), .0001))))
        (HISTORY / (key+'.geojson')).write_text(json.dumps(layer, separators=(',', ':'))+'\n')

    # Today's outline without the Canaries, which the 1936-37 sheet does not show.
    spain = countries[countries.ADM0_A3 == 'ESP'].geometry.iloc[0]
    spain = sh.union_all([p for p in parts(spain) if box(-10, 35, 5, 44.5).contains(p)])
    locator('spain', 'Spain', spain)
    layer = dict(type='Feature', properties={'name': 'Spain'},
                 geometry=json.loads(sh.to_geojson(sh.set_precision(spain.simplify(.003), .0001))))
    (HISTORY / 'spain.geojson').write_text(json.dumps(layer, separators=(',', ':'))+'\n')

    for (war, _, _), note in NOTES.items():
        data = outlines[note['inset']]
        x, y = PLACES[war][note['place']]
        u, v = data['center']
        a, b = data['scale']
        assert abs((x-u)*a) < 64 and abs((y-v)*b) < 44, (war, note)
    target = HISTORY / 'locators.json'
    target.write_text(json.dumps(outlines, separators=(',', ':'))+'\n')
    print(len(outlines), 'locator maps', target.stat().st_size, 'bytes')


if __name__ == '__main__':
    build()
