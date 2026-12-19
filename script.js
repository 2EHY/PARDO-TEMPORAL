(() => {
  const header = document.querySelector('.site-header');
  const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 24);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.site-nav');
  if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    nav.classList.toggle('is-open', open);
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menú');
    nav.classList.remove('is-open');
  }));
  }
  const cards = [...document.querySelectorAll('.project-card')];
  document.querySelectorAll('.filter-button').forEach(button => button.addEventListener('click', () => {
    document.querySelector('.filter-button.is-active')?.classList.remove('is-active');
    button.classList.add('is-active');
    document.querySelectorAll('.filter-button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    const filter = button.dataset.filter;
    cards.forEach(card => { card.hidden = filter !== 'all' && card.dataset.category !== filter; });
  }));

  const lightbox = document.querySelector('.lightbox');
  const lightboxImage = lightbox.querySelector('img');
  const caption = lightbox.querySelector('figcaption');
  let current = 0;
  const visibleCards = () => cards.filter(card => !card.hidden);
  function showCard(card) {
    current = visibleCards().indexOf(card);
    lightboxImage.src = card.href;
    lightboxImage.alt = card.querySelector('img').alt;
    caption.textContent = `${card.dataset.title} — ${card.dataset.type}`;
    if (!lightbox.open) lightbox.showModal();
  }
  function move(step) {
    const list = visibleCards();
    if (!list.length) return;
    current = (current + step + list.length) % list.length;
    showCard(list[current]);
  }
  cards.forEach(card => card.addEventListener('click', event => { event.preventDefault(); showCard(card); }));
  lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
  lightbox.querySelector('.lightbox-prev').addEventListener('click', () => move(-1));
  lightbox.querySelector('.lightbox-next').addEventListener('click', () => move(1));
  lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });
  lightbox.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
  });
  document.getElementById('year').textContent = new Date().getFullYear();
})();


