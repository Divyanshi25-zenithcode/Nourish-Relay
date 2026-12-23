![NourishRelay logo](./public/logo.svg)

# NourishRelay

**Rescue food. Deliver hope.**

Connecting food businesses with NGOs and shelters to redistribute surplus edible food.

![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-285943?logo=node.js&logoColor=white)
![JavaScript ES modules](https://img.shields.io/badge/JavaScript-ES%20Modules-F4A261)
![HTML5](https://img.shields.io/badge/HTML5-HTML-E67E46?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-Styles-285943?logo=css3&logoColor=white)
![Storage: localStorage](https://img.shields.io/badge/Storage-localStorage-A8C7A0)

![Prepared meals in containers on a wooden table](./public/images/meal-banner.png)

---

## 1. Problem statement

Restaurants, hotels, cafes and supermarkets sometimes have edible food left after service. Donating it can be difficult when staff must find a nearby organization, communicate pickup times and share storage or allergen information quickly. Shelters and community groups also need a practical way to discover food that fits their needs and arrange collection before the deadline.

## 2. Our solution

NourishRelay provides a shared food-rescue workflow. Donors publish surplus-food listings with pickup and handling details. NGOs browse listings, request a donation and track its status. Donors review requests, reserve a donation for one organization and mark it collected after handover.

**This repository is a local, browser-storage demo.** Accounts, listings, requests, connections and notes are stored in the browser on the current device and origin. Separate browsers or devices do not share data.

## 3. Key features

| Feature | Implemented experience |
| --- | --- |
| Interactive food banner | Full-width meal photograph with a centered brand heading and tagline. |
| Cursor-reactive heading | Individual letters move gently away from a fine pointer and spring back. |
| Honeycomb background | Canvas-drawn edge patterns and a fading cursor glow behind content, outside the banner. |
| Donor dashboard | Create, preview, edit and cancel listings, review requests, accept one request and mark a pickup collected. |
| NGO dashboard | Browse and request food, track requests and view collection history. |
| Administrator dashboard | Review organizations, verify registrations, manage listings and review reported listings. |
| Smart Rescue Assistant | **Nourish Guide** offers guided form tips, pickup guidance, dashboard navigation and searches of current local listings. Responses are rule-based. |
| Donation Quick Preview | Desktop side panel and mobile bottom sheet with food, pickup, storage, allergen and dietary details. Escape, close and backdrop dismissal are supported. |
| Rescue Priority Meter | Live deadline countdown and green, orange or red priority indicators. Expired listings cannot be requested. |
| Interactive Food Selector | Keyboard-accessible illustrated category cards with category-specific detail prompts. |
| Thank-You Notes | The receiving NGO can send a personalized note after collection. Both parties can view it and download a PNG rescue card. |
| Scroll Storytelling | Five original SVG stages trace a meal from preparation to community distribution. |
| Animated Logo | Plate, heart and circular arrows animate on entry and settle after the opening motion. |
| Before-and-After Slider | A draggable, keyboard-accessible comparison of plated food and packed meals. |
| Rescue Mode Toggle | Donor and NGO guides with relevant actions. The visitor’s choice is saved locally, and signed-in roles determine available actions. |
| Nearby NGOs | Search organizations by name or neighborhood and send or respond to connection requests. Location matching uses saved neighborhood text. |
| Authentication and notifications | Local registration and sign-in, demo accounts, role-aware actions and in-app notifications. |

The interface adapts to mobile and desktop, supports keyboard controls and respects reduced-motion preferences for its decorative animations.

## 4. Technology stack

| Layer | Technology |
| --- | --- |
| Interface | HTML, CSS, vanilla JavaScript with ES modules |
| Graphics | Inline SVG, SVG logo, Canvas 2D |
| Motion | CSS transitions and keyframes, `requestAnimationFrame`, Intersection Observer |
| Local server | Node.js built-in HTTP and filesystem modules |
| Persistence | Browser `localStorage` |
| Demo authentication | Web Crypto PBKDF2 with SHA-256 for registered passwords, plus built-in demo accounts |
| Tests | Node.js built-in test runner and an optional Chrome DevTools Protocol smoke test |

There is no React, database server, authentication service or third-party animation library in the current implementation.

## 5. How it works

```mermaid
flowchart LR
    A[Donor] --> B[Food Listed]
    B --> C[NGO Requests]
    C --> D[Donation Reserved]
    D --> E[Food Collected]
    E --> F[Impact Recorded]
```

The donor accepts one request to reserve a listing. After collection, the listing history is updated and collected meals contribute to the displayed demo impact totals. The receiving NGO can then send a thank-you note.

## 6. Screenshots

### Available visual assets

The banner and food photographs below are project assets. They are not screenshots of the interface.

| Meal banner | Packed meals |
| --- | --- |
| ![Meal containers on a wooden table](public/images/meal-banner.png) | ![Packed meals on display](public/images/community-meals.jpg) |

### Adding interface screenshots

No application screenshots are currently included. To add them, run the app, capture the homepage, donation preview and dashboard, and save the images under `docs/screenshots/`. Then add relative image links such as

```markdown
![Homepage](docs/screenshots/homepage.png)
![Donation preview](docs/screenshots/preview.png)
![Dashboard](docs/screenshots/dashboard.png)
```




### Donor-to-NGO journey

1. Sign in as **Food Donor**. Choose **Post Donation** from the dashboard.
2. Enter the food details, select an illustrated category, add storage and allergen information, and set a future pickup deadline. Preview and publish.
3. Sign out, then sign in as **NGO / Shelter** in the same browser.
4. Open **Explore Donations**, preview the new listing and request it.
5. Sign back in as the donor. Open **Requests**, accept the request, then mark the reserved listing collected from **My listings**.
6. Return to the NGO account. Open **Thank-you notes**, write a message and send it.
7. Sign in as the donor to view the note or download the rescue card.

### Other things to try

- Open **Nearby NGOs** as a donor, search by neighborhood and send a connection request. The receiving NGO can respond from **Connections**.
- Open **Nourish Guide** in the bottom-right corner for pickup guidance, listing search or form tips.
- Drag the comparison divider on the homepage or use the arrow keys when it is focused.
- Sign in as an administrator to review registered organizations and reported listings.

To reset the demo, clear the site’s browser storage for this local origin. This removes locally saved accounts and activity.

## 10. Project structure

```text
.
├── index.html                 # App shell and startup fallback
├── package.json               # Node scripts and project metadata
├── server.mjs                 # Local static-file server
├── public/
│   ├── logo.svg               # Animated standalone logo
│   └── images/                # Banner and food photography
├── src/
│   ├── app.js                 # Routing, views, forms and dashboard actions
│   ├── data.js                # Seed data and donation lifecycle
│   ├── connections.js         # NGO connection requests
│   ├── notes.js               # Collection thank-you notes
│   ├── showcase.js            # SVGs, story, slider and category markup
│   ├── interaction.js         # Guide, previews, meters and interactive behavior
│   ├── effects.js             # Honeycomb and hero pointer effects
│   ├── styles.css            # Base layout and responsive theme
│   └── experience.css        # Feature and animation styles
└── tests/
    ├── lifecycle.test.mjs    # Donation lifecycle tests
    ├── connections.test.mjs  # Connection authorization and status tests
    └── browser-smoke.mjs     # Optional desktop/mobile browser checks
```

## 11. Food safety

Donors must follow applicable food safety laws and organizational procedures. Listings include fields for allergens, storage requirements, preparation time and pickup deadlines. Receiving organizations should review these details and confirm safe handling before collecting or distributing food.

The priority meter reflects time remaining until the listed pickup deadline. It does **not** establish food safety, freshness or legal compliance. The app does not independently verify food handling conditions.



## 13. Social impact

NourishRelay aims to reduce avoidable food waste and make redistribution easier for community organizations. The impact page uses illustrative baseline figures and adds locally collected donations. These figures are demo estimates and should not be treated as measured real-world results.


## GitHub Pages deployment

NourishRelay can be served as a static site. In the repository settings, open **Pages**, choose **Deploy from a branch**, and select the branch containing this project and the repository root. Publish the complete root, including `index.html`, `src/`, `public/` and `.nojekyll`. Open the URL shown in Pages settings after deployment completes.

Asset paths are relative to the site directory, so both user sites and project sites under a repository name are supported. The Node server is only needed for local development.

To verify a repository-subdirectory deployment with Chrome installed, run `npm run test:pages`. This starts a temporary static preview and runs the browser smoke test under a repository prefix.
