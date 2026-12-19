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
    ['Yucca','Yucca',14,'Lumière très vive, soleil apprécié.','Faible.','10 à 28 °C',T,['Laissez sécher la terre sur la moitié du pot.','Très peu d\'eau en hiver.','Il peut passer l\'été dehors au soleil.']],
    ['Beaucarnea','Pied d\'éléphant',16,'Lumière très vive, soleil apprécié.','Faible.','10 à 28 °C',OK,['Son pied renflé stocke l\'eau : arrosez peu.','Presque rien en hiver.','Terreau pour cactées bien drainant.']],
    ['Kalanchoe','Kalanchoe',14,'Lumière vive, un peu de soleil.','Faible.','12 à 27 °C',T,['Laissez sécher la terre entre deux arrosages.','Pour refleurir, il lui faut des nuits longues (14 h de noir) pendant 6 semaines en automne.','Coupez les fleurs fanées.']],
    ['Euphorbia','Euphorbe',16,'Lumière très vive, soleil.','Faible.','12 à 28 °C','Toxique : sa sève blanche irrite la peau et les yeux.',['Arrosez quand la terre est totalement sèche.','Portez des gants pour la manipuler.','Très peu d\'eau en hiver.']],
    ['Agave','Agave',21,'Plein soleil.','Faible.','8 à 30 °C',T,['Arrosez à fond puis laissez sécher totalement.','Presque pas d\'eau en hiver.','Attention à la pointe des feuilles.']],
    ['Gasteria','Gasteria',16,'Lumière vive indirecte.','Faible.','10 à 27 °C',OK,['Laissez sécher la terre complètement.','Elle supporte un peu moins de lumière que les autres succulentes.']],
    ['Lithops','Plante caillou',28,'Plein soleil.','Faible.','10 à 30 °C',OK,['Ne l\'arrosez pas quand de nouvelles feuilles se forment.','Aucun arrosage en hiver.','Un excès d\'eau la fait éclater.']],
    ['Schlumbergera','Cactus de Noël',8,'Lumière vive indirecte.','Moyenne.','15 à 24 °C',OK,['Ce cactus de forêt aime une terre légèrement humide pendant la floraison.','Ne le déplacez pas quand les boutons apparaissent.','Après la floraison, un mois de repos avec peu d\'eau.']],
    ['Rhipsalis','Rhipsalis (cactus gui)',8,'Lumière indirecte.','Moyenne à élevée.','15 à 26 °C',OK,['Cactus de forêt : laissez juste sécher le dessus de la terre.','Il aime la brumisation.','Parfait en suspension.']],
    ['Pachira','Pachira (châtaignier de Guyane)',10,'Lumière vive indirecte.','Moyenne.','16 à 27 °C',OK,['Laissez sécher la moitié du pot.','Évitez les courants d\'air froid.','Tournez le pot pour qu\'il pousse droit.']],
    ['Dieffenbachia','Dieffenbachia',7,'Lumière indirecte moyenne.','Moyenne à élevée.','18 à 27 °C',T,['Gardez la terre légèrement humide, pas détrempée.','Sa sève irrite la bouche : hors de portée des enfants et animaux.','Retirez les feuilles basses jaunies.']],
    ['Fittonia','Fittonia',4,'Lumière douce indirecte.','Élevée.','18 à 26 °C',OK,['Elle s\'affaisse quand elle a soif et se redresse vite.','Parfaite en terrarium.','Brumisez souvent.']],
    ['Codiaeum','Croton',7,'Lumière très vive pour garder ses couleurs.','Moyenne à élevée.','18 à 27 °C',T,['Terre légèrement humide.','Il perd ses feuilles s\'il a froid ou change de place.','Brumisez en hiver.']],
    ['Guzmania','Guzmania (broméliacée)',7,'Lumière vive indirecte.','Élevée.','18 à 27 °C',OK,['Mettez un peu d\'eau dans le cœur de la rosette et changez-la chaque semaine.','La plante mère fane après la floraison et laisse des rejets.','Eau non calcaire.']],
    ['Vriesea','Vriesea (broméliacée)',7,'Lumière vive indirecte.','Élevée.','18 à 27 °C',OK,['Un peu d\'eau dans la rosette, renouvelée chaque semaine.','Eau non calcaire.','Gardez les rejets pour continuer la plante.']],
    ['Tillandsia','Fille de l\'air',5,'Lumière vive indirecte.','Élevée.','15 à 27 °C',OK,['Trempez-la 20 minutes dans de l\'eau de pluie une fois par semaine.','Secouez-la et laissez-la sécher tête en bas.','Elle n\'a pas besoin de terre.']],
    ['Saintpaulia','Violette africaine',6,'Lumière vive indirecte.','Moyenne.','18 à 24 °C',OK,['Arrosez par la soucoupe avec de l\'eau tiède.','Ne mouillez jamais les feuilles.','Elle fleurit presque toute l\'année avec assez de lumière.']],
    ['Cyclamen','Cyclamen',5,'Lumière vive, au frais.','Moyenne.','10 à 18 °C',T,['Arrosez par la soucoupe, jamais sur le tubercule.','Il aime la fraîcheur : loin des radiateurs.','Il se repose l\'été.']],
    ['Clivia','Clivia',10,'Lumière indirecte.','Moyenne.','12 à 24 °C',T,['Repos au frais et presque sec de novembre à janvier pour fleurir.','Il aime être à l\'étroit dans son pot.','Ne coupez pas les feuilles.']],
    ['Dendrobium','Orchidée dendrobium',7,'Lumière vive.','Moyenne à élevée.','12 à 27 °C',OK,['Arrosez quand l\'écorce est presque sèche.','Un hiver plus frais et plus sec favorise la floraison.','Égouttez bien après l\'arrosage.']],
    ['Oncidium','Orchidée oncidium',7,'Lumière vive indirecte.','Moyenne à élevée.','15 à 27 °C',OK,['Arrosez quand le substrat est presque sec.','Les pseudobulbes ridés signalent un manque d\'eau.']],
    ['Cymbidium','Orchidée cymbidium',7,'Lumière très vive.','Moyenne.','10 à 25 °C',OK,['Elle a besoin de nuits fraîches à l\'automne pour fleurir.','Elle peut passer l\'été dehors à mi-ombre.']],
    ['Ludisia','Orchidée bijou',6,'Lumière douce indirecte.','Élevée.','18 à 26 °C',OK,['Terre légèrement humide.','Elle supporte moins de lumière que les autres orchidées.']],
    ['Adiantum','Capillaire',4,'Lumière douce indirecte.','Très élevée.','16 à 24 °C',OK,['La terre ne doit jamais sécher.','Idéale dans une salle de bain lumineuse.']],
    ['Asplenium','Fougère nid d\'oiseau',6,'Lumière douce indirecte.','Élevée.','16 à 26 °C',OK,['Arrosez autour de la rosette, pas au centre.','Terre légèrement humide.']],
    ['Platycerium','Corne d\'élan',7,'Lumière vive indirecte.','Élevée.','16 à 27 °C',OK,['Trempez le support quand il est sec.','Brumisez souvent.']],
    ['Colocasia','Colocasia (taro)',4,'Lumière vive indirecte.','Élevée.','18 à 28 °C',T,['Elle aime une terre toujours humide.','Repos possible en hiver.']],
    ['Caladium','Caladium',5,'Lumière vive indirecte.','Élevée.','20 à 28 °C',T,['Terre humide pendant la pousse.','Les feuilles meurent en automne : gardez le tubercule au sec jusqu\'au printemps.']],
    ['Musa','Bananier',5,'Lumière très vive.','Élevée.','18 à 30 °C',OK,['Gros buveur l\'été.','Il peut passer l\'été dehors.']],
    ['Livistona','Palmier livistona',8,'Lumière vive.','Moyenne.','12 à 27 °C',OK,['Laissez sécher le dessus de la terre.','Il apprécie l\'été dehors.']],
    ['Rhapis','Palmier bambou',8,'Mi-ombre à lumière indirecte.','Moyenne.','12 à 26 °C',OK,['Laissez sécher le dessus de la terre.','Très tolérant.']],
    ['Cissus','Cissus (vigne d\'appartement)',7,'Lumière indirecte.','Moyenne.','12 à 24 °C',OK,['Laissez sécher le dessus de la terre.','Il grimpe avec ses vrilles.']],
    ['Fatsia','Fatsia',7,'Lumière indirecte, au frais.','Moyenne.','8 à 22 °C',T,['Il aime la fraîcheur.','Rincez le feuillage pour éviter les parasites.']],
    ['Polyscias','Aralia',7,'Lumière vive indirecte.','Élevée.','18 à 26 °C',T,['Il perd ses feuilles quand on le déplace.','Brumisez en hiver.']],
    ['Radermachera','Arbre de jade d\'intérieur',7,'Lumière vive.','Moyenne.','16 à 26 °C',OK,['Terre légèrement humide.','Éloignez-le des radiateurs.']],
    ['Hypoestes','Plante à taches de rousseur',5,'Lumière vive indirecte.','Moyenne à élevée.','18 à 26 °C',OK,['Pincez les tiges pour une forme dense.','Terre légèrement humide.']],
    ['Oxalis','Oxalis (faux trèfle)',6,'Lumière vive.','Moyenne.','12 à 24 °C',T,['Ses feuilles se ferment le soir.','Elle peut se mettre en repos : laissez sécher puis reprenez.']],
    ['Pelargonium','Géranium',7,'Plein soleil.','Faible.','8 à 26 °C',T,['Laissez sécher la terre entre deux arrosages.','Hivernage au frais et presque sec.','Il passe l\'été dehors.']],
    ['Citrus','Agrume',7,'Plein soleil.','Moyenne.','5 à 28 °C',OK,['Arrosez quand le dessus est sec.','Hiver au frais et lumineux.','Engrais pour agrumes au printemps et en été.']],
    ['Coffea','Caféier',7,'Lumière vive indirecte.','Élevée.','18 à 26 °C',T,['Terre légèrement humide.','Brumisez souvent.']],
    ['Gardenia','Gardénia',6,'Lumière vive indirecte.','Élevée.','16 à 24 °C',OK,['Eau non calcaire.','Il perd ses boutons s\'il change de place ou a froid.']],
    ['Jasminum','Jasmin',6,'Lumière vive.','Moyenne.','10 à 24 °C',OK,['Un hiver au frais favorise la floraison.','Il peut passer l\'été dehors.']],
    ['Mentha','Menthe',3,'Lumière vive.','Moyenne.','10 à 25 °C',OK,['Terre toujours fraîche.','Coupez souvent pour la garder dense.']],
    ['Ocimum','Basilic',3,'Plein soleil.','Moyenne.','15 à 28 °C',OK,['Arrosez au pied, le matin.','Pincez les fleurs pour garder les feuilles tendres.']],
    ['Rosmarinus','Romarin',10,'Plein soleil.','Faible.','5 à 28 °C',OK,['Laissez sécher la terre.','Il préfère vivre dehors.']],
    ['Thaumatophyllum','Philodendron xanadu',7,'Lumière indirecte moyenne à vive.','Moyenne à élevée.','18 à 27 °C',T,['Arrosez quand les 3 premiers centimètres sont secs.','Nettoyez les feuilles.']],
    ['Rhaphidophora','Rhaphidophora (mini monstera)',7,'Lumière vive indirecte.','Moyenne à élevée.','18 à 27 °C',T,['Laissez sécher le dessus de la terre.','Donnez-lui un tuteur.']],
    ['Scindapsus','Scindapsus (pothos satiné)',8,'Lumière indirecte.','Moyenne.','16 à 27 °C',T,['Laissez sécher la moitié du pot.','Ses feuilles s\'enroulent quand il a soif.']],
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
    europe:['Europe',['#003399','#ffcc00']],
    mediterranee:['Bassin méditerranéen',['#0055a4','#ffffff','#e2b13c']],
    japon:['Japon',['#ffffff','#bc002d']],
    equateur:['Équateur (Andes)',['#ffdd00','#034ea2','#ed1c24']],
    costarica:['Costa Rica (Amérique centrale)',['#002b7f','#ffffff','#ce1126']],
    guyane:['Guyane et nord du Brésil',['#009b3a','#fedf00','#ce1126']],
    malaisie:['Malaisie (Asie du Sud-Est)',['#cc0001','#ffffff','#010066','#ffcc00']],
    newcal:['Nouvelle-Calédonie et Pacifique',['#0035ad','#ffffff','#ed2939']],
    ethiopie:['Éthiopie',['#078930','#fcdd09','#da121a']],
    vietnam:['Viêt Nam (Asie du Sud-Est)',['#da251d','#ffcd00']],
    turquie:['Turquie et Moyen-Orient',['#e30a17','#ffffff']],
    kenya:['Kenya (Afrique de l\'Est)',['#000000','#bb0000','#006600']]
  };
  const ORIG={monstera:'mexique',epipremnum:'polynesie',ficus:'inde',sansevieria:'nigeria',dracaena:'tanzanie',zamioculcas:'tanzanie',
    spathiphyllum:'colombie',chlorophytum:'afsud',calathea:'bresil',goeppertia:'bresil',maranta:'bresil',philodendron:'bresil',aloe:'oman',
    crassula:'afsud',echeveria:'mexique',haworthia:'afsud',cactaceae:'mexique',phalaenopsis:'philippines',anthurium:'colombie',strelitzia:'afsud',
    pilea:'chine',peperomia:'perou',hoya:'chine',nephrolepis:'mexique',dypsis:'madagascar',chamaedorea:'guatemala',howea:'australie',
    alocasia:'philippines',begonia:'bresil',syngonium:'mexique',aglaonema:'philippines',schefflera:'taiwan',tradescantia:'mexique',
    ctenanthe:'bresil',asparagus:'afsud',hedera:'europe',ceropegia:'afsud',senecio:'afsud',thaumatophyllum:'bresil',rhaphidophora:'philippines',
    yucca:'mexique',beaucarnea:'mexique',kalanchoe:'madagascar',euphorbia:'madagascar',agave:'mexique',gasteria:'afsud',lithops:'afsud',
    schlumbergera:'bresil',rhipsalis:'bresil',pachira:'guyane',dieffenbachia:'costarica',fittonia:'perou',codiaeum:'malaisie',guzmania:'equateur',
    vriesea:'bresil',tillandsia:'mexique',saintpaulia:'tanzanie',cyclamen:'turquie',clivia:'afsud',dendrobium:'malaisie',oncidium:'bresil',
    cymbidium:'vietnam',ludisia:'chine',adiantum:'europe',asplenium:'malaisie',platycerium:'australie',colocasia:'inde',caladium:'bresil',
    musa:'malaisie',livistona:'chine',rhapis:'chine',cissus:'bresil',fatsia:'japon',polyscias:'newcal',radermachera:'chine',hypoestes:'madagascar',
    oxalis:'bresil',pelargonium:'afsud',citrus:'chine',coffea:'ethiopie',gardenia:'chine',jasminum:'chine',mentha:'mediterranee',ocimum:'inde',
    rosmarinus:'mediterranee',scindapsus:'malaisie',sedum:'mexique',opuntia:'mexique',mammillaria:'mexique',echinocactus:'mexique',
    pachypodium:'madagascar',dracaenatrifasciata:'nigeria',stromanthe:'bresil',heliconia:'colombie',bougainvillea:'bresil',hibiscus:'chine',
    nerium:'mediterranee',olea:'mediterranee',laurus:'mediterranee',ficuslyrata:'nigeria',plectranthus:'afsud',coleus:'malaisie',solenostemon:'malaisie',
    tradescantiazebrina:'mexique',callisia:'mexique',sedummorganianum:'mexique',crassulaovata:'afsud',portulacaria:'afsud',aeonium:'mediterranee',
    sempervivum:'europe',curio:'afsud',dischidia:'malaisie',aspidistra:'chine',pilealpeperomioides:'chine',epiphyllum:'mexique',hatiora:'bresil',
    paphiopedilum:'vietnam',vanda:'philippines',cattleya:'bresil',miltonia:'bresil',zygopetalum:'bresil',kentia:'australie'};
  // Familles : origine probable quand le genre est inconnu (dernier recours).
  const FAM={cactaceae:'mexique',bromeliaceae:'bresil',marantaceae:'bresil',crassulaceae:'afsud',orchidaceae:'philippines',arecaceae:'madagascar',
    aspleniaceae:'malaisie',polypodiaceae:'australie',nephrolepidaceae:'mexique',begoniaceae:'bresil',gesneriaceae:'tanzanie',lamiaceae:'mediterranee',
    rutaceae:'chine',euphorbiaceae:'madagascar',asphodelaceae:'afsud',apocynaceae:'afsud',musaceae:'malaisie',strelitziaceae:'afsud',piperaceae:'perou',
    urticaceae:'chine',moraceae:'inde',araliaceae:'taiwan',vitaceae:'bresil',acanthaceae:'perou',commelinaceae:'mexique',zingiberaceae:'inde',araceae:'bresil',
    asparagaceae:'afsud'};
  // Noms courants (français ou anglais) → genre, quand l'espèce a été tapée à la main.
  const ALIAS={pothos:'epipremnum','plante araignée':'chlorophytum','plante araignee':'chlorophytum',cactus:'cactaceae','langue de belle-mère':'sansevieria',
    'langue de belle-mere':'sansevieria','plante zz':'zamioculcas',zz:'zamioculcas','fleur de lune':'spathiphyllum','lys de la paix':'spathiphyllum',
    'arbre de jade':'crassula',orchidée:'phalaenopsis',orchidee:'phalaenopsis',orchid:'phalaenopsis','fougère':'nephrolepis',fougere:'nephrolepis',
    'oiseau de paradis':'strelitzia','plante à monnaie':'pilea','plante a monnaie':'pilea','palmier areca':'dypsis',areca:'dypsis',kentia:'howea',
    lierre:'hedera','misère':'tradescantia',misere:'tradescantia','aloe vera':'aloe','aloès':'aloe',aloes:'aloe','bégonia':'begonia',
    'oreille d\'éléphant':'alocasia','pied d\'éléphant':'beaucarnea','cactus de noël':'schlumbergera','cactus de noel':'schlumbergera',
    'violette africaine':'saintpaulia',croton:'codiaeum','bananier':'musa',basilic:'ocimum',menthe:'mentha',romarin:'rosmarinus',
    'géranium':'pelargonium',geranium:'pelargonium',citronnier:'citrus',oranger:'citrus','caféier':'coffea',cafeier:'coffea',
    'monstera deliciosa':'monstera','snake plant':'sansevieria','spider plant':'chlorophytum','peace lily':'spathiphyllum','rubber plant':'ficus',
    caoutchouc:'ficus','figuier lyre':'ficus','plante chapelet':'senecio','chaîne des cœurs':'ceropegia','fleur de porcelaine':'hoya',
    'palmier nain':'chamaedorea','capillaire':'adiantum','yucca':'yucca','dracena':'dracaena','dragonnier':'dracaena','anthurium':'anthurium'};
  // Groupes pour les saisons : c = cactus/succulente, o = orchidée, t = tropicale qui aime l'humidité, n = normale.
  // Rempotage : tous les N ans. Dehors : peut passer l'été à l'extérieur.
  const GRP={c:['sansevieria','zamioculcas','aloe','crassula','echeveria','haworthia','cactaceae','senecio','ceropegia','yucca','beaucarnea','kalanchoe',
      'euphorbia','agave','gasteria','lithops','sedum','opuntia','mammillaria','echinocactus','pachypodium','portulacaria','aeonium','sempervivum','curio'],
    o:['phalaenopsis','dendrobium','oncidium','cymbidium','ludisia','paphiopedilum','vanda','cattleya','miltonia','zygopetalum'],
    t:['calathea','goeppertia','maranta','ctenanthe','stromanthe','nephrolepis','alocasia','spathiphyllum','anthurium','fittonia','adiantum','asplenium',
      'platycerium','colocasia','caladium','guzmania','vriesea','tillandsia','codiaeum','polyscias','coffea','gardenia','hypoestes','begonia','rhipsalis','dieffenbachia']};
  const REPOT={chlorophytum:1,tradescantia:1,asparagus:1,pilea:1,epipremnum:1.5,syngonium:1.5,mentha:1,ocimum:1,monstera:1.5,philodendron:1.5,alocasia:1.5,
    howea:3,zamioculcas:3,sansevieria:3,hoya:3,crassula:3,cactaceae:3,beaucarnea:3,clivia:4,lithops:3,aloe:2.5,haworthia:3,echeveria:2.5,agave:3,
    phalaenopsis:2,dendrobium:2,oncidium:2,cymbidium:2,schlumbergera:3,peperomia:2.5,aspidistra:3,yucca:3,dracaena:2.5,ficus:2};
  const NOOUT=['calathea','goeppertia','maranta','ctenanthe','stromanthe','phalaenopsis','ludisia','spathiphyllum','ficus','pilea','fittonia','adiantum',
    'saintpaulia','codiaeum','polyscias','gardenia','aglaonema','dieffenbachia','peperomia','begonia','alocasia','caladium','anthurium'];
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
  // Genre (en minuscules) à partir de ce qui a été reconnu ou tapé : « Monstera deliciosa », « × Dendrobium », « Pothos »…
  function genus(species, family) {
    const raw = String(species || '').toLowerCase().replace(/^[×x]\s+/,'').replace(/\s×\s/g,' ').replace(/['’]/g,"'").trim();
    if (!raw) return String(family || '').toLowerCase() === 'cactaceae' ? 'cactaceae' : '';
    if (ALIAS[raw]) return ALIAS[raw];
    const w = raw.split(/\s+/)[0];
    if (by[w] || ORIG[w]) return w;
    for (const k of Object.keys(ALIAS).sort((a,b)=>b.length-a.length)) if (raw.includes(k)) return ALIAS[k];
    for (const k in by) if (by[k].nom.toLowerCase() === raw) return k;
    if (String(family || '').toLowerCase() === 'cactaceae') return 'cactaceae';
    return w;
  }
  return {
    genus,
    find(species, family) {
      return by[genus(species, family)] || null;
    },
    origin(species, family) {
      const g = genus(species, family);
      const k = ORIG[g] || FAM[String(family || '').toLowerCase()] || null;
      return k ? {pays: F[k][0], couleurs: F[k][1]} : null;
    },
    // Informations pour les saisons et le rempotage.
    meta(species, family) {
      const g = genus(species, family), fam = String(family || '').toLowerCase();
      const grp = GRP.c.includes(g) || fam === 'cactaceae' || fam === 'crassulaceae' ? 'c' : GRP.o.includes(g) || fam === 'orchidaceae' ? 'o'
        : GRP.t.includes(g) || fam === 'marantaceae' || fam === 'bromeliaceae' ? 't' : 'n';
      return {g, grp, cactus: g === 'cactaceae' || fam === 'cactaceae', repot: REPOT[g] || (grp === 'o' ? 2 : 2), dehors: !NOOUT.includes(g) && grp !== 'o'};
    },
    flagOf(name) { // nom de pays anglais (base Perenual) → couleurs
      const n = String(name || '').toLowerCase();
      const M = {mexico:'mexique',brazil:'bresil',colombia:'colombie','south africa':'afsud',madagascar:'madagascar',india:'inde',china:'chine',
        philippines:'philippines',tanzania:'tanzanie',nigeria:'nigeria',oman:'oman',peru:'perou',guatemala:'guatemala',australia:'australie',
        taiwan:'taiwan',europe:'europe',japan:'japon',ecuador:'equateur','costa rica':'costarica',malaysia:'malaisie',ethiopia:'ethiopie',
        vietnam:'vietnam',turkey:'turquie',kenya:'kenya',mediterranean:'mediterranee',indonesia:'malaisie',thailand:'vietnam',venezuela:'colombie',
        bolivia:'perou',argentina:'bresil',panama:'costarica',honduras:'guatemala',arabia:'oman',yemen:'oman',namibia:'afsud',mozambique:'tanzanie',
        'new guinea':'newcal','solomon':'newcal',polynesia:'polynesie',caribbean:'colombie','central america':'guatemala','south america':'bresil',
        'tropical america':'bresil',asia:'vietnam',africa:'tanzanie'};
      for (const k in M) if (n.includes(k)) return {pays: F[M[k]][0], couleurs: F[M[k]][1]};
      return null;
    },
    generic, alertes
  };
})();
