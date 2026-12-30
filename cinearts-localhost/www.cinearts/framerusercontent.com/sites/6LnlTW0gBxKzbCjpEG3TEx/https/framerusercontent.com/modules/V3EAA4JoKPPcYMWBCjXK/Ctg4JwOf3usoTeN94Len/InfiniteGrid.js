// Infinite Grid Component - Interactive grid with physics-based scrolling and slot-based content
function _define_property(obj, key, value) {
    if (key in obj) {
        Object.defineProperty(obj, key, {
            value: value,
            enumerable: true,
            configurable: true,
            writable: true
        });
    } else {
        obj[key] = value;
    }
    return obj;
}
import {
    jsx as _jsx
} from "react/jsx-runtime";
import React, {
    Component
} from "react";
import {
    addPropertyControls,
    ControlType
} from "framer"; // Grid physics constants
const MIN_VELOCITY = .2;
const UPDATE_INTERVAL = 16;
const VELOCITY_HISTORY_SIZE = 3;
const FRICTION = .9;
const VELOCITY_THRESHOLD = .3; // Custom debounce implementation
function debounce(func, wait) {
    let timeoutId = undefined;
    const debouncedFn = function(...args) {
        if (timeoutId) {
            clearTimeout(timeoutId);
        }
        timeoutId = setTimeout(() => {
            func(...args);
            timeoutId = undefined;
        }, wait);
    };
    debouncedFn.cancel = function() {
        clearTimeout(timeoutId);
        timeoutId = undefined;
    };
    return debouncedFn;
} // Custom throttle implementation
function throttle(func, limit, options = {}) {
    let lastCall = 0;
    let timeoutId = undefined;
    const {
        leading = true, trailing = true
    } = options;
    const throttledFn = function(...args) {
        const now = Date.now();
        if (!lastCall && !leading) {
            lastCall = now;
        }
        const remaining = limit - (now - lastCall);
        if (remaining <= 0 || remaining > limit) {
            clearTimeout(timeoutId);
            timeoutId = undefined;
            lastCall = now;
            func(...args);
        } else if (!timeoutId && trailing) {
            timeoutId = setTimeout(() => {
                lastCall = leading ? Date.now() : 0;
                timeoutId = undefined;
                func(...args);
            }, remaining);
        }
    };
    throttledFn.cancel = function() {
        if (timeoutId) {
            clearTimeout(timeoutId);
            timeoutId = undefined;
        }
    };
    return throttledFn;
} // Seeded random function for better tile distribution
function seededRandom(x, y) {
    let seed = x * 73856093 ^ y * 19349663;
    seed = (seed ^ seed >> 13) >>> 0;
    return seed % 1e4 / 1e4;
}
/**
 * Infinite Grid
 *
 * @framerIntrinsicWidth 800
 * @framerIntrinsicHeight 600
 *
 * @framerSupportedLayoutWidth fixed
 * @framerSupportedLayoutHeight fixed
 */
class InfiniteGrid extends Component {
    componentDidMount() {
        this.isComponentMounted = true;
        this.updateGridItems();
        if (typeof window !== "undefined" && this.containerRef.current) {
            this.containerRef.current.addEventListener("wheel", this.handleWheel, {
                passive: false
            });
            this.containerRef.current.addEventListener("touchmove", this.handleTouchMove, {
                passive: false
            }); // Add global mouse event listeners for smooth dragging
            window.addEventListener("mousemove", this.handleGlobalMouseMove);
            window.addEventListener("mouseup", this.handleGlobalMouseUp);
        }
    }
    componentDidUpdate(prevProps) { // Update cached tiles array when tiles prop changes
        if (prevProps.tiles !== this.props.tiles) {
            this.tilesArray = React.Children.toArray(this.props.tiles);
        }
    }
    componentWillUnmount() {
        this.isComponentMounted = false;
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
        }
        this.debouncedUpdateGridItems.cancel();
        this.debouncedStopMoving.cancel();
        if (typeof window !== "undefined") {
            if (this.containerRef.current) {
                this.containerRef.current.removeEventListener("wheel", this.handleWheel);
                this.containerRef.current.removeEventListener("touchmove", this.handleTouchMove);
            } // Clean up global mouse listeners
            window.removeEventListener("mousemove", this.handleGlobalMouseMove);
            window.removeEventListener("mouseup", this.handleGlobalMouseUp);
        }
    }
    render() {
        const {
            offset,
            isDragging,
            gridItems
        } = this.state;
        const {
            gridWidth,
            backgroundColor
        } = this.props;
        let containerWidth = 0;
        let containerHeight = 0;
        if (typeof window !== "undefined" && this.containerRef.current) {
            const rect = this.containerRef.current.getBoundingClientRect();
            containerWidth = rect.width;
            containerHeight = rect.height;
        }
        return /*#__PURE__*/ _jsx("div", {
            ref: this.containerRef,
            style: {
                position: "relative",
                width: "100%",
                height: "100%",
                touchAction: "none",
                overflow: "hidden",
                cursor: isDragging ? "grabbing" : "grab",
                backgroundColor
            },
            onMouseDown: this.handleMouseDown,
            onMouseMove: this.handleMouseMove,
            onMouseUp: this.handleMouseUp,
            onMouseLeave: this.handleMouseUp,
            onTouchStart: this.handleTouchStart,
            onTouchEnd: this.handleTouchEnd,
            onTouchCancel: this.handleTouchEnd,
            children: /*#__PURE__*/ _jsx("div", {
                style: {
                    position: "absolute",
                    inset: 0,
                    transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
                    willChange: "transform"
                },
                children: gridItems.map(item => {
                    const x = item.position.x * gridWidth + containerWidth / 2;
                    const y = item.position.y * this.props.gridHeight + containerHeight / 2;
                    return /*#__PURE__*/ _jsx("div", {
                        style: {
                            position: "absolute",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            userSelect: "none",
                            width: gridWidth,
                            height: this.props.gridHeight,
                            transform: `translate3d(${x}px, ${y}px, 0)`,
                            marginLeft: `-${gridWidth/2}px`,
                            marginTop: `-${this.props.gridHeight/2}px`,
                            willChange: "transform"
                        },
                        children: this.renderGridItem(item.position)
                    }, `${item.position.x}-${item.position.y}`);
                })
            })
        });
    }
    constructor(props) {
        super(props);
        _define_property(this, "containerRef", void 0);
        _define_property(this, "lastPos", void 0);
        _define_property(this, "animationFrame", void 0);
        _define_property(this, "isComponentMounted", void 0);
        _define_property(this, "lastUpdateTime", void 0);
        _define_property(this, "debouncedUpdateGridItems", void 0);
        _define_property(this, "debouncedStopMoving", void 0);
        _define_property(this, "_dragStarted", void 0);
        _define_property(this, "tilesArray", void 0 // Cache tiles array
        );
        _define_property(this, "calculateVisiblePositions", () => {
            if (!this.containerRef.current) return [];
            const rect = this.containerRef.current.getBoundingClientRect();
            const width = rect.width;
            const height = rect.height;
            const cellsX = Math.ceil(width / this.props.gridWidth) + 2 // Add buffer
            ;
            const cellsY = Math.ceil(height / this.props.gridHeight) + 2 // Add buffer
            ;
            const centerX = -Math.round(this.state.offset.x / this.props.gridWidth);
            const centerY = -Math.round(this.state.offset.y / this.props.gridHeight);
            const positions = [];
            const halfCellsX = Math.ceil(cellsX / 2);
            const halfCellsY = Math.ceil(cellsY / 2);
            for (let y = centerY - halfCellsY; y <= centerY + halfCellsY; y++) {
                for (let x = centerX - halfCellsX; x <= centerX + halfCellsX; x++) {
                    positions.push({
                        x,
                        y
                    });
                }
            }
            return positions;
        });
        _define_property(this, "updateGridItems", () => {
            if (!this.isComponentMounted) return;
            const positions = this.calculateVisiblePositions();
            const newItems = positions.map((position, index) => ({
                position,
                tileIndex: index
            }));
            const distanceFromRest = Math.sqrt(this.state.offset.x * this.state.offset.x + this.state.offset.y * this.state.offset.y);
            this.setState({
                gridItems: newItems,
                isMoving: distanceFromRest > 5
            });
            this.debouncedStopMoving();
        });
        _define_property(this, "animate", () => {
            if (!this.isComponentMounted) return;
            const currentTime = performance.now();
            const deltaTime = currentTime - this.lastUpdateTime;
            if (deltaTime >= UPDATE_INTERVAL) {
                const {
                    velocity
                } = this.state;
                const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
                if (speed < MIN_VELOCITY) {
                    this.setState({
                        velocity: {
                            x: 0,
                            y: 0
                        }
                    });
                    return;
                }
                let deceleration = FRICTION;
                if (speed < VELOCITY_THRESHOLD) {
                    deceleration = FRICTION * (speed / VELOCITY_THRESHOLD);
                }
                this.setState(prevState => ({
                    offset: {
                        x: prevState.offset.x + prevState.velocity.x,
                        y: prevState.offset.y + prevState.velocity.y
                    },
                    velocity: {
                        x: prevState.velocity.x * deceleration,
                        y: prevState.velocity.y * deceleration
                    }
                }), this.debouncedUpdateGridItems);
                this.lastUpdateTime = currentTime;
            }
            this.animationFrame = requestAnimationFrame(this.animate);
        });
        _define_property(this, "handleDown", p => {
            if (this.animationFrame) {
                cancelAnimationFrame(this.animationFrame);
            }
            this.setState({
                isDragging: true,
                startPos: {
                    x: p.x - this.state.offset.x,
                    y: p.y - this.state.offset.y
                },
                velocity: {
                    x: 0,
                    y: 0
                }
            });
            this.lastPos = {
                x: p.x,
                y: p.y
            };
        });
        _define_property(this, "handleMove", p => {
            if (!this.state.isDragging) return;
            const currentTime = performance.now();
            const timeDelta = currentTime - this.state.lastMoveTime;
            const rawVelocity = {
                x: (p.x - this.lastPos.x) / (timeDelta || 1),
                y: (p.y - this.lastPos.y) / (timeDelta || 1)
            };
            const velocityHistory = [...this.state.velocityHistory, rawVelocity];
            if (velocityHistory.length > VELOCITY_HISTORY_SIZE) {
                velocityHistory.shift();
            }
            const smoothedVelocity = velocityHistory.reduce((acc, vel) => ({
                x: acc.x + vel.x / velocityHistory.length,
                y: acc.y + vel.y / velocityHistory.length
            }), {
                x: 0,
                y: 0
            });
            this.setState({
                velocity: smoothedVelocity,
                offset: {
                    x: p.x - this.state.startPos.x,
                    y: p.y - this.state.startPos.y
                },
                lastMoveTime: currentTime,
                velocityHistory
            }, this.updateGridItems);
            this.lastPos = {
                x: p.x,
                y: p.y
            };
        });
        _define_property(this, "handleUp", () => {
            this.setState({
                isDragging: false
            });
            this.animationFrame = requestAnimationFrame(this.animate);
        });
        _define_property(this, "handleMouseDown", e => {
            this._dragStarted = false;
            this.handleDown({
                x: e.clientX,
                y: e.clientY
            });
        });
        _define_property(this, "handleMouseMove", e => {
            e.preventDefault();
            if (!this._dragStarted) this._dragStarted = true;
            this.handleMove({
                x: e.clientX,
                y: e.clientY
            });
        });
        _define_property(this, "handleMouseUp", () => {
            this.handleUp();
        });
        _define_property(this, "handleGlobalMouseMove", e => {
            if (!this.state.isDragging) return;
            e.preventDefault();
            if (!this._dragStarted) this._dragStarted = true;
            this.handleMove({
                x: e.clientX,
                y: e.clientY
            });
        });
        _define_property(this, "handleGlobalMouseUp", () => {
            this.handleUp();
        });
        _define_property(this, "handleTouchStart", e => {
            const touch = e.touches[0];
            if (!touch) return;
            this.handleDown({
                x: touch.clientX,
                y: touch.clientY
            });
        });
        _define_property(this, "handleTouchMove", e => {
            const touch = e.touches ? e.touches[0] : e.touches[0];
            if (!touch) return;
            e.preventDefault();
            this.handleMove({
                x: touch.clientX,
                y: touch.clientY
            });
        });
        _define_property(this, "handleTouchEnd", () => {
            this.handleUp();
        });
        _define_property(this, "handleWheel", e => {
            e.preventDefault();
            const deltaX = e.deltaX * this.props.scrollSpeed;
            const deltaY = e.deltaY * this.props.scrollSpeed; // Don't cancel animation frame - let it continue for smooth transitions
            switch (this.props.scrollEffectType) {
                case "smooth":
                    this.setState(prevState => ({
                        offset: {
                            x: prevState.offset.x - deltaX * .5,
                            y: prevState.offset.y - deltaY * .5
                        },
                        velocity: {
                            x: -deltaX * .2,
                            y: -deltaY * .2
                        }
                    }), () => {
                        this.debouncedUpdateGridItems(); // Start animation if not already running
                        if (!this.animationFrame) {
                            this.animationFrame = requestAnimationFrame(this.animate);
                        }
                    });
                    break;
                case "elastic":
                    this.setState(prevState => ({
                        offset: {
                            x: prevState.offset.x - deltaX * .3,
                            y: prevState.offset.y - deltaY * .3
                        },
                        velocity: {
                            x: -deltaX * .4,
                            y: -deltaY * .4
                        }
                    }), () => {
                        this.debouncedUpdateGridItems();
                        if (!this.animationFrame) {
                            this.animationFrame = requestAnimationFrame(this.animate);
                        }
                    });
                    break;
                case "momentum":
                    this.setState(prevState => ({
                        offset: {
                            x: prevState.offset.x - deltaX * .7,
                            y: prevState.offset.y - deltaY * .7
                        },
                        velocity: {
                            x: -deltaX * .6,
                            y: -deltaY * .6
                        }
                    }), () => {
                        this.debouncedUpdateGridItems();
                        if (!this.animationFrame) {
                            this.animationFrame = requestAnimationFrame(this.animate);
                        }
                    });
                    break;
                case "normal":
                default:
                    this.setState(prevState => ({
                        offset: {
                            x: prevState.offset.x - deltaX,
                            y: prevState.offset.y - deltaY
                        },
                        velocity: {
                            x: 0,
                            y: 0
                        }
                    }), this.debouncedUpdateGridItems);
                    break;
            }
        });
        _define_property(this, "renderGridItem", position => {
            const {
                itemPadding,
                borderRadius,
                showBorder,
                borderColor,
                borderWidth,
                hoverEffectType
            } = this.props;
            const isHovered = this.state.hoveredKey === `${position.x}-${position.y}`; // Define hover effects based on type
            let hoverTransform = "none";
            let hoverBoxShadow = "none";
            let transitionDuration = "0.18s";
            if (hoverEffectType !== "none" && isHovered) {
                switch (hoverEffectType) {
                    case "lift":
                        hoverTransform = "translateY(-4px)";
                        hoverBoxShadow = "0 8px 25px rgba(0, 0, 0, 0.15)";
                        break;
                    case "scale":
                        hoverTransform = "scale(1.05)";
                        hoverBoxShadow = "0 4px 15px rgba(0, 0, 0, 0.1)";
                        break;
                    case "glow":
                        hoverTransform = "translateY(-1px)";
                        hoverBoxShadow = "0 0 20px rgba(59, 130, 246, 0.4), 0 4px 15px rgba(0, 0, 0, 0.1)";
                        break;
                    case "bounce":
                        hoverTransform = "translateY(-2px) scale(1.02)";
                        hoverBoxShadow = "0 6px 20px rgba(0, 0, 0, 0.12)";
                        transitionDuration = "0.15s";
                        break;
                    default:
                        break;
                }
            }
            const itemStyle = {
                width: `calc(100% - ${itemPadding*2}px)`,
                height: `calc(100% - ${itemPadding*2}px)`,
                boxSizing: "border-box",
                margin: itemPadding,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                borderRadius,
                border: showBorder ? `${borderWidth}px solid ${borderColor}` : "none",
                overflow: "hidden",
                cursor: "pointer",
                transition: `box-shadow ${transitionDuration} cubic-bezier(.4,0,.2,1), transform ${transitionDuration} cubic-bezier(.4,0,.2,1)`,
                boxShadow: hoverBoxShadow,
                transform: hoverTransform
            };
            const key = `${position.x}-${position.y}`;
            const handleMouseEnter = hoverEffectType !== "none" ? () => this.setState({
                hoveredKey: key
            }) : undefined;
            const handleMouseLeave = hoverEffectType !== "none" ? () => this.setState({
                hoveredKey: undefined
            }) : undefined;
            const handleClick = e => {
                if (this._dragStarted) {
                    e.preventDefault();
                    e.stopPropagation();
                }
            }; // Use cached tiles array
            if (this.tilesArray.length === 0) {
                return /*#__PURE__*/ _jsx("div", {
                    style: itemStyle,
                    draggable: false,
                    onMouseEnter: handleMouseEnter,
                    onMouseLeave: handleMouseLeave,
                    onClick: handleClick
                });
            } // Get base tile index using seeded random
            let tileIndex = Math.floor(seededRandom(position.x, position.y) * this.tilesArray.length); // Try to avoid same tile as immediate neighbors for better distribution
            const neighborOffsets = [{
                dx: -1,
                dy: 0
            }, {
                dx: 0,
                dy: -1
            }, {
                dx: 1,
                dy: 0
            }, {
                dx: 0,
                dy: 1
            }];
            const neighborIndices = neighborOffsets.map(offset => {
                const nx = position.x + offset.dx;
                const ny = position.y + offset.dy;
                return Math.floor(seededRandom(nx, ny) * this.tilesArray.length);
            }); // If current index matches any neighbor, try alternatives
            if (neighborIndices.includes(tileIndex) && this.tilesArray.length > 1) {
                for (let i = 0; i < this.tilesArray.length; i++) {
                    const candidate = (tileIndex + i + 1) % this.tilesArray.length;
                    if (!neighborIndices.includes(candidate)) {
                        tileIndex = candidate;
                        break;
                    }
                }
            }
            const tileContent = this.tilesArray[tileIndex];
            return /*#__PURE__*/ _jsx("div", {
                style: itemStyle,
                draggable: false,
                onMouseEnter: handleMouseEnter,
                onMouseLeave: handleMouseLeave,
                onClick: handleClick,
                children: tileContent
            });
        });
        _define_property(this, "stopMoving", () => {
            if (!this.isComponentMounted) return;
            this.setState({
                isMoving: false
            });
        });
        const offset = {
            x: 0,
            y: 0
        };
        this.state = {
            offset: { ...offset
            },
            startPos: { ...offset
            },
            velocity: {
                x: 0,
                y: 0
            },
            isDragging: false,
            gridItems: [],
            isMoving: false,
            lastMoveTime: 0,
            velocityHistory: [],
            hoveredKey: undefined
        };
        this.containerRef = /*#__PURE__*/ React.createRef();
        this.lastPos = {
            x: 0,
            y: 0
        };
        this.animationFrame = null;
        this.isComponentMounted = false;
        this.lastUpdateTime = 0;
        this.debouncedUpdateGridItems = throttle(this.updateGridItems, UPDATE_INTERVAL, {
            leading: true,
            trailing: true
        });
        this.debouncedStopMoving = debounce(this.stopMoving, 120);
        this._dragStarted = false;
        this.tilesArray = React.Children.toArray(props.tiles);
    }
}
export default InfiniteGrid;
addPropertyControls(InfiniteGrid, {
    tiles: {
        type: ControlType.Slot,
        title: "Frame"
    },
    gridWidth: {
        type: ControlType.Number,
        title: "Grid Width",
        defaultValue: 120,
        min: 50,
        step: 10,
        unit: "px"
    },
    gridHeight: {
        type: ControlType.Number,
        title: "Grid Height",
        defaultValue: 120,
        min: 50,
        step: 10,
        unit: "px"
    },
    scrollSpeed: {
        type: ControlType.Number,
        title: "Scroll Speed",
        defaultValue: 1,
        min: 0,
        max: 1,
        step: .1
    },
    scrollEffectType: {
        type: ControlType.Enum,
        title: "Scroll Effect",
        defaultValue: "normal",
        options: ["normal", "smooth", "elastic", "momentum"],
        optionTitles: ["Normal", "Smooth", "Elastic", "Momentum"]
    },
    itemPadding: {
        type: ControlType.Number,
        title: "Inner Padding",
        defaultValue: 8,
        min: 0,
        step: 1,
        unit: "px"
    },
    hoverEffectType: {
        type: ControlType.Enum,
        title: "Hover Effect Type",
        defaultValue: "lift",
        options: ["none", "lift", "scale", "glow", "bounce"],
        optionTitles: ["None", "Lift", "Scale", "Glow", "Bounce"]
    },
    backgroundColor: {
        type: ControlType.Color,
        title: "Background",
        defaultValue: "#F5F5F5"
    },
    borderRadius: {
        type: ControlType.BorderRadius,
        title: "Radius",
        defaultValue: "8px"
    },
    showBorder: {
        type: ControlType.Boolean,
        title: "Show Border",
        defaultValue: true,
        enabledTitle: "Show",
        disabledTitle: "Hide"
    },
    borderColor: {
        type: ControlType.Color,
        title: "Border Color",
        defaultValue: "#EEEEEE",
        hidden: ({
            showBorder
        }) => !showBorder
    },
    borderWidth: {
        type: ControlType.Number,
        title: "Border Width",
        defaultValue: 1,
        min: 0,
        step: 1,
        unit: "px",
        hidden: ({
            showBorder
        }) => !showBorder
    }
});
export const __FramerMetadata__ = {
    "exports": {
        "default": {
            "type": "reactComponent",
            "name": "InfiniteGrid",
            "slots": ["tiles"],
            "annotations": {
                "framerContractVersion": "1",
                "framerIntrinsicHeight": "600",
                "framerSupportedLayoutWidth": "fixed",
                "framerIntrinsicWidth": "800",
                "framerSupportedLayoutHeight": "fixed"
            }
        },
        "__FramerMetadata__": {
            "type": "variable"
        }
    }
}
//# sourceMappingURL=./InfiniteGrid.map