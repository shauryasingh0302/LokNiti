# Design System & UI/UX Preferences
**Project:** Janta Media  
**Theme:** "Modern Civic Editorial" (A blend of high-trust editorial elegance, approachable community vibes, and clean tech-minimalism)

---

## 1. Core Visual Philosophy
Based on the provided references, the UI for Janta Media needs to break away from "boring government portals." It should feel **trustworthy and authoritative**, yet **highly approachable, community-driven, and modern**. 

We are synthesizing four distinct vibes from the references:
1. **The Editorial Trust (Baba reference):** Soft, calming gradients, elegant Serif fonts, and clean, high-contrast layouts.
2. **The Community Grid (plm reference):** Subtle graph-paper/blueprint backgrounds, soft pastel cards, and playful pill-shaped buttons that invite interaction.
3. **The Bold Accents (Luna reference):** Wavy section dividers, ticker-tape banners, and bold sticker-like badges for "AI Verified" or "Resolved" tags.
4. **The Tech Minimalism (Pantom reference):** High whitespace, strict grid alignments, and monochromatic `+` patterns to signify data, reputation, and AI elements.

---

## 2. Typography System (Varied yet Consistent)
To achieve a unique, mixed-typography look, we will use three distinct font families. This creates a beautiful hierarchy between "Storytelling" (the issues), "Functionality" (the app interface), and "Data" (the reputation/AI).

* **1. Display / Main Headers (The Editorial Voice)**
  * **Font Ideas:** *Instrument Serif, Playfair Display, or PP Editorial New*
  * **Usage:** Main page titles, Landing page hero text, and the titles of Civic Issues.
  * **Vibe:** Gives weight, seriousness, and journalistic authority to the issues citizens are raising.
* **2. Body & UI Elements (The Functional Voice)**
  * **Font Ideas:** *Satoshi, DM Sans, or Inter*
  * **Usage:** Paragraphs, comment threads, button text, and navigation menus.
  * **Vibe:** Clean, highly readable, and neutral. Ensures long Reddit-style threads are easy to read.
* **3. Tags, Metadata & AI Specs (The Tech Voice)**
  * **Font Ideas:** *Space Mono or JetBrains Mono*
  * **Usage:** "AI VERIFIED" badges, timestamps (e.g., *2 mins ago*), PS Numbers, and Trust Scores (e.g., `SCORE: 94/100`).
  * **Vibe:** Adds a subtle "GitHub/Hacker" aesthetic to the technical/verification parts of the app.

---

## 3. Color Palette

* **Backgrounds:** 
  * **Primary Base:** Off-white / Cream (`#F9F9F6`) — easier on the eyes than pure white.
  * **Hero Sections:** Soft, surreal gradients (like the sky-blue to sunset-pink in the Baba reference) or muted pastel green (`#C2D5A8` from the plm reference) for community landing pages.
* **Primary Text & Cards:**
  * **Text:** Deep Ink / Almost Black (`#1A1A1A`) and Deep Trust Blue (`#1C355E`).
  * **Cards:** Pure White (`#FFFFFF`) with soft, diffuse shadows to make them pop off the cream/grid backgrounds.
* **Accents & Badges:**
  * **Success/Resolved:** Mint Green (`#88D4AB`) — used for "Issue Resolved" tape banners.
  * **Urgent/Community:** Soft Coral/Pink (`#F4A8B6`) — used for high-upvote issues.
  * **AI/System Actions:** Muted Lavender/Purple (`#A495D1`) — used whenever the Agentic AI takes an action (like auto-replying).

---

## 4. UI Components & Styling

### 4.1 Background Textures & Dividers
* **Blueprint Grids:** Use a very faint graph-paper grid pattern on the background of the "Public Square" feed. It symbolizes infrastructure, building, and transparency.
* **Scalloped / Wavy Dividers:** Instead of straight horizontal lines separating the landing page sections, use bold wavy borders (from the Luna reference) to make the page feel dynamic and less rigid.

### 4.2 Issue Cards (The Reddit Feed)
* **Shape:** Rounded rectangles (border-radius: `16px`).
* **Visuals:** The uploaded image/video sits at the top. 
* **Badges:** Floating sticker-style badges (pill-shaped) overlap the image. Examples: 
  * `[ ✓ AI VERIFIED ]` (in Monospace font, Lavender background).
  * `[ 🏛️ ESCALATED ]` (Mint green background).

### 4.3 Buttons & Interactive Elements
* **Primary Buttons:** Pill-shaped, flat colors, with a subtle hover effect (e.g., changing from Deep Blue to Pastel Green).
* **Typography in Buttons:** Always Sans-Serif, all lowercase or Title Case (e.g., `Join the discussion` or `upvote`).

### 4.4 The AI & Data Visualizations (Pantom Influence)
* When displaying a politician's "Trust Score", use a brutalist, minimalist approach. Use grids of plus symbols (`+ + + + +`) where the filled/colored pluses represent issues solved, and grey pluses represent pending issues. It looks highly technical and visually striking.

---

## 5. Page-by-Page Vibe Guide

1. **Landing Page:** 
   * **Vibe:** Artistic, trustworthy, editorial. 
   * **Design:** Large Serif headline ("Civic Accountability, Redefined."). A beautiful sky gradient background with floating, rounded cards showing "real" issues being resolved in real-time.
2. **The Public Square (Main Feed):** 
   * **Vibe:** Structured, engaging, graph-paper aesthetic. 
   * **Design:** Grid background. A clean, masonry or single-column feed of issue cards. Lots of whitespace. Badges popping with pastel colors.
3. **Public Profile (Reputation Page):** 
   * **Vibe:** Data-heavy but beautiful (like a GitHub profile mixed with a magazine). 
   * **Design:** Deep blue header card for the Politician/Org. Monospace fonts displaying their stats. A timeline of their resolved issues separated by wavy divider lines. 
4. **Issue Thread (Detail Page):** 
   * **Vibe:** Clean and conversational.
   * **Design:** The main issue is a large white card. The automated "AI DMs" and "Scheme Recommendations" are highlighted in lavender boxes with a small robot/sparkle icon to distinguish them from regular human comments.
