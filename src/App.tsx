import {Routes, Route} from 'react-router-dom'
import './App.css'
import Home from './Pages/Home'
import Archive from './Pages/Archive'
import GlassFilter from './Components/GlassFilter'
function App() {
  return(
    <>
      <GlassFilter/>
      <Routes>
        <Route path='/' element={<Home/>}/>
        <Route path='/archive' element={<Archive/>}/>
      </Routes>
    </>
  );
}
export default App
