// ── i18n ── t('key', { var }) -> "{var}" yer tutucuları doldurulur.
export const STR = {
  tr: {
    titleSuffix: 'Yazarak oynanan okçuluk oyunu',
    tag1: 'Her harf yayı gerer.', tag2: 'Son harf oku bırakır.',
    madeBy: 'Asil Türkmen tarafından yapıldı',
    loading: 'Vadi hazırlanıyor', loadError: 'Sahne yüklenemedi. Bağlantını denetleyip yeniden dene.', retry: 'Yeniden dene',
    noWebgl: 'Tarayıcın 3B sahneyi açamadı.', noWebglHint: 'Donanım hızlandırmayı aç ya da güncel bir Chrome, Edge, Firefox veya Safari ile dene.',
    back: 'Geri', close: 'Kapat', cancel: 'Vazgeç', done: 'Tamam',

    // menü (mode_* adları aynı zamanda yazılan kelimelerdir)
    mode_classic: 'Klasik', mode_classic_desc: 'Güneş batana kadar vurabildiğini vur.',
    mode_survival: 'Dalgalar', mode_survival_desc: 'Üç can. Her dalgadan sonra bir tılsım.',
    mode_daily: 'Günlük', mode_daily_desc: 'Bugün herkese aynı kelimeler, 60 saniye.',
    mode_zen: 'Talim', mode_zen_desc: 'Süre yok, düşman yok. Yalnız hedefler.',
    go_board: 'Sıralama', go_stats: 'Profil', go_settings: 'Ayarlar', go_help: 'Yardım',
    menuHint: 'Başlamak için adını yaz ya da tıkla', menuHintTouch: 'Başlamak için bir oyuna dokun',
    mode: 'Oyun', duration: 'Süre', difficulty: 'Zorluk', secs: '{n} sn',
    diff_easy: 'Kolay', diff_normal: 'Normal', diff_hard: 'Zor',
    best: 'En iyi {n}', playedToday: 'Bugünkü en iyin {n}',
    mute: 'Sesi kapat', unmute: 'Sesi aç', switchLang: 'Switch to English', nickname: 'Takma ad', editName: 'Takma adını değiştir',

    // oyun
    startHint: 'Bir düşmanın üstündeki kelimeyi yaz. Süre ilk harfinle başlar.',
    startHintWaves: 'Bir düşmanın üstündeki kelimeyi yaz. Terasa ulaşırsa can gider.',
    startHintZen: 'Hedeflerin üstündeki kelimeleri yaz. Bitirmek için Esc.',
    touchKeyboard: 'Klavyeyi aç',
    score: 'Puan', wpm: 'Kelime/dk', acc: 'Doğruluk', combo: 'Kombo',
    wave: 'Dalga {n}', waveClear: 'Dalga {n} temiz', bossIn: 'Tepegöz geliyor', boss: 'Tepegöz',
    newRecord: 'Yeni rekor', nextTier: '{n} kelime sonra x{m}', comboMax: 'En yüksek kombo',
    rain: 'Ok yağmuru', rainHow: 'Enter', rainTap: 'Dokun',
    lives: '{n} can', enemiesLeft: '{n} düşman kaldı', secondsLeft: '{n} saniye kaldı',
    boonTitle: 'Bir tılsım seç', boonHint: 'Adını yaz ya da tıkla', boonHintTouch: 'Adını yaz ya da dokun', boonLevel: 'Seviye {n}',
    pause: 'Duraklat', paused: 'Mola', pausedHint: 'Oyun seni bekliyor.',
    p_resume: 'Devam', p_restart: 'Yeniden', p_quit: 'Menü', p_finish: 'Bitir',
    sunset: 'Güneş battı', fallen: 'Teras düştü', finished: 'Tur bitti',

    b_nar: 'Nar', b_nar_d: 'Her {n}. düşman patlayarak ölür.',
    b_ayaz: 'Ayaz', b_ayaz_d: 'Vurduğun yerin çevresi %{n} yavaşlar.',
    b_cift: 'Çift', b_cift_d: 'Her {n}. kelimede ikinci bir ok çıkar.',
    b_karayel: 'Karayel', b_karayel_d: 'Okun, çevredeki düşmanları geri savurur.',
    b_kalkan: 'Kalkan', b_kalkan_d: 'Bir can kazanırsın.',
    b_kartal: 'Kartal', b_kartal_d: 'Ok yağmuru %{n} hızlı dolar.',
    b_demren: 'Demren', b_demren_d: 'Hatasız kelime +{n} hasar verir.',
    b_usta: 'Usta', b_usta_d: 'Kombon x{n} altına düşmez.',
    b_kum: 'Kum', b_kum_d: 'Bütün düşmanlar %{n} yavaşlar.',
    b_bereket: 'Bereket', b_bereket_d: 'Kazandığın puan %{n} artar.',

    // sonuç
    unranked: 'Bu tur sıralamaya girmez.', toBest: 'Rekoruna {n} puan kaldı.', beatBy: 'Eski rekorunu {n} puan geçtin.', firstRecord: 'Bu tahtadaki ilk kaydın.',
    kills: 'Düşman', targets: 'Hedef', bestCombo: 'En uzun seri', waveReached: 'Dalga', words: 'Kelime', time: 'Süre',
    chartTitle: 'Saniye saniye hızın', chartAvg: 'ortalama {n}', chartAvg10: 'son 10 ortalaması {n}', chartErr: 'hata', chartErrs: '{n} hata', notEnough: 'Grafik için tur çok kısa sürdü.',
    keysTitle: 'Tuşların', keysHint: 'Koyu tuşlarda daha çok yanıldın.', keysClean: 'Hiçbir tuşta yanılmadın.', keyRow: '{k}: {n} doğru, {m} yanlış (%{p})', keyMs: 'ortalama {n} ms', keyMisses: 'yanlış sayısı',
    missedTitle: 'Takıldığın kelimeler', asTable: 'Tabloyu göster', asChart: 'Grafiği göster', second: 'Saniye', key: 'Tuş', hits: 'Doğru', errRate: 'Hata oranı',
    again: 'Tekrar', toMenu: 'Menü', share: 'Paylaş', copied: 'Sonucun panoya kopyalandı', copyFailed: 'Kopyalanamadı',
    shareText: 'Word Archer, {mode}: {score} puan, {wpm} kelime/dk, %{acc} doğruluk.',
    online_sending: 'Skorun gönderiliyor', online_sent: 'Skorun sıralamaya girdi', online_error: 'Skor gönderilemedi. Kaydın bu cihazda duruyor.',
    achUnlocked: 'Yeni nişan', achUnlockedMany: 'Yeni nişanlar', charms: 'Tılsımların',

    // sıralama
    source: 'Kaynak', global: 'Herkes', myRecords: 'Benim kayıtlarım', period: 'Dönem', allTime: 'Tüm zamanlar', thisWeek: 'Bu hafta',
    player: 'Oyuncu', date: 'Tarih', loadingBoard: 'Sıralama geliyor', loadFailed: 'Sıralama alınamadı. Bağlantını denetle.',
    noLocal: 'Bu tahtada kaydın yok. Bir tur oyna, ilk satır senin olsun.', noGlobal: 'Henüz kimse yok. İlk sen ol.', localOnly: 'Kayıtlar yalnız bu cihazda durur.',

    // profil
    games: 'Tur', timePlayed: 'Oynama', wordsTyped: 'Doğru kelime', bestWpm: 'En iyi hız', avgWpm: 'Son 10 tur hızı', avgAcc: 'Son 10 tur doğruluğu', totalKills: 'Vuruş',
    trend: 'Son turlarda hızın', playMore: 'Birkaç tur oyna, gidişatın burada görünsün.', medals: 'Nişanlar', hShort: 'sa', mShort: 'dk', noGames: 'Henüz oynamadın.',

    // ayarlar
    s_sound: 'Ses', s_screen: 'Görüntü', s_typing: 'Yazı', s_data: 'Kayıtlar',
    sfxVol: 'Efektler', musicVol: 'Müzik', muteAll: 'Bütün sesleri kapat', quality: 'Kalite', q_auto: 'Otomatik', q_high: 'Yüksek', q_medium: 'Orta', q_low: 'Düşük',
    shake: 'Kamera sarsıntısı', reduceMotion: 'Hareketi azalt', reduceMotionHint: 'Kamera yerinde durur, geçişler kısalır.', fromOs: 'Sistem ayarın açık',
    bigLabels: 'Büyük levhalar', liveWpm: 'Oyunda hızımı göster', loose: 'Türkçe karakter esnekliği', looseHint: 'ş yerine s, ı yerine i yazabilirsin.',
    language: 'Dil', reset: 'Bütün kayıtlarımı sil', resetAsk: 'Rekorların, nişanların ve geçmişin silinecek. Geri alınamaz.', resetYes: 'Evet, sil', resetDone: 'Kayıtların silindi',
    nameHint: '2–16 harf. Sıralamada bu ad görünür.', nameBad: 'En az 2 harf ya da rakam yaz.',

    // yardım
    helpWord: 'kemankeş', backspace: 'Sil',
    help1: 'Yaz', help1d: 'Düşmanın üstündeki kelimeyi yaz. Boşluğa gerek yok: son harfle ok fırlar.',
    help2: 'Seri yap', help2d: '5, 15 ve 30 kelimede kombon x2, x3, x4 olur. Oklar daha sert vurur, puan katlanır.',
    help3: 'Yanılma', help3d: 'Yanlış harf yazılmaz ama levhayı çatlatır. Aynı kelimede ikinci hata komboyu bir kademe düşürür.',
    help4: 'Yağdır', help4d: 'Doğru harfler sadağı doldurur. Dolunca Enter ile en yakın düşmanların üstüne ok yağar.',
    keys_esc: 'duraklat', keys_back: 'kelimeyi bırak', keys_arrows: 'menüde gez',
    foes: 'Kim kimdir?',
    f_koncolos: 'Karakoncolos', f_koncolos_d: 'Kış gecelerinin yaramazı. Tek ok yeter.',
    f_cin: 'Cin', f_cin_d: 'Hızlıdır, kısa kelime taşır.',
    f_hortlak: 'Hortlak', f_hortlak_d: 'İki can. İlk okta yeni bir kelime alır.',
    f_gulyabani: 'Gulyabani', f_gulyabani_d: 'Ağır ama dayanıklı. Dört can.',
    f_tepegoz: 'Tepegöz', f_tepegoz_d: 'Dede Korkut\'un tek gözlü devi. Uzun kelimeler, çok can.',

    ach_first_blood: 'İlk ok', ach_first_blood_desc: 'Bir düşman vur',
    ach_combo_10: 'Isındın', ach_combo_10_desc: '10 kelimelik seri yap',
    ach_combo_25: 'Durdurulamaz', ach_combo_25_desc: '25 kelimelik seri yap',
    ach_combo_50: 'Destan', ach_combo_50_desc: '50 kelimelik seri yap',
    ach_wpm_40: 'Çevik el', ach_wpm_40_desc: 'Bir turu 40 kelime/dk ile bitir',
    ach_wpm_60: 'Rüzgâr', ach_wpm_60_desc: 'Bir turu 60 kelime/dk ile bitir',
    ach_wpm_80: 'Yıldırım', ach_wpm_80_desc: 'Bir turu 80 kelime/dk ile bitir',
    ach_wpm_100: 'Menzil sahibi', ach_wpm_100_desc: 'Bir turu 100 kelime/dk ile bitir',
    ach_perfect: 'Kusursuz', ach_perfect_desc: '20+ kelimeyi hatasız yaz',
    ach_survivor: 'Kale gibi', ach_survivor_desc: 'Dalgalar\'da 10. dalgaya ulaş',
    ach_giant: 'Basat', ach_giant_desc: 'Tepegöz\'ü devir',
    ach_storm: 'Bulut kararttı', ach_storm_desc: 'Tek yağmurda 5 düşman düşür',
    ach_daily: 'Günün okçusu', ach_daily_desc: 'Bir günlük turu tamamla',
    ach_veteran: 'Kemankeş', ach_veteran_desc: '25 tur oyna',
    ach_slayer: 'Vadi bekçisi', ach_slayer_desc: 'Toplam 500 düşman vur',
  },

  en: {
    titleSuffix: 'The archery game you play by typing',
    tag1: 'Every letter draws the bow.', tag2: 'The last one lets go.',
    madeBy: 'Made by Asil Türkmen',
    loading: 'Setting up the valley', loadError: 'The scene could not load. Check your connection and try again.', retry: 'Try again',
    noWebgl: 'Your browser could not open the 3D scene.', noWebglHint: 'Turn on hardware acceleration, or try a current Chrome, Edge, Firefox or Safari.',
    back: 'Back', close: 'Close', cancel: 'Cancel', done: 'Done',

    mode_classic: 'Classic', mode_classic_desc: 'Hit all you can before the sun sets.',
    mode_survival: 'Waves', mode_survival_desc: 'Three lives. A charm after every wave.',
    mode_daily: 'Daily', mode_daily_desc: 'Same words for everyone today, 60 seconds.',
    mode_zen: 'Practice', mode_zen_desc: 'No clock, no enemies. Just targets.',
    go_board: 'Board', go_stats: 'Stats', go_settings: 'Options', go_help: 'Help',
    menuHint: 'Type a name to start, or click it', menuHintTouch: 'Tap a game to start',
    mode: 'Game', duration: 'Time', difficulty: 'Difficulty', secs: '{n}s',
    diff_easy: 'Easy', diff_normal: 'Normal', diff_hard: 'Hard',
    best: 'Best {n}', playedToday: 'Your best today {n}',
    mute: 'Mute', unmute: 'Unmute', switchLang: 'Türkçeye geç', nickname: 'Nickname', editName: 'Change your nickname',

    startHint: 'Type the word above an enemy. The clock starts with your first letter.',
    startHintWaves: 'Type the word above an enemy. If one reaches the terrace, you lose a life.',
    startHintZen: 'Type the words above the targets. Press Esc to finish.',
    touchKeyboard: 'Open keyboard',
    score: 'Score', wpm: 'WPM', acc: 'Accuracy', combo: 'Combo',
    wave: 'Wave {n}', waveClear: 'Wave {n} cleared', bossIn: 'Here comes Tepegöz', boss: 'Tepegöz',
    newRecord: 'New record', nextTier: 'x{m} in {n} words', comboMax: 'Highest combo',
    rain: 'Arrow rain', rainHow: 'Enter', rainTap: 'Tap',
    lives: '{n} lives', enemiesLeft: '{n} enemies left', secondsLeft: '{n} seconds left',
    boonTitle: 'Choose a charm', boonHint: 'Type its name, or click it', boonHintTouch: 'Type its name, or tap it', boonLevel: 'Level {n}',
    pause: 'Pause', paused: 'Paused', pausedHint: 'The valley is waiting for you.',
    p_resume: 'Continue', p_restart: 'Restart', p_quit: 'Menu', p_finish: 'Finish',
    sunset: 'The sun has set', fallen: 'The terrace fell', finished: 'Round over',

    b_nar: 'Ember', b_nar_d: 'One enemy in {n} dies in a blast.',
    b_ayaz: 'Frost', b_ayaz_d: 'Enemies near your hit slow by {n}%.',
    b_cift: 'Twin', b_cift_d: 'One word in {n} fires a second arrow.',
    b_karayel: 'Gale', b_karayel_d: 'Your arrows push nearby enemies back.',
    b_kalkan: 'Ward', b_kalkan_d: 'You gain one life.',
    b_kartal: 'Hawk', b_kartal_d: 'Arrow rain charges {n}% faster.',
    b_demren: 'Barb', b_demren_d: 'Flawless words deal +{n} damage.',
    b_usta: 'Master', b_usta_d: 'Your combo never drops below x{n}.',
    b_kum: 'Sand', b_kum_d: 'All enemies are {n}% slower.',
    b_bereket: 'Plenty', b_bereket_d: 'You score {n}% more points.',

    unranked: 'This round is not ranked.', toBest: '{n} points short of your best.', beatBy: 'You beat your old best by {n} points.', firstRecord: 'Your first score on this board.',
    kills: 'Enemies', targets: 'Targets', bestCombo: 'Longest streak', waveReached: 'Wave', words: 'Words', time: 'Time',
    chartTitle: 'Your speed, second by second', chartAvg: 'average {n}', chartAvg10: 'last 10 average {n}', chartErr: 'mistake', chartErrs: '{n} mistakes', notEnough: 'The round was too short for a chart.',
    keysTitle: 'Your keys', keysHint: 'You missed the darker keys more often.', keysClean: 'You did not miss a single key.', keyRow: '{k}: {n} right, {m} wrong ({p}%)', keyMs: '{n} ms on average', keyMisses: 'times missed',
    missedTitle: 'Words that tripped you', asTable: 'Show table', asChart: 'Show chart', second: 'Second', key: 'Key', hits: 'Right', errRate: 'Error rate',
    again: 'Again', toMenu: 'Menu', share: 'Share', copied: 'Your result is on the clipboard', copyFailed: 'Could not copy',
    shareText: 'Word Archer, {mode}: {score} points, {wpm} WPM, {acc}% accuracy.',
    online_sending: 'Sending your score', online_sent: 'Your score is on the board', online_error: 'Could not send your score. It is saved on this device.',
    achUnlocked: 'New badge', achUnlockedMany: 'New badges', charms: 'Your charms',

    source: 'Source', global: 'Everyone', myRecords: 'My records', period: 'Period', allTime: 'All time', thisWeek: 'This week',
    player: 'Player', date: 'Date', loadingBoard: 'Fetching the board', loadFailed: 'Could not fetch the board. Check your connection.',
    noLocal: 'No record on this board yet. Play a round and the first row is yours.', noGlobal: 'Nobody here yet. Be the first.', localOnly: 'Records are kept on this device only.',

    games: 'Rounds', timePlayed: 'Played', wordsTyped: 'Correct words', bestWpm: 'Best speed', avgWpm: 'Speed, last 10', avgAcc: 'Accuracy, last 10', totalKills: 'Hits',
    trend: 'Your speed in recent rounds', playMore: 'Play a few rounds to see your trend here.', medals: 'Badges', hShort: 'h', mShort: 'min', noGames: 'You have not played yet.',

    s_sound: 'Sound', s_screen: 'Display', s_typing: 'Typing', s_data: 'Records',
    sfxVol: 'Effects', musicVol: 'Music', muteAll: 'Mute everything', quality: 'Quality', q_auto: 'Automatic', q_high: 'High', q_medium: 'Medium', q_low: 'Low',
    shake: 'Camera shake', reduceMotion: 'Reduce motion', reduceMotionHint: 'The camera stays still and transitions are shorter.', fromOs: 'On in your system settings',
    bigLabels: 'Large plaques', liveWpm: 'Show my speed while playing', loose: 'Relaxed Turkish letters', looseHint: 'Type s for ş and i for ı.',
    language: 'Language', reset: 'Delete all my records', resetAsk: 'Your records, badges and history will be deleted. This cannot be undone.', resetYes: 'Yes, delete', resetDone: 'Your records were deleted',
    nameHint: '2–16 characters. This name appears on the board.', nameBad: 'Use at least 2 letters or digits.',

    helpWord: 'bowstring', backspace: 'Backspace',
    help1: 'Type', help1d: 'Type the word above an enemy. No space needed: the last letter fires.',
    help2: 'Chain', help2d: 'At 5, 15 and 30 words your combo becomes x2, x3, x4. Arrows hit harder and points multiply.',
    help3: 'Stay clean', help3d: 'A wrong letter is not typed, but it cracks the plaque. A second slip on the same word drops your combo one step.',
    help4: 'Let it rain', help4d: 'Correct letters fill your quiver. When it is full, Enter rains arrows on the nearest enemies.',
    keys_esc: 'pause', keys_back: 'drop the word', keys_arrows: 'move in menus',
    foes: 'Who is who?',
    f_koncolos: 'Karakoncolos', f_koncolos_d: 'A mischief-maker of winter nights. One arrow is enough.',
    f_cin: 'Jinn', f_cin_d: 'Fast, and carries short words.',
    f_hortlak: 'Hortlak', f_hortlak_d: 'A revenant with two lives. The first arrow gives it a new word.',
    f_gulyabani: 'Gulyabani', f_gulyabani_d: 'Slow but tough. Four lives.',
    f_tepegoz: 'Tepegöz', f_tepegoz_d: 'The one-eyed giant of Dede Korkut. Long words, many lives.',

    ach_first_blood: 'First arrow', ach_first_blood_desc: 'Hit an enemy',
    ach_combo_10: 'Warmed up', ach_combo_10_desc: 'Reach a 10-word streak',
    ach_combo_25: 'Unstoppable', ach_combo_25_desc: 'Reach a 25-word streak',
    ach_combo_50: 'Epic', ach_combo_50_desc: 'Reach a 50-word streak',
    ach_wpm_40: 'Swift hands', ach_wpm_40_desc: 'Finish a round at 40 WPM',
    ach_wpm_60: 'Wind', ach_wpm_60_desc: 'Finish a round at 60 WPM',
    ach_wpm_80: 'Lightning', ach_wpm_80_desc: 'Finish a round at 80 WPM',
    ach_wpm_100: 'Range master', ach_wpm_100_desc: 'Finish a round at 100 WPM',
    ach_perfect: 'Spotless', ach_perfect_desc: 'Type 20+ words without a slip',
    ach_survivor: 'Fortress', ach_survivor_desc: 'Reach wave 10 in Waves',
    ach_giant: 'Basat', ach_giant_desc: 'Bring down Tepegöz',
    ach_storm: 'Darkened sky', ach_storm_desc: 'Drop 5 enemies with one arrow rain',
    ach_daily: 'Archer of the day', ach_daily_desc: 'Finish a daily round',
    ach_veteran: 'Bowmaster', ach_veteran_desc: 'Play 25 rounds',
    ach_slayer: 'Valley keeper', ach_slayer_desc: 'Hit 500 enemies in total',
  },
}

// İngilizcede tekil biçimler: n === 1 iken "anahtar_1" kullanılır
export const ONE = {
  enemiesLeft: '1 enemy left', nextTier: 'x{m} in 1 word', secondsLeft: '1 second left', lives: '1 life', chartErrs: '1 mistake', toBest: '1 point short of your best.', beatBy: 'You beat your old best by 1 point.',
}

export const LANGS = [['tr', 'Türkçe'], ['en', 'English']]

export function makeT(lang) {
  const table = STR[lang] || STR.en
  const t = (key, vars) => {
    const s = (table === STR.en && vars && String(vars.n) === '1' && ONE[key]) || (table[key] ?? STR.en[key] ?? key)
    return vars ? s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? '')) : s
  }
  t.lang = lang
  return t
}
