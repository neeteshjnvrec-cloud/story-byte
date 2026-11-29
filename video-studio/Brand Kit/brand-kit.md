# Brand kit

Style taken from the 3 reference reels. The reels carry another channel's watermark ("ANTARMAN KATHA"): we copy the look, **not** their name, logo or characters. Use our own channel name where the watermark goes.

**Channel: StoryByte.** Watermark text is `STORYBYTE` (bottom-center, same size and position as the reference). Edits made here are for StoryByte's Hindi reels, which the content pipeline in `scripts/lib/video-scenes.js` also renders, so keep the palette, caption look and safe zones compatible with it.

## Palette (approximate, sampled by eye from frames)
| Role | Colour | Hex |
|---|---|---|
| Night sky base | deep indigo | #140F3A |
| Night sky glow | purple | #4B2A86 |
| Ocean / water | royal blue | #26478C |
| Dusk / palace warm | terracotta | #B5523B |
| Desert / ground | sand | #D9A760 |
| Temple wood | brown | #8A4A22 |
| Krishna/Vishnu skin | blue | #3F5FC8 |
| Dhoti, crowns, accents | marigold gold | #F2C230 |
| Caption highlight | gold | #F5C542 |
| Karaoke cursor (box behind the spoken word) | red | #D02828 |
| Chip fills | blue #3B4FA3, pink #A8366B, green #2F7A3A, each with a gold (#F2C230) border |
| Text | white #FFFFFF with black stroke |

Rules: dark, saturated backgrounds (night purple/indigo) for mystery/supernatural, warm terracotta/sand for epic/royal, sunburst cream-orange for celebration. Gold is the single accent for anything important.

## Typography
- Captions: heavy Devanagari sans, bold, white, 2-3 px black outline + soft shadow, about 54-60 px at 1080 wide. Free options: Hind Bold, Mukta ExtraBold, Poppins (Devanagari) Bold, Noto Sans Devanagari Black.
- Title cards: same family, larger (about 90-110 px), gold with a warm glow; on sunburst scenes use dark maroon (#7A1F1F) text.
- Latin watermark: bold caps sans, white.

## Layout / safe zones (1080x1920)
- Caption block: y about 230-420.
- Title card: y about 480-640.
- Characters: lower half, y about 850-1650.
- Watermark: centered at y about 1795 (keep the bottom 12% free of other content for platform UI).
- Side margins 60 px.

## Characters (illustration rules)
- Draw characters flat, in this style. Don't use the realistic painted portraits in `assets/deities/` for these reels: they clash with the paper-cut look. Use them only to check iconography (Ram blue skin + bow, Lakshman fair + bow, Ravana ten heads + red armour).
- Flat vector, geometric limbs, no outlines, subtle two-tone shading on cloth.
- Deities: blue skin, gold crown, gold sash, yellow dhoti. Sages: white beard + topknot, orange dhoti. Demons/messengers: dark purple bodies with horns, bright eyes.
- Backdrops: layered flat shapes (mountains, pillars + bunting, skyline with lit windows, stars as white dots).
- Props: simple icon cards (calendar with red top, clock, scroll labelled "रहस्य").

## Voice and tone
- Voice-over: male Hindi narrator, dramatic and expressive, dense with almost no pauses (see the Editing Style sheet). StoryByte voice: `hi-IN-MadhurNeural` at about +5-10 % rate.
- Hindi, conversational, curious, questions first ("क्यों?", "क्या वो तुरंत स्वर्ग या नरक चली?"), short sentences, a reveal each beat, authoritative closing line citing the text (Purana/Ramayana).
- Emotional register: wonder and gentle shock, never fearful or preachy.

## Approved changes log
_(Claude appends every approved edit decision here.)_
- Draft 1, beat 1 approved: caption "रावण मर रहा था… और राम ने लक्ष्मण से कहा: "जाओ, उससे सीखो।""; bg night; motion: काले फ्रेम से शुरुआत, "अंतिम क्षण" 0.25 से. में उछलकर आता है, रावण पर धीरे ज़ूम-इन; transition: कोई नहीं (शुरुआत).
- Draft 1, beat 2 approved: caption "क्यों? क्योंकि रावण सिर्फ़ राक्षस नहीं था। वो महा-ज्ञानी था,"; bg glow; motion: "क्यों?" बड़ा उछलकर आता है; हर शब्द बोलते ही गोली नीचे-से-ऊपर जुड़ती है; transition: घुलना (डिज़ॉल्व) 0.4 से..
- Draft 1, beat 3 approved: caption "राम बोले: "जब ऐसा ज्ञानी संसार छोड़ता है, तो उसका ज्ञान भी चला जाता है।""; bg dusk; motion: राम बोलते हुए हल्का हिलते हैं; गोला राम के हाथ से उठकर फीका पड़ता है; transition: घुलना 0.4 से..
- Draft 1, beat 4 approved: caption "रावण ज़मीन पर पड़ा था, साँसें धीमी, पर आँखों में अब भी तेज़।"; bg battlefield; motion: लक्ष्मण बाएँ से फिसलकर आते हैं; "तेज़" पर रावण की आँखें चमकती हैं; transition: बाएँ खिसकना 0.3 से..
- Draft 1, beat 5 approved: caption "लक्ष्मण उसके सिर के पास खड़े हो गए: "लंकेश, मुझे सीख दीजिए।""; bg battlefield; motion: "सिर के पास" गोली तीर के साथ उछलती है; लक्ष्मण बोलते हुए हिलते हैं; transition: उसी दृश्य में.
- Draft 1, beat 6 approved: caption "रावण ने कुछ नहीं कहा। लक्ष्मण लौट आए।"; bg night; motion: सब कुछ 30% धुँधला, "…" 1 से. में उभरता है, लक्ष्मण बाहर जाते हैं; transition: अँधेरे में फ़ेड 0.5 से..
- Draft 1, beat 7 approved: caption "राम ने पूछा, "क्या सीखा?" लक्ष्मण बोले: "वो तो कुछ बोले ही नहीं।""; bg palace; motion: "?!" ठप्पा उछलता है; जो बोल रहा है वही हल्का हिलता है; transition: घुलना.
- Draft 1, beat 8 approved: caption "राम मुस्कुराए: "गुरु के सिर के पास नहीं, चरणों में खड़े होते हैं।""; bg sunburst; motion: पुरानी गोली पर लाल ✗ गिरता है, सुनहरा शीर्षक उसकी जगह लेता है; transition: सूर्य-किरण वाइप.
- Draft 1, beat 9 approved: caption "लक्ष्मण फिर गए। इस बार रावण के पैरों के पास, हाथ जोड़कर।"; bg battlefield; motion: लक्ष्मण पैरों की तरफ़ जाते हैं; गोली लाल से सुनहरी होती है; transition: दाएँ खिसकना.
- Draft 1, beat 10 approved: caption "पहली सीख: "शुभ काम में देर मत करना।""; bg night; motion: बड़ा सुनहरा "1"; आधी सीढ़ी ऊपर बनती है और रुक जाती है; transition: घुलना 0.4 से..
- Draft 1, beat 11 approved: caption "दूसरी सीख: "शत्रु को कभी छोटा मत समझना।""; bg night; motion: 1 → 2 अंक पलटता है; छोटी परछाइयाँ बढ़कर रावण से बड़ी हो जाती हैं; transition: उसी दृश्य में, अंक पलटना.
- Draft 1, beat 12 approved: caption "तीसरी सीख: "अपना राज़ किसी को मत बताना।""; bg night; motion: तीसरी गोली गिरती है, पत्र पर ताला लगता है; "भाई" पर विभीषण की परछाईं उभरती है; transition: उसी दृश्य में, अंक पलटना.
- Draft 1, beat 13 approved: caption "इतना कहकर रावण ने आँखें बंद कर लीं।"; bg night; motion: धीरे-धीरे विनेट बंद होता है; रावण की आँखों की चमक बुझती है; transition: फ़ेड.
- Draft 1, beat 14 approved: caption "जिसने सोने की लंका बनाई, वो आख़िर में तीन बातें छोड़ गया।"; bg lanka; motion: लंका का क्षितिज फीका होता है, तीन गोलियाँ एक में सिमटती हैं; transition: घुलना 0.5 से..
- Draft 1, beat 15 approved: caption "ज्ञान उसी को मिलता है, जो झुकना जानता है।"; bg sunburst; motion: किरणें धीरे घूमती हैं; शीर्षक एक बार चमकता है; transition: सूर्य-किरण वाइप.
- Draft 1, beat 16 approved: caption "आपको इनमें से कौन सी सीख सबसे ज़रूरी लगी? कमेंट में बताइए।"; bg sunburst; motion: तीनों अंक एक-एक कर उछलते हैं, फिर STORYBYTE वॉटरमार्क धड़कता है; transition: अंत.
- Draft 1, beat 17 approved: caption "ऐसी और कहानियों के लिए, प्ले स्टोर से स्टोरीबाइट ऐप डाउनलोड करें।"; bg night; motion: ऐप आइकन उछलकर आता है, फिर "Google Play" गोली नीचे से खिसकती है; वॉटरमार्क धड़कता है; transition: घुलना 0.3 से..
