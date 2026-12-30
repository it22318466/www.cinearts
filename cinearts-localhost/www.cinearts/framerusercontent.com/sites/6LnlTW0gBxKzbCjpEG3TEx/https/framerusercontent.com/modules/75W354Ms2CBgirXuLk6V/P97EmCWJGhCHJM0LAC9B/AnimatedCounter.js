// Animated Number Counter
// Counts from 0 to a target number with optional symbol (e.g. +, %, etc). Animation starts when visible, supports delay and ease-in-out. Multiple counters can be placed on one page.
import {
    jsx as _jsx,
    jsxs as _jsxs
} from "react/jsx-runtime";
import {
    useEffect,
    useRef,
    useState,
    startTransition
} from "react";
import {
    addPropertyControls,
    ControlType,
    useInView
} from "framer";
/**
 * Animated Number Counter
 *
 * @framerSupportedLayoutWidth auto
 * @framerSupportedLayoutHeight auto
 */
export default function AnimatedCounter(props) {
    const {
        number = "86", numberFont, numberColor, symbol = "+", symbolFont, symbolColor, duration = 1.2, delay = 0, style
    } = props;
    const ref = useRef(null);
    const isInView = useInView(ref, {
        amount: .5,
        once: true
    });
    const [display, setDisplay] = useState("0");
    const [hasAnimated, setHasAnimated] = useState(false); // Only digits for number
    const target = parseInt(number.replace(/[^0-9]/g, ""), 10) || 0;
    useEffect(() => {
        if (!isInView || hasAnimated) return;
        let timeout;
        let frame;
        let start = null;

        function animate(ts) {
            if (start === null) start = ts;
            const elapsed = (ts - start) / 1e3;
            const t = Math.min(1, elapsed / duration); // ease-in-out cubic
            const eased = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
            const val = Math.round(target * eased);
            startTransition(() => setDisplay(val.toLocaleString()));
            if (t < 1) {
                frame = requestAnimationFrame(animate);
            } else {
                startTransition(() => setDisplay(target.toLocaleString()));
                setHasAnimated(true);
            }
        }
        timeout = window.setTimeout(() => {
            frame = requestAnimationFrame(animate);
        }, delay * 1e3);
        return () => {
            if (timeout) clearTimeout(timeout);
            if (frame) cancelAnimationFrame(frame);
        };
    }, [isInView, hasAnimated, target, duration, delay]);
    return /*#__PURE__*/ _jsxs("div", {
        ref: ref,
        style: { ...style,
            width: "max-content",
            minWidth: 1,
            minHeight: 1,
            display: "inline-block",
            position: "relative",
            userSelect: "none"
        },
        "aria-live": "polite",
        children: [ /*#__PURE__*/ _jsx("span", {
            style: { ...numberFont,
                color: numberColor
            },
            children: display
        }), /*#__PURE__*/ _jsx("span", {
            style: { ...symbolFont,
                color: symbolColor
            },
            children: symbol
        })]
    });
}
addPropertyControls(AnimatedCounter, {
    number: {
        type: ControlType.String,
        title: "Number text input",
        defaultValue: "86",
        placeholder: "e.g. 100"
    },
    numberFont: {
        type: ControlType.Font,
        title: "Number style",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: {
            fontSize: "40px",
            variant: "Bold",
            letterSpacing: "-0.04em",
            lineHeight: "1em"
        },
        useGlobalTextStyles: true
    },
    numberColor: {
        type: ControlType.Color,
        title: "Font Color",
        defaultValue: "#000000"
    },
    symbol: {
        type: ControlType.String,
        title: "Symbol text input",
        defaultValue: "+",
        placeholder: "+, %, etc."
    },
    symbolFont: {
        type: ControlType.Font,
        title: "Symbol text style",
        controls: "extended",
        defaultFontType: "sans-serif",
        defaultValue: {
            fontSize: "40px",
            variant: "Bold",
            letterSpacing: "-0.04em",
            lineHeight: "1em"
        },
        useGlobalTextStyles: true
    },
    symbolColor: {
        type: ControlType.Color,
        title: "Font color",
        defaultValue: "#000000"
    },
    duration: {
        type: ControlType.Number,
        title: "Duration",
        defaultValue: 1.2,
        min: .2,
        max: 10,
        step: .1,
        unit: "s"
    },
    delay: {
        type: ControlType.Number,
        title: "Delay",
        defaultValue: 0,
        min: 0,
        max: 5,
        step: .1,
        unit: "s"
    }
});
export const __FramerMetadata__ = {
    "exports": {
        "default": {
            "type": "reactComponent",
            "name": "AnimatedCounter",
            "slots": [],
            "annotations": {
                "framerSupportedLayoutWidth": "auto",
                "framerSupportedLayoutHeight": "auto",
                "framerContractVersion": "1"
            }
        },
        "__FramerMetadata__": {
            "type": "variable"
        }
    }
}
//# sourceMappingURL=./AnimatedCounter.map