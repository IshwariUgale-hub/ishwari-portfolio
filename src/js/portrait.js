/* portrait.js — theme-specific interactive portrait system:

   LIGHT THEME:
   - Preserves the original grayscale photograph cleanly (no stippling dots)
   - Renders a delicate translucent white-smoke / soft dissolve veil on cursor
     interaction that gently dissipates back to the normal photograph on leave.

   DARK THEME (two layers, both drawn from the SAME original photo):
   1) The photograph toned in warm gold (deep brown > gold > champagne). This is
      what keeps eyes, nose and mouth exactly as they are.
   2) A controlled layer of fine golden / ivory particles, placed on bright skin
      and facial edges, with a very soft shimmer.
   - On cursor approach both layers dissolve together into the dark background
     through a soft, noise-bent edge, and calmly reform when the cursor leaves. */

import gsap from 'gsap';
import {
    BufferAttribute,
    BufferGeometry,
    Mesh,
    OrthographicCamera,
    PlaneGeometry,
    Points,
    Scene,
    ShaderMaterial,
    Texture,
    Vector2,
    WebGLRenderer,
} from 'three';

let activePortrait = null;

function createSeededRandom(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/* ---------- Light Theme: Delicate White Smoke Dissolve Shader ---------- */

const SMOKE_VERTEX = /* glsl */ `
varying vec2 vUv;

void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const SMOKE_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uAspect;
uniform vec2 uMouse;
uniform float uMouseActive;
uniform float uThemeMix;

varying vec2 vUv;

float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
        u.y
    );
}

float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
        val += amp * noise(p);
        p = p * 2.04 + vec2(11.3, 7.7);
        amp *= 0.5;
    }
    return val;
}

void main() {
    float lightWeight = 1.0 - smoothstep(0.0, 0.5, uThemeMix);
    if (lightWeight < 0.01) discard;

    // Convert UV (bottom-up) to top-down to match uMouse
    vec2 uvTop = vec2(vUv.x, 1.0 - vUv.y);
    vec2 p = uvTop * vec2(uAspect, 1.0) * 3.1;

    float t = uTime * 0.32;
    vec2 q = vec2(
        fbm(p + vec2(t * 0.45, -t * 0.25)),
        fbm(p + vec2(4.2, 1.9) + vec2(-t * 0.30, t * 0.38))
    );
    float wisp = fbm(p + 1.55 * q - vec2(0.0, t * 0.42));

    // Delicate cursor-centered soft white smoke dissolve
    vec2 diff = uvTop - uMouse;
    diff.x *= uAspect;
    float d = length(diff);
    float cursorMask = smoothstep(0.28, 0.02, d + (wisp - 0.5) * 0.14) * uMouseActive;

    // Subtle soft atmospheric edge mist matching the light-mode reference
    vec2 edgeDiff = (uvTop - vec2(0.5, 0.44)) * vec2(1.0, 0.88);
    float edgeDist = length(edgeDiff);
    float edgeMist = smoothstep(0.32, 0.54, edgeDist) * smoothstep(0.68, 0.48, edgeDist) * wisp * 0.34;

    float smokeAlpha = clamp(cursorMask * (0.48 + wisp * 0.42) + edgeMist, 0.0, 0.88);
    // Warm paper-white smoke (#f4f2ee)
    vec3 smokeColor = mix(vec3(0.922, 0.914, 0.894), vec3(0.985, 0.982, 0.975), wisp);

    gl_FragColor = vec4(smokeColor, smokeAlpha * lightWeight);
}
`;

/* ---------- Dark Theme: shared "fluid dissolve" maths ----------
   Used by BOTH the photo layer and the particle layer, so they fade together.
   Returns 0 (fully visible) to 1 (fully dissolved) around the cursor.
   The edge is bent by slow, soft noise so it feels like mist, not a hard circle. */

const DISSOLVE_GLSL = /* glsl */ `
float dsHash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

float dsNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(dsHash(i), dsHash(i + vec2(1.0, 0.0)), u.x),
        mix(dsHash(i + vec2(0.0, 1.0)), dsHash(i + vec2(1.0, 1.0)), u.x),
        u.y
    );
}

// uvTop: (0,0) is the top-left of the portrait. jitter staggers individual particles.
float dissolveAt(vec2 uvTop, float jitter) {
    vec2 diff = uvTop - uMouse;
    diff.x *= uAspect;
    float d = length(diff);

    vec2 q = uvTop * vec2(uAspect, 1.0);
    float n = dsNoise(q * 4.5 + vec2(uTime * 0.16, -uTime * 0.11)) * 0.65
            + dsNoise(q * 10.0 - vec2(uTime * 0.09, uTime * 0.07)) * 0.35;

    // The clear zone widens a little as the cursor settles in, then shrinks as it leaves
    float radius = mix(0.13, 0.26, uMouseActive);
    float reach = d + (n - 0.5) * 0.11 + jitter;
    return (1.0 - smoothstep(radius * 0.15, radius, reach)) * uMouseActive;
}
`;

/* ---------- Dark Theme layer 1: the photograph, toned in warm gold ----------
   This is what keeps the face recognisable: it is the SAME photo, mapped to a
   deep-brown -> gold -> champagne ramp, so eyes, nose and mouth keep their exact
   shape. A tiny unsharp mask crisps the facial detail. */

const PHOTO_VERTEX = /* glsl */ `
varying vec2 vUv;

void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const PHOTO_FRAGMENT = /* glsl */ `
uniform sampler2D uPhoto;
uniform float uPhotoReady;
uniform float uTime;
uniform float uAspect;
uniform vec2 uMouse;
uniform float uMouseActive;
uniform float uThemeMix;

varying vec2 vUv;

${DISSOLVE_GLSL}

void main() {
    float darkWeight = smoothstep(0.35, 0.95, uThemeMix);
    if (darkWeight < 0.01 || uPhotoReady < 0.5) discard;

    vec2 uvTop = vec2(vUv.x, 1.0 - vUv.y);

    // The texture is uploaded with premultiplied alpha, so un-premultiply for brightness
    vec4 tex = texture2D(uPhoto, vUv);
    float a = tex.a;
    float lum = clamp(tex.r / max(a, 0.004), 0.0, 1.0);

    // Unsharp mask: brightness minus its local average = facial detail
    vec2 px = vec2(1.0 / 675.0, 1.0 / 779.0) * 2.4;
    float blur = 0.25 * (
        texture2D(uPhoto, vUv + vec2( px.x,  px.y)).r +
        texture2D(uPhoto, vUv + vec2(-px.x,  px.y)).r +
        texture2D(uPhoto, vUv + vec2( px.x, -px.y)).r +
        texture2D(uPhoto, vUv + vec2(-px.x, -px.y)).r
    );
    float detail = (tex.r - blur) / max(a, 0.2);

    float t = clamp((lum - 0.03) / 0.92, 0.0, 1.0);
    t = clamp(pow(t, 0.86) + detail * 1.0, 0.0, 1.0);

    vec3 shadow = vec3(0.085, 0.068, 0.052);
    vec3 low = vec3(0.30, 0.235, 0.150);
    vec3 gold = vec3(0.68, 0.545, 0.335);
    vec3 ivory = vec3(0.95, 0.885, 0.74);

    vec3 col = mix(shadow, low, smoothstep(0.0, 0.34, t));
    col = mix(col, gold, smoothstep(0.30, 0.66, t));
    col = mix(col, ivory, smoothstep(0.64, 1.0, t));
    col *= 0.68; // keep the photo a little below the particles so they still read as sparkle

    // Same soft silhouette as the particles (and the light theme photo)
    vec2 rd = vec2((uvTop.x - 0.5) * 2.0 * 1.04, (uvTop.y - 0.43) * 2.0 * 0.86);
    float radialFade = 1.0 - pow(clamp((length(rd) - 0.64) / 0.42, 0.0, 1.0), 1.5);
    float bottomFade = 1.0 - pow(clamp((uvTop.y - 0.66) / 0.32, 0.0, 1.0), 1.35);
    float fade = a * radialFade * bottomFade;

    // Fluid dissolve around the cursor
    float vis = 1.0 - 0.96 * dissolveAt(uvTop, 0.0);

    // A very soft warm glow behind the head and shoulders, only inside the portrait
    vec2 gd = (uvTop - vec2(0.5, 0.40)) * vec2(1.0, 0.9);
    float glow = exp(-pow(length(gd) / 0.34, 2.0));
    float glowA = glow * 0.10 * radialFade * bottomFade * vis;
    vec3 glowCol = vec3(0.55, 0.42, 0.22);

    float photoA = fade * 0.82 * vis;
    float A = photoA + glowA * (1.0 - photoA);
    vec3 C = (col * photoA + glowCol * glowA * (1.0 - photoA)) / max(A, 0.0001);

    // Tiny dither so the dark gradients never band
    C += (dsHash(gl_FragCoord.xy) - 0.5) / 255.0;

    gl_FragColor = vec4(C, A * darkWeight);
}
`;

/* ---------- Dark Theme layer 2: fine golden & ivory particles ----------
   Particles sit on top of the photo layer. They are placed where the face is
   bright and where features have edges, so they sharpen the portrait instead
   of hiding it. */

const STIPPLE_VERTEX = /* glsl */ `
attribute vec2 aHome;
attribute float aLum;
attribute float aEdge;
attribute float aFade;
attribute float aSeed;

uniform float uTime;
uniform float uPixelRatio;
uniform float uAspect;
uniform vec2 uMouse;
uniform float uMouseActive;
uniform float uThemeMix;
uniform float uPointScale;

varying float vLum;
varying float vEdge;
varying float vFade;
varying float vSeed;
varying float vDissolve;

${DISSOLVE_GLSL}

void main() {
    vec2 uv = aHome;

    // Each particle dissolves slightly earlier or later than its neighbours (aSeed),
    // which gives a soft, granular fade instead of a hard circle.
    float dissolve = dissolveAt(uv, (aSeed - 0.5) * 0.07);

    // Sub-pixel breathing, far too small to distort the face
    float ph = aSeed * 43.98;
    vec2 breathe = vec2(sin(uTime * 0.45 + ph), cos(uTime * 0.38 + ph * 1.3)) * 0.0011;

    // As a particle fades it rises a few pixels, like dust
    vec2 lift = vec2((aSeed - 0.5) * 0.003, -0.005) * dissolve;

    vec2 posUv = uv + breathe + lift;
    gl_Position = vec4(posUv.x * 2.0 - 1.0, (1.0 - posUv.y) * 2.0 - 1.0, 0.0, 1.0);

    float tone = smoothstep(0.08, 0.95, aLum);
    float size = (1.05 + tone * 0.6 + aEdge * 0.35) * uPointScale * (1.0 - dissolve * 0.35);
    gl_PointSize = clamp(size * uPixelRatio, 1.0, 2.2 * uPixelRatio);

    vLum = aLum;
    vEdge = aEdge;
    vFade = aFade;
    vSeed = aSeed;
    vDissolve = dissolve;
}
`;

const STIPPLE_FRAGMENT = /* glsl */ `
uniform float uThemeMix;
uniform float uTime;

varying float vLum;
varying float vEdge;
varying float vFade;
varying float vSeed;
varying float vDissolve;

void main() {
    float darkWeight = smoothstep(0.35, 0.95, uThemeMix);
    if (darkWeight < 0.01) discard;

    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float circle = 1.0 - smoothstep(0.12, 0.5, r);

    float tone = smoothstep(0.10, 0.92, vLum);
    float structure = clamp(tone * 0.9 + vEdge * 0.35, 0.0, 1.0);

    // Warm gold in the mid-tones, champagne ivory in the highlights
    vec3 color = mix(vec3(0.74, 0.58, 0.34), vec3(0.98, 0.92, 0.78), smoothstep(0.25, 0.90, structure));

    // A slow, gentle shimmer (never a flash)
    float twinkle = 0.84 + 0.16 * sin(uTime * (0.5 + vSeed * 1.1) + vSeed * 53.0);

    float alpha = (0.28 + structure * 0.66) * circle * vFade * (1.0 - vDissolve) * twinkle * darkWeight;
    if (alpha < 0.012) discard;

    gl_FragColor = vec4(color, alpha);
}
`;

export function initPortrait() {
    if (activePortrait) activePortrait.destroy();

    const stage = document.querySelector('[data-about-stage]');
    const portraitWrap = stage?.querySelector('[data-stage-portrait]');
    const container = stage?.querySelector('[data-portrait-stage]');
    const hiEl = stage?.querySelector('[data-stage-hi]');
    const nameEl = stage?.querySelector('[data-stage-name]');

    if (!stage || !portraitWrap || !container) return null;

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileQuery = window.matchMedia('(max-width: 767px), (pointer: coarse)');
    const root = document.documentElement;

    const canParallax = () => !reducedQuery.matches && !mobileQuery.matches;
    const hiXTo = hiEl ? gsap.quickTo(hiEl, 'x', { duration: 0.7, ease: 'power3.out' }) : null;
    const hiYTo = hiEl ? gsap.quickTo(hiEl, 'y', { duration: 0.7, ease: 'power3.out' }) : null;
    const nameXTo = nameEl ? gsap.quickTo(nameEl, 'x', { duration: 0.65, ease: 'power3.out' }) : null;
    const nameYTo = nameEl ? gsap.quickTo(nameEl, 'y', { duration: 0.65, ease: 'power3.out' }) : null;

    let renderer = null;
    let scene = null;
    let camera = null;
    let smokeMesh = null;
    let smokeGeo = null;
    let smokeMat = null;
    let points = null;
    let stippleGeo = null;
    let stippleMat = null;
    let photoMesh = null;
    let photoMat = null;
    let photoTexture = null;
    let canvas = null;

    let width = 0;
    let height = 0;
    let running = false;
    let inView = false;
    let tabVisible = !document.hidden;
    let destroyed = false;
    let rafId = 0;
    let lastTime = 0;
    let stillDrawn = false;

    let targetThemeMix = root.getAttribute('data-theme') === 'dark' ? 1 : 0;
    let currentThemeMix = targetThemeMix;

    let pointerActive = false;
    let targetMouseX = 0.5;
    let targetMouseY = 0.5;
    let idle = 10;

    let sourceImage = null;

    const uniforms = {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uAspect: { value: 675 / 779 },
        uMouse: { value: new Vector2(0.5, 0.5) },
        uMouseActive: { value: 0 },
        uThemeMix: { value: currentThemeMix },
        uPointScale: { value: 1 },
        uPhoto: { value: null },
        uPhotoReady: { value: 0 },
    };

    function setupWebGL() {
        try {
            renderer = new WebGLRenderer({
                alpha: true,
                antialias: !mobileQuery.matches,
                powerPreference: 'high-performance',
            });
            renderer.setClearColor(0x000000, 0);
            canvas = renderer.domElement;
            canvas.style.display = 'block';
            canvas.style.width = '100%';
            canvas.style.height = '100%';
            canvas.setAttribute('aria-hidden', 'true');
            container.append(canvas);

            scene = new Scene();
            camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

            // Light-mode white smoke quad
            smokeGeo = new PlaneGeometry(2, 2);
            smokeMat = new ShaderMaterial({
                vertexShader: SMOKE_VERTEX,
                fragmentShader: SMOKE_FRAGMENT,
                uniforms,
                transparent: true,
                depthWrite: false,
                depthTest: false,
            });
            smokeMesh = new Mesh(smokeGeo, smokeMat);
            smokeMesh.frustumCulled = false;
            smokeMesh.renderOrder = 0;
            scene.add(smokeMesh);

            // Dark-mode photo layer (shares the same full-screen quad)
            photoMat = new ShaderMaterial({
                vertexShader: PHOTO_VERTEX,
                fragmentShader: PHOTO_FRAGMENT,
                uniforms,
                transparent: true,
                depthWrite: false,
                depthTest: false,
            });
            photoMesh = new Mesh(smokeGeo, photoMat);
            photoMesh.frustumCulled = false;
            photoMesh.renderOrder = 1;
            scene.add(photoMesh);

            portraitWrap.classList.add('is-webgl');
            return true;
        } catch (error) {
            portraitWrap.classList.remove('is-webgl');
            return false;
        }
    }

    function createPhotoTexture(img) {
        if (destroyed || !renderer) return;
        if (photoTexture) photoTexture.dispose();

        // Premultiplied upload: soft transparent edges filter cleanly with no grey fringe
        photoTexture = new Texture(img);
        photoTexture.premultiplyAlpha = true;
        photoTexture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        photoTexture.needsUpdate = true;

        uniforms.uPhoto.value = photoTexture;
        uniforms.uPhotoReady.value = 1;
    }

    function buildStippleGeometry(img) {
        if (destroyed || !scene) return;

        const sampleW = 360;
        const sampleH = Math.round((img.naturalHeight / img.naturalWidth) * sampleW);

        const off = document.createElement('canvas');
        off.width = sampleW;
        off.height = sampleH;
        const octx = off.getContext('2d', { willReadFrequently: true });
        if (!octx) return;

        octx.drawImage(img, 0, 0, sampleW, sampleH);
        const data = octx.getImageData(0, 0, sampleW, sampleH).data;

        // Pre-compute brightness, opacity and edge strength for every sample pixel
        const total = sampleW * sampleH;
        const lumArr = new Float32Array(total);
        const alphaArr = new Float32Array(total);
        for (let i = 0; i < total; i++) {
            lumArr[i] = data[i * 4] / 255;
            alphaArr[i] = data[i * 4 + 3] / 255;
        }

        const clampX = (x) => Math.max(0, Math.min(sampleW - 1, x));
        const clampY = (y) => Math.max(0, Math.min(sampleH - 1, y));
        const lumAt = (x, y) => lumArr[clampY(y) * sampleW + clampX(x)];
        const alphaAt = (x, y) => alphaArr[clampY(y) * sampleW + clampX(x)];

        const edgeArr = new Float32Array(total);
        for (let y = 0; y < sampleH; y++) {
            for (let x = 0; x < sampleW; x++) {
                const gx =
                    -lumAt(x - 1, y - 1) + lumAt(x + 1, y - 1) -
                    2 * lumAt(x - 1, y) + 2 * lumAt(x + 1, y) -
                    lumAt(x - 1, y + 1) + lumAt(x + 1, y + 1);
                const gy =
                    -lumAt(x - 1, y - 1) - 2 * lumAt(x, y - 1) - lumAt(x + 1, y - 1) +
                    lumAt(x - 1, y + 1) + 2 * lumAt(x, y + 1) + lumAt(x + 1, y + 1);
                edgeArr[y * sampleW + x] = Math.min(1, Math.hypot(gx, gy) * 0.7);
            }
        }

        const smooth = (a, b, v) => {
            const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
            return t * t * (3 - 2 * t);
        };

        // Controlled density: far fewer particles than before, placed where they help.
        // A jittered grid keeps the spacing even, and each cell is kept with a
        // probability that is higher in bright areas and on facial edges.
        const isMobile = mobileQuery.matches;
        const targetCount = isMobile ? 4800 : 14500;
        const cols = isMobile ? 220 : 300;
        const rows = Math.round(cols * (sampleH / sampleW));
        const rand = createSeededRandom(202631);

        const cu = [];
        const cv = [];
        const clum = [];
        const cedge = [];
        const cfade = [];
        const cprob = [];
        let probSum = 0;

        for (let gy = 0; gy < rows; gy++) {
            for (let gx = 0; gx < cols; gx++) {
                const u = (gx + 0.1 + rand() * 0.8) / cols;
                const v = (gy + 0.1 + rand() * 0.8) / rows;

                const sx = Math.min(sampleW - 1, Math.floor(u * sampleW));
                const sy = Math.min(sampleH - 1, Math.floor(v * sampleH));
                const a = alphaArr[sy * sampleW + sx];
                if (a < 0.06) continue;

                // Same soft silhouette as the photo layer, so particles never stray outside it
                const dx = (u - 0.5) * 2.0;
                const dy = (v - 0.43) * 2.0;
                const radial = Math.hypot(dx * 1.04, dy * 0.86);
                const radialFade = 1 - Math.pow(Math.max(0, Math.min(1, (radial - 0.64) / 0.42)), 1.5);
                const bottomFade = 1 - Math.pow(Math.max(0, Math.min(1, (v - 0.66) / 0.32)), 1.35);
                const fade = a * radialFade * bottomFade;
                if (fade < 0.05) continue;

                const lum = lumArr[sy * sampleW + sx];
                const edge = edgeArr[sy * sampleW + sx];
                const tone = smooth(0.08, 0.95, lum);

                // Bright skin gets the most particles, dark hair and pupils very few,
                // and edges (eyes, brows, lips, jaw) get a boost so features stay crisp.
                const weight = fade * (0.14 + 0.86 * Math.pow(tone, 1.2)) * (1 + 0.9 * edge);

                cu.push(u);
                cv.push(v);
                clum.push(lum);
                cedge.push(edge);
                cfade.push(fade);
                cprob.push(weight);
                probSum += weight;
            }
        }

        // Scale probabilities so we land close to the target particle count
        const scale = probSum > 0 ? targetCount / probSum : 0;

        const homes = [];
        const lums = [];
        const edges = [];
        const fades = [];
        const seeds = [];

        for (let i = 0; i < cprob.length; i++) {
            if (rand() > cprob[i] * scale) continue;
            homes.push(cu[i], cv[i]);
            lums.push(clum[i]);
            edges.push(cedge[i]);
            fades.push(cfade[i]);
            seeds.push(rand());
        }

        const count = lums.length;
        const positions = new Float32Array(count * 3);

        if (stippleGeo) stippleGeo.dispose();
        if (stippleMat) stippleMat.dispose();
        if (points) scene.remove(points);

        stippleGeo = new BufferGeometry();
        stippleGeo.setAttribute('position', new BufferAttribute(positions, 3));
        stippleGeo.setAttribute('aHome', new BufferAttribute(new Float32Array(homes), 2));
        stippleGeo.setAttribute('aLum', new BufferAttribute(new Float32Array(lums), 1));
        stippleGeo.setAttribute('aEdge', new BufferAttribute(new Float32Array(edges), 1));
        stippleGeo.setAttribute('aFade', new BufferAttribute(new Float32Array(fades), 1));
        stippleGeo.setAttribute('aSeed', new BufferAttribute(new Float32Array(seeds), 1));

        stippleMat = new ShaderMaterial({
            vertexShader: STIPPLE_VERTEX,
            fragmentShader: STIPPLE_FRAGMENT,
            uniforms,
            transparent: true,
            depthTest: false,
            depthWrite: false,
        });

        points = new Points(stippleGeo, stippleMat);
        points.frustumCulled = false;
        points.renderOrder = 2; // above the photo layer
        scene.add(points);

        renderOnce();
    }

    function resize() {
        if (destroyed || !renderer) return;
        const rect = container.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        width = rect.width;
        height = rect.height;
        const pr = Math.min(window.devicePixelRatio || 1, mobileQuery.matches ? 1.5 : 2);
        renderer.setPixelRatio(pr);
        renderer.setSize(width, height, false);

        uniforms.uPixelRatio.value = pr;
        uniforms.uAspect.value = width / Math.max(height, 1);
        uniforms.uPointScale.value = Math.min(Math.max(width / 440, 0.78), 1.15);

        if (!running) renderOnce();
    }

    function step(dt, snap) {
        uniforms.uTime.value += dt;
        idle += dt;

        // Slower in (about 0.5s) and slower out (about 1.5s) than before, so the dissolve
        // feels fluid and the portrait reforms gradually instead of snapping back.
        const userActive = pointerActive && idle < 2.4 && !reducedQuery.matches;
        const targetActive = userActive ? 1 : 0;
        const activeEase = snap ? 1 : 1 - Math.exp(-(userActive ? 4.2 : 1.5) * dt);
        uniforms.uMouseActive.value += (targetActive - uniforms.uMouseActive.value) * activeEase;

        const mouseEase = snap ? 1 : 1 - Math.exp(-8 * dt);
        uniforms.uMouse.value.x += (targetMouseX - uniforms.uMouse.value.x) * mouseEase;
        uniforms.uMouse.value.y += (targetMouseY - uniforms.uMouse.value.y) * mouseEase;

        const themeEase = snap ? 1 : 1 - Math.exp(-9 * dt);
        currentThemeMix += (targetThemeMix - currentThemeMix) * themeEase;
        uniforms.uThemeMix.value = currentThemeMix;
    }

    function renderOnce() {
        if (destroyed || !renderer || !scene || !camera || !width) return;
        step(0, true);
        renderer.render(scene, camera);
    }

    function frame(now) {
        if (!running || destroyed) return;
        rafId = requestAnimationFrame(frame);
        const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
        lastTime = now;
        step(dt, false);
        renderer.render(scene, camera);
    }

    function start() {
        if (running || destroyed || !renderer) return;
        running = true;
        lastTime = 0;
        rafId = requestAnimationFrame(frame);
    }

    function stop() {
        running = false;
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
    }

    function sync() {
        if (destroyed) return;
        if (reducedQuery.matches) {
            stop();
            pointerActive = false;
            hiXTo?.(0);
            hiYTo?.(0);
            nameXTo?.(0);
            nameYTo?.(0);
            if (!stillDrawn) {
                renderOnce();
                stillDrawn = true;
            }
            return;
        }

        stillDrawn = false;
        if (inView && tabVisible) start();
        else {
            stop();
            pointerActive = false;
        }
    }

    const onStageMove = (event) => {
        if (event.pointerType === 'touch' || reducedQuery.matches) return;

        if (canParallax()) {
            const sRect = stage.getBoundingClientRect();
            const nx = (event.clientX - sRect.left) / Math.max(sRect.width, 1) - 0.5;
            const ny = (event.clientY - sRect.top) / Math.max(sRect.height, 1) - 0.5;
            hiXTo?.(nx * 10);
            hiYTo?.(ny * 7);
            nameXTo?.(nx * 14);
            nameYTo?.(ny * 8);
        }

        const cRect = container.getBoundingClientRect();
        const u = (event.clientX - cRect.left) / Math.max(cRect.width, 1);
        const v = (event.clientY - cRect.top) / Math.max(cRect.height, 1);
        if (u >= -0.1 && u <= 1.1 && v >= -0.1 && v <= 1.1) {
            targetMouseX = u;
            targetMouseY = v;
            pointerActive = true;
            idle = 0;
        } else {
            pointerActive = false;
        }
    };

    const onStageLeave = () => {
        pointerActive = false;
        hiXTo?.(0);
        hiYTo?.(0);
        nameXTo?.(0);
        nameYTo?.(0);
    };

    const onThemeChange = (event) => {
        targetThemeMix = (event.detail?.theme || root.getAttribute('data-theme')) === 'dark' ? 1 : 0;
        if (!running) {
            currentThemeMix = targetThemeMix;
            uniforms.uThemeMix.value = currentThemeMix;
            renderOnce();
        }
    };

    const onVisibilityChange = () => {
        tabVisible = !document.hidden;
        sync();
    };

    const onMobileChange = () => {
        if (sourceImage) buildStippleGeometry(sourceImage);
        resize();
    };

    const hasWebGL = setupWebGL();
    let resizeObserver = null;
    let io = null;

    if (hasWebGL) {
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(container);

        if ('IntersectionObserver' in window) {
            io = new IntersectionObserver(
                (entries) => {
                    inView = entries[entries.length - 1].isIntersecting;
                    sync();
                },
                { threshold: 0 }
            );
            io.observe(stage);
        } else {
            inView = true;
        }

        sourceImage = new Image();
        sourceImage.decoding = 'async';
        sourceImage.src = '/images/ishwari-portrait.png';
        sourceImage.addEventListener(
            'load',
            () => {
                if (!destroyed) {
                    createPhotoTexture(sourceImage);
                    buildStippleGeometry(sourceImage);
                    resize();
                    sync();
                }
            },
            { once: true }
        );
    }

    stage.addEventListener('pointermove', onStageMove, { passive: true });
    stage.addEventListener('pointerleave', onStageLeave);
    window.addEventListener('themechange', onThemeChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedQuery.addEventListener('change', sync);
    mobileQuery.addEventListener('change', onMobileChange);

    resize();
    sync();

    function destroy() {
        if (destroyed) return;
        destroyed = true;
        stop();
        resizeObserver?.disconnect();
        io?.disconnect();
        stage.removeEventListener('pointermove', onStageMove);
        stage.removeEventListener('pointerleave', onStageLeave);
        window.removeEventListener('themechange', onThemeChange);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        reducedQuery.removeEventListener('change', sync);
        mobileQuery.removeEventListener('change', onMobileChange);
        if (smokeMesh && scene) scene.remove(smokeMesh);
        if (points && scene) scene.remove(points);
        if (photoMesh && scene) scene.remove(photoMesh);
        smokeGeo?.dispose();
        smokeMat?.dispose();
        photoMat?.dispose();
        photoTexture?.dispose();
        stippleGeo?.dispose();
        stippleMat?.dispose();
        renderer?.dispose();
        renderer?.forceContextLoss();
        canvas?.remove();
        portraitWrap.classList.remove('is-webgl');
        activePortrait = null;
    }

    activePortrait = { destroy };
    return activePortrait;
}