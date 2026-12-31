import type {Visit} from '../../shared/insight'

// The last visit the reader marked as seen. Kept only in this browser.
// Comparisons must start from a score calculated under the same rules.
const key='livewar:visit:archive-deaths-v1'
function read():Visit|null{
  try{
    const v=JSON.parse(localStorage.getItem(key)??'null')
    return v&&Number.isFinite(v.at)&&v.scores&&typeof v.scores==='object'?v:null
  }catch{return null}
}
// Read once at start, so marking the visit as seen does not hide what was new on this page.
export const previousVisit=read()
export function savedVisit(){return read()}
export function saveVisit(scores:Record<string,number>,at=Date.now()){
  try{localStorage.setItem(key,JSON.stringify({at,scores}))}catch{/* private mode keeps nothing */}
}
