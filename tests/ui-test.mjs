// Parcours complet de l'interface avec un faux Firebase et une fausse réponse Pl@ntNet.
// Usage : node tests/ui-test.mjs <url de index.html> <dossier des captures>
import {chromium} from 'playwright';
import fs from 'node:fs';

const [url, out] = process.argv.slice(2);
fs.mkdirSync(out, {recursive: true});
const mock = fs.readFileSync(new URL('./mock-firebase.js', import.meta.url), 'utf8');
const errors = [];
const DAY = 864e5, now = Date.now();

const browser = await chromium.launch();
const ctxOpts = {viewport: {width: 412, height: 860}, deviceScaleFactor: 2, locale: 'fr-FR', isMobile: true, hasTouch: true};

// Images de plantes dessinées (le test n'a pas de vraies photos).
const gen = await (await browser.newContext()).newPage();
const imgs = await gen.evaluate(() => {
  const draw = (bg, leaf, n, wide) => {
    const c = document.createElement('canvas'); c.width = c.height = 600; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, bg); g.addColorStop(1, '#e9e2d6'); x.fillStyle = g; x.fillRect(0, 0, 600, 600);
    x.fillStyle = '#b4673e'; x.beginPath(); x.moveTo(200, 430); x.lineTo(400, 430); x.lineTo(375, 580); x.lineTo(225, 580); x.fill();
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * (wide ? .38 : .22);
      x.save(); x.translate(300, 430); x.rotate(a + Math.PI / 2);
      x.strokeStyle = '#2d5a2d'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -200 - (i % 3) * 30); x.stroke();
      x.fillStyle = leaf; x.beginPath(); x.ellipse(0, -250 - (i % 3) * 30, wide ? 70 : 28, wide ? 80 : 90, 0, 0, Math.PI * 2); x.fill();
      x.restore();
    }
    return c.toDataURL('image/jpeg', .85);
  };
  return [draw('#dfe9dc', '#2f7a3a', 7, true), draw('#efe7d8', '#5b9a3c', 9, false), draw('#e3e6ee', '#3b6e5a', 6, true), draw('#e8efe4', '#4c8c3f', 8, true)];
});
await gen.context().close();

const seed = {
  plants: [
    {id: 'm', data: {name: 'Le grand monstera', species: 'Monstera deliciosa', commonName: 'Faux philodendron', room: 'Salon', waterEvery: 7, fertEvery: 30, photoId: 'p1', lastWatered: now - 9 * DAY, lastPhoto: now - 10 * DAY, lastFertilized: now - 20 * DAY, myTips: [{text: 'Il adore la douche tiède une fois par mois.', byName: 'Sirk'}]}},
    {id: 'p', data: {name: 'Pothos de la cuisine', species: 'Epipremnum aureum', room: 'Cuisine', waterEvery: 7, fertEvery: 30, photoId: 'p2', lastWatered: now - 2 * DAY, lastPhoto: now - 35 * DAY, myTips: []}},
    {id: 'c', data: {name: 'Calathea', species: 'Goeppertia orbifolia', room: 'Chambre', waterEvery: 5, fertEvery: 30, photoId: 'p3', lastWatered: now - 4 * DAY, lastPhoto: now - 5 * DAY, myTips: []}},
  ],
  logs: [
    {id: 'l1', data: {plantId: 'm', type: 'photo', at: now - 40 * DAY, byName: 'Sirk', photoId: 'p1', note: 'Première photo'}},
    {id: 'l2', data: {plantId: 'm', type: 'engrais', at: now - 20 * DAY, byName: 'Sirk'}},
    {id: 'l3', data: {plantId: 'm', type: 'photo', at: now - 10 * DAY, byName: 'Sirk', photoId: 'p1', analysis: {etat: 'À surveiller', niveau: 1, besoins: ['Pointes brunes : augmentez l\'humidité et utilisez une eau moins calcaire.'], symptomes: ['bruns']}}},
    {id: 'l4', data: {plantId: 'm', type: 'arrosage', at: now - 9 * DAY, byName: 'Sirk'}},
    {id: 'l5', data: {plantId: 'm', type: 'note', at: now - 3 * DAY, byName: 'Sirk', note: 'Nouvelle feuille qui se déroule.'}},
    {id: 'l6', data: {plantId: 'p', type: 'photo', at: now - 35 * DAY, byName: 'Sirk', photoId: 'p2'}},
  ],
  photos: [{id: 'p1', data: {data: imgs[0]}}, {id: 'p2', data: {data: imgs[1]}}, {id: 'p3', data: {data: imgs[2]}}],
};

const plantnet = {results: [
  {score: .91, species: {scientificNameWithoutAuthor: 'Monstera deliciosa', commonNames: ['Faux philodendron'], family: {scientificNameWithoutAuthor: 'Araceae'}}},
  {score: .05, species: {scientificNameWithoutAuthor: 'Thaumatophyllum bipinnatifidum', commonNames: ['Philodendron selloum'], family: {scientificNameWithoutAuthor: 'Araceae'}}},
  {score: .02, species: {scientificNameWithoutAuthor: 'Rhaphidophora tetrasperma', commonNames: ['Mini monstera'], family: {scientificNameWithoutAuthor: 'Araceae'}}},
]};

async function open(configured, authFail) {
  const ctx = await browser.newContext(ctxOpts);
  await ctx.route('**/lib/firebase-app-compat.js', r => r.fulfill({contentType: 'text/javascript', body: mock}));
  await ctx.route(/firebase-(auth|firestore)-compat\.js/, r => r.fulfill({contentType: 'text/javascript', body: ''}));
  await ctx.addInitScript(({seed, plantnet, configured, authFail}) => {
    window.__SEED = seed; window.__AUTH_FAIL = authFail;
    // saison fixée au printemps pour des intervalles d'arrosage stables (sauf test des saisons)
    if (!localStorage.getItem('saison')) localStorage.setItem('saison', JSON.stringify({force: 'printemps'}));
    if (configured && !localStorage.getItem('cfg')) localStorage.setItem('cfg', JSON.stringify({firebase: {apiKey: 'AIzaSyD-Test_0123456789abcdefghijklmnop', projectId: 'test'}, key: 'cleplantnet123456', name: 'Sirk'}));
    window.Android = {
      identify: (id) => setTimeout(() => window.__identifyDone(id, JSON.stringify({status: 200, body: JSON.stringify(plantnet)})), 800),
      identifyMany: (id, kind, imgs) => { window.__lastKind = kind; window.__lastCount = JSON.parse(imgs).length;
        const body = kind === 'diseases' ? {results: [{name: 'APHISP', score: .62, description: 'Pucerons (Aphis sp.)'}, {name: 'TETRUR', score: .12, description: 'Araignée rouge (Tetranychus urticae)'}]} : plantnet;
        setTimeout(() => window.__identifyDone(id, JSON.stringify({status: 200, body: JSON.stringify(body)})), 800); },
      saveSchedule: (j) => { window.__schedule = j; },
      shareText: (t) => { window.__shared = t; },
      shareApp: () => { window.__appShared = true; return true; },
      takeLink: () => '',
      scanQr: (id) => setTimeout(() => window.__scanDone(id, JSON.stringify({ok: true, text: 'nosplantes://foyer?c=NP1.maison-qr.AIzaSyQR_scan_0123456789abcdefghijklmno.cleQR0123456789'})), 300),
      fetchFeed: (id, url) => { (window.__feeds = window.__feeds || []).push(url);
        const host = new URL(url).host, now = new Date().toUTCString();
        const items = host === 'news.google.com'
          ? `<item><title>Les plantes d'intérieur stars de l'hiver - Le Parisien</title><link>https://news.google.com/rss/articles/a1</link><pubDate>${now}</pubDate><source url="https://www.leparisien.fr">Le Parisien</source></item><item><title>Une nouvelle orchidée découverte - Ouest-France</title><link>https://news.google.com/rss/articles/a2</link><pubDate>${now}</pubDate><source url="https://www.ouest-france.fr">Ouest-France</source></item>`
          : host === 'www.jardiner-malin.fr'
          ? `<item><title>Monstera : comment la bouturer</title><link>https://www.jardiner-malin.fr/monstera</link><pubDate>${now}</pubDate></item>`
          : `<item><title>Les forêts tropicales stockent moins de carbone</title><link>https://www.sciencesetavenir.fr/a</link><pubDate>${now}</pubDate></item><item><title>Un nouveau record pour une fusée</title><link>https://www.sciencesetavenir.fr/b</link><pubDate>${now}</pubDate></item>`;
        setTimeout(() => window.__feedDone(id, JSON.stringify({status: 200, body: `<?xml version="1.0"?><rss><channel><title>x</title>${items}</channel></rss>`})), 300); },
      fetchJson: (id, url) => { (window.__json = window.__json || []).push(url);
        const u = new URL(url); let body = {};
        if (u.host === 'geocoding-api.open-meteo.com') body = {results: [{name: 'Lyon', admin1: 'Auvergne-Rhône-Alpes', country: 'France', latitude: 45.748, longitude: 4.847}]};
        else if (u.host === 'api.open-meteo.com') body = {current: {temperature_2m: 31, relative_humidity_2m: 40}, daily: {temperature_2m_max: [33, 34, 32], temperature_2m_min: [19, 2, 18], precipitation_sum: [0, 0, 0]}};
        else if (u.pathname.includes('species-list')) body = {data: [{id: 1, common_name: 'Swiss cheese plant', scientific_name: ['Monstera deliciosa'], watering: 'Average', sunlight: ['part shade']}]};
        else if (u.pathname.includes('details')) body = {id: 1, common_name: 'Swiss cheese plant', scientific_name: ['Monstera deliciosa'], watering: 'Average', watering_general_benchmark: {value: '"7-10"', unit: 'days'}, sunlight: ['part shade', 'filtered shade'], origin: ['Mexico', 'Panama'], poisonous_to_pets: 1, growth_rate: 'High'};
        setTimeout(() => window.__jsonDone(id, JSON.stringify({status: u.host === 'perenual.com' && u.searchParams.get('key') !== 'sk-test' ? 401 : 200, body: JSON.stringify(body)})), 200); },
      version: () => 'test'
    };
  }, {seed, plantnet, configured, authFail});
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto(url);
  await page.waitForTimeout(1500);
  return page;
}
const shot = (page, name, full = false) => page.screenshot({path: `${out}/${name}.png`, fullPage: full});
const steps = [];
const step = async (label, fn) => { try { await fn(); steps.push('OK   ' + label); } catch (e) { steps.push('ÉCHEC ' + label + ' : ' + e.message.split('\n')[0]); } };

// 0. Premier lancement, sans configuration
let page = await open(false);
await step('Premier lancement : message de bienvenue', async () => { await page.getByText('Bienvenue').waitFor({timeout: 3000}); await shot(page, '00-premier-lancement'); });
await step('Rejoindre un foyer en collant tout le message reçu (accueil)', async () => {
  await page.click('[data-w=code]'); await page.waitForTimeout(300);
  await page.fill('#wCode', "Voici ton foyer\n\nNP1.maison-mot.AIzaSyMsg_0123456789abc\ndefghijklmnopqrs.clePN0123456789~Fy7abcdEFGH23");
  await page.fill('#wName', 'Léa'); await shot(page, '01-rejoindre-code');
  await Promise.all([page.waitForEvent('load'), page.click('#wJoin')]);
  const c = await page.evaluate(() => JSON.parse(localStorage.getItem('cfg')));
  if (c.firebase.projectId !== 'maison-mot' || c.key !== 'clePN0123456789' || c.house !== 'Fy7abcdEFGH23' || c.name !== 'Léa') throw new Error('config : ' + JSON.stringify(c));
  await page.evaluate(() => localStorage.removeItem('cfg')); await page.reload(); await page.waitForTimeout(800);
});
await step('Créer un foyer : assistant pas à pas avec liens et vérification', async () => {
  await page.click('[data-w=create]'); await page.waitForTimeout(300);
  const links = await page.locator('.wiz a').evaluateAll(as => as.map(a => a.href));
  if (!links.some(h => h.includes('/settings/general')) || !links.some(h => h.includes('authentication')) || !links.some(h => h.includes('plantnet'))) throw new Error('liens : ' + links);
  await page.fill('#wPid', 'nos-plantes-xyz'); await page.fill('#wApi', 'mauvaise');
  await page.click('#wTest'); await page.waitForTimeout(200);
  if (!(await page.locator('#wMsg').innerText()).includes('AIza')) throw new Error('pas d\'erreur claire');
  await page.fill('#wApi', 'AIzaSyWiz_0123456789abcdefghijklmnopqr'); await page.fill('#wKey', 'clePN999');
  await shot(page, '01a-creer-foyer', true);
  await Promise.all([page.waitForEvent('load', {timeout: 8000}), page.click('#wTest')]);
  const c = await page.evaluate(() => JSON.parse(localStorage.getItem('cfg')));
  if (c.firebase.projectId !== 'nos-plantes-xyz' || c.key !== 'clePN999' || c.house) throw new Error('config : ' + JSON.stringify(c));
  await page.evaluate(() => localStorage.removeItem('cfg')); await page.reload(); await page.waitForTimeout(800);
});
await step('Rejoindre un foyer en collant tout le message reçu (bouton Enregistrer)', async () => {
  await page.click('#setBtn'); await page.waitForTimeout(400); await shot(page, '01-reglages');
  // message tel qu'une messagerie peut le transformer : retour à la ligne au milieu du code
  await page.fill('#sCode', "Rejoins notre foyer dans l'app Nos plantes 🌿\nDans l'app : Réglages → « Rejoindre un foyer », puis colle tout ce message.\n\nNP1.maison-test.AIzaSyMsg_0123456789abc\ndefghijklmnopqrs.clePN0123456789");
  await Promise.all([page.waitForEvent('load'), page.click('#sForm button[type=submit]')]);
  const c = await page.evaluate(() => JSON.parse(localStorage.getItem('cfg')));
  if (!c.firebase || c.firebase.projectId !== 'maison-test' || c.firebase.apiKey !== 'AIzaSyMsg_0123456789abcdefghijklmnopqrs' || c.key !== 'clePN0123456789') throw new Error('config : ' + JSON.stringify(c));
  await page.evaluate(() => localStorage.removeItem('cfg')); await page.reload(); await page.waitForTimeout(800);
});
await step('Rejoindre un foyer en scannant le QR code', async () => {
  await Promise.all([page.waitForEvent('load'), page.click('#wScan')]);
  const c = await page.evaluate(() => JSON.parse(localStorage.getItem('cfg')));
  if (!c.firebase || c.firebase.projectId !== 'maison-qr' || c.key !== 'cleQR0123456789') throw new Error('config : ' + JSON.stringify(c));
  await page.evaluate(() => localStorage.removeItem('cfg')); await page.reload(); await page.waitForTimeout(800);
});
await step('Réglages : identifiant du projet et clé API Web', async () => {
  await page.click('#setBtn'); await page.waitForTimeout(400);
  await page.locator('#ovSet details:has(#sKey)').evaluate(d => d.open = true);
  await page.fill('#sKey', 'cle-test'); await page.fill('#sPid', ' plantes-b93fb '); await page.fill('#sApi', 'AIzaSyTest_1234567890abcdefghij');
  await page.locator('#sApi').scrollIntoViewIfNeeded(); await shot(page, '01b-reglages-firebase');
  await Promise.all([page.waitForEvent('load'), page.click('#sForm button[type=submit]')]);
  const c = await page.evaluate(() => JSON.parse(localStorage.getItem('cfg')));
  if (c.firebase.projectId !== 'plantes-b93fb' || c.firebase.apiKey !== 'AIzaSyTest_1234567890abcdefghij') throw new Error('config mal enregistrée');
});
await page.context().close();

// 0b. Configurée mais connexion anonyme non activée dans Firebase
page = await open(true, 'auth/configuration-not-found');
await step('Erreur claire si la connexion Anonyme est désactivée', async () => {
  await page.getByText('Anonyme').first().waitFor({timeout: 3000});
  await page.click('#fab'); await page.waitForTimeout(400);
  if (await page.locator('#ovSet.on').count()) throw new Error('le bouton Ajouter rouvre les réglages');
  await shot(page, '01c-erreur-anonyme');
});
await page.context().close();
errors.length = 0;

// 1. App configurée avec trois plantes
page = await open(true);
await step('Accueil : tâches du jour et plantes', async () => {
  await page.locator('.task').first().waitFor({timeout: 3000});
  await shot(page, '02-accueil'); await shot(page, '02b-accueil-complet', true);
});
await step('Ajout en un geste : bouton photo et reconnaissance Pl@ntNet', async () => {
  await page.setInputFiles('#quickFile', {name: 'plante.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(imgs[3].split(',')[1], 'base64')});
  await page.locator('.cand').first().waitFor({timeout: 5000});
  await page.setInputFiles('#aMore', {name: 'fleur.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(imgs[2].split(',')[1], 'base64')});
  await page.waitForTimeout(1200);
  if (await page.locator('#aStrip img').count() !== 2) throw new Error('la 2e photo n\'apparaît pas');
  if (await page.evaluate(() => window.__lastCount) !== 2) throw new Error('la reconnaissance n\'a pas reçu les 2 photos');
  await page.fill('#fRoom', 'Bureau');
  if (await page.inputValue('#fSpecies') !== 'Monstera deliciosa') throw new Error('espèce non remplie');
  await page.locator('.cand').first().scrollIntoViewIfNeeded(); await shot(page, '03-ajout-reconnaissance');
  await page.click('#aSave');
  await page.waitForFunction(() => document.querySelectorAll('.card').length === 4, null, {timeout: 4000});
  await page.waitForTimeout(600);
});
await step('Fiche plante : suivi', async () => {
  await page.locator('.card', {hasText: 'Le grand monstera'}).click();
  await page.waitForTimeout(500); await shot(page, '04-fiche-suivi');
});
await step('Fiche plante : bouton Arrosée', async () => {
  await page.click('[data-act=arrosage]'); await page.waitForTimeout(600);
  if (!(await page.locator('#pBody .mtxt').innerText()).includes('7 j')) throw new Error('compteur pas remis à zéro');
});
await step('Modifier la date et la note du dernier arrosage', async () => {
  await page.click('[data-editlast=arrosage]'); await page.waitForTimeout(300);
  const d = new Date(Date.now() - 2 * 86400000); d.setHours(8, 30, 0, 0);
  const v = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  await page.fill('#elAt', v); await page.fill('#elNote', 'Arrosée à fond');
  await shot(page, '04b-modifier-arrosage');
  await page.click('.editf button[type=submit]'); await page.waitForTimeout(600);
  const r = await page.evaluate(() => { const [id, p] = [...window.__store.plants.entries()].find(([, x]) => x.name === 'Le grand monstera'); const l = [...window.__store.logs.values()].filter(x => x.type === 'arrosage' && x.plantId === id).sort((a, b) => b.at - a.at)[0]; return {lw: p.lastWatered, at: l.at, note: l.note}; });
  if (r.note !== 'Arrosée à fond' || r.at !== d.getTime() || r.lw !== d.getTime()) throw new Error(JSON.stringify(r) + ' attendu ' + d.getTime());
  if (!(await page.locator('#pBody .mtxt').innerText()).includes('5 j')) throw new Error('compteur : ' + await page.locator('#pBody .mtxt').innerText());
});
await step('Fiche plante : portrait, histoire, points forts et faibles', async () => {
  await page.click('[data-tab=portrait]'); await page.waitForTimeout(300);
  if (await page.locator('#pBody .story p').count() < 2) throw new Error('pas d\'histoire');
  if (await page.locator('#pBody .pwc.plus li').count() < 2 || await page.locator('#pBody .pwc.minus li').count() < 2) throw new Error('points forts ou faibles manquants');
  await page.locator('#pBody .tabs').scrollIntoViewIfNeeded(); await shot(page, '05b-portrait');
});
await step('Fiche plante : entretien', async () => { await page.click('[data-tab=entretien]'); await page.waitForTimeout(300); await shot(page, '05-entretien'); });
await step('Fiche plante : astuces', async () => {
  await page.click('[data-tab=astuces]'); await page.fill('#tipT', 'Tourner le pot chaque dimanche.'); await page.click('#tipF button');
  await page.waitForTimeout(500); await page.locator('#ovPlant h3').first().scrollIntoViewIfNeeded(); await shot(page, '06-astuces');
});
await step('Fiche plante : ajouter plusieurs photos', async () => {
  await page.click('[data-tab=photos]'); await page.waitForTimeout(300);
  const before = await page.locator('#pBody .photos figure').count();
  await page.setInputFiles('#gFile', [0, 1, 2].map(i => ({name: `p${i}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(imgs[i].split(',')[1], 'base64')})));
  await page.waitForTimeout(1500);
  const after = await page.locator('#pBody .photos figure').count();
  if (after !== before + 3) throw new Error(`${before} → ${after} photos`);
  await shot(page, '07-photos');
});
await step('Reconnaissance avec toutes les photos de la plante', async () => {
  await page.click('#reidB');
  await page.locator('#reidBox .cand').first().waitFor({timeout: 5000});
  const c = await page.evaluate(() => [window.__lastKind, window.__lastCount]);
  if (c[0] !== 'all' || c[1] < 4) throw new Error('photos envoyées : ' + c[1]);
  await shot(page, '07a-reconnaissance-toutes-photos');
});
await step('Diagnostic santé avec toutes les photos et Pl@ntNet', async () => {
  await page.click('[data-act=diag]');
  await page.waitForFunction(() => document.querySelectorAll('#dStrip img').length >= 4, null, {timeout: 5000});
  await page.setInputFiles('#dFile', [{name: 'tache.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(imgs[0].split(',')[1], 'base64')}, {name: 'dessous.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(imgs[1].split(',')[1], 'base64')}]);
  await page.waitForTimeout(600);
  await page.locator('#dChecks label', {hasText: 'Petites bêtes'}).click();
  await page.click('#dRun');
  await page.getByText('Pucerons').waitFor({timeout: 4000});
  const c = await page.evaluate(() => [window.__lastKind, window.__lastCount]);
  if (c[0] !== 'diseases') throw new Error('pas d\'appel au diagnostic Pl@ntNet');
  if (c[1] !== 5) throw new Error('photos analysées : ' + c[1] + ' au lieu de 5');
  await shot(page, '07b-diagnostic');
  const fr = await page.locator('#dAi .fr').allInnerTexts();
  if (fr.length !== 2 || !fr[0].includes('Rempotage') || !fr[1].includes('Engrais')) throw new Error('rempotage/engrais : ' + fr.join(' | '));
  await page.click('#dSave'); await page.waitForTimeout(1000);
  const n = await page.evaluate(() => [...window.__store.logs.values()].filter(l => l.type === 'diagnostic').length);
  if (n !== 1) throw new Error('diagnostic non enregistré');
  const neu = await page.evaluate(() => [...window.__store.logs.values()].find(l => l.type === 'diagnostic').photoIds.length);
  if (neu !== 2) throw new Error('nouvelles photos enregistrées : ' + neu);
  await shot(page, '07c-apres-diagnostic');
});
await step('Retour Android ferme la fiche', async () => {
  const r = await page.evaluate(() => window.onBack());
  if (!r || await page.locator('#ovPlant.on').count()) throw new Error('fiche toujours ouverte');
});
await step('Photo du mois avec bilan', async () => {
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  await page.locator('.task', {hasText: 'Pothos'}).locator('[data-task=photo]').click();
  await page.setInputFiles('#mFile', {name: 'mois.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(imgs[1].split(',')[1], 'base64')});
  await page.waitForTimeout(600);
  await page.locator('#mChecks label', {hasText: 'jaunissent'}).click();
  await page.locator('#mChecks label', {hasText: 'Nouvelles feuilles'}).click();
  await page.waitForTimeout(300); await page.locator('#mAi').scrollIntoViewIfNeeded(); await shot(page, '08-photo-du-mois');
  await page.click('#mSave'); await page.waitForTimeout(800);
  const st = await page.evaluate(() => [...window.__store.logs.values()].filter(l => l.plantId === 'p' && l.analysis).length);
  if (st !== 1) throw new Error('bilan non enregistré');
});
await step('Accueil après les soins', async () => { await page.waitForTimeout(400); await shot(page, '09-accueil-apres'); });
await step('Toutes les photos des cartes sont chargées', async () => {
  await page.locator('.card').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
  const bad = await page.evaluate(() => [...document.querySelectorAll('.card img')].filter(i => !i.complete || !i.naturalWidth).length);
  if (bad) throw new Error(bad + ' photo(s) non affichée(s)');
  await shot(page, '10-cartes');
});
await step('Inviter un membre : QR code, code court et partage', async () => {
  await page.click('#setBtn'); await page.waitForTimeout(400);
  if (!(await page.locator('#sQr svg').count())) throw new Error('pas de QR code');
  const code = await page.locator('#sCodeTxt').innerText();
  if (code !== 'NP1.test.AIzaSyD-Test_0123456789abcdefghijklmnop.cleplantnet123456') throw new Error('code : ' + code);
  await page.click('#sShare');
  const msg = await page.evaluate(() => window.__shared || '');
  if (!msg.includes(code)) throw new Error('message partagé sans le code');
  const back = await page.evaluate(m => findCode(m), msg);
  if (back.f.projectId !== 'test' || back.k !== 'cleplantnet123456') throw new Error('le code partagé ne se relit pas');
  await page.click('#sApp'); if (!(await page.evaluate(() => window.__appShared))) throw new Error('partage de l\'app');
  await page.locator('#sInvite').scrollIntoViewIfNeeded(); await shot(page, '15-inviter');
  await page.evaluate(() => window.onBack());
});
await step('Découverte du jour sur l\'accueil', async () => {
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  const a = await page.locator('#dayCard h3').textContent();
  await shot(page, '11-decouverte-du-jour');
  await page.click('#dayNext'); await page.waitForTimeout(200);
  if (await page.locator('#dayCard h3').textContent() === a) throw new Error('« Une autre ! » ne change rien');
});
await step('Section Découvertes : contenu varié', async () => {
  await page.click('#discBtn'); await page.waitForTimeout(400);
  const n = await page.locator('#xList .dcard').count();
  if (n < 100) throw new Error(n + ' découvertes seulement');
  const cats = await page.locator('#xList .dk').evaluateAll(els => new Set(els.map(e => e.textContent)).size);
  if (cats < 6) throw new Error(cats + ' catégories');
  await shot(page, '12-decouvertes');
  await page.click('[data-cat=record]'); await page.waitForTimeout(300);
  const r = await page.locator('#xList .dcard').count();
  if (r < 8 || r >= n) throw new Error('filtre Record : ' + r);
  await shot(page, '13-records');
});
await step('Actualités : écran à part, distinct des Découvertes', async () => {
  await page.evaluate(() => window.onBack());
  await page.click('#newsBtn');
  await page.locator('#nList .news').first().waitFor({timeout: 4000});
  if (await page.locator('#ovDisc.on').count()) throw new Error('l\'écran Découvertes est ouvert');
  const titles = await page.locator('#nList .news b').allTextContents();
  if (titles.length !== 4) throw new Error(titles.length + ' actualités : ' + titles.join(' | '));
  if (titles.some(x => x.includes('fusée'))) throw new Error('article hors sujet non filtré');
  if (titles.some(x => x.endsWith('Le Parisien'))) throw new Error('nom du journal resté dans le titre');
  await shot(page, '14-actualites');
  await page.evaluate(() => window.onBack());
  await page.click('#discBtn'); await page.waitForTimeout(300);
  if (await page.locator('#ovNews.on').count() || !(await page.locator('#ovDisc.on').count())) throw new Error('Découvertes mène au mauvais écran');
  if (await page.locator('#xList .news').count()) throw new Error('actualités dans Découvertes');
  await page.evaluate(() => window.onBack());
});
const openPlant = async name => { await page.evaluate(() => window.scrollTo(0, 0)); await page.locator('.card', {hasText: name}).first().click(); await page.waitForTimeout(500); };
await step('Réservoir d\'arrosage : se remplit à l\'arrosage, baisse avec le temps', async () => {
  const lv = await page.evaluate(() => [...document.querySelectorAll('.card')].map(c => [c.querySelector('h3').textContent, +c.querySelector('.tank .lvl').dataset.to]));
  const cal = lv.find(x => x[0] === 'Calathea'); // arrosée il y a 4 jours, tous les 5 jours
  if (!cal || !(cal[1] > 0 && cal[1] < .4)) throw new Error('niveau Calathea : ' + JSON.stringify(lv));
  await openPlant('Calathea');
  if (+(await page.locator('#pBody .tankrow .lvl').getAttribute('data-to')) >= .4) throw new Error('réservoir de la fiche trop plein');
  await page.locator('#pBody .tankrow').scrollIntoViewIfNeeded(); await shot(page, '04d-reservoir-avant');
  await page.click('[data-act=arrosage]'); await page.waitForTimeout(1800);
  if (await page.locator('#pBody .tankrow .lvl').getAttribute('data-to') !== '1.000') throw new Error('réservoir pas rempli après l\'arrosage');
  const ty = await page.locator('#pBody .tankrow .lvl').evaluate(g => getComputedStyle(g).transform);
  if (!/matrix\(1, 0, 0, 1, 0, 0\)|none/.test(ty)) throw new Error('animation pas arrivée au plein : ' + ty);
  await page.locator('#pBody .tankrow').scrollIntoViewIfNeeded(); await shot(page, '04e-reservoir-plein');
  await page.evaluate(() => window.onBack());
});
await step('Surnom d\'une plante', async () => {
  await openPlant('Le grand monstera');
  await page.click('#nickB'); await page.fill('#nickT', 'Gaston'); await page.click('#nickF button[type=submit]'); await page.waitForTimeout(600);
  const n = await page.evaluate(() => window.__store.plants.get('m').nickname);
  if (n !== 'Gaston') throw new Error('surnom enregistré : ' + n);
  if (!(await page.locator('#pName').innerText()).includes('Gaston')) throw new Error('titre de la fiche');
  await shot(page, '04c-surnom');
  await page.evaluate(() => window.onBack());
  if (!(await page.locator('.card h3', {hasText: 'Gaston'}).count())) throw new Error('surnom absent de la carte');
  if (!(await page.locator('.task b', {hasText: 'Gaston'}).count()) && !(await page.locator('.card .nick', {hasText: 'Le grand monstera'}).count())) throw new Error('nom réel absent');
});
await step('Photo principale choisie, conservée après une nouvelle photo du mois', async () => {
  await openPlant('Gaston');
  await page.click('#chgMain'); await page.waitForTimeout(800);
  const n = await page.locator('#pmGrid [data-pm]').count();
  if (n < 4) throw new Error(n + ' photos proposées');
  await shot(page, '05c-photo-principale');
  const pick = await page.locator('#pmGrid [data-pm][aria-pressed=false]').last().getAttribute('data-pm');
  await page.click(`#pmGrid [data-pm="${pick}"]`); await page.waitForTimeout(600);
  let m = await page.evaluate(() => window.__store.plants.get('m'));
  if (m.photoId !== pick || !m.photoPinned) throw new Error('photo principale : ' + m.photoId + ' ' + m.photoPinned);
  if (await page.locator('#ovPlant.on').count() !== 1) throw new Error('retour à la fiche');
  await page.evaluate(() => { window.onBack(); openMonth('m'); });
  await page.setInputFiles('#mFile', {name: 'mois.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(imgs[3].split(',')[1], 'base64')});
  await page.waitForTimeout(400); await page.click('#mSave'); await page.waitForTimeout(800);
  m = await page.evaluate(() => window.__store.plants.get('m'));
  if (m.photoId !== pick) throw new Error('la photo du mois a remplacé la photo principale choisie');
});
await step('Planning envoyé aux rappels Android', async () => {
  const s = JSON.parse(await page.evaluate(() => window.__schedule || '[]'));
  if (s.length !== 4) throw new Error(s.length + ' plantes dans le planning');
});
await step('Personnalisation : thèmes, couleurs, mode sombre, affichage', async () => {
  await page.click('#setBtn'); await page.waitForTimeout(400);
  await page.click('[data-ui=theme][data-v=ocean]'); await page.click('[data-ui=accent][data-v=corail]');
  const v = await page.evaluate(() => [getComputedStyle(document.documentElement).getPropertyValue('--leaf').trim(), getComputedStyle(document.documentElement).getPropertyValue('--sun').trim()]);
  if (v[0] !== '#134e6f' || v[1] !== '#ff8a65') throw new Error('couleurs : ' + v);
  await page.locator('#sPerso').scrollIntoViewIfNeeded(); await shot(page, '16-personnalisation');
  await page.click('[data-ui=mode][data-v=dark]');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  if (bg !== 'rgb(20, 36, 48)') throw new Error('mode sombre : ' + bg);
  await page.click('[data-ui=lay][data-v=liste]');
  await page.evaluate(() => window.onBack()); await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  await shot(page, '17-theme-sombre');
  await page.locator('#grid').scrollIntoViewIfNeeded(); await shot(page, '17b-liste-sombre');
  await page.reload(); await page.waitForTimeout(1500);
  const kept = await page.evaluate(() => [getComputedStyle(document.documentElement).getPropertyValue('--leaf').trim(), document.body.classList.contains('lay-liste')]);
  if (kept[0] !== '#10384f' || !kept[1]) throw new Error('réglages non conservés : ' + kept);
  await page.click('#setBtn'); await page.waitForTimeout(300);
  await page.click('[data-ui=theme][data-v=sakura]'); await page.click('[data-ui=mode][data-v=light]'); await page.click('[data-ui=lay][data-v=grille]');
  await page.evaluate(() => window.onBack()); await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  await shot(page, '17c-theme-sakura');
  await page.click('#setBtn'); await page.waitForTimeout(300); await page.click('#uReset');
  await page.evaluate(() => window.onBack());
  if (await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--leaf').trim()) !== '#1d5236') throw new Error('retour à l\'affichage d\'origine');
});
const drag = async (from, to, hold = 650) => {
  await from.evaluate(e => e.scrollIntoView({block: 'center'})); await page.waitForTimeout(200);
  const a = await from.boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + Math.min(a.height / 2, 30)); await page.mouse.down(); await page.waitForTimeout(hold);
  const b = await to.boundingBox();
  const tx = b.x + b.width / 2, ty = b.y + b.height / 2;
  for (let i = 1; i <= 12; i++) { await page.mouse.move(a.x + a.width / 2 + (tx - a.x - a.width / 2) * i / 12, a.y + 30 + (ty - a.y - 30) * i / 12); await page.waitForTimeout(30); }
  return async () => { await page.mouse.up(); await page.waitForTimeout(400); };
};
await step('Accueil réorganisable : appui long sur un titre puis déplacement', async () => {
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  const order0 = await page.evaluate(() => [...document.querySelectorAll('#home>section')].map(s => s.dataset.sec));
  if (order0.join() !== 'day,season,todo,plants') throw new Error('ordre initial ' + order0);
  const up = await drag(page.locator('#todoS h2'), page.locator('#dayS'));
  await shot(page, '18-reorganiser-accueil');
  await up();
  await page.click('#reDone'); await page.waitForTimeout(300);
  const o = await page.evaluate(() => JSON.parse(localStorage.getItem('ui')).home);
  if (o.join() !== 'todo,day,season,plants') throw new Error('ordre enregistré : ' + o);
  await page.reload(); await page.waitForTimeout(1500);
  const o2 = await page.evaluate(() => [...document.querySelectorAll('#home>section')].map(s => s.dataset.sec));
  if (o2.join() !== 'todo,day,season,plants') throw new Error('ordre perdu après redémarrage : ' + o2);
  await shot(page, '18b-accueil-reorganise');
});
await step('Plantes : appui long sur une carte pour changer sa place', async () => {
  const names = await page.locator('#grid .card h3').allTextContents();
  const last = names[names.length - 1];
  const up = await drag(page.locator('#grid .card').last(), page.locator('#grid .card').first());
  await up();
  const after = await page.locator('#grid .card h3').allTextContents();
  if (after[0] !== last) throw new Error('ordre : ' + after.join(', '));
  if (await page.inputValue('#sortF') !== 'perso') throw new Error('tri pas passé à « Mon ordre »');
  if (await page.locator('#ovPlant.on').count()) throw new Error('la fiche s\'est ouverte après le déplacement');
  await page.reload(); await page.waitForTimeout(1500);
  if ((await page.locator('#grid .card h3').allTextContents())[0] !== last) throw new Error('ordre des plantes perdu');
  // remettre l'ordre de l'accueil par défaut pour la suite
  await page.evaluate(() => { const u = JSON.parse(localStorage.getItem('ui')); u.home = ['day', 'season', 'todo', 'plants']; localStorage.setItem('ui', JSON.stringify(u)); });
});
await page.context().close();

// v10 : saisons, météo, base Perenual, rempotage, couleurs, entête, foyer pour des amis
page = await open(true);
await step('Arrosage : icône au lieu du texte « À arroser » sur les cartes', async () => {
  await page.locator('.card').first().waitFor();
  const due = page.locator('.card', {hasText: 'Le grand monstera'}).locator('.chip');
  if (!(await due.locator('svg.thirst').count())) throw new Error('pas d\'icône');
  if ((await page.locator('#grid').innerText()).includes('À arroser')) throw new Error('texte encore affiché');
});
await step('Barre du bas : icônes seules, texte gardé pour Ajouter', async () => {
  for (const id of ['homeBtn', 'discBtn', 'newsBtn', 'setBtn']) { const w = await page.locator('#' + id + ' span').evaluate(e => e.getBoundingClientRect().width); if (w > 2) throw new Error(id + ' affiche son texte'); if (!(await page.locator('#' + id).getAttribute('aria-label'))) throw new Error('pas de nom pour ' + id); }
  if ((await page.locator('.fabl').innerText()).trim() !== 'Ajouter') throw new Error('Ajouter sans texte');
  await shot(page, '20-barre-icones');
});
await step('Couleur d\'origine (ou du thème) derrière le nom de chaque plante', async () => {
  const bgs = await page.locator('#grid .card .body').evaluateAll(b => b.map(x => getComputedStyle(x).backgroundImage));
  if (bgs.some(b => !b.includes('rgba'))) throw new Error('fond manquant : ' + bgs);
  const r = await page.evaluate(() => [CARE.origin('Pothos'), CARE.origin('Kalanchoe blossfeldiana'), CARE.origin('Truc', 'Bromeliaceae'), oStyle({species: 'Plante inconnue'})]);
  if (!r[0] || !r[1] || !r[2] || !r[3].includes('--o1')) throw new Error(JSON.stringify(r));
});
await step('Saisons : hiver choisi, arrosage espacé selon l\'espèce et conseils', async () => {
  await page.click('#setBtn'); await page.waitForTimeout(300);
  await page.locator('#sSeason').scrollIntoViewIfNeeded();
  await page.click('#zForce [data-v=hiver]'); await page.waitForTimeout(300);
  await shot(page, '21-reglages-saisons');
  await page.click('#ovSet [data-close]'); await page.waitForTimeout(300);
  const t = await page.locator('.card', {hasText: 'Le grand monstera'}).locator('.mtxt').innerText();
  if (!t.includes('11 jours')) throw new Error('monstera : ' + t);
  const c = await page.locator('.card', {hasText: 'Calathea'}).locator('.mtxt').innerText();
  if (!c.includes('6 jours')) throw new Error('calathea : ' + c);
  const ech = await page.evaluate(() => [Math.round(16 * SEASON.factor(CARE.meta('Echeveria elegans'))), Math.round(21 * SEASON.factor(CARE.meta('Mammillaria', 'Cactaceae')))]);
  if (ech[0] < 30 || ech[1] < 60) throw new Error('succulentes : ' + ech);
  if (!(await page.locator('#seasonS').isVisible()) || !(await page.locator('#seasonT').innerText()).includes('Hiver')) throw new Error('bloc saison');
  await page.locator('#seasonS').scrollIntoViewIfNeeded(); await shot(page, '22-accueil-saison');
  await page.locator('.card', {hasText: 'Calathea'}).click(); await page.waitForTimeout(400);
  await page.click('[data-tab=entretien]'); await page.waitForTimeout(300);
  const tips = await page.locator('#pBody .seas').innerText();
  for (const w of ['Lumière d\'hiver', 'Humidité', 'Courants d\'air', 'Engrais en pause', 'parasites']) if (!tips.includes(w)) throw new Error('conseil manquant : ' + w);
  await page.locator('#pBody .tabs').scrollIntoViewIfNeeded(); await shot(page, '23-conseils-hiver');
  const sched = await page.evaluate(() => JSON.parse(window.__schedule).find(x => x.name === 'Le grand monstera').waterEvery);
  if (sched !== 11) throw new Error('rappels : ' + sched);
});
await step('Rempotage : date indiquée, plante signalée due', async () => {
  const d = new Date(Date.now() - 3 * 365 * 864e5).toISOString().slice(0, 10);
  await page.fill('#repD', d); await page.click('#repF button[type=submit]'); await page.waitForTimeout(500);
  if (!(await page.locator('#pBody .rpbox.du').count())) throw new Error('pas signalée due : ' + await page.locator('#pBody .rpbox').innerText());
  await page.locator('#pBody .rpbox').scrollIntoViewIfNeeded(); await shot(page, '24-rempotage');
  await page.click('#ovPlant [data-close]'); await page.waitForTimeout(300);
  if (!(await page.locator('.card', {hasText: 'Calathea'}).locator('.badge.rp').count())) throw new Error('pas de badge sur la carte');
});
await step('Météo locale : ville, prévisions et arrosage rapproché', async () => {
  await page.click('#setBtn'); await page.waitForTimeout(300);
  await page.click('#zForce [data-v=ete]');
  await page.check('#zMeteo'); await page.fill('#zCity', 'Lyon'); await page.click('#zFind'); await page.waitForTimeout(500);
  await page.click('[data-city="0"]'); await page.waitForTimeout(700);
  const urls = await page.evaluate(() => window.__json.join(' '));
  if (!urls.includes('latitude=45.75')) throw new Error('pas de requête météo : ' + urls);
  if (/Sirk|nom|name=Sirk/.test(urls.replace('name=Lyon', ''))) throw new Error('données personnelles envoyées');
  await page.locator('#zCityBox').scrollIntoViewIfNeeded(); await shot(page, '25-meteo');
  await page.click('#ovSet [data-close]'); await page.waitForTimeout(300);
  const t = await page.locator('.card', {hasText: 'Pothos'}).locator('.mtxt').innerText();
  if (!t.includes('4 jours')) throw new Error('pothos en été et chaleur : ' + t);
  if (!(await page.locator('#seasonCard').innerText()).includes('Lyon')) throw new Error('météo absente de l\'accueil');
});
await step('Base Perenual : clé dans les réglages, fiche complétée', async () => {
  await page.click('#setBtn'); await page.waitForTimeout(300);
  await page.fill('#zKey', 'sk-test'); await page.locator('#zKey').blur(); await page.click('#ovSet [data-close]');
  await page.locator('.card', {hasText: 'Le grand monstera'}).click(); await page.waitForTimeout(400);
  await page.click('[data-tab=entretien]'); await page.click('#dbGo'); await page.waitForTimeout(1000);
  const t = await page.locator('#pBody .dbbox').innerText();
  if (!t.includes('7 à 10') || !t.includes('mi-ombre')) throw new Error(t);
  await page.locator('#pBody .dbbox').scrollIntoViewIfNeeded(); await shot(page, '26-perenual');
  await page.click('#ovPlant [data-close]');
});
await step('Créer un foyer pour des amis : QR code, données séparées', async () => {
  await page.click('#setBtn'); await page.waitForTimeout(300);
  await page.locator('#sFriends').evaluate(d => d.open = true);
  await page.click('#sFNew'); await page.waitForTimeout(200);
  const code = await page.locator('#sFTxt').innerText();
  if (!/^NP1\.test\.AIza[\w-]+\.cleplantnet123456~[A-Za-z0-9]{12}$/.test(code)) throw new Error(code);
  if (!(await page.locator('#sFQr svg').count())) throw new Error('pas de QR');
  await page.locator('#sFOut').scrollIntoViewIfNeeded(); await shot(page, '27-foyer-amis');
  await page.click('#sFShare'); if (!(await page.evaluate(() => window.__shared)).includes(code)) throw new Error('partage');
  await page.evaluate(c => { localStorage.setItem('cfg', JSON.stringify({...JSON.parse(localStorage.getItem('cfg')), house: c.split('~')[1]})); }, code);
  await page.reload(); await page.waitForTimeout(1500);
  if (await page.locator('#grid .card').count()) throw new Error('le foyer des amis voit nos plantes');
});
await page.context().close();

// Grand texte (zoom du texte Android simulé) : l'entête reste sur une rangée
page = await open(true);
await step('Entête de l\'accueil sur une seule rangée avec un très grand texte', async () => {
  await page.setViewportSize({width: 360, height: 780});
  await page.evaluate(() => { document.querySelectorAll('*').forEach(e => { const f = parseFloat(getComputedStyle(e).fontSize); e.style.fontSize = (f * 1.3) + 'px'; }); });
  await page.waitForTimeout(300);
  const tops = await page.locator('#stats > div').evaluateAll(d => d.map(x => Math.round(x.getBoundingClientRect().top)));
  if (new Set(tops).size !== 1) throw new Error('rangées : ' + tops);
  await shot(page, '28-grand-texte');
});
await browser.close();

fs.writeFileSync(`${out}/resultats.txt`, steps.join('\n') + '\n\nErreurs JavaScript :\n' + (errors.join('\n') || 'aucune') + '\n');
console.log(fs.readFileSync(`${out}/resultats.txt`, 'utf8'));
process.exit(steps.some(s => s.startsWith('ÉCHEC')) || errors.length ? 1 : 0);
