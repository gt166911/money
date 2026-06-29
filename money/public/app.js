// 高亮当前导航
(function() {
  var links = document.querySelectorAll('.nav-link');
  links.forEach(function(link) {
    if (location.pathname.startsWith(link.getAttribute('href'))) {
      link.classList.add('active');
    }
  });
})();
