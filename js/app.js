// Register GSAP ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

document.addEventListener('DOMContentLoaded', () => {
    
    // 0. Cinematic Preloader Sequence
    const counter = document.querySelector('.preloader-counter');
    const bar = document.querySelector('.preloader-bar');
    
    let progress = 0;
    const loadInterval = setInterval(() => {
        progress += Math.floor(Math.random() * 12) + 2;
        if(progress >= 100) {
            progress = 100;
            clearInterval(loadInterval);
            finishLoading();
        }
        if (counter) counter.textContent = progress + '%';
        if (bar) bar.style.width = progress + '%';
    }, 80);
    
    function finishLoading() {
        const preloaderTl = gsap.timeline({
            onComplete: () => {
                // Initialize Scroll & Interactions only after preloader is done
                // to prevent layout jumps or premature scrolling
                initLocoScrollAndInteractions();
                runInitialAnimations();
            }
        });
        
        preloaderTl.to('.preloader-content', {
            scale: 0.9,
            opacity: 0,
            duration: 0.6,
            ease: "power3.in"
        })
        .to('.preloader', {
            yPercent: -100,
            duration: 1.2,
            ease: "power4.inOut"
        }, "-=0.2");
    }
    
    let locoScroll;

    function initLocoScrollAndInteractions() {
        // 1. Initialize Locomotive Scroll
        locoScroll = new LocomotiveScroll({
            el: document.querySelector('[data-scroll-container]'),
            smooth: true,
            multiplier: 1,
            class: 'is-inview'
        });

        // 2. Sync ScrollTrigger with Locomotive
        locoScroll.on('scroll', ScrollTrigger.update);
        
        const progressBar = document.querySelector('.scroll-progress-bar');
        
        // Pass scroll data to WebGL script & update Progress Bar
        locoScroll.on('scroll', (args) => {
            if(window.updateWebglScroll) {
                window.updateWebglScroll(args.scroll.y);
            }
            
            if(progressBar && args.limit && args.limit.y > 0) {
                const p = (args.scroll.y / args.limit.y) * 100;
                progressBar.style.width = p + '%';
            }
        });

        ScrollTrigger.scrollerProxy('[data-scroll-container]', {
            scrollTop(value) {
                return arguments.length ? locoScroll.scrollTo(value, 0, 0) : locoScroll.scroll.instance.scroll.y;
            },
            getBoundingClientRect() {
                return {top: 0, left: 0, width: window.innerWidth, height: window.innerHeight};
            },
            pinType: document.querySelector('[data-scroll-container]').style.transform ? "transform" : "fixed"
        });

        ScrollTrigger.addEventListener('refresh', () => locoScroll.update());
        ScrollTrigger.refresh();

        // 3. Staggered Reveals & ScrollTriggers
        gsap.utils.toArray('.section-title').forEach(title => {
            gsap.from(title, {
                scrollTrigger: {
                    trigger: title,
                    scroller: '[data-scroll-container]',
                    start: 'top 85%',
                },
                opacity: 0,
                y: 60,
                duration: 1.2,
                ease: 'power3.out'
            });
        });

        // Project Cards 3D Animation
        gsap.utils.toArray('.project-card').forEach((card, i) => {
            gsap.from(card, {
                scrollTrigger: {
                    trigger: card,
                    scroller: '[data-scroll-container]',
                    start: 'top 85%',
                },
                opacity: 0,
                y: 100,
                rotationX: 15,
                transformPerspective: 1000,
                duration: 1.2,
                delay: i * 0.15,
                ease: 'power4.out'
            });
            
            // 3D Hover Interaction
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                
                const centerX = rect.width / 2;
                const centerY = rect.height / 2;
                
                const rotateX = ((y - centerY) / centerY) * -10;
                const rotateY = ((x - centerX) / centerX) * 10;
                
                gsap.to(card, {
                    rotationX: rotateX,
                    rotationY: rotateY,
                    transformPerspective: 1000,
                    ease: 'power1.out',
                    duration: 0.4
                });
            });
            
            card.addEventListener('mouseleave', () => {
                gsap.to(card, {
                    rotationX: 0,
                    rotationY: 0,
                    ease: 'power3.out',
                    duration: 0.8
                });
            });
        });
        
        // 4. Locomotive Scroll anchor links
        document.querySelectorAll('[data-scroll-to]').forEach(link => {
            link.addEventListener('click', e => {
                e.preventDefault();
                const target = document.querySelector(link.getAttribute('href'));
                if (target) {
                    locoScroll.scrollTo(target);
                }
            });
        });
        
        // 5. Magnetic Buttons Micro-interaction
        const magnets = document.querySelectorAll('[data-magnetic]');
        magnets.forEach((magnet) => {
            magnet.addEventListener('mousemove', function(e) {
                const position = magnet.getBoundingClientRect();
                const x = e.clientX - position.left - position.width / 2;
                const y = e.clientY - position.top - position.height / 2;
                
                gsap.to(magnet.children[0], {
                    x: x * 0.4,
                    y: y * 0.4,
                    duration: 0.8,
                    ease: "power3.out"
                });
            });

            magnet.addEventListener('mouseleave', function() {
                gsap.to(magnet.children[0], {
                    x: 0,
                    y: 0,
                    duration: 0.8,
                    ease: "elastic.out(1, 0.3)"
                });
            });
        });
        
        window.addEventListener('resize', () => {
            locoScroll.update();
            ScrollTrigger.refresh();
        });
    }

    // 6. Hero Entrance Animation
    function runInitialAnimations() {
        const tl = gsap.timeline();

        tl.from('.glitch-text', {
            y: 100,
            opacity: 0,
            duration: 1.5,
            ease: 'power4.out'
        })
        .from('.subtitle', {
            y: 50,
            opacity: 0,
            duration: 1,
            ease: 'power3.out'
        }, '-=1')
        .from('.cta-container .btn', {
            y: 30,
            opacity: 0,
            duration: 0.8,
            stagger: 0.2,
            ease: 'power2.out'
        }, '-=0.6');
    }
});
