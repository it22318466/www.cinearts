import {
    jsx as _jsx,
    jsxs as _jsxs
} from "react/jsx-runtime";
import {
    addPropertyControls,
    ControlType
} from "framer";
import {
    motion,
    useScroll,
    useTransform
} from "framer-motion";
import {
    useRef
} from "react";
const EachCharacter = ({
    char,
    start,
    end,
    progress,
    duration,
    easing,
    index,
    transitionStartIndex,
    initialColor,
    finalColor
}) => {
    const colorProgress = useTransform(progress, [start, end], [initialColor, finalColor]);
    const currentInitialColor = index < transitionStartIndex ? finalColor : initialColor;
    return /*#__PURE__*/ _jsx(motion.span, {
        style: {
            color: index < transitionStartIndex ? currentInitialColor : colorProgress
        },
        transition: {
            duration: duration,
            ease: easing
        },
        children: char
    });
};
const EachWord = ({
    word,
    progress,
    starting,
    ending,
    duration,
    easing,
    transitionStartIndex,
    currentCharacterIndex,
    initialColor,
    finalColor
}) => {
    const characters = word.split("");
    const wordLength = word.length;
    const amount = ending - starting;
    const step = amount / wordLength;
    return /*#__PURE__*/ _jsxs(motion.span, {
        children: [characters.map((char, idx) => {
            const charStart = starting + step * idx;
            const charEnd = starting + step * (idx + 1);
            return /*#__PURE__*/ _jsx(EachCharacter, {
                char: char,
                start: charStart,
                end: charEnd,
                progress: progress,
                duration: duration,
                easing: easing,
                index: currentCharacterIndex + idx,
                transitionStartIndex: transitionStartIndex,
                initialColor: initialColor,
                finalColor: finalColor
            }, idx);
        }), "\xa0"]
    });
};
export default function ScrollTextReveal(props) {
    const {
        text,
        duration,
        easing,
        font,
        transitionStartPercentage,
        transitionEndPercentage,
        initialColor,
        finalColor
    } = props;
    const words = text.split(" ");
    const totalWords = words.length;
    const ref = useRef(null);
    const {
        scrollYProgress
    } = useScroll({
        target: ref,
        offset: [`start ${1-transitionStartPercentage/100}`, `start ${1-transitionEndPercentage/100}`]
    }); // Calculate total character count
    const totalCharacters = text.replace(/ /g, "").length; // Calculate transition start index based on percentage
    const calculatedTransitionStartIndex = Math.floor(transitionStartPercentage / 100 * totalCharacters);
    let currentCharacterIndex = 0;
    return /*#__PURE__*/ _jsx("p", {
        ref: ref,
        style: { ...font,
            color: initialColor,
            display: "flex",
            flexWrap: "wrap",
            margin: 0,
            width: "100%",
            justifyContent: font.textAlign === "left" ? "flex-start" : font.textAlign === "center" ? "center" : font.textAlign === "right" ? "flex-end" : "flex-start"
        },
        children: words.map((word, idx) => {
            const starting = idx / totalWords;
            const ending = (idx + 1) / totalWords;
            const wordLength = word.length;
            const startIdx = currentCharacterIndex;
            currentCharacterIndex += wordLength + 1 // Including space
            ;
            return /*#__PURE__*/ _jsx(EachWord, {
                word: word,
                progress: scrollYProgress,
                starting: starting,
                ending: ending,
                duration: duration,
                easing: easing,
                transitionStartIndex: calculatedTransitionStartIndex,
                currentCharacterIndex: startIdx,
                initialColor: initialColor,
                finalColor: finalColor
            }, idx);
        })
    });
}
addPropertyControls(ScrollTextReveal, {
    text: {
        title: "Text",
        type: ControlType.String,
        defaultValue: "A smooth text reveal scroll effect built in Framer that dynamically unveils words as you scroll. Perfect for adding engaging, interactive storytelling to your designs."
    },
    font: {
        type: ControlType.Font,
        title: "Font",
        defaultValue: {
            fontSize: "48px",
            variant: "Regular",
            letterSpacing: "-3px",
            lineHeight: "60px"
        },
        controls: "extended",
        defaultFontType: "sans-serif"
    },
    initialColor: {
        title: "Initial Color",
        type: ControlType.Color,
        defaultValue: "#666666"
    },
    finalColor: {
        title: "Final Color",
        type: ControlType.Color,
        defaultValue: "#FFFFFF"
    },
    duration: {
        title: "Duration",
        type: ControlType.Number,
        defaultValue: .3,
        min: .1,
        max: 3,
        step: .1
    },
    easing: {
        title: "Easing",
        type: ControlType.Enum,
        options: ["easeInOut", "easeIn", "easeOut", "linear"],
        optionTitles: ["Ease In Out", "Ease In", "Ease Out", "Linear"],
        defaultValue: "easeInOut"
    },
    transitionStartPercentage: {
        title: "Transition Start %",
        type: ControlType.Number,
        defaultValue: 0,
        min: 0,
        max: 100,
        step: 1,
        unit: "%"
    },
    transitionEndPercentage: {
        title: "End Height",
        type: ControlType.Number,
        defaultValue: 90,
        min: 0,
        max: 100,
        step: 1,
        unit: "vh"
    }
});
export const __FramerMetadata__ = {
    "exports": {
        "default": {
            "type": "reactComponent",
            "name": "ScrollTextReveal",
            "slots": [],
            "annotations": {
                "framerContractVersion": "1"
            }
        },
        "__FramerMetadata__": {
            "type": "variable"
        }
    }
}
//# sourceMappingURL=./TextColorLetters.map