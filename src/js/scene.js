/* scene.js — Three.js custom GLSL fluid ink & organic ribbon background.

   Renders continuous, domain-warped liquid ink/smoke forms in light mode and
   deep black with delicate golden fluid ribbons & subtle motes in dark mode.
   hero.js manages lifecycle (visibility, reduced motion, pointer input) and
   controls this module through the object returned by createScene(). */

import {
    Mesh,
    OrthographicCamera,
    PlaneGeometry,
    Scene,
    ShaderMaterial,
    Vector2,
    WebGLRenderer,
} from 'three';

const VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = /* glsl */ `
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform vec2 uMouseVel;
uniform float uMouseStrength;
uniform float uThemeMix;

varying vec2 vUv;

const mat2 OCTAVE_ROT = mat2(0.80, -0.60, 0.60, 0.80);

float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
        value += amp * noise(p);
        p = OCTAVE_ROT * p * 2.02 + vec2(17.1, 31.7);
        amp *= 0.5;
    }
    return value;
}

float goldenMotes(vec2 uv, float scale, float density, float t) {
    vec2 gv = uv * scale;
    vec2 id = floor(gv);
    vec2 f = fract(gv) - 0.5;

    float h1 = hash21(id);
    float h2 = hash21(id + 19.37);

    // Keep only sparse cells
    float present = step(density, h1);
    vec2 offset = vec2(
        sin(t * (0.25 + h2 * 0.35) + h1 * 6.2831),
        cos(t * (0.22 + h1 * 0.31) + h2 * 6.2831)
    ) * 0.28;

    float d = length(f - offset);
    float radius = 0.045 + 0.045 * fract(h1 * 13.7);
    float glow = smoothstep(radius, 0.0, d);
    float pulse = 0.55 + 0.45 * sin(t * (0.7 + h2 * 0.8) + h1 * 12.0);
    return present * glow * pulse;
}

void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) * 1.38;
    vec2 mouseP = uMouse * vec2(aspect, 1.0) * 1.38;

    float t = uTime;

    // Gentle liquid displacement around the pointer
    vec2 d = p - mouseP;
    float dist2 = dot(d, d);
    float falloff = exp(-dist2 * 2.15) * uMouseStrength;
    vec2 swirl = vec2(-d.y, d.x);
    p += d * (-0.11 * falloff) + swirl * (0.13 * falloff) + uMouseVel * (0.16 * falloff);

    // Double domain-warped FBM for organic ink clouds and liquid folding
    vec2 q = vec2(
        fbm(p * 0.82 + vec2(t * 0.042, -t * 0.026)),
        fbm(p * 0.82 + vec2(5.2, 1.3) + vec2(-t * 0.031, t * 0.036))
    );

    vec2 r = vec2(
        fbm(p * 1.06 + 1.58 * q + vec2(1.7, 9.2) + vec2(t * 0.027, t * 0.041)),
        fbm(p * 1.06 + 1.58 * q + vec2(8.3, 2.8) + vec2(-t * 0.034, -t * 0.023))
    );

    float field = fbm(p * 0.90 + 1.48 * r + vec2(t * 0.015, -t * 0.012));

    // Continuous flowing ribbon contours riding inside the warped field
    float waveA = sin(p.x * 1.75 + p.y * 0.90 + r.x * 3.70 + q.y * 1.55 - t * 0.14);
    float waveB = cos(p.y * 1.55 - p.x * 0.85 + r.y * 3.35 - q.x * 1.35 + t * 0.11);

    float foldA = 1.0 - abs(waveA);
    float foldB = 1.0 - abs(waveB);

    float ribbonSoft = clamp(pow(foldA, 2.6) * 0.64 + pow(foldB, 2.8) * 0.48, 0.0, 1.0);
    float ribbonCrest = clamp(pow(foldA, 13.0) * 0.88 + pow(foldB, 15.0) * 0.64, 0.0, 1.0);
    float inkDensity = smoothstep(0.20, 0.82, field * 0.68 + length(r) * 0.24);

    // Gentle readability cushion over the central typography band
    vec2 centerVec = (vUv - vec2(0.5, 0.5)) * vec2(1.0, 1.35);
    float centerCushion = 1.0 - smoothstep(0.12, 0.72, length(centerVec));

    // ---- Light theme: warm paper (#ebe9e4) + soft stone/smoke grey ink ----
    vec3 lightPaper = vec3(0.9216, 0.9137, 0.8941);
    vec3 lightAlabaster = vec3(0.955, 0.949, 0.934);
    vec3 lightStone = vec3(0.822, 0.813, 0.792);
    vec3 lightSmoke = vec3(0.706, 0.696, 0.675);
    vec3 lightCrease = vec3(0.605, 0.596, 0.576);

    vec3 lightCol = mix(lightPaper, lightAlabaster, smoothstep(0.15, 0.75, q.x));
    lightCol = mix(lightCol, lightStone, inkDensity * 0.65);
    lightCol = mix(lightCol, lightSmoke, ribbonSoft * 0.58);
    lightCol = mix(lightCol, lightCrease, ribbonCrest * 0.42);
    // Keep foreground text legibility pristine without flattening the motion
    lightCol = mix(lightCol, lightPaper, centerCushion * 0.28);

    // ---- Dark theme: deep black (#070709) + delicate antique & champagne gold ----
    vec3 darkVoid = vec3(0.0275, 0.0275, 0.0353);
    vec3 darkVelvet = vec3(0.072, 0.070, 0.080);
    vec3 darkBronze = vec3(0.195, 0.148, 0.078);
    vec3 darkGold = vec3(0.755, 0.584, 0.295);
    vec3 darkChampagne = vec3(0.925, 0.796, 0.525);

    vec3 darkCol = mix(darkVoid, darkVelvet, inkDensity * 0.72);
    darkCol = mix(darkCol, darkBronze, ribbonSoft * 0.52);
    darkCol = mix(darkCol, darkGold, ribbonCrest * (0.56 - centerCushion * 0.22));
    darkCol = mix(darkCol, darkChampagne, pow(ribbonCrest, 2.2) * (0.42 - centerCushion * 0.16));

    // Subtle cursor-reactive golden shimmer & ink glow where pointer moves
    darkCol += darkGold * falloff * (0.09 + ribbonSoft * 0.08);
    lightCol = mix(lightCol, lightSmoke, falloff * 0.14 * (0.4 + ribbonSoft * 0.6));

    // Delicate golden dust motes carried along the golden fluid currents
    vec2 moteFlow = p + r * 0.42 + q * 0.25;
    float motes = goldenMotes(moteFlow, 14.0, 0.935, t) * 0.75
                + goldenMotes(moteFlow + vec2(3.7, -2.1), 23.0, 0.955, t * 0.85) * 0.55;
    float moteMask = smoothstep(0.24, 0.82, ribbonSoft * 0.75 + inkDensity * 0.35);
    darkCol += darkChampagne * motes * moteMask * (0.48 - centerCushion * 0.20);

    // Subtle dark vignette for atmospheric depth
    float edgeVignette = smoothstep(0.35, 1.05, length(vUv - 0.5) * 1.45);
    darkCol = mix(darkCol, darkVoid, edgeVignette * 0.42);

    vec3 color = mix(lightCol, darkCol, uThemeMix);

    // Ultra-fine film grain to eliminate 8-bit gradient banding
    float grain = (hash21(vUv * uResolution + fract(t * 0.7) * 53.0) - 0.5) * 0.014;
    color = clamp(color + grain, 0.0, 1.0);

    gl_FragColor = vec4(color, 1.0);
}
`;

export function createScene(container, options = {}) {
    const {
        pixelRatioCap = 2,
        isMobile = false,
        theme = 'light',
    } = options;

    const renderer = new WebGLRenderer({
        alpha: false,
        antialias: !isMobile,
        powerPreference: 'high-performance',
    });

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('role', 'presentation');
    container.append(canvas);

    const scene = new Scene();
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

    let targetThemeMix = theme === 'dark' ? 1 : 0;
    let currentThemeMix = targetThemeMix;

    const uniforms = {
        uTime: { value: 12.0 }, // start on an already-composed organic frame
        uResolution: { value: new Vector2(1, 1) },
        uMouse: { value: new Vector2(0, 0) },
        uMouseVel: { value: new Vector2(0, 0) },
        uMouseStrength: { value: 0 },
        uThemeMix: { value: currentThemeMix },
    };

    const geometry = new PlaneGeometry(2, 2);
    const material = new ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms,
        depthWrite: false,
        depthTest: false,
    });

    const quad = new Mesh(geometry, material);
    quad.frustumCulled = false;
    scene.add(quad);

    let width = 0;
    let height = 0;
    let running = false;
    let disposed = false;
    let rafId = 0;
    let lastFrame = null;

    let pointerActive = false;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let prevMouseX = 0;
    let prevMouseY = 0;
    let idle = 10;
    const IDLE_SECONDS = 2.4;

    function resize() {
        if (disposed) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (!w || !h) return;

        width = w;
        height = h;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioCap));
        renderer.setSize(w, h, false);
        uniforms.uResolution.value.set(w, h);

        if (!running) renderFrame();
    }

    function step(dt, snap) {
        uniforms.uTime.value += dt;
        idle += dt;

        const userActive = pointerActive && idle < IDLE_SECONDS;
        const targetStrength = userActive ? 1 : 0;
        const easeStrength = snap ? 1 : 1 - Math.exp(-(userActive ? 4.5 : 1.4) * dt);
        uniforms.uMouseStrength.value += (targetStrength - uniforms.uMouseStrength.value) * easeStrength;

        const easeMouse = snap ? 1 : 1 - Math.exp(-5.0 * dt);
        const nextX = uniforms.uMouse.value.x + (targetMouseX - uniforms.uMouse.value.x) * easeMouse;
        const nextY = uniforms.uMouse.value.y + (targetMouseY - uniforms.uMouse.value.y) * easeMouse;

        if (dt > 0.0001 && !snap) {
            const vx = (nextX - prevMouseX) / dt;
            const vy = (nextY - prevMouseY) / dt;
            const velEase = 1 - Math.exp(-6.0 * dt);
            uniforms.uMouseVel.value.x += (Math.max(-1.2, Math.min(1.2, vx)) - uniforms.uMouseVel.value.x) * velEase;
            uniforms.uMouseVel.value.y += (Math.max(-1.2, Math.min(1.2, vy)) - uniforms.uMouseVel.value.y) * velEase;
        } else {
            uniforms.uMouseVel.value.multiplyScalar(snap ? 0 : Math.exp(-4.0 * dt));
        }

        prevMouseX = nextX;
        prevMouseY = nextY;
        uniforms.uMouse.value.set(nextX, nextY);

        const themeEase = snap ? 1 : 1 - Math.exp(-7.0 * dt);
        currentThemeMix += (targetThemeMix - currentThemeMix) * themeEase;
        uniforms.uThemeMix.value = currentThemeMix;
    }

    function renderFrame() {
        if (disposed || !width) return;
        step(0, false);
        renderer.render(scene, camera);
    }

    function renderStill() {
        if (disposed || !width) return;
        step(0, true);
        renderer.render(scene, camera);
    }

    function frame(now) {
        if (!running) return;
        rafId = requestAnimationFrame(frame);
        const dt = lastFrame === null ? 0 : Math.min((now - lastFrame) / 1000, 0.05);
        lastFrame = now;
        step(dt, false);
        renderer.render(scene, camera);
    }

    function start() {
        if (running || disposed) return;
        running = true;
        lastFrame = null;
        rafId = requestAnimationFrame(frame);
    }

    function stop() {
        running = false;
        cancelAnimationFrame(rafId);
    }

    function setPointer(x, y) {
        if (!width || !height) return;
        targetMouseX = x / width - 0.5;
        targetMouseY = 0.5 - y / height;
        pointerActive = true;
        idle = 0;
    }

    function releasePointer() {
        pointerActive = false;
    }

    function setTheme(nextTheme) {
        targetThemeMix = nextTheme === 'dark' ? 1 : 0;
        if (!running) {
            currentThemeMix = targetThemeMix;
            uniforms.uThemeMix.value = currentThemeMix;
            renderFrame();
        }
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const onContextLost = (event) => event.preventDefault();
    const onContextRestored = () => renderFrame();
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    resize();

    function dispose() {
        if (disposed) return;
        stop();
        disposed = true;
        resizeObserver.disconnect();
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);
        scene.remove(quad);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        canvas.remove();
    }

    return { start, stop, renderStill, setPointer, releasePointer, setTheme, dispose };
}
