"""Compile the first reviewed archive import. Run from the repository root.

The map coordinates are generalized readings of specific source sheets, not
positions inferred from event densities. See docs/ARCHIVE-IMPORT.md for dates.
"""
import hashlib
import json
from pathlib import Path
import subprocess

import rasterio
from rasterio.features import shapes
from rasterio.windows import from_bounds
import shapely as sh

from geography import load
from legacy import band, feature, insert, out, parts, series, terrain

KOREA = 'https://www.govinfo.gov/content/pkg/GOVPUB-D103-PURL-gpo64057/pdf/GOVPUB-D103-PURL-gpo64057.pdf#page='
BOSNIA = 'https://commons.wikimedia.org/wiki/File:Western_Bosnia,_September-October_1995.jpg'
ANGOLA = 'https://www.fordlibrarymuseum.gov/sites/default/files/pdf_documents/library/document/0358/035800369.pdf#page=18'
SPAIN = 'https://archive.org/details/spaincountrystud00sols_0/page/n79'
WSF = 'https://download.geoservice.dlr.de/WSF_EVO/files/WSFevolution_v1_14_-14/WSFevolution_v1_14_-14.tif'


def korea():
    land = sh.union_all(terrain.geometry.clip_by_rect(124, 33, 132, 44))

    # The opening reference is the pre-invasion partition. No later DMZ here.
    band('korea', 'central', '1950-06-25',
         'https://anzacportal.dva.gov.au/wars-and-missions/korean-war/strategic-map',
         'The division before the invasion', [(125.1, 38), (128.89, 38)], width=46,
         until='1950-06-26', labels=('South Korea', 'North Korea'), mask=land, legend='38th parallel')

    # US Army Corps of Engineers, Breaking the Cordon. Use the northern face
    # only. The western line turns around a different axis south of Waegwan.
    def taegu(day, title, path, until):
        band('korea', 'south', day, KOREA+'104', title, path, width=13, until=until,
             labels=('South Korea and UN', 'North Korea'), mask=land)

    taegu('1950-09-15', 'Pusan perimeter north of Taegu',
          [(128.47, 35.90), (128.52, 35.99), (128.55, 35.99), (128.62, 36.02), (128.68, 36.03),
           (128.79, 36.10), (128.82, 36.10), (128.90, 36.08), (128.96, 36.04), (129.03, 36.04),
           (129.07, 36.02), (129.11, 36.01), (129.14, 35.96)], '1950-09-16')
    taegu('1950-09-22', 'Breakout from the perimeter',
          [(128.44, 36.22), (128.49, 36.19), (128.54, 36.16), (128.55, 36.12), (128.57, 36.12),
           (128.60, 36.14), (128.67, 36.16), (128.67, 36.23), (128.71, 36.27), (128.67, 36.31),
           (128.70, 36.32), (128.72, 36.29), (128.81, 36.32), (128.88, 36.30), (128.97, 36.29),
           (129.01, 36.20), (129.06, 36.13), (129.13, 36.11)], '1950-09-23')

    # The Battle Lines, July and October 1951, east of Kumhwa.
    def east(day, title, path, until):
        band('korea', 'central', day, KOREA+'348', title, path, width=9, until=until,
             labels=('South Korea and UN', 'China and North Korea'), mask=land)

    east('1951-07-10', 'Eastern front as talks begin',
         [(127.52, 38.28), (127.60, 38.25), (127.70, 38.23), (127.75, 38.23), (127.78, 38.18),
          (127.86, 38.20), (127.91, 38.18), (127.97, 38.21), (128.04, 38.21), (128.09, 38.22),
          (128.13, 38.27), (128.19, 38.30)], '1951-07-11')
    east('1951-10-31', 'Eastern front after the autumn fighting',
         [(127.52, 38.31), (127.60, 38.36), (127.64, 38.37), (127.70, 38.35), (127.74, 38.30),
          (127.79, 38.29), (127.86, 38.30), (127.99, 38.29), (128.06, 38.29), (128.14, 38.34),
          (128.20, 38.38)], '1951-11-01')


def huambo():
    # DLR WSF Evolution v1. The last full year before the siege defines the
    # same built-up footprint in both snapshots. Exclude detached villages.
    tile = Path('work/geo') / WSF.split('/')[-1]
    if not tile.exists():
        subprocess.run(['curl', '-fsSL', '--retry', '3', WSF, '-o', str(tile)], check=True)
    if hashlib.sha256(tile.read_bytes()).hexdigest() != 'c6c3fc23f9b6840f0817ce3ef3cc61552d286256700323a7bd3cdb1c14a86b54':
        raise ValueError('The Huambo reference tile has changed')
    with rasterio.open(tile) as raster:
        window = from_bounds(15.62, -12.88, 15.86, -12.68, raster.transform).round_offsets().round_lengths()
        years = raster.read(1, window=window)
        mask = (years > 0) & (years <= 1992)
        areas = shapes(mask.astype('uint8'), mask=mask, transform=raster.window_transform(window))
        core = max((sh.geometry.shape(g) for g, _ in areas), key=lambda g: g.area)
        # Fill interior courtyards and smooth small pixel-scale notches.
        city = sh.Polygon(core.exterior).buffer(.00054).buffer(-.00054).simplify(.00036)
        assert city.covers(sh.Point(15.74, -12.78)) and city.area < .006
        return city


def angola():
    # Three broad zones from the November 1975 presidential briefing map.
    # Clip to the external outline including the Cabinda exclave.
    country = load('countries')
    country = country[country.ADM0_A3 == 'AGO'].geometry.iloc[0].simplify(.008)
    main = max(parts(country), key=lambda g: g.area)
    north = [(12.85, -8.67), (13.55, -8.60), (13.96, -8.76), (14.69, -8.91),
             (15.63, -9.02), (16.59, -9.04), (16.89, -8.88), (17.23, -8.49), (17.51, -7.99)]
    south = [(13.01, -10.47), (14.09, -9.78), (14.47, -9.87), (15.27, -9.82),
             (16.14, -9.66), (16.91, -9.68), (17.69, -9.88), (18.71, -10.31),
             (19.69, -10.72), (20.81, -11.10), (21.39, -10.93), (21.83, -10.54), (22.52, -10.47)]
    fnla = main.intersection(sh.Polygon(north + [(17.18, -7.51), (16.55, -6.21), (16.51, -5.15), (11, -5.15)]))
    unita = main.intersection(sh.Polygon(south + [(25, -9.6), (25, -20), (10, -20)]))
    mpla = country.difference(fnla.union(unita))
    insert('angola', '1975-11-23', 'all', ANGOLA, 'Regional control in the November briefing',
           [feature(mpla, 0, 'MPLA'), feature(unita, 1, 'UNITA'), feature(fnla, 2, 'FNLA'),
            feature(sh.MultiLineString([north, south]).intersection(main), -1, 'Sector limits')], '1975-11-24')

    # UN S/25840 and S/1994/1376, both p. 3. Use the withdrawal announcement
    # and subsequent government recovery. End the view with the reporting period.
    city = huambo()
    insert('angola', '1993-03-07', 'central',
           'https://digitallibrary.un.org/record/197215/files/S_25840-EN.pdf#page=3',
           'Government withdrawal from Huambo', [feature(city, 1, 'UNITA')], '1994-11-06')
    insert('angola', '1994-11-06', 'central',
           'https://digitallibrary.un.org/record/165974/files/S_1994_1376-EN.pdf#page=3',
           'Government returns to Huambo', [feature(city, 0, 'Government')], '1994-12-01')


def bosnia():
    # Balkan Battlegrounds, map 51. The solid and double-dotted lines bound
    # the Jajce sector. The earlier and later fronts run west to east here.
    land = sh.union_all(terrain.geometry.clip_by_rect(15, 42, 20, 46))

    def west(day, title, path, until):
        band('bosnia', 'west', day, BOSNIA, title, path, width=13, until=until,
             labels=('HV and HVO', 'Bosnian Serb forces'), mask=land)

    west('1995-09-07', 'Before the western offensive',
         [(16.77, 44.236), (16.82, 44.234), (16.86, 44.217), (16.94, 44.138), (16.99, 44.115),
          (17.05, 44.102), (17.08, 44.077), (17.13, 44.026), (17.16, 44.019), (17.245, 44.032),
          (17.27, 44.052), (17.30, 44.111), (17.33, 44.132), (17.36, 44.139), (17.40, 44.114)],
         '1995-09-08')
    west('1995-10-20', 'After the October ceasefire',
         [(16.91, 44.553), (16.95, 44.542), (16.99, 44.547), (17.03, 44.554), (17.09, 44.547),
          (17.16, 44.554), (17.18, 44.547), (17.21, 44.509), (17.24, 44.468), (17.28, 44.450),
          (17.31, 44.437), (17.33, 44.460), (17.41, 44.440)], '1995-10-21')


def spain():
    # Spain: A Country Study, figure 4 (1990), after Raymond Carr. The two 1937 panels are
    # used, fitted to Natural Earth coast points and towns (RMS 9-12 km). The 1936 panels
    # conflict with documented captures. Each chain runs past the outline so the shore comes
    # from the clip. The sheet omits Spanish Morocco and the islands, so they stay unassigned.
    # The line was moved by hand, by up to about 18 km, so that Cordoba, Granada,
    # Oviedo and (in March) Belchite fall on the side of their documented holder.
    country = load('countries')
    land = max(parts(country[country.ADM0_A3 == 'ESP'].geometry.iloc[0]), key=lambda g: g.area)
    land = land.simplify(.005)

    def observe(day, until, month, front, north=None):
        # `front` starts at the French side. The Nationalist zone lies north and west of it,
        # less the Republican strip along the north coast.
        rebels = sh.Polygon(front + [(-5, 34), (-12, 34), (-12, 46), (front[0][0], 46)])
        lines = [front]
        if north:
            rebels = rebels.difference(sh.Polygon(north + [(north[-1][0], 46), (north[0][0], 46)]))
            lines.append(north)
        insert('spain', day, 'all', SPAIN, 'Control in ' + month,
               [feature(land.difference(rebels), 0, 'Republic'),
                feature(land.intersection(rebels), 1, 'Nationalists'),
                feature(sh.MultiLineString(lines).intersection(land), -1, 'Mapped boundary')], until)

    observe('1937-03-31', '1937-04-14', 'March 1937',
            front=[(-0.01, 43.07), (-0.12, 42.72), (-0.15, 42.45), (-0.27, 42.15), (-0.48, 41.82),
                   (-0.64, 41.51), (-0.68, 41.25), (-0.9, 41.12), (-1.05, 40.8), (-1.08, 40.6), (-1.0, 40.43),
                   (-0.97, 40.24), (-1.08, 40.11), (-1.27, 40.13), (-1.47, 40.22), (-1.66, 40.31),
                   (-1.86, 40.47), (-2.03, 40.66), (-2.37, 40.73), (-2.64, 40.71), (-2.83, 40.68),
                   (-3.0, 40.74), (-3.1, 40.89), (-3.23, 40.88), (-3.44, 40.71), (-3.62, 40.58),
                   (-3.83, 40.44), (-3.91, 40.3), (-3.8, 40.24), (-3.6, 40.16), (-3.58, 40.02),
                   (-3.68, 39.86), (-3.95, 39.78), (-4.27, 39.73), (-4.67, 39.68), (-5.11, 39.54),
                   (-5.31, 39.36), (-5.62, 39.04), (-5.82, 38.83), (-5.99, 38.64), (-5.86, 38.54),
                   (-5.46, 38.27), (-5.09, 38.05), (-4.69, 37.96), (-4.46, 37.8), (-4.18, 37.72),
                   (-3.94, 37.64), (-3.75, 37.47), (-3.6, 37.31), (-3.49, 37.2), (-3.47, 37.06),
                   (-3.47, 36.9), (-3.45, 36.66), (-3.42, 36.23)],
            north=[(-6.5, 44.04), (-6.37, 43.59), (-6.23, 43.48), (-5.99, 43.42), (-5.79, 43.38), (-5.8, 43.32),
                   (-6.17, 43.31), (-6.38, 43.23), (-6.44, 43.11), (-6.38, 42.99), (-6.17, 42.92),
                   (-5.76, 42.92), (-5.35, 42.96), (-5.01, 43.0), (-4.66, 42.97), (-4.25, 42.93),
                   (-3.84, 42.88), (-3.43, 42.84), (-3.02, 42.85), (-2.82, 42.92), (-2.61, 43.03),
                   (-2.46, 43.16), (-2.36, 43.27), (-2.27, 43.31), (-2.14, 43.71), (-2.05, 44.12)])
    observe('1937-10-31', '1937-11-14', 'Oct. 1937',
            front=[(0.02, 43.06), (-0.09, 42.7), (-0.1, 42.54), (-0.18, 42.29), (-0.4, 41.88),
                   (-0.58, 41.62), (-0.78, 41.42), (-0.9, 41.11), (-1.03, 40.8), (-1.04, 40.6),
                   (-0.99, 40.45), (-0.93, 40.27), (-1.01, 40.11), (-1.19, 40.11), (-1.42, 40.21),
                   (-1.62, 40.33), (-1.81, 40.52), (-1.95, 40.65), (-2.15, 40.72), (-2.41, 40.72),
                   (-2.67, 40.69), (-2.94, 40.7), (-3.02, 40.81), (-3.16, 40.89), (-3.26, 40.84),
                   (-3.43, 40.69), (-3.61, 40.57), (-3.82, 40.41), (-3.88, 40.3), (-3.77, 40.23),
                   (-3.61, 40.18), (-3.54, 40.05), (-3.6, 39.89), (-3.8, 39.79), (-4.19, 39.74),
                   (-4.58, 39.69), (-4.96, 39.61), (-5.12, 39.5), (-5.35, 39.3), (-5.6, 39.04),
                   (-5.81, 38.81), (-5.97, 38.65), (-5.85, 38.52), (-5.45, 38.27), (-5.06, 38.05),
                   (-4.8, 37.99), (-4.6, 37.87), (-4.34, 37.74), (-4.02, 37.71), (-3.84, 37.61),
                   (-3.72, 37.39), (-3.55, 37.28), (-3.48, 37.16), (-3.45, 36.98), (-3.43, 36.68),
                   (-3.39, 36.26)])


if __name__ == '__main__':
    for build in [korea, angola, bosnia, spain]:
        key = build.__name__
        series[key] = []
        build()
        rows = series[key]
        for frame in rows:
            assert frame['features'] and frame['date'] < frame['until']
            for f in frame['features']+frame.get('tint', []):
                g = sh.geometry.shape(f['geometry'])
                assert g.is_valid and not g.is_empty, (frame['label'], sh.is_valid_reason(g))
        record = dict(source=rows[0]['url'], snapshots=rows,
                      method='Selected dated sectors. Shading fades away from observed fronts. Unassigned land has no control estimate.')
        if key == 'spain':
            record['method'] = ('Country-wide areas of control from two maps dated by month. '
                                'The line was adjusted by hand near some towns. '
                                'Land outside the sheet has no control estimate.')
        if key == 'angola':
            record['attribution'] = 'Huambo outline adapted from World Settlement Footprint Evolution v1 through 1992, © 2024 DLR, CC BY 4.0.'
            record['footprint'] = WSF
        (out / (key+'.json')).write_text(json.dumps(record, separators=(',', ':'), ensure_ascii=False)+'\n')
        print(key, len(rows), 'frames')
