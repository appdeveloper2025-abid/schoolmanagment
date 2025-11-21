// SSMS - Service Worker for Offline Support
const CACHE_NAME = 'ssms-v1.0.0';
const urlsToCache = [
  '/SSMS/',
  '/SSMS/index.html',
  '/SSMS/login.html',
  '/SSMS/signup.html',
  '/SSMS/add-student.html',
  '/SSMS/view-students.html',
  '/SSMS/student-report.html',
  '/SSMS/finance.html',
  '/SSMS/upload-excel.html',
  '/SSMS/generate-excel.html',
  '/SSMS/settings.html',
  '/SSMS/404.html',
  '/SSMS/css/style.css',
  '/SSMS/css/dashboard.css',
  '/SSMS/css/auth.css',
  '/SSMS/js/app.js',
  '/SSMS/js/auth.js',
  '/SSMS/js/database.js',
  '/SSMS/js/students.js',
  '/SSMS/js/finance.js',
  '/SSMS/js/charts.js',
  '/SSMS/js/excel.js',
  '/SSMS/js/reports.js',
  '/SSMS/js/settings.js',
  '/SSMS/js/utils.js',
  '/SSMS/manifest.json',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css',
  'https://cdn.jsdelivr.net/npm/chart.js'
];

// Install event
self.addEventListener('install', event => {
  console.log('🚀 SSMS Service Worker installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('📦 Caching app shell');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        console.log('✅ Service Worker installed');
        return self.skipWaiting();
      })
  );
});

// Activate event
self.addEventListener('activate', event => {
  console.log('🔄 SSMS Service Worker activating...');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('🗑️ Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('✅ Service Worker activated');
      return self.clients.claim();
    })
  );
});

// Fetch event
self.addEventListener('fetch', event => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') return;

  // Skip Chrome extensions
  if (event.request.url.startsWith('chrome-extension://')) return;

  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Return cached version or fetch from network
        return response || fetch(event.request)
          .then(fetchResponse => {
            // Check if we received a valid response
            if (!fetchResponse || fetchResponse.status !== 200 || fetchResponse.type !== 'basic') {
              return fetchResponse;
            }

            // Clone the response
            const responseToCache = fetchResponse.clone();

            // Add to cache for future visits
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });

            return fetchResponse;
          })
          .catch(error => {
            console.log('🌐 Fetch failed; returning offline page:', error);
            
            // If it's an HTML request, return the offline page
            if (event.request.headers.get('accept').includes('text/html')) {
              return caches.match('/SSMS/offline.html');
            }
            
            // For other file types, you might want to return a placeholder
            return new Response('Network error happened', {
              status: 408,
              headers: { 'Content-Type': 'text/plain' }
            });
          });
      })
  );
});

// Background sync for offline data
self.addEventListener('sync', event => {
  console.log('🔄 Background sync:', event.tag);
  
  if (event.tag === 'background-sync') {
    event.waitUntil(doBackgroundSync());
  }
});

// Periodic sync for updates
self.addEventListener('periodicsync', event => {
  if (event.tag === 'content-update') {
    event.waitUntil(updateContent());
  }
});

// Background sync implementation
async function doBackgroundSync() {
  console.log('🔄 Performing background sync...');
  
  // Here you would sync any pending operations
  // For now, we'll just log it
  return Promise.resolve();
}

// Content update implementation
async function updateContent() {
  console.log('📥 Checking for content updates...');
  
  try {
    const cache = await caches.open(CACHE_NAME);
    const updatedResources = [];
    
    for (const url of urlsToCache) {
      try {
        const response = await fetch(url);
        if (response.status === 200) {
          await cache.put(url, response);
          updatedResources.push(url);
        }
      } catch (error) {
        console.log(`Failed to update ${url}:`, error);
      }
    }
    
    if (updatedResources.length > 0) {
      console.log(`✅ Updated ${updatedResources.length} resources`);
      // Notify the user about the update
      self.registration.showNotification('SSMS Updated', {
        body: 'The app has been updated with the latest content.',
        icon: '/SSMS/images/icon-192x192.png',
        tag: 'content-update'
      });
    }
  } catch (error) {
    console.log('Content update failed:', error);
  }
}

// Handle push notifications
self.addEventListener('push', event => {
  console.log('📬 Push notification received');
  
  if (!event.data) return;
  
  const data = event.data.json();
  const options = {
    body: data.body,
    icon: '/SSMS/images/icon-192x192.png',
    badge: '/SSMS/images/icon-192x192.png',
    vibrate: [100, 50, 100],
    data: {
      url: data.url || '/SSMS/'
    },
    actions: [
      {
        action: 'open',
        title: 'Open App'
      },
      {
        action: 'close',
        title: 'Close'
      }
    ]
  };
  
  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', event => {
  console.log('🔔 Notification clicked:', event.action);
  
  event.notification.close();
  
  if (event.action === 'close') {
    return;
  }
  
  event.waitUntil(
    clients.matchAll({ type: 'window' })
      .then(clientList => {
        // Check if there's already a window open
        for (const client of clientList) {
          if (client.url === event.notification.data.url && 'focus' in client) {
            return client.focus();
          }
        }
        
        // Open a new window if none exists
        if (clients.openWindow) {
          return clients.openWindow(event.notification.data.url);
        }
      })
  );
});

// Message handling
self.addEventListener('message', event => {
  console.log('📨 Message received in service worker:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'GET_VERSION') {
    event.ports[0].postMessage({ version: '1.0.0' });
  }
});