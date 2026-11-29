/**
 * The Mahabharat as a fixed series of ~15-minute episodes, told in order by
 * epic-episode.js (Mon/Fri, .github/workflows/mahabharat.yml), in the same
 * explainer style and voice as the Ramayan.
 *
 * Each episode lists exactly the events it tells, so the writer can't
 * invent or skip any. `events` uses the cast's English names, which also
 * decides who may appear in the episode (epicCast in
 * build-landscape-episode.js) and is drawn by scripts/lib/explainer/.
 *
 * Follows Vyasa's Mahabharata as Hindi-speaking families know it (the
 * popular retellings and the TV serial); where a well-loved folk episode is
 * told (Barbarik / Khatu Shyam), it says so.
 */
module.exports = {
  key: 'mahabharat',
  // The series folder (public/episodes/mahabharat) is named from this.
  title: 'Mahabharat',
  name: 'Mahabharat',
  seriesName: 'महाभारत',
  language: 'hi',
  genre: 'devotional mythology',
  source: 'Maharishi Vyasa\'s Mahabharata, as Hindi-speaking families know it from the popular retellings',
  closing: 'जय श्री कृष्ण',
  schedule: 'हर सोमवार और शुक्रवार सुबह 10 बजे',
  playlistTitle: 'महाभारत — सम्पूर्ण कथा | Mahabharat All Episodes in Hindi',
  playlistDescription: 'महाभारत की सम्पूर्ण कथा, क्रम से — हर सोमवार और शुक्रवार सुबह 10 बजे नया एपिसोड। StoryByte',
  storybyte: true,
  // The picture style if an episode ever falls back from the explainer: flat paper-cut,
  // so even a fallback looks like the series.
  style: 'flat2d',
  // Who stands in a beat with nobody named (lib/explainer/plan.js).
  lead: 'krishna',
  words: {
    episode: 'एपिसोड', previous: '⏪ पिछला एपिसोड', next: '⏩ अगला एपिसोड', chapters: '⏱️ अध्याय',
    subscribe: '🙏 पूरी महाभारत क्रम से देखने के लिए चैनल सब्सक्राइब करें',
  },
  videoTitle: (n, title) => `महाभारत एपिसोड ${n}: ${title} | Mahabharat Episode ${n}`,
  hashtags: ['#Mahabharat', '#महाभारत', '#JaiShriKrishna', '#Krishna', '#SanatanDharma'],
  tags: ['महाभारत', 'Mahabharat', 'mahabharat in hindi', 'mahabharat katha', 'महाभारत कथा', 'krishna arjun',
    'bhagavad gita', 'pandav kaurav', 'mahabharat full story', 'jai shri krishna'],
  setting: 'Ancient India at the end of the Dvapara Yuga: the royal city of Hastinapur on the Ganga, the forests of ' +
    'exile, Indraprastha, Dwarka by the sea and the battlefield of Kurukshetra.',

  cast: [
    { name: 'Krishna', nativeName: 'श्रीकृष्ण', role: 'Lord Krishna, Vishnu\'s avatar, friend and guide of the Pandavas' },
    { name: 'Arjuna', nativeName: 'अर्जुन', role: 'the third Pandava, the greatest archer, son of Indra' },
    { name: 'Bhima', nativeName: 'भीम', role: 'the second Pandava, the strongest, son of Vayu' },
    { name: 'Yudhishthira', nativeName: 'युधिष्ठिर', role: 'the eldest Pandava, son of Dharma, who never lies',
      look: 'Yudhishthira: a calm, dignified prince with a short beard, a gold crown, white and gold robes and a gentle face' },
    { name: 'Nakula', nativeName: 'नकुल', role: 'the fourth Pandava, the most handsome, son of the Ashvins',
      look: 'Nakula: a handsome young prince with a gold crown, a green dhoti and a sword' },
    { name: 'Sahadeva', nativeName: 'सहदेव', role: 'the youngest Pandava, the wisest in astrology',
      look: 'Sahadeva: a young, thoughtful prince with a gold crown and a blue dhoti' },
    { name: 'Draupadi', nativeName: 'द्रौपदी', role: 'princess of Panchal, wife of the five Pandavas' },
    { name: 'Kunti', nativeName: 'कुंती', role: 'mother of Karna, Yudhishthira, Bhima and Arjuna',
      look: 'Kunti: a dignified queen mother in a white and gold saree, her head covered' },
    { name: 'Madri', nativeName: 'माद्री', role: 'Pandu\'s second wife, mother of Nakula and Sahadeva',
      look: 'Madri: a young queen in a green and gold saree' },
    { name: 'Pandu', nativeName: 'पांडु', role: 'king of Hastinapur, father of the Pandavas',
      look: 'King Pandu: a pale, noble king with a gold crown and a bow' },
    { name: 'Dhritarashtra', nativeName: 'धृतराष्ट्र', role: 'the blind king, father of the hundred Kauravas',
      look: 'King Dhritarashtra: an old blind king with white eyes, a grey beard, a heavy gold crown and maroon robes on a throne' },
    { name: 'Gandhari', nativeName: 'गांधारी', role: 'Dhritarashtra\'s queen, who blindfolded herself for life',
      look: 'Queen Gandhari: a dignified queen with a cloth tied over her eyes, a maroon and gold saree' },
    { name: 'Duryodhana', nativeName: 'दुर्योधन', role: 'the eldest Kaurava, jealous of the Pandavas',
      look: 'Duryodhana: a proud, powerful prince with a thick moustache, a gold crown, dark red armour and a mace' },
    { name: 'Dushasana', nativeName: 'दुःशासन', role: 'Duryodhana\'s brother, who drags Draupadi to the court',
      look: 'Dushasana: an arrogant prince with a moustache, dark armour and a cruel grin' },
    { name: 'Karna', nativeName: 'कर्ण', role: 'Kunti\'s first son by Surya, raised by a charioteer, Duryodhana\'s friend',
      look: 'Karna: a radiant warrior with golden divine armour and earrings (kavach-kundal), a gold crown and a great bow' },
    { name: 'Devavrata', nativeName: 'देवव्रत', role: 'Ganga and Shantanu\'s son, who becomes Bhishma by his vow',
      look: 'Devavrata: a radiant young prince with a tall gold crown, a blue and white dhoti and a great bow' },
    { name: 'Bhishma', nativeName: 'भीष्म', role: 'the grand-uncle of the Kurus, bound by his vow',
      look: 'Bhishma Pitamah: a tall, very old warrior with a long white beard and hair, white robes, a silver crown and a bow' },
    { name: 'Drona', nativeName: 'द्रोणाचार्य', role: 'the teacher of the Kuru princes' },
    { name: 'Kripa', nativeName: 'कृपाचार्य', role: 'the royal teacher of Hastinapur',
      look: 'Kripacharya: an old teacher with a white beard, a topknot and saffron robes' },
    { name: 'Ashwatthama', nativeName: 'अश्वत्थामा', role: 'Drona\'s son, with a gem on his forehead',
      look: 'Ashwatthama: a fierce young warrior with matted hair, a shining gem on his forehead, saffron robes and a bow' },
    { name: 'Shakuni', nativeName: 'शकुनि', role: 'Gandhari\'s brother, master of the dice',
      look: 'Shakuni: a thin, scheming man with a pointed beard, a limp, a dark turban and a pair of dice in his hand' },
    { name: 'Vidura', nativeName: 'विदुर', role: 'the wise minister, half-brother of Dhritarashtra',
      look: 'Vidura: a wise elderly minister with a grey beard, simple white robes and a calm face' },
    { name: 'Shantanu', nativeName: 'शांतनु', role: 'king of Hastinapur, Bhishma\'s father',
      look: 'King Shantanu: a handsome king with a dark beard, a gold crown and royal robes' },
    { name: 'Ganga', nativeName: 'गंगा', role: 'the river goddess, Bhishma\'s mother' },
    { name: 'Satyavati', nativeName: 'सत्यवती', role: 'the fisherman\'s daughter who marries Shantanu',
      look: 'Satyavati: a beautiful young woman in a simple blue saree on a river boat, later a queen' },
    { name: 'Vyasa', nativeName: 'वेदव्यास', role: 'the sage who composes the Mahabharata' },
    { name: 'Amba', nativeName: 'अंबा', role: 'the princess Bhishma carries away, reborn as Shikhandi',
      look: 'Princess Amba: a young princess in a red saree with a determined, angry face' },
    { name: 'Shikhandi', nativeName: 'शिखंडी', role: 'Drupada\'s child, Amba reborn, before whom Bhishma lays down arms',
      look: 'Shikhandi: a warrior with long hair, a gold crown and a bow' },
    { name: 'Drupada', nativeName: 'द्रुपद', role: 'king of Panchal, Draupadi\'s father',
      look: 'King Drupada: a proud king with a dark beard, a gold crown and royal robes' },
    { name: 'Dhrishtadyumna', nativeName: 'धृष्टद्युम्न', role: 'Draupadi\'s brother, born from the fire, commander of the Pandava army',
      look: 'Dhrishtadyumna: a young warrior born of fire, with a gold crown, armour and a sword' },
    { name: 'Eklavya', nativeName: 'एकलव्य', role: 'the tribal archer who gave Drona his thumb' },
    { name: 'Hidimbi', nativeName: 'हिडिम्बा', role: 'the forest rakshasi who marries Bhima',
      look: 'Hidimbi: a tall forest woman with dark skin, long wild hair and simple forest clothes' },
    { name: 'Ghatotkacha', nativeName: 'घटोत्कच', role: 'son of Bhima and Hidimbi, a giant warrior',
      look: 'Ghatotkacha: a giant, bald, fierce young warrior with dark skin and a mace' },
    { name: 'Abhimanyu', nativeName: 'अभिमन्यु', role: 'son of Arjuna and Subhadra',
      look: 'Abhimanyu: a brave teenage warrior with a gold crown, armour and a bow, a chariot wheel in hand at the end' },
    { name: 'Subhadra', nativeName: 'सुभद्रा', role: 'Krishna\'s sister, Arjuna\'s wife' },
    { name: 'Balaram', nativeName: 'बलराम', role: 'Krishna\'s elder brother, with a plough' },
    { name: 'Jarasandha', nativeName: 'जरासंध', role: 'the mighty king of Magadha',
      look: 'Jarasandha: a huge, powerful king with a thick beard, dark skin, a gold crown and wrestler\'s build' },
    { name: 'Shishupala', nativeName: 'शिशुपाल', role: 'the king of Chedi who insults Krishna a hundred times',
      look: 'Shishupala: an arrogant king with a moustache, a gold crown and a sneering face' },
    { name: 'Durvasa', nativeName: 'दुर्वासा', role: 'the short-tempered sage',
      look: 'Sage Durvasa: an angry old sage with wild white hair and beard and saffron robes' },
    { name: 'Hanuman', nativeName: 'हनुमान', role: 'Vayu\'s son, Bhima\'s elder brother, on Arjuna\'s flag' },
    { name: 'Shiva', nativeName: 'शिव', role: 'who tests Arjuna as a hunter (Kirata)' },
    { name: 'Indra', nativeName: 'इंद्र', role: 'king of the gods, Arjuna\'s father' },
    { name: 'Surya', nativeName: 'सूर्य', role: 'the sun god, Karna\'s father' },
    { name: 'Kichaka', nativeName: 'कीचक', role: 'King Virata\'s general who torments Draupadi',
      look: 'Kichaka: a burly, arrogant general with a thick moustache and armour' },
    { name: 'Virata', nativeName: 'राजा विराट', role: 'the king in whose court the Pandavas hide',
      look: 'King Virata: an elderly king with a grey beard and a gold crown' },
    { name: 'Uttar', nativeName: 'राजकुमार उत्तर', role: 'King Virata\'s young son',
      look: 'Prince Uttar: a nervous teenage prince with a small gold crown' },
    { name: 'Uttara', nativeName: 'उत्तरा', role: 'King Virata\'s daughter, Abhimanyu\'s wife',
      look: 'Princess Uttara: a young princess in a pink saree' },
    { name: 'Barbarik', nativeName: 'बर्बरीक', role: 'Ghatotkacha\'s son, worshipped as Khatu Shyam',
      look: 'Barbarik: a young warrior with three arrows and a bow, a blue-dark face and a gold crown' },
    { name: 'Jayadratha', nativeName: 'जयद्रथ', role: 'king of Sindhu, Duryodhana\'s brother-in-law',
      look: 'Jayadratha: a king with a dark beard, a gold crown and armour' },
    { name: 'Shalya', nativeName: 'शल्य', role: 'Madri\'s brother, Karna\'s charioteer',
      look: 'King Shalya: an elderly king with a grey beard and armour' },
    { name: 'Sanjaya', nativeName: 'संजय', role: 'Dhritarashtra\'s charioteer, who sees the war with divine sight',
      look: 'Sanjaya: a calm minister in white robes and a turban' },
    { name: 'Parshuram', nativeName: 'परशुराम', role: 'the warrior-sage, Bhishma\'s and Karna\'s teacher' },
    { name: 'Yama', nativeName: 'यमराज', role: 'the god of death and dharma, born as Vidura by Mandavya\'s curse' },
    { name: 'Mandavya', nativeName: 'मांडव्य ऋषि', role: 'the silent sage impaled as a thief',
      look: 'Sage Mandavya: a thin, serene old sage with matted hair and a white beard, in simple saffron robes' },
    { name: 'Nahusha', nativeName: 'नहुष', role: 'the ancient king cursed to be a python',
      look: 'Nahusha: a gigantic dark python coiled in a mountain forest, with wise, ancient eyes' },
    { name: 'Agastya', nativeName: 'अगस्त्य', role: 'the great sage who cursed Nahusha' },
    { name: 'Chitrasena', nativeName: 'चित्रसेन', role: 'the gandharva king, Arjuna\'s friend',
      look: 'Chitrasena: a radiant celestial gandharva king with a jewelled crown, flowing silk and a veena' },
    { name: 'Dushala', nativeName: 'दुःशला', role: 'the only daughter of Dhritarashtra and Gandhari, Jayadratha\'s wife',
      look: 'Dushala: a young princess in a maroon and gold saree' },
    { name: 'Ulupi', nativeName: 'उलूपी', role: 'the naga princess, Arjuna\'s wife, mother of Iravan',
      look: 'Ulupi: a naga princess with a jewelled serpent-hood crown, a green and gold saree and a glowing gem' },
    { name: 'Iravan', nativeName: 'इरावान', role: 'son of Arjuna and Ulupi',
      look: 'Iravan: a brave young warrior with a gold crown, a small naga emblem and a sword' },
    { name: 'Alambusha', nativeName: 'अलंबुष', role: 'the rakshasa who fights for the Kauravas',
      look: 'Alambusha: a fierce rakshasa with fangs, wild hair and dark armour' },
    { name: 'Bhagadatta', nativeName: 'भगदत्त', role: 'the old king of Pragjyotisha on his elephant Supratika',
      look: 'King Bhagadatta: a very old warrior king with a white beard, a cloth band holding up his eyelids, a gold crown, on a huge armoured elephant' },
    { name: 'Babhruvahana', nativeName: 'बभ्रुवाहन', role: 'son of Arjuna and Chitrangada, king of Manipur',
      look: 'Babhruvahana: a young king of Manipur with a gold crown, armour and a bow' },
    { name: 'Chitrangada', nativeName: 'चित्रांगदा', role: 'the warrior princess of Manipur, Arjuna\'s wife',
      look: 'Chitrangada: a warrior princess of Manipur in a red and gold dress with a bow' },
  ],

  episodes: [
    // ── आदि पर्व ────────────────────────────────────────────────────────────
    { parva: 'आदि पर्व', title: 'शांतनु और गंगा',
      events: 'King Shantanu of Hastinapur meets a beautiful woman, Ganga, on the river bank and asks her to marry him. ' +
        'She agrees on one condition: he must never question anything she does. Seven sons are born, and each time Ganga ' +
        'drowns the baby in the river while Shantanu, bound by his word, suffers in silence. When she takes the eighth, ' +
        'he stops her. Ganga reveals she is the river goddess and the babies were the cursed Vasus she freed; she leaves ' +
        'with the eighth son, Devavrata. Ends years later as Ganga returns the grown, brilliant Devavrata to Shantanu.' },
    { parva: 'आदि पर्व', title: 'भीष्म प्रतिज्ञा',
      events: 'Devavrata is made crown prince. Shantanu falls in love with Satyavati, a fisherman\'s daughter; her father ' +
        'will give her only if her son becomes king. Shantanu grieves; Devavrata learns why, goes to the fisherman and ' +
        'gives up the throne. When the fisherman fears Devavrata\'s sons, he takes the terrible vow never to marry. The ' +
        'gods shower flowers and call him Bhishma; Shantanu blesses him that he will die only when he wishes (iccha ' +
        'mrityu). Ends as Satyavati arrives in Hastinapur as queen.' },
    { parva: 'आदि पर्व', title: 'अंबा, अंबिका और अंबालिका',
      events: 'Satyavati\'s sons Chitrangada and Vichitravirya: Chitrangada dies in battle. At the swayamvar of the princesses ' +
        'of Kashi, Bhishma carries away Amba, Ambika and Ambalika for Vichitravirya. Amba says she loves King Shalva; ' +
        'Bhishma lets her go, but Shalva rejects her, and Bhishma will not marry her because of his vow. Amba swears to ' +
        'be the cause of Bhishma\'s death. Vichitravirya dies without a son; by Satyavati\'s wish the sage Vyasa blesses ' +
        'the queens: Dhritarashtra is born blind, Pandu pale, and Vidura to a maid. Ends with the three boys growing up under Bhishma.' },
    { parva: 'आदि पर्व', title: 'मांडव्य ऋषि का श्राप: यमराज बने विदुर',
      events: 'Long ago, thieves hid stolen treasure in the ashram of the silent sage Mandavya, who was deep in a vow of ' +
        'silence; the king\'s men found it and the king had the sage impaled on a stake as a thief. Mandavya did not die, ' +
        'and other sages gathered around him in wonder. Freed at last, he went to Yamraj and asked what sin had earned ' +
        'such pain; Yama said that as a child he had pierced an insect with a blade of grass. Mandavya declared that no ' +
        'act of a child is a sin, laid down that a child is not punished for what it does before it understands, and ' +
        'cursed Yama to be born on earth as a man of a maid\'s womb. Ends with the reveal that the wise Vidura, born to ' +
        'the maid in Hastinapur, is Dharma himself.' },
    { parva: 'आदि पर्व', title: 'पांडु का श्राप',
      events: 'Because Dhritarashtra is blind, Pandu becomes king. Dhritarashtra marries Gandhari, who ties a cloth over her ' +
        'eyes for life to share her husband\'s darkness. Pandu marries Kunti and Madri and wins many kingdoms. While ' +
        'hunting, he shoots a sage, Kindama, who had taken the form of a deer with his wife; the dying sage curses him to ' +
        'die if he ever comes close to his wife. Heartbroken, Pandu gives the throne to Dhritarashtra and goes to the ' +
        'forest with Kunti and Madri. Ends with Pandu\'s sorrow that he will never have children.' },
    { parva: 'आदि पर्व', title: 'कुंती का वरदान और पांडवों का जन्म',
      events: 'Kunti reveals the mantra the sage Durvasa gave her as a girl: she can call any god for a son. She remembers, ' +
        'in shame, that she once tried it on Surya and a radiant boy with golden armour and earrings was born, whom she ' +
        'set afloat in a basket on the river; the charioteer Adhiratha and his wife Radha found him and named him Karna. ' +
        'Now, with Pandu\'s blessing, she calls Dharma, Vayu and Indra: Yudhishthira, Bhima and Arjuna are born; Madri ' +
        'calls the Ashvins: Nakula and Sahadeva. Ends as Pandu dies, Madri follows him, and Kunti returns to Hastinapur ' +
        'with the five boys.' },
    { parva: 'आदि पर्व', title: 'गांधारी के सौ पुत्र और अपशकुन',
      events: 'Meanwhile in Hastinapur, Gandhari had carried her child for two years without giving birth. When news came that ' +
        'Kunti\'s son Yudhishthira was born in the forest, in grief and jealousy she struck her own womb, and a hard lump ' +
        'of flesh came out. Vyasa came, sprinkled it with water and divided it into a hundred and one pieces, each placed ' +
        'in a pot of ghee. The first to open was Duryodhana: at his birth jackals howled, donkeys brayed and fires broke ' +
        'out across the city. Vidura and the brahmins begged Dhritarashtra to give up this one child to save the dynasty; ' +
        'out of a father\'s love he refused. Then came the ninety-nine brothers and one sister, Dushala. Ends on the ' +
        'omens that hang over the house of the Kurus.' },
    { parva: 'आदि पर्व', title: 'भीम और दुर्योधन',
      events: 'The Pandavas and the hundred Kauravas grow up together; Bhima\'s strength makes fun of the Kauravas and ' +
        'Duryodhana\'s jealousy grows. At a river picnic Duryodhana feeds Bhima poisoned sweets, ties him and throws him ' +
        'into the Ganga. Bhima sinks to Nagaloka; the snakes\' bites cure the poison, and the serpent king Vasuki gives ' +
        'him nectar with the strength of ten thousand elephants. Ends as Bhima returns home alive, stronger than ever, ' +
        'and Kunti warns her sons to keep silent.' },
    { parva: 'आदि पर्व', title: 'गुरु द्रोणाचार्य',
      events: 'Drona, once humiliated by his childhood friend King Drupada, comes to Hastinapur. He lifts the princes\' ball ' +
        'out of a well with blades of grass, and Bhishma makes him their teacher. In the test of the bird on the tree, ' +
        'every prince sees the tree, the branches and his brothers; only Arjuna sees nothing but the bird\'s eye, and ' +
        'Drona promises to make him the greatest archer in the world. Ends as Drona notices Arjuna practising in the dark.' },
    { parva: 'आदि पर्व', title: 'एकलव्य का अंगूठा',
      events: 'Eklavya, a tribal boy, asks Drona to teach him and is refused because Drona teaches only princes. He makes a ' +
        'clay statue of Drona in the forest and practises before it until he is a master. The princes find a dog whose ' +
        'mouth is sealed with arrows without a single wound, and meet Eklavya, who names Drona as his guru. To keep his ' +
        'promise to Arjuna, Drona asks for his right thumb as guru-dakshina, and Eklavya cuts it off with a smile. Ends ' +
        'on the question of what that sacrifice means.' },
    { parva: 'आदि पर्व', title: 'रंगभूमि में कर्ण',
      events: 'Drona holds a tournament to show the princes\' skill; Arjuna amazes everyone. Then an unknown warrior with ' +
        'golden armour, Karna, repeats every feat and challenges Arjuna. Kripa asks his lineage, and he is mocked as ' +
        'a charioteer\'s son. Duryodhana makes Karna king of Anga on the spot, and Karna gives him his friendship for life. ' +
        'Kunti recognises the golden armour and faints. Ends as the sun sets on two rivals who do not know they are brothers.' },
    { parva: 'आदि पर्व', title: 'कर्ण के दो श्राप',
      events: 'Before the tournament, rejected by Drona, the young Karna went to Parashurama, who taught only brahmins, and ' +
        'said he was a brahmin. Parashurama taught him everything, even the Brahmastra. One afternoon the guru slept with ' +
        'his head on Karna\'s lap; a stinging insect bored into Karna\'s thigh and he bore the pain without moving so his ' +
        'guru would not wake. Parashurama woke in a pool of blood and knew no brahmin could bear such pain: Karna ' +
        'confessed he was a charioteer\'s son, and the guru cursed him to forget the Brahmastra at the moment he needed ' +
        'it most. Later Karna\'s arrow killed a brahmin\'s cow by mistake, and the brahmin cursed that his chariot wheel ' +
        'would sink in his last battle. Ends with Karna carrying two curses he cannot escape.' },
    { parva: 'आदि पर्व', title: 'द्रुपद और गुरुदक्षिणा',
      events: 'As guru-dakshina Drona asks the princes to capture King Drupada; the Kauravas fail, and Arjuna brings Drupada ' +
        'bound. Drona takes half of Panchal and returns the rest, settling the old insult. Burning for revenge, Drupada ' +
        'performs a yagya: from the fire rise a son, Dhrishtadyumna, destined to kill Drona, and a dark, radiant daughter, ' +
        'Draupadi. Ends with the prophecy that Draupadi will change the course of the age.' },
    { parva: 'आदि पर्व', title: 'लाक्षागृह',
      events: 'Yudhishthira is made crown prince; Duryodhana and Shakuni plot. They send the Pandavas and Kunti to Varnavat, ' +
        'where a palace of lac and wax has been built to be burned. The wise Vidura warns Yudhishthira in a riddle and sends ' +
        'a miner, who digs a tunnel. On the night of the fire the Pandavas escape through it. Ends as Hastinapur mourns ' +
        'them as dead and the Pandavas walk into the forest in disguise.' },
    { parva: 'आदि पर्व', title: 'हिडिम्बा और बकासुर',
      events: 'In the forest the rakshasa Hidimba attacks, and Bhima kills him; his sister Hidimbi loves Bhima, Kunti allows ' +
        'the marriage, and their son Ghatotkacha is born. In the village of Ekachakra, disguised as brahmins, they learn ' +
        'that the demon Bakasur eats a family\'s son every week; Kunti sends Bhima instead, who eats the cart of food and ' +
        'kills Bakasur. Ends as news comes of Draupadi\'s swayamvar.' },
    { parva: 'आदि पर्व', title: 'द्रौपदी स्वयंवर',
      events: 'At Drupada\'s court the task is to pierce the eye of a turning fish by looking only at its reflection in oil. ' +
        'King after king fails. Arjuna, disguised as a brahmin, succeeds and Draupadi garlands him. At home Arjuna calls ' +
        'out that they have brought alms, and Kunti, without looking, says share it among all five; her word cannot be ' +
        'broken, and Draupadi becomes the wife of the five Pandavas. Krishna meets the Pandavas for the first time. Ends ' +
        'as Hastinapur learns the Pandavas are alive.' },
    { parva: 'आदि पर्व', title: 'इंद्रप्रस्थ',
      events: 'Dhritarashtra divides the kingdom and gives the Pandavas the barren Khandavaprastha. Krishna and Arjuna help ' +
        'Agni burn the Khandava forest, and Agni gives Arjuna the Gandiva bow and Krishna the Sudarshan chakra. The demon ' +
        'architect Maya builds them a palace of wonders, and the city of Indraprastha rises. Ends with Yudhishthira ruling ' +
        'a happy kingdom.' },
    { parva: 'आदि पर्व', title: 'सुभद्रा हरण',
      events: 'Arjuna goes on a pilgrimage, meets Ulupi and Chitrangada, and reaches Dwarka. He falls in love with Krishna\'s ' +
        'sister Subhadra; Balaram wants her to marry Duryodhana, so Krishna advises Arjuna to carry her away, with ' +
        'Subhadra herself driving the chariot. Krishna calms the angry Balaram. Ends with the birth of Abhimanyu.' },
    // ── सभा पर्व ────────────────────────────────────────────────────────────
    { parva: 'सभा पर्व', title: 'जरासंध वध',
      events: 'Yudhishthira wants to perform the Rajasuya yagya, but the mighty Jarasandha of Magadha has imprisoned many kings. ' +
        'Krishna, Bhima and Arjuna go to Magadha disguised as brahmins and challenge him to a duel; Bhima wrestles him for ' +
        'thirteen days. Jarasandha keeps joining when torn apart, until Krishna splits a blade of grass and throws the ' +
        'halves in opposite directions; Bhima does the same to Jarasandha. Ends as the freed kings support the Rajasuya.' },
    { parva: 'सभा पर्व', title: 'राजसूय और शिशुपाल',
      events: 'At the Rajasuya, Bhishma proposes that the first honour go to Krishna. Shishupala of Chedi insults Krishna again ' +
        'and again; Krishna had promised Shishupala\'s mother to forgive a hundred insults. At the hundred and first, the ' +
        'Sudarshan chakra takes Shishupala\'s head. Later Duryodhana, wandering Maya\'s palace, mistakes a floor for water and ' +
        'water for a floor and falls in; laughter rings out, and the humiliated Duryodhana swears revenge. Ends as Shakuni ' +
        'smiles and suggests a game of dice.' },
    { parva: 'सभा पर्व', title: 'द्यूत क्रीड़ा',
      events: 'Dhritarashtra invites Yudhishthira to a game of dice in Hastinapur; Shakuni plays for Duryodhana with his ' +
        'loaded dice. Yudhishthira loses his wealth, his kingdom, then his brothers one by one, then himself, and finally ' +
        'stakes Draupadi and loses her too. The court falls silent. Ends as Duryodhana orders Draupadi brought to the hall.' },
    { parva: 'सभा पर्व', title: 'द्रौपदी चीरहरण',
      events: 'Dushasana drags Draupadi by her hair into the court. She asks the elders whether a man who has lost himself can ' +
        'stake his wife; Bhishma and Drona bow their heads, and only Vikarna and Vidura protest. Duryodhana orders her ' +
        'disrobed; Draupadi calls on Krishna, and her saree keeps growing endlessly until Dushasana collapses. Bhima vows to ' +
        'break Duryodhana\'s thigh and drink Dushasana\'s blood. Frightened by omens, Dhritarashtra grants Draupadi boons and ' +
        'frees the Pandavas. Ends as they leave the hall in silence.' },
    { parva: 'सभा पर्व', title: 'वनवास',
      events: 'Duryodhana calls them back for one last game: the losers go to the forest for twelve years and then a thirteenth ' +
        'year in hiding; if found, the exile repeats. Yudhishthira loses again. The Pandavas and Draupadi leave Hastinapur ' +
        'in bark clothes; Kunti stays with Vidura, and the citizens weep. Ends with Draupadi\'s open hair, which she vows not ' +
        'to tie until it is washed in Dushasana\'s blood.' },
    // ── वन पर्व ─────────────────────────────────────────────────────────────
    { parva: 'वन पर्व', title: 'अक्षय पात्र और दुर्वासा',
      events: 'In the forest, Surya gives Yudhishthira the akshaya patra, which feeds everyone until Draupadi has eaten. ' +
        'Duryodhana sends the short-tempered sage Durvasa with his thousands of disciples to arrive after Draupadi has eaten. ' +
        'Draupadi prays to Krishna, who comes and eats a single grain of rice left in the pot; at once Durvasa and his ' +
        'disciples feel so full that they slip away. Ends with Krishna\'s smile.' },
    { parva: 'वन पर्व', title: 'अर्जुन और किरात',
      events: 'Arjuna does fierce tapasya to win divine weapons. A boar charges; Arjuna and a hunter (Kirata) shoot it at the ' +
        'same moment and quarrel. Arjuna\'s arrows vanish into the hunter, they wrestle, and Arjuna is beaten; when he offers ' +
        'a garland to a Shivling, it appears on the hunter\'s neck. The hunter is Shiva, who gives him the Pashupatastra. ' +
        'Indra takes Arjuna to heaven, where he refuses the apsara Urvashi and is cursed to live a year as a eunuch. Ends ' +
        'with Indra telling him the curse will be a blessing in the year of hiding.' },
    { parva: 'वन पर्व', title: 'भीम और अजगर नहुष',
      events: 'In the Himalayan forest a giant python seizes Bhima, the strongest of men, and Bhima cannot break free. The ' +
        'python is King Nahusha, once so great he ruled heaven as Indra, cursed by the sage Agastya for his pride. ' +
        'Yudhishthira finds his brother in the python\'s coils; Nahusha will free Bhima only if Yudhishthira answers his ' +
        'questions on who a true brahmin is and what truth is. Yudhishthira answers that a brahmin is known by his ' +
        'conduct, not his birth. Nahusha is freed from the curse and rises to heaven. Ends with Bhima saved by his ' +
        'brother\'s wisdom, not his own strength.' },
    { parva: 'वन पर्व', title: 'भीम और हनुमान',
      events: 'Draupadi asks for the fragrant Saugandhika flower, and Bhima sets off. An old monkey lies across the path and ' +
        'asks Bhima to move his tail himself; Bhima cannot even lift it. The monkey is Hanuman, his elder brother, also a son ' +
        'of Vayu; he shows Bhima his huge form and promises to sit on Arjuna\'s flag in the war. Ends as Bhima returns with ' +
        'the flowers.' },
    { parva: 'वन पर्व', title: 'दुर्योधन बंदी: पांडवों ने बचाया शत्रु',
      events: 'To mock the Pandavas in their poverty, Duryodhana, Karna and the Kauravas camp near their forest in royal ' +
        'splendour on the pretext of counting cattle (ghosha yatra). They quarrel with the gandharva king Chitrasena, who ' +
        'defeats them and carries Duryodhana away in chains while Karna flees. Duryodhana\'s men beg the Pandavas for ' +
        'help; Bhima laughs, but Yudhishthira says that among themselves they may be a hundred and five, against ' +
        'outsiders they are one family, and Arjuna frees Duryodhana. Rescued by his enemies, Duryodhana is so humiliated ' +
        'that he sits to fast unto death, until the daityas of the underworld appear to him and promise victory. Ends ' +
        'with Duryodhana rising, more bitter than before.' },
    { parva: 'वन पर्व', title: 'जयद्रथ द्वारा द्रौपदी हरण',
      events: 'While the Pandavas are out hunting, King Jayadratha of Sindhu, Duryodhana\'s brother-in-law, passes their ' +
        'ashram, sees Draupadi alone and carries her off in his chariot. The Pandavas chase him down and Bhima drags him ' +
        'to the ground; for Dushala\'s sake they spare his life, but Bhima shaves his head in five tufts to shame him. ' +
        'Burning with humiliation, Jayadratha does fierce tapasya to Shiva, who grants him a boon: for one day he can ' +
        'hold back all the Pandavas except Arjuna. Ends with that boon waiting for the day it will matter most.' },
    { parva: 'वन पर्व', title: 'यक्ष प्रश्न',
      events: 'Thirsty, the Pandavas reach a lake; a voice warns them to answer its questions before drinking. Nakula, Sahadeva, ' +
        'Arjuna and Bhima ignore it, drink and fall dead. Yudhishthira answers the Yaksha\'s riddles: what is faster than the ' +
        'wind, what is the greatest wonder. Offered one brother\'s life, he chooses Nakula, so that both his mothers have a ' +
        'son. The Yaksha reveals himself as Dharma and brings all four back. Ends with Dharma\'s blessing for the year in hiding.' },
    { parva: 'वन पर्व', title: 'कर्ण का कवच',
      events: 'Surya warns Karna in a dream that Indra will come as a brahmin to beg his armour and earrings. Karna, who never ' +
        'refuses a gift, cuts off his kavach and kundal and gives them to the disguised Indra. Ashamed, Indra gives him the ' +
        'Vasavi shakti, a weapon that will kill anyone, once. Ends as Karna stands bleeding and smiling.' },
    // ── विराट पर्व ──────────────────────────────────────────────────────────
    { parva: 'विराट पर्व', title: 'अज्ञातवास और कीचक',
      events: 'For the year in hiding the Pandavas enter King Virata\'s court in disguise: Yudhishthira as a courtier, Bhima as ' +
        'a cook, Arjuna as Brihannala the dance teacher, Nakula with the horses, Sahadeva with the cows, Draupadi as the ' +
        'queen\'s maid Sairandhri. The general Kichaka harasses Draupadi; Bhima waits for him in the dark dance hall and kills ' +
        'him. Ends as the year nears its end and Duryodhana suspects where they are.' },
    { parva: 'विराट पर्व', title: 'उत्तर गोग्रहण',
      events: 'The Kauravas raid Virata\'s cattle. The young prince Uttar rides out with Brihannala as charioteer and panics at the ' +
        'sight of the Kuru army. Arjuna takes the Gandiva from a tree, reveals himself and defeats Bhishma, Drona, Karna and ' +
        'Duryodhana alone. The year has ended, and Virata learns who they are. Ends with the wedding of Abhimanyu and Virata\'s ' +
        'daughter Uttara.' },
    // ── उद्योग पर्व ─────────────────────────────────────────────────────────
    { parva: 'उद्योग पर्व', title: 'कृष्ण किसका साथ देंगे?',
      events: 'Duryodhana and Arjuna both go to Dwarka for Krishna\'s help and find him asleep; Duryodhana sits at his head, ' +
        'Arjuna at his feet. Waking, Krishna sees Arjuna first and offers a choice: his huge Narayani army, or himself unarmed. ' +
        'Arjuna chooses Krishna; Duryodhana happily takes the army. Ends with Krishna agreeing to be Arjuna\'s charioteer.' },
    { parva: 'उद्योग पर्व', title: 'शांतिदूत श्रीकृष्ण',
      events: 'Krishna goes to Hastinapur as a messenger of peace, staying with Vidura and eating his simple food. In the court ' +
        'he asks for just five villages for the Pandavas; Duryodhana refuses even land the size of a needle\'s point and ' +
        'orders Krishna arrested. Krishna shows his cosmic form (vishwaroop), and the court is blinded with light. Ends as ' +
        'Krishna leaves, saying war is now certain.' },
    { parva: 'उद्योग पर्व', title: 'कर्ण और कुंती',
      events: 'Krishna tells Karna the secret of his birth and offers him the throne if he joins the Pandavas; Karna refuses to ' +
        'betray Duryodhana. Then Kunti meets him on the river bank and calls him her son; Karna, in tears, promises he will ' +
        'not kill any of her sons except Arjuna, so she will still have five sons. Ends as both armies march to Kurukshetra.' },
    { parva: 'उद्योग पर्व', title: 'भीष्म और परशुराम का युद्ध',
      events: 'On the eve of war Bhishma tells Duryodhana why he will not fight Shikhandi. Long ago Amba, rejected by Shalva ' +
        'and refused by Bhishma, went to Bhishma\'s own guru Parashurama, who ordered Bhishma to marry her. Bhishma ' +
        'refused to break his vow, and guru and disciple fought for twenty-three days at Kurukshetra, neither able to ' +
        'win, until the gods and the sages stopped them. Amba then did fierce tapasya, won Shiva\'s boon that she would ' +
        'be the cause of Bhishma\'s death in her next life, and walked into fire. She was reborn as Drupada\'s child ' +
        'Shikhandi. Ends with Bhishma\'s quiet words: he will lay down his bow before Shikhandi.' },
    { parva: 'उद्योग पर्व', title: 'बर्बरीक का शीश दान (खाटू श्याम)',
      events: 'Told as the well-loved folk tradition: Ghatotkacha\'s son Barbarik comes to the war with three arrows that can ' +
        'end it alone, vowing to fight for whichever side is losing. Krishna, disguised as a brahmin, tests him: one arrow ' +
        'marks every leaf of a tree, even the one under Krishna\'s foot. Knowing his vow would destroy both armies, Krishna ' +
        'asks for his head as a gift, and Barbarik gives it, asking only to watch the war; his head is placed on a hill. ' +
        'Krishna blesses him to be worshipped in his own name in the Kali Yuga as Khatu Shyam. Ends with "हारे का सहारा".' },
    // ── भीष्म पर्व ──────────────────────────────────────────────────────────
    { parva: 'भीष्म पर्व', title: 'गीता उपदेश',
      events: 'At Kurukshetra, Arjuna asks Krishna to place the chariot between the armies and sees his grandfather, teachers and ' +
        'cousins; his bow slips and he refuses to fight. Krishna teaches him the Gita: the soul is never born and never dies, ' +
        'do your duty without attachment to its fruit, surrender to the Lord. Sanjaya narrates it all to the blind ' +
        'Dhritarashtra with divine sight. Ends as Arjuna\'s doubts begin to clear.' },
    { parva: 'भीष्म पर्व', title: 'विराट रूप',
      events: 'Arjuna asks to see Krishna\'s true form; Krishna gives him divine sight and shows the vishwaroop: all the worlds, ' +
        'gods, the past and future, and the warriors entering his mouths. Terrified, Arjuna begs him to return to his gentle ' +
        'form. Arjuna lifts the Gandiva, and the conch shells sound: Krishna\'s Panchajanya and Arjuna\'s Devadatta. Ends as ' +
        'the war begins.' },
    { parva: 'भीष्म पर्व', title: 'इरावान का बलिदान',
      events: 'Iravan, Arjuna\'s son by the naga princess Ulupi, comes to fight for his father. In Vyasa\'s telling he fights ' +
        'with great valour and is killed on the eighth day by the rakshasa Alambusha, and Arjuna learns of the son he ' +
        'barely knew only after he is gone. Told also as the well-loved folk tradition of South India: before the war a ' +
        'perfect sacrifice was needed for victory, and Iravan offered himself to Kali, asking only to be married before ' +
        'he died; no woman would marry a man who would die the next day, so Krishna took the form of Mohini and married ' +
        'him, and mourned him as a widow. Ends with the cost the war takes even before its first great battles.' },
    { parva: 'भीष्म पर्व', title: 'भीष्म का पराक्रम',
      events: 'For nine days Bhishma destroys the Pandava army, and Arjuna cannot bring himself to fight his grandfather with ' +
        'full force. Angry, Krishna breaks his own vow not to take up arms: he leaps from the chariot with a chariot wheel to ' +
        'kill Bhishma, and Bhishma bows to welcome death at his hands; Arjuna stops Krishna and promises to fight. Ends with ' +
        'the Pandavas going to ask Bhishma himself how he can be defeated.' },
    { parva: 'भीष्म पर्व', title: 'भीष्म की शरशय्या',
      events: 'Bhishma tells the Pandavas he will not fight a woman or one born a woman: Shikhandi, Amba reborn. On the tenth ' +
        'day Arjuna attacks from behind Shikhandi, and Bhishma lays down his bow; he falls on a bed of arrows. He asks for a ' +
        'pillow and Arjuna gives him three arrows; he asks for water and Arjuna shoots an arrow into the earth, and a stream ' +
        'of Ganga rises to his lips. Bhishma decides to wait for the sun\'s northward turn (Uttarayan) to die. Ends as both ' +
        'armies stand silent around him.' },
    { parva: 'द्रोण पर्व', title: 'भगदत्त का वैष्णवास्त्र',
      events: 'On the twelfth day the old King Bhagadatta of Pragjyotisha rides into battle on his mighty elephant Supratika, ' +
        'crushing the Pandava ranks; he is so old that his eyelids are tied up with a cloth so that he can see. Arjuna ' +
        'rushes to stop him, and Bhagadatta releases the Vaishnavastra, a weapon no one can survive. Krishna rises in the ' +
        'chariot and takes it on his own chest, where it becomes a garland. He explains that the weapon was his own, ' +
        'given long ago to Bhagadatta\'s father, and no one but he could receive it. Arjuna cuts the cloth that held the ' +
        'king\'s eyelids and kills him. Ends with Drona\'s plan for tomorrow: the chakravyuh.' },
    // ── द्रोण पर्व ──────────────────────────────────────────────────────────
    { parva: 'द्रोण पर्व', title: 'चक्रव्यूह और अभिमन्यु',
      events: 'Drona becomes commander and arranges the chakravyuh while Arjuna is drawn away. Only Abhimanyu knows how to break ' +
        'in, which he heard in his mother\'s womb, but not how to come out. He breaks in alone; Jayadratha blocks the others ' +
        'at the entrance. Surrounded by Drona, Karna, Duryodhana and the great warriors, his bow cut and his chariot broken, ' +
        'he fights on with a chariot wheel until he falls. Ends with Arjuna\'s grief and his vow to kill Jayadratha by sunset ' +
        'tomorrow or enter fire.' },
    { parva: 'द्रोण पर्व', title: 'जयद्रथ वध',
      events: 'The Kauravas hide Jayadratha deep behind their army all day. As the sun seems to set, Krishna covers the sun with ' +
        'his Sudarshan chakra; Jayadratha comes out to watch Arjuna enter the fire. Krishna removes the chakra, the sun shines, ' +
        'and Arjuna\'s arrow carries Jayadratha\'s head into the lap of his father, whose own boon makes his head burst. Ends ' +
        'as the war goes on into the night.' },
    { parva: 'द्रोण पर्व', title: 'घटोत्कच का बलिदान',
      events: 'In the night battle Ghatotkacha, strongest in darkness, destroys the Kaurava army with his illusions. Desperate, ' +
        'Duryodhana begs Karna, who uses the Vasavi shakti he had saved for Arjuna; Ghatotkacha falls, making himself huge to ' +
        'crush the enemy as he dies. The Pandavas weep, but Krishna smiles: Arjuna is now safe from Karna. Ends with Krishna\'s ' +
        'explanation.' },
    { parva: 'द्रोण पर्व', title: 'अश्वत्थामा हतो',
      events: 'Drona is unstoppable. Krishna advises a trick: Bhima kills an elephant named Ashwatthama and shouts that ' +
        'Ashwatthama is dead. Drona asks Yudhishthira, who never lies; he says "Ashwatthama is dead", and adds softly "the ' +
        'elephant" as Krishna blows the conch. Yudhishthira\'s chariot, which always ran above the ground, touches the earth. ' +
        'Drona lays down his weapons in grief, and Dhrishtadyumna beheads him. Ends with Ashwatthama\'s fury at his father\'s death.' },
    { parva: 'द्रोण पर्व', title: 'नारायणास्त्र',
      events: 'Mad with grief at his father\'s killing, Ashwatthama releases the Narayanastra on the Pandava army: thousands of ' +
        'blazing weapons rain from the sky, and the more anyone fights it, the stronger it grows. Krishna shouts to ' +
        'everyone to get down from their chariots and lay down their weapons, because the weapon spares those who bow to ' +
        'it. Everyone obeys except Bhima, who charges it in pride, and the fire closes around him until Krishna and ' +
        'Arjuna drag him from his chariot and force his weapons from his hands. The weapon passes. Ends with Ashwatthama ' +
        'learning that it can never be used again.' },
    // ── कर्ण पर्व ───────────────────────────────────────────────────────────
    { parva: 'कर्ण पर्व', title: 'कर्ण-अर्जुन युद्ध',
      events: 'Karna becomes commander, with Shalya as his charioteer, who keeps praising Arjuna to break his spirit. Bhima ' +
        'fulfils his vow against Dushasana. Karna and Arjuna fight their great duel; Karna\'s chariot wheel sinks into the ' +
        'earth, and his old curses come true: he forgets the Brahmastra mantra Parshuram taught him. While he lifts the wheel, ' +
        'Krishna reminds Arjuna of Abhimanyu, and Arjuna\'s arrow kills Karna. Ends as Kunti weeps for her eldest son.' },
    { parva: 'कर्ण पर्व', title: 'कर्ण का अंतिम दान',
      events: 'Told as the well-loved folk tradition: as Karna lies dying on the battlefield, Krishna and Arjuna come to him ' +
        'disguised as a poor brahmin asking for alms. Karna has nothing left, so he breaks the gold tooth from his own ' +
        'mouth with a stone and offers it; when the brahmin says it is unclean with blood, Karna shoots an arrow into the ' +
        'earth and washes it in the water that springs up. Krishna reveals himself and offers Karna a boon. Karna asks to ' +
        'be cremated where no one has ever been cremated before, and that his next birth be among the poor so he can ' +
        'serve them. Ends with Arjuna understanding at last why Krishna called Karna the greatest giver.' },
    // ── शल्य और गदा पर्व ─────────────────────────────────────────────────────
    { parva: 'शल्य पर्व', title: 'भीम-दुर्योधन गदा युद्ध',
      events: 'Yudhishthira kills Shalya; the Kaurava army is gone. Duryodhana hides in a lake. Earlier Gandhari had opened her ' +
        'eyes once to make his body like iron, but he had covered his thighs out of shame before his mother. In the mace duel ' +
        'Bhima, reminded by Krishna of his vow, strikes Duryodhana\'s thigh. Balaram is furious at the blow below the waist, ' +
        'and Krishna calms him. Ends as Duryodhana lies broken on the field.' },
    { parva: 'सौप्तिक पर्व', title: 'अश्वत्थामा का प्रतिशोध',
      events: 'At night Ashwatthama enters the Pandava camp and kills Dhrishtadyumna and the five sleeping sons of Draupadi. ' +
        'When the Pandavas catch him, he releases the Brahmastra at the womb of Uttara; Krishna protects the unborn Parikshit. ' +
        'Krishna takes the gem from Ashwatthama\'s forehead and curses him to wander the earth for thousands of years with an ' +
        'unhealing wound. Ends with the cost of victory.' },
    { parva: 'स्त्री पर्व', title: 'गांधारी का श्राप',
      events: 'The women of both sides come to the battlefield to mourn. Gandhari, broken by the death of a hundred sons, blames ' +
        'Krishna, who could have stopped the war, and curses that his Yadu clan will destroy itself in thirty-six years; ' +
        'Krishna accepts with folded hands. At the funeral rites Kunti reveals that Karna was her son, and the Pandavas are ' +
        'shattered. Ends with Yudhishthira\'s grief.' },
    // ── शांति पर्व से स्वर्गारोहण ─────────────────────────────────────────────
    { parva: 'शांति पर्व', title: 'भीष्म का अंतिम उपदेश',
      events: 'Yudhishthira is crowned but wants to renounce everything. Krishna takes him to Bhishma on his bed of arrows, who ' +
        'teaches him rajdharma, the duties of a king, and the Vishnu Sahasranama. When the sun turns north, Bhishma bows to ' +
        'Krishna and gives up his body by his own wish. Ends as Ganga mourns her son.' },
    { parva: 'आश्वमेधिक पर्व', title: 'अर्जुन और बभ्रुवाहन',
      events: 'Arjuna follows the horse of Yudhishthira\'s Ashwamedha yagya to Manipur, ruled by Babhruvahana, his son by the ' +
        'princess Chitrangada. Babhruvahana comes to welcome his father with gifts, but Arjuna rebukes him for not ' +
        'fighting like a kshatriya. Urged by the naga princess Ulupi, Babhruvahana fights, and his arrow kills his own ' +
        'father. Chitrangada arrives weeping, and Babhruvahana prepares to die beside him. Ulupi brings the sanjivani gem ' +
        'of the nagas and places it on Arjuna\'s chest; Arjuna rises alive. Ulupi reveals why: this freed Arjuna from the ' +
        'curse of the Vasus for killing Bhishma unfairly. Ends with father and son embracing.' },
    { parva: 'आश्वमेधिक पर्व', title: 'अश्वमेध और सुनहरा नेवला',
      events: 'Yudhishthira performs the great Ashwamedha yagya and gives countless gifts. A mongoose, half its body golden, ' +
        'rolls in the yagya ground and says this yagya is nothing compared to a poor brahmin family who once gave their last ' +
        'flour to a hungry guest; rolling in that flour turned half of him gold. Ends with the lesson that a small gift given ' +
        'with love is greater than the grandest yagya.' },
    { parva: 'आश्रमवासिक पर्व', title: 'धृतराष्ट्र, गांधारी और कुंती का वनगमन',
      events: 'After years in Hastinapur, Dhritarashtra and Gandhari go to the forest to spend their last days in tapasya, and ' +
        'Kunti goes with them, choosing the forest over her sons\' palace. Vidura leaves his body in yoga. Later a forest fire ' +
        'comes and the three sit calmly in meditation as it takes them. Ends with Yudhishthira\'s grief at the news.' },
    { parva: 'मौसल पर्व', title: 'श्रीकृष्ण का प्रस्थान',
      events: 'Thirty-six years after the war, Gandhari\'s curse comes true: the Yadavas quarrel while drunk and kill each other ' +
        'with iron-hard grass. Balaram leaves his body by the sea. Krishna sits under a tree in meditation; a hunter, Jara, ' +
        'mistakes his foot for a deer and shoots it. Krishna comforts the weeping hunter and returns to his divine abode. ' +
        'Dwarka sinks into the sea. Ends as Arjuna, who came to bring the Yadava women, finds he can no longer lift the Gandiva.' },
    { parva: 'स्वर्गारोहण पर्व', title: 'पांडवों का स्वर्गारोहण',
      events: 'The Pandavas crown Parikshit and set out for the Himalayas with Draupadi; a dog follows them. One by one Draupadi, ' +
        'Sahadeva, Nakula, Arjuna and Bhima fall, and Yudhishthira explains each one\'s single weakness. Indra comes in his ' +
        'chariot for Yudhishthira, who will not enter heaven without the faithful dog; the dog is Dharma himself. Ends as ' +
        'Yudhishthira enters heaven in his own body, and the first face he sees there is Duryodhana\'s.' },
    { parva: 'स्वर्गारोहण पर्व', title: 'युधिष्ठिर की अंतिम परीक्षा',
      events: 'In heaven Yudhishthira finds Duryodhana seated in glory and asks where his brothers and Draupadi are. A divine ' +
        'messenger leads him down a dark, foul path of torment, where voices beg him to stay because his presence eases ' +
        'their pain: they are Karna, Bhima, Arjuna, Nakula, Sahadeva and Draupadi. Yudhishthira refuses to return to ' +
        'heaven and chooses to stay in hell with them. At once the darkness vanishes: Indra and Dharma reveal it was an ' +
        'illusion, a last test, and that he once had to glimpse hell for the half-truth about Ashwatthama. Yudhishthira ' +
        'bathes in the heavenly Ganga, leaves his human body and meets all his family, Karna among them, shining in ' +
        'heaven. Ends the series with Krishna\'s message of dharma and blessings for every listener.' },
  ],
};
