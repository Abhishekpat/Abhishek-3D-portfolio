// Sends through EmailJS. If that is not set up or fails, the visitor's own mail app takes over with the message intact.
import { EMAIL } from '../site/data.mjs';
const { VITE_APP_EMAILJS_SERVICE_ID: service, VITE_APP_EMAILJS_TEMPLATE_ID: template, VITE_APP_EMAILJS_PUBLIC_KEY: key } = import.meta.env;

export function wireForm(form) {
  if (!form) return;
  const status = form.querySelector('.status'), btn = form.querySelector('button');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    for (const f of form.elements) if (f.name) f.value = f.value.trim();
    const bad = [...form.elements].find((f) => f.willValidate && (!f.checkValidity() || (f.type === 'email' && !/@[^@\s]+\.[^@\s.]{2,}$/.test(f.value))));
    if (bad) { bad.focus(); status.textContent = bad.name === 'from_email' ? 'That email address doesn’t look complete.' : bad.name === 'message' ? 'Write a line or two about it (at least 10 characters).' : 'Add your name so I know who’s writing.'; return; }
    const d = Object.fromEntries(new FormData(form));
    const mail = `mailto:${EMAIL}?subject=${encodeURIComponent(`From ${d.from_name}, via your site`)}&body=${encodeURIComponent(d.message)}`;
    btn.disabled = true; status.textContent = 'Sending…';
    try {
      if (!service || !template || !key) throw new Error('not configured');
      const r = await fetch('https://api.emailjs.com/api/v1.0/email/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ service_id: service, template_id: template, user_id: key, template_params: { ...d, to_name: 'Abhishek Patil', to_email: EMAIL, phone: '' } }) });
      if (!r.ok) throw new Error(await r.text());
      form.reset(); status.textContent = 'Sent. I’ll write back to you soon.';
    } catch (err) {
      console.warn('Form:', err.message); status.innerHTML = 'That didn’t send. '; const a = document.createElement('a'); a.href = mail; a.textContent = 'Send it from your own email instead'; status.append(a, '. Your message is already filled in.');
    }
    btn.disabled = false;
  });
}
