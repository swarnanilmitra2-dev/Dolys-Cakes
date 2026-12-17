// Keep empty '' for localhost. When deploying to Netlify, put your live backend URL (no trailing slash).
// Example: const API_BASE = 'https://dolys-cakes.up.railway.app';
const API_BASE = '';

const imgUrl = (path) => {
  if (!path) return '';
  return path.startsWith('/uploads/') ? `${API_BASE}${path}` : path;
};

async function loadStorefront() {
  try {
    const res = await fetch(`${API_BASE}/api/storefront`); if (!res.ok) throw new Error('Failed to load storefront data'); const { settings, cakes } = await res.json();  document.title = `${settings.brand_name} | Artisan Bakery`;
    document.getElementById('site-brand-name').textContent = settings.brand_name;
    document.getElementById('site-logo').src = imgUrl(settings.logo_img);
    document.getElementById('hero-img-1').src = imgUrl(settings.hero_banner_1);
    document.getElementById('hero-img-2').src = imgUrl(settings.hero_banner_2);
    document.getElementById('hero-title').textContent = settings.hero_title;
    document.getElementById('hero-subtitle').textContent = settings.hero_subtitle;
    document.getElementById('about-img').src = imgUrl(settings.about_img);
    document.getElementById('about-text').textContent = settings.about_text;
    document.getElementById('contact-phone').textContent = settings.phone;
    document.getElementById('contact-email').textContent = settings.email;
    document.getElementById('contact-address').textContent = settings.address;
    document.getElementById('contact-hours').textContent = settings.hours;
    document.getElementById('link-instagram').href = settings.instagram;
    document.getElementById('link-whatsapp').href = settings.whatsapp;

    const grid = document.getElementById('cake-grid');
    if (!cakes || cakes.length === 0) {
      grid.innerHTML = '<p style="color:#7d635a;">No cakes added yet. Add cakes from the Admin Panel!</p>';
      return;
    }

    grid.innerHTML = cakes.map(c => `
      <div class="cake-card">
        <div class="cake-images">
          <img src="${imgUrl(c.image1)}" class="img-primary" alt="${c.name}" />
          <img src="${imgUrl(c.image2)}" class="img-secondary" alt="${c.name} angle 2" />
        </div>
        <div class="cake-info">
          <div class="cake-meta">
            <span>${c.category}</span>
            <span>${c.price}</span>
          </div>
          <h3>${c.name}</h3>
          <p>${c.description}</p>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Storefront error:', err);
  }
}

// Alternating Hero Banner Slider
let currentSlide = 0;
setInterval(() => {
  const slides = document.querySelectorAll('.hero-slider .slide');
  if (slides.length < 2) return;
  slides[currentSlide].classList.remove('active');
  currentSlide = (currentSlide + 1) % slides.length;
  slides[currentSlide].classList.add('active');
}, 4500);

loadStorefront();