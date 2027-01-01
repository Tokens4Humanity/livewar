import {createRoot} from 'react-dom/client'
import {App} from './app/App'
import {openRoute} from './app/store'
import {daysPath} from '../shared/routes'
import './styles/global.css'
import './styles/picker.css'
import './styles/dialog.css'
import './styles/detail.css'
import './styles/timeline.css'
import './styles/archive.css'
import './styles/era.css'
import './styles/insight.css'
import './styles/identity.css'
// Preserve a deliberate switch to text while the entry module was downloading.
if(!document.documentElement.hasAttribute('data-text-view')){
  const root=createRoot(document.getElementById('root')!),html=document.documentElement
  if(location.pathname.replace(/\/+$/,'')===daysPath){
    // The wall of days loads its own records and never starts the globe.
    import('./days/Page').then(({DaysPage})=>{if(!html.hasAttribute('data-text-view'))root.render(<DaysPage/>)},()=>html.removeAttribute('data-starting'))
  }else{
    // Resolve deep links before the first React frame and the first map request.
    openRoute()
    root.render(<App/>)
  }
}
