# Project Blueprint: Smart Civic Accountability & Collaboration Platform
**Target Problem Statement:** SIH26043 (Government of Jharkhand)  
**Concept:** A hybrid of Reddit (public threaded discussions), StackOverflow (reputation & ratings), and GitHub (issue tracking), supercharged by Autonomous AI Agents to hold public figures accountable and crowdsource societal problem-solving.

---

## 1. Core Modules & Sections

### Module 1: The "Public Square" Feed (The Reddit Clone)
* **Description:** The homepage where citizens can scroll through local and national issues. 
* **Features:**
  * **Upvotes/Downvotes:** To gauge public severity and push critical issues to the top.
  * **Threaded Comments:** Citizens can debate, provide extra context, or offer grassroots solutions.
  * **Tagging System:** Users can tag specific organizations (e.g., `@PWD_Jharkhand`, `@Local_MLA`).

### Module 2: Issue Reporting & AI Verification (The Gatekeeper)
* **Description:** The submission flow for a new issue.
* **Features:**
  * **Multimedia Upload:** Support for images and short videos explaining the issue.
  * **Deepfake / AI Detection (Crucial):** An automated pre-processing step that scans the media to ensure it is not AI-generated, preventing fake news or political sabotage.
  * **Auto-Categorization:** AI reads the text/video transcript and automatically assigns categories (e.g., *Infrastructure, Education, Healthcare*).

### Module 3: Autonomous Escalation & Outreach (The Agentic AI)
* **Description:** The system that takes a verified issue and actively pushes it to the responsible authorities.
* **Features:**
  * **Entity Resolution:** AI determines who exactly should be held accountable (e.g., determining the specific municipality based on geolocation).
  * **Automated Social DMs:** The software autonomously sends a direct message via Twitter/X or email to the responsible party, news channels, and local influencers with a link to the issue thread.
  * **Transparent Feedback Loop:** When the politician/org replies to the DM, the AI agent automatically posts their reply as a "Verified Response" inside the public thread.

### Module 4: Public Profiles & Dynamic Reputation (The StackOverflow Element)
* **Description:** Auto-generated profile pages for MLAs, Ministries, Universities, and News Channels.
* **Features:**
  * **Dual Rating System:** 
    1. *Public Rating* (based on upvotes and sentiment).
    2. *AI-Computed Rating* (based on average issue resolution time, actual work done, and cross-referencing local news websites).
  * **Proof Links:** Ratings are justified with hyperlinks to resolved issues or news articles to ensure zero spam/fake reviews.

### Module 5: Government Scheme Recommender (The Instant Helper)
* **Description:** A RAG-based AI that assists the user immediately after they post an issue.
* **Features:**
  * If a citizen complains about lacking funds for a tractor, the AI instantly replies in the thread: *"Based on your issue, you might be eligible for the PM-KISAN scheme. Here is the application link."*

---

## 2. Development Workflow: Prototype vs. Future Versions

### Stage 1: The SIH Prototype (MVP - 36-48 Hours)
*In a hackathon, you must fake it till you make it. Do not waste time on real social media API approvals.*
1. **Mock Social Media API:** Build a fake internal API that simulates sending a DM to Twitter and receiving a simulated reply. 
2. **Core MERN App:** Working login, posting an issue, upvoting, and a functional comment section.
3. **Mock Deepfake Detection:** Connect to an open-source HuggingFace model or just hardcode a visually impressive "Scanning for Deepfakes... Passed!" animation that relies on a basic metadata check for the demo.
4. **Basic RAG Agent:** A vector database loaded with just 10-15 government schemes to prove the concept works.
5. **Static Public Profiles:** Hardcoded profiles for 3 politicians and 2 universities to demonstrate the rating system visually.

### Stage 2: Post-Hackathon (Version 2 for Real-World Deployment)
1. **Real API Integrations:** Official Twitter API integration, WhatsApp Business API for DMs.
2. **Live News Scraping:** Python spiders actively crawling local news sites for mentions of the politicians to adjust their AI rating dynamically.
3. **Advanced Multimodal AI:** True video analysis that can watch a user's uploaded video and extract the text transcript to identify the exact pothole or broken bridge.
4. **Mobile App:** Porting the React frontend to React Native for mass citizen adoption.

<br><br>
<br><br>

---
---

# 🚀 TEAM EXECUTION PLAN (By Stage)
*This section dictates exactly what Shaurya, Kaustubh, Naina, Palak, and Prem will do during the hackathon to ensure zero overlap and maximum speed.*

## PHASE 1: Setup & Architecture (Hours 1 - 4)
* **Prem (AI Tooler / Orchestrator):** Generates the database schema (JSON structure), API endpoints list, and React component tree using AI. Sets up the GitHub repo and standardizes the coding format. Generates the Figma/UI layout inspiration.
* **Kaustubh (Backend MERN):** Initializes the Node.js/Express server. Sets up MongoDB schemas for `Users`, `Issues`, `Comments`, and `Profiles`.
* **Shaurya (Frontend MERN):** Initializes the React/Next.js app. Sets up Tailwind CSS and builds the Navbar and routing (Home, Profile, Create Issue).
* **Naina (Data Analyst):** Curates a dataset of 20-30 fake societal issues (with mock photos) and 10 real government schemes. Formats them into CSV/JSON to feed into the database so the app isn't empty.
* **Palak (Agentic AI):** Sets up the Python/FastAPI microservice for AI tasks. Initializes LangChain/LlamaIndex and connects it to a local/cloud LLM. 

## PHASE 2: Core Feature Development (Hours 4 - 16)
* **Kaustubh:** Builds the CRUD APIs—`POST /issue`, `GET /feed`, `POST /comment`, `POST /upvote`. 
* **Shaurya:** Builds the "Reddit Feed" UI. Connects the frontend to Kaustubh's APIs so users can actually post and view issues.
* **Palak:** 
  1. Builds the **RAG Scheme Recommender**. (Takes Naina's gov scheme data, creates embeddings, and writes a function that takes an issue text and returns a matching scheme).
  2. Builds the **Deepfake Mock Validator** endpoint.
* **Naina:** Writes a Python script for the **Dual Rating Algorithm**. (A script that takes an MLA's resolved issues, calculates a score out of 100, and returns a JSON payload with the rating and "Proof Links").
* **Prem:** Uses AI to build a "Mock Twitter API" (a simple Express route that takes a DM request, waits 10 seconds, and fires back a fake response like *"Thank you, the municipality will look into this pothole"*). 

## PHASE 3: AI Integration & "The Magic Loop" (Hours 16 - 28)
* **Kaustubh:** Connects the Node backend to Palak's Python AI microservice. When a user posts an issue, Node sends it to Palak's FastAPI -> Palak returns the Gov Scheme -> Node saves it as an auto-comment.
* **Palak:** Builds the **Agentic Escalation workflow**. Uses an LLM to read the issue, decide which Mock Profile to DM, and hits Prem's Mock Twitter API.
* **Shaurya:** Builds the "Public Profile Pages" (The StackOverflow part). Visualizes the rating system (using progress bars/charts) using the algorithm data Naina created.
* **Naina:** Refines the rating algorithm to include simulated "News Sentiment". Generates graphs/analytics for the Admin Dashboard (e.g., "Issues solved in Jharkhand this week").
* **Prem:** Writes all the frontend copy (text). Uses AI to generate a highly polished presentation (Pitch Deck) explaining the architecture, the problem solved, and the business model.

## PHASE 4: Polish, UI/UX, & Pitch Prep (Hours 28 - 36)
* **Shaurya & Kaustubh:** Fix all UI bugs. Add loading spinners (especially for the AI verification steps so judges see the "AI thinking" process). Ensure responsive design.
* **Palak:** Fine-tunes the LLM prompts so the automated DMs and summary messages sound highly professional and strictly formatted.
* **Naina:** Finalizes the analytics dashboard, ensuring the data visualizations look complex and impressive for the judges.
* **Prem:** Acts as the Quality Assurance (QA) tester. Tries to break the app, reports bugs. Finalizes the pitch deck and rehearses the demo flow to ensure it perfectly hits the 3 core features (Deepfake check -> Auto-DM -> Reputation update). 
