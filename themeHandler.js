(function() {
    console.log("Theme controller initialized");

    // 1. Create and Inject the Toggle Button
    const injectToggleButton = () => {
        const btn = document.createElement('button');
        btn.innerHTML = '🌓 Toggle Theme';
        btn.className = 'btn btn-sm btn-outline-primary'; // Bootstrap classes
        btn.style.position = 'fixed';
        btn.style.bottom = '20px';
        btn.style.left = '20px';
        btn.style.zIndex = '9999';

        btn.onclick = () => {
            const currentTheme = document.documentElement.getAttribute('data-bs-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            
            // Send message to itself so the listener below catches it
            window.postMessage({ type: "themePackage", payload: newTheme }, "*");
        };

        document.body.appendChild(btn);
    };

    // 2. Existing Listener
    window.addEventListener("message", (e) => {
        if (e.source !== window) return;
        if (e.data.type === "themePackage") {
            applyTheme(e.data.payload);
        }
    });

    // 3. Theme Application Logic
    window.applyTheme = function(theme) {
        document.documentElement.setAttribute('data-bs-theme', theme);
        
        if (theme === 'dark') {
            document.documentElement.style.filter = 'invert(1) hue-rotate(180deg)';
            if (!document.getElementById('vtop-dark-fix')) {
                const style = document.createElement('style');
                style.id = 'vtop-dark-fix';
                style.innerHTML = `
                    img, video, .user-image, [style*="background-image"], .no-invert { 
                        filter: invert(1) hue-rotate(180deg) !important; 
                    }`;
                document.head.appendChild(style);
            }
        } else {
            document.documentElement.style.filter = '';
            const fix = document.getElementById('vtop-dark-fix');
            if (fix) fix.remove();
        }
        window.postMessage({
            type: "saveTheme",
            payload: { T:theme }
        }, "*");
    };

    // Run injection once DOM is ready
    if (document.readyState === "complete" || document.readyState === "interactive") {
        injectToggleButton();
    } else {
        window.addEventListener("DOMContentLoaded", injectToggleButton);
    }
})();