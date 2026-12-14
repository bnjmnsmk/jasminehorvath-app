import "./Main.css"
import LazyVideo from "./LazyVideo"
import desktopVideo from "../assets/pictures/backgroundMedia/landing_website_2_desktop.mp4"
import mobileVideo from "../assets/pictures/backgroundMedia/landing_website_2_phone.mp4"

function Main(){
    return(
        <section className="quote" data-section="Main">
            <LazyVideo className="desktopVideo" src={desktopVideo}/>
            <LazyVideo className="mobileVideo" src={mobileVideo}/>
        </section>
    );
}

export default Main
