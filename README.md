
![ieeecs-template-header](https://github.com/user-attachments/assets/c3c40c85-51a2-4a5e-82a4-c32a0223e336)

<h1 align="center">IEEE CS VIT Enrollments 2027</h1>

<h4 align="center">The official student recruitment and enrollment portal for IEEE Computer Society VITV (2027).</h4>

---

## Overview

IEEE CS VIT Enrollments 2027 is the official web platform for the annual society recruitment and enrollment process of the IEEE Computer Society Student Branch at VIT Vellore.

The platform aims to provide students with a centralized and accessible interface to explore the enrollment process and submit their applications for the 2027 recruitment cycle.

Key objectives include:

- Providing a streamlined enrollment experience for prospective members.
- Presenting relevant information about the society and its recruitment process.
- Simplifying the application submission process.
- Offering a responsive and accessible interface across devices.

---

## Architecture Overview

The project is structured as a frontend application responsible for the user-facing enrollment experience.

The application is intended to handle:

- **User Interface:** Displays enrollment information and application-related pages.
- **Application Flow:** Provides the interface for students to complete and submit their enrollment applications.
- **Backend Integration:** Communicates with backend services for application processing and data management, wherever applicable.

The frontend is designed to integrate with the separate backend to support the overall enrollment workflow.

---

## Tech Stack

| Layer | Technology Used |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Backend | Separate backend integration |
| Database | Managed by the separate backend |
| DevOps | GitHub |

---

## Project Structure

The repository contains the frontend implementation and its associated configuration files.

```bash
enrollments-2027-frontend/
├── src/
│   ├── app/          # Next.js app routes and layouts
│   ├── components/   # Reusable UI components
│   ├── hooks/        # Custom React hooks
│   ├── lib/          # Shared libraries and configurations
│   ├── services/     # API calls and service logic
│   ├── types/        # TypeScript type definitions
│   └── utils/        # Utility functions
├── public/           # Static assets
├── next.config.ts
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.mjs
├── package.json
└── .env.example
```
---

## ⚙️ Setup Instructions

### 1. Clone the Repository

```bash
git clone https://github.com/OjalSingh/enrollments-2027-frontend.git
cd enrollments-2027-frontend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory.

Refer to `.env.example` for the environment variable configuration.

### 4. Run the Project

```bash
npm run dev
```

The application will be available at `http://localhost:3000`.

---

## Docker Setup

Docker configuration and containerization instructions will be added once Docker support is implemented.

---

## Git Hooks Setup

This repository includes a Makefile with a setup target for configuring Git hooks.

Run the following command from the project root:

```bash
make setup
```

This configures the Git hooks path to `.githooks` and updates the executable permissions of the hook files.

---

## Environment Variables

Refer to `.env.example` for the environment variable template.

| Variable Name | Description |
|---|---|
| PORT | Application port |
| NODE_ENV | Application environment |
| DATABASE_URL | Database connection string, if required |
| API_KEY | External API key, if required |

> Update this section as the actual application and backend integrations are finalized. Do not commit sensitive credentials or API keys.

---

## Deployment

Deployment instructions will be updated as the production environment is finalized.

The production deployment process will include:

- Configuring production environment variables.
- Building and validating the frontend application.
- Deploying the application to the designated hosting platform.
- Verifying frontend and backend integration.

---

## Local QA and testing

After installing dependencies, run `npm run qa` on macOS, Linux, or Windows. Open [the local lab](http://127.0.0.1:3210/enroll) and select **Local QA** to try enrollment and rounds with simulated data. Windows users can also double-click **Start QA.cmd**.

With the lab running and Chrome installed, run `npm run qa:check` in a second terminal. See the [QA guide](qa/README.md) for scenarios and reset instructions.

Run the lint and production build checks with:

```bash
npm run lint
npm run build
```

---

## Project Status

- 🟢 In Development

## Credits

- The cassette player on the Events page is adapted from ["Sony TPS-L2 Walkman"](https://sketchfab.com/3d-models/sony-tps-l2-walkman-465a4367bca54b26ad103d7d9db53625) by Avonsaku, licensed under [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). Branding replaced.
- The instant camera on the About page is adapted from ["Polaroid Camera"](https://sketchfab.com/3d-models/polaroid-camera-25424b0668804ae3a4d3c69a2cd17538) by Big guy, licensed under [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). Branding replaced.

---

**IEEE Computer Society Student Branch, VIT Vellore**
