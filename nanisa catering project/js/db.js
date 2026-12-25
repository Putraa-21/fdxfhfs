// ===== Penyimpanan data =====
// Mode ONLINE  : Supabase (database + login + penyimpanan foto), jika config.js terisi.
// Mode DEMO    : data disimpan di browser ini saja, untuk mencoba tanpa akun apa pun.
// Semua halaman memakai objek DB di bawah, jadi kodenya sama untuk kedua mode.
const KONFIG_ADA = !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_KEY);
const ONLINE = KONFIG_ADA && !!window.supabase;
const sb = ONLINE ? supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY) : null;
const uid = () => crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now() + Math.random().toString(16).slice(2);

// Perkecil foto sebelum disimpan (hemat kuota dan ruang penyimpanan)
function kecilkan(file, maxLebar){
  return new Promise((ok, no) => {
    if (!/^image\//.test(file.type)) return no(new Error('File harus berupa gambar.'));
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const s = Math.min(1, maxLebar / im.width), c = document.createElement('canvas');
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      c.toBlob(b => b ? ok(b) : no(new Error('Gagal memproses gambar.')), 'image/jpeg', .85);
    };
    im.onerror = () => { URL.revokeObjectURL(u); no(new Error('Gambar tidak bisa dibaca.')); };
    im.src = u;
  });
}
const keDataUrl = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });

// ---------- MODE DEMO ----------
const DEMO_KEY = 'nanisa_demo_v1';
function demoData(){
  let d; try { d = JSON.parse(localStorage.getItem(DEMO_KEY)); } catch (e) {}
  if (d) return d;
  d = { owner:false, pengaturan:{logo:null},
    menu:[
      {id:'m1',nama:'Nasi kotak ayam',harga:25000,foto:null,resep:[['Beras',100,'g','Toko sembako'],['Ayam',150,'g','Pasar'],['Cabai',10,'g','Pasar'],['Kotak makan',1,'buah','Toko plastik']]},
      {id:'m2',nama:'Snack box',harga:12000,foto:null,resep:[['Tepung',40,'g','Toko sembako'],['Telur',1,'butir','Pasar'],['Kotak snack',1,'buah','Toko plastik']]},
      {id:'m3',nama:'Nasi tumpeng mini',harga:35000,foto:null,resep:[['Beras',120,'g','Toko sembako'],['Ayam',150,'g','Pasar'],['Santan',60,'ml','Pasar']]}],
    pesanan:[{id:'p1',nama:'Bu Contoh',wa:'081200000000',alamat:'Jl. Contoh No. 1',menu_id:'m1',nama_menu:'Nasi kotak ayam',harga:25000,porsi:50,tanggal:tgl(1),jam:'10:00',dp:500000,status:'Baru'}] };
  localStorage.setItem(DEMO_KEY, JSON.stringify(d)); return d;
}
const simpanDemo = d => localStorage.setItem(DEMO_KEY, JSON.stringify(d));
const demo = {
  mode:'demo',
  async menu(){ return demoData().menu; },
  async simpanMenu(m){ const d = demoData(); const i = d.menu.findIndex(x => x.id === m.id);
    if (m.id && i >= 0) d.menu[i] = {...d.menu[i], ...m}; else d.menu.push({foto:null, ...m, id:uid()}); simpanDemo(d); },
  async hapusMenu(id){ const d = demoData(); d.menu = d.menu.filter(x => x.id !== id); simpanDemo(d); },
  async pesanan(){ return demoData().pesanan; },
  async buatPesanan(p){ const d = demoData(); d.pesanan.push({...p, id:uid()}); simpanDemo(d); },
  async ubahPesanan(id, patch){ const d = demoData(); const p = d.pesanan.find(x => x.id === id); if (p) Object.assign(p, patch); simpanDemo(d); },
  async unggah(file, lebar){ return keDataUrl(await kecilkan(file, lebar)); },
  async pengaturan(){ return demoData().pengaturan; },
  async simpanPengaturan(p){ const d = demoData(); Object.assign(d.pengaturan, p); simpanDemo(d); },
  async masuk(email, sandi){
    if (email.trim().toLowerCase() !== 'pemilik@nanisa.test' || sandi !== 'demo1234') throw new Error('Email atau kata sandi salah.');
    const d = demoData(); d.owner = true; simpanDemo(d); },
  async keluar(){ const d = demoData(); d.owner = false; simpanDemo(d); },
  async adaSesi(){ return demoData().owner; }
};

// ---------- MODE ONLINE (Supabase) ----------
const cek = r => { if (r.error) throw new Error(r.error.message); return r.data; };
const online = {
  mode:'online',
  async menu(){ return cek(await sb.from('menu').select('*').order('urutan').order('dibuat')); },
  async simpanMenu(m){ const {id, ...isi} = m;
    if (id) cek(await sb.from('menu').update(isi).eq('id', id)); else cek(await sb.from('menu').insert(isi)); },
  async hapusMenu(id){ cek(await sb.from('menu').delete().eq('id', id)); },
  async pesanan(){ return cek(await sb.from('pesanan').select('*').order('tanggal').order('jam')); },
  async buatPesanan(p){ cek(await sb.from('pesanan').insert(p)); },   // tanpa .select(): pelanggan tidak boleh membaca pesanan
  async ubahPesanan(id, patch){ cek(await sb.from('pesanan').update(patch).eq('id', id)); },
  async unggah(file, lebar){
    const b = await kecilkan(file, lebar), path = uid() + '.jpg';
    cek(await sb.storage.from('nanisa').upload(path, b, {contentType:'image/jpeg', cacheControl:'31536000'}));
    return sb.storage.from('nanisa').getPublicUrl(path).data.publicUrl; },
  async pengaturan(){ return cek(await sb.from('pengaturan').select('*').eq('id', 1).maybeSingle()) || {}; },
  async simpanPengaturan(p){ cek(await sb.from('pengaturan').update(p).eq('id', 1)); },
  async masuk(email, sandi){
    const {error} = await sb.auth.signInWithPassword({email:email.trim(), password:sandi});
    if (error) throw new Error('Email atau kata sandi salah.');
    if (!(await this.adaSesi())) { await sb.auth.signOut(); throw new Error('Akun ini bukan akun pemilik.'); } },
  async keluar(){ await sb.auth.signOut(); },
  async adaSesi(){
    const {data} = await sb.auth.getSession(); if (!data.session) return false;
    const r = await sb.rpc('is_owner'); return r.data === true; }
};
const DB = ONLINE ? online : demo;
