import "./Home.css"
import About from "../Components/About"
import Contact from "../Components/Contact"
import LandingPage from "../Components/LandingPage"
import Main from "../Components/Main"
import Portfolio from "../Components/Portfolio"
import Sidebar from "../Components/Sidebar"


function Home(){
    return (
    <div className="homePage">
      <Sidebar></Sidebar>
      <LandingPage></LandingPage>
      <Main></Main>
      <Portfolio></Portfolio>
      <About></About>
      <Contact></Contact>
    </div>
  )
}
export default Home
