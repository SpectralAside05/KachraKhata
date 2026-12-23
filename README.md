# KachraKhata

**[Try the live app](https://kachrakhata.vercel.app)**

Take a photo of litter on your street, and KachraKhata tells you what it is, which brand's packaging it is, what it's made of and whether it can be recycled.

India's Extended Producer Responsibility (EPR) rules make companies responsible for their packaging waste. KachraKhata turns street photos into simple data about whose packaging ends up as litter, and where.

## What it does
- Identifies up to 8 pieces of litter in a photo, with how sure the AI is about each
- Adds them to a khata (a running list) that you can check, fix, filter by area and clear
- Counts brands, leaving out anything under 60% sure until a person checks it
- Keeps the AI's first reading next to your correction, so you can measure how often it's right
- Exports a CSV report for analysis or to share with a municipal office, school or NGO

## How it works
1. The browser shrinks the photo and sends it to a serverless function (`api/analyze.js`).
2. The function asks Google's Gemini for structured JSON: brand, item, material, recyclability and confidence.
3. If one model is busy, it tries the next.
4. Entries are saved in the user's own browser. KachraKhata doesn't store the photo, only a tiny preview in that browser.

**Built with:** HTML, CSS and JavaScript with no framework, Vercel Functions, Gemini API, OpenStreetMap Nominatim

**Fonts:** Sora and Figtree, both under the SIL Open Font License (see `fonts/`)

## Run it
1. Get a Gemini API key.
2. Import this repository into [Vercel](https://vercel.com).
3. Add an environment variable named `GEMINI_API_KEY`, then deploy.

To run it locally, use `vercel dev`. Never put the key in the code.

## Limitations
- The AI can misread brands and materials, so treat results as a first pass, not proof.
- In a first test on 15 litter items, the AI read the brand correctly on 14. That's a small sample, so accuracy may differ on other litter.
- Exported reports include coordinates, rounded to about 100 metres, if you used "Use my location".
- The sample khata uses made-up brands, not real findings.

Built by Aarush Jha
