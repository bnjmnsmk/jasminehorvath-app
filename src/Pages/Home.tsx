import { useEffect } from "react"
import { useLocation } from "react-router-dom"
import "./Home.css"
import About from "../Components/About"
import Contact from "../Components/Contact"
import LandingPage from "../Components/LandingPage"
import Main from "../Components/Main"
import Portfolio from "../Components/Portfolio"
import Sidebar from "../Components/Sidebar"


function Home(){
  // Opened at a section (/#Portfolio, from another page's sidebar): go there.
  const { hash } = useLocation()
  useEffect(() => {
    document.title = "Jasmine Horváth"
    const name = decodeURIComponent(hash.slice(1))
    if (name) document.querySelector(`[data-section="${CSS.escape(name)}"]`)?.scrollIntoView()
  }, [hash])

    return (
    <div className="homePage">
      <Sidebar star></Sidebar>
      <LandingPage></LandingPage>
      <Main></Main>
      <Portfolio></Portfolio>
      <About></About>
      <Contact></Contact>
    </div>
  )
}
export default Home
