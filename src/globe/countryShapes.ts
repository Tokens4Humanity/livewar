import type {FeatureCollection,MultiPolygon,Polygon} from 'geojson'

// Share the basemap geometry between regional symbols and exported cards.
let countries:Promise<FeatureCollection<Polygon|MultiPolygon>>|null=null
export const land=()=>countries??=fetch('/maps/countries.geojson',{signal:AbortSignal.timeout(12000)}).then(async r=>{
  if(!r.ok)throw Error('Map unavailable')
  const data:FeatureCollection<Polygon|MultiPolygon>=await r.json()
  if(!data.features?.length)throw Error('Map empty')
  return data
}).catch(error=>{countries=null;throw error})
