import { jsx as _jsx } from "react/jsx-runtime";

function HelperFAQContainer({ children }) {
    return _jsx("div", {
        "data-framer-name": "Helper/FAQ Container Card",
        style: {
            alignItems: "center",
            backgroundColor: "#D9D9D9",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            height: "550px",
            justifyContent: "center",
            left: 0,
            maxWidth: "100%",
            overflow: "auto",
            padding: "24px",
            position: "relative",
            width: "100%"
        },
        children
    });
}

HelperFAQContainer.displayName = "Helper/FAQ Container";

export default HelperFAQContainer;
