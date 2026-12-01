'use strict';
const form = document.getElementById('unlock');
const field = document.getElementById('password');
const errorBox = document.getElementById('error');
const submitButton = document.getElementById('unlock-button');
const from64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
form.addEventListener('submit', async event => {
  event.preventDefault();
  submitButton.disabled = true;
  errorBox.textContent = '';
  try {
    if (!window.crypto?.subtle) throw new Error('Потрібен HTTPS або localhost.');
    const response = await fetch('./schedule.enc.json', {cache:'no-store'});
    if (!response.ok) throw new Error('Зашифрований файл графіка відсутній.');
    const envelope = await response.json();
    if (envelope.version !== 1 || envelope.iterations !== 600000) throw new Error('Непідтримуваний формат графіка.');
    const material = await crypto.subtle.importKey('raw',new TextEncoder().encode(field.value),'PBKDF2',false,['deriveKey']);
    const key = await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:from64(envelope.salt),iterations:envelope.iterations},material,{name:'AES-GCM',length:256},false,['decrypt']);
    let plain;
    try { plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(envelope.iv)},key,from64(envelope.ciphertext)); }
    catch { throw new Error('Неправильний пароль або пошкоджені дані.'); }
    const parsed = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain));
    if (!Array.isArray(parsed)) throw new Error('Некоректний формат графіка.');
    days = parsed;
    init();
    field.value = '';
    field.type = 'password';
    visibilityButton?.setAttribute('aria-pressed', 'false');
    visibilityButton?.setAttribute('aria-label', 'Показати пароль');
    document.body.classList.remove('locked');
  } catch (err) { errorBox.textContent = err.message || 'Не вдалося відкрити графік.'; }
  finally { submitButton.disabled = false; }
});

// Presentation only: toggle password visibility.
const visibilityButton = document.getElementById('toggle-password');
visibilityButton?.addEventListener('click', () => {
  const show = field.type === 'password';
  field.type = show ? 'text' : 'password';
  visibilityButton.setAttribute('aria-pressed', String(show));
  visibilityButton.setAttribute('aria-label', show ? 'Приховати пароль' : 'Показати пароль');
});
