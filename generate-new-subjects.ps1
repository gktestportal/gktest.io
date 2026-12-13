$root = $PSScriptRoot
$subjectsDir = Join-Path $root "subjects"

$newSubjects = @(
  @{
    Slug = "english-language-literature"
    Title = "English Language & Literature"
    Icon = "fa-language"
    Intro = "Comprehensive English Grammar, Vocabulary, Reading Comprehension, Literary Devices, and English & Indian Writing in English for UPSC, SSC, Banking, and Teaching Exams."
    BadgeExams = @("SSC CGL / CHSL", "IBPS / SBI PO", "UPSC CSAT", "CTET / OTET", "CDS / NDA")
    PrevSlug = "important-days"
    PrevTitle = "Important Days"
    NextSlug = "hindi-language-literature"
    NextTitle = "Hindi Language & Literature"
    Chapters = @(
      @{ number = 1; title = "Parts of Speech, Subject-Verb Agreement & Sentence Structure"; notes = "Covers Nouns, Pronouns, Adjectives, Adverbs, Prepositions, Conjunctions, and core Subject-Verb Agreement rules (collective nouns, either/or, neither/nor, inverted subjects) frequently tested in SSC & Banking error spotting."; topics = @("Nouns & Cases", "Pronouns & Antecedents", "Subject-Verb Agreement", "Prepositions & Fixed Collocations") },
      @{ number = 2; title = "Tenses, Modals, Active-Passive Voice & Direct-Indirect Narration"; notes = "Complete rules for Simple, Continuous, Perfect, and Perfect Continuous tenses, conditional clauses (Zero, First, Second, Third), Voice transformation across all tenses, and Reported Speech conversions."; topics = @("12 Tense Forms", "Conditional Sentences", "Active & Passive Voice", "Direct & Indirect Speech") },
      @{ number = 3; title = "Vocabulary: Synonyms, Antonyms, Idioms, One-Word Substitution & Cloze Test"; notes = "High-frequency root words (Latin/Greek), phrasal verbs, idioms & phrases, one-word substitutions, and contextual elimination strategies for Cloze Tests and Para-jumbles."; topics = @("Root Words & Prefixes", "Idioms & Phrasal Verbs", "One-Word Substitution", "Cloze Test & Para-Jumbles") },
      @{ number = 4; title = "Reading Comprehension, Precis & Error Spotting"; notes = "Inference, main-idea, tone, and vocabulary-in-context techniques for unseen passages in UPSC CSAT, Banking Mains, and SSC Tier-II."; topics = @("Main Idea & Tone", "Inference Questions", "Sentence Improvement", "Error Detection") },
      @{ number = 5; title = "English Literature: Literary Terms, Forms & Movements"; notes = "Sonnet, Elegy, Ode, Ballad, Epic, Metaphor, Simile, Alliteration, Oxymoron, Irony, Romanticism, Victorian Era, and Modernism."; topics = @("Figures of Speech", "Poetic Forms & Meter", "Elizabethan to Victorian Literature", "Modernist Movements") },
      @{ number = 6; title = "Indian Writing in English & Major Global Authors"; notes = "Works of R.K. Narayan (Malgudi Days), Mulk Raj Anand, Raja Rao, Rabindranath Tagore (Gitanjali), Sarojini Naidu, Anita Desai, William Shakespeare, and William Wordsworth."; topics = @("Indian English Pioneers", "Shakespearean Plays", "Romantic Poets", "Nobel & Booker Laureates") }
    )
    Questions = @(
      @{ id = "q-eng-1"; chapter = "English Literature: Literary Terms, Forms & Movements"; type = "MCQ"; difficulty = "Easy"; exam = "SSC CGL / Teaching"; question = "Identify the figure of speech in the sentence: 'The wind whispered secrets through the tall pines.'"; options = @("Simile", "Metaphor", "Personification", "Oxymoron"); correctIndex = 2; explanation = "Personification attributes human qualities (whispering secrets) to non-human entities (the wind)." },
      @{ id = "q-eng-2"; chapter = "Parts of Speech, Subject-Verb Agreement & Sentence Structure"; type = "Previous Year Question"; difficulty = "Medium"; exam = "SSC CGL"; question = "Choose the grammatically correct sentence:"; options = @("Neither the teacher nor the students was present.", "Neither the teacher nor the students were present.", "Neither the teacher or the students were present.", "Neither the teacher nor the students is present."); correctIndex = 1; explanation = "With 'neither...nor', the verb agrees with the nearer subject ('students', which is plural), so 'were' is correct." },
      @{ id = "q-eng-3"; chapter = "Tenses, Modals, Active-Passive Voice & Direct-Indirect Narration"; type = "Practice Set"; difficulty = "Medium"; exam = "IBPS PO / SSC"; question = "Select the passive voice of: 'The committee will announce the results tomorrow.'"; options = @("The results will announced by the committee tomorrow.", "The results would be announced by the committee tomorrow.", "The results will be announced by the committee tomorrow.", "The results are announced by the committee tomorrow."); correctIndex = 2; explanation = "Future simple active ('will + V1') converts to passive as 'will be + V3'." },
      @{ id = "q-eng-4"; chapter = "Indian Writing in English & Major Global Authors"; type = "Mock Test"; difficulty = "Easy"; exam = "CTET / TGT"; question = "Who wrote the famous collection of short stories 'Malgudi Days'?"; options = @("Mulk Raj Anand", "R.K. Narayan", "Ruskin Bond", "Vikram Seth"); correctIndex = 1; explanation = "R.K. Narayan created the fictional South Indian town of Malgudi and authored 'Malgudi Days' (1943)." }
    )
    Pdfs = @(
      @{ title = "English Grammar Complete Rules & Error Spotting Compendium"; fileType = "PDF Notes"; fileSize = "3.4 MB"; pages = "54 Pages"; url = "#"; description = "Tenses, Subject-Verb Agreement, Voice, Narration, and 200+ high-yield grammar rules." },
      @{ title = "250+ Idioms, Phrasal Verbs & One-Word Substitutions"; fileType = "Revision Sheet"; fileSize = "2.1 MB"; pages = "32 Pages"; url = "#"; description = "Exam-tested vocabulary list for SSC CGL, CHSL, and Banking." },
      @{ title = "English Literature & Literary Devices Quick Guide"; fileType = "PDF Notes"; fileSize = "2.8 MB"; pages = "40 Pages"; url = "#"; description = "Figures of speech, literary periods, and Indian Writing in English." }
    )
    Exams = @(
      @{ tag = "SSC"; exam = "SSC CGL / CHSL / MTS"; focus = "Error spotting, Voice, Narration, Cloze Test, Idioms, and One-Word Substitution." },
      @{ tag = "Banking"; exam = "IBPS PO / SBI PO / Clerk"; focus = "Reading Comprehension, Para-jumbles, Connectors, and Contextual Vocabulary." },
      @{ tag = "Teaching"; exam = "CTET / State TET / TGT / PGT"; focus = "Grammar pedagogy, Prose/Poetry comprehension, and Literary Terms." }
    )
  },
  @{
    Slug = "hindi-language-literature"
    Title = "Hindi Language & Literature"
    Icon = "fa-book-atlas"
    Intro = "Complete Hindi Vyakaran (Varnamala, Sandhi, Samas, Ras, Chhand, Alankar, Muhavare) and Hindi Sahitya Ka Itihas (Adikal to Adhunik Kal) for State PSC, Teaching, SSC GD, and Civil Services."
    BadgeExams = @("UPSC / State PSC", "CTET / UPTET / TGT", "SSC GD", "UPSSSC / BPSC", "OSSSC / Police")
    PrevSlug = "english-language-literature"
    PrevTitle = "English Language & Literature"
    NextSlug = "odia-language-literature"
    NextTitle = "Odia Language & Literature"
    Chapters = @(
      @{ number = 1; title = "हिन्दी वर्णमाला, वर्तनी एवं संधि (Varnamala & Sandhi)"; notes = "स्वर एवं व्यंजन के भेद, उच्चारण स्थान, शुद्ध वर्तनी, तथा स्वर संधि (दीर्घ, गुण, वृद्धि, यण, अयादि), व्यंजन संधि एवं विसर्ग संधि के नियम।"; topics = @("स्वर व व्यंजन वर्गीकरण", "उच्चारण स्थान", "स्वर संधि के भेद", "व्यंजन व विसर्ग संधि") },
      @{ number = 2; title = "समास, उपसर्ग, प्रत्यय एवं शब्द भेद (Samas & Word Formation)"; notes = "अव्ययीभाव, तत्पुरुष, कर्मधारय, द्विगु, द्वंद्व एवं बहुव्रीहि समास; तत्सम-तद्भव, देशज-विदेशज शब्द, उपसर्ग तथा प्रत्यय।"; topics = @("समास के 6 भेद", "तत्सम-तद्भव शब्द", "उपसर्ग व प्रत्यय", "पर्यायवाची व विलोम") },
      @{ number = 3; title = "रस, छंद एवं अलंकार (Ras, Chhand & Alankar)"; notes = "काव्य के रस (शृंगार, वीर, करुण आदि) एवं स्थायी भाव, मात्रिक व वर्णिक छंद (दोहा, चौपाई, सोरठा, रोला), तथा शब्दालंकार व अर्थालंकार।"; topics = @("रस व स्थायी भाव", "दोहा, चौपाई व सोरठा", "अनुप्रास, यमक, श्लेष", "उपमा, रूपक, उत्प्रेक्षा") },
      @{ number = 4; title = "मुहावरे, लोकोक्तियाँ, वाक्य शुद्धि एवं अपठित गद्यांश"; notes = "प्रमुख मुहावरे व लोकोक्तियाँ, लिंग-वचन-कारक अशुद्धि शोधन, वाक्यांश के लिए एक शब्द और गद्यांश बोध।"; topics = @("मुहावरे व लोकोक्तियाँ", "वाक्य अशुद्धि शोधन", "वाक्यांश के लिए एक शब्द", "अपठित गद्यांश") },
      @{ number = 5; title = "हिन्दी साहित्य का इतिहास: आदिकाल, भक्तिकाल एवं रीतिकाल"; notes = "आदिकाल (रासो साहित्य - पृथ्वीराज रासो), भक्तिकाल (निर्गुण: कबीर, जायसी; सगुण: तुलसीदास, सूरदास, मीराबाई) एवं रीतिकाल (बिहारी, केशवदास, घनानंद)।"; topics = @("आदिकाल व रासो काव्य", "संत व सूफी काव्य", "राम व कृष्ण भक्ति शाखा", "रीतिबद्ध व रीतिमुक्त काव्य") },
      @{ number = 6; title = "आधुनिक काल एवं प्रमुख हिन्दी रचनाकार (Modern Hindi Literature)"; notes = "भारतेंदु युग, द्विवेदी युग, छायावाद (प्रसाद, पंत, निराला, महादेवी वर्मा), प्रगतिवाद, प्रयोगवाद, नई कहानी तथा मुंशी प्रेमचंद की रचनाएँ।"; topics = @("भारतेंदु व द्विवेदी युग", "छायावाद के चार स्तंभ", "प्रेमचंद का कथा साहित्य", "प्रमुख पुरस्कार व रचनाएँ") }
    )
    Questions = @(
      @{ id = "q-hin-1"; chapter = "समास, उपसर्ग, प्रत्यय एवं शब्द भेद (Samas & Word Formation)"; type = "MCQ"; difficulty = "Easy"; exam = "State PSC / Teaching"; question = "'नीलकमल' शब्द में कौन-सा समास है?"; options = @("तत्पुरुष समास", "कर्मधारय समास", "द्वंद्व समास", "अव्ययीभाव समास"); correctIndex = 1; explanation = "'नीला है जो कमल' — विशेषण-विशेष्य संबंध होने के कारण यहाँ कर्मधारय समास है।" },
      @{ id = "q-hin-2"; chapter = "हिन्दी वर्णमाला, वर्तनी एवं संधि (Varnamala & Sandhi)"; type = "Previous Year Question"; difficulty = "Medium"; exam = "UPPSC / TET"; question = "'पावन' शब्द का सही संधि-विच्छेद क्या है?"; options = @("पा + वन", "पौ + अन", "पो + अन", "पा + अन"); correctIndex = 1; explanation = "'पौ + अन = पावन' (अयादि स्वर संधि: औ + अ = आव)।" },
      @{ id = "q-hin-3"; chapter = "आधुनिक काल एवं प्रमुख हिन्दी रचनाकार (Modern Hindi Literature)"; type = "Practice Set"; difficulty = "Easy"; exam = "TGT / PGT / SSC"; question = "'कामायनी' महाकाव्य के रचयिता कौन हैं?"; options = @("सूर्यकांत त्रिपाठी निराला", "सुमित्रानंदन पंत", "जयशंकर प्रसाद", "महादेवी वर्मा"); correctIndex = 2; explanation = "छायावादी कवि जयशंकर प्रसाद ने 1936 में 'कामायनी' महाकाव्य की रचना की।" },
      @{ id = "q-hin-4"; chapter = "रस, छंद एवं अलंकार (Ras, Chhand & Alankar)"; type = "Mock Test"; difficulty = "Medium"; exam = "State PSC"; question = "'कनक-कनक ते सौ गुनी, मादकता अधिकाय' में कौन-सा अलंकार है?"; options = @("श्लेष", "यमक", "अनुप्रास", "उत्प्रेक्षा"); correctIndex = 1; explanation = "यहाँ 'कनक' शब्द दो बार प्रयुक्त हुआ है और दोनों बार इसके अर्थ भिन्न हैं (सोना और धतूरा), अतः यमक अलंकार है।" }
    )
    Pdfs = @(
      @{ title = "सम्पूर्ण हिन्दी व्याकरण (Sandhi, Samas, Ras, Alankar) Notes"; fileType = "PDF Notes"; fileSize = "3.6 MB"; pages = "58 Pages"; url = "#"; description = "संपूर्ण व्याकरण नियम, उदाहरण एवं अभ्यास प्रश्न।" },
      @{ title = "हिन्दी साहित्य का संक्षिप्त इतिहास एवं प्रमुख रचनाएँ"; fileType = "Revision Guide"; fileSize = "2.7 MB"; pages = "44 Pages"; url = "#"; description = "आदिकाल से आधुनिक काल तक प्रमुख कवि, लेखक एवं पुरस्कार।" },
      @{ title = "500+ तत्सम-तद्भव, मुहावरे एवं विलोम शब्द संग्रह"; fileType = "PDF Bank"; fileSize = "1.9 MB"; pages = "28 Pages"; url = "#"; description = "परीक्षा उपयोगी महत्वपूर्ण शब्द भंडार।" }
    )
    Exams = @(
      @{ tag = "Teaching"; exam = "CTET / UPTET / MPTET / KVS"; focus = "हिन्दी व्याकरण, गद्यांश-पद्यांश बोध एवं भाषा शिक्षण शास्त्र।" },
      @{ tag = "State PSC"; exam = "UPPSC / BPSC / RAS / MPPSC"; focus = "संक्षेपण, पत्र लेखन, शब्द शुद्धि, समास, संधि व साहित्य प्रश्न।" },
      @{ tag = "SSC / Police"; exam = "SSC GD / UP Police / Lekhpal"; focus = "मुहावरे, लोकोक्तियाँ, पर्यायवाची, विलोम व वाक्य शुद्धि।" }
    )
  },
  @{
    Slug = "odia-language-literature"
    Title = "Odia Language & Literature"
    Icon = "fa-feather-pointed"
    Intro = "Complete Odia Byakarana (Sandhi, Samasa, Krudanta, Taddhita, Rudhi, Lokabani, Alankara) and Odia Sahitya from Sarala Das & Panchasakha to Modern Odia Classics for OPSC, OSSC, OSSSC, and OTET/OSSTET."
    BadgeExams = @("OPSC OAS / OJS", "OSSC CGL", "OSSSC RI / ARI", "OTET / OSSTET", "OAVS / LTR")
    PrevSlug = "hindi-language-literature"
    PrevTitle = "Hindi Language & Literature"
    NextSlug = "mathematics-quantitative-aptitude"
    NextTitle = "Mathematics & Quantitative Aptitude"
    Chapters = @(
      @{ number = 1; title = "ଓଡ଼ିଆ ଧ୍ୱନି, ବର୍ଣ୍ଣ, ଶବ୍ଦ ଓ ବନାନ ଶୁଦ୍ଧି (Dhwani, Barna & Spelling)"; notes = "ସ୍ୱର ବର୍ଣ୍ଣ ଓ ବ୍ୟଞ୍ଜନ ବର୍ଣ୍ଣ, ତତ୍ସମ, ତଦ୍ଭବ, ଦେଶଜ ଓ ବୈଦେଶିକ ଶବ୍ଦ ବିଭାଗ ଏବଂ ଶୁଦ୍ଧ ବନାନ ନିୟମ।"; topics = @("ସ୍ୱର ଓ ବ୍ୟଞ୍ଜନ ବର୍ଣ୍ଣ", "ତତ୍ସମ-ତଦ୍ଭବ-ଦେଶଜ", "ଶବ୍ଦ ଗଠନ", "ବନାନ ଶୁଦ୍ଧି") },
      @{ number = 2; title = "ସନ୍ଧି, ସମାସ, କୃଦନ୍ତ ଓ ତଦ୍ଧିତ (Sandhi, Samasa, Krudanta & Taddhita)"; notes = "ସ୍ୱର, ବ୍ୟଞ୍ଜନ ଓ ବିସର୍ଗ ସନ୍ଧି; ତତ୍ପୁରୁଷ, କର୍ମଧାରୟ, ଦ୍ୱିଗୁ, ଦ୍ୱନ୍ଦ୍ୱ, ବହୁବ୍ରୀହି ଓ ଅବ୍ୟୟୀଭାବ ସମାସ; କୃତ୍ ଓ ତଦ୍ଧିତ ପ୍ରତ୍ୟୟ।"; topics = @("ସନ୍ଧି ନିୟମ", "ସମାସ ବିଗ୍ରହ", "କୃଦନ୍ତ ପ୍ରତ୍ୟୟ", "ତଦ୍ଧିତ ପ୍ରତ୍ୟୟ") },
      @{ number = 3; title = "ରୂଢ଼ି, ଲୋକବାଣୀ, ପ୍ରତିଶବ୍ଦ ଓ ବିପରୀତାର୍ଥବୋଧକ ଶବ୍ଦ"; notes = "କ୍ରିୟାହୀନ, କ୍ରିୟାଯୁକ୍ତ ଓ ତୁଳନାତ୍ମକ ରୂଢ଼ି; ଲୋକବାଣୀ; ଏକପଦୀକରଣ; ସମୋଚ୍ଚାରିତ ଶବ୍ଦ ଏବଂ ବିପରୀତ ଶବ୍ଦ।"; topics = @("ରୂଢ଼ି ପ୍ରୟୋଗ", "ଲୋକବାଣୀ", "ଏକପଦୀକରଣ", "ପ୍ରତିଶବ୍ଦ ଓ ବିପରୀତ ଶବ୍ଦ") },
      @{ number = 4; title = "ଛନ୍ଦ ଓ ଅଳଙ୍କାର (Chhanda & Alankara)"; notes = "ଦାଣ୍ଡିବୃତ୍ତ, ଭାଗବତ ବାଣୀ (ଗୁଜ୍ଜରୀ), ନଟବାଣୀ, ବଙ୍ଗଳାଶ୍ରୀ ଛନ୍ଦ ଏବଂ ଅନୁପ୍ରାସ, ଯମକ, ଶ୍ଳେଷ, ଉପମା, ରୂପକ, ଉତ୍ପ୍ରେକ୍ଷା ଅଳଙ୍କାର।"; topics = @("ପ୍ରମୁଖ ଓଡ଼ିଆ ଛନ୍ଦ", "ଶବ୍ଦାଳଙ୍କାର", "ଅର୍ଥାଳଙ୍କାର", "ରସ ଓ ଭାବ") },
      @{ number = 5; title = "ପ୍ରାଚୀନ ଓ ମଧ୍ୟଯୁଗୀୟ ଓଡ଼ିଆ ସାହିତ୍ୟ (Sarala Yuga, Panchasakha & Riti Yuga)"; notes = "ଆଦିକବି ସାରଳା ଦାସ (ମହାଭାରତ, ବିଲଙ୍କା ରାମାୟଣ), ପଞ୍ଚସଖା (ବଳରାମ ଦାସ, ଜଗନ୍ନାଥ ଦାସ, ଅଚ୍ୟୁତାନନ୍ଦ, ଯଶୋବନ୍ତ, ଅନନ୍ତ) ଏବଂ ରୀତିଯୁଗର କବିସମ୍ରାଟ ଉପେନ୍ଦ୍ର ଭଞ୍ଜ, ଅଭିମନ୍ୟୁ ସାମନ୍ତସିଂହାର, କବିସୂର୍ଯ୍ୟ ବଳଦେବ ରଥ।"; topics = @("ସାରଳା ଯୁଗ", "ପଞ୍ଚସଖା ସାହିତ୍ୟ", "ଭଞ୍ଜ ସାହିତ୍ୟ ଓ ରୀତିଯୁଗ", "ଭକ୍ତକବି ମଧୁସୂଦନ ଓ ସାଲବେଗ") },
      @{ number = 6; title = "ଆଧୁନିକ ଓଡ଼ିଆ ସାହିତ୍ୟ ଓ ପ୍ରମୁଖ ସାହିତ୍ୟିକ (Modern Odia Literature)"; notes = "ବ୍ୟାସକବି ଫକୀରମୋହନ ସେନାପତି (ଛ ମାଣ ଆଠ ଗୁଣ୍ଠ, ରେବତୀ), କବିବର ରାଧାନାଥ ରାୟ, ଉତ୍କଳମଣି ଗୋପବନ୍ଧୁ ଦାସ, ଗଙ୍ଗାଧର ମେହେର, ଗୋପୀନାଥ ମହାନ୍ତି, ସଚ୍ଚିଦାନନ୍ଦ ରାଉତରାୟ ଓ ପ୍ରତିଭା ରାୟ।"; topics = @("ଫକୀରମୋହନ ସେନାପତି", "ସତ୍ୟବାଦୀ ଓ ସବୁଜ ଯୁଗ", "ଜ୍ଞାନପୀଠ ଓ କେନ୍ଦ୍ର ସାହିତ୍ୟ ଏକାଡେମୀ", "ଆଧୁନିକ ଉପନ୍ୟାସ ଓ କବିତା") }
    )
    Questions = @(
      @{ id = "q-odia-1"; chapter = "ପ୍ରାଚୀନ ଓ ମଧ୍ୟଯୁଗୀୟ ଓଡ଼ିଆ ସାହିତ୍ୟ (Sarala Yuga, Panchasakha & Riti Yuga)"; type = "MCQ"; difficulty = "Easy"; exam = "OSSC / OPSC / OTET"; question = "ଓଡ଼ିଆ ସାହିତ୍ୟର ଆଦିକବି ଭାବରେ କିଏ ପରିଚିତ?"; options = @("ଜଗନ୍ନାଥ ଦାସ", "ସାରଳା ଦାସ", "ବଳରାମ ଦାସ", "ଉପେନ୍ଦ୍ର ଭଞ୍ଜ"); correctIndex = 1; explanation = "ମହାକବି ସାରଳା ଦାସ ଓଡ଼ିଆ ମହାଭାରତର ରଚୟିତା ତଥା ଓଡ଼ିଆ ସାହିତ୍ୟର ଆଦିକବି ଭାବରେ ପରିଚିତ।" },
      @{ id = "q-odia-2"; chapter = "ଆଧୁନିକ ଓଡ଼ିଆ ସାହିତ୍ୟ ଓ ପ୍ରମୁଖ ସାହିତ୍ୟିକ (Modern Odia Literature)"; type = "Previous Year Question"; difficulty = "Easy"; exam = "OSSSC / OTET"; question = "ଓଡ଼ିଆ ସାହିତ୍ୟର ପ୍ରଥମ କ୍ଷୁଦ୍ରଗଳ୍ପ 'ରେବତୀ'ର ରଚୟିତା କିଏ?"; options = @("ରାଧାନାଥ ରାୟ", "ଗୋପୀନାଥ ମହାନ୍ତି", "ଫକୀରମୋହନ ସେନାପତି", "ମଧୁସୂଦନ ରାଓ"); correctIndex = 2; explanation = "ବ୍ୟାସକବି ଫକୀରମୋହନ ସେନାପତି ୧୮୯୮ ମସିହାରେ ପ୍ରଥମ ଓଡ଼ିଆ କ୍ଷୁଦ୍ରଗଳ୍ପ 'ରେବତୀ' ରଚନା କରିଥିଲେ।" },
      @{ id = "q-odia-3"; chapter = "ସନ୍ଧି, ସମାସ, କୃଦନ୍ତ ଓ ତଦ୍ଧିତ (Sandhi, Samasa, Krudanta & Taddhita)"; type = "Practice Set"; difficulty = "Medium"; exam = "OSSC CGL"; question = "'ଚତୁର୍ଭୁଜ' ଶବ୍ଦଟି କେଉଁ ସମାସ ଅନ୍ତର୍ଭୁକ୍ତ?"; options = @("ଅବ୍ୟୟୀଭାବ", "ବହୁବ୍ରୀହି / ଦ୍ୱିଗୁ", "କର୍ମଧାରୟ", "ନିତ୍ୟ ସମାସ"); correctIndex = 1; explanation = "ଚାରି ଭୁଜ ଯାହାର (ବିଷ୍ଣୁ) ଅର୍ଥରେ ବହୁବ୍ରୀହି ଏବଂ ଚାରି ଭୁଜର ସମାହାର ଅର୍ଥରେ ଦ୍ୱିଗୁ ସମାସ ହୋଇଥାଏ।" },
      @{ id = "q-odia-4"; chapter = "ଆଧୁନିକ ଓଡ଼ିଆ ସାହିତ୍ୟ ଓ ପ୍ରମୁଖ ସାହିତ୍ୟିକ (Modern Odia Literature)"; type = "Mock Test"; difficulty = "Medium"; exam = "OPSC OAS"; question = "ପ୍ରଥମ ଓଡ଼ିଆ ଜ୍ଞାନପୀଠ ପୁରସ୍କାର ବିଜେତା କିଏ?"; options = @("ସଚ୍ଚିଦାନନ୍ଦ ରାଉତରାୟ", "ସୀତାକାନ୍ତ ମହାପାତ୍ର", "ଗୋପୀନାଥ ମହାନ୍ତି", "ପ୍ରତିଭା ରାୟ"); correctIndex = 2; explanation = "ଗୋପୀନାଥ ମହାନ୍ତି ୧୯୭୩ ମସିହାରେ 'ମାଟିମଟାଳ' ଉପନ୍ୟାସ ପାଇଁ ପ୍ରଥମ ଓଡ଼ିଆ ଭାବେ ଜ୍ଞାନପୀଠ ପୁରସ୍କାର ଲାଭ କରିଥିଲେ।" }
    )
    Pdfs = @(
      @{ title = "ସମ୍ପୂର୍ଣ୍ଣ ଓଡ଼ିଆ ବ୍ୟାକରଣ (Sandhi, Samasa, Rudhi, Alankara) PDF"; fileType = "PDF Notes"; fileSize = "3.2 MB"; pages = "52 Pages"; url = "#"; description = "OSSC, OSSSC ଓ OTET ପରୀକ୍ଷା ପାଇଁ ସମ୍ପୂର୍ଣ୍ଣ ଓଡ଼ିଆ ବ୍ୟାକରଣ।" },
      @{ title = "ଓଡ଼ିଆ ସାହିତ୍ୟର ଇତିହାସ — ସାରଳା ଯୁଗରୁ ଆଧୁନିକ ଯୁଗ"; fileType = "Study Guide"; fileSize = "2.9 MB"; pages = "46 Pages"; url = "#"; description = "ପ୍ରମୁଖ କବି, ଲେଖକ, ଗ୍ରନ୍ଥ ଓ ସାହିତ୍ୟ ପୁରସ୍କାର ତାଲିକା।" },
      @{ title = "300+ ଓଡ଼ିଆ ରୂଢ଼ି, ଲୋକବାଣୀ ଓ ଶୁଦ୍ଧ ବନାନ ସଂଗ୍ରହ"; fileType = "Practice Sheet"; fileSize = "1.8 MB"; pages = "24 Pages"; url = "#"; description = "ବିଗତ ପରୀକ୍ଷାର ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ପ୍ରଶ୍ନୋତ୍ତର।" }
    )
    Exams = @(
      @{ tag = "OPSC"; exam = "OPSC OAS / ASO / OJS"; focus = "ଓଡ଼ିଆ ବ୍ୟାକରଣ, ସାରମର୍ମ, ଅନୁବାଦ, ରଚନା ଓ ସାହିତ୍ୟ ଇତିହାସ।" },
      @{ tag = "OSSC / OSSSC"; exam = "OSSC CGL / RI / ARI / Amin / PEO"; focus = "ସନ୍ଧି, ସମାସ, ଶୁଦ୍ଧ ବନାନ, ରୂଢ଼ି, ବିପରୀତ ଶବ୍ଦ ଓ ଗଦ୍ୟାଂଶ।" },
      @{ tag = "Teaching"; exam = "OTET / OSSTET / LTR / OAVS"; focus = "ଓଡ଼ିଆ ଭାଷା ଶିକ୍ଷାଶାସ୍ତ୍ର, ଛନ୍ଦ, ଅଳଙ୍କାର ଓ କବି-ଲେଖକ ପରିଚୟ।" }
    )
  },
  @{
    Slug = "mathematics-quantitative-aptitude"
    Title = "Mathematics & Quantitative Aptitude"
    Icon = "fa-calculator"
    Intro = "Master Number System, Percentage, Profit & Loss, Ratio, Time & Work, Speed-Distance, Simple & Compound Interest, Algebra, Geometry, Trigonometry, Mensuration, and Data Interpretation."
    BadgeExams = @("SSC CGL / CHSL", "RRB NTPC / Group D", "IBPS / SBI PO", "UPSC CSAT", "OSSC / State Exams")
    PrevSlug = "odia-language-literature"
    PrevTitle = "Odia Language & Literature"
    NextSlug = "public-administration"
    NextTitle = "Public Administration"
    Chapters = @(
      @{ number = 1; title = "Number System, HCF-LCM, Simplification & Surds"; notes = "Divisibility rules (2 to 13), Unit digit cyclicity, Remainder theorem, Prime factorization, HCF & LCM applications, BODMAS, and Surds & Indices."; topics = @("Divisibility & Unit Digit", "Remainder Theorem", "HCF & LCM", "Surds & Indices") },
      @{ number = 2; title = "Percentage, Profit & Loss, Discount & SI/CI"; notes = "Fraction-to-percentage table, Successive percentage change, Cost/Selling/Marked price formulas, Simple Interest, and Compound Interest tree/ratio methods."; topics = @("Percentage & Successive Change", "Profit, Loss & Discount", "Simple Interest", "Compound Interest") },
      @{ number = 3; title = "Ratio & Proportion, Partnership, Ages, Average & Mixture"; notes = "Direct & inverse proportions, Partnership profit sharing, Weighted averages, and Rule of Alligation for mixtures."; topics = @("Ratio & Proportion", "Partnership & Ages", "Average", "Mixture & Alligation") },
      @{ number = 4; title = "Time & Work, Pipes & Cisterns, Time Speed & Distance"; notes = "Efficiency method (LCM total work), M1D1H1/W1 = M2D2H2/W2, Relative speed, Trains, Boats & Streams."; topics = @("Time & Work", "Pipes & Cisterns", "Time, Speed & Distance", "Boats, Streams & Trains") },
      @{ number = 5; title = "Algebra, Geometry, Trigonometry & Mensuration (2D/3D)"; notes = "Algebraic identities, Quadratic equations, Triangle congruence & similarity, Circle theorems, Trigonometric identities & Heights/Distances, Area & Volume formulas."; topics = @("Algebraic Identities", "Triangles & Circles", "Trigonometry & Heights", "2D & 3D Mensuration") },
      @{ number = 6; title = "Data Interpretation, Permutation, Combination & Probability"; notes = "Bar graphs, Pie charts, Line graphs, Tabular DI, Factorial counting, nPr/nCr, and basic Probability for Banking & CSAT."; topics = @("Pie & Bar Charts", "Tabular DI", "Permutation & Combination", "Probability") }
    )
    Questions = @(
      @{ id = "q-math-1"; chapter = "Percentage, Profit & Loss, Discount & SI/CI"; type = "Previous Year Question"; difficulty = "Easy"; exam = "SSC CGL / RRB NTPC"; question = "If the price of an article is increased by 25% and then decreased by 20%, what is the net percentage change?"; options = @("5% increase", "5% decrease", "No change (0%)", "2.5% increase"); correctIndex = 2; explanation = "Net change = +25 - 20 + (25 × -20)/100 = 5 - 5 = 0% (no change)." },
      @{ id = "q-math-2"; chapter = "Time & Work, Pipes & Cisterns, Time Speed & Distance"; type = "MCQ"; difficulty = "Easy"; exam = "RRB NTPC / Banking"; question = "A can complete a piece of work in 12 days and B can complete it in 18 days. Working together, in how many days will they finish the work?"; options = @("6.5 days", "7.2 days", "8 days", "9 days"); correctIndex = 1; explanation = "Total work = LCM(12, 18) = 36 units. A's rate = 3, B's rate = 2. Combined rate = 5 units/day. Time = 36 / 5 = 7.2 days." },
      @{ id = "q-math-3"; chapter = "Algebra, Geometry, Trigonometry & Mensuration (2D/3D)"; type = "Practice Set"; difficulty = "Medium"; exam = "SSC CGL"; question = "If x + 1/x = 5, what is the value of x² + 1/x²?"; options = @("25", "23", "27", "21"); correctIndex = 1; explanation = "Squaring both sides: (x + 1/x)² = x² + 1/x² + 2 = 25, hence x² + 1/x² = 23." },
      @{ id = "q-math-4"; chapter = "Number System, HCF-LCM, Simplification & Surds"; type = "Mock Test"; difficulty = "Medium"; exam = "UPSC CSAT / SSC"; question = "What is the unit digit of 7^25?"; options = @("1", "3", "7", "9"); correctIndex = 2; explanation = "Cyclicity of 7 is 4 (7, 9, 3, 1). Since 25 mod 4 = 1, the unit digit of 7^25 is 7^1 = 7." }
    )
    Pdfs = @(
      @{ title = "Quantitative Aptitude All Formulas & Shortcut Tricks Handbook"; fileType = "Formula Sheet"; fileSize = "3.1 MB"; pages = "45 Pages"; url = "#"; description = "Arithmetic, Percentage, SI/CI, Time & Work, and Speed-Distance tricks." },
      @{ title = "Advance Maths: Geometry, Trigonometry & Mensuration Compendium"; fileType = "PDF Notes"; fileSize = "4.2 MB"; pages = "60 Pages"; url = "#"; description = "Complete theorem diagrams and 2D/3D volume & surface area formulas." },
      @{ title = "Data Interpretation (DI) 50 Solved Practice Sets"; fileType = "Practice PDF"; fileSize = "2.5 MB"; pages = "38 Pages"; url = "#"; description = "Pie charts, bar graphs, and caselets for IBPS & SBI PO." }
    )
    Exams = @(
      @{ tag = "SSC"; exam = "SSC CGL / CHSL / CPO"; focus = "Arithmetic + Advance Maths (Algebra, Geometry, Trigonometry, Mensuration)." },
      @{ tag = "Banking"; exam = "IBPS / SBI / RBI"; focus = "Simplification, Number Series, Quadratic Equations, and Data Interpretation." },
      @{ tag = "Railway & CSAT"; exam = "RRB NTPC / UPSC CSAT"; focus = "Number System, Ratio, Percentage, Averages, and Time-Speed-Distance." }
    )
  },
  @{
    Slug = "public-administration"
    Title = "Public Administration"
    Icon = "fa-building-columns"
    Intro = "Complete Public Administration coverage: Administrative Theories, Classical & Behavioural Thinkers, Bureaucracy, Personnel & Financial Administration, Indian Governance, Local Self-Government, and E-Governance."
    BadgeExams = @("UPSC CSE (Optional & GS-II)", "OPSC OAS", "UPPSC / BPSC", "UGC NET", "State Administrative Exams")
    PrevSlug = "mathematics-quantitative-aptitude"
    PrevTitle = "Mathematics & Quantitative Aptitude"
    NextSlug = "law-legal-studies"
    NextTitle = "Law & Legal Studies"
    Chapters = @(
      @{ number = 1; title = "Introduction, Evolution & Scope of Public Administration"; notes = "Meaning, nature (integral vs managerial view), Politics-Administration Dichotomy (Woodrow Wilson), New Public Administration (Minnowbrook I, II, III), New Public Management (NPM), and Good Governance."; topics = @("Wilsonian Dichotomy", "5 Stages of Evolution", "New Public Administration", "New Public Management") },
      @{ number = 2; title = "Classical, Bureaucratic & Behavioural Administrative Thinkers"; notes = "F.W. Taylor (Scientific Management), Henri Fayol (14 Principles), Luther Gulick (POSDCORB), Max Weber (Ideal-Type Bureaucracy), Elton Mayo (Hawthorne Studies), Herbert Simon (Bounded Rationality), and Chester Barnard."; topics = @("Taylor & Fayol", "Weberian Bureaucracy", "Hawthorne Experiments", "Herbert Simon Decision-Making") },
      @{ number = 3; title = "Organizations: Principles, Structure & Accountability"; notes = "Hierarchy, Span of Control, Unity of Command, Delegation, Centralization vs Decentralization, Line and Staff Agencies, Legislative/Executive/Judicial control over administration, Citizen Charters & RTI."; topics = @("Hierarchy & Span of Control", "Line vs Staff", "Delegation & Coordination", "RTI & Citizen Charters") },
      @{ number = 4; title = "Personnel & Financial Administration in India"; notes = "Recruitment (UPSC & State PSCs), Training, Promotion, Morale, Civil Service Neutrality; Budgetary Process, Zero-Based Budgeting (ZBB), Performance Budgeting, CAG, Public Accounts Committee (PAC), and Estimates Committee."; topics = @("UPSC & All-India Services", "Budget Cycle & Principles", "ZBB & Performance Budget", "CAG & Parliamentary Committees") },
      @{ number = 5; title = "Indian Administration: Union, State & District Governance"; notes = "PMO, Cabinet Secretariat, Central Ministries, Governor-Chief Minister relations, Chief Secretary, District Collector role evolution, Law & Order, and Disaster Management (NDMA)."; topics = @("PMO & Cabinet Secretariat", "State Secretariat & CS", "District Collector Role", "Disaster Management") },
      @{ number = 6; title = "Local Governance, Rural-Urban Development & E-Governance"; notes = "73rd & 74th Constitutional Amendments, Panchayati Raj Institutions (PRIs), Urban Local Bodies, Digital India, E-Governance models (G2C, G2B, G2G), and Administrative Reforms Commissions (1st & 2nd ARC)."; topics = @("73rd & 74th Amendments", "PRIs & Municipalities", "E-Governance & Digital India", "2nd ARC Recommendations") }
    )
    Questions = @(
      @{ id = "q-pub-1"; chapter = "Introduction, Evolution & Scope of Public Administration"; type = "Previous Year Question"; difficulty = "Medium"; exam = "UPSC / State PSC"; question = "Who authored the seminal essay 'The Study of Administration' (1887), widely regarded as the founding text of Public Administration?"; options = @("Max Weber", "Woodrow Wilson", "Frederick Taylor", "Luther Gulick"); correctIndex = 1; explanation = "Woodrow Wilson published 'The Study of Administration' in Political Science Quarterly in 1887, advocating the politics-administration dichotomy." },
      @{ id = "q-pub-2"; chapter = "Classical, Bureaucratic & Behavioural Administrative Thinkers"; type = "MCQ"; difficulty = "Easy"; exam = "UGC NET / OPSC"; question = "The acronym 'POSDCORB' summarizing administrative functions was coined by:"; options = @("Henri Fayol", "Luther Gulick", "Max Weber", "Herbert Simon"); correctIndex = 1; explanation = "Luther Gulick coined POSDCORB (Planning, Organizing, Staffing, Directing, Coordinating, Reporting, Budgeting) in 1937." },
      @{ id = "q-pub-3"; chapter = "Classical, Bureaucratic & Behavioural Administrative Thinkers"; type = "Practice Set"; difficulty = "Medium"; exam = "UPSC Optional"; question = "Which concept is most closely associated with Herbert Simon's theory of administrative decision-making?"; options = @("Ideal-Type Bureaucracy", "Bounded Rationality & Satisficing", "Theory X and Theory Y", "Scalar Chain"); correctIndex = 1; explanation = "Herbert Simon argued that administrators operate under 'bounded rationality' and make 'satisficing' rather than purely maximizing decisions." },
      @{ id = "q-pub-4"; chapter = "Personnel & Financial Administration in India"; type = "Mock Test"; difficulty = "Medium"; exam = "UPSC / State PSC"; question = "Which Parliamentary Committee in India consists exclusively of members from the Lok Sabha?"; options = @("Public Accounts Committee", "Estimates Committee", "Committee on Public Undertakings", "Business Advisory Committee"); correctIndex = 1; explanation = "The Estimates Committee has 30 members, all drawn exclusively from the Lok Sabha." }
    )
    Pdfs = @(
      @{ title = "Administrative Thinkers Comparative Chart (Taylor to Waldo)"; fileType = "PDF Notes"; fileSize = "2.6 MB"; pages = "36 Pages"; url = "#"; description = "Side-by-side summary of Classical, Behavioural, and Motivation theorists." },
      @{ title = "Indian Administration & 2nd ARC Key Recommendations Digest"; fileType = "Study Guide"; fileSize = "3.4 MB"; pages = "48 Pages"; url = "#"; description = "Union, State, District governance, PRIs, and Ethics in Governance." },
      @{ title = "Financial Administration, Budget & CAG Quick Notes"; fileType = "PDF Notes"; fileSize = "1.9 MB"; pages = "26 Pages"; url = "#"; description = "Consolidated Fund, Contingency Fund, PAC, and Zero-Based Budgeting." }
    )
    Exams = @(
      @{ tag = "UPSC"; exam = "UPSC CSE (GS-II & Optional)"; focus = "Administrative Thinkers, Governance, Accountability, 2nd ARC, and Comparative Public Admin." },
      @{ tag = "State PSC"; exam = "OPSC OAS / UPPSC / BPSC"; focus = "Indian Administration, District Collector, PRIs, and Financial Administration." },
      @{ tag = "Academic"; exam = "UGC NET Public Administration"; focus = "Theory evolution, Research methodology, Public Policy, and Organizational Behaviour." }
    )
  },
  @{
    Slug = "law-legal-studies"
    Title = "Law & Legal Studies"
    Icon = "fa-gavel"
    Intro = "Comprehensive Law & Legal Studies coverage: Jurisprudence, Constitutional Law, Bharatiya Nyaya Sanhita (BNS), BNSS, BSA, Contract Act, Torts, Administrative Law, and International & Human Rights Law."
    BadgeExams = @("OPSC OJS / Judicial Services", "CLAT / AILET", "UPSC Law Optional", "SEBI / IBPS Law Officer", "UGC NET Law")
    PrevSlug = "public-administration"
    PrevTitle = "Public Administration"
    NextSlug = "indian-geography"
    NextTitle = "Indian Geography"
    Chapters = @(
      @{ number = 1; title = "Jurisprudence, Sources of Law & Legal Maxims"; notes = "Schools of Jurisprudence (Analytical/Austin, Historical/Savigny, Sociological/Roscoe Pound, Natural Law), Sources of Law (Legislation, Precedent, Custom), Ratio Decidendi, Obiter Dicta, and essential Latin Legal Maxims."; topics = @("Schools of Jurisprudence", "Sources of Law", "Precedent & Stare Decisis", "Important Legal Maxims") },
      @{ number = 2; title = "Constitutional Law & Judicial Review in India"; notes = "Basic Structure Doctrine (Kesavananda Bharati), Fundamental Rights (Art 12-35), Writ Jurisdiction (Art 32 & 226), Independence of Judiciary, Collegium System, Federalism, and Emergency Powers."; topics = @("Basic Structure Doctrine", "Fundamental Rights & Writs", "Supreme Court & High Courts", "Centre-State Legislative Relations") },
      @{ number = 3; title = "Criminal Law: Bharatiya Nyaya Sanhita (BNS), BNSS & BSA"; notes = "Overview of India's reformed criminal justice statutes replacing IPC, CrPC, and Evidence Act: Mens Rea & Actus Reus, General Exceptions, Offences against Body & Property, FIR, Bail, and Admissibility of Electronic Evidence."; topics = @("Elements of Crime", "BNS 2023 Key Reforms", "BNSS Procedure & Bail", "BSA Electronic Evidence") },
      @{ number = 4; title = "Law of Contracts & Law of Torts"; notes = "Indian Contract Act 1872 (Offer, Acceptance, Consideration, Free Consent, Void vs Voidable Agreements, Breach & Damages), and Law of Torts (Negligence, Strict & Absolute Liability, Defamation, Vicarious Liability)."; topics = @("Essentials of Valid Contract", "Void Agreements & Breach", "Negligence & Vicarious Liability", "Strict vs Absolute Liability") },
      @{ number = 5; title = "Administrative Law & Principles of Natural Justice"; notes = "Rule of Law (A.V. Dicey), Separation of Powers, Delegated Legislation, Audi Alteram Partem, Nemo Judex in Causa Sua, Lokpal & Lokayuktas, and Tribunals."; topics = @("Rule of Law", "Delegated Legislation", "Natural Justice Principles", "Lokpal & Tribunals") },
      @{ number = 6; title = "International Law, Human Rights, IPR & Cyber Law"; notes = "Sources of Public International Law, UN Charter, ICJ, Treaties & Extradition, UDHR, NHRC, Patents/Copyrights/Trademarks, and Information Technology Act 2000."; topics = @("UN & ICJ", "Human Rights & NHRC", "Intellectual Property Rights", "IT Act & Cyber Offences") }
    )
    Questions = @(
      @{ id = "q-law-1"; chapter = "Administrative Law & Principles of Natural Justice"; type = "MCQ"; difficulty = "Medium"; exam = "UPSC / CLAT / Judiciary"; question = "Which legal maxim means 'no one can be a judge in his own cause'?"; options = @("Audi alteram partem", "Nemo judex in causa sua", "Ignorantia juris non excusat", "Ubi jus ibi remedium"); correctIndex = 1; explanation = "Nemo judex in causa sua is the rule against bias, one of the two foundational pillars of Natural Justice." },
      @{ id = "q-law-2"; chapter = "Constitutional Law & Judicial Review in India"; type = "Previous Year Question"; difficulty = "Easy"; exam = "CLAT / OJS / UPSC"; question = "In which landmark judgment did the Supreme Court of India propound the 'Basic Structure Doctrine'?"; options = @("Golaknath v. State of Punjab", "Kesavananda Bharati v. State of Kerala", "Maneka Gandhi v. Union of India", "Minerva Mills v. Union of India"); correctIndex = 1; explanation = "In Kesavananda Bharati (1973), a 13-judge Constitution Bench held that Parliament cannot alter the basic structure of the Constitution." },
      @{ id = "q-law-3"; chapter = "Law of Contracts & Law of Torts"; type = "Practice Set"; difficulty = "Medium"; exam = "CLAT / Law Officer"; question = "The rule of 'Absolute Liability' in India was laid down by the Supreme Court in which case?"; options = @("Rylands v. Fletcher", "M.C. Mehta v. Union of India (Oleum Gas Leak)", "Donoghue v. Stevenson", "Carlill v. Carbolic Smoke Ball Co."); correctIndex = 1; explanation = "In M.C. Mehta v. Union of India (1987), the Supreme Court established Absolute Liability with no exceptions for enterprises engaged in hazardous activities." },
      @{ id = "q-law-4"; chapter = "Law of Contracts & Law of Torts"; type = "Mock Test"; difficulty = "Easy"; exam = "CLAT / Judicial Services"; question = "Under the Indian Contract Act, 1872, an agreement made with a minor is:"; options = @("Valid", "Voidable at the minor's option", "Void ab initio", "Illegal"); correctIndex = 2; explanation = "As held in Mohori Bibee v. Dharmodas Ghose (1903), a minor's agreement is void ab initio (void from the very beginning)." }
    )
    Pdfs = @(
      @{ title = "50 Landmark Supreme Court Judgments & Constitutional Law Notes"; fileType = "PDF Notes"; fileSize = "3.5 MB"; pages = "50 Pages"; url = "#"; description = "Kesavananda Bharati, Maneka Gandhi, Vishaka, Puttaswamy, and Navtej Johar summaries." },
      @{ title = "Important Latin Legal Maxims & Jurisprudence Handbook"; fileType = "Revision Sheet"; fileSize = "1.7 MB"; pages = "22 Pages"; url = "#"; description = "Essential maxims and jurisprudential thinkers for CLAT & Judiciary." },
      @{ title = "BNS, BNSS & BSA 2023 Criminal Law Comparative Guide"; fileType = "PDF Guide"; fileSize = "3.0 MB"; pages = "42 Pages"; url = "#"; description = "Key section mapping from IPC/CrPC/IEA to the new criminal laws." }
    )
    Exams = @(
      @{ tag = "Judiciary"; exam = "State Judicial Services (OJS / UP-PCS J)"; focus = "Constitutional Law, BNS/BNSS/BSA, Contract Act, Torts, and Procedure." },
      @{ tag = "Law Entrance"; exam = "CLAT / AILET / CUET LLB"; focus = "Legal Reasoning, Constitutional Principles, Torts, Contracts, and Landmark Cases." },
      @{ tag = "Specialist Officer"; exam = "IBPS SO Law / SEBI Grade A Legal"; focus = "Jurisprudence, Administrative Law, Contract Law, and Constitutional Remedies." }
    )
  }
)

foreach ($s in $newSubjects) {
  $outPath = Join-Path $subjectsDir "$($s.Slug).html"
  $badgeHtml = ($s.BadgeExams | ForEach-Object { "<span class=`"exam-badge-pill`"><i class=`"fas fa-check-circle`"></i> $_</span>" }) -join "`n          "
  $configJson = @{
    subjectName = $s.Title
    slug = $s.Slug
    chapters = $s.Chapters
    questions = $s.Questions
    pdfs = $s.Pdfs
    exams = $s.Exams
  } | ConvertTo-Json -Depth 10

  $html = @"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>$($s.Title) | GKTest Academy</title>
  <meta name="description" content="$($s.Intro)" />
  <meta name="author" content="GKTest Academy" />
  <link rel="canonical" href="https://gktest.io/subjects/$($s.Slug).html" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <meta name="theme-color" content="#0f2744" />

  <!-- Open Graph / Facebook -->
  <meta property="og:type" content="article" />
  <meta property="og:url" content="https://gktest.io/subjects/$($s.Slug).html" />
  <meta property="og:title" content="$($s.Title) | GKTest Academy" />
  <meta property="og:description" content="$($s.Intro)" />
  <meta property="og:image" content="https://gktest.io/assets/banner.png" />
  <meta property="og:site_name" content="GKTest Academy" />

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="$($s.Title) | GKTest Academy" />
  <meta name="twitter:description" content="$($s.Intro)" />
  <meta name="twitter:image" content="https://gktest.io/assets/banner.png" />

  <link rel="icon" type="image/svg+xml" href="../assets/favicon.svg" />
  <link rel="icon" type="image/png" href="../assets/favicon.png" />
  <link rel="apple-touch-icon" href="../assets/logo.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" />
  <link rel="stylesheet" href="../styles.css" />
  <link rel="stylesheet" href="../search.css" />
  <link rel="stylesheet" href="subject-portal.css" />
</head>
<body>
  <!-- Top Announcement Bar -->
  <div class="top-announcement-bar">
    <div class="container announcement-content">
      <div class="announcement-left">
        <span class="badge-new">NEW</span>
        <span class="announcement-text"><i class="fas fa-bullhorn"></i> Prepare Smart. Learn More. Succeed. — Chapter-wise Notes &amp; MCQs Live!</span>
      </div>
      <div class="announcement-right">
        <a href="../student/index.html" class="announcement-link"><i class="fas fa-user-graduate"></i> GKTest Student Portal</a>
        <span class="divider-dot">•</span>
        <a href="../mcqs/index.html?category=$($s.Slug)" class="announcement-link"><i class="fas fa-play"></i> Practice MCQs</a>
      </div>
    </div>
  </div>

  <!-- Header -->
  <header class="site-header" id="siteHeader">
    <div class="container header-container">
      <a href="../index.html" class="brand-logo-wrap" aria-label="GKTest Academy Home">
        <img src="../assets/logo.png" alt="GKTest Academy Logo" class="brand-logo-img" onerror="this.style.display='none'; this.nextElementSibling.classList.add('logo-fallback-visible');" />
        <div class="brand-logo-fallback"><i class="fas fa-graduation-cap"></i></div>
        <div class="brand-text-block">
          <span class="brand-title">GKTEST ACADEMY</span>
          <span class="brand-tagline">Prepare Smart. Learn More. Succeed.</span>
        </div>
      </a>
      <nav class="desktop-nav" aria-label="Main Navigation">
        <ul class="nav-links-list">
          <li><a href="../index.html" class="nav-link">Home</a></li>
          <li><a href="../gk.html" class="nav-link active">Subjects</a></li>
          <li><a href="../index.html#current-affairs" class="nav-link">Current Affairs</a></li>
          <li><a href="../government-exams.html" class="nav-link">Exams</a></li>
          <li><a href="../mcqs/index.html" class="nav-link">MCQs</a></li>
          <li><a href="../contact.html" class="nav-link">Contact</a></li>
        </ul>
      </nav>
      <div class="header-actions">
        <button class="btn-global-search-trigger" id="globalSearchBtn" aria-label="Search Academy" title="Search Academy (Ctrl+K or /)">
          <i class="fas fa-search"></i>
          <span class="search-trigger-text">Search...</span>
          <kbd class="search-kbd-badge">Ctrl+K</kbd>
        </button>
        <a href="../student/index.html" class="btn btn-portal-header" aria-label="GKTest Student Portal">
          <i class="fas fa-user-graduate"></i>
          <span>Student Portal</span>
        </a>
        <button class="hamburger-btn" id="hamburgerBtn" aria-label="Toggle Navigation Menu" aria-expanded="false">
          <span class="hamburger-line"></span><span class="hamburger-line"></span><span class="hamburger-line"></span>
        </button>
      </div>
    </div>
  </header>

  <!-- Mobile Drawer -->
  <div class="mobile-drawer-overlay" id="drawerOverlay"></div>
  <aside class="mobile-nav-drawer" id="mobileDrawer" aria-label="Mobile Navigation">
    <div class="drawer-header">
      <div class="drawer-brand">
        <img src="../assets/logo.png" alt="GKTest Academy Logo" class="drawer-logo-img" onerror="this.style.display='none'" />
        <div><strong class="drawer-brand-title">GKTEST ACADEMY</strong><p class="drawer-brand-sub">Prepare Smart. Learn More. Succeed.</p></div>
      </div>
      <button class="drawer-close-btn" id="drawerCloseBtn" aria-label="Close Menu"><i class="fas fa-times"></i></button>
    </div>
    <ul class="drawer-links-list">
      <li><a href="../index.html" class="drawer-link"><i class="fas fa-home"></i> Home</a></li>
      <li><a href="../gk.html" class="drawer-link active"><i class="fas fa-book-open"></i> All Subjects</a></li>
      <li><a href="../mcqs/index.html?category=$($s.Slug)" class="drawer-link"><i class="fas fa-circle-question"></i> Practice MCQs</a></li>
      <li><a href="../government-exams.html" class="drawer-link"><i class="fas fa-award"></i> Exams</a></li>
      <li><a href="../student/index.html" class="drawer-link text-portal"><i class="fas fa-user-graduate"></i> GKTest Student Portal</a></li>
    </ul>
  </aside>

  <main>
    <!-- Breadcrumb -->
    <div class="breadcrumb-bar">
      <div class="container">
        <nav class="breadcrumb-list" aria-label="Breadcrumb">
          <a href="../index.html">Home</a>
          <span class="breadcrumb-sep"><i class="fas fa-chevron-right"></i></span>
          <a href="../gk.html">Subjects</a>
          <span class="breadcrumb-sep"><i class="fas fa-chevron-right"></i></span>
          <span class="breadcrumb-current">$($s.Title)</span>
        </nav>
      </div>
    </div>

    <!-- Subject Hero -->
    <section class="subject-hero">
      <div class="container subject-hero-content">
        <div class="subject-tag-pill"><i class="fas $($s.Icon)"></i> GKTest Academy Subject Portal</div>
        <h1 class="subject-hero-title">$($s.Title)</h1>
        <p class="subject-hero-intro">$($s.Intro)</p>
        <div class="subject-hero-exam-badges">
          $badgeHtml
        </div>
      </div>
    </section>

    <!-- Content -->
    <section class="subject-content-section">
      <div class="container">
        <!-- Stat Strip -->
        <div class="subject-stat-strip">
          <div class="subject-stat-item">
            <div class="subject-stat-icon"><i class="fas fa-layer-group"></i></div>
            <div class="subject-stat-info"><strong>Chapter-Wise</strong><span>Notes &amp; Topics</span></div>
          </div>
          <div class="subject-stat-item">
            <div class="subject-stat-icon"><i class="fas fa-question-circle"></i></div>
            <div class="subject-stat-info"><strong>MCQs &amp; PYQs</strong><span>With Explanations</span></div>
          </div>
          <div class="subject-stat-item">
            <div class="subject-stat-icon"><i class="fas fa-file-pdf"></i></div>
            <div class="subject-stat-info"><strong>PDF Materials</strong><span>Exam Revision</span></div>
          </div>
          <div class="subject-stat-item">
            <div class="subject-stat-icon"><i class="fas fa-arrows-rotate"></i></div>
            <div class="subject-stat-info"><strong>CMS Connected</strong><span>Expandable Library</span></div>
          </div>
        </div>

        <!-- Search & Filter Toolbar -->
        <div class="subj-filter-toolbar">
          <div>
            <label for="subjSearchInput" style="display:block; font-size:0.78rem; font-weight:700; color:#0f2744; margin-bottom:5px;">Search Chapters, Topics &amp; Questions</label>
            <input type="text" id="subjSearchInput" placeholder="Search notes, topics, MCQs, or PDFs..." aria-label="Search subject content" />
          </div>
          <div>
            <label for="subjChapterFilter" style="display:block; font-size:0.78rem; font-weight:700; color:#0f2744; margin-bottom:5px;">Filter by Chapter / Topic</label>
            <select id="subjChapterFilter" aria-label="Filter by chapter or topic">
              <option value="all">All Chapters &amp; Topics</option>
            </select>
          </div>
          <div>
            <label for="subjTypeFilter" style="display:block; font-size:0.78rem; font-weight:700; color:#0f2744; margin-bottom:5px;">Question Type</label>
            <select id="subjTypeFilter" aria-label="Filter by question type">
              <option value="all">All Types</option>
              <option value="MCQ">Topic-wise MCQs</option>
              <option value="Practice Set">Practice Sets</option>
              <option value="Mock Test">Mock Tests</option>
              <option value="Previous Year Question">Previous-Year Questions</option>
            </select>
          </div>
        </div>

        <!-- Resource Section Tabs -->
        <div class="subj-resource-tabs" role="tablist">
          <button type="button" class="subj-res-tab active" data-subj-tab="notes"><i class="fas fa-book-open"></i> Chapters &amp; Study Notes</button>
          <button type="button" class="subj-res-tab" data-subj-tab="mcqs"><i class="fas fa-circle-question"></i> Question &amp; Answer Bank</button>
          <button type="button" class="subj-res-tab" data-subj-tab="practice"><i class="fas fa-stopwatch"></i> Practice Sets &amp; Mock Tests</button>
          <button type="button" class="subj-res-tab" data-subj-tab="pyqs"><i class="fas fa-clock-rotate-left"></i> Previous-Year Questions</button>
          <button type="button" class="subj-res-tab" data-subj-tab="pdfs"><i class="fas fa-file-pdf"></i> Downloadable PDFs</button>
          <button type="button" class="subj-res-tab" data-subj-tab="exams"><i class="fas fa-landmark"></i> Exam-Wise Resources</button>
        </div>

        <!-- Dynamic CMS-Synced Stage -->
        <div id="subjDynamicStage"></div>

        <!-- MCQ CTA Banner -->
        <div class="subject-mcq-section" style="margin-top:36px;">
          <div style="position:relative; z-index:1;">
            <div class="subject-tag-pill" style="background:rgba(245,158,11,0.2); border-color:rgba(245,158,11,0.4);">
              <i class="fas fa-question-circle"></i> Full Timed Practice
            </div>
            <h2 class="subject-mcq-title">$($s.Title) Practice Portal</h2>
            <p class="subject-mcq-desc">Attempt timed mock tests, track your accuracy, and bookmark questions in the GKTest Student Portal.</p>
            <div class="subject-mcq-cta">
              <a href="../mcqs/index.html?category=$($s.Slug)" class="btn btn-primary btn-lg"><i class="fas fa-play"></i> Open MCQ Portal</a>
              <a href="../student/index.html" class="btn btn-secondary-white btn-lg"><i class="fas fa-user-graduate"></i> GKTest Student Portal</a>
            </div>
          </div>
        </div>

        <!-- Subject Navigation (Prev/Next) -->
        <div class="subject-nav-bar">
          <a href="$($s.PrevSlug).html" class="subject-nav-btn prev-btn">
            <i class="fas fa-arrow-left"></i>
            <span class="nav-btn-label">
              <span class="nav-btn-dir">Previous Subject</span>
              <span class="nav-btn-title">$($s.PrevTitle)</span>
            </span>
          </a>
          <a href="../gk.html" class="subject-nav-btn center-btn">
            <i class="fas fa-th-large"></i>
            <span class="nav-btn-label">
              <span class="nav-btn-dir">Browse All</span>
              <span class="nav-btn-title">18 Subjects</span>
            </span>
          </a>
          <a href="$($s.NextSlug).html" class="subject-nav-btn next-btn">
            <span class="nav-btn-label" style="text-align:right;">
              <span class="nav-btn-dir">Next Subject</span>
              <span class="nav-btn-title">$($s.NextTitle)</span>
            </span>
            <i class="fas fa-arrow-right"></i>
          </a>
        </div>
      </div>
    </section>
  </main>

  <!-- Footer -->
  <footer class="site-footer">
    <div class="container footer-bottom-bar" style="border-top:none;">
      <div class="footer-bottom-flex">
        <p class="copyright-text">&copy; 2026 GKTest Academy. All Rights Reserved. Official Email: <a href="mailto:contact@gktest.io" style="color:#fbbf24;">contact@gktest.io</a></p>
        <div class="footer-bottom-links"><span>LEARN • PRACTICE • SUCCEED</span></div>
      </div>
    </div>
  </footer>

  <script src="/admin/env.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="../search.js"></script>
  <script src="subject-portal.js"></script>
  <script>
    const hamburgerBtn = document.getElementById('hamburgerBtn');
    const mobileDrawer = document.getElementById('mobileDrawer');
    const drawerOverlay = document.getElementById('drawerOverlay');
    const drawerCloseBtn = document.getElementById('drawerCloseBtn');
    const closeDrawer = () => { mobileDrawer.classList.remove('active'); drawerOverlay.classList.remove('active'); document.body.style.overflow = ''; };
    if (hamburgerBtn) hamburgerBtn.addEventListener('click', () => { mobileDrawer.classList.add('active'); drawerOverlay.classList.add('active'); document.body.style.overflow = 'hidden'; });
    if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', closeDrawer);
    if (drawerOverlay) drawerOverlay.addEventListener('click', closeDrawer);
    window.addEventListener('scroll', () => { document.getElementById('siteHeader').classList.toggle('scrolled', window.scrollY > 30); });

    document.addEventListener('DOMContentLoaded', () => {
      if (window.initSubjectPortal) {
        window.initSubjectPortal($configJson);
      }
    });
  </script>
</body>
</html>
"@
  [System.IO.File]::WriteAllText($outPath, $html, (New-Object System.Text.UTF8Encoding $false))
  Write-Output "Generated subjects/$($s.Slug).html"
}
