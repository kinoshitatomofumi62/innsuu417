@import "tailwindcss";

body {
    font-family: 'Press Start 2P', cursive;
    background-color: #050505;
    color: #0ff;
    overflow-y: auto;
    user-select: none;
    min-height: 100vh;
}

.scanline {
    background: linear-gradient(
        to bottom,
        rgba(255,255,255,0),
        rgba(255,255,255,0) 50%,
        rgba(0,0,0,0.1) 50%,
        rgba(0,0,0,0.1)
    );
    background-size: 100% 4px;
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: none;
    z-index: 50;
}

.crt-overlay {
    background: radial-gradient(circle, rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.2) 100%);
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: none;
    z-index: 40;
    animation: flicker 0.15s infinite;
}

@keyframes flicker {
    0% { opacity: 0.95; }
    50% { opacity: 1; }
    100% { opacity: 0.96; }
}

.neon-text {
    text-shadow: 0 0 5px #0ff, 0 0 10px #0ff;
}

.neon-pink {
    color: #f0f;
    text-shadow: 0 0 5px #f0f, 0 0 10px #f0f;
}

.pixelated {
    image-rendering: pixelated;
}

::-webkit-scrollbar {
    width: 0px;
    background: transparent;
}
