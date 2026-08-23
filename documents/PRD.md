# Product Requirements Document (PRD)
**Project Name:** Janta Media  
**Target Problem Statement:** SIH26043 (Crowdsourcing societal challenges)  
**Document Status:** Draft / V2.0 (Optimized for AI Context & Developer Handoff)

*Note for AI Code Generators: This document outlines the complete architecture, workflows, and feature requirements for "Janta Media". Please use this as the absolute source of truth when generating schemas, components, or API routes.*

---

## 1. The Core Concept
**What is the specific problem we are solving?**
We are solving **SIH26043: A digital platform to crowdsource societal challenges**. Currently, government grievance portals are "black boxes" lacking public transparency, while social media is chaotic and prone to fake news. 

**The Solution (Janta Media):** We are building a civic accountability network that combines the public threading of **Reddit**, the reputation engine of **StackOverflow**, and the issue-tracking of **GitHub**. It allows citizens to post local issues, uses Agentic AI to verify the media (preventing deepfakes), and autonomously sends Direct Messages (DMs) to responsible authorities to force accountability.

## 2. Target Audience
**Who will be using this website and app?**
1. **Citizens:** The primary users who will capture photos/videos of civic issues (potholes, water leaks), post them to the platform, and upvote/comment on issues affecting their community.
2. **Public Officials & Politicians (MLAs, Municipalities):** Will use the platform to track their "Trust Score", view verified issues in their constituency, and publicly reply to citizens to prove they are working.
3. **Journalists & News Agencies:** Will browse the platform to find trending, pre-verified local issues to cover in the news.

## 3. Core Workflows
**What are the main actions users will take on the site?**

* **Workflow 1: Issue Reporting (Citizen)**
  User logs in $\rightarrow$ Clicks "Report Issue" $\rightarrow$ Uploads a photo/video and adds a description + location $\rightarrow$ Submits.
* **Workflow 2: AI Gatekeeping (System)**
  Issue submitted $\rightarrow$ Python AI Microservice scans media for deepfakes $\rightarrow$ If authentic, issue is published to the public feed $\rightarrow$ AI immediately suggests any existing Government Schemes (RAG) that might solve the issue.
* **Workflow 3: Community Engagement (Citizen)**
  User scrolls the feed $\rightarrow$ Clicks on an issue $\rightarrow$ Upvotes the issue $\rightarrow$ Adds a comment or tags a specific organization.
* **Workflow 4: Autonomous Escalation (System)**
  Issue reaches a certain upvote threshold (e.g., 50 upvotes) $\rightarrow$ AI agent identifies the responsible authority $\rightarrow$ AI autonomously sends a DM on social media to the authority $\rightarrow$ If authority replies, AI posts the reply back into the web thread.

## 4. Feature Requirements

### Must-Have Features (For the Hackathon MVP)
* **User Authentication:** Secure JWT login/signup for citizens and official verified accounts.
* **Reddit-Style Public Feed:** A home page feed sorted by "Trending", "Newest", and "Resolved".
* **Deepfake / AI Media Verification:** A system (or mock system for demo) that validates uploaded images before posting.
* **Agentic DM Escalation:** An AI agent that simulates sending a DM to a public official and posting their reply to the thread.
* **Reputation Engine:** An auto-calculated "Trust Score" (0-100) for public profiles based on issues resolved vs. issues escalated.
* **Government Scheme Recommender (RAG):** AI chatbot functionality that suggests relevant schemes based on the issue description.

### Nice-to-Have Features (If time permits)
* **Real Twitter/X API Integration:** Actually sending real DMs rather than simulating them.
* **Live News Scraping:** Python spiders crawling local news sites for mentions of the MLA to dynamically adjust their Trust Score.
* **Mobile Push Notifications:** Alerting citizens when an authority replies to their thread.

## 5. Pages Required (Web Portal)
A list of the core web pages we need to build for the React frontend:

1. **Landing Page (`/`):** A public view showcasing the mission, a live counter of issues resolved, and a sneak peek at trending local issues.
2. **Authentication (`/login` & `/signup`):** Forms for standard user login and a special flow for "Claiming an Official Profile."
3. **Main Feed / Home (`/feed`):** The Reddit-style feed containing issue cards (Title, Image, Upvote count, Tags).
4. **Issue Detail Page (`/issue/:id`):** The full thread view. Shows the media, the "AI Verified" badge, the original description, automated AI comments (Scheme Recommender & Escalation updates), and citizen comments.
5. **Public Profile Page (`/profile/:id`):** The StackOverflow-style report card for a politician/org. Shows their Trust Score, a progress bar of resolved issues, and a history of their activity.
6. **Create Issue Modal/Page (`/create`):** The form to upload media, provide a description, and pinpoint a location.
7. **Official Dashboard (`/dashboard`):** A private view for verified politicians to see all issues currently escalated to them and reply to them directly.

## 6. Tech Stack & Database
**Preferred Frameworks & Languages:**

* **Web Frontend (Website):** `React.js` (or `Next.js`) styled with `Tailwind CSS`.
* **Mobile Frontend (Android App):** `React Native` (managed via `Expo`) sharing UI logic with the web app.
* **Core Backend API:** `Node.js` with `Express.js`. This will serve as a centralized REST API for BOTH the Web and Android apps.
* **AI Microservice:** `Python` using `FastAPI`. This separate server will handle the LangChain/LlamaIndex agents, RAG pipelines, and HuggingFace Deepfake verification models.
* **Database:** `MongoDB`. Preferred for its flexible JSON-like document structure, which is perfect for storing highly nested threaded comments, dynamic issue tags, and user profiles.
