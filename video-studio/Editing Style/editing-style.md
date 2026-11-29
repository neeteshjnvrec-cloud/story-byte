# Editing style sheet

Derived from the 3 reference reels in `References/` (Hindi mythology explainers: Garuda Puran, Urmila/Lakshman, Hari-Har Milan). Measured with ffprobe/ffmpeg plus contact sheets; confidence notes at the end.

## Format
- 1080x1920 (9:16), 30 fps, H.264 + AAC (44.1-48 kHz, low bitrate), ~-17 to -18 dB mean, peaks ~0 dB (loud, compressed voice).
- Length 73 s, 103 s, 181 s. The sweet spot is 70-110 s; 180 s is the upper limit.
- Language: Hindi, Devanagari captions. Narration is a single voice-over with no on-camera person.

## Visual language
- Flat 2D vector / paper-cut cartoon characters on simple layered backdrops (mountains, temple hall with pillars and a bunting strip, night sky with stars, ocean, city skyline).
- Characters are low-animation: they hold a pose and get small motions (arm raise, head tilt, ring glow, bob), not full cycles.
- One scene = one backdrop + 1-3 characters + 0-3 floating "prop" cards (calendar, clock, scroll, mirror box).
- Camera: fixed, locked-off. Movement comes from scale pops and parallax on elements, with zoom-in on a character for a reveal (e.g. Garuda zoom + motion blur).
- Scene length: 3-8 s per backdrop. Within a scene, a new visual element or caption appears about every 0.7-1.5 s, so something on screen changes constantly.

## Cuts and transitions
- No hard-cut flashes; almost no detected scene cuts (threshold 0.3 found none). Changes are dissolves / wipes / slide-ins between backdrops.
- Hook scene (first 3-5 s) is a bare, dark, high-contrast frame: a huge number or word ("13", "क्यों?", "साल में सिर्फ़ एक रात") + a glow orb + a question mark.
- Dramatic reveals: radial sunburst background (rays) with a big title ("हरिहर मिलन !"), then a sepia/tint wash to end the beat.
- Crossed-out words (red X over "स्वर्ग / नरक") to show a negation.

## Captions (the main edit device)
- Position: top third (about y 12-20% of the frame), centered, 1-2 lines, never over the character.
- Font: heavy rounded Devanagari sans (looks like Hind/Mukta/Poppins-Devanagari Bold), white, with a black stroke/drop shadow.
- Karaoke cursor (measured at 6 fps): the **whole caption chunk appears at once**, then a **red rounded box moves word by word** onto the word being spoken, about 0.17-0.33 s per word. The red box is the spoken-word cursor, not an emphasis marker.
- Emphasis: key nouns (names, numbers, places) are **gold/yellow** (about #F5C542) for the whole time the chunk is on screen, 1-3 per chunk. When the cursor reaches a gold word, it becomes white on red.
- Chunks of 1-2 lines (up to about 7 words, broken at punctuation). The next chunk replaces the old one in a hard swap: no fade, no scroll.
- "Title card" text: a second, larger gold glowing heading in the middle of the frame (e.g. "संवाद", "यमदूत", "वैकुंठ चतुर्दशी"), which names the concept currently being spoken. Sometimes with a sub-label in smaller white text below ("आधी रात · महाकाल की सवारी").
- Label chips: rounded pills with a coloured fill + gold border (blue "14 साल नींद नहीं", pink "स्त्री का मुख नहीं", green "अन्न नहीं", "+3 दिन"). Stack vertically as the list is spoken.

## Motion / animation (measured at 6 fps on 4-second windows)
- Characters are flat paper-cut vectors that stay in place. "Talking" is a small body bob plus a gesture: one arm rises and falls over about 0.5 s while the line is spoken.
- Title cards pop in: they scale from small to full size in about 0.3 s with a slight overshoot ("कार्यभार वापस" grew over 2 frames), then hold.
- Props travel to show an action, e.g. the globe moves from Shiva's hand to Vishnu's in about 0.7 s with a glow following it.
- Chips slide in one by one as each item is spoken and stay stacked.
- Ring/glow pulses on the active object (soft radial light behind it).
- No camera shake, no fast zoom cuts. The occasional slow zoom-in sits on a reveal (Garuda zoom + blur).
- Pace: the karaoke cursor gives constant motion, and a new visual element arrives about every 1-1.5 s.

## Structure of a reel (template)
1. **Hook (0-5 s):** question or shocking number, one big visual.
2. **Setup (5-20 s):** introduce who/where in 1-2 scenes, name the concept in a gold title.
3. **Reveal / story (20-80%):** one idea per scene, list items as stacked chips.
4. **Payoff (last 10 s):** the answer / the moral, ending on a warm sunburst or glow frame.
5. **No outro card**: the reel just ends; the watermark carries the channel.

## Persistent overlay
- Bottom-center watermark: YouTube play icon + channel name in white caps, small (about 4% of height), above the safe zone. Present for the whole video.

## Voice-over (measured from the audio)
- One **male narrator** in all three reels: median pitch 97, 134 and 162 Hz, with a wide expressive range (10th-90th percentile spans about 2.5x, e.g. 100-276 Hz). This is dramatic storytelling with rising questions and falling reveals, not a flat reading.
- Dense delivery: about 3.7-4.8 syllable peaks per second, speech active about 60 % of the time, and almost no pauses longer than 0.4 s (0-2 per reel). Short breaths only at sentence ends.
- Loud, close-mic, compressed: mean about -17 to -18 dB, peaks at 0 dB.
- Music sits low or not at all under the voice; no obvious SFX.
- For StoryByte: the pipeline's male Hindi voice is `hi-IN-MadhurNeural` (edge-tts, `scripts/lib/narrate.js`), with Sarvam `shubh` and Gemini `Charon` as backups. Use Madhur at about +5-10 % rate and punctuate the script for questions (?) and "…" pauses so the TTS rises and falls like the reference.

## Confidence
- Measured: resolution, fps, duration, loudness, silence, scene-cut count.
- Read from contact sheets (1 frame per 1.5 s): layout, colours, caption styling, scene structure.
- Voice: pitch and pace come from signal analysis, not listening; confirm timbre and any music by ear.
- Not measured: the exact caption font.
