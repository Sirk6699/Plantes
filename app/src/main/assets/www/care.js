// Fiches d'entretien par genre botanique, pour les plantes d'intérieur courantes.
// eau : jours entre deux arrosages en saison de croissance (à allonger en hiver).
window.CARE = (() => {
  const T = 'Toxique pour les chats, les chiens et les enfants en cas d\'ingestion.';
  const OK = 'Non toxique pour les animaux et les enfants.';
  const list = [
    ['Monstera','Monstera',7,'Lumière vive indirecte, pas de soleil direct d\'été.','Moyenne à élevée, aime la brumisation.','18 à 27 °C',T,['Arrosez quand les 3 à 5 premiers centimètres de terre sont secs.','Donnez-lui un tuteur en mousse : les feuilles grandissent et se découpent davantage.','Dépoussiérez les feuilles avec un chiffon humide une fois par mois.','Des feuilles sans découpes indiquent un manque de lumière.']],
    ['Epipremnum','Pothos',7,'De la mi-ombre à la lumière vive indirecte.','Normale de la maison.','15 à 29 °C',T,['Laissez sécher la moitié du pot entre deux arrosages.','Pincez les tiges longues pour densifier la plante.','Les boutures prennent facilement racine dans un verre d\'eau.','Des feuilles qui jaunissent en série signalent souvent trop d\'eau.']],
    ['Ficus','Ficus',8,'Lumière vive, un peu de soleil doux toléré.','Moyenne.','16 à 26 °C',T,['Ne le déplacez pas : il perd ses feuilles quand il change de place.','Évitez les courants d\'air et les radiateurs.','Arrosez quand les 3 premiers centimètres sont secs.','Tournez le pot d\'un quart de tour chaque mois pour une pousse régulière.']],
    ['Sansevieria','Sansevieria (langue de belle-mère)',18,'Tolère l\'ombre, préfère la lumière vive.','Faible, supporte l\'air sec.','15 à 30 °C',T,['Laissez la terre sécher complètement entre deux arrosages.','En hiver, un arrosage par mois suffit.','Utilisez un terreau pour cactées bien drainant.','Une base molle et brune signale une pourriture due à l\'excès d\'eau.']],
    ['Dracaena','Dracaena',10,'Lumière indirecte moyenne à vive.','Moyenne.','16 à 26 °C',T,['Laissez sécher la moitié supérieure de la terre.','Utilisez de l\'eau reposée ou filtrée : elle est sensible au fluor et au calcaire.','Les pointes brunes viennent souvent de l\'air sec ou de l\'eau du robinet.','Coupez les feuilles sèches à la base.']],
    ['Zamioculcas','Zamioculcas (plante ZZ)',18,'De la mi-ombre à la lumière vive indirecte.','Faible.','15 à 28 °C',T,['Ses rhizomes stockent l\'eau : arrosez seulement quand la terre est totalement sèche.','Elle supporte bien l\'oubli, pas l\'excès d\'eau.','Rempotez seulement quand les racines déforment le pot.','Des feuilles jaunes en bas indiquent trop d\'eau.']],
    ['Spathiphyllum','Spathiphyllum (fleur de lune)',5,'Mi-ombre à lumière indirecte.','Élevée.','18 à 27 °C',T,['Elle s\'affaisse quand elle a soif et se redresse vite après l\'arrosage.','Gardez la terre légèrement humide, jamais détrempée.','Brumisez les feuilles en hiver quand le chauffage tourne.','Sans fleurs, rapprochez-la de la lumière.']],
    ['Chlorophytum','Plante araignée',6,'Lumière vive indirecte.','Normale.','13 à 27 °C',OK,['Gardez la terre légèrement humide au printemps et en été.','Les petits rejets se repiquent facilement.','Les pointes brunes viennent souvent de l\'eau calcaire.','Elle purifie bien l\'air et pousse vite.']],
    ['Calathea','Calathea',5,'Lumière douce indirecte, jamais de soleil direct.','Élevée, idéalement plus de 60 %.','18 à 26 °C',OK,['Gardez la terre légèrement humide en permanence.','Utilisez de l\'eau de pluie ou filtrée à température ambiante.','Posez le pot sur un plateau de billes d\'argile humides.','Les feuilles qui s\'enroulent signalent un air trop sec ou un manque d\'eau.']],
    ['Goeppertia','Calathea',5,'Lumière douce indirecte, jamais de soleil direct.','Élevée, idéalement plus de 60 %.','18 à 26 °C',OK,['Gardez la terre légèrement humide en permanence.','Utilisez de l\'eau de pluie ou filtrée à température ambiante.','Posez le pot sur un plateau de billes d\'argile humides.','Les feuilles qui s\'enroulent signalent un air trop sec ou un manque d\'eau.']],
    ['Maranta','Maranta (plante qui prie)',5,'Lumière douce indirecte.','Élevée.','18 à 26 °C',OK,['Ses feuilles se replient le soir : c\'est normal.','Terre légèrement humide, eau non calcaire.','Évitez le soleil direct qui décolore les feuilles.']],
    ['Philodendron','Philodendron',7,'Lumière indirecte moyenne à vive.','Moyenne à élevée.','18 à 27 °C',T,['Arrosez quand les 3 premiers centimètres sont secs.','Les espèces grimpantes apprécient un tuteur.','Nettoyez les feuilles pour qu\'elles captent bien la lumière.','Des tiges longues et peu feuillues signalent un manque de lumière.']],
    ['Aloe','Aloe vera',18,'Lumière vive, soleil direct apprécié.','Faible.','13 à 29 °C',T,['Arrosez à fond puis laissez sécher complètement.','Utilisez un pot en terre cuite et un terreau pour cactées.','Des feuilles minces et recourbées signalent un manque d\'eau.','Des feuilles molles et translucides signalent trop d\'eau.']],
    ['Crassula','Arbre de jade',16,'Lumière vive, quelques heures de soleil.','Faible.','12 à 27 °C',T,['Laissez la terre sécher complètement.','Réduisez fortement l\'arrosage en hiver.','Des bords de feuilles rougis au soleil sont normaux.']],
    ['Echeveria','Echeveria (succulente)',16,'Plein soleil ou lumière très vive.','Faible.','10 à 27 °C',OK,['Arrosez la terre, pas la rosette.','Laissez sécher complètement entre deux arrosages.','Une plante qui s\'étire manque de lumière.']],
    ['Haworthia','Haworthia',16,'Lumière vive indirecte.','Faible.','10 à 27 °C',OK,['Arrosez quand la terre est totalement sèche.','Elle préfère moins de soleil direct que les autres succulentes.','Les pointes rouges ou brunes indiquent trop de soleil.']],
    ['Cactaceae','Cactus',21,'Plein soleil.','Faible.','10 à 30 °C','Selon l\'espèce, attention aux épines.',['Arrosez à fond puis laissez sécher totalement.','Presque pas d\'eau de novembre à février.','Un hiver au frais (10 à 15 °C) favorise la floraison.']],
    ['Phalaenopsis','Orchidée phalaenopsis',8,'Lumière vive indirecte, près d\'une fenêtre est.','Moyenne à élevée.','18 à 27 °C',OK,['Arrosez par trempage 10 minutes quand les racines sont argentées, puis égouttez bien.','Ne laissez jamais d\'eau au cœur de la plante.','Après la floraison, coupez la hampe au-dessus du deuxième nœud.','Des racines vertes indiquent que l\'arrosage n\'est pas encore nécessaire.']],
    ['Anthurium','Anthurium',7,'Lumière vive indirecte.','Élevée.','18 à 27 °C',T,['Arrosez quand les 2 premiers centimètres sont secs.','Brumisez autour de la plante, pas sur les fleurs.','Coupez les fleurs fanées à la base.']],
    ['Strelitzia','Oiseau de paradis',8,'Lumière très vive, un peu de soleil direct.','Moyenne.','18 à 30 °C',T,['Laissez sécher les premiers centimètres entre deux arrosages.','Les feuilles se fendent naturellement, ce n\'est pas une maladie.','Plus elle a de lumière, plus elle pousse.']],
    ['Pilea','Pilea (plante à monnaie)',7,'Lumière vive indirecte.','Normale.','15 à 27 °C',OK,['Tournez le pot chaque semaine : elle penche vers la lumière.','Laissez sécher la moitié du pot entre deux arrosages.','Ses rejets se repiquent facilement.']],
    ['Peperomia','Peperomia',10,'Lumière indirecte moyenne à vive.','Moyenne.','16 à 26 °C',OK,['Ses feuilles charnues stockent l\'eau : laissez sécher la terre.','Préférez un petit pot, elle aime être à l\'étroit.','Des feuilles molles signalent trop d\'eau.']],
    ['Hoya','Hoya (fleur de porcelaine)',10,'Lumière vive indirecte.','Moyenne.','16 à 27 °C',OK,['Laissez sécher la terre entre deux arrosages.','Ne coupez pas les anciennes tiges florales : elles refleurissent.','Elle fleurit mieux un peu à l\'étroit dans son pot.']],
    ['Nephrolepis','Fougère de Boston',4,'Lumière indirecte douce.','Très élevée.','16 à 24 °C',OK,['La terre ne doit jamais sécher complètement.','Brumisez souvent ou installez-la dans la salle de bain.','Des frondes sèches et brunes signalent un air trop sec.']],
    ['Dypsis','Palmier areca',7,'Lumière vive indirecte.','Moyenne à élevée.','18 à 27 °C',OK,['Gardez la terre légèrement humide au printemps et en été.','Utilisez de l\'eau non calcaire.','Coupez les palmes entièrement brunes à la base.']],
    ['Chamaedorea','Palmier nain',7,'Mi-ombre à lumière indirecte.','Moyenne.','16 à 27 °C',OK,['Arrosez quand le dessus de la terre est sec.','Il supporte assez bien la faible lumière.','Les pointes brunes signalent un air sec.']],
    ['Howea','Kentia',9,'Lumière indirecte, tolère la mi-ombre.','Moyenne.','16 à 26 °C',OK,['Laissez sécher les premiers centimètres de terre.','Il pousse lentement : rempotez tous les 3 ans.','Essuyez les palmes pour éviter les araignées rouges.']],
    ['Alocasia','Alocasia (oreille d\'éléphant)',6,'Lumière vive indirecte.','Élevée.','18 à 27 °C',T,['Terre légèrement humide, jamais détrempée.','Elle peut perdre ses feuilles en hiver puis repartir au printemps.','Surveillez le dessous des feuilles : elle attire les araignées rouges.']],
    ['Begonia','Bégonia',6,'Lumière vive indirecte.','Moyenne à élevée.','16 à 24 °C',T,['Arrosez par le dessous ou au pied, sans mouiller les feuilles.','Laissez sécher le dessus de la terre.','Retirez les fleurs et feuilles fanées pour éviter les champignons.']],
    ['Syngonium','Syngonium',7,'Lumière indirecte moyenne.','Moyenne à élevée.','16 à 27 °C',T,['Gardez la terre légèrement humide.','Pincez les tiges pour garder une forme compacte.','Il se bouture facilement dans l\'eau.']],
    ['Aglaonema','Aglaonema',9,'Mi-ombre à lumière indirecte.','Moyenne.','18 à 27 °C',T,['Laissez sécher le dessus de la terre.','Il tolère la faible lumière, mais les variétés colorées en veulent plus.','Évitez les températures sous 15 °C.']],
    ['Schefflera','Schefflera',8,'Lumière vive indirecte.','Moyenne.','16 à 26 °C',T,['Laissez sécher les premiers centimètres de terre.','Taillez au printemps pour densifier.','Une perte de feuilles indique souvent trop d\'eau ou un courant d\'air.']],
    ['Tradescantia','Misère',6,'Lumière vive indirecte pour garder ses couleurs.','Moyenne.','15 à 27 °C','Peut irriter la peau des animaux.',['Pincez régulièrement les tiges.','Bouturez les tiges qui se dégarnissent.','Les couleurs pâlissent quand la lumière manque.']],
    ['Ctenanthe','Ctenanthe',5,'Lumière douce indirecte.','Élevée.','18 à 26 °C',OK,['Terre légèrement humide, eau non calcaire.','Évitez le soleil direct.','Les feuilles enroulées signalent un air trop sec.']],
    ['Asparagus','Asparagus',6,'Lumière vive indirecte.','Moyenne.','15 à 25 °C',T,['Gardez la terre légèrement humide.','Les racines tubéreuses remplissent vite le pot : rempotez au printemps.','Les aiguilles jaunes tombent souvent quand l\'air est trop sec.']],
    ['Hedera','Lierre',6,'Lumière indirecte, tolère la mi-ombre.','Moyenne.','10 à 22 °C',T,['Il préfère la fraîcheur à la chaleur.','Laissez sécher le dessus de la terre.','Rincez le feuillage pour prévenir les araignées rouges.']],
    ['Ceropegia','Chaîne des cœurs',12,'Lumière vive indirecte.','Faible.','15 à 27 °C',OK,['Laissez sécher complètement la terre.','Les feuilles qui se rident signalent un manque d\'eau.','Les tiges se bouturent posées sur la terre.']],
    ['Senecio','Plante chapelet',14,'Lumière vive, un peu de soleil.','Faible.','15 à 27 °C',T,['Arrosez quand les perles commencent à se rider.','Utilisez un pot peu profond et un terreau drainant.','Des perles molles signalent trop d\'eau.']],
  ];

  // Pays (ou région) d'origine par genre, avec les couleurs du drapeau.
  const F={
    mexique:['Mexique',['#006847','#ffffff','#ce1126']],
    bresil:['Brésil',['#009b3a','#fedf00','#002776']],
    colombie:['Colombie',['#fcd116','#003893','#ce1126']],
    afsud:['Afrique du Sud',['#007a4d','#ffb612','#de3831','#002395']],
    madagascar:['Madagascar',['#ffffff','#fc3d32','#007e3a']],
    inde:['Inde',['#ff9933','#ffffff','#138808']],
    chine:['Chine',['#de2910','#ffde00']],
    philippines:['Philippines (Asie du Sud-Est)',['#0038a8','#ce1126','#fcd116','#ffffff']],
    tanzanie:['Tanzanie (Afrique de l\'Est)',['#1eb53a','#fcd116','#000000','#00a3dd']],
    nigeria:['Nigeria (Afrique de l\'Ouest)',['#008751','#ffffff','#008751']],
    oman:['Oman (péninsule Arabique)',['#ffffff','#db161b','#008000']],
    polynesie:['Polynésie française',['#ce1126','#ffffff','#ffce00','#ce1126']],
    perou:['Pérou (Amérique du Sud)',['#d91023','#ffffff','#d91023']],
    guatemala:['Guatemala (Amérique centrale)',['#4997d0','#ffffff','#4997d0']],
    australie:['Australie (île Lord Howe)',['#012169','#ffffff','#e4002b']],
    taiwan:['Taïwan',['#fe0000','#000095','#ffffff']],
    europe:['Europe',['#003399','#ffcc00']]
  };
  const ORIG={monstera:'mexique',epipremnum:'polynesie',ficus:'inde',sansevieria:'nigeria',dracaena:'tanzanie',zamioculcas:'tanzanie',
    spathiphyllum:'colombie',chlorophytum:'afsud',calathea:'bresil',goeppertia:'bresil',maranta:'bresil',philodendron:'bresil',aloe:'oman',
    crassula:'afsud',echeveria:'mexique',haworthia:'afsud',cactaceae:'mexique',phalaenopsis:'philippines',anthurium:'colombie',strelitzia:'afsud',
    pilea:'chine',peperomia:'perou',hoya:'chine',nephrolepis:'mexique',dypsis:'madagascar',chamaedorea:'guatemala',howea:'australie',
    alocasia:'philippines',begonia:'bresil',syngonium:'mexique',aglaonema:'philippines',schefflera:'taiwan',tradescantia:'mexique',
    ctenanthe:'bresil',asparagus:'afsud',hedera:'europe',ceropegia:'afsud',senecio:'afsud',thaumatophyllum:'bresil',rhaphidophora:'philippines'};
  const by = {};
  list.forEach(([g, nom, eau, lumiere, humidite, temperature, toxicite, astuces]) => {
    by[g.toLowerCase()] = {genre: g, nom, eau, lumiere, humidite, temperature, toxicite, astuces};
  });
  const generic = {
    genre: '', nom: '', eau: 7,
    lumiere: 'Lumière vive indirecte dans la plupart des cas.',
    humidite: 'Moyenne.', temperature: '16 à 26 °C',
    toxicite: 'Inconnue : gardez-la hors de portée des animaux et des enfants par précaution.',
    astuces: ['Arrosez quand les 2 à 3 premiers centimètres de terre sont secs, en enfonçant un doigt.','Videz la soucoupe 15 minutes après l\'arrosage.','Réduisez l\'arrosage de moitié de novembre à février.','Apportez de l\'engrais une fois par mois de mars à septembre.']
  };
  const alertes = [
    'Feuilles jaunes et molles en bas de la plante : souvent trop d\'eau.',
    'Bords bruns et secs : air trop sec, eau calcaire ou manque d\'eau.',
    'Tiges longues et pâles qui penchent : manque de lumière.',
    'Taches décolorées ou brûlées : trop de soleil direct.',
    'Petits points, toiles fines ou dépôt collant : vérifiez la présence de nuisibles.'
  ];
  return {
    find(species, family) {
      const words = String(species || '').toLowerCase().split(/\s+/);
      const g = by[words[0]] || (String(family || '').toLowerCase() === 'cactaceae' ? by.cactaceae : null);
      return g || null;
    },
    origin(species, family) {
      const g = String(species || '').toLowerCase().split(/\s+/)[0];
      const k = ORIG[g] || (String(family || '').toLowerCase() === 'cactaceae' ? ORIG.cactaceae : null);
      return k ? {pays: F[k][0], couleurs: F[k][1]} : null;
    },
    generic, alertes
  };
})();
