
/* ==========================================================
   ISHWARI PORTFOLIO — GLOBAL MAGIC ATMOSPHERE
   Cursor glitter + floating particles + scroll interaction
   ========================================================== */

(() => {
    // Prevent duplicate initialization during Vite hot reload.
    if (window.__magicAtmosphere) {
        window.__magicAtmosphere.destroy();
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { alpha: true });

    if (!ctx) return;

    canvas.id = "magic-atmosphere";
    canvas.setAttribute("aria-hidden", "true");

    Object.assign(canvas.style, {
        position: "fixed",
        inset: "0",
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        // zIndex: "9999",
        zIndex: "2147483647",
        display: "block"
    });

    document.body.appendChild(canvas);

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const isMobile = window.matchMedia(
        "(pointer: coarse)"
    ).matches;

    if (reducedMotion.matches) {
        canvas.remove();
        return;
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    let particles = [];
    let lastPointer = null;
    let scrollVelocity = 0;
    let lastScroll = window.scrollY;
    let animationId = null;
    let running = true;

    const MAX_PARTICLES = isMobile ? 65 : 150;

    const lightColors = [
        "#42658F",
        "#E7B7C5",
        "#E76F51",
        "#F5D889",
        "#FFFFFF"
    ];

    const darkColors = [
        "#8DB8E8",
        "#F3BBD0",
        "#FF987B",
        "#F8DB91",
        "#FFFFFF"
    ];

    function isDarkMode() {
        const root = document.documentElement;
        const body = document.body;

        return (
            root.dataset.theme === "dark" ||
            root.classList.contains("dark") ||
            body.classList.contains("dark") ||
            document.querySelector('[data-theme="dark"]') !== null
        );
    }

    function getColors() {
        return isDarkMode() ? darkColors : lightColors;
    }

    function random(min, max) {
        return Math.random() * (max - min) + min;
    }

    function resizeCanvas() {
        width = window.innerWidth;
        height = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);

        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    class Particle {
        constructor(x, y, options = {}) {
            this.x = x;
            this.y = y;

            this.vx = options.vx ?? random(-0.5, 0.5);
            this.vy = options.vy ?? random(-0.7, 0.2);

            this.size = options.size ?? random(1, 3);
            this.life = options.life ?? random(55, 110);
            this.maxLife = this.life;

            this.color =
                options.color ??
                getColors()[Math.floor(random(0, getColors().length))];

            this.type =
                options.type ??
                (Math.random() > 0.7 ? "star" : "dot");

            this.rotation = random(0, Math.PI * 2);
            this.spin = random(-0.025, 0.025);
        }

        update() {
            this.x += this.vx;
            this.y += this.vy - scrollVelocity * 0.025;

            this.rotation += this.spin;

            this.life -= 1;

            this.vx *= 0.99;
            this.vy *= 0.99;
        }

        draw() {
            const opacity = Math.max(
                0,
                Math.min(1, this.life / this.maxLife)
            );

            ctx.save();

            ctx.translate(this.x, this.y);
            ctx.rotate(this.rotation);

            ctx.globalAlpha = opacity;
            ctx.fillStyle = this.color;

            if (this.type === "star") {
                drawStar(this.size * 2.5);
            } else {
                ctx.shadowBlur = 9;
                ctx.shadowColor = this.color;

                ctx.beginPath();
                ctx.arc(0, 0, this.size, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.restore();
        }
    }

    function drawStar(size) {
        ctx.beginPath();

        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI / 4) * i;
            const radius = i % 2 === 0 ? size : size * 0.25;

            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }

        ctx.closePath();
        ctx.fill();
    }

    function addParticle(x, y, options = {}) {
        if (particles.length >= MAX_PARTICLES) {
            particles.shift();
        }

        particles.push(new Particle(x, y, options));
    }

    // Create the permanent ambient background.
    function createAmbientParticles() {
        const count = isMobile ? 35 : 85;

        for (let i = 0; i < count; i++) {
            addParticle(
                random(0, width),
                random(0, height),
                {
                    size: random(0.6, 1.8),
                    life: random(80, 180),
                    vx: random(-0.15, 0.15),
                    vy: random(-0.25, -0.05),
                    type: Math.random() > 0.82 ? "star" : "dot"
                }
            );
        }
    }

    // Cursor trail: sparkle particles follow pointer movement.
    function handlePointerMove(event) {
        if (isMobile) return;

        const x = event.clientX;
        const y = event.clientY;

        if (lastPointer) {
            const dx = x - lastPointer.x;
            const dy = y - lastPointer.y;

            const distance = Math.hypot(dx, dy);

            const amount = Math.min(
                7,
                Math.max(1, Math.floor(distance / 7))
            );

            for (let i = 0; i < amount; i++) {
                const progress = i / amount;

                const px = lastPointer.x + dx * progress;
                const py = lastPointer.y + dy * progress;

                addParticle(px, py, {
                    vx: random(-1.5, 1.5),
                    vy: random(-1.8, 1.2),
                    size: random(1, 3),
                    life: random(30, 75),
                    type: Math.random() > 0.55 ? "star" : "dot"
                });
            }
        }

        lastPointer = { x, y };
    }

    // Scroll creates a soft magical particle burst.
    function handleScroll() {
        const currentScroll = window.scrollY;

        scrollVelocity = currentScroll - lastScroll;
        lastScroll = currentScroll;

        const direction = Math.sign(scrollVelocity);

        if (Math.abs(scrollVelocity) > 2) {
            const count = isMobile ? 1 : 3;

            for (let i = 0; i < count; i++) {
                addParticle(
                    random(0, width),
                    random(0, height),
                    {
                        vx: random(-0.8, 0.8),
                        vy: direction * random(-1.2, 1.2),
                        size: random(1.2, 3),
                        life: random(35, 75),
                        type: "star"
                    }
                );
            }
        }
    }

    function animate() {
        if (!running) return;

        ctx.clearRect(0, 0, width, height);

        scrollVelocity *= 0.92;

        // Keep ambient particles replenished.
        if (particles.length < MAX_PARTICLES * 0.55) {
            addParticle(
                random(0, width),
                height + 5,
                {
                    size: random(0.6, 1.7),
                    life: random(100, 180),
                    vx: random(-0.2, 0.2),
                    vy: random(-0.5, -0.15),
                    type: Math.random() > 0.88 ? "star" : "dot"
                }
            );
        }

        for (let i = particles.length - 1; i >= 0; i--) {
            const particle = particles[i];

            particle.update();
            particle.draw();

            if (
                particle.life <= 0 ||
                particle.y < -20 ||
                particle.x < -30 ||
                particle.x > width + 30 ||
                particle.y > height + 30
            ) {
                particles.splice(i, 1);
            }
        }

        animationId = requestAnimationFrame(animate);
    }

    function handleVisibility() {
        if (document.hidden) {
            cancelAnimationFrame(animationId);
            animationId = null;
        } else if (!animationId) {
            animate();
        }
    }

    function destroy() {
        running = false;

        cancelAnimationFrame(animationId);

        window.removeEventListener(
            "pointermove",
            handlePointerMove
        );

        window.removeEventListener(
            "scroll",
            handleScroll
        );

        window.removeEventListener(
            "resize",
            resizeCanvas
        );

        document.removeEventListener(
            "visibilitychange",
            handleVisibility
        );

        canvas.remove();

        delete window.__magicAtmosphere;
    }

    // Initialize.
    resizeCanvas();
    createAmbientParticles();

    window.addEventListener(
        "pointermove",
        handlePointerMove,
        { passive: true }
    );

    window.addEventListener(
        "scroll",
        handleScroll,
        { passive: true }
    );

    window.addEventListener(
        "resize",
        resizeCanvas
    );

    document.addEventListener(
        "visibilitychange",
        handleVisibility
    );

    window.__magicAtmosphere = { destroy };

    animate();

})();
