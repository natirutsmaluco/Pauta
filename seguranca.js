// PAUTA · proteção contra enquadramento (clickjacking): o GitHub Pages não deixa mandar o
// cabeçalho X-Frame-Options, então a página se esconde e sai do quadro se alguém tentar embuti-la.
(function () {
  'use strict';
  if (window.top !== window.self) {
    document.documentElement.style.display = 'none';
    try { window.top.location = window.self.location; } catch (e) { /* bloqueado: continua escondida */ }
  }
})();
