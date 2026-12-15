import { Fragment, type ReactNode } from "react";

/**
 * Shows text from the project backend, which marks it up with a little
 * HTML: <br> for line breaks and <span class="bold"> for bold words. Only
 * those two are turned into elements; any other tag is dropped and its
 * text kept, so the page never inserts raw HTML.
 */
function RichText({ text }: { text?: string | null }){
    if (!text) return null;

    const nodes: ReactNode[] = [];
    // Bold runs first, then line breaks within every run.
    text.split(/(<span class="bold">[\s\S]*?<\/span>)/i).forEach((part, i) => {
        const bold = /^<span class="bold">([\s\S]*?)<\/span>$/i.exec(part);
        const inner = withBreaks(bold ? bold[1] : part, i);
        nodes.push(bold ? <strong key={i}>{inner}</strong> : <Fragment key={i}>{inner}</Fragment>);
    });
    return <>{nodes}</>;
}

function withBreaks(text: string, key: number){
    return text.split(/<br\s*\/?>/i).map((line, i) =>
        <Fragment key={`${key}-${i}`}>
            {i > 0 && <br/>}
            {line.replace(/<[^>]*>/g, "")}
        </Fragment>
    );
}

export default RichText
