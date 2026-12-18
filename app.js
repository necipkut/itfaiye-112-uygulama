'use strict';
(() => {
  const URL_ = 'https://gnufozcowbsrhcxbwhkf.supabase.co';
  const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdudWZvemNvd2JzcmhjeGJ3aGtmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2MzI1MDQsImV4cCI6MjEwNTIwODUwNH0._KdQ6MvqPE0Mam2c_ozcwSyDmHW3Fc-9923lUKEEJic';
  const ARACLAR = ['42 CIB 29', '42 DDA 26', '42 BED 352', '42 CFS 14', '42 ZD 110', '42 R 0498', '42 AAJ 611', '42 AHA 36'];
  const sb = window.supabase.createClient(URL_, ANON);
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const oku = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch (e) { return v; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const saat = () => new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  let sunucu = oku('vakalar', []);      // son alınan sunucu verisi
  let kuyruk = oku('kuyruk', []);       // henüz gönderilemeyen işlemler
  let bagli = false, santralSn = null, sonAlis = oku('sonAlis', null), token = oku('fcm', null);
  let gonderiliyor = false, basladi = false, sonCizim = '';
  let raporlar = new Set(oku('raporlar', []));

  /* ---------- Veri: sunucu + bekleyen işlemler ---------- */
  function uygula(liste, { fn, a }) {
    const v = liste.find((x) => String(x.id) === a.p_id);
    if (!v) return;
    if (fn === 'vaka_asama' && (a.p_duzelt || !v[a.p_alan])) v[a.p_alan] = a.p_saat;
    if (fn === 'vaka_cikis_saat') v.dispatches = v.dispatches.map((d) => ({ ...d, time: a.p_saat }));
    if (fn === 'vaka_cikis') a.p_araclar.forEach((p) => { if (!v.dispatches.some((d) => d.plate === p)) v.dispatches.push({ plate: p, time: a.p_saat }); });
  }

  function vakalar() {
    const liste = sunucu.map((v) => ({ ...v, dispatches: [...(v.dispatches || [])] }));
    kuyruk.forEach((is) => uygula(liste, is));
    return liste;
  }

  function islem(fn, a) {
    kuyruk.push({ fn, a });
    yaz('kuyruk', kuyruk);
    ciz();
    gonder();
  }

  async function gonder() {
    if (gonderiliyor) return;
    gonderiliyor = true;
    while (kuyruk.length) {
      const is = kuyruk[0];
      const { error, status } = await sb.rpc(is.fn, is.a);
      // Ağ, oturum veya sunucu sorunu: sırayı koru, sonra yine dene
      if (error && (!status || status === 401 || status === 429 || status >= 500)) break;
      if (error) tost('Bir işlem sunucu tarafından reddedildi: ' + error.message);
      // Başarılı işlem, sunucudan yeniden okunana kadar da ekranda kalsın
      if (!error) { sunucu = vakalar(); yaz('vakalar', sunucu); }
      kuyruk.shift();
      yaz('kuyruk', kuyruk);
    }
    gonderiliyor = false;
    ciz();
  }

  async function yenile() {
    await gonder();
    const { data, error } = await sb.from('vakalar').select('*').order('created_at', { ascending: false }).limit(50);
    bagli = !error;
    if (!error) {
      const r = await sb.from('olay_raporlari').select('vaka_no').limit(300);
      if (!r.error) { raporlar = new Set(r.data.map((x) => String(x.vaka_no))); yaz('raporlar', [...raporlar]); }
      sunucu = data;
      sonAlis = saat();
      yaz('vakalar', data); yaz('sonAlis', sonAlis);
      const g = await sb.rpc('santral_gecikme');
      santralSn = g.error ? null : g.data;
    }
    ciz();
  }

  /* ---------- Ekran ---------- */
  const ASAMALAR = [
    ['cikis', 'İstasyondan çıkış'],
    ['varis', 'Olay yerine varış'],
    ['ayrilis', 'Olay yerinden ayrılış'],
    ['yol_donus', 'Yoldan dönüş'],
    ['donus', 'İstasyona dönüş'],
  ];
  const asamaSaat = (v, k) => (k === 'cikis' ? v.dispatches[0]?.time : v[k]);
  const kisa = (t) => String(t || '').slice(0, 5);

  function kart(v) {
    const id = esc(v.id);
    const tel = String(v.telefon || '').replace(/[^\d+]/g, '');
    const harita = 'https://yandex.com/maps/?text=' + encodeURIComponent(`${v.adres || ''} ${v.adres_not || ''}`);
    const siradaki = ASAMALAR.find(([k]) => !asamaSaat(v, k));
    const dugme = ([k, ad]) => {
      const t = asamaSaat(v, k);
      return t
        ? `<button class="btn adim tamam" data-is="${k}">✓ ${ad}<small>${esc(kisa(t))}</small></button>`
        : `<button class="btn adim bekle ${siradaki && siradaki[0] === k ? 'sira' : ''}" data-is="${k}">${ad}<small>Kaydet</small></button>`;
    };
    const raporlu = v.report || raporlar.has(String(v.id));
    return `<article class="kart ${v.donus ? 'bitti' : ''}" data-id="${id}" data-tanim="${esc(v.tanim)}">
      <div class="meta"><span>#${id} · ${esc(v.tur)}</span><span>Çağrı ${esc(v.cagri_zamani)}</span></div>
      <h3>${esc(v.tanim)}</h3>
      <p>${esc(v.aciklama)}</p>
      <div class="adres">${esc(v.adres)}</div>
      <div class="not">${esc(v.adres_not)}</div>
      <div class="satir">
        <a class="btn" target="_blank" rel="noopener" href="${esc(harita)}">Yol tarifi</a>
        ${tel.length >= 10 ? `<a class="btn" href="tel:${tel}">İhbarcıyı ara</a>` : ''}
      </div>
      ${v.dispatches.length ? `<div class="not">Araçlar: ${v.dispatches.map((d) => esc(d.plate)).join(', ')}</div>` : ''}
      <div class="adimlar">${ASAMALAR.map(dugme).join('')}</div>
      <div class="alt-islem">
        ${v.dispatches.length && !v.donus ? '<button class="btn" data-is="arac">Araç ekle</button>' : ''}
        <button class="btn" data-is="saat">Manuel Saat Gir/Düzelt</button>
        <button class="btn ana tam" data-is="rapor">${raporlu ? 'Olay yeri raporu ✓ (düzenle)' : 'Olay yeri raporu'}</button>
      </div>
    </article>`;
  }

  const mesgul = (l) => new Set(l.filter((v) => !v.donus).flatMap((v) => v.dispatches.map((d) => d.plate)));

  function ciz() {
    const l = vakalar();
    const uyari = [];
    if (!bagli) uyari.push(['k', `Sunucuya ulaşılamıyor. Yeni vaka GELMEYEBİLİR. Son güncelleme: ${sonAlis || 'yok'}`]);
    else if (santralSn === null || santralSn > 180) uyari.push(['k', 'Santral bilgisayarı takibi çalışmıyor görünüyor. Vakalar uygulamaya düşmeyebilir.']);
    if (kuyruk.length) uyari.push(['', `${kuyruk.length} işlem gönderilmeyi bekliyor.`]);
    $('uyarilar').innerHTML = uyari.map(([s, m]) => `<div class="uyari ${s}">${esc(m)}</div>`).join('');
    $('durum').textContent = bagli ? `Bağlı · ${sonAlis}` : 'Çevrimdışı';
    const b = mesgul(l);
    $('hazir').textContent = `${ARACLAR.filter((p) => !b.has(p)).length}/${ARACLAR.length} araç hazır`;

    // Değişmediyse kartları yeniden çizme (dokunma sırasında düğme kaymasın)
    const imza = JSON.stringify(l) + [...raporlar].join();
    if (imza !== sonCizim) {
      sonCizim = imza;
      $('acik').innerHTML = l.filter((v) => !v.donus).map(kart).join('') || '<p class="not">Açık vaka yok.</p>';
      $('biten').innerHTML = l.filter((v) => v.donus).map(kart).join('');
      $('filo').innerHTML = ARACLAR.map((p) => `<div class="arac ${b.has(p) ? 'mesgul' : ''}">${p}<span>${b.has(p) ? 'Vakada' : 'Hazır'}</span></div>`).join('');
    }
  }

  function tost(m) {
    $('tost').textContent = m; $('tost').hidden = false;
    clearTimeout(tost.t); tost.t = setTimeout(() => { $('tost').hidden = true; }, 3500);
  }

  /* ---------- Vaka işlemleri ---------- */
  let secili = null, bekleyen = null;
  const vakaBul = (id) => vakalar().find((x) => String(x.id) === id);

  document.querySelector('main').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-is]');
    if (!b) return;
    const kartEl = b.closest('.kart');
    secili = kartEl.dataset.id;
    const v = vakaBul(secili);
    const is = b.dataset.is;
    if (is === 'arac' || (is === 'cikis' && !v.dispatches.length)) {
      const dolu = mesgul(vakalar());
      $('aracListe').innerHTML = ARACLAR.map((p) => `<label><input type="checkbox" value="${p}" ${dolu.has(p) ? 'disabled' : ''}>${p}</label>`).join('');
      $('dlgArac').returnValue = ''; $('dlgArac').showModal();
    } else if (is === 'saat' || asamaSaat(v, is)) {
      saatPenceresi(v);
    } else if (is === 'rapor') {
      raporAc(v, kartEl.dataset.tanim);
    } else {
      bekleyen = is;
      $('onayBaslik').textContent = ASAMALAR.find(([k]) => k === is)[1];
      $('onaySaat').textContent = saat().slice(0, 5);
      $('dlgOnay').returnValue = ''; $('dlgOnay').showModal();
    }
  });

  $('dlgOnay').addEventListener('close', () => {
    if ($('dlgOnay').returnValue === 'tamam' && bekleyen) {
      islem('vaka_asama', { p_id: secili, p_alan: bekleyen, p_saat: saat(), p_duzelt: false });
    }
    bekleyen = null;
  });

  $('dlgArac').addEventListener('close', () => {
    if ($('dlgArac').returnValue !== 'tamam') return;
    const p = [...$('aracListe').querySelectorAll('input:checked')].map((i) => i.value);
    if (p.length) islem('vaka_cikis', { p_id: secili, p_araclar: p, p_saat: saat() });
  });

  /* Manuel saat: beş aşamanın hepsi tek pencerede */
  const SAAT_KUTU = { cikis: 'sCikis', varis: 'sVaris', ayrilis: 'sAyrilis', yol_donus: 'sYol', donus: 'sDonus' };
  function saatPenceresi(v) {
    Object.entries(SAAT_KUTU).forEach(([k, id]) => { $(id).value = kisa(asamaSaat(v, k)); });
    $('sCikis').disabled = !v.dispatches.length;
    $('sCikisNot').hidden = !!v.dispatches.length;
    $('dlgSaat').returnValue = ''; $('dlgSaat').showModal();
  }

  $('dlgSaat').addEventListener('close', () => {
    if ($('dlgSaat').returnValue !== 'tamam') return;
    const v = vakaBul(secili);
    if (!v) return;
    let n = 0;
    Object.entries(SAAT_KUTU).forEach(([k, id]) => {
      const yeni = $(id).value;
      if (!yeni || $(id).disabled || yeni === kisa(asamaSaat(v, k))) return;
      n++;
      if (k === 'cikis') islem('vaka_cikis_saat', { p_id: secili, p_saat: yeni + ':00' });
      else islem('vaka_asama', { p_id: secili, p_alan: k, p_saat: yeni + ':00', p_duzelt: true });
    });
    if (n) tost('Saat kaydedildi.');
  });

  /* Olay yeri raporu: Telegram'daki rapor sayfası tam ekran açılır */
  function raporAc(v, tanim) {
    const adres = 'https://itfaiyeseydisehir-ia.github.io/olay-yeri-raporu/?vakaId=' + encodeURIComponent(v.id) + '&olayTanimi=' + encodeURIComponent(tanim || v.tanim || '');
    $('raporBaslik').textContent = 'Rapor · #' + v.id;
    $('raporDis').href = adres;
    $('raporCerceve').src = adres;
    $('raporPerde').hidden = false;
  }
  $('raporKapat').onclick = () => { $('raporPerde').hidden = true; $('raporCerceve').src = 'about:blank'; yenile(); };

  /* ---------- Menü, giriş, bildirim ---------- */
  document.querySelector('nav').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    document.querySelectorAll('nav button').forEach((x) => x.removeAttribute('aria-current'));
    b.setAttribute('aria-current', 'page');
    document.querySelectorAll('main section').forEach((s) => { s.hidden = s.id !== 's-' + b.dataset.s; });
  });

  async function bildirimKur() {
    const P = window.Capacitor?.Plugins?.PushNotifications;
    const not = $('bildirimDurumu');
    if (!P) { not.textContent = 'Bildirimler yalnızca Android uygulamasında çalışır.'; return; }
    // Bildirim kanalı: ses, titreşim telefonun ayarlarından herkesçe değiştirilebilir
    await P.createChannel({ id: 'vaka_bildirim', name: 'Vaka Bildirimi', importance: 5, visibility: 1, vibration: true });
    await P.addListener('registration', async ({ value }) => {
      token = value; yaz('fcm', value);
      const { error } = await sb.rpc('cihaz_kaydet', { p_token: value, p_platform: 'android-v2' });
      not.textContent = error ? 'CİHAZ KAYDEDİLEMEDİ: ' + error.message : 'Bu cihaz vaka bildirimlerine kayıtlı.';
    });
    await P.addListener('registrationError', () => { not.textContent = 'BİLDİRİM KAYDI BAŞARISIZ.'; });
    await P.addListener('pushNotificationReceived', yenile);
    await P.addListener('pushNotificationActionPerformed', yenile);
    const izin = await P.requestPermissions();
    if (izin.receive === 'granted') await P.register();
    else not.textContent = 'BİLDİRİM İZNİ KAPALI. Telefon ayarlarından açın.';
  }

  $('cikisYap').onclick = async () => {
    if (!confirm('Oturum kapanırsa bu cihaza vaka bildirimi gelmez. Devam edilsin mi?')) return;
    if (token) await sb.rpc('cihaz_sil', { p_token: token });
    await sb.auth.signOut();
    localStorage.clear(); location.reload();
  };

  function baslat() {
    $('giris').hidden = true; $('uygulama').hidden = false;
    if (basladi) return;
    basladi = true;
    ciz(); yenile();
    bildirimKur().catch(() => {});
    sb.channel('vakalar-canli').on('postgres_changes', { event: '*', schema: 'public', table: 'vakalar' }, () => yenile()).subscribe();
    setInterval(yenile, 15000);
    window.addEventListener('online', yenile);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) yenile(); });
  }

  $('giris').onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await sb.auth.signInWithPassword({ email: $('eposta').value.trim(), password: $('sifre').value });
    if (error) $('girisHata').textContent = 'Giriş yapılamadı: ' + error.message;
    else baslat();
  };

  sb.auth.getSession().then(({ data }) => {
    // İnternet yokken daha önce giriş yapılmışsa son veriler gösterilir
    if (data.session || (!navigator.onLine && sonAlis)) baslat();
    else $('giris').hidden = false;
  });
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
