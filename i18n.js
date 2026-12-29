// Idiomas de la página. El sitio se escribe en español; acá se traduce lo que se va dibujando.
// Los nombres de equipos, jugadores y las noticias quedan como están.
(function () {
  'use strict';
  var LANGS = ['es', 'en', 'pt', 'fr', 'it', 'de'];
  var NAMES = { es: 'Español', en: 'English', pt: 'Português', fr: 'Français', it: 'Italiano', de: 'Deutsch' };
  var pick = '', at = 0, lang = 'es', DICT = {}, RULES = [], done = new WeakMap(), country = {};
  try { pick = localStorage.getItem('tf-idioma') || ''; } catch (e) {}
  if (LANGS.indexOf(pick) < 0) pick = '';

  // español | inglés | portugués | francés | italiano | alemán
  var TABLE = `
Partidos|Games|Jogos|Matchs|Partite|Spiele
Ligas|Leagues|Ligas|Championnats|Campionati|Ligen
Favoritos|Favorites|Favoritos|Favoris|Preferiti|Favoriten
Noticias|News|Notícias|Actualités|Notizie|News
Buscar equipo|Find a team|Buscar time|Chercher une équipe|Cerca squadra|Team suchen
Noticias de básquet|Basketball news|Notícias de basquete|Actualités du basket|Notizie di basket|Basketball-News
Titulares de los medios. Tocá una noticia para leerla completa en el sitio del medio.|Headlines from the press, in Spanish. Tap one to read it on the publisher's site.|Manchetes da imprensa, em espanhol. Toque numa notícia para ler no site do veículo.|Les titres de la presse, en espagnol. Touchez un titre pour lire l'article sur le site du média.|I titoli della stampa, in spagnolo. Tocca una notizia per leggerla sul sito della testata.|Schlagzeilen aus der Presse, auf Spanisch. Zum Lesen auf der Seite des Mediums antippen.
Cargando noticias…|Loading news…|Carregando notícias…|Chargement des actualités…|Caricamento notizie…|News werden geladen…
Cargando partidos…|Loading games…|Carregando jogos…|Chargement des matchs…|Caricamento partite…|Spiele werden geladen…
Cargando…|Loading…|Carregando…|Chargement…|Caricamento…|Wird geladen…
Cargando la tabla…|Loading standings…|Carregando a classificação…|Chargement du classement…|Caricamento classifica…|Tabelle wird geladen…
Cargando el equipo…|Loading team…|Carregando o time…|Chargement de l'équipe…|Caricamento squadra…|Team wird geladen…
Cargando el plantel…|Loading roster…|Carregando o elenco…|Chargement de l'effectif…|Caricamento rosa…|Kader wird geladen…
Cargando la ficha…|Loading game…|Carregando o jogo…|Chargement du match…|Caricamento partita…|Spiel wird geladen…
Cargando la planilla…|Loading box score…|Carregando a súmula…|Chargement des statistiques…|Caricamento tabellino…|Boxscore wird geladen…
Cargando los números del jugador…|Loading player stats…|Carregando os números do jogador…|Chargement des statistiques du joueur…|Caricamento statistiche del giocatore…|Spielerstatistik wird geladen…
Buscando…|Searching…|Buscando…|Recherche…|Ricerca…|Suche…
Horarios de|Times for|Horários de|Horaires :|Orari di|Uhrzeit:
Idioma|Language|Idioma|Langue|Lingua|Sprache
Los resultados se actualizan solos.|Scores update automatically.|Os resultados se atualizam sozinhos.|Les scores se mettent à jour tout seuls.|I risultati si aggiornano da soli.|Die Ergebnisse aktualisieren sich von selbst.
Más ligas de Sudamérica: próximamente.|More South American leagues: coming soon.|Mais ligas da América do Sul: em breve.|D'autres championnats d'Amérique du Sud : bientôt.|Altri campionati sudamericani: in arrivo.|Weitere südamerikanische Ligen: demnächst.
Posiciones|Standings|Classificação|Classement|Classifica|Tabelle
Ver todas|See all|Ver todas|Tout voir|Vedi tutte|Alle ansehen
Bajas de la NBA|NBA injuries|Desfalques da NBA|Absents en NBA|Infortunati NBA|NBA-Ausfälle
Jugadores de la NBA que no juegan, de los equipos que tienen partido este día.|NBA players who are out, from teams playing on this day.|Jogadores da NBA que não jogam, dos times com jogo neste dia.|Joueurs NBA absents, parmi les équipes qui jouent ce jour-là.|Giocatori NBA assenti, delle squadre in campo in questa giornata.|NBA-Spieler, die ausfallen, von Teams mit Spiel an diesem Tag.
Todas|All|Todas|Tous|Tutti|Alle
Todos|All|Todos|Tous|Tutte|Alle
Todas las ligas|All leagues|Todas as ligas|Tous les championnats|Tutti i campionati|Alle Ligen
Ver todas las ligas|See all leagues|Ver todas as ligas|Voir tous les championnats|Vedi tutti i campionati|Alle Ligen ansehen
Principales|Main|Principais|Principaux|Principali|Wichtigste
Más de Argentina|More from Argentina|Mais da Argentina|Argentine, suite|Altro dall'Argentina|Mehr aus Argentinien
Norteamérica y Caribe|North America and Caribbean|América do Norte e Caribe|Amérique du Nord et Caraïbes|Nord America e Caraibi|Nordamerika und Karibik
Norteamérica|North America|América do Norte|Amérique du Nord|Nord America|Nordamerika
Centroamérica y Caribe|Central America and Caribbean|América Central e Caribe|Amérique centrale et Caraïbes|America Centrale e Caraibi|Mittelamerika und Karibik
Sudamérica|South America|América do Sul|Amérique du Sud|Sud America|Südamerika
Europa|Europe|Europa|Europe|Europa|Europa
Asia y Oceanía|Asia and Oceania|Ásia e Oceania|Asie et Océanie|Asia e Oceania|Asien und Ozeanien
Asia|Asia|Ásia|Asie|Asia|Asien
África|Africa|África|Afrique|Africa|Afrika
Oceanía|Oceania|Oceania|Océanie|Oceania|Ozeanien
Femenino|Women|Feminino|Femmes|Femminile|Frauen
femenino|women|feminino|femmes|femminile|Frauen
Selecciones|National teams|Seleções|Sélections nationales|Nazionali|Nationalteams
Selecciones FIBA|FIBA national teams|Seleções FIBA|Sélections FIBA|Nazionali FIBA|FIBA-Nationalteams
Eliminatorias y torneos|Qualifiers and tournaments|Eliminatórias e torneios|Qualifications et tournois|Qualificazioni e tornei|Qualifikation und Turniere
liga de desarrollo|development league|liga de desenvolvimento|ligue de développement|lega di sviluppo|Entwicklungsliga
universitario|college|universitário|universitaire|universitario|College
universitario femenino|women's college|universitário feminino|universitaire féminin|universitario femminile|College, Frauen
1ª división|1st division|1ª divisão|1re division|1ª divisione|1. Liga
2ª división|2nd division|2ª divisão|2e division|2ª divisione|2. Liga
3ª división|3rd division|3ª divisão|3e division|3ª divisione|3. Liga
sub 21|under 21|sub-21|moins de 21 ans|under 21|U21
Adriática|Adriatic|Adriático|Adriatique|Adriatica|Adria
FIBA Américas|FIBA Americas|FIBA Américas|FIBA Amériques|FIBA Americhe|FIBA Amerika
FIBA Europa|FIBA Europe|FIBA Europa|FIBA Europe|FIBA Europa|FIBA Europa
Liga Nacional|Liga Nacional (ARG)|Liga Nacional (ARG)|Liga Nacional (ARG)|Liga Nacional (ARG)|Liga Nacional (ARG)
Euroliga|EuroLeague|Euroliga|Euroligue|Eurolega|EuroLeague
Euroliga femenina|EuroLeague Women|Euroliga feminina|Euroligue féminine|Eurolega femminile|EuroLeague Women
NCAA femenina|Women's NCAA|NCAA feminina|NCAA féminine|NCAA femminile|NCAA Frauen
Liga Uruguaya|Uruguayan League|Liga Uruguaia|Ligue uruguayenne|Lega uruguaiana|Uruguayische Liga
Liga Nacional de Chile|Chilean League|Liga Chilena|Ligue chilienne|Lega cilena|Chilenische Liga
Liga de Turquía|Turkish League|Liga da Turquia|Championnat de Turquie|Campionato turco|Türkische Liga
Liga de Grecia|Greek League|Liga da Grécia|Championnat de Grèce|Campionato greco|Griechische Liga
Liga de Francia|French League|Liga da França|Betclic Élite|Campionato francese|Französische Liga
Liga de Alemania|German League|Liga da Alemanha|Championnat d'Allemagne|Campionato tedesco|Bundesliga
Liga ABA|ABA League|Liga ABA|Ligue adriatique (ABA)|Lega ABA|ABA-Liga
Liga de Lituania|Lithuanian League|Liga da Lituânia|Championnat de Lituanie|Campionato lituano|Litauische Liga
Liga de Israel|Israeli League|Liga de Israel|Championnat d'Israël|Campionato israeliano|Israelische Liga
Liga de Polonia|Polish League|Liga da Polônia|Championnat de Pologne|Campionato polacco|Polnische Liga
Ayer|Yesterday|Ontem|Hier|Ieri|Gestern
Hoy|Today|Hoje|Aujourd'hui|Oggi|Heute
Mañana|Tomorrow|Amanhã|Demain|Domani|Morgen
Anoche|Last night|Ontem à noite|Cette nuit|Stanotte|Letzte Nacht
Dom|Sun|Dom|Dim|Dom|So
Lun|Mon|Seg|Lun|Lun|Mo
Mar|Tue|Ter|Mar|Mar|Di
Mié|Wed|Qua|Mer|Mer|Mi
Jue|Thu|Qui|Jeu|Gio|Do
Vie|Fri|Sex|Ven|Ven|Fr
Sáb|Sat|Sáb|Sam|Sab|Sa
ene|Jan|jan|janv.|gen|Jan.
feb|Feb|fev|févr.|feb|Feb.
mar|Mar|mar|mars|mar|März
abr|Apr|abr|avr.|apr|Apr.
may|May|mai|mai|mag|Mai
jun|Jun|jun|juin|giu|Juni
jul|Jul|jul|juil.|lug|Juli
ago|Aug|ago|août|ago|Aug.
sep|Sep|set|sept.|set|Sept.
oct|Oct|out|oct.|ott|Okt.
nov|Nov|nov|nov.|nov|Nov.
dic|Dec|dez|déc.|dic|Dez.
En vivo|Live|Ao vivo|En direct|In diretta|Live
en vivo|live|ao vivo|en direct|in diretta|live
Próximos|Upcoming|Próximos|À venir|Prossime|Demnächst
Finalizados|Finished|Encerrados|Terminés|Finite|Beendet
Pronto|Soon|Em breve|Bientôt|Presto|Bald
pronto|soon|em breve|bientôt|presto|bald
Próximamente|Coming soon|Em breve|Prochainement|In arrivo|Demnächst
Elegir fecha|Pick a date|Escolher data|Choisir une date|Scegli la data|Datum wählen
Día anterior|Previous day|Dia anterior|Jour précédent|Giorno precedente|Vorheriger Tag
Día siguiente|Next day|Dia seguinte|Jour suivant|Giorno successivo|Nächster Tag
Entretiempo|Halftime|Intervalo|Mi-temps|Intervallo|Halbzeit
Final|Final|Final|Terminé|Finale|Ende
Final (TS)|Final (OT)|Final (PR)|Terminé (ap)|Finale (ts)|Ende (n.V.)
Suplementario|Overtime|Prorrogação|Prolongation|Supplementare|Verlängerung
Postergado|Postponed|Adiado|Reporté|Rinviata|Verschoben
Cancelado|Canceled|Cancelado|Annulé|Annullata|Abgesagt
En juego|In progress|Em jogo|En cours|In corso|Läuft
Sin resultado|No score yet|Sem resultado|Sans résultat|Senza risultato|Kein Ergebnis
A conf.|TBD|A conf.|À conf.|Da def.|Offen
Finalizado|Final|Encerrado|Terminé|Finita|Beendet
Previa|Preview|Prévia|Avant-match|Prepartita|Vorschau
Volver|Back|Voltar|Retour|Indietro|Zurück
Equipo|Team|Time|Équipe|Squadra|Team
Jugador|Player|Jogador|Joueur|Giocatore|Spieler
Total|Total|Total|Total|Totale|Gesamt
G|W|V|V|V|S
P|L|D|D|P|N
PC|PA|PC|PC|PS|GP
Dif|Diff|Dif|Diff|Diff|Diff
PJ|GP|J|MJ|PG|SP
PTS|PTS|PTS|PTS|PT|PKT
REB|REB|REB|REB|RIM|REB
AST|AST|AST|PD|AST|AST
ROB|STL|ROU|INT|PR|STL
PÉR|TO|ERR|BP|PP|TO
TAP|BLK|TOC|CTR|STO|BLK
T2|2P|2P|2P|2P|2P
T3|3P|3P|3P|3P|3P
TL|FT|LL|LF|TL|FW
TC|FG|AC|TIR|TC|FG
TC%|FG%|AC%|TIR%|TC%|FG%
T3%|3P%|3P%|3P%|3P%|3P%
TL%|FT%|LL%|LF%|TL%|FW%
RO|OR|RO|RO|RO|OR
RD|DR|RD|RD|RD|DR
FP|PF|FC|F|FC|F
VAL|EFF|EFI|ÉVAL|VAL|EFF
Ganados|Won|Vitórias|Gagnés|Vinte|Siege
Perdidos|Lost|Derrotas|Perdus|Perse|Niederlagen
Porcentaje de victorias|Winning percentage|Aproveitamento|Pourcentage de victoires|Percentuale di vittorie|Siegquote
Puntos a favor|Points for|Pontos a favor|Points marqués|Punti fatti|Erzielte Punkte
Puntos en contra|Points against|Pontos contra|Points encaissés|Punti subiti|Gegenpunkte
Diferencia de puntos|Point difference|Saldo de pontos|Différence de points|Differenza punti|Punktedifferenz
Puntos en la tabla|Standings points|Pontos na classificação|Points au classement|Punti in classifica|Tabellenpunkte
Diferencia con el primero|Games behind|Diferença para o líder|Écart avec le premier|Distacco dalla prima|Rückstand
Últimos 5|Last 5|Últimos 5|5 derniers|Ultime 5|Letzte 5
Oeste|West|Oeste|Ouest|Ovest|Westen
Este|East|Leste|Est|Est|Osten
Centro|Central|Centro|Centre|Centro|Mitte
Montaña|Mountain|Montanha|Rocheuses|Montagne|Mountain
Pacífico|Pacific|Pacífico|Pacifique|Pacifico|Pazifik
Canarias|Canary Islands|Canárias|Canaries|Canarie|Kanaren
Fase regular|Regular season|Fase regular|Saison régulière|Stagione regolare|Hauptrunde
Liga regular|Regular season|Fase regular|Saison régulière|Stagione regolare|Hauptrunde
Fase clasificatoria|Qualifying stage|Fase classificatória|Phase de qualification|Fase di qualificazione|Qualifikationsrunde
Sin partidos|No games|Sem jogos|Aucun match|Nessuna partita|Keine Spiele
Sin partidos todavía|No games yet|Ainda sem jogos|Pas encore de match|Ancora nessuna partita|Noch keine Spiele
Próximos partidos|Upcoming games|Próximos jogos|Prochains matchs|Prossime partite|Nächste Spiele
Últimos resultados|Latest results|Últimos resultados|Derniers résultats|Ultimi risultati|Letzte Ergebnisse
Últimos partidos|Recent games|Últimos jogos|Derniers matchs|Ultime partite|Letzte Spiele
Últimos 5 partidos|Last 5 games|Últimos 5 jogos|5 derniers matchs|Ultime 5 partite|Letzte 5 Spiele
Resultados|Results|Resultados|Résultats|Risultati|Ergebnisse
Lo que viene|Coming up|O que vem|À venir|In programma|Demnächst
Ver todos los próximos partidos|See all upcoming games|Ver todos os próximos jogos|Voir tous les prochains matchs|Vedi tutte le prossime partite|Alle nächsten Spiele
Ver tabla completa|See full standings|Ver classificação completa|Voir le classement complet|Vedi classifica completa|Ganze Tabelle
Tus equipos|Your teams|Seus times|Vos équipes|Le tue squadre|Deine Teams
Tus equipos, con lo que viene y su último partido.|Your teams, with what's next and their last game.|Seus times, com o que vem e o último jogo.|Vos équipes, avec leurs prochains matchs et le dernier joué.|Le tue squadre, con i prossimi impegni e l'ultima partita.|Deine Teams mit den nächsten Spielen und dem letzten Ergebnis.
Todavía no elegiste equipos.|You haven't picked any teams yet.|Você ainda não escolheu times.|Vous n'avez pas encore choisi d'équipe.|Non hai ancora scelto squadre.|Du hast noch keine Teams ausgewählt.
Buscá un equipo, entrá a su página y tocá la estrella para seguirlo desde acá.|Find a team, open its page and tap the star to follow it here.|Busque um time, abra a página dele e toque na estrela para acompanhá-lo aqui.|Cherchez une équipe, ouvrez sa page et touchez l'étoile pour la suivre ici.|Cerca una squadra, apri la sua pagina e tocca la stella per seguirla da qui.|Suche ein Team, öffne seine Seite und tippe auf den Stern, um ihm hier zu folgen.
Canal a confirmar|Channel to be confirmed|Canal a confirmar|Chaîne à confirmer|Canale da confermare|Sender noch offen
No hay partidos en vivo en este momento.|No live games right now.|Nenhum jogo ao vivo no momento.|Aucun match en direct pour le moment.|Nessuna partita in diretta al momento.|Gerade keine Live-Spiele.
No hay partidos con este filtro para el día elegido.|No games match this filter for the selected day.|Não há jogos com este filtro no dia escolhido.|Aucun match avec ce filtre pour le jour choisi.|Nessuna partita con questo filtro nel giorno scelto.|Keine Spiele mit diesem Filter am gewählten Tag.
Mirá lo que viene más abajo.|See what's coming up below.|Veja o que vem mais abaixo.|Voir la suite plus bas.|Guarda qui sotto cosa c'è in programma.|Unten siehst du die nächsten Spiele.
No pudimos cargar los partidos.|We couldn't load the games.|Não foi possível carregar os jogos.|Impossible de charger les matchs.|Impossibile caricare le partite.|Die Spiele konnten nicht geladen werden.
Reintentamos en unos minutos.|We'll retry in a few minutes.|Tentaremos de novo em alguns minutos.|Nouvel essai dans quelques minutes.|Riproviamo tra qualche minuto.|Neuer Versuch in ein paar Minuten.
No pudimos cargar la tabla.|We couldn't load the standings.|Não foi possível carregar a classificação.|Impossible de charger le classement.|Impossibile caricare la classifica.|Die Tabelle konnte nicht geladen werden.
No pudimos cargar este equipo.|We couldn't load this team.|Não foi possível carregar este time.|Impossible de charger cette équipe.|Impossibile caricare questa squadra.|Dieses Team konnte nicht geladen werden.
No pudimos cargar el plantel.|We couldn't load the roster.|Não foi possível carregar o elenco.|Impossible de charger l'effectif.|Impossibile caricare la rosa.|Der Kader konnte nicht geladen werden.
No pudimos cargar los números de este jugador.|We couldn't load this player's stats.|Não foi possível carregar os números deste jogador.|Impossible de charger les statistiques de ce joueur.|Impossibile caricare le statistiche di questo giocatore.|Die Statistik dieses Spielers konnte nicht geladen werden.
No pudimos cargar la ficha de este partido.|We couldn't load this game.|Não foi possível carregar este jogo.|Impossible de charger ce match.|Impossibile caricare questa partita.|Dieses Spiel konnte nicht geladen werden.
Probá de nuevo en un rato.|Try again in a while.|Tente de novo daqui a pouco.|Réessayez dans un moment.|Riprova tra poco.|Versuch es später noch einmal.
No encontramos este partido.|We couldn't find this game.|Não encontramos este jogo.|Match introuvable.|Partita non trovata.|Spiel nicht gefunden.
Puede que la liga lo haya reprogramado.|The league may have rescheduled it.|A liga pode ter remarcado.|Il a peut-être été reprogrammé.|Il campionato potrebbe averla riprogrammata.|Vielleicht wurde es verlegt.
No hay partidos programados por ahora.|No games scheduled for now.|Não há jogos programados por enquanto.|Aucun match programmé pour l'instant.|Nessuna partita in programma per ora.|Derzeit keine Spiele angesetzt.
No hay más partidos programados por ahora.|No more games scheduled for now.|Não há mais jogos programados por enquanto.|Plus aucun match programmé pour l'instant.|Nessun'altra partita in programma per ora.|Derzeit keine weiteren Spiele angesetzt.
Todavía no hay resultados en esta temporada.|No results yet this season.|Ainda não há resultados nesta temporada.|Pas encore de résultats cette saison.|Ancora nessun risultato in questa stagione.|Noch keine Ergebnisse in dieser Saison.
Todavía no hay tabla de posiciones.|No standings yet.|Ainda não há classificação.|Pas encore de classement.|Classifica non ancora disponibile.|Noch keine Tabelle.
Todavía no jugó en esta temporada.|No games played yet this season.|Ainda não jogou nesta temporada.|Pas encore joué cette saison.|Non ha ancora giocato in questa stagione.|In dieser Saison noch nicht gespielt.
Esta liga no tiene una tabla única: se juega por conferencias universitarias.|This league has no single table: it is played by college conferences.|Esta liga não tem uma tabela única: é disputada por conferências universitárias.|Pas de classement unique : la compétition se joue par conférences universitaires.|Questo campionato non ha una classifica unica: si gioca per conference universitarie.|Diese Liga hat keine Gesamttabelle: gespielt wird in College-Conferences.
Ganados y perdidos|Won and lost|Vitórias e derrotas|Victoires et défaites|Vinte e perse|Siege und Niederlagen
De local|Home|Em casa|À domicile|In casa|Heim
De visitante|Away|Fora|À l'extérieur|In trasferta|Auswärts
De local, de visitante|Home, away|Em casa, fora|Domicile, extérieur|In casa, in trasferta|Heim, auswärts
Puntos por partido|Points per game|Pontos por jogo|Points par match|Punti a partita|Punkte pro Spiel
Le hacen|Points allowed|Pontos sofridos|Points encaissés|Punti subiti|Gegenpunkte
Triunfos seguidos|Wins in a row|Vitórias seguidas|Victoires de suite|Vittorie di fila|Siege in Folge
Derrotas seguidas|Losses in a row|Derrotas seguidas|Défaites de suite|Sconfitte di fila|Niederlagen in Folge
Plantel|Roster|Elenco|Effectif|Rosa|Kader
Sumando las planillas de la temporada…|Adding up the season's box scores…|Somando as súmulas da temporada…|Calcul des statistiques de la saison…|Calcolo dei tabellini della stagione…|Saisonstatistik wird berechnet…
De esta liga todavía no tenemos las planillas de los jugadores.|We don't have player stats for this league yet.|Ainda não temos as estatísticas dos jogadores desta liga.|Pas encore de statistiques de joueurs pour ce championnat.|Per questo campionato non abbiamo ancora le statistiche dei giocatori.|Für diese Liga haben wir noch keine Spielerstatistiken.
Todavía no hay planillas de este equipo.|No box scores for this team yet.|Ainda não há súmulas deste time.|Pas encore de statistiques pour cette équipe.|Ancora nessun tabellino per questa squadra.|Noch keine Boxscores für dieses Team.
Partidos jugados|Games played|Jogos disputados|Matchs joués|Partite giocate|Absolvierte Spiele
Minutos por partido|Minutes per game|Minutos por jogo|Minutes par match|Minuti a partita|Minuten pro Spiel
Rebotes por partido|Rebounds per game|Rebotes por jogo|Rebonds par match|Rimbalzi a partita|Rebounds pro Spiel
Asistencias por partido|Assists per game|Assistências por jogo|Passes décisives par match|Assist a partita|Assists pro Spiel
Robos por partido|Steals per game|Roubos por jogo|Interceptions par match|Recuperi a partita|Steals pro Spiel
Tapones por partido|Blocks per game|Tocos por jogo|Contres par match|Stoppate a partita|Blocks pro Spiel
Triples por partido|Threes per game|Bolas de três por jogo|Tirs à 3 points par match|Triple a partita|Dreier pro Spiel
Valoración por partido|Efficiency per game|Eficiência por jogo|Évaluation par match|Valutazione a partita|Effektivität pro Spiel
Base o escolta|Guard|Armador|Arrière|Guardia|Guard
Base|Point guard|Armador|Meneur|Playmaker|Point Guard
Escolta|Shooting guard|Ala-armador|Arrière|Guardia|Shooting Guard
Alero|Forward|Ala|Ailier|Ala|Forward
Ala-pivote|Power forward|Ala-pivô|Ailier fort|Ala grande|Power Forward
Pivote|Center|Pivô|Pivot|Centro|Center
Puesto|Position|Posição|Poste|Ruolo|Position
Altura|Height|Altura|Taille|Altezza|Größe
Edad|Age|Idade|Âge|Età|Alter
Puntos|Points|Pontos|Points|Punti|Punkte
Rebotes|Rebounds|Rebotes|Rebonds|Rimbalzi|Rebounds
Asistencias|Assists|Assistências|Passes décisives|Assist|Assists
Robos|Steals|Roubos|Interceptions|Palle recuperate|Steals
Tapones|Blocks|Tocos|Contres|Stoppate|Blocks
Pérdidas|Turnovers|Erros|Balles perdues|Palle perse|Ballverluste
Minutos|Minutes|Minutos|Minutes|Minuti|Minuten
Dobles|Two-pointers|Bolas de dois|Tirs à 2 points|Tiri da 2|Zweier
Triples|Three-pointers|Bolas de três|Tirs à 3 points|Tiri da 3|Dreier
Tiros libres|Free throws|Lances livres|Lancers francs|Tiri liberi|Freiwürfe
Tiros de campo|Field goals|Arremessos de quadra|Tirs|Tiri dal campo|Feldwürfe
Rebotes ofensivos|Offensive rebounds|Rebotes ofensivos|Rebonds offensifs|Rimbalzi offensivi|Offensivrebounds
Rebotes defensivos|Defensive rebounds|Rebotes defensivos|Rebonds défensifs|Rimbalzi difensivi|Defensivrebounds
Faltas personales|Personal fouls|Faltas pessoais|Fautes personnelles|Falli personali|Persönliche Fouls
Faltas|Fouls|Faltas|Fautes|Falli|Fouls
Valoración|Efficiency|Eficiência|Évaluation|Valutazione|Effektivität
Más/menos|Plus/minus|Mais/menos|Plus/moins|Più/meno|Plus/Minus
% de campo|Field goal %|% de quadra|% aux tirs|% dal campo|Feldwurf-%
% de triples|Three-point %|% de três|% à 3 points|% da 3|Dreier-%
% de libres|Free throw %|% de lances livres|% aux lancers|% ai liberi|Freiwurf-%
% Dobles|Two-point %|% de dois|% à 2 points|% da 2|Zweier-%
% Triples|Three-point %|% de três|% à 3 points|% da 3|Dreier-%
% Tiros libres|Free throw %|% lances livres|% lancers francs|% tiri liberi|Freiwurf-%
% Tiros de campo|Field goal %|% de quadra|% aux tirs|% dal campo|Feldwurf-%
Triples convertidos|Threes made|Bolas de três convertidas|Tirs à 3 points réussis|Triple segnate|Getroffene Dreier
Puntos de contraataque|Fast break points|Pontos de contra-ataque|Points en contre-attaque|Punti in contropiede|Fastbreak-Punkte
Puntos en la pintura|Points in the paint|Pontos no garrafão|Points dans la raquette|Punti in area|Punkte in der Zone
Puntos tras pérdidas|Points off turnovers|Pontos após erros|Points sur balles perdues|Punti da palle perse|Punkte nach Ballverlusten
Mayor ventaja|Biggest lead|Maior vantagem|Plus gros écart|Massimo vantaggio|Höchste Führung
Partido por partido|Game by game|Jogo a jogo|Match par match|Partita per partita|Spiel für Spiel
Temporada por temporada|Season by season|Temporada por temporada|Saison par saison|Stagione per stagione|Saison für Saison
Temporada|Season|Temporada|Saison|Stagione|Saison
Carrera|Career|Carreira|Carrière|Carriera|Karriere
Rival|Opponent|Adversário|Adversaire|Avversario|Gegner
Promedios por partido en temporada regular.|Per-game averages in the regular season.|Médias por jogo na temporada regular.|Moyennes par match en saison régulière.|Medie a partita in stagione regolare.|Durchschnitt pro Spiel in der Hauptrunde.
De las ligas argentinas tenemos solo esta temporada.|For the Argentine leagues we only have this season.|Das ligas argentinas temos só esta temporada.|Pour les championnats argentins, nous n'avons que cette saison.|Dei campionati argentini abbiamo solo questa stagione.|Für die argentinischen Ligen haben wir nur diese Saison.
De esta liga tenemos solo la temporada actual.|For this league we only have the current season.|Desta liga temos só a temporada atual.|Pour ce championnat, nous n'avons que la saison en cours.|Di questo campionato abbiamo solo la stagione in corso.|Für diese Liga haben wir nur die aktuelle Saison.
Entrá a una liga para ver sus partidos, la tabla de posiciones y lo que viene.|Open a league to see its games, standings and what's coming up.|Entre numa liga para ver os jogos, a classificação e o que vem.|Ouvrez un championnat pour voir ses matchs, son classement et la suite.|Apri un campionato per vedere partite, classifica e prossimi impegni.|Öffne eine Liga für Spiele, Tabelle und die nächsten Termine.
Destacados del partido|Game leaders|Destaques do jogo|Meilleurs du match|I migliori della partita|Topspieler
Máximo goleador|Top scorer|Cestinha|Meilleur marqueur|Miglior marcatore|Topscorer
Más rebotes|Most rebounds|Mais rebotes|Meilleur rebondeur|Più rimbalzi|Meiste Rebounds
Más asistencias|Most assists|Mais assistências|Meilleur passeur|Più assist|Meiste Assists
Más robos|Most steals|Mais roubos|Plus d'interceptions|Più recuperi|Meiste Steals
Más tapones|Most blocks|Mais tocos|Meilleur contreur|Più stoppate|Meiste Blocks
Mejor valoración|Best efficiency|Melhor eficiência|Meilleure évaluation|Miglior valutazione|Beste Effektivität
Comparación|Comparison|Comparação|Comparaison|Confronto|Vergleich
Planilla|Box score|Súmula|Feuille de stats|Tabellino|Boxscore
Resumen|Summary|Resumo|Résumé|Riepilogo|Übersicht
Estadísticas|Stats|Estatísticas|Statistiques|Statistiche|Statistik
No jugó|Did not play|Não jogou|N'a pas joué|Non entrato|Nicht eingesetzt
titular|starter|titular|titulaire|titolare|Starter
Bajas|Injuries|Desfalques|Absents|Infortunati|Ausfälle
Cómo fue|How it went|Como foi|Le résumé|Com'è andata|So lief es
La previa|The preview|A prévia|L'avant-match|Il prepartita|Die Vorschau
Local|Home|Casa|Domicile|Casa|Heim
Visitante|Away|Visitante|Extérieur|Ospite|Gast
Cómo llegaban|How they arrived|Como chegavam|Leur forme avant le match|Come arrivavano|Form vor dem Spiel
Cómo llegan|How they arrive|Como chegam|Leur forme|Come arrivano|Formvergleich
Campaña|Record|Campanha|Bilan|Bilancio|Bilanz
Posición|Position|Posição|Position|Posizione|Platz
Racha|Streak|Sequência|Série|Serie|Serie
Diferencia por partido|Difference per game|Saldo por jogo|Différence par match|Differenza a partita|Differenz pro Spiel
Cara a cara esta temporada|Head to head this season|Confronto direto nesta temporada|Confrontations cette saison|Scontri diretti in stagione|Direkte Duelle dieser Saison
Figuras de la temporada|Season leaders|Destaques da temporada|Leaders de la saison|Protagonisti della stagione|Topspieler der Saison
Planilla de jugadores|Player box score|Súmula dos jogadores|Statistiques des joueurs|Tabellino dei giocatori|Spieler-Boxscore
La previa se arma con los resultados de la temporada.|The preview is built from this season's results.|A prévia é montada com os resultados da temporada.|L'avant-match est établi à partir des résultats de la saison.|Il prepartita si basa sui risultati della stagione.|Die Vorschau basiert auf den Ergebnissen dieser Saison.
La planilla se actualiza sola.|The box score updates automatically.|A súmula se atualiza sozinha.|Les statistiques se mettent à jour toutes seules.|Il tabellino si aggiorna da solo.|Der Boxscore aktualisiert sich von selbst.
El resultado aparece un rato después de que termina el partido.|The score appears a while after the game ends.|O resultado aparece um tempo depois do fim do jogo.|Le score apparaît un moment après la fin du match.|Il risultato appare un po' dopo la fine della partita.|Das Ergebnis erscheint einige Zeit nach Spielende.
Se actualiza cada 30 segundos.|Updates every 30 seconds.|Atualiza a cada 30 segundos.|Mise à jour toutes les 30 secondes.|Si aggiorna ogni 30 secondi.|Aktualisiert sich alle 30 Sekunden.
La planilla con las estadísticas de cada jugador aparece cuando empieza el partido.|The box score with every player's stats appears when the game starts.|A súmula com as estatísticas de cada jogador aparece quando o jogo começa.|Les statistiques de chaque joueur apparaissent dès le début du match.|Il tabellino con le statistiche dei giocatori appare all'inizio della partita.|Der Boxscore mit allen Spielerstatistiken erscheint bei Spielbeginn.
Fuente: partes de lesiones publicados por ESPN|Source: injury reports published by ESPN|Fonte: boletins de lesões publicados pela ESPN|Source : rapports de blessures publiés par ESPN|Fonte: bollettini degli infortuni pubblicati da ESPN|Quelle: von ESPN veröffentlichte Verletzungsberichte
T2: dobles.|2P: two-pointers.|2P: bolas de dois.|2P : tirs à 2 points.|2P: tiri da 2.|2P: Zweier.
T3: triples.|3P: three-pointers.|3P: bolas de três.|3P : tirs à 3 points.|3P: tiri da 3.|3P: Dreier.
TL: tiros libres.|FT: free throws.|LL: lances livres.|LF : lancers francs.|TL: tiri liberi.|FW: Freiwürfe.
TL: tiros libres (convertidos/intentados).|FT: free throws (made/attempted).|LL: lances livres (convertidos/tentados).|LF : lancers francs (réussis/tentés).|TL: tiri liberi (segnati/tentati).|FW: Freiwürfe (getroffen/geworfen).
TC: tiros de campo.|FG: field goals.|AC: arremessos de quadra.|TIR : tirs.|TC: tiri dal campo.|FG: Feldwürfe.
RO y RD: rebotes ofensivos y defensivos.|OR and DR: offensive and defensive rebounds.|RO e RD: rebotes ofensivos e defensivos.|RO et RD : rebonds offensifs et défensifs.|RO e RD: rimbalzi offensivi e difensivi.|OR und DR: Offensiv- und Defensivrebounds.
ROB: robos.|STL: steals.|ROU: roubos.|INT : interceptions.|PR: palle recuperate.|STL: Steals.
PÉR: pérdidas.|TO: turnovers.|ERR: erros.|BP : balles perdues.|PP: palle perse.|TO: Ballverluste.
TAP: tapones.|BLK: blocks.|TOC: tocos.|CTR : contres.|STO: stoppate.|BLK: Blocks.
FP: faltas personales.|PF: personal fouls.|FC: faltas cometidas.|F : fautes.|FC: falli commessi.|F: Fouls.
VAL: valoración.|EFF: efficiency.|EFI: eficiência.|ÉVAL : évaluation.|VAL: valutazione.|EFF: Effektivität.
Afuera|Out|Fora|Absent|Fuori|Fällt aus
Día a día|Day-to-day|Dia a dia|Au jour le jour|Giorno per giorno|Von Tag zu Tag
En duda|Questionable|Em dúvida|Incertain|In dubbio|Fraglich
Dudoso|Doubtful|Improvável|Très incertain|Difficile|Unwahrscheinlich
Probable|Probable|Provável|Probable|Probabile|Wahrscheinlich
Suspendido|Suspended|Suspenso|Suspendu|Squalificato|Gesperrt
Sin informar|Undisclosed|Não informado|Non précisé|Non comunicato|Keine Angabe
sin fecha de regreso|no return date|sem data de retorno|retour inconnu|rientro da definire|Rückkehr offen
Sin bajas informadas.|No injuries reported.|Sem desfalques informados.|Aucun absent signalé.|Nessun infortunio segnalato.|Keine Ausfälle gemeldet.
Rodilla|Knee|Joelho|Genou|Ginocchio|Knie
Tobillo|Ankle|Tornozelo|Cheville|Caviglia|Knöchel
Pie|Foot|Pé|Pied|Piede|Fuß
Isquiotibial|Hamstring|Posterior da coxa|Ischio-jambiers|Bicipite femorale|Oberschenkelrückseite
Pantorrilla|Calf|Panturrilha|Mollet|Polpaccio|Wade
Ingle|Groin|Virilha|Aine|Inguine|Leiste
Espalda|Back|Costas|Dos|Schiena|Rücken
Hombro|Shoulder|Ombro|Épaule|Spalla|Schulter
Cadera|Hip|Quadril|Hanche|Anca|Hüfte
Muñeca|Wrist|Punho|Poignet|Polso|Handgelenk
Mano|Hand|Mão|Main|Mano|Hand
Pulgar|Thumb|Polegar|Pouce|Pollice|Daumen
Dedo|Finger|Dedo|Doigt|Dito|Finger
Dedo del pie|Toe|Dedo do pé|Orteil|Dito del piede|Zeh
Enfermedad|Illness|Doença|Maladie|Malattia|Krankheit
Tendón de Aquiles|Achilles|Tendão de Aquiles|Tendon d'Achille|Tendine d'Achille|Achillessehne
Conmoción|Concussion|Concussão|Commotion|Commozione cerebrale|Gehirnerschütterung
Codo|Elbow|Cotovelo|Coude|Gomito|Ellbogen
Cuádriceps|Quadriceps|Quadríceps|Quadriceps|Quadricipite|Quadrizeps
Muslo|Thigh|Coxa|Cuisse|Coscia|Oberschenkel
Cuello|Neck|Pescoço|Cou|Collo|Nacken
Descanso|Rest|Descanso|Repos|Riposo|Schonung
Motivos personales|Personal reasons|Motivos pessoais|Raisons personnelles|Motivi personali|Persönliche Gründe
No es lesión|Not injury related|Não é lesão|Hors blessure|Non per infortunio|Nicht verletzungsbedingt
Pierna|Leg|Perna|Jambe|Gamba|Bein
Costillas|Ribs|Costelas|Côtes|Costole|Rippen
Oblicuo|Oblique|Oblíquo|Oblique|Obliquo|Schräger Bauchmuskel
Talón|Heel|Calcanhar|Talon|Tallone|Ferse
Liga de Desarrollo|Development League (ARG)|Liga de Desenvolvimento (ARG)|Ligue de développement (ARG)|Lega di sviluppo (ARG)|Entwicklungsliga (ARG)
Liga de la tabla|League shown in the standings|Liga da classificação|Championnat du classement|Campionato della classifica|Liga der Tabelle
Ficha del partido|Game page|Página do jogo|Page du match|Pagina della partita|Spielseite
Sección|Section|Seção|Section|Sezione|Bereich
Fecha|Date|Data|Date|Data|Datum
Moscú|Moscow|Moscou|Moscou|Mosca|Moskau
Yakarta|Jakarta|Jacarta|Jakarta|Giacarta|Jakarta
Sídney|Sydney|Sydney|Sydney|Sydney|Sydney
Manaos|Manaus|Manaus|Manaus|Manaus|Manaus
Tibia|Shin|Canela|Tibia|Tibia|Schienbein
Mandíbula|Jaw|Mandíbula|Mâchoire|Mandibola|Kiefer
Pecho|Chest|Peito|Poitrine|Petto|Brust
Cara|Face|Rosto|Visage|Viso|Gesicht
Ojo|Eye|Olho|Œil|Occhio|Auge
Nariz|Nose|Nariz|Nez|Naso|Nase
Cabeza|Head|Cabeça|Tête|Testa|Kopf
Abdomen|Abdomen|Abdômen|Abdomen|Addome|Bauch
Las noticias se están cargando.|The news is loading.|As notícias estão carregando.|Les actualités se chargent.|Le notizie si stanno caricando.|Die News werden geladen.
Volvé en unos minutos.|Come back in a few minutes.|Volte em alguns minutos.|Revenez dans quelques minutes.|Torna tra qualche minuto.|Schau in ein paar Minuten wieder vorbei.
Muy pronto, los titulares del día.|Today's headlines, coming soon.|Em breve, as manchetes do dia.|Bientôt, les titres du jour.|Presto i titoli del giorno.|Bald: die Schlagzeilen des Tages.
Por ahora no hay noticias recientes de esta liga.|No recent news about this league for now.|Por enquanto não há notícias recentes desta liga.|Pas d'actualité récente sur ce championnat.|Per ora nessuna notizia recente su questo campionato.|Derzeit keine aktuellen News zu dieser Liga.
Estamos sumando los resultados de esta liga.|We are adding this league's results.|Estamos adicionando os resultados desta liga.|Nous ajoutons les résultats de ce championnat.|Stiamo aggiungendo i risultati di questo campionato.|Wir fügen die Ergebnisse dieser Liga hinzu.
Muy pronto vas a ver acá sus partidos en vivo, el historial de la temporada y la tabla de posiciones.|Its live games, season history and standings will be here soon.|Em breve você verá aqui os jogos ao vivo, o histórico da temporada e a classificação.|Ses matchs en direct, l'historique de la saison et le classement arrivent bientôt.|Presto qui le partite in diretta, lo storico della stagione e la classifica.|Live-Spiele, Saisonverlauf und Tabelle folgen hier in Kürze.
La Liga Federal se juega durante el año calendario: la edición 2026 ya terminó y la 2027 todavía no arrancó.|The Liga Federal follows the calendar year: the 2026 season is over and 2027 has not started yet.|A Liga Federal segue o ano civil: a edição 2026 já terminou e a 2027 ainda não começou.|La Liga Federal suit l'année civile : l'édition 2026 est terminée et celle de 2027 n'a pas commencé.|La Liga Federal segue l'anno solare: l'edizione 2026 è finita e quella del 2027 non è ancora iniziata.|Die Liga Federal läuft nach Kalenderjahr: 2026 ist vorbei, 2027 hat noch nicht begonnen.
Cuando empiece, acá vas a ver sus partidos, resultados y tablas.|Its games, results and standings will be here once it starts.|Quando começar, você verá aqui os jogos, resultados e tabelas.|Vous verrez ici ses matchs, résultats et classements dès le début.|Quando inizierà, qui vedrai partite, risultati e classifiche.|Sobald sie startet, findest du hier Spiele, Ergebnisse und Tabellen.
Por lo hecho hasta acá, llegan parejos.|On this season's form, they are evenly matched.|Pelo que fizeram até aqui, chegam equilibrados.|Au vu de la saison, les deux équipes se valent.|Per quanto fatto finora, arrivano alla pari.|Nach dem bisherigen Saisonverlauf sind beide gleichauf.
Es el primer cruce entre ellos en la temporada.|It is their first meeting of the season.|É o primeiro confronto entre eles na temporada.|C'est leur première confrontation de la saison.|È il loro primo confronto stagionale.|Es ist ihr erstes Aufeinandertreffen der Saison.
Es lo mismo que viene haciendo en la temporada.|That matches the season average.|É o mesmo que vem fazendo na temporada.|C'est conforme à sa moyenne de la saison.|È in linea con la sua media stagionale.|Das entspricht dem Saisonschnitt.
Tablero Final: resultados de básquet en vivo|Tablero Final: live basketball scores|Tablero Final: resultados de basquete ao vivo|Tablero Final : résultats de basket en direct|Tablero Final: risultati di basket in diretta|Tablero Final: Basketball-Ergebnisse live
Fuente|Source|Fonte|Source|Fonte|Quelle
el día elegido|on the selected day|no dia escolhido|le jour choisi|nel giorno scelto|am gewählten Tag
ese día|that day|nesse dia|ce jour-là|quel giorno|an diesem Tag
hoy|today|hoje|aujourd'hui|oggi|heute
Competencias|Competitions|Competições|Compétitions|Competizioni|Wettbewerbe
Elegir el país para los horarios|Choose the country for game times|Escolher o país dos horários|Choisir le pays pour les horaires|Scegli il paese per gli orari|Land für die Uhrzeiten wählen
Elegir idioma|Choose language|Escolher idioma|Choisir la langue|Scegli la lingua|Sprache wählen
`;

  // Frases con partes variables. $1 queda igual, @1 se traduce.
  var S = '((?:(?![.] [A-ZÁÉÍÓÚÑ])[^])+?)', PATTERNS = [
    ['En vivo: (\\d+)', 'Live: $1', 'Ao vivo: $1', 'En direct : $1', 'In diretta: $1', 'Live: $1'],
    ['(\\d+) en vivo', '$1 live', '$1 ao vivo', '$1 en direct', '$1 in diretta', '$1 live'],
    ['(Dom|Lun|Mar|Mié|Jue|Vie|Sáb|dom|lun|mar|mié|jue|vie|sáb) (\\d+) ([a-z]{3})', '@1, @3 $2', '@1, $2 @3', '@1 $2 @3', '@1 $2 @3', '@1, $2. @3'],
    ['(\\d+) (ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)', '@2 $1', '$1 @2', '$1 @2', '$1 @2', '$1. @2'],
    ['(\\d+) (ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic) (\\d{4})', '@2 $1, $3', '$1 @2 $3', '$1 @2 $3', '$1 @2 $3', '$1. @2 $3'],
    ['(\\d)C', 'Q$1', '$1Q', 'QT$1', '$1Q', '$1. V.'], ['(\\d)C (\\d+:\\d\\d)', 'Q$1 $2', '$1Q $2', 'QT$1 $2', '$1Q $2', '$1. V. $2'],
    ['(\\d)T', 'H$1', '$1T', 'MT$1', '$1T', '$1. HZ'], ['(\\d)T (\\d+:\\d\\d)', 'H$1 $2', '$1T $2', 'MT$1 $2', '$1T $2', '$1. HZ $2'],
    ['TS(\\d?)', 'OT$1', 'PR$1', 'PR$1', 'TS$1', 'VL$1'], ['TS (\\d+:\\d\\d)', 'OT $1', 'PR $1', 'PR $1', 'TS $1', 'VL $1'],
    ['Fin (\\dC|\\dT|TS)', 'End @1', 'Fim @1', 'Fin @1', 'Fine @1', 'Ende @1'],
    ['Ganó (\\d+)', 'Won $1', 'Ganhou $1', '$1 victoire(s)', '$1 vinte', '$1 Siege'], ['Perdió (\\d+)', 'Lost $1', 'Perdeu $1', '$1 défaite(s)', '$1 perse', '$1 Niederlagen'],
    ['(\\d+)º', '%1', '$1º', '%1', '$1º', '$1.'],
    ['(\\d+)º en (la tabla)', '%1 in the standings', '$1º na classificação', '%1 du classement', '$1º in classifica', '$1. der Tabelle'],
    ['(\\d+)º en ' + S, '%1 in @2', '$1º em @2', '%1, @2', '$1º, @2', '$1., @2'],
    ['1 partido', '1 game', '1 jogo', '1 match', '1 partita', '1 Spiel'], ['(\\d+) partidos', '$1 games', '$1 jogos', '$1 matchs', '$1 partite', '$1 Spiele'],
    ['(1 partido|\\d+ partidos) (en vivo|hoy|el día elegido)', '@1 @2', '@1 @2', '@1 @2', '@1 @2', '@1 @2'],
    ['Sin partidos (hoy|ese día)', 'No games @1', 'Sem jogos @1', "Aucun match @1", 'Nessuna partita @1', 'Keine Spiele @1'],
    ['Ver los (\\d+) partidos', 'See all $1 games', 'Ver os $1 jogos', 'Voir les $1 matchs', 'Vedi le $1 partite', 'Alle $1 Spiele'], ['Ver los (\\d+)', 'See all $1', 'Ver os $1', 'Voir les $1', 'Vedi tutte ($1)', 'Alle $1 ansehen'],
    ['1 baja', '1 out', '1 desfalque', '1 absent', '1 assente', '1 Ausfall'], ['(\\d+) bajas', '$1 out', '$1 desfalques', '$1 absents', '$1 assenti', '$1 Ausfälle'], ['(\\d+) en duda', '$1 questionable', '$1 em dúvida', '$1 incertains', '$1 in dubbio', '$1 fraglich'],
    ['vuelve aprox\\. ' + S, 'back around @1', 'volta por volta de @1', 'retour vers le @1', 'rientro verso il @1', 'zurück ca. @1'],
    ['Tabla provisoria: falta cargar (\\d+) resultados?\\.', 'Provisional table: $1 result(s) still missing.', 'Tabela provisória: falta(m) $1 resultado(s).', 'Classement provisoire : $1 résultat(s) manquant(s).', 'Classifica provvisoria: $1 risultati mancanti.', 'Vorläufige Tabelle: $1 Ergebnis(se) fehlen noch.'],
    ['Grupo ' + S, 'Group $1', 'Grupo $1', 'Groupe $1', 'Girone $1', 'Gruppe $1'],
    ['Dónde verlo: ' + S, 'Where to watch: @1', 'Onde assistir: @1', 'Où le voir : @1', 'Dove vederla: @1', 'Zu sehen auf: @1'],
    ['Ver la página de ' + S, 'Go to the $1 page', 'Ver a página de $1', "Voir la page de $1", 'Vai alla pagina di $1', 'Zur Seite von $1'],
    ['Seguir a ' + S, 'Follow $1', 'Seguir $1', 'Suivre $1', 'Segui $1', '$1 folgen'],
    ['Noticias de ' + S, 'News: @1', 'Notícias: @1', 'Actualités : @1', 'Notizie: @1', 'News: @1'],
    ['No encontramos ningún equipo con “' + S + '”\\.', 'No team found for “$1”.', 'Nenhum time encontrado com “$1”.', 'Aucune équipe trouvée pour « $1 ».', 'Nessuna squadra trovata con “$1”.', 'Kein Team gefunden für „$1“.'],
    ['No hay partidos de esta liga el ' + S + '\\.', 'No games in this league on @1.', 'Não há jogos desta liga em @1.', 'Aucun match de ce championnat le @1.', 'Nessuna partita di questo campionato il @1.', 'Keine Spiele dieser Liga am @1.'],
    ['No encontramos este equipo en la ' + S + '\\.', "We couldn't find this team in @1.", 'Não encontramos este time em @1.', 'Équipe introuvable : @1.', 'Squadra non trovata in @1.', 'Team in @1 nicht gefunden.'],
    ['No encontramos a este jugador en las planillas de ' + S + '\\.', "We couldn't find this player in $1's box scores.", 'Não encontramos este jogador nas súmulas de $1.', 'Joueur introuvable dans les statistiques de $1.', 'Giocatore non trovato nei tabellini di $1.', 'Spieler in den Boxscores von $1 nicht gefunden.'],
    ['también juega en', 'also plays in', 'também joga em', 'joue aussi en', 'gioca anche in', 'spielt auch in'], [S + ' también juega en', '$1 also plays in', '$1 também joga em', '$1 joue aussi en', '$1 gioca anche in', '$1 spielt auch in'],
    ['Entrenador: ' + S, 'Coach: $1', 'Técnico: $1', 'Entraîneur : $1', 'Allenatore: $1', 'Trainer: $1'],
    ['Temporada (\\S+)', '$1 season', 'Temporada $1', 'Saison $1', 'Stagione $1', 'Saison $1'],
    ['(\\d+) años', '$1 years old', '$1 anos', '$1 ans', '$1 anni', '$1 Jahre'],
    ['vs ' + S, 'vs $1', 'x $1', 'vs $1', 'vs $1', 'gegen $1'], ['en ' + S, 'at $1', 'em $1', 'à $1', 'a $1', 'bei $1'],
    ['ganó (\\d+-\\d+)', 'won $1', 'ganhou $1', 'gagné $1', 'vinta $1', 'Sieg $1'], ['perdió (\\d+-\\d+)', 'lost $1', 'perdeu $1', 'perdu $1', 'persa $1', 'Niederlage $1'],
    ['G (\\d+-\\d+)', 'W $1', 'V $1', 'V $1', 'V $1', 'S $1'], ['P (\\d+-\\d+)', 'L $1', 'D $1', 'D $1', 'P $1', 'N $1'],
    ['(\\d+) (triunfos?|ganados?)', '$1 W', '$1 V', '$1 V', '$1 V', '$1 S'], ['(\\d+) (derrotas?|perdidos?)', '$1 L', '$1 D', '$1 D', '$1 P', '$1 N'],
    ['Ganó (\\d+-\\d+) contra ' + S, 'Won $1 vs $2', 'Ganhou $1 de $2', 'Gagné $1 contre $2', 'Vinta $1 con $2', 'Sieg $1 gegen $2'], ['Ganó (\\d+-\\d+) en cancha de ' + S, 'Won $1 at $2', 'Ganhou $1 na casa de $2', 'Gagné $1 chez $2', 'Vinta $1 in casa di $2', 'Sieg $1 bei $2'],
    ['Perdió (\\d+-\\d+) contra ' + S, 'Lost $1 vs $2', 'Perdeu $1 para $2', 'Perdu $1 contre $2', 'Persa $1 con $2', 'Niederlage $1 gegen $2'], ['Perdió (\\d+-\\d+) en cancha de ' + S, 'Lost $1 at $2', 'Perdeu $1 na casa de $2', 'Perdu $1 chez $2', 'Persa $1 in casa di $2', 'Niederlage $1 bei $2'],
    ['Puntero: ' + S, 'Leader: $1', 'Líder: $1', 'Leader : $1', 'Prima: $1', 'Erster: $1'], ['Punteros: ' + S, 'Leaders: $1', 'Líderes: $1', 'Leaders : $1', 'Prime: $1', 'Tabellenführer: $1'],
    ['(Este|Oeste): ' + S, '@1: $2', '@1: $2', '@1 : $2', '@1: $2', '@1: $2'],
    ['hace (\\d+) min', '$1 min ago', 'há $1 min', 'il y a $1 min', '$1 min fa', 'vor $1 Min.'], ['hace (\\d+) h', '$1 h ago', 'há $1 h', 'il y a $1 h', '$1 h fa', 'vor $1 Std.'], ['hace (\\d+) días?', '$1 d ago', 'há $1 d', 'il y a $1 j', '$1 g fa', 'vor $1 T.'],
    ['Datos: ' + S + '\\.', 'Data: $1.', 'Dados: $1.', 'Données : $1.', 'Dati: $1.', 'Daten: $1.'], ['Datos: ' + S, 'Data: $1', 'Dados: $1', 'Données : $1', 'Dati: $1', 'Daten: $1'],
    ['Promedios por partido, con (?:(\\d+) de )?(\\d+) planillas? de la temporada\\.', 'Per-game averages from $2 box scores this season.', 'Médias por jogo, com $2 súmulas da temporada.', 'Moyennes par match, sur $2 feuilles de match de la saison.', 'Medie a partita, su $2 tabellini stagionali.', 'Durchschnitt pro Spiel aus $2 Boxscores dieser Saison.'],
    ['Incluye a los que ya no están en el equipo\\.', 'Includes players who have left the team.', 'Inclui quem já não está no time.', 'Inclut les joueurs partis.', 'Include chi non è più in squadra.', 'Einschließlich Spielern, die das Team verlassen haben.'],
    ['Con (?:(\\d+) de )?(\\d+) planillas? de ' + S + '\\.', 'Based on $2 box scores of $3.', 'Com $2 súmulas de $3.', 'Sur $2 feuilles de match de $3.', 'Su $2 tabellini di $3.', 'Aus $2 Boxscores von $3.'],
    ['Metió (\\d+) puntos en total, ([\\d,]+) por partido\\.', 'Scored $1 points in total, $2 per game.', 'Marcou $1 pontos no total, $2 por jogo.', '$1 points au total, $2 par match.', '$1 punti in totale, $2 a partita.', 'Insgesamt $1 Punkte, $2 pro Spiel.'],
    ['Son ([\\d,]+) más que su promedio de la temporada\\.', "That is $1 above the season average.", 'São $1 a mais que a média da temporada.', "C'est $1 de plus que sa moyenne de la saison.", 'Sono $1 in più della sua media stagionale.', 'Das sind $1 mehr als im Saisonschnitt.'],
    ['Son ([\\d,]+) menos que su promedio de la temporada\\.', "That is $1 below the season average.", 'São $1 a menos que a média da temporada.', "C'est $1 de moins que sa moyenne de la saison.", 'Sono $1 in meno della sua media stagionale.', 'Das sind $1 weniger als im Saisonschnitt.'],
    // relato del partido
    [S + ' todavía no jugó en esta temporada\\.', '$1 has not played yet this season.', '$1 ainda não jogou nesta temporada.', "$1 n'a pas encore joué cette saison.", '$1 non ha ancora giocato in questa stagione.', '$1 hat in dieser Saison noch nicht gespielt.'],
    [S + ' llega con (\\d+) ganados? y (\\d+) perdidos?\\.', '$1 comes in with $2 wins and $3 losses.', '$1 chega com $2 vitórias e $3 derrotas.', '$1 arrive avec $2 victoires et $3 défaites.', '$1 arriva con $2 vittorie e $3 sconfitte.', '$1 kommt mit $2 Siegen und $3 Niederlagen.'],
    [S + ' llega con (\\d+) ganados? y (\\d+) perdidos?, (\\d+º en ' + S + ')\\.', '$1 comes in with $2 wins and $3 losses, @4.', '$1 chega com $2 vitórias e $3 derrotas, @4.', '$1 arrive avec $2 victoires et $3 défaites, @4.', '$1 arriva con $2 vittorie e $3 sconfitte, @4.', '$1 kommt mit $2 Siegen und $3 Niederlagen, @4.'],
    ['Viene de (\\d+) triunfos seguidos\\.', 'They have won $1 in a row.', 'Vem de $1 vitórias seguidas.', 'Série en cours : $1 victoires.', 'Viene da $1 vittorie di fila.', 'Zuletzt $1 Siege in Folge.'], ['Viene de (\\d+) derrotas seguidas\\.', 'They have lost $1 in a row.', 'Vem de $1 derrotas seguidas.', 'Série en cours : $1 défaites.', 'Viene da $1 sconfitte di fila.', 'Zuletzt $1 Niederlagen in Folge.'],
    ['En su último partido le ganó a ' + S + ' (\\d+) a (\\d+)\\.', 'In their last game they beat $1 $2-$3.', 'No último jogo venceu $1 por $2 a $3.', 'Dernier match : victoire contre $1, $2-$3.', "Nell'ultima partita ha battuto $1 $2-$3.", 'Zuletzt $2:$3-Sieg gegen $1.'],
    ['En su último partido perdió con ' + S + ' (\\d+) a (\\d+)\\.', 'In their last game they lost to $1 $2-$3.', 'No último jogo perdeu para $1 por $2 a $3.', 'Dernier match : défaite contre $1, $2-$3.', "Nell'ultima partita ha perso con $1 $2-$3.", 'Zuletzt $2:$3-Niederlage gegen $1.'],
    ['En su cancha ganó (\\d+) de (\\d+)\\.', 'At home they have won $1 of $2.', 'Em casa ganhou $1 de $2.', 'À domicile : $1 victoires sur $2.', 'In casa ha vinto $1 su $2.', 'Zu Hause $1 von $2 gewonnen.'], ['De visitante ganó (\\d+) de (\\d+)\\.', 'On the road they have won $1 of $2.', 'Fora de casa ganhou $1 de $2.', "À l'extérieur : $1 victoires sur $2.", 'In trasferta ha vinto $1 su $2.', 'Auswärts $1 von $2 gewonnen.'],
    ['Mete ([\\d,]+) puntos por partido y le hacen ([\\d,]+)\\.', 'They score $1 points per game and allow $2.', 'Marca $1 pontos por jogo e sofre $2.', '$1 points marqués par match, $2 encaissés.', 'Segna $1 punti a partita e ne subisce $2.', 'Im Schnitt $1 erzielte und $2 kassierte Punkte.'],
    [S + ' llega con mejor campaña y además juega de local\\.', '$1 has the better record and plays at home.', '$1 chega com melhor campanha e ainda joga em casa.', '$1 a le meilleur bilan et joue à domicile.', '$1 arriva con un bilancio migliore e gioca in casa.', '$1 hat die bessere Bilanz und spielt zu Hause.'],
    [S + ' llega con mejor campaña, aunque le toca jugar de visitante\\.', '$1 has the better record, but plays away.', '$1 chega com melhor campanha, mas joga fora.', "$1 a le meilleur bilan, mais joue à l'extérieur.", '$1 arriva con un bilancio migliore, ma gioca in trasferta.', '$1 hat die bessere Bilanz, spielt aber auswärts.'],
    [S + ' le ganó a ' + S + ' (\\d+) a (\\d+) en su cancha\\.', '$1 beat $2 $3-$4 at home.', '$1 venceu $2 por $3 a $4 em casa.', '$1 a battu $2 $3-$4 à domicile.', '$1 ha battuto $2 $3-$4 in casa.', '$1 gewann zu Hause $3:$4 gegen $2.'], [S + ' le ganó a ' + S + ' (\\d+) a (\\d+) de visitante\\.', '$1 won $3-$4 away at $2.', '$1 venceu $2 por $3 a $4 fora de casa.', "$1 a gagné $3-$4 chez $2.", '$1 ha vinto $3-$4 in casa di $2.', '$1 gewann $3:$4 bei $2.'],
    ['Se definió por (\\d+) puntos?\\.', 'It was decided by $1.', 'A diferença foi de $1.', 'Écart final : $1.', 'Decisa da uno scarto di $1.', 'Am Ende fehlten $1 Punkte.'], ['Ganó con amplitud, por (\\d+)\\.', 'A comfortable win, by $1.', 'Ganhou com folga, por $1.', "Large victoire, avec $1 points d'écart.", 'Vittoria larga, di $1 punti.', 'Ein deutlicher Sieg mit $1 Punkten.'],
    ['Con este resultado, ' + S + ' queda (\\d+-\\d+) y ' + S + ' (\\d+-\\d+)\\.', 'With this result, $1 is $2 and $3 is $4.', 'Com este resultado, $1 fica $2 e $3, $4.', 'Bilans après ce match : $1 $2, $3 $4.', 'Con questo risultato $1 è $2 e $3 è $4.', 'Damit steht $1 bei $2 und $3 bei $4.'],
    [S + ' suma (\\d+) triunfos seguidos\\.', '$1 has won $2 in a row.', '$1 soma $2 vitórias seguidas.', '$1 enchaîne $2 victoires.', '$1 è a $2 vittorie di fila.', '$1 hat $2-mal in Folge gewonnen.'], [S + ' encadena (\\d+) derrotas\\.', '$1 has lost $2 in a row.', '$1 acumula $2 derrotas seguidas.', '$1 enchaîne $2 défaites.', '$1 è a $2 sconfitte di fila.', '$1 hat $2-mal in Folge verloren.'],
    ['Fue un golpe: ' + S + ' llegaba con mejor campaña\\.', 'An upset: $1 came in with the better record.', 'Foi uma surpresa: $1 chegava com melhor campanha.', 'Une surprise : $1 avait le meilleur bilan.', 'Una sorpresa: $1 arrivava con un bilancio migliore.', 'Eine Überraschung: $1 hatte die bessere Bilanz.'],
    ['La última vez que se cruzaron esta temporada, el ' + S + ', ganó ' + S + ' (\\d+) a (\\d+)\\.', 'Last time they met this season, on @1, $2 won $3-$4.', 'No último confronto desta temporada, em @1, $2 ganhou por $3 a $4.', 'Dernière confrontation cette saison, le @1 : victoire de $2, $3-$4.', "Nell'ultimo confronto stagionale, il @1, ha vinto $2 $3-$4.", 'Beim letzten Duell dieser Saison, am @1, gewann $2 $3:$4.'],
    ['Puntos, rebotes y asistencias de cada jugador' + S, "Every player's stats, on the league's official site", 'Pontos, rebotes e assistências de cada jogador, no site oficial da liga', "Les statistiques de chaque joueur, sur le site officiel", 'Le statistiche di ogni giocatore, sul sito ufficiale', 'Alle Spielerstatistiken auf der offiziellen Seite'],
    ['Ligas argentinas: sitio oficial de la AdC ' + S + ' Otras ligas de Europa, Asia y Oceanía:', 'Argentine leagues: official AdC site $1 Other leagues in Europe, Asia and Oceania:', 'Ligas argentinas: site oficial da AdC $1 Outras ligas da Europa, Ásia e Oceania:', "Championnats argentins : site officiel de l'AdC $1 Autres championnats d'Europe, d'Asie et d'Océanie :", "Campionati argentini: sito ufficiale AdC $1 Altri campionati di Europa, Asia e Oceania:", 'Argentinische Ligen: offizielle AdC-Seite $1 Weitere Ligen in Europa, Asien und Ozeanien:'],
    ['\\. NBA, G League, WNBA y NCAA: ESPN\\. Canales de TV en Argentina:', '. NBA, G League, WNBA and NCAA: ESPN. TV channels in Argentina:', '. NBA, G League, WNBA e NCAA: ESPN. Canais de TV na Argentina:', '. NBA, G League, WNBA et NCAA : ESPN. Chaînes TV en Argentine :', '. NBA, G League, WNBA e NCAA: ESPN. Canali TV in Argentina:', '. NBA, G League, WNBA und NCAA: ESPN. TV-Sender in Argentinien:'],
    [S + ' \\| Tablero Final', '@1 | Tablero Final', '@1 | Tablero Final', '@1 | Tablero Final', '@1 | Tablero Final', '@1 | Tablero Final']
  ];

  function ordinal(n) {
    if (lang === 'fr') return n + (n === '1' ? 'er' : 'e');
    var d = +n % 10, t = +n % 100;
    return n + (t > 10 && t < 14 ? 'th' : d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th');
  }
  function dec(s) { return lang === 'en' ? s.replace(/(\d),(\d)/g, '$1.$2') : s; }
  function whole(t) {
    if (Object.prototype.hasOwnProperty.call(DICT, t)) return DICT[t];
    if (country[t]) return country[t];
    if (/^[+-]?\d+,\d$/.test(t)) return dec(t);
    for (var i = 0; i < RULES.length; i++) {
      var m = RULES[i][0].exec(t);
      if (m) return RULES[i][1].replace(/([$@%])(\d)/g, function (z, k, n) { var v = m[n] || ''; return k === '%' ? ordinal(v) : k === '@' ? tr(v) : dec(v); });
    }
    return null;
  }
  function tr(text) {
    var t = String(text), a = /^\s*/.exec(t)[0], b = /\s*$/.exec(t)[0], c = t.trim();
    if (!c || lang === 'es') return t;
    var w = whole(c);
    if (w === null && /^[,.] /.test(c)) { var r = tr(c.slice(2)); if (r !== c.slice(2)) w = c.slice(0, 2) + r; }
    // Un párrafo se traduce frase por frase; una enumeración, parte por parte.
    if (w === null && /[.:] [^a-z]/.test(c)) {
      var ps = c.split(/([.] )(?=[A-ZÁÉÍÓÚÑ0-9])/), out = '', buf = '', any = false;
      ps = c.replace(/([.]) (?=[A-ZÁÉÍÓÚÑ])/g, '$1\u0001').split('\u0001');
      ps.forEach(function (p, i) { buf += (buf ? ' ' : '') + p; var x = whole(buf); if (x !== null) { any = true; out += (out ? ' ' : '') + x; buf = ''; } else if (i === ps.length - 1) out += (out ? ' ' : '') + buf; });
      if (any) w = out;
    }
    if (w === null && c.indexOf(', ') > 0) {
      var hit = false, parts = c.split(', ').map(function (p) { var x = whole(p); if (x === null) return p; hit = true; return x; });
      if (hit) w = parts.join(', ');
    }
    return w === null ? t : a + w + b;
  }

  // Nombres propios y noticias: no se tocan.
  var SKIP = '.tname,.hname,.crest,.lwho,.news-item b,.gd-keep,h1,script,style,.tzsel,.langsel,.brand-name,.tv';
  function text(n) {
    if (!n.nodeValue || !/\S/.test(n.nodeValue) || done.get(n) === n.nodeValue) return;
    var p = n.parentElement;
    if (!p || (p.closest(SKIP) && !(p.closest('.tv') && /Canal a/.test(n.nodeValue)))) return;
    if (p.closest('.pn,.tlink') && !/^(vs|en) /.test(n.nodeValue)) return;
    var v = tr(n.nodeValue);
    done.set(n, v);
    if (v !== n.nodeValue) n.nodeValue = v;
  }
  function walk(root) {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1) return;
    var w = document.createTreeWalker(root, 4), n;
    while ((n = w.nextNode())) text(n);
    var els = [root].concat(Array.prototype.slice.call(root.querySelectorAll('[aria-label],[title],[placeholder]')));
    els.forEach(function (e) {
      ['aria-label', 'title', 'placeholder'].forEach(function (a) {
        var v = e.getAttribute && e.getAttribute(a);
        if (!v || (done.get(e) || {})[a] === v) return;
        var x = tr(v), d = done.get(e) || {}; d[a] = x; done.set(e, d);
        if (x !== v) e.setAttribute(a, x);
      });
    });
  }
  function countries() {
    // Los nombres de países salen del navegador, en el idioma elegido.
    var extra = { 'Qatar': 'QA', 'República Checa': 'CZ', 'Arabia Saudita': 'SA', 'Trinidad y Tobago': 'TT', 'Taiwán': 'TW', 'Bosnia y Herzegovina': 'BA', 'Surinam': 'SR', 'Rumania': 'RO' };
    try {
      var es = new Intl.DisplayNames(['es'], { type: 'region' }), to = new Intl.DisplayNames([lang], { type: 'region' }), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      for (var i = 0; i < 26; i++) for (var j = 0; j < 26; j++) { var c = A[i] + A[j], n; try { n = es.of(c); } catch (e) { continue; } if (n && n !== c) country[n] = to.of(c); }
      Object.keys(extra).forEach(function (n) { country[n] = to.of(extra[n]); });
    } catch (e) {}
  }

  window.I18N = {
    names: NAMES, picked: pick,
    // Idioma del país del horario, salvo que la persona haya elegido otro.
    start: function (land, zone) {
      var by = { pt: ['Brasil', 'Portugal', 'Angola', 'Cabo Verde'], fr: ['Francia', 'Haití', 'Senegal', 'Túnez', 'Marruecos'], it: ['Italia'], de: ['Alemania', 'Austria', 'Suiza'],
        es: ['Argentina', 'Bolivia', 'Chile', 'Colombia', 'Ecuador', 'Paraguay', 'Perú', 'Uruguay', 'Venezuela', 'México', 'Costa Rica', 'Cuba', 'El Salvador', 'Guatemala', 'Honduras', 'Nicaragua', 'Panamá', 'Puerto Rico', 'República Dominicana', 'España', 'Andorra', 'Guinea Ecuatorial'] };
      this.auto = 'en';
      for (var k in by) if (by[k].indexOf(land) >= 0) this.auto = k;
      lang = pick || this.auto; this.lang = lang; at = LANGS.indexOf(lang);
      document.documentElement.lang = lang;
      if (lang === 'es') return lang;
      TABLE.trim().split('\n').forEach(function (l) { var c = l.split('|'); DICT[c[0]] = c[at]; });
      RULES = PATTERNS.map(function (p) { return [new RegExp('^' + p[0] + '$'), p[at]]; });
      countries();
      walk(document.body);
      new MutationObserver(function (ms) {
        ms.forEach(function (m) { if (m.type === 'characterData') text(m.target); else Array.prototype.forEach.call(m.addedNodes, walk); });
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
      return lang;
    },
    t: tr,
    choose: function (v) { try { if (v) localStorage.setItem('tf-idioma', v); else localStorage.removeItem('tf-idioma'); } catch (e) {} location.reload(); }
  };
})();
