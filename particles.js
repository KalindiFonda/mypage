// The moving background of the page, drawn on one canvas that covers the screen.
//
// Fish (the default): small red fish that live in the sea only, from the lower edge of the sunset photo
// all the way down the page. They drift away from the cursor, and a click on one counts it.
// Dots (?fun=dots): the red dots of the old page, floating over the whole screen.
//
// The address can switch things: ?fun=dots (dots on the still sunset), ?fun=fish (fish on the still
// sunset, no dive), ?fun=off (nothing moves). With nothing given it is fish and the dive.

const FRAME = 1000 / 60;   // speeds are written per frame of a 60 Hz screen
// The sunset photo is 4032 x 3024 and its waterline is 74% of the way down. The photo fills the first
// screen and is cropped around its middle, so where the waterline lands depends on the screen's shape.
const PHOTO = { width: 4032, height: 3024, waterline: 0.742 };
const FISH_PER_SCREEN = 26;   // on a screen 1300 wide or more

function horizon() {
    const scale = Math.max(window.innerWidth / PHOTO.width, window.innerHeight / PHOTO.height);
    const shown = PHOTO.height * scale;
    return (window.innerHeight - shown) / 2 + PHOTO.waterline * shown;
}

class SimpleParticles {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        this.particles = [];
        this.options = {
            particleCount: 60,
            color: '#d80000',
            minSize: 2,
            maxSize: 10,
            baseSpeed: 0.1,
            fish: false,
            dive: false,   // true when the background scrolls with the page, so the fish do too
            ...options
        };
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.init();
        requestAnimationFrame((t) => this.animate(t));
    }

    init() {
        const s = this.canvas.style;
        s.position = 'fixed';
        s.top = '0';
        s.left = '0';
        s.pointerEvents = 'none';
        s.zIndex = '0';
        this.container.appendChild(this.canvas);
        this.resize();
        if (this.options.fish) this.watchFish();

        let timer = null;
        const later = () => {
            clearTimeout(timer);
            timer = setTimeout(() => this.resize(), 150);
        };
        window.addEventListener('resize', later);
        window.addEventListener('load', later);   // the page is taller once fonts and pictures are in
    }

    // The canvas is as big as the screen. The fish have more room than that: the whole sea.
    resize() {
        // setting the size wipes the canvas, so only do it when the size really changed
        if (this.canvas.width !== window.innerWidth || this.canvas.height !== window.innerHeight) {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
        }
        if (this.options.fish) {
            // with the dive the fish start under the sunset photo, where the drawn water begins;
            // on the still sunset they start at the photo's waterline
            this.top = this.options.dive ? window.innerHeight : horizon();
            this.bottom = this.options.dive ? document.documentElement.scrollHeight : window.innerHeight;
            // fewer on a narrow screen, so a phone is not crowded
            const screens = (this.bottom - this.top) / window.innerHeight;
            const narrow = Math.min(1, window.innerWidth / 1300);
            this.wanted = Math.max(8, Math.round(FISH_PER_SCREEN * screens * narrow));
        } else {
            this.wanted = this.options.particleCount;
        }
        if (this.options.fish) {
            this.particles.forEach(f => {
                if (f.y < this.top || f.y > this.bottom) f.y = this.top + Math.random() * (this.bottom - this.top);
            });
        }
        while (this.particles.length < this.wanted) this.createParticle();
        this.particles.length = this.wanted;
    }

    createParticle() {
        const speed = this.options.baseSpeed * (Math.random() * 0.9 + 0.3);
        const p = {
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            vx: (Math.random() - 0.5) * speed,
            vy: (Math.random() - 0.5) * speed,
            maxSpeed: speed,
            size: Math.random() * (this.options.maxSize - this.options.minSize) + this.options.minSize,
            opacity: Math.random(),
            opacityDirection: Math.random() > 0.5 ? 1 : -1,
            opacitySpeed: Math.random() * 0.002 + 0.001
        };
        if (this.options.fish) {
            // a fish swims sideways, slowly, somewhere in the sea
            p.size = Math.random() * 9 + 9;
            p.dir = Math.random() > 0.5 ? 1 : -1;
            p.maxSpeed = speed * 0.8;
            p.vx = p.dir * p.maxSpeed;
            p.vy = 0;
            p.y = this.top + Math.random() * (this.bottom - this.top);
            p.opacity = 0.85;
            p.px = 0;   // the push away from the cursor
            p.py = 0;
        }
        this.particles.push(p);
    }

    // how far the page is scrolled, when the fish scroll with it
    offset() {
        return this.options.dive ? window.scrollY : 0;
    }

    updateDot(p, dt) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        // slight random changes of direction, within the dot's own top speed
        p.vx += (Math.random() - 0.5) * 0.02;
        p.vy += (Math.random() - 0.5) * 0.02;
        const max = p.maxSpeed * 1.5;
        p.vx = Math.max(-max, Math.min(max, p.vx));
        p.vy = Math.max(-max, Math.min(max, p.vy));
        // fade in and out
        p.opacity += p.opacityDirection * p.opacitySpeed * dt;
        if (p.opacity <= 0 || p.opacity >= 1) {
            p.opacityDirection *= -1;
            p.opacity = Math.max(0, Math.min(1, p.opacity));
        }
        // leave on one side, come back on the other
        const w = this.canvas.width, h = this.canvas.height;
        if (p.x < -p.size) p.x = w + p.size;
        if (p.x > w + p.size) p.x = -p.size;
        if (p.y < -p.size) p.y = h + p.size;
        if (p.y > h + p.size) p.y = -p.size;
    }

    updateFish(f, dt) {
        f.x += (f.vx + f.px) * dt;
        f.y += (f.vy + f.py) * dt;
        // keep swimming the way it faces, with a small wobble up and down
        f.vx += (f.dir * f.maxSpeed - f.vx) * 0.02 * dt;
        f.vy += (Math.random() - 0.5) * 0.006 - f.vy * 0.02 * dt;
        // stay in the sea: turn back down under the surface, and back up from the bottom
        if (f.y < this.top + f.size) f.vy += 0.01 * dt;
        if (f.y > this.bottom - f.size) f.vy -= 0.01 * dt;
        // a slow drift away from the cursor, so a fish can still be clicked
        f.px *= Math.pow(0.94, dt);
        f.py *= Math.pow(0.94, dt);
        if (this.mouse) {
            const dx = f.x - this.mouse.x, dy = f.y - (this.mouse.y + this.offset()), d = Math.hypot(dx, dy);
            if (d < 70 && d > 0 && Math.hypot(f.px, f.py) < 0.5) {
                f.px += (dx / d) * 0.05 * dt;
                f.py += (dy / d) * 0.05 * dt;
            }
        }
        // a counted fish fades out and comes back in from the side as a new one
        f.opacity = f.counted ? Math.max(0, f.opacity - 0.04 * dt) : Math.min(0.85, f.opacity + 0.01 * dt);
        if (f.counted && f.opacity === 0) {
            f.counted = false;
            f.x = f.dir > 0 ? -f.size : this.canvas.width + f.size;
        }
        if (f.x < -f.size * 2) f.x = this.canvas.width + f.size;
        if (f.x > this.canvas.width + f.size * 2) f.x = -f.size;
    }

    drawDot(p) {
        const c = this.ctx;
        c.globalAlpha = p.opacity;
        c.fillStyle = this.options.color;
        c.beginPath();
        c.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
        c.fill();
    }

    // a round body, a small tail and an eye
    drawFish(f) {
        const y = f.y - this.offset();
        if (y < -f.size || y > this.canvas.height + f.size) return;   // not on the screen right now
        const c = this.ctx, l = f.size, h = l * 0.72;
        // fades out towards the surface, so no fish is cut off at the horizon
        const depth = Math.max(0, Math.min(1, (f.y - this.top) / (f.size * 2)));
        c.save();
        c.translate(f.x, y);
        c.scale(f.dir, 1);
        c.globalAlpha = f.opacity * depth;
        c.fillStyle = this.options.color;
        c.beginPath();
        c.ellipse(0, 0, l / 2, h / 2, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.moveTo(-l * 0.4, 0);
        c.quadraticCurveTo(-l * 0.62, -h * 0.1, -l * 0.78, -h * 0.5);
        c.quadraticCurveTo(-l * 0.66, 0, -l * 0.78, h * 0.5);
        c.quadraticCurveTo(-l * 0.62, h * 0.1, -l * 0.4, 0);
        c.fill();
        c.fillStyle = '#f4ecdd';
        c.beginPath();
        c.arc(l * 0.24, -h * 0.12, Math.max(1, l * 0.055), 0, Math.PI * 2);
        c.fill();
        c.restore();
    }

    // the cursor's place, and the counting: a click on a fish counts it
    watchFish() {
        window.addEventListener('mousemove', (e) => { this.mouse = { x: e.clientX, y: e.clientY }; });
        const box = document.createElement('div');
        box.id = 'fish-count';
        box.hidden = true;
        document.body.appendChild(box);
        let counted = 0;
        document.addEventListener('click', (e) => {
            if (e.target.closest('a, button, input, form')) return;
            const y = e.clientY + this.offset();
            const hit = this.particles.find(f => !f.counted && Math.hypot(f.x - e.clientX, f.y - y) < f.size + 16);
            if (!hit) return;
            hit.counted = true;
            counted++;
            box.hidden = false;
            box.innerHTML = 'You counted ' + counted + ' fish. You could count real ones: ' +
                '<a href="https://www.zooniverse.org/projects/victorav/spyfish-aotearoa" target="_blank" rel="noopener">join us at Zooniverse</a>, ' +
                'where 13,000 citizen scientists did more than 400,000 contributions.';
        });
    }

    // One frame: move everything by the time that passed, then draw it. The browser calls this again
    // for every frame it shows, and not at all while the tab is hidden.
    animate(now) {
        const dt = Math.min((now - (this.last || now)) / FRAME, 3);
        this.last = now;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        const fish = this.options.fish;
        this.particles.forEach(p => {
            if (fish) {
                this.updateFish(p, dt);
                this.drawFish(p);
            } else {
                this.updateDot(p, dt);
                this.drawDot(p);
            }
        });
        requestAnimationFrame((t) => this.animate(t));
    }
}

// The dive: the sunset is the top of one tall picture that is as long as the page and scrolls with it,
// with the water getting darker below. It is plain CSS (#depth in the stylesheet), nothing moves it.
function dive() {
    document.body.classList.add('diving');
    const water = document.createElement('div');
    water.id = 'depth';
    water.innerHTML = '<div class="sky"></div><div class="sea"></div>';
    document.body.insertBefore(water, document.body.firstChild);
}

document.addEventListener('DOMContentLoaded', function () {
    const fun = (new URLSearchParams(location.search).get('fun') || 'fish,dive').split(',');
    const diving = fun.includes('dive');
    if (diving) dive();
    if (fun.includes('off')) return;
    new SimpleParticles('simple-particles', {
        color: '#e0452b',
        baseSpeed: 0.3,
        fish: fun.includes('fish'),
        dive: diving
    });
});
