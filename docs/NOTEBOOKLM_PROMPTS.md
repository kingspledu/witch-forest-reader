# NotebookLM 통합 영상 제작 가이드 (전체 스토리 1편 완성)

## 1. 한 영상으로 만드는 것이 가능한가? (검토 결과)
- **결론: 매우 적합하고 이상적입니다! (권장)**
- **근거**:
  - 전체 이야기 분량이 **5,068단어**(요약본 기준 A4 8페이지)로 NotebookLM 단일 소스 한도(50만 단어) 대비 **1% 미만**이라 누락 없이 한 번에 이해합니다.
  - NotebookLM **Video Overview(영상 요약)** 기본 길이는 약 **6~10분**으로, **5챕터 전체의 발단 → 전개 → 위기 → 절정 → 결말**과 개그/감동 포인트를 끊김 없이 한 편에 담기 가장 알맞은 호흡입니다.
  - 반대로 챕터별로 5편을 나누면 한 편이 1~2분 정도로 짧아져 흐름이 끊기기 쉽습니다.

---

## 2. NotebookLM 업로드 소스 (딱 2개만!)
1. `00_WitchForest_Character_Visual_Bible.pdf` — 8명 치비 캐릭터 시트, 단체 키 비교 라인업, 마블 인피니티 스톤풍 7개 글자 돌(`C·H·R·I·S·T·MAS`), 해리포터 판타지 배경 5장
2. `WitchForest_Summary_Reader_A4_8p.pdf` — 5챕터 전체 요약 원고 + 명대사 5 + 핵심 단어장 30개

*(두 파일 모두 `https://kingspledu.github.io/witch-forest-reader/downloads/` 에서 바로 다운로드 가능합니다.)*

---

## 3. 커스텀 프롬프트 (복사해서 바로 붙여넣기)

### 🇰🇷 한국어 해설 통합 영상 프롬프트
```text
이 두 개의 PDF 소스(캐릭터 비주얼 바이블 + 8페이지 요약 원고)를 바탕으로 초등학교 3~4학년 학생과 학부모가 함께 웃고 감동하며 볼 수 있는 "마녀의 숲과 일곱 개의 글자 돌" 전체 스토리 통합 해설 영상(1편 완결)을 만들어 주세요.

[구성 순서]
1. 오프닝: 7명의 리딩 클래스 친구들(한별·소윤·효원·시혁·서현·민건·윤우)과 키 차이, 겨울 복장·신발 특징, 마블 인피니티 스톤 느낌의 7개 글자 돌(C·H·R·I·S·T·MAS) 소개
2. Ch.1~2: 김치찌개 얼룩 지도, MAS 3글자 돌 농담, 솔방울 오인 소동, 얼음 꽈당, 오즈의 마법사풍 허당 마녀의 모자 봉크와 보라색 마법 돔 감금
3. Ch.3: 루비 C 스톤 분실과 효원의 자책 → 아무도 탓하지 않고 "우주의 어떤 돌보다 친구가 먼저!"라고 외치는 소윤의 감동 포인트 + 펭귄 다이빙 회수
4. Ch.4~5: 간지럼/음치 오페라 실패 → 따뜻한 우정의 빛으로 마법 돔 폭파 → 발밑의 S·T·하마/냉장고급 무지개 MAS 발견 → CHRISTMAS 완성, 마녀의 항복 퇴장, 오로라 눈송이와 단체 포옹 엔딩
5. 마무리: 이 이야기가 주는 우정 메시지 한 줄 요약 & 핵심 영단어 5개 퀴즈

[톤앤매너]
- 밝고 활기차고 유쾌한 동화 해설 톤 (코믹한 대사는 익살스럽게, 우정·감동 장면은 따뜻하게)
- 시각 스타일은 반드시 소스의 귀엽고 따뜻한 치비 애니 동화풍 & 해리포터 판타지 배경 분위기를 유지하세요.
```

### 🇺🇸 English Full-Story Video Prompt
```text
Create ONE complete, fun, heartwarming full-story video overview (covering all 5 chapters in a single video) of "The Witch's Forest and the Seven Letter Stones" based on the two uploaded PDFs (Character Visual Bible + 8-page Summary Reader), tailored for elementary EFL students (AR ~4.0).

[Structure]
1. Opening: Introduce the 7 friends (Hanbyeol, Soyoon, Hyowon, Sihyeok, Seohyeon, Mingeon, Yoonwoo), their heights and winter outfits, and the 7 glowing cosmic crystal letter stones (C, H, R, I, S, T, and the oversized rainbow MAS stone).
2. Ch.1–2: Kimchi-stew map stain, the "9 letters vs 7 stones" joke, Hyowon's lumpy pinecone mix-up, Mingeon slipping on ice, and the theatrical Wizard-of-Oz-style Witch trapping Hanbyeol, Sihyeok, and Seohyeon in a muffled purple dome.
3. Ch.3: Hyowon drops the ruby C stone and feels guilty—highlight the touching moment when Soyoon reminds everyone that friends matter more than any glowing stone in the galaxy, followed by Hyowon's penguin dive rescue.
4. Ch.4–5: Snowballs, tickles, and off-key opera fail—until warm friendship light shatters the cold dome! Uncover S, T, and fridge-heavy MAS, snap CHRISTMAS together, watch the Witch surrender under an aurora sky, and close with hot cocoa and a giant group hug.
5. Outro: Quick 5-word vocabulary recap and one joyful takeaway lesson about friendship.

[Style & Tone]
- Upbeat, comical, expressive storytelling (playful for slapstick gags, genuinely warm for friendship moments).
- Match the cute chibi anime picture-book style and cozy Harry-Potter-inspired fantasy backgrounds from the Visual Bible.
```
