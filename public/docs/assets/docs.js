(function () {
    'use strict';

    function activate(hash) {
        var id = (hash || '#introduction').replace('#', '');
        var sections = document.querySelectorAll('.section');
        for (var i = 0; i < sections.length; i++) {
            sections[i].classList.toggle('active', sections[i].id === id);
        }
        var links = document.querySelectorAll('.nav a');
        for (var j = 0; j < links.length; j++) {
            links[j].classList.toggle('active', links[j].getAttribute('href') === '#' + id);
        }
        if (window.scrollTo) {
            window.scrollTo({ top: 0, behavior: 'instant' });
        }
    }

    window.addEventListener('hashchange', function () {
        activate(location.hash);
    });

    document.addEventListener('DOMContentLoaded', function () {
        activate(location.hash || '#introduction');
    });
})();
