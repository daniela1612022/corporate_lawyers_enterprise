/* Entrada con el logo: una vez por visita. Va antes que los estilos para decidirlo
   sin parpadeo. La animación es solo CSS y termina sola: nunca espera a la carga. */
(() => {
  try {
    if (location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches || sessionStorage.getItem('intro')) return;
    sessionStorage.setItem('intro', '1');
    document.documentElement.classList.add('intro');
  } catch { /* sin almacenamiento, se entra directo */ }
})();
