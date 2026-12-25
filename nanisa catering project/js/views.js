// ===== Tampilan tiap halaman =====
const logoHtml = () => logo ? `<img class="logo" src="${aman(logo)}" alt="Logo Nanisa Catering">` : LOGO_SEMENTARA;
const foto = m => m.foto ? `<img class="foto" src="${aman(m.foto)}" alt="${aman(m.nama)}">` : '<div class="foto">Foto menu</div>';
const catatanMode = () => DB.mode === 'demo' ? '<div class="mode">Mode demo: data hanya tersimpan di browser ini. Isi js/config.js untuk memakai database.</div>' : '';

function isian(){
  return `<label>Nama<input id="nama"></label>
  <label>Nomor WhatsApp<input id="wa" type="tel"></label>
  <label>Menu<select id="pilih">${menu.map(m => `<option value="${m.id}">${aman(m.nama)}</option>`).join('')}</select></label>
  <label>Jumlah porsi<input id="porsi" type="number" min="1"></label>
  <label>Tanggal kirim<input id="tanggal" type="date" min="${tgl(0)}"></label>
  <label>Jam kirim (boleh dikosongkan)<input id="jam" type="time"></label>
  <label>Alamat<textarea id="alamat" rows="2"></textarea></label><p id="salah" class="awas"></p>`;
}

function kartuPesanan(p){
  const total = p.porsi * p.harga;
  return `<div class="baris"><b>${rapi(p.tanggal)}${p.jam ? ', ' + aman(p.jam) : ''}: ${aman(p.nama)}</b><br>
  ${aman(p.nama_menu)}, ${p.porsi} porsi<br>
  <span class="redup">WA ${aman(p.wa)}. ${aman(p.alamat)}</span><br>
  <span class="redup">Total ${rp(total)}, sisa ${rp(Math.max(0, total - p.dp))}. Status: ${p.status === 'Baru' ? 'Disetujui' : p.status}</span><br>
  ${p.status === 'Menunggu' ? `<button class="kecil" onclick="ubah('${p.id}','Baru')">Setujui</button>
  <button class="kecil" onclick="ubah('${p.id}','Ditolak')">Tolak</button>` : ''}
  ${p.status === 'Baru' ? `<label>Uang muka (Rp)<input type="number" min="0" value="${p.dp}" onchange="ubahDp('${p.id}',this.value)"></label><button class="kecil" onclick="ubah('${p.id}','Terkirim')">Tandai terkirim</button>
  <button class="kecil" onclick="ubah('${p.id}','Batal')">Batalkan</button>` : ''}</div>`;
}

const layar = {
  Pesan(){
    return `<div class="hero">${logoHtml()}<h1>Nanisa Catering</h1><div>Masakan rumahan untuk setiap acara</div></div>
    ${catatanMode()}<h2>Menu kami</h2>
    ${menu.length ? `<div class="grid">${menu.map(m => `<div class="produk">${foto(m)}<div class="nama">${aman(m.nama)}</div>${rp(m.harga)} per porsi<br><button class="kecil" onclick="pilihMenu('${m.id}')">Pesan</button></div>`).join('')}</div>
    <h2>Form pesanan</h2>${isian()}
    <button class="utama" onclick="simpanPesanan()">Kirim pesanan</button>` : '<p class="redup" style="text-align:center">Menu belum tersedia.</p>'}
    <button class="kecil" onclick="buka(masuk?'Beranda':'Masuk')">Masuk sebagai pemilik</button>`;
  },
  Terima(){
    return `<h1>Pesanan diterima</h1><p>Menunggu persetujuan. Kami akan menghubungi lewat WhatsApp.</p>
    <button class="utama" onclick="buka('Pesan')">Kembali ke katalog</button>`;
  },
  Masuk(){
    return `<h1>Masuk pemilik</h1>
    ${DB.mode === 'demo' ? '<p class="redup">Mode demo. Email: pemilik@nanisa.test, sandi: demo1234</p>' : ''}
    <label>Email<input id="email" type="email" autocomplete="username"></label>
    <label>Kata sandi<input id="sandi" type="password" autocomplete="current-password"></label><p id="salah" class="awas"></p>
    <button class="utama" onclick="login()">Masuk</button>
    <button class="kecil" onclick="buka('Pesan')">Kembali</button>`;
  },
  Beranda(){
    const tunggu = pesanan.filter(p => p.status === 'Menunggu');
    const a = aktif(), lewat = a.filter(p => p.tanggal < tgl(0)), dekat = a.filter(p => p.tanggal >= tgl(0) && p.tanggal <= tgl(3));
    return `<h1>Nanisa Catering</h1>
    ${lewat.length ? `<p class="awas">${lewat.length} pesanan lewat tanggal, cek statusnya.</p>` : ''}
    <p class="${dekat.length ? 'awas' : 'redup'}">${dekat.length ? dekat.length + ' pesanan harus dikirim dalam 3 hari.' : 'Tidak ada pesanan dalam 3 hari ini.'}</p>
    <button class="utama" onclick="buka('Tambah')">Tambah pesanan</button>
    <button class="kecil" onclick="segarkan()">Muat ulang</button>
    <button class="kecil" onclick="keluar()">Keluar</button>
    <h2>Menunggu persetujuan (${tunggu.length})</h2>${tunggu.map(kartuPesanan).join('') || '<p class="redup">Tidak ada.</p>'}
    <h2>Pesanan terdekat</h2>${a.slice(0, 3).map(kartuPesanan).join('') || '<p class="redup">Belum ada pesanan.</p>'}`;
  },
  Tambah(){
    return `<h1>Pesanan baru</h1>${isian()}
    <label>Uang muka (Rp)<input id="dp" type="number" min="0" value="0"></label>
    <button class="utama" onclick="simpanPesanan()">Simpan pesanan</button>`;
  },
  Pesanan(){
    const semua = [...pesanan].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    return `<h1>Semua pesanan</h1>${semua.map(kartuPesanan).join('') || '<p class="redup">Belum ada pesanan.</p>'}`;
  },
  Belanja(){
    let toko = '';
    const daftar = hitung().map(b => {
      const judul = b.toko !== toko ? `<h2>${aman(toko = b.toko)}</h2>` : '';
      return judul + `<label class="baris"><input type="checkbox" data-k="${aman(b.k)}" ${centang[b.k] ? 'checked' : ''} onchange="centang[this.dataset.k]=this.checked"><span>${aman(b.bahan)}: ${b.teks}</span></label>`;
    }).join('');
    return `<h1>Daftar belanja</h1>
    <label>Dari<input type="date" value="${dari}" onchange="dari=this.value;centang={};tampil()"></label>
    <label>Sampai<input type="date" value="${sampai}" onchange="sampai=this.value;centang={};tampil()"></label>
    ${daftar ? daftar + '<button class="utama" onclick="kirimWA()">Kirim ke WhatsApp</button>' : '<p class="redup">Tidak ada pesanan di tanggal ini.</p>'}`;
  },
  Menu(){
    const e = menu.find(x => x.id === editId) || {nama:'', harga:'', resep:[]};
    return `<h1>Menu dan resep</h1>
    <h2>Logo usaha</h2><div class="baris" style="text-align:center">${logoHtml()}<label>Ganti logo<input type="file" accept="image/*" onchange="gantiLogo(this)"></label></div>
    <h2>Daftar menu</h2>
    ${menu.map(m => `<div class="baris">${foto(m)}<label>Ganti foto<input type="file" accept="image/*" onchange="gantiFoto('${m.id}',this)"></label><b>${aman(m.nama)}</b>, ${rp(m.harga)}<br>
    <span class="redup">Per porsi: ${m.resep.map(r => aman(r[0]) + ' ' + r[1] + ' ' + aman(r[2])).join(', ')}</span><br>
    <button class="kecil" onclick="ubahMenu('${m.id}')">Ubah</button><button class="kecil bahaya" onclick="hapusMenu('${m.id}')">Hapus</button></div>`).join('') || '<p class="redup">Belum ada menu.</p>'}
    <h2>${editId ? 'Ubah menu' : 'Tambah menu'}</h2>
    <label>Nama menu<input id="mnama" value="${aman(e.nama)}"></label>
    <label>Harga per porsi<input id="mharga" type="number" min="0" value="${aman(e.harga)}"></label>
    <label>Bahan per porsi, satu baris satu bahan:<br>nama, jumlah, satuan, tempat beli
    <textarea id="mresep" rows="4" placeholder="Beras, 100, g, Toko sembako">${aman(resepKeTeks(e.resep))}</textarea></label>
    <p id="salah" class="awas"></p>
    <button class="utama" onclick="simpanMenu()">${editId ? 'Simpan perubahan' : 'Simpan menu'}</button>
    ${editId ? '<button class="kecil" onclick="batalUbah()">Batal</button>' : ''}`;
  }
};
