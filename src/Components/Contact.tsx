import { Link } from "react-router-dom";
import { useInView } from "../hooks/useInView";
import "./Contact.css"

function Contact(){
    // The background photo is only applied (and downloaded) once the section is near the screen.
    const [ref, inView] = useInView<HTMLElement>();

    return(
        <section ref={ref} className={`Contact${inView ? " bgLoaded" : ""}`} data-section="Contact">
            <p id="email">contact@jasminehorvath.com</p>
            <nav id="Links">
                <Link to={"https://www.instagram.com/jasmine.hrvth"}>Instagram</Link>
                <Link to={"https://soundcloud.com/user-573689066"}>SoundCloud</Link>
                <Link to={"https://itch.io/profile/jasminehrvth"}>itchio</Link> 
            </nav>
            
            <p id="location">Budapest, Hungary</p>
            <p id="collab">Let's connect! Let's collab! Let's create together!</p>
        </section>
    );    
}

export default Contact