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

  // Ölçek yalnızca vaka kartlarına uygulanır; navigasyon ve üst/alt menüler değişmez.
  const kompaktStil = document.createElement('style');
  kompaktStil.textContent = `
    #acik .kart{width:calc(100% - 6px);max-width:680px;margin:0 auto 12px;box-sizing:border-box}
    #acik .kapak{padding:12px 13px}
    #acik .kapak h3{font-size:19px;line-height:1.25;margin:8px 0 6px}
    #acik .kapak-alt{font-size:12px}
    #acik .govde{padding:9px 9px 4px;gap:9px}
    #acik .blk h4{padding:7px 10px;font-size:12px}
    #acik .blk .ic{padding:5px 10px 9px}
    #acik .sat{grid-template-columns:minmax(80px,39%) minmax(0,1fr);gap:6px;padding:6px 0;font-size:14px}
    #acik .sat span{font-size:13px}
    #acik .adres{font-size:15px;line-height:1.35;padding:5px 0}
    #acik .btn.ikili{min-height:44px;padding:9px;font-size:14px}
    #acik .ad{gap:9px;min-height:49px;padding:4px 0}
    #acik .ad span{font-size:14px}
    #acik .ad button{min-height:44px}
    #acik .icap-btn,#acik .rapor-btn{min-height:48px;font-size:14px}
    #vakaSistemLog{margin-top:18px;padding:14px;background:var(--kart);border:1px solid var(--cizgi);border-radius:14px}
    #vakaSistemLog h3{margin:0 0 10px;font-size:17px}
    #vakaSistemLog .logArac{display:flex;gap:7px;align-items:stretch;margin-bottom:10px}
    #vakaSistemLog input{flex:1;min-width:0;border:1px solid var(--cizgi);border-radius:9px;padding:10px;color:var(--yazi);background:var(--kart);font:inherit}
    #vakaSistemLog .logArac .btn{width:auto;margin:0;min-height:44px}
    #vakaSistemLog .logKayit{padding:11px 0;border-bottom:1px solid var(--cizgi);overflow-wrap:anywhere}
    #vakaSistemLog .logKayit:last-child{border-bottom:0}
    #vakaSistemLog .logUst{display:flex;justify-content:space-between;gap:10px;font-size:12px;color:var(--soluk)}
    #vakaSistemLog .logAd{font-weight:700;font-size:15px;margin-top:4px}
    #vakaSistemLog .logHareket{font-size:14px;margin:3px 0}
  `;
  document.head.appendChild(kompaktStil);

  // KVKK: açık vakaların kişisel bilgileri yalnızca çalışan sayfanın belleğinde
  // tutulur. Eski önbellekteki kopyaları da ilk açılışta temizle.
  const vakaKapali = (v) => !!(v.gorev_atanmadi_at || v.kvkk_kapandi_at || String(v.donus ?? '').trim() || String(v.yol_donus ?? '').trim());
  const gorevAtanmadiUygun = (v) => !vakaKapali(v) && !(v.dispatches || []).length && !String(v.varis ?? '').trim() && !String(v.ayrilis ?? '').trim();
  const kisiselSil = (v) => ({ ...v, telefon: '', adres: '', adres_not: '' });
  const kapaliTemizle = (v) => vakaKapali(v) ? kisiselSil(v) : v;
  const vakaOnbellekYaz = (liste) => yaz('vakalar', liste.map(kisiselSil));
  const eskiVakalar = oku('vakalar', []);
  let sunucu = Array.isArray(eskiVakalar) ? eskiVakalar.map(kisiselSil) : [];
  vakaOnbellekYaz(sunucu);
  let kuyruk = oku('kuyruk', []);       // henüz gönderilemeyen işlemler
  let bagli = false, santralSn = null, sonAlis = oku('sonAlis', null), token = oku('fcm', null);
  let gonderiliyor = false, basladi = false, sonCizim = '';
  let raporlar = new Set(oku('raporlar', []));
  const ICAP_API = 'https://avrdeswpdubsonijbajt.supabase.co';
  const ICAP_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF2cmRlc3dwZHVic29uaWpiYWp0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMxMjMzODEsImV4cCI6MjEwODY5OTM4MX0.2bnmnhjk6g3fS9zEOda552GZpZ6TjY0889pd9DT6zl4';
  const SAYFA = location.origin;                                   // bu uygulamanın adresi
  const ICAP_ORIGIN = 'https://itfaiyeseydisehir-ia.github.io';    // icap ve rapor sayfalarının adresi
  const ICAP_URL = 'https://itfaiyeseydisehir-ia.github.io/icap-takip-sistemi/';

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
    return liste.map(kapaliTemizle);
  }

  function islem(fn, a) {
    kuyruk.push({ fn, a, kimlik: icapKimlik() });
    yaz('kuyruk', kuyruk);
    ciz();
    gonder();
  }

  // Yerel JWT okuma sadece kuyruk sahibini karşılaştırır. Gerçek kimlik
  // doğrulaması oturum-ac içinde İcap sunucusunca yapılır.
  function icapKimlik() {
    try {
      const t = oku('icapOturumDepo', null)?.access_token;
      const p = t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
      return JSON.parse(atob(p.padEnd(Math.ceil(p.length/4)*4,'='))).sub || '';
    } catch (_) { return ''; }
  }
  async function vakaIslem(fn, a, kimlik = icapKimlik()) {
    const t = oku('icapOturumDepo',null)?.access_token;
    // Eski kuyruk/ortak hesap: mevcut RPC işi sürdürür; logda doğrulanmamış görünür.
    if (!t || !kimlik || kimlik !== icapKimlik()) return sb.rpc(fn,a);
    const r = await sb.functions.invoke('oturum-ac',{body:{token:t,islem:'vaka_islem',fn,a}});
    if (!r.error && r.data?.ok) return {data:fn==='vaka_gorev_atanmadi'?r.data.kapandi_at:null,error:null,status:200};
    const status = r.error?.context?.status;
    // Süresi dolmuş oturum eski kanal üzerinden kayda devam eder, isim uydurulmaz.
    if (status === 401) return sb.rpc(fn,a);
    let mesaj = 'İşlem onayı alınamadı.';
    try { const e=await r.error.context.json(); mesaj=e.hata || mesaj; } catch (_) {}
    return {error:{message:mesaj},status};
  }

  async function gonder() {
    if (gonderiliyor) return;
    gonderiliyor = true;
    while (kuyruk.length) {
      const is = kuyruk[0];
      const { error, status } = await vakaIslem(is.fn, is.a, is.kimlik || '');
      // Ağ, oturum veya sunucu sorunu: sırayı koru, sonra yine dene
      if (error && (!status || status === 401 || status === 429 || status >= 500)) break;
      if (error) tost('Bir işlem sunucu tarafından reddedildi: ' + error.message);
      // Başarılı işlem, sunucudan yeniden okunana kadar da ekranda kalsın
      if (!error) { sunucu = vakalar(); vakaOnbellekYaz(sunucu); }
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
      sunucu = data.map(kapaliTemizle);
      sonAlis = saat();
      vakaOnbellekYaz(sunucu); yaz('sonAlis', sonAlis);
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

  const IK = {
    dosya: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    tel: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    saat: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arac: '<path d="M2 17V10h11v7M13 12h4.5L21 15v2"/><path d="M3 6.5h9M4.5 6.5V10M7.5 6.5V10M10.5 6.5V10"/><circle cx="6.5" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
    damla: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    yol: '<path d="M3 11l18-8-8 18-2-8z"/>',
    tik: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    kalem: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    rapor: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>',
  };
  const ik = (n) => `<svg class="ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IK[n]}</svg>`;
  const HIDRANT = 'https://itfaiyeseydisehir-ia.github.io/seydisehir-hidrant-takip-sistemi/';
  const bolum = (ikon, ad, icerik) => `<section class="blk"><h4>${ik(ikon)}${ad}</h4><div class="ic">${icerik}</div></section>`;
  const sat = (e, d) => `<div class="sat"><span>${e}</span><b>${d}</b></div>`;

  // NG112'nin iki adres alanını da koru; gerekirse ayrı ayrı arat.
  function haritaAramalari(v) {
    const temizle = (x) => {
      const t = String(x ?? '').replace(/\s+/g, ' ').trim();
      return /^(?:belirtilmemiş|belirtilmemis|yok|[-–—]+)$/iu.test(t) ? '' : t;
    };
    const genislet = (x) => x
      .replace(/(^|[\s,])mah\.(?=[\s,]|$)/giu, '$1Mahallesi')
      .replace(/(^|[\s,])(?:sk|sok)\.(?=[\s,]|$)/giu, '$1Sokak')
      .replace(/(^|[\s,])(?:cd|cad)\.(?=[\s,]|$)/giu, '$1Caddesi')
      .replace(/(^|[\s,])blv\.(?=[\s,]|$)/giu, '$1Bulvarı');
    const hamNot = temizle(v.adres_not);
    const ilceBelirsiz = /^İlçe okunamadı, adresi kontrol edin\./iu.test(hamNot);
    const adres = genislet(temizle(v.adres));
    // Betiğin uyarısını arama metninden çıkar, gerçek açıklamayı koru.
    const not = genislet(temizle(hamNot.replace(/^İlçe okunamadı, adresi kontrol edin\.\s*/iu, '')));
    const sorgu = (parcalar) => {
      const metin = parcalar.filter(Boolean).join(', ').replace(/[,\s]+$/, '').trim();
      if (!metin) return '';
      const bolge = [];
      if (!ilceBelirsiz && !/seydişehir|seydisehir/iu.test(metin)) bolge.push('Seydişehir');
      if (!/\bkonya\b/iu.test(metin)) bolge.push('Konya');
      if (!/türkiye|turkiye|turkey/iu.test(metin)) bolge.push('Türkiye');
      return [metin, ...bolge].join(', ');
    };
    const url = (q) => q ? 'https://yandex.com/maps/?text=' + encodeURIComponent(q) : '';
    return { birlikte: url(sorgu([adres, not])), adres: url(sorgu([adres])), not: url(sorgu([not])) };
  }

  function haritaButonlari(v) {
    const h = haritaAramalari(v);
    const link = (href, ad) => `<a class="btn ikili b-yol" target="_blank" rel="noopener" href="${esc(href)}">${ik('yol')}${ad}</a>`;
    if (!h.birlikte) return '<p class="not">Aranabilecek adres bilgisi bulunamadı.</p>';
    return '<div class="satir">' + link(h.birlikte, 'Yandex – Yol tarifi') + '</div>' +
      (h.adres && h.not && h.adres !== h.not
        ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">' +
          `<a class="btn" style="width:auto;font-size:13px;min-height:44px;margin:0" target="_blank" rel="noopener" href="${esc(h.adres)}">Sadece adres</a>` +
          `<a class="btn" style="width:auto;font-size:13px;min-height:44px;margin:0" target="_blank" rel="noopener" href="${esc(h.not)}">Adres açıklaması</a></div>`
        : '');
  }

  function kart(v) {
    const id = esc(v.id);
    const kapali = vakaKapali(v);
    const gorevAtanmadi = !!v.gorev_atanmadi_at;
    const tel = String(v.telefon || '').replace(/[^\d+]/g, '');
    const siradaki = ASAMALAR.find(([k]) => !asamaSaat(v, k));
    const adim = ([k, ad]) => {
      const t = asamaSaat(v, k);
      if (t) return `<li class="ad tamam"><i>${ik('tik')}</i><span>${ad}</span><button data-is="${k}" class="saat-et" aria-label="${ad} saatini düzelt">${esc(kisa(t))}${ik('kalem')}</button></li>`;
      if (siradaki && siradaki[0] === k) return `<li class="ad sira"><i></i><span>${ad}</span><button data-is="${k}" class="kaydet">ŞİMDİ KAYDET</button></li>`;
      return `<li class="ad"><i></i><span>${ad}</span><button data-is="${k}" class="kucuk">Kaydet</button></li>`;
    };
    const raporlu = v.report || raporlar.has(String(v.id));
    const araclar = v.dispatches.length
      ? `<div class="cip">${v.dispatches.map((d) => `<span>${ik('arac')}${esc(d.plate)}</span>`).join('')}</div>`
      : '<p class="not">Henüz araç çıkışı kaydedilmedi.</p>';
    return `<article class="kart ${kapali ? 'bitti' : ''}" data-id="${id}" data-tanim="${esc(v.tanim)}">
      <div class="kapak">
        <div class="kapak-ust" style="justify-content:flex-end"><span class="durum-rozet">${kapali ? 'VAKA KAPATILDI ✓' : 'AÇIK VAKA'}</span></div>
        <h3>${esc(v.tanim)}</h3>
        ${gorevAtanmadi ? '<div style="font-weight:700;font-size:14px;margin:4px 0 8px">Görev atanmadı · Araç çıkışı yok</div>' : ''}
        <div class="kapak-alt"><span>Çağrı <b>${esc(v.cagri_zamani)}</b></span></div>
      </div>
      <div class="govde">
        ${bolum('dosya', 'VAKA BİLGİLERİ', sat('Vaka No', '#' + id) + sat('Olay Türü', esc(v.tur)) + sat('Açıklama', esc(v.aciklama)))}
        ${kapali
          ? '<div style="display:flex;align-items:flex-start;gap:10px;padding:14px;border:1px solid #cbd5e1;border-radius:12px;background:#f1f5f9;color:#334155"><span aria-hidden="true" style="font-size:20px">🔒</span><div><strong>İletişim ve adres bilgileri kapatıldı</strong><p style="font-size:13px;margin:5px 0 0">KVKK kapsamında vaka sonuçlandığında bu bilgiler kaldırılır.</p></div></div>'
          : bolum('tel', 'İLETİŞİM', sat('Haber Veriş Şekli', esc(v.haber_veris)) + sat('Telefon', esc(v.telefon)) + (tel.length >= 10 ? `<a class="btn ikili b-tel" href="tel:${tel}">${ik('tel')}İhbarcıyı ara</a>` : '')) +
            bolum('pin', 'ADRES', `<div class="adres">${esc(v.adres)}</div>` + (v.adres_not ? sat('Adres açıklaması', esc(v.adres_not)) : '') +
              haritaButonlari(v) + (!bagli && !v.adres && !v.adres_not ? '<p class="not">Kişisel adres bilgileri önbellekte saklanmaz. Bilgileri NG112 üzerinden kontrol edin.</p>' : ''))}
        ${bolum('saat', 'ZAMAN', sat('Çağrı zamanı', esc(v.cagri_zamani)))}
        ${bolum('arac', 'OPERASYON', gorevAtanmadi ? '<p class="not">Görev atanmadığı için araç çıkışı yapılmadı.</p>' : araclar + (v.dispatches.length && !kapali ? `<button class="btn ikili b-arac" data-is="arac">${ik('arac')}Araç ekle</button>` : ''))}
        ${bolum('saat', 'ZAMAN ÇİZELGESİ', gorevAtanmadi ? '<p class="not">Görev atanmadı. Çıkış ve dönüş saatleri oluşturulmadı.</p>' : `<ol class="adimlar">${ASAMALAR.map(adim).join('')}</ol>`)}
        ${gorevAtanmadiUygun(v) ? `<button type="button" class="btn ikili" style="background:linear-gradient(135deg,#9a3412,#c2410c);color:#fff;width:100%;min-height:50px;margin-top:12px" data-is="gorev-atanmadi">${ik('tik')}Görev Atanmadı – Vakayı Kapat</button>` : ''}
      </div>
      ${gorevAtanmadi ? '' : `<button class="icap-btn ${v.icap_cagri ? 'yapildi' : ''}" data-icap="${id}">${ik('tel')}<span>${v.icap_cagri ? 'İcap Görevlisi Çağrısı yapıldı ✓ · ' + esc(kisa(v.icap_cagri)) : 'İcap Görevli Çağrısı'}</span></button>`}
      <button class="rapor-btn" data-is="rapor">${ik('rapor')}${raporlu ? 'Olay yeri raporu ✓ · düzenle' : 'Olay yeri raporu'}</button>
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
      $('acik').innerHTML = l.map(kart).join('') || '<p class="not">Vaka yok.</p>';
      $('filo').innerHTML = ARACLAR.map((p) => `<div class="arac ${b.has(p) ? 'mesgul' : ''}">${p}<span>${b.has(p) ? 'Vakada' : 'Hazır'}</span></div>`).join('');
    }
  }

  function tost(m) {
    $('tost').textContent = m; $('tost').hidden = false;
    clearTimeout(tost.t); tost.t = setTimeout(() => { $('tost').hidden = true; }, 3500);
  }

  /* ---------- Vaka işlemleri ---------- */
  /* Ana sekmeler: 112 Vaka Takip / İcap Takip */
  let icapYuklendi = false, icapBaglam = null;
  function anaSekme(ad) {
    const icap = ad === 'icap';
    document.querySelectorAll('#anaSekme button').forEach((x) => (x.dataset.ana === ad ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
    $('icapEkran').hidden = !icap;
    document.querySelector('main').hidden = icap;
    document.querySelector('nav').hidden = icap;
    $('uyarilar').hidden = icap;
    if (icap && !icapYuklendi) { icapYuklendi = true; $('icapCerceve').src = ICAP_URL; }
    if (icap && icapBaglam) icapBaglamiGonder();
  }
  // Vaka bilgisi icap sayfasına iletilir (sayfa hazır olunca da, açıkken de)
  function icapBaglamiGonder() {
    try { $('icapCerceve').contentWindow.postMessage({ tip: 'vaka-baglam', ...icapBaglam }, 'https://itfaiyeseydisehir-ia.github.io'); } catch (e) {}
  }
  let icapSesVar = false;
  $('icapCerceve').addEventListener('load', () => { setTimeout(() => { if (!icapSesVar) tani('4 sn: icap sayfası HİÇ mesaj göndermedi'); }, 4000); tani('iframe yüklendi' + (icapOturum ? '' : ', gönderilecek oturum YOK')); icapOturumuGonder(); if (icapOturum) icapOturumTekrar(); if (icapBaglam) icapBaglamiGonder(); });
  document.querySelector('#anaSekme').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-ana]');
    if (b) anaSekme(b.dataset.ana);
  });

  document.querySelector('main').addEventListener('click', (e) => {
    const a = e.target.closest('button[data-icap]');
    if (!a) return;
    const v = vaka_(a.dataset.icap);
    // Çağrı saati ilk basan telefondan kaydedilir ve tüm telefonlarda görünür
    islem('vaka_asama', { p_id: a.dataset.icap, p_alan: 'icap_cagri', p_saat: saat(), p_duzelt: false });
    icapBaglam = { vakaId: String(a.dataset.icap), tur: v?.tur || '', aciklama: v?.aciklama || '' };
    anaSekme('icap');
  });
  const vaka_ = (id) => vakalar().find((x) => String(x.id) === String(id));

  let secili = null, bekleyen = null;
  const vakaBul = (id) => vakalar().find((x) => String(x.id) === id);

  const gorevKapanisBekliyor = new Set();
  async function gorevAtanmadiKapat(id, dugme) {
    if (gorevKapanisBekliyor.has(id)) return;
    const v = vakaBul(id);
    if (!v || !gorevAtanmadiUygun(v)) { tost('Vaka artık görevsiz kapanışa uygun değil.'); return; }
    if (!navigator.onLine || !bagli) { tost('Bu kapanış için sunucu bağlantısı gerekli.'); return; }
    if (kuyruk.some(x => String(x.a?.p_id) === id)) { tost('Bu vaka için bekleyen işlemleri önce tamamlayın.'); return; }
    if (!confirm('NG112 tarafından bize görev atanmadığından emin misiniz? Vaka kapatılacak, telefon ve adres bilgileri silinecek.')) return;
    gorevKapanisBekliyor.add(id);
    dugme.disabled = true;
    try {
      const { data, error } = await vakaIslem('vaka_gorev_atanmadi', { p_id: id });
      if (error || !data) { tost('Vaka kapatılamadı: ' + (error?.message || 'Sunucu onayı alınamadı.')); await yenile(); return; }
      sunucu = sunucu.map(x => String(x.id) === id ? kisiselSil({ ...x, gorev_atanmadi_at: data, kvkk_kapandi_at: data }) : x);
      vakaOnbellekYaz(sunucu);
      ciz(); tost('Görev atanmadı – vaka kapatıldı.');
      await yenile();
    } catch (_) { tost('Sunucu yanıtı alınamadı; vaka durumunu yenileyin.'); }
    finally { gorevKapanisBekliyor.delete(id); dugme.disabled = false; }
  }

  document.querySelector('main').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-is]');
    if (!b) return;
    const kartEl = b.closest('.kart');
    secili = kartEl.dataset.id;
    const v = vakaBul(secili);
    const is = b.dataset.is;
    if (!v) return;
    if (is === 'gorev-atanmadi') { gorevAtanmadiKapat(secili, b); return; }
    if (v.gorev_atanmadi_at && is !== 'rapor') return;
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
    window.raporOturumBaslat();
  }
  $('raporKapat').onclick = () => { $('raporPerde').hidden = true; $('raporCerceve').src = 'about:blank'; yenile(); };

  /* ---------- Menü, giriş, bildirim ---------- */
  const logPanel = document.createElement('section');
  logPanel.id = 'vakaSistemLog';
  logPanel.innerHTML = '<h3>Sistem Log</h3><div class="logArac"><input id="logVakaNo" type="text" inputmode="numeric" placeholder="Vaka no (isteğe bağlı)" aria-label="Vaka no"><button id="logYenile" type="button" class="btn">Yenile</button></div><div id="logListe" role="status" class="not">Loglar burada gösterilir.</div>';
  $('s-ayarlar').appendChild(logPanel);
  let logIstek = 0;
  async function logYukle() {
    const no = String($('logVakaNo').value || '').trim().replace(/^#/, '');
    const istek = ++logIstek;
    const t = oku('icapOturumDepo',null)?.access_token;
    const uid = icapKimlik();
    $('logListe').textContent = 'Yükleniyor…';
    if (!t) { $('logListe').textContent = 'Sistem Log için kişisel hesabınızla giriş yapın.'; return; }
    try {
      const {data,error} = await sb.functions.invoke('oturum-ac',{body:{token:t,islem:'vaka_log',vaka_no:no}});
      if (istek !== logIstek || uid !== icapKimlik()) return;
      if (error || !Array.isArray(data?.kayitlar)) {
        let m = 'Sistem Log okunamadı. İcap oturumunu kontrol edip tekrar deneyin.';
        try { const e=await error.context.json(); if(e.hata) m=e.hata; } catch (_) {}
        if(istek===logIstek) $('logListe').textContent=m;
        return;
      }
      $('logListe').innerHTML = data.kayitlar.length ? data.kayitlar.map(x => {
        const tarih = new Date(x.created_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
        return `<div class="logKayit"><div class="logUst"><b>Vaka #${esc(x.vaka_no)}</b><span>${esc(tarih)}</span></div><div class="logAd">${esc(x.personel_adi)}</div><div class="logHareket">${esc(x.hareket)}</div>${x.detay ? `<div class="not">${esc(x.detay)}</div>` : ''}</div>`;
      }).join('') : 'Henüz log kaydı yok.';
    } catch (_) { if(istek===logIstek) $('logListe').textContent='Sistem Log bağlantısı kurulamadı.'; }
  }
  $('logYenile').onclick=logYukle;
  $('logVakaNo').addEventListener('keydown',e=>{if(e.key==='Enter') logYukle();});
  document.querySelector('nav').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    document.querySelectorAll('nav button').forEach((x) => x.removeAttribute('aria-current'));
    b.setAttribute('aria-current', 'page');
    document.querySelectorAll('main > section').forEach((s) => { s.hidden = s.id !== 's-' + b.dataset.s; });
    if (b.dataset.s === 'ayarlar') logYukle();
    else { logIstek++; $('logListe').textContent=''; }
  });

  let cihazKayitHazir = false, cihazBaglamaIstek = null, cihazSonBag = null;
  function cihazEsle() {
    if (!cihazKayitHazir || !token || cikisAliyor || !basladi) return;
    const oturum = oku('icapOturumDepo', null);
    const anahtar = oturum?.access_token;
    if (!anahtar) {
      $('bildirimDurumu').textContent = 'Kişisel bildirim için İcap hesabınızla giriş yapın.';
      return;
    }
    if (cihazBaglamaIstek || (cihazSonBag?.token === token && cihazSonBag?.anahtar === anahtar)) return;
    const cihaz = token;
    cihazBaglamaIstek = (async () => {
      try {
        const { data, error } = await sb.functions.invoke('oturum-ac', { body: {
          islem: 'cihaz_bagla', token: anahtar, fcm_token: cihaz
        } });
        if (error || !data?.ok) throw new Error('Eşleştirme bekleniyor');
        cihazSonBag = { token: cihaz, anahtar };
        if (!cikisAliyor && token === cihaz) $('bildirimDurumu').textContent = 'Bildirim cihazı: ' + data.ad + ' ✓';
      } catch (_) {
        if (!cikisAliyor) $('bildirimDurumu').textContent = 'Kişisel bildirim eşleştirmesi bekleniyor. İcap sekmesini açın; gerekirse tekrar giriş yapın.';
      }
    })().finally(() => { cihazBaglamaIstek = null; });
  }

  async function bildirimKur() {
    const P = window.Capacitor?.Plugins?.PushNotifications;
    const not = $('bildirimDurumu');
    if (!P) { not.textContent = 'Bildirimler yalnızca Android uygulamasında çalışır.'; return; }
    // Bildirim kanalı: ses, titreşim telefonun ayarlarından herkesçe değiştirilebilir
    await P.createChannel({ id: 'vaka_bildirim', name: 'Vaka Bildirimi', importance: 5, visibility: 1, vibration: true });
    await P.addListener('registration', async ({ value }) => {
      if (cikisAliyor) return;
      token = value; yaz('fcm', value);
      const { error } = await sb.rpc('cihaz_kaydet', { p_token: value, p_platform: 'android-v2' });
      not.textContent = error ? 'CİHAZ KAYDEDİLEMEDİ: ' + error.message : 'Bu cihaz vaka bildirimlerine kayıtlı.';
      cihazKayitHazir = true;
      cihazEsle();
    });
    await P.addListener('registrationError', () => { not.textContent = 'BİLDİRİM KAYDI BAŞARISIZ.'; });
    await P.addListener('pushNotificationReceived', yenile);
    await P.addListener('pushNotificationActionPerformed', yenile);
    const izin = await P.requestPermissions();
    if (izin.receive === 'granted') await P.register();
    else not.textContent = 'BİLDİRİM İZNİ KAPALI. Telefon ayarlarından açın.';
  }

  $('cikisYap').onclick = () => {
    if (confirm('Oturum kapanırsa bu cihaza vaka bildirimi gelmez. Devam edilsin mi?')) tamCikis(true);
  };

  function baslat() {
    $('giris').hidden = true; $('uygulama').hidden = false;
    if (basladi) return;
    basladi = true;
    ciz(); yenile();
    const hdr = () => document.documentElement.style.setProperty('--hdr', document.querySelector('header').offsetHeight + 'px');
    hdr(); addEventListener('resize', hdr); setTimeout(hdr, 500);
    bildirimKur().catch(() => {});
    if (!icapOturum) icapOturum = oku('icapOturumDepo', null);       // önceki girişten saklanan icap oturumu
    if (!icapYuklendi) { icapYuklendi = true; $('icapCerceve').src = ICAP_URL; }   // icap oturumu arka planda hazır olsun
    sb.channel('vakalar-canli').on('postgres_changes', { event: '*', schema: 'public', table: 'vakalar' }, () => yenile()).subscribe();
    setInterval(yenile, 15000);
    window.addEventListener('online', yenile);
    window.addEventListener('online', cihazEsle);
    setInterval(cihazEsle, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { yenile(); cihazEsle(); } });
  }

  /* ---------- Tek giriş: icap hesabıyla hem vaka hem icap ---------- */
  let icapOturum = null;           // girişten sonra icap sayfasına bir kez iletilir
  const taniSatirlari = []; let gonderimSayisi = 0;
  function tani(m) {
    if (taniSatirlari.length < 14) taniSatirlari.push(m);
    $('icapTani').textContent = 'Tanı: ' + taniSatirlari.join(' › ') + (gonderimSayisi ? ' › [gönderim sayısı ' + gonderimSayisi + ']' : '');
  }
  function tani2() { $('icapTani').textContent = 'Tanı: ' + taniSatirlari.join(' › ') + ' › [gönderim sayısı ' + gonderimSayisi + ']'; }
  function icapOturumuGonder() {
    if (!icapOturum) return;
    try { $('icapCerceve').contentWindow.postMessage({ tip: 'icap-oturum', ...icapOturum }, ICAP_ORIGIN); gonderimSayisi++; tani2(); } catch (e) { tani('gönderme hatası: ' + e.message); }
  }
  function raporaOturumGonder() {
    sb.auth.getSession().then(({ data }) => {
      if (!data.session) return;
      try { $('raporCerceve').contentWindow.postMessage({ tip: 'vaka-oturum', access_token: data.session.access_token, refresh_token: data.session.refresh_token }, ICAP_ORIGIN); } catch (e) {}
    });
  }
  let raporTekrar = null;
  window.raporOturumBaslat = () => {
    clearInterval(raporTekrar); let n = 0;
    raporTekrar = setInterval(() => { raporaOturumGonder(); if (++n > 8) clearInterval(raporTekrar); }, 800);
  };
  let icapTekrar = null;
  function icapOturumTekrar() {
    clearInterval(icapTekrar); let n = 0;
    icapTekrar = setInterval(() => { icapOturumuGonder(); if (!icapOturum || ++n > 12) clearInterval(icapTekrar); }, 800);
  }
  window.addEventListener('message', (e) => {
    if (e.data && e.data.tip === 'icap-durum') { icapSesVar = true; tani(e.data.m); }
    if (e.origin !== ICAP_ORIGIN) return;
    const d = e.data || {};
    if (d.tip === 'icap-oturum-tamam') { tani('icap onayladı ✓'); icapOturum = null; clearInterval(icapTekrar); }
    if (d.tip === 'icap-token' && e.source === $('icapCerceve').contentWindow && d.access_token && d.refresh_token && !cikisAliyor) { const onceki = icapKimlik(); yaz('icapOturumDepo', { access_token: d.access_token, refresh_token: d.refresh_token, eposta: d.eposta }); tani('icap oturumu saklandı'); cihazEsle(); if(onceki !== icapKimlik()) { logIstek++; $('logListe').textContent=''; if(!$('s-ayarlar').hidden) logYukle(); } }
    if (d.tip === 'vaka-oturum-tamam') clearInterval(raporTekrar);
    if (d.tip === 'icap-cikis' && !cikisAliyor && basladi) tamCikis(false);   // icap sayfasından çıkış yapılırsa her yerden çıkılır
  });

  let cikisAliyor = false;
  async function tamCikis(icapaBildir = true) {
    cikisAliyor = true;
    logIstek++; $('logListe').textContent='';
    if (icapaBildir) { try { $('icapCerceve').contentWindow.postMessage({ tip: 'cikis' }, ICAP_ORIGIN); } catch (e) {} }
    if (cihazBaglamaIstek) { try { await cihazBaglamaIstek; } catch (_) {} }
    if (token) { try { await sb.rpc('cihaz_sil', { p_token: token }); } catch (e) {} }
    try { await sb.auth.signOut(); } catch (e) {}
    localStorage.clear(); location.reload();
  }

  $('giris').onsubmit = async (e) => {
    e.preventDefault();
    const hata = $('girisHata'), dugme = $('giris').querySelector('button.ana');
    hata.textContent = 'Giriş yapılıyor…'; dugme.disabled = true;
    try {
      // 1) İcap hesabı doğrulanır (oturum burada saklanmaz; icap sayfasına iletilecek)
      const ic = window.supabase.createClient(ICAP_API, ICAP_ANON, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
      const g = await ic.auth.signInWithPassword({ email: $('eposta').value.trim().toLowerCase(), password: $('sifre').value });
      if (g.error) throw new Error(/invalid|credentials/i.test(g.error.message) ? 'E-posta veya şifre hatalı. İcap Takip Sistemi\'ne kayıtlı olmanız gerekir.' : g.error.message);
      const bag = await ic.rpc('hesabi_bagla');
      if (bag.error) throw new Error('Personel hesabı bağlantısı kontrol edilemedi.');
      // 2) Sunucu, kişinin kayıtlı personel olduğunu doğrulayıp vaka oturumunu verir
      const o = await sb.functions.invoke('oturum-ac', { body: { token: g.data.session.access_token } });
      if (o.error || !o.data?.token_hash) throw new Error(o.data?.hata || 'Vaka sistemine giriş yapılamadı. Personel kaydınız bulunamadı olabilir.');
      const v = await sb.auth.verifyOtp({ token_hash: o.data.token_hash, type: 'magiclink' });
      if (v.error) throw v.error;
      icapOturum = { access_token: g.data.session.access_token, refresh_token: g.data.session.refresh_token, eposta: g.data.user.email };
      yaz('icapOturumDepo', icapOturum);
      yaz('kisi', o.data.ad || '');
      $('giris').hidden = true; $('girisOk').hidden = false;
      $('okIsim').textContent = o.data.ad ? 'Hoş geldiniz, ' + o.data.ad : 'Hoş geldiniz';
      setTimeout(() => { $('girisOk').hidden = true; baslat(); icapOturumTekrar(); }, 1800);
    } catch (er) {
      hata.textContent = 'Giriş yapılamadı: ' + er.message;
    } finally { dugme.disabled = false; }
  };

  // Eski yöntem (yedek): ortak istasyon hesabı
  $('girisIst').onclick = async () => {
    const { error } = await sb.auth.signInWithPassword({ email: $('epostaIst').value.trim(), password: $('sifreIst').value });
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
