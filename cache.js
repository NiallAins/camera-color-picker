const
    CACHE_NAME = 'ccp-1'
    FILES = [
        '/',
        '/index.html',
        '/color-names.json',
        '/color.js',
        '/consts.js',
        '/main.js',
        '/style.css'
    ];
  
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then(cache => cache.addAll(FILES))
            .catch(err => console.log(err))
    );
});