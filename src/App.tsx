import {Routes, Route} from 'react-router-dom'
import './App.css'
import Home from './Pages/Home'
import Archive from './Pages/Archive'
import PrismModel from './Pages/PrismModel'
import Project from './Pages/Project'
import GlassFilter from './Components/GlassFilter'
import ScrollToTop from './Components/ScrollToTop'
function App() {
  return(
    <>
      <GlassFilter/>
      <ScrollToTop/>
      <Routes>
        <Route path='/' element={<Home/>}/>
        <Route path='/archive' element={<Archive/>}/>
        <Route path='/prismModel' element={<PrismModel/>}/>
        <Route path='/project' element={<Project/>}/>
      </Routes>
    </>
  );
}
export default App
