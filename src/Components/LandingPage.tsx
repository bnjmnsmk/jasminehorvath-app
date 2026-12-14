import "./LandingPage.css"
import LazyVideo from "./LazyVideo"
import desktopVideo from "../assets/pictures/backgroundMedia/landing_website_1_desktop.mp4"
import mobileVideo from "../assets/pictures/backgroundMedia/landing_website_1_phone.mp4"

function LandingPage(){
    return(
        <section className="landingPage">
            <LazyVideo className="desktopVideo" src={desktopVideo}/>
            <LazyVideo className="mobileVideo" src={mobileVideo}/>

            <div className="name">
                <h1 className="firstname">Jasmine</h1>
                <h1 className="lastname">Horváth</h1>
            </div>
            <div className="other">
                <div className="subTexts">
                    <span className="subText1">Creative Generalist</span>
                    <span className="subText2">Portfolio | Archive</span>
                    <span className="subText3">Budapest, Hungary</span>
                </div>
                <div className="arrows">
                    <span>˅</span>
                    <span>˅</span>
                    <span>˅</span>
                </div>
            </div>
        </section>
    );
}

export default LandingPage
