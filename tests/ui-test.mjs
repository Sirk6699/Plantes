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
    if (configured) localStorage.setItem('cfg', JSON.stringify({firebase: {apiKey: 'AIzaSyD-Test_0123456789abcdefghijklmnop', projectId: 'test'}, key: 'cleplantnet123456', name: 'Sirk'}));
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
await step('Rejoindre un foyer en collant tout le message reçu (bouton Enregistrer)', async () => {
  await page.click('#wSet'); await page.waitForTimeout(400); await shot(page, '01-reglages');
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
  await page.locator('#ovSet details').first().evaluate(d => d.open = true);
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
  if (order0.join() !== 'day,todo,plants') throw new Error('ordre initial ' + order0);
  const up = await drag(page.locator('#todoS h2'), page.locator('#dayS'));
  await shot(page, '18-reorganiser-accueil');
  await up();
  await page.click('#reDone'); await page.waitForTimeout(300);
  const o = await page.evaluate(() => JSON.parse(localStorage.getItem('ui')).home);
  if (o.join() !== 'todo,day,plants') throw new Error('ordre enregistré : ' + o);
  await page.reload(); await page.waitForTimeout(1500);
  const o2 = await page.evaluate(() => [...document.querySelectorAll('#home>section')].map(s => s.dataset.sec));
  if (o2.join() !== 'todo,day,plants') throw new Error('ordre perdu après redémarrage : ' + o2);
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
  await page.evaluate(() => { const u = JSON.parse(localStorage.getItem('ui')); u.home = ['day', 'todo', 'plants']; localStorage.setItem('ui', JSON.stringify(u)); });
});
await browser.close();

fs.writeFileSync(`${out}/resultats.txt`, steps.join('\n') + '\n\nErreurs JavaScript :\n' + (errors.join('\n') || 'aucune') + '\n');
console.log(fs.readFileSync(`${out}/resultats.txt`, 'utf8'));
process.exit(steps.some(s => s.startsWith('ÉCHEC')) || errors.length ? 1 : 0);
