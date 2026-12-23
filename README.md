# KachraKhata

Take a photo of litter on your street, and KachraKhata tells you what it is, which brand's packaging it is, what it's made of and whether it can be recycled.

India's Extended Producer Responsibility (EPR) rules make companies responsible for their packaging waste. KachraKhata turns street photos into simple data about whose packaging ends up as litter, and where.

## What it does
- Identifies up to 8 litter items in a photo, with a confidence score for each
- Ranks brands by area, leaving out anything below 60% confidence
- Suggests how to dispose of each item
- Exports a CSV report to share with a municipal office, school, RWA or NGO

## How it works
1. The browser shrinks the photo and sends it to a serverless function (`api/analyze.js`).
2. The function asks Google's Gemini for structured JSON: brand, item, material, recyclability and confidence.
3. If one model is busy, it tries the next.
4. Results are saved in the user's own browser. The app doesn't store photos.

**Built with:** HTML, CSS, JavaScript, Vercel Functions, Gemini API, OpenStreetMap Nominatim

## Run it
1. Get a Gemini API key.
2. Import this repository into [Vercel](https://vercel.com).
3. Add an environment variable named `GEMINI_API_KEY`, then deploy.

To run it locally, use `vercel dev`. Never put the key in the code.

## Limitations
- The AI can misread brands and materials, so treat results as a first pass, not proof.
- Accuracy hasn't been measured on a labelled set of photos yet. That's the next step.
- Exported reports include coordinates if you used "Use my location".
- "See an example" loads demo data, not real findings.

Built by Aarush Jha
