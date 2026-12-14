import "./Main.css"
import desktopVideo from "../assets/pictures/backgroundMedia/landing_website_2_desktop.mp4"
import mobileVideo from "../assets/pictures/backgroundMedia/landing_website_2_phone.mp4"

function Main(){
    return(
        <section className="quote" data-section="Main">
            <video className="desktopVideo" autoPlay muted loop playsInline>
                <source src={desktopVideo} type="video/mp4"/>
            </video>
            <video className="mobileVideo" autoPlay muted loop playsInline>
                <source src={mobileVideo} type="video/mp4"/>
            </video>
        </section>
    );
}

export default Main
