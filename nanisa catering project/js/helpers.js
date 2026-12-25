// ===== Fungsi bantu =====
const $ = id => document.getElementById(id);
const aman = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tgl = n => { const d = new Date(); d.setDate(d.getDate()+n); return new Date(d - d.getTimezoneOffset()*60000).toISOString().slice(0,10); };
const rapi = t => new Date(t+'T00:00').toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short'});
const rp = n => 'Rp' + Math.round(n).toLocaleString('id-ID');
const resepKeTeks = r => (r||[]).map(x => x.join(', ')).join('\n');
const teksKeResep = t => t.split('\n').filter(x => x.trim()).map(x => { const [b,j,s,k] = x.split(',').map(v => v.trim()); return [b,+j,s,k]; });

// Logo sementara, dipakai selama logo asli belum diunggah (menu Menu → Logo usaha)
const LOGO_SEMENTARA = `<svg class="logo" viewBox="0 0 100 100" role="img" aria-label="Logo Nanisa Catering"><circle cx="50" cy="50" r="47" fill="#faf3e6"/><circle cx="50" cy="50" r="40" fill="none" stroke="#7a1f2b" stroke-width="2"/><text x="50" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="46" fill="#7a1f2b">N</text></svg>`;
