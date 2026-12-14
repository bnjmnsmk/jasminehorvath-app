import type { ReactNode } from "react";
import "./LiquidGlass.css"

/**
 * Liquid glass surface, the React version of the Cloudflare <dock-card>.
 * Adds the effect / tint / shine layers behind its children, which stay
 * direct children so the parent's own layout (grid, flex) still applies.
 * Needs <GlassFilter/> on the page for the distortion.
 */
function LiquidGlass({ className = "", children }: { className?: string; children?: ReactNode }){
    return(
        <div className={`liquidGlass ${className}`}>
            <div className="glassLayer glassEffect"></div>
            <div className="glassLayer glassTint"></div>
            <div className="glassLayer glassShine"></div>
            {children}
        </div>
    );
}

export default LiquidGlass
