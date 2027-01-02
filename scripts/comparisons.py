"""Compile the historical comparison overlays. Run from the repository root.

The main territory files stay authoritative. Never difference the original
buffers: their width is a drawing choice, and can change between sheets.
A comparison either splits a common piece of land with two dated fronts,
compares classified polygons, or (Caracas) compares events alone.
"""
from datetime import datetime
import json
from pathlib import Path
import shapely as sh
from shapely.geometry import LineString, Point, box, shape
from shapely.ops import nearest_points, split
from geography import load
from replay_notes import NOTES, PAIRS

OUT = Path('data/historical/replay')
PLACES = json.loads(Path('data/historical/places.json').read_text())
REGIONS = {
    'ww1': (-4, 29, 42, 59), 'ww2': (-5, 24, 50, 61),
    'vietnam': (104, 7, 111, 24), 'okinawa': (127, 25, 129, 27),
    'korea': (123, 33, 132, 44), 'bosnia': (15, 42, 20, 46),
    'spain': (-10, 35, 5, 44)
}


def parts(geom, kind='Polygon'):
    for g in sh.get_parts(geom):
        if g.is_empty:
            continue
        if g.geom_type == kind:
            yield g
        elif hasattr(g, 'geoms'):
            yield from parts(g, kind)


def feature(g, tolerance, **props):
    if g.geom_type in ('LineString', 'MultiLineString'):
        geom = sh.MultiLineString(list(parts(g, 'LineString')))
    else:
        geom = sh.union_all(list(parts(sh.make_valid(g))))
    geom = sh.set_precision(geom.simplify(tolerance), .0001)
    assert geom.is_valid and not geom.is_empty and geom.geom_type in (
        'Polygon', 'MultiPolygon', 'LineString', 'MultiLineString'), (geom.geom_type, props)
    return dict(type='Feature', geometry=json.loads(sh.to_geojson(geom)), properties=props)


def collection(features):
    return dict(type='FeatureCollection', features=features)


def side_shape(frame, side):
    return sh.union_all([shape(f['geometry']) for f in frame['features']
                         if f['properties']['side'] == side])


def partition(frame, mask, anchors):
    # The original lines are already clipped. Bridge only the small rounding
    # gap to the nearest Natural Earth shoreline or common observation edge.
    line = max(parts(side_shape(frame, -1), 'LineString'), key=lambda p: p.length)
    xy = list(line.coords)
    for i in [0, -1]:
        p = Point(xy[i])
        if not mask.contains(p):
            continue
        q = nearest_points(p, mask.boundary)[1]
        assert q.distance(p) < .026, ('Open end', frame['label'], xy[i], q.distance(p))
        xy[i] = (q.x + .02*(q.x-p.x), q.y + .02*(q.y-p.y))
    pieces = list(parts(split(mask, LineString(xy))))
    sides = [next((v for v in pieces if v.covers(Point(*pos))), None) for pos in anchors]
    assert all(sides) and sides[0] != sides[1], (frame['label'], anchors, [v.area for v in pieces[:4]])
    # A probe in the wrong part of the land would reverse the two colors.
    for i, g in enumerate(sides):
        original = side_shape(frame, i)
        overlap = original.intersection(g).area
        assert overlap > original.intersection(sides[1-i]).area, (frame['label'], i)
    return sides


def context(sides, cut, tol):
    # Faint backing helps orient the two sides beyond the narrow bands.
    # Feather the arbitrary observation limits, leaving the true shoreline
    # and the recorded front sharp. No outer edge is drawn as a boundary.
    x, y, X, Y = cut
    fill = []
    for step in range(6):
        w = (X-x)*.022*step
        h = (Y-y)*.022*step
        inner = box(x+w, y+h, X-w, Y-h)
        for side, g in enumerate(sides):
            sector = g.intersection(inner)
            if sector.area > tol*tol:
                fill.append(feature(sector, tol, side=side))
    return collection(fill)


def compare(war, item, frames, mask, cut, anchors, probe, area):
    gain = item['gain']
    w, s, e, n = item['bounds']
    tolerance = min(e-w, n-s) * .00053
    if area:
        assert all(not f['properties'].get('contextKm') for row in frames for f in row['features'])
        new = side_shape(frames[1], gain)
        if war == 'vietnam':
            # These charts only mark one side. A blank is NOT an opposing claim.
            delta = new.difference(side_shape(frames[0], gain))
            item['oneSided'] = True
        else:
            delta = new.intersection(side_shape(frames[0], 1-gain))
        window = box(w, s, e, n)
        main = max(parts(delta), key=lambda p: p.intersection(window).area)
        # Discard sub-pixel slivers from the rounded source polygons. Keep
        # nearby islands even when they are not attached to the main area.
        delta = sh.union_all([p for p in parts(delta) if p.area > main.area*.0005 and p.intersects(window)])
    else:
        core = max(parts(mask.intersection(box(*cut))), key=lambda g: g.area)
        first, last = [partition(f, core, anchors) for f in frames]
        delta = first[1-gain].intersection(last[gain])
        pin = Point(PLACES[war][probe] if isinstance(probe, str) else probe)
        delta = max(parts(delta), key=lambda p: p.area)
        assert delta.covers(pin), ('Check highlighted sector', item['id'], pin, delta.bounds)
        item['context'] = [context(g, cut, tolerance*2) for g in (first, last)]
        item['anchors'] = anchors
    assert delta.is_valid and delta.area > 0
    assert delta.intersection(box(w, s, e, n)).area / delta.area > .45, (item['id'], delta.bounds)
    result = feature(delta, tolerance)
    out = shape(result['geometry'])
    confidence = out.intersection(delta).area / out.union(delta).area
    assert confidence > .975, (item['id'], 'precision lost', confidence)
    if not area:
        for i, g in enumerate([first[1-gain], last[gain]]):
            assert out.intersection(g).area > out.area*.99, (item['id'], i)
    print(f"  {item['id']:<17} overlap {confidence:.3%}", flush=True)
    # A study limit is not a military line. Feather only where an open
    # comparison meets the edge of the common window. Keep every piece so
    # the union is still exactly the land between the observations.
    if not area:
        x, y, X, Y = cut
        dx, dy = min((X-x)*.14, (e-w)*.115), min((Y-y)*.14, (n-s)*.115)
        edge = out.boundary.intersection(box(*cut).boundary)
        if edge.length > .0005:
            cells = []
            remaining = out
            for i in range(1, 13):
                margin = i / 12
                inner = box(x+dx*margin, y+dy*margin, X-dx*margin, Y-dy*margin)
                rim = remaining.difference(inner)
                if rim.area > .000000001:
                    cells.append(feature(rim, 0, strength=round((i-.5)/12, 3)))
                remaining = remaining.intersection(inner)
            if remaining.area > .000000001:
                cells.append(feature(remaining, 0, strength=1))
            restored = sh.union_all([shape(f['geometry']) for f in cells])
            assert restored.symmetric_difference(out).area < .004*out.area, item['id']
            item['change'] = collection(cells)
            return
    result['properties']['strength'] = 1
    item['change'] = collection([result])


def millis(date):
    return int(datetime.fromisoformat(date.replace('Z', '+00:00')).timestamp()*1000)


def build(war, cases, land, rivers):
    frames = []
    if war != 'venezuela':
        raw = json.loads(Path(f'public/territory/{war}.json').read_text())
        frames = raw['snapshots']
    index = {(f.get('theater', 'all'), f['date'][:10]): f for f in frames}
    atlas = dict(notes={}, pairs=[])
    for (name, sector, date), note in NOTES.items():
        if name != war:
            continue
        assert note['place'] in PLACES[war], note
        ref = index.get((sector, date))
        assert ref or war == 'venezuela', (war, sector, date)
        atlas['notes'][sector+'/'+date] = note
    assert len(atlas['notes']) == max(1, len(frames))
    for template, cut, anchors, probe, area, streams in cases:
        item = template.copy()
        date_keys = item.pop('dates')
        rows = [index[item['theater'], d] for d in date_keys] if frames else []
        item['times'] = [millis(f['date']) for f in rows] if rows else [millis(d) for d in date_keys]
        assert item['times'][0] < item['times'][1]
        bounds = item['bounds']
        for town in item['towns']+[item['focus']['place']]:
            assert town in PLACES[war], (war, item['id'], town)
        assert box(*bounds).contains(Point(PLACES[war][item['focus']['place']])), item['id']
        if 'gain' in item:
            mask = land.get('okinawa' if item['id'] == 'okinawa' else war)
            compare(war, item, rows, mask, cut, anchors, probe, area)
        if streams != ['']:
            study = box(*bounds).buffer((bounds[2]-bounds[0])*.42)
            lines = sh.union_all(rivers[rivers.name_en.isin(streams)].geometry.values)
            paths = sh.MultiLineString(list(parts(lines.intersection(study), 'LineString')))
            if not paths.is_empty:
                item['water'] = collection([feature(paths, (bounds[2]-bounds[0])*.00048)])
        atlas['pairs'].append(item)
    path = OUT / (war+'.json')
    path.write_text(json.dumps(atlas, ensure_ascii=False, separators=(',', ':'))+'\n')
    print(war, len(frames), 'maps', len(cases), 'pairs', path.stat().st_size, 'bytes')


if __name__ == '__main__':
    import pandas
    OUT.mkdir(exist_ok=True, parents=True)
    full = load('10m_land')
    land = {k: sh.union_all(full.geometry.clip_by_rect(*b)) for k, b in REGIONS.items()}
    water = pandas.concat([load('10m_rivers_lake_centerlines'), load('10m_rivers_europe')])
    for key, comparisons in PAIRS.items():
        build(key, comparisons, land, water)
