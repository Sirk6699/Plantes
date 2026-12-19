// Saisons, météo locale, rempotage et base de plantes Perenual (optionnelle).
// Tout fonctionne sans Internet ni clé : la météo et Perenual ne font qu'affiner.
window.SEASON = (() => {
  const NAMES = {hiver: ['Hiver', '❄️'], printemps: ['Printemps', '🌱'], ete: ['Été', '☀️'], automne: ['Automne', '🍂']};
  const DEF = {on: true, hemi: 'N', force: '', meteo: false, city: null, pkey: ''};
  let S = DEF; try { S = {...DEF, ...(JSON.parse(localStorage.getItem('saison') || 'null') || {})}; } catch {}
  const saveS = () => { try { localStorage.setItem('saison', JSON.stringify(S)); } catch {} };

  /* ---------- saison du moment (saisons météorologiques) ---------- */
  function detect(d = new Date()) {
    let m = d.getMonth();
    if (S.hemi === 'S') m = (m + 6) % 12;
    return m === 11 || m <= 1 ? 'hiver' : m <= 4 ? 'printemps' : m <= 7 ? 'ete' : 'automne';
  }
  const current = () => S.force || detect();

  /* ---------- intervalle d'arrosage selon la saison et l'espèce ---------- */
  // Multiplicateur de l'intervalle : 2 = deux fois moins souvent.
  const F = {
    hiver: {c: 2.2, o: 1.4, t: 1.25, n: 1.5},
    automne: {c: 1.5, o: 1.15, t: 1.1, n: 1.2},
    printemps: {c: 1, o: 1, t: 1, n: 1},
    ete: {c: 0.85, o: 0.85, t: 0.8, n: 0.8}
  };
  function factor(meta) {
    if (!S.on) return 1;
    const s = current();
    let f = F[s][meta.grp] || 1;
    if (meta.cactus && s === 'hiver') f = 3; // cactus : presque au sec en hiver
    return f * weatherFactor();
  }

  /* ---------- météo locale (Open-Meteo, gratuit, sans clé) ---------- */
  // Seules la latitude et la longitude de la ville choisie sont envoyées. Rien d'autre.
  let W = null; try { W = JSON.parse(localStorage.getItem('meteo') || 'null'); } catch {}
  function getJSON(url) {
    if (typeof window.Android !== 'undefined' && Android.fetchJson) {
      return new Promise((ok, ko) => {
        const id = 'j' + Date.now() + Math.random().toString(36).slice(2, 6);
        pend[id] = r => { if (r.status >= 200 && r.status < 300) { try { ok(JSON.parse(r.body)); } catch (e) { ko(e); } } else ko(new Error('HTTP ' + r.status)); };
        Android.fetchJson(id, url);
        setTimeout(() => { if (pend[id]) { delete pend[id]; ko(new Error('délai')); } }, 25000);
      });
    }
    return fetch(url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  const pend = {};
  window.__jsonDone = (id, json) => { const cb = pend[id]; delete pend[id]; if (cb) cb(JSON.parse(json)); };

  async function findCity(name) {
    const j = await getJSON('https://geocoding-api.open-meteo.com/v1/search?count=5&language=fr&format=json&name=' + encodeURIComponent(name));
    return (j.results || []).map(r => ({name: r.name + (r.admin1 ? ', ' + r.admin1 : '') + (r.country ? ' (' + r.country + ')' : ''), lat: +r.latitude.toFixed(2), lon: +r.longitude.toFixed(2)}));
  }
  async function refreshWeather(force) {
    if (!S.meteo || !S.city) return null;
    if (!force && W && W.at > Date.now() - 3 * 3600e3 && W.lat === S.city.lat && W.lon === S.city.lon) return W;
    const c = S.city;
    const j = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&current=temperature_2m,relative_humidity_2m&timezone=auto&forecast_days=3`);
    const d = j.daily || {};
    const avg = a => a && a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
    W = {at: Date.now(), lat: c.lat, lon: c.lon, now: j.current?.temperature_2m ?? null, hum: j.current?.relative_humidity_2m ?? null,
      tmax: avg(d.temperature_2m_max), tmin: d.temperature_2m_min ? Math.min(...d.temperature_2m_min) : null, max: d.temperature_2m_max ? Math.max(...d.temperature_2m_max) : null};
    try { localStorage.setItem('meteo', JSON.stringify(W)); } catch {}
    return W;
  }
  const fresh = () => S.meteo && W && W.at > Date.now() - 24 * 3600e3 ? W : null;
  function weatherFactor() {
    const w = fresh(); if (!w || w.tmax == null) return 1;
    let f = w.tmax >= 32 ? 0.75 : w.tmax >= 28 ? 0.85 : 1;
    if (w.hum != null && w.hum < 35 && f === 1) f = 0.92;
    return f;
  }
  function weatherLine() {
    const w = fresh(); if (!w) return '';
    const r = n => Math.round(n);
    let t = `${S.city.name.split(',')[0]} : ${w.now != null ? r(w.now) + ' °C maintenant, ' : ''}de ${r(w.tmin)} à ${r(w.max)} °C sur 3 jours.`;
    const f = weatherFactor();
    if (f < 0.8) t += ' Forte chaleur : arrosages rapprochés.';
    else if (f < 1) t += ' Temps chaud ou sec : arrosages un peu rapprochés.';
    return t;
  }

  /* ---------- rempotage ---------- */
  function repot(p, meta) {
    const yrs = meta.repot, months = Math.round(yrs * 12);
    const every = yrs === 1 ? 'chaque année' : yrs < 2 ? 'tous les ' + months + ' mois' : 'tous les ' + String(yrs).replace('.', ',') + ' ans';
    if (!p.lastRepotted) return {state: 'inconnu', every, txt: `Date du dernier rempotage inconnue. Pour cette plante : ${every}, au printemps.`};
    const since = (Date.now() - p.lastRepotted) / (30.44 * 864e5);
    const left = Math.round(months - since);
    const spring = current() === 'printemps';
    if (left <= 0) return {state: 'du', every, txt: spring ? 'À rempoter : c\'est le bon moment (printemps).' : 'Due pour un rempotage : prévoyez-le au printemps.'};
    if (left <= 3) return {state: 'bientot', every, txt: `Rempotage dans ${left} mois environ (${every}).`};
    return {state: 'ok', every, txt: `Prochain rempotage dans ${left >= 24 ? Math.round(left / 12) + ' ans' : left + ' mois'} (${every}).`};
  }

  /* ---------- conseils saisonniers par plante ---------- */
  function tips(p, meta, care) {
    const s = current(), g = meta.grp, out = [];
    const add = (i, t, d) => out.push({i, t, d});
    const w = fresh(), tmin = care && care.temperature ? parseInt(String(care.temperature).match(/\d+/)?.[0] || '15', 10) : 15;
    if (s === 'hiver') {
      add('☀️', 'Lumière d\'hiver', g === 'c' ? 'Placez-la au plus près de la fenêtre la plus lumineuse : les jours sont courts.' : 'Rapprochez-la d\'une fenêtre, dépoussiérez les feuilles et tournez le pot d\'un quart de tour chaque semaine.');
      if (g === 't') add('💧', 'Humidité : attention au chauffage', 'L\'air chauffé est très sec. Brumisez le matin ou posez le pot sur un plateau de billes d\'argile humides.');
      add('🌬️', 'Courants d\'air et froid', `Éloignez-la des radiateurs, des portes d\'entrée et des vitres froides la nuit. Elle souffre sous ${tmin} °C.`);
      add('⏸️', 'Engrais en pause', 'Pas d\'engrais en hiver : la plante pousse peu et ne l\'utiliserait pas.');
      if (meta.cactus || g === 'c') add('😴', 'Repos hivernal', meta.cactus ? 'Au frais (10 à 15 °C) et presque sans eau jusqu\'en mars : c\'est ce qui la fait fleurir.' : 'Arrosez très peu et gardez-la plutôt au frais : elle se repose.');
      if (g === 'o') add('😴', 'Repos et floraison', 'Des nuits un peu plus fraîches (15 à 18 °C) déclenchent les hampes florales. Arrosez moins.');
      add('🔍', 'Inspection des parasites', 'L\'air sec favorise araignées rouges et cochenilles : regardez sous les feuilles toutes les deux semaines.');
    } else if (s === 'printemps') {
      add('🌿', 'Reprise de l\'engrais', 'Recommencez l\'engrais à demi-dose en mars, puis une fois par mois.');
      const r = repot(p, meta);
      add('🪴', 'Saison du rempotage', r.state === 'du' ? 'Elle est due : c\'est le meilleur moment pour un pot un peu plus grand et du terreau neuf.' : r.state === 'inconnu' ? 'Si des racines sortent du pot, rempotez maintenant, c\'est la meilleure saison.' : 'Pas besoin cette année, mais ajoutez un peu de terreau neuf sur le dessus.');
      if (meta.dehors) add('🏡', 'Sortir la plante ?', 'Quand les nuits restent au-dessus de 12 °C, elle peut passer l\'été dehors : d\'abord à l\'ombre une semaine pour s\'habituer.');
      add('☀️', 'Soleil qui revient', 'Le soleil derrière une vitre brûle vite : surveillez les taches sur les feuilles.');
    } else if (s === 'ete') {
      add('💧', 'Arrosages plus fréquents', 'La chaleur assèche la terre : vérifiez-la plus souvent, de préférence le matin.');
      if (g === 't') add('💨', 'Humidité', 'Brumisez quand il fait chaud et sec.');
      if (meta.dehors) add('🏡', 'Vacances au jardin', 'Elle peut rester dehors à mi-ombre, à l\'abri du vent et du soleil de midi.');
      add('🌿', 'Engrais', 'Une fois par mois, sur une terre déjà humide.');
      add('🔍', 'Parasites', 'Pucerons et araignées rouges aiment la chaleur : un coup d\'œil sous les feuilles chaque semaine.');
    } else {
      if (meta.dehors) add('🏠', 'Rentrer avant le froid', 'Rentrez-la quand les nuits passent sous 10 à 12 °C, et inspectez-la avant pour ne pas ramener de parasites.');
      add('📉', 'Moins d\'eau et d\'engrais', 'La pousse ralentit : espacez les arrosages et arrêtez l\'engrais en octobre.');
      add('☀️', 'Moins de lumière', 'Rapprochez-la de la fenêtre au fur et à mesure que les jours raccourcissent.');
      if (g === 'o') add('🌙', 'Nuits fraîches', 'Un écart de 5 °C entre le jour et la nuit aide l\'orchidée à refleurir.');
    }
    if (w && w.tmin != null && w.tmin <= 3) add('🥶', 'Gel annoncé', `Jusqu'à ${Math.round(w.tmin)} °C dehors : rentrez les plantes sorties et éloignez-les des vitres la nuit.`);
    if (w && w.max != null && w.max >= 30) add('🥵', 'Chaleur annoncée', `Jusqu'à ${Math.round(w.max)} °C : protégez-la du soleil direct derrière les vitres et vérifiez la terre chaque jour.`);
    return out;
  }
  function general() {
    const s = current();
    return {
      hiver: ['Arrosez moins : la plupart des plantes se reposent.', 'Rapprochez les plantes de la lumière.', 'Méfiez-vous des radiateurs et des courants d\'air froid.', 'Pas d\'engrais jusqu\'en mars.'],
      printemps: ['Reprenez l\'engrais à demi-dose.', 'C\'est la saison du rempotage.', 'Après les dernières gelées, certaines plantes peuvent sortir.'],
      ete: ['Arrosez plus souvent, le matin.', 'Protégez du soleil de midi derrière les vitres.', 'Engrais une fois par mois.'],
      automne: ['Rentrez les plantes avant les nuits froides.', 'Espacez les arrosages.', 'Arrêtez l\'engrais en octobre.']
    }[s];
  }

  /* ---------- base de plantes Perenual (clé gratuite, optionnelle) ---------- */
  const EN = {Frequent: 'Fréquent', Average: 'Moyen', Minimum: 'Faible', None: 'Presque aucun'};
  const SUN = {'full sun': 'plein soleil', 'part shade': 'mi-ombre', 'part sun/part shade': 'soleil partiel ou mi-ombre', 'filtered shade': 'ombre filtrée',
    'full shade': 'ombre', 'sun-part shade': 'soleil à mi-ombre', 'deep shade': 'ombre profonde', 'part sun': 'soleil partiel', 'indirect light': 'lumière indirecte', 'bright indirect light': 'lumière vive indirecte'};
  async function perenual(species) {
    if (!S.pkey) throw new Error('pas de clé');
    const q = String(species || '').trim(); if (!q) throw new Error('espèce inconnue');
    const key = encodeURIComponent(S.pkey);
    const l = await getJSON(`https://perenual.com/api/v2/species-list?key=${key}&q=${encodeURIComponent(q)}`);
    const words = q.toLowerCase().split(/\s+/);
    const hit = (l.data || []).find(d => (d.scientific_name || []).some(n => n.toLowerCase().startsWith(words.slice(0, 2).join(' '))))
      || (l.data || []).find(d => (d.scientific_name || []).some(n => n.toLowerCase().startsWith(words[0]))) || (l.data || [])[0];
    if (!hit) return {none: true, at: Date.now()};
    let d = {};
    try { d = await getJSON(`https://perenual.com/api/v2/species/details/${hit.id}?key=${key}`); } catch {}
    const b = d.watering_general_benchmark || {};
    const m = String(b.value || '').match(/(\d+)\D+(\d+)/) || String(b.value || '').match(/(\d+)/);
    const unit = String(b.unit || 'days').toLowerCase();
    const mul = unit.startsWith('week') ? 7 : 1;
    const days = m ? [Math.round(+m[1] * mul), Math.round(+(m[2] || m[1]) * mul)] : null;
    const sun = (d.sunlight || hit.sunlight || []).map(x => SUN[String(x).toLowerCase()] || String(x));
    return {at: Date.now(), id: hit.id, name: (d.scientific_name || hit.scientific_name || [''])[0], common: d.common_name || hit.common_name || '',
      eau: d.watering || hit.watering || '', eauFr: EN[d.watering || hit.watering] || '', jours: days, soleil: sun,
      origine: d.origin || [], interieur: d.indoor, toxAnimaux: d.poisonous_to_pets, toxHumains: d.poisonous_to_humans, soin: d.care_level || '', pousse: d.growth_rate || ''};
  }

  return {
    get: () => S, set(o) { S = {...S, ...o}; saveS(); }, NAMES, detect, current, factor, repot, tips, general,
    findCity, refreshWeather, weatherLine, weather: fresh, perenual, getJSON
  };
})();
