// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.register('/AIMS/sw.js')
            .then(function(registration) {
                console.log('✅ ServiceWorker registration successful with scope: ', registration.scope);
            })
            .catch(function(error) {
                console.log('❌ ServiceWorker registration failed: ', error);
            });
    });
}

// Check if app is installed
window.addEventListener('beforeinstallprompt', (e) => {
    console.log('📱 PWA install prompt available');
    // You can show an install button here
});

// Detect if app is launched from home screen
window.addEventListener('DOMContentLoaded', () => {
    if (window.matchMedia('(display-mode: standalone)').matches) {
        console.log('📱 App launched from home screen');
    }
});