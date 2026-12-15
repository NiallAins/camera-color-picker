const
    CACHE_NAME = 'camColPic_cache_1',
    FILES = [
        '/',
        '/index.html',
        '/color-names.json',
        '/color.js',
        '/consts.js',
        '/main.js',
        '/style.css'
    ];

// Init cache
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then(cache => cache.addAll(FILES))
    );
});

// Intercept GET requests
self.addEventListener('fetch', event => {
    const
        REQUEST = event.request;
        URL = new URL(REQUEST.url);

    if (
        REQUEST.method === 'GET' &&
        URL.origin === self.location.origin &&
        FILES.includes(URL.pathname)
    ) {
        event.respondWith(
            fetch(REQUEST, { cache: 'no-cache' })

                // Attempt to load from server, then save to cache
                .then(response => {
                    if (!response.ok) {
                        return response;
                    }

                    return caches
                        .open(CACHE_NAME)
                        .then(cache => cache.put(REQUEST, response.clone()))
                        .then(
                            () => response,
                            error => {
                                console.error('Failed to update the offline cache:', error);
                                return response;
                            }
                        );
                })

                // Fallback to cache if user is offline
                .catch(() =>
                    caches
                        .match(REQUEST, { ignoreSearch: true })
                        .then(response => response || Response.error())
                )
        );
    }
});