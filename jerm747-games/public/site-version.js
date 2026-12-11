// jerm747.games site version. Bump this one line for each site upload, and add a matching
// entry at the top of /changes/index.html. Every page's footer link (data-site-version) shows it.
window.JERM747_SITE_VERSION = '2.1.3';
(function () {
  function fill() {
    var links = document.querySelectorAll('[data-site-version]');
    for (var i = 0; i < links.length; i++) links[i].textContent = 'v' + window.JERM747_SITE_VERSION;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill);
  else fill();
})();
