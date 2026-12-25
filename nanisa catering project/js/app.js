// ===== Status aplikasi, aksi, dan navigasi =====
let menu = [], pesanan = [], logo = null, masuk = false, halaman = 'Pesan';
let dari = tgl(0), sampai = tgl(7), centang = {}, editId = null;

const menuDari = id => menu.find(m => m.id === id);
const aktif = () => pesanan.filter(p => p.status === 'Baru')
  .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || (a.jam || '').localeCompare(b.jam || ''));

async function muat(){
  const [m, set] = await Promise.all([DB.menu(), DB.pengaturan()]);
  menu = m; logo = (set && set.logo) || null;
  pesanan = masuk ? await DB.pesanan() : [];
}
async function jalankan(fn){ try { await fn(); } catch (e) { alert('Terjadi masalah: ' + e.message); } }
const segarkan = () => jalankan(async () => { await muat(); tampil(); });

function hitung(){
  const hasil = {};
  aktif().filter(p => p.tanggal >= dari && p.tanggal <= sampai).forEach(p => {
    const m = menuDari(p.menu_id); if (!m) return;
    m.resep.forEach(([bahan, takar, satuan, toko]) => {
      const k = toko + '|' + bahan + '|' + satuan;
      hasil[k] = (hasil[k] || 0) + takar * p.porsi;
    });
  });
  return Object.keys(hasil).sort().map(k => {
    let [toko, bahan, satuan] = k.split('|'), n = hasil[k];
    if (n >= 1000 && (satuan === 'g' || satuan === 'ml')) { n /= 1000; satuan = satuan === 'g' ? 'kg' : 'liter'; }
    return {k, toko, bahan, teks: n.toLocaleString('id-ID') + ' ' + satuan};
  });
}

// ---------- Pesanan ----------
const ubah = (id, s) => jalankan(async () => { await DB.ubahPesanan(id, {status:s}); centang = {}; await muat(); tampil(); });
const ubahDp = (id, v) => jalankan(async () => { await DB.ubahPesanan(id, {dp: Math.max(0, +v || 0)}); await muat(); tampil(); });
function pilihMenu(id){ $('pilih').value = id; $('nama').scrollIntoView({behavior:'smooth', block:'center'}); $('nama').focus({preventScroll:true}); }
async function simpanPesanan(){
  const tamu = halaman === 'Pesan', m = menuDari($('pilih').value);
  const p = {nama:$('nama').value.trim(), wa:$('wa').value.trim(), alamat:$('alamat').value.trim(), menu_id:m ? m.id : null,
    nama_menu:m ? m.nama : '', harga:m ? m.harga : 0, porsi:+$('porsi').value, tanggal:$('tanggal').value, jam:$('jam').value || null,
    dp:tamu ? 0 : Math.max(0, +$('dp').value || 0), status:tamu ? 'Menunggu' : 'Baru'};
  if (!m || !p.nama || !p.wa || !p.alamat || !Number.isInteger(p.porsi) || p.porsi < 1 || !p.tanggal || p.tanggal < tgl(0))
    return $('salah').textContent = 'Lengkapi semua isian. Tanggal tidak boleh sudah lewat.';
  try { await DB.buatPesanan(p); } catch (e) { return $('salah').textContent = 'Gagal mengirim: ' + e.message; }
  centang = {};
  if (tamu) return buka('Terima');
  await muat(); buka('Pesanan');
}

// ---------- Login ----------
async function login(){
  try { await DB.masuk($('email').value, $('sandi').value); masuk = true; await muat(); buka('Beranda'); }
  catch (e) { $('salah').textContent = e.message; }
}
const keluar = () => jalankan(async () => { await DB.keluar(); masuk = false; pesanan = []; buka('Pesan'); });

// ---------- Menu, foto, logo ----------
async function simpanMenu(){
  const nama = $('mnama').value.trim(), harga = +$('mharga').value, resep = teksKeResep($('mresep').value);
  if (!nama || !(harga > 0) || !resep.length || resep.some(r => !r[0] || !(r[1] > 0) || !r[2] || !r[3]))
    return $('salah').textContent = 'Lengkapi nama, harga, dan tiap bahan (4 bagian dipisah koma, desimal pakai titik).';
  try { await DB.simpanMenu({id:editId || undefined, nama, harga, resep}); editId = null; await muat(); tampil(); }
  catch (e) { $('salah').textContent = 'Gagal menyimpan: ' + e.message; }
}
const ubahMenu = id => { editId = id; tampil(); scrollTo(0, document.body.scrollHeight); };
const batalUbah = () => { editId = null; tampil(); };
function hapusMenu(id){
  const m = menuDari(id);
  if (pesanan.some(p => p.menu_id === id && ['Menunggu','Baru'].includes(p.status))) return alert('Menu ini masih dipakai pesanan yang belum selesai.');
  if (!confirm(`Hapus menu "${m.nama}"?`)) return;
  jalankan(async () => { await DB.hapusMenu(id); if (editId === id) editId = null; await muat(); tampil(); });
}
const gantiFoto = (id, input) => input.files[0] && jalankan(async () => {
  const url = await DB.unggah(input.files[0], 900); await DB.simpanMenu({id, foto:url}); await muat(); tampil(); });
const gantiLogo = input => input.files[0] && jalankan(async () => {
  const url = await DB.unggah(input.files[0], 400); await DB.simpanPengaturan({logo:url}); await muat(); tampil(); });

function kirimWA(){
  const teks = 'Daftar belanja:\n' + hitung().filter(b => !centang[b.k]).map(b => `- ${b.bahan} ${b.teks} (${b.toko})`).join('\n');
  window.open('https://wa.me/?text=' + encodeURIComponent(teks), '_blank');
}

// ---------- Navigasi ----------
function buka(h){ halaman = h; tampil(); scrollTo(0, 0); }
function tampil(){
  $('isi').innerHTML = layar[halaman]();
  $('nav').style.display = masuk ? 'flex' : 'none';
  $('nav').innerHTML = ['Beranda','Pesanan','Belanja','Menu'].map(h => `<button class="${h === halaman ? 'aktif' : ''}" onclick="buka('${h}')">${h}</button>`).join('');
}

// ---------- Mulai ----------
(async () => {
  if (KONFIG_ADA && !window.supabase) { $('isi').innerHTML = '<p class="awas">Pustaka Supabase gagal dimuat. Periksa koneksi internet lalu muat ulang.</p>'; return; }
  try { masuk = await DB.adaSesi(); await muat(); }
  catch (e) {
    $('isi').innerHTML = `<p class="awas">Gagal memuat data: ${aman(e.message)}</p><p class="redup">Periksa URL dan key di js/config.js, dan pastikan supabase/schema.sql sudah dijalankan.</p>`;
    return;
  }
  halaman = masuk ? 'Beranda' : 'Pesan'; tampil();
  // Pesanan baru dari pelanggan dimuat otomatis tiap 60 detik (hanya di Beranda dan Pesanan, dan tidak saat mengetik)
  setInterval(() => { if (masuk && ['Beranda','Pesanan'].includes(halaman) && !document.activeElement.matches('input,textarea,select')) segarkan(); }, 60000);
})();
