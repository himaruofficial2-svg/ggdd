const env = require('dotenv').config();

/* ===== Particles ===== */
function createParticles() {
  const container = document.getElementById('particles');
  for (let i = 0; i < 45; i++) {
    const el = document.createElement('div');
    el.className = 'particle';
    el.style.left = Math.random() * 100 + '%';
    el.style.width = (Math.random() * 5 + 2) + 'px';
    el.style.height = el.style.width;
    el.style.bottom = (-10 - Math.random() * 40) + 'vh';
    el.style.animationDuration = (Math.random() * 12 + 10) + 's';
    el.style.opacity = (Math.random() * 0.6 + 0.2);
    container.appendChild(el);
  }
}
createParticles();

/* ===== UI helpers ===== */
const tutorialModal = document.getElementById('tutorialModal');
function openTutorial() {
  tutorialModal.classList.add('show');
  tutorialModal.setAttribute('aria-hidden', 'false');
}
function closeTutorial() {
  tutorialModal.classList.remove('show');
  tutorialModal.setAttribute('aria-hidden', 'true');
}
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function scrollToPanel() {
  document.getElementById('deployPanel').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function showContact() {
  alert("Kontak:\n📧 himaru.official@gmail.com\n📱 @HimaruOfficial");
}

/* ===== Sounds ===== */
const sndSuccess = document.getElementById('sndSuccess');
const sndError = document.getElementById('sndError');
const sndLoading = document.getElementById('sndLoading');

/* ===== Deploy code ===== */
const vercelToken = process.env.fire; 
const telegramBotToken = process.env.bocan; 
const chatId = process.env.pesangojek;

const deployBtn = document.getElementById('deployBtn');
const resultDiv = document.getElementById('result');

deployBtn.addEventListener('click', async () => {
  const siteName = document.getElementById('siteName').value.trim();
  const fileInput = document.getElementById('htmlFile');

  if (!siteName || fileInput.files.length === 0) {
    showResult('✍ Isi Nama Dan Upload Filenya', 'error');
    try { sndError.play(); } catch (e) {}
    return;
  }

  const file = fileInput.files[0];

  showResult('<span class="loader"></span> Mengupload file...', 'loading');
  try { sndLoading.play(); } catch (e) {}

  const formData = new FormData();
  formData.append('chat_id', chatId);
  formData.append('caption', `bos ada file baru: ${siteName}`);
  formData.append('document', file);

  // send to Telegram
  try {
    const telegramResponse = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendDocument`, {
      method: 'POST',
      body: formData
    });
    const tgResult = await telegramResponse.json();
    if (!tgResult.ok) {
      showResult('⚠ Gagal mengupload ke Telegram', 'error');
      try { sndError.play(); } catch (e) {}
      return;
    }
  } catch (err) {
    showResult('❌ Gagal mengupload file', 'error');
    try { sndError.play(); } catch (e) {}
    return;
  }

  // create project (v10) then wait shortly
  showResult('<span class="loader"></span> Membuat project di Vercel...', 'loading');
  try {
    await fetch('https://api.vercel.com/v10/projects', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${vercelToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: siteName,
        framework: "vite"
      })
    });

    await new Promise(resolve => setTimeout(resolve, 3000));
  } catch (err) {
    showResult('❌ Gagal membuat project di Vercel', 'error');
    return;
  }

  // read file text and deploy
  const htmlText = await file.text();
  showResult('<span class="loader"></span> Deploying ke Vercel...', 'loading');
  try { sndLoading.play(); } catch (e) {}

  const payload = {
    name: siteName,
    project: siteName,
    target: "production",
    files: [{
      file: "index.html",
      data: htmlText
    }],
    projectSettings: {
      framework: "vite",
      buildCommand: "",
      devCommand: "",
      outputDirectory: ""
    }
  };

  try {
    const response = await fetch('https://api.vercel.com/v13/deployments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${vercelToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    const data = await response.json();

    if (data.url) {
      showResult(`✅ Website berhasil dibuat!<br><a href="https://${siteName}.vercel.app" target="_blank">🔗 ${siteName}.vercel.app</a>`, 'success');
      try { sndSuccess.play(); } catch (e) {}
    } else {
      showResult(`⚠ Gagal: ${data.error?.message || 'Terjadi kesalahan'}`, 'error');
      try { sndError.play(); } catch (e) {}
    }
  } catch (err) {
    showResult('❌ Koneksi gagal ke Vercel', 'error');
    try { sndError.play(); } catch (e) {}
  }
});

/* ===== Small helpers ===== */
function showResult(message, type) {
  resultDiv.innerHTML = message;
  resultDiv.className = 'result ' + type;
}

/* Accessibility: close modal with Escape */
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeTutorial();
});