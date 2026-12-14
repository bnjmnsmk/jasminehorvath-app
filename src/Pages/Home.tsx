import "./Home.css"
import Contact from "../Components/Contact"
import LandingPage from "../Components/LandingPage"
import Main from "../Components/Main"
import Sidebar from "../Components/Sidebar"


function Home(){
    return (
    <div className="homePage">
      <Sidebar></Sidebar>
      <LandingPage></LandingPage>
      <Main></Main>
      <Contact></Contact>
    </div>
  )
}
export default Home
