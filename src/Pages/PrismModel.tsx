import { useEffect, type ReactNode } from "react";
import Contact from "../Components/Contact";
import Sidebar from "../Components/Sidebar";
import "./PrismModel.css"

/** A highlighted phrase, in the site's lime. */
const Hl = ({ children }: { children: ReactNode }) => <mark className="prismHighlight">{children}</mark>;

function PrismModel(){
    useEffect(() => {
        document.title = "PRISM model - Jasmine Horváth";
    }, []);

    return(
        <div className="prismPage">
            <Sidebar/>
            <section className="Prism" data-section="PRISMmodel">
                <article className="prismText">
                    <header className="prismTitle">
                        <h1>PRISM model</h1>
                        <h2>(Perception Regulation &amp; Implicit Sensory Manipulation)</h2>
                    </header>

                    <div className="prismDescription">
                        <p>
                            <Hl><strong>PRISM model</strong></Hl> is an ongoing research framework I developed to explore
                            how perception can be shaped through art. Its core goal is to understand how different sensory
                            and structural elements - <Hl>narrative, visual composition, sound, and timing</Hl> - can be
                            intentionally combined to influence how an experience is processed,
                            both <Hl>consciously</Hl> and <Hl>unconsciously.</Hl>
                        </p>
                        <p>
                            This research is not about control in a rigid or deterministic sense, but about awareness:
                            understanding how perception works, and how subtle decisions in a creative process can
                            affect <Hl>emotional response, interpretation, and memory</Hl> over time. It looks
                            at <Hl>art as a system</Hl>, where every detail has the potential to contribute to a larger
                            psychological and perceptual effect.
                        </p>
                        <p>
                            I see creation as something that goes far beyond aesthetics or storytelling. For me, art is
                            fundamentally about perception - how experiences are constructed, how meaning is formed, and
                            how even the smallest details can shape the way something is felt and understood. What
                            interests me most are the underlying mechanisms: the often invisible processes that influence
                            how we interpret what we see, hear, and experience.
                        </p>
                        <p>
                            People don’t perceive the world in a neutral way. We all operate through <Hl>internal
                            “filters”</Hl> shaped by <Hl>biases, emotions, beliefs and prior knowledge</Hl>. Because of
                            this, the same piece of work can exist differently in each person’s mind. Instead of trying to
                            eliminate this subjectivity, I work with it - and sometimes around it. My aim is to create
                            pieces that don’t rely only on direct, conscious interpretation, but also engage deeper, less
                            obvious layers of perception.
                        </p>
                        <p>
                            This is why I focus heavily on <Hl>structure, rhythm, repetition, contrast, and sensory
                            interplay</Hl>. Whether I’m working with visuals, sound, narrative, or space, I approach these
                            elements as parts of a <Hl>connected system</Hl>. Combining different mediums is not just an
                            aesthetic choice, but a way to create <Hl>more complex and layered effects</Hl>, where one
                            element supports or subtly alters the impact of another.
                        </p>
                        <p>
                            I've read numerous different studies on this topic, but there are two key researches that
                            serve as the base for my model:
                        </p>

                        <h3>Different levels of information processing</h3>
                        <p className="prismAfterHeading">
                            Perception operates on multiple levels: <Hl>subconscious (subliminal), preconscious, and
                            conscious</Hl>. Not everything we process reaches awareness, yet it can still influence how we
                            feel and think. This layered structure allows for a more nuanced form of communication, where
                            meaning is not only delivered directly, but also built gradually through <Hl>atmosphere,
                            repetition, and association</Hl>. I use this idea to create works that function on several
                            levels at once - something you understand, something you feel, and something you might not
                            even notice, but that still affects you.
                        </p>
                        <p className="prismSource">
                            Kouider, S., &amp; Dehaene, S. (2007). Levels of processing during non-conscious perception:
                            A critical review.<br/>
                            Philosophical Transactions of the Royal Society B, 362(1481), 857–875.<br/>
                            <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC2430002/" target="_blank" rel="noopener noreferrer">https://pmc.ncbi.nlm.nih.gov/articles/PMC2430002/</a>
                        </p>

                        <h3>Global Neuronal Workspace Theory</h3>
                        <p className="prismAfterHeading">
                            This theory suggests that <Hl>conscious awareness emerges when information is widely shared
                            across the brain</Hl>, while other processes remain local and unconscious. For me, this
                            highlights that <Hl>impact doesn’t depend entirely on conscious recognition</Hl>. Some of the
                            most powerful effects come from elements that stay just outside awareness, shaping perception
                            in a quieter but often more lasting way.
                        </p>
                        <p className="prismSource">
                            Mashour, G. A., Roelfsema, P., Changeux, J.-P., &amp; Dehaene, S. (2020). Conscious processing
                            and the global neuronal workspace hypothesis. Neuron, 105(5), 776–798.<br/>
                            <a href="https://doi.org/10.1016/j.neuron.2020.01.026" target="_blank" rel="noopener noreferrer">https://doi.org/10.1016/j.neuron.2020.01.026</a>
                        </p>

                        <p>
                            Simply put, I imagine the brain as a large office building with multiple floors. Every stimulus
                            that reaches us is like a worker trying to enter the building. At the entrance, there is
                            already a filtering process. Not everything gets in fully. Some stimuli barely pass the door,
                            others are stopped almost entirely. Once inside, how far a stimulus gets depends on its
                            strength, relevance, and the current focus of attention. On the lower floors, there is basic
                            processing. Information here is not yet meaningful - it exists as raw signals like shapes,
                            movement, or sound. As it moves higher, it reaches levels where meaning begins to form. This is
                            the preconscious stage, where the brain is already working with the information, but without
                            awareness. Only a small portion of stimuli make it to the top floor - the conference room. This
                            is where conscious awareness happens. Here, the stimulus is integrated with memory, emotion,
                            and context, and becomes part of experience. Attention functions like an elevator system. It
                            determines which stimuli are prioritized and allowed to move upward. When attention is strongly
                            focused, most other inputs remain on lower levels. This means that something can enter the
                            system and still never become a fully formed, conscious experience. It may remain incomplete,
                            partially processed, or simply never gain enough relevance to move further. Perception, in
                            this sense, is not just about what is present, but about what is allowed to develop into
                            meaning.
                        </p>
                        <p>
                            The <Hl>PRISM model</Hl> builds on these ideas by structuring how different techniques - such
                            as <Hl>cognitive overload, emotional triggering, priming, repetition, and narrative
                            tension</Hl> - can work together to guide perception, influence memory, and create longer-term
                            impact. It’s a way of thinking about art not just as expression, but as an experience that
                            unfolds across time and across different layers of awareness.
                        </p>
                        <p>
                            I first began developing this approach during my diploma project, but it has since evolved into
                            an ongoing research process. Today, it’s a core part of how I work across different mediums -
                            whether that’s video, installation, or digital environments. Over time, this perspective has
                            become intuitive, shaping not only how I create, but also how I analyze and experience other
                            works.
                        </p>
                        <p>
                            At the core of my practice is a focus on intention and long-term effect. I’m less interested in
                            immediate reactions alone, and more in <Hl>how a piece stays with someone</Hl> - how it
                            lingers, shifts, or continues to influence interpretation after the initial experience.
                            Ultimately, what makes my work distinct is this approach to creation. It’s not just about what
                            is presented, but how it is processed - across time, across senses, and across different levels
                            of awareness.
                        </p>
                    </div>
                </article>
            </section>
            <Contact/>
        </div>
    );
}

export default PrismModel
