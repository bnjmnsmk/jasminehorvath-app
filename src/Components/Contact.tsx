import { Link } from "react-router-dom";
import "./Contact.css"

function Contact(){
    return(
        <section className="Contact" data-section="Contact">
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