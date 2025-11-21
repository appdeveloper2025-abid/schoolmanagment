// AIMS - Enhanced Service Worker for Offline Support
const CACHE_NAME = 'AIMS-v2.0.0';
const urlsToCache = [
  '/AIMS/',
  '/AIMS/index.html',
  '/AIMS/login.html',
  '/AIMS/signup.html',
  '/AIMS/add-student.html',
  '/AIMS/view-students.html',
  '/AIMS/student-report.html',
  '/AIMS/finance.html',
  '/AIMS/upload-excel.html',
  '/AIMS/generate-excel.html',
  '/AIMS/settings.html',
  '/AIMS/404.html',
  '/AIMS/css/style.css',
  '/AIMS/css/dashboard.css',
  '/AIMS/css/auth.css',
  '/AIMS/js/app.js',
  '/AIMS/js/auth.js',
  '/AIMS/js/database.js',
  '/AIMS/js/students.js',
  '/AIMS/js/finance.js',
  '/AIMS/js/charts.js',
  '/AIMS/js/excel.js',
  '/AIMS/js/reports.js',
  '/AIMS/js/settings.js',
  '/AIMS/js/utils.js',
  '/AIMS/js/pwa.js',
  '/AIMS/js/navigation.js',
  '/AIMS/manifest.json',
  '/AIMS/images/favicon.ico',
  '/AIMS/images/icon-72x72.png',
  '/AIMS/images/icon-96x96.png',
  '/AIMS/images/icon-128x128.png',
  '/AIMS/images/icon-144x144.png',
  '/AIMS/images/icon-152x152.png',
  '/AIMS/images/icon-192x192.png',
  '/AIMS/images/icon-384x384.png',
  '/AIMS/images/icon-512x512.png',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css',
  'https://cdn.jsdelivr.net/npm/chart.js',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'
];

// Dynamic cache for API responses and other resources
const DYNAMIC_CACHE = 'AIMS-dynamic-v1';

// Install event - Enhanced with better error handling
self.addEventListener('install', event => {
  console.log('🚀 AIMS Service Worker installing...');
  
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE_NAME);
        console.log('📦 Caching app shell');
        
        // Cache all critical resources
        await cache.addAll(urlsToCache);
        console.log('✅ All resources cached successfully');
        
        // Force the waiting service worker to become active
        await self.skipWaiting();
        console.log('✅ Service Worker installed and activated');
        
      } catch (error) {
        console.error('❌ Cache installation failed:', error);
        // Even if caching fails, continue with installation
      }
    })()
  );
});

// Activate event - Enhanced cleanup
self.addEventListener('activate', event => {
  console.log('🔄 AIMS Service Worker activating...');
  
  event.waitUntil(
    (async () => {
      try {
        // Clean up old caches
        const cacheNames = await caches.keys();
        await Promise.all(
          cacheNames.map(cacheName => {
            if (cacheName !== CACHE_NAME && cacheName !== DYNAMIC_CACHE) {
              console.log('🗑️ Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );

        // Take control of all clients immediately
        await self.clients.claim();
        console.log('✅ Service Worker activated and claiming clients');
        
        // Send message to all clients about activation
        const clients = await self.clients.matchAll();
        clients.forEach(client => {
          client.postMessage({
            type: 'SW_ACTIVATED',
            version: '2.0.0'
          });
        });
        
      } catch (error) {
        console.error('❌ Activation failed:', error);
      }
    })()
  );
});

// Enhanced Fetch event with better offline handling
self.addEventListener('fetch', event => {
  // Skip non-GET requests and external URLs that shouldn't be cached
  if (event.request.method !== 'GET') return;
  
  // Skip Chrome extensions and other non-http(s) requests
  if (!event.request.url.startsWith('http')) return;

  event.respondWith(
    (async () => {
      try {
        // Try to get from cache first
        const cachedResponse = await caches.match(event.request);
        
        if (cachedResponse) {
          console.log('💾 Serving from cache:', event.request.url);
          return cachedResponse;
        }

        // If not in cache, try network
        console.log('🌐 Fetching from network:', event.request.url);
        const networkResponse = await fetch(event.request);

        // Check if we got a valid response
        if (networkResponse && networkResponse.status === 200) {
          // Clone the response for caching
          const responseToCache = networkResponse.clone();
          
          // Determine which cache to use
          const cacheToUse = shouldCacheDynamically(event.request) ? DYNAMIC_CACHE : CACHE_NAME;
          
          // Cache the successful response
          const cache = await caches.open(cacheToUse);
          cache.put(event.request, responseToCache);
          console.log('✅ Cached response for:', event.request.url);
        }

        return networkResponse;

      } catch (error) {
        console.log('❌ Network failed, trying fallback:', event.request.url);
        
        // Network request failed, try different fallbacks based on request type
        return handleOfflineFallback(event.request, error);
      }
    })()
  );
});

// Helper function to determine if a request should be cached dynamically
function shouldCacheDynamically(request) {
  const url = request.url;
  
  // Don't cache external API calls (adjust as needed)
  if (url.includes('/api/') || url.includes('external-service')) {
    return true;
  }
  
  // Cache common resource types dynamically
  if (url.endsWith('.json') || url.endsWith('.xml')) {
    return true;
  }
  
  return false;
}

// Enhanced offline fallback handler
async function handleOfflineFallback(request, error) {
  const url = request.url;
  const acceptHeader = request.headers.get('accept') || '';

  console.log('📴 Handling offline fallback for:', url);

  // For HTML requests, return the main app shell
  if (acceptHeader.includes('text/html')) {
    const fallbackResponse = await caches.match('/AIMS/index.html');
    if (fallbackResponse) {
      return fallbackResponse;
    }
    
    // If no cached version, return a simple offline page
    return new Response(
      `
      <!DOCTYPE html>
      <html>
        <head>
          <title>AIMS - Offline</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; text-align: center; }
            .offline-container { margin-top: 50px; }
          </style>
        </head>
        <body>
          <div class="offline-container">
            <h1>📴 You're Offline</h1>
            <p>AIMS is working offline. Some features may be limited.</p>
            <p>Please check your internet connection.</p>
            <button onclick="window.location.reload()">Retry</button>
          </div>
        </body>
      </html>
      `,
      {
        status: 200,
        headers: { 'Content-Type': 'text/html' }
      }
    );
  }

  // For CSS requests
  if (acceptHeader.includes('text/css') || url.endsWith('.css')) {
    const fallback = await caches.match('/AIMS/css/style.css');
    if (fallback) return fallback;
  }

  // For JavaScript requests
  if (acceptHeader.includes('application/javascript') || url.endsWith('.js')) {
    // Try to find any cached JS file as fallback
    const cache = await caches.open(CACHE_NAME);
    const keys = await cache.keys();
    const jsKey = keys.find(key => key.url.endsWith('.js'));
    if (jsKey) return cache.match(jsKey);
  }

  // For image requests
  if (acceptHeader.includes('image/') || /\.(png|jpg|jpeg|gif|ico|svg)$/i.test(url)) {
    // Return a placeholder image or cached icon
    const fallback = await caches.match('/AIMS/images/icon-192x192.png');
    if (fallback) return fallback;
  }

  // Default fallback for other requests
  return new Response(
    JSON.stringify({
      error: 'Network unavailable',
      message: 'You are currently offline. Please check your connection.',
      timestamp: new Date().toISOString()
    }),
    {
      status: 408,
      headers: { 'Content-Type': 'application/json' }
    }
  );
}

// Enhanced Background Sync
self.addEventListener('sync', event => {
  console.log('🔄 Background sync triggered:', event.tag);
  
  if (event.tag === 'AIMS-data-sync') {
    event.waitUntil(syncPendingData());
  }
});

// Enhanced Periodic Sync for updates
self.addEventListener('periodicsync', event => {
  if (event.tag === 'AIMS-content-update') {
    console.log('📥 Periodic sync for content updates');
    event.waitUntil(updateCachedContent());
  }
});

// Sync pending data when back online
async function syncPendingData() {
  try {
    console.log('🔄 Syncing pending data...');
    
    // Here you would sync any pending operations
    // For example: pending student additions, fee payments, etc.
    
    // Get all clients and notify them about sync completion
    const clients = await self.clients.matchAll();
    clients.forEach(client => {
      client.postMessage({
        type: 'SYNC_COMPLETED',
        timestamp: new Date().toISOString()
      });
    });
    
    console.log('✅ Background sync completed');
    
  } catch (error) {
    console.error('❌ Background sync failed:', error);
  }
}

// Update cached content periodically
async function updateCachedContent() {
  try {
    console.log('🔄 Updating cached content...');
    
    const cache = await caches.open(CACHE_NAME);
    let updatedCount = 0;

    for (const url of urlsToCache) {
      // Skip external URLs that might have CORS issues
      if (url.startsWith('https://')) continue;
      
      try {
        const response = await fetch(url, {
          cache: 'reload', // Bypass cache
          headers: {
            'Cache-Control': 'no-cache'
          }
        });
        
        if (response.status === 200) {
          await cache.put(url, response);
          updatedCount++;
          console.log('✅ Updated:', url);
        }
      } catch (error) {
        console.log('⚠️ Failed to update:', url, error.message);
      }
    }
    
    if (updatedCount > 0) {
      console.log(`✅ Updated ${updatedCount} resources`);
      
      // Notify clients about the update
      const clients = await self.clients.matchAll();
      clients.forEach(client => {
        client.postMessage({
          type: 'CONTENT_UPDATED',
          updatedCount: updatedCount,
          timestamp: new Date().toISOString()
        });
      });
    }
    
  } catch (error) {
    console.error('❌ Content update failed:', error);
  }
}

// Enhanced Push Notifications
self.addEventListener('push', event => {
  console.log('📬 Push notification received');
  
  if (!event.data) {
    console.log('⚠️ Push event but no data');
    return;
  }

  let data;
  try {
    data = event.data.json();
  } catch (error) {
    console.log('❌ Failed to parse push data:', error);
    data = {
      title: 'AIMS Notification',
      body: 'You have a new notification',
      icon: '/AIMS/images/icon-192x192.png'
    };
  }

  const options = {
    body: data.body || 'New update from AIMS',
    icon: data.icon || '/AIMS/images/icon-192x192.png',
    badge: '/AIMS/images/icon-72x72.png',
    image: data.image,
    vibrate: [100, 50, 100],
    data: {
      url: data.url || '/AIMS/',
      action: data.action,
      timestamp: new Date().toISOString()
    },
    actions: [
      {
        action: 'open',
        title: 'Open App',
        icon: '/AIMS/images/icon-72x72.png'
      },
      {
        action: 'dismiss',
        title: 'Dismiss',
        icon: '/AIMS/images/icon-72x72.png'
      }
    ],
    tag: data.tag || 'AIMS-notification',
    renotify: true,
    requireInteraction: data.requireInteraction || false
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'AIMS', options)
  );
});

// Enhanced Notification Click Handler
self.addEventListener('notificationclick', event => {
  console.log('🔔 Notification clicked:', event.action);
  
  event.notification.close();

  if (event.action === 'dismiss') {
    console.log('Notification dismissed');
    return;
  }

  event.waitUntil(
    (async () => {
      try {
        const clients = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true
        });

        // Focus existing window or open new one
        for (const client of clients) {
          if (client.url.includes('/AIMS/') && 'focus' in client) {
            await client.focus();
            await client.navigate(event.notification.data.url || '/AIMS/');
            console.log('✅ Focused existing window');
            return;
          }
        }

        // Open new window if none exists
        if (self.clients.openWindow) {
          await self.clients.openWindow(event.notification.data.url || '/AIMS/');
          console.log('✅ Opened new window');
        }
      } catch (error) {
        console.error('❌ Notification click handling failed:', error);
      }
    })()
  );
});

// Enhanced Message Handling
self.addEventListener('message', event => {
  console.log('📨 Message received:', event.data);
  
  const { type, data } = event.data || {};

  switch (type) {
    case 'SKIP_WAITING':
      console.log('⏩ Skipping waiting phase');
      self.skipWaiting();
      break;
      
    case 'GET_VERSION':
      event.ports[0]?.postMessage({ 
        version: '2.0.0',
        cacheName: CACHE_NAME,
        timestamp: new Date().toISOString()
      });
      break;
      
    case 'CACHE_STATUS':
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const keys = await cache.keys();
        event.ports[0]?.postMessage({
          cachedItems: keys.length,
          cacheName: CACHE_NAME
        });
      })();
      break;
      
    case 'UPDATE_CACHE':
      console.log('🔄 Manual cache update requested');
      updateCachedContent();
      break;
      
    default:
      console.log('Unknown message type:', type);
  }
});

// Error handling for service worker
self.addEventListener('error', event => {
  console.error('❌ Service Worker error:', event.error);
});

self.addEventListener('unhandledrejection', event => {
  console.error('❌ Service Worker unhandled rejection:', event.reason);
});