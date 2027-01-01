import { TaskBriefPager } from "./TaskBriefPager";

const briefStyles =
  "mt-3 space-y-3 [&_h5]:mt-6 [&_h5]:font-display [&_h5]:text-lg [&_h5]:font-bold sm:[&_h5]:text-xl [&_h6]:mt-4 [&_h6]:font-display [&_h6]:font-bold [&_ol]:list-decimal [&_ul]:list-disc [&_ol]:space-y-2 [&_ul]:space-y-2 [&_ol]:pl-5 [&_ul]:pl-5";

const fullStack = {
  label: "Full Stack",
  title: "Full stack development challenge",
  content: (
    <div className={briefStyles}>
      <h5>Problem Statement:</h5>
      <p>
        Build a full-stack web application that allows an organization to manage internal support requests end to
        end. Employees (Requesters) should be able to raise issues and track their progress, while Support Agents
        should be able to triage, claim, collaborate on, and resolve them.
      </p>
      <h5>Internal Support Ticketing System – Project Requirements</h5>
      <ol>
        <li>
          <strong>User Authentication and Role-Based Access Control:</strong> Implement secure signup and login for
          Requesters and Support Agents. Maintain separate dashboards and permissions, ensuring Requesters can only
          access their own tickets while Agents can view and manage all tickets.
        </li>
        <li>
          <strong>Ticket Management and Lifecycle:</strong> Allow Requesters to create tickets with a title,
          description and priority, and track their progress. Allow Agents to claim and assign tickets.
        </li>
        <li>
          <strong>Communication and Collaboration:</strong> Enable Requesters and Agents to exchange comments on
          tickets. Allow Agents to add private internal notes that are never accessible to Requesters, including
          through direct API calls.
        </li>
        <li>
          <strong>Advanced Functionality, Security and Reliability:</strong> Implement ticket search, filtering,
          pagination, audit history and real-time updates. Handle concurrent ticket updates, validate inputs, apply
          authentication rate limiting and secure session/token management. Include appropriate automated tests.
        </li>
        <li>
          <strong>Frontend, Documentation and Deployment:</strong> Build clean, role-specific frontend interfaces
          with appropriate loading, empty, error and unauthorized states. Maintain a Git repository with meaningful
          commits, provide a README with setup instructions, <code>.env.example</code>, demo credentials, API
          documentation and design decisions. Include a seed script or Docker Compose setup for easy deployment and
          testing.
        </li>
      </ol>
      <h5>Evaluation &amp; Code Comprehension</h5>
      <p>
        Evaluation will prioritize functional correctness, completeness of the ticket lifecycle, secure role-based
        access control, database design, API implementation and handling of edge cases. Candidates must be prepared
        to demonstrate the complete ticket workflow, explain their authentication and authorization mechanisms and
        justify their architectural decisions. A partially implemented but well-structured and secure system that
        the candidate fully understands may score higher than a feature-complete application with poor
        implementation or limited understanding.
      </p>
    </div>
  ),
};

const backend = {
  label: "Backend",
  title: "Backend Development Challenge: Intelligent Incident Management System",
  content: (
    <div className={briefStyles}>
      <h5>Problem Statement</h5>
      <p>
        A software company operates multiple applications that continuously generate errors, performance warnings
        and operational reports. Managing these reports independently leads to duplicate alerts, overlooked
        critical issues and inaccurate application health information.
      </p>
      <p>
        Design and develop a centralized backend system that processes incoming events, identifies incidents,
        manages their lifecycle and maintains application health. The challenge is to ensure that different
        components communicate effectively and maintain consistent system behaviour.
      </p>
      <h5>Level 1 – Core Backend Functionality</h5>
      <ul>
        <li>Allow multiple applications to register and report events independently.</li>
        <li>Validate incoming events and prevent duplicate event processing.</li>
        <li>Generate critical incidents immediately upon database connection failures.</li>
        <li>Allow developers to claim and resolve incidents through the lifecycle: Open → In Progress → Resolved.</li>
        <li>Store application, event and incident history with persistent storage.</li>
      </ul>
      <h5>Level 2 – Intelligent Processing and Integration</h5>
      <ul>
        <li>
          Three consecutive response times above 2 seconds must generate a medium-priority incident, while five
          must escalate it to high priority. A normal response time resets the respective application’s counter.
        </li>
        <li>
          Repeated unresolved problems must update existing incidents, while recurrence after resolution must
          generate a new incident.
        </li>
        <li>
          Automatically maintain application health based on unresolved incidents:
          <ul className="mt-2">
            <li>Healthy: No unresolved incidents.</li>
            <li>Degraded: Medium- or high-priority unresolved incidents.</li>
            <li>Down: At least one unresolved critical incident.</li>
          </ul>
        </li>
        <li>Automatically generate notifications whenever an incident is created, escalated or resolved.</li>
      </ul>
      <h5>Level 3 – System Reliability and Advanced Logic</h5>
      <ul>
        <li>Process notifications by priority, following FIFO for notifications of equal priority.</li>
        <li>
          Retry failed notification deliveries up to three times after the initial attempt and prevent duplicate
          successful deliveries.
        </li>
        <li>
          Handle simultaneous requests without allowing conflicting incident ownership, duplicate incidents or
          invalid state transitions.
        </li>
        <li>
          Ensure consistency between event processing, incident management, application health and notifications,
          including during unexpected failures.
        </li>
        <li>Design the system so that existing business rules can be modified without major architectural changes.</li>
      </ul>
      <h5>Technical Constraints</h5>
      <ul>
        <li>Any backend framework and database may be used.</li>
        <li>Frontend and cloud deployment are not required.</li>
        <li>Notification delivery may be simulated locally.</li>
        <li>Each level builds upon the requirements of the previous level.</li>
      </ul>
      <h5>Deliverables</h5>
      <ul>
        <li>GitHub repository containing complete source code.</li>
        <li>README with setup instructions and API documentation.</li>
        <li>System architecture diagram and explanation of design decisions.</li>
        <li>At least three self-designed edge-case test scenarios.</li>
        <li>Working demonstration using Postman, Swagger or an equivalent tool.</li>
      </ul>
      <h5>Evaluation</h5>
      <p>
        Submissions will be evaluated on functional correctness, architectural decisions, component integration,
        database consistency, edge-case handling and understanding of the implementation.
      </p>
      <p>
        Candidates must be prepared to explain the complete event-processing flow and modify existing business
        rules during the technical interview.
      </p>
      <p>
        A partially implemented but well-understood system may be evaluated more favourably than a feature-complete
        system that the candidate cannot explain.
      </p>
    </div>
  ),
};

const frontend = {
  label: "Frontend",
  title: "Interactive Brand / Artist Tribute — Web Task",
  content: (
    <div className={briefStyles}>
      <h5>Goal</h5>
      <p>
        Build a responsive, interactive tribute site for a favorite brand, artist, or celebrity using 3D or SVG
        motion. Keep it focused (1 single-page experience, 3–4 sections max).
      </p>
      <h5>Difficulty Tiers</h5>
      <h6>Level 1 — Core Pass (Minimum Required)</h6>
      <ul>
        <li>
          <strong>Real Asset Integration:</strong> Bring in 1 external .glb/.gltf model (from Sketchfab, re-textured
          or tweaked in Blender) OR 3 custom SVG path-drawing animations you exported and animated yourself. No pure
          code-generated primitives (BoxGeometry, SphereGeometry, etc.) as the hero.
        </li>
        <li>
          <strong>Scroll Scrubbing:</strong> Build 1 scroll-pinned section (GSAP ScrollTrigger or Framer Motion
          useScroll) where scrolling directly rotates/moves the 3D model or scrubs a 3-step SVG timeline.
        </li>
        <li>
          <strong>State Sync (2 of 3):</strong> Add 1 toggle/selector (era, album, or colorway) that simultaneously
          updates at least 2 of: the 3D scene (light/color), CSS theme/typography, or displayed content.
        </li>
        <li>
          <strong>Mobile Ready:</strong> Must scroll smoothly at 375px width with a static fallback image if WebGL
          is slow or unavailable.
        </li>
      </ul>
      <h6>Level 2 — Target Standard (Recommended)</h6>
      <ul>
        <li>
          <strong>Optimized Asset:</strong> Compress your .glb (Draco or Meshopt) and apply a visible custom
          material/logo tweak.
        </li>
        <li>
          <strong>Choreographed Pin:</strong> Scrub both the 3D model/camera and synced text milestones inside the
          pinned section. Respect <code>prefers-reduced-motion</code>.
        </li>
        <li>
          <strong>Full State Sync (3 of 3):</strong> One UI control smoothly switches 3D lighting/material/camera,
          CSS variables + fonts, and content data together.
        </li>
        <li>
          <strong>Mobile Polish:</strong> Cap DPR (max 2), avoid scroll-jacking (<code>touch-action: pan-y</code>),
          and verify zero console errors on mobile.
        </li>
      </ul>
      <h6>Level 3 — Bonus (Optional)</h6>
      <ul>
        <li>Smoothly damped scroll interpolation (lerp/damp) on the camera or model.</li>
        <li>Lazy-load the 3D scene and pause the render loop when the tab is hidden or the canvas is offscreen.</li>
        <li>Shareable URL state (e.g., <code>?era=2020</code> loads that exact theme and camera angle).</li>
      </ul>
      <h5>Evaluation &amp; Code Comprehension</h5>
      <p>
        Evaluation will prioritize how well you understand your code over mere feature completion. Expect a brief
        walkthrough or viva where you explain your scroll-pinning math, state-sync flow, asset edits, and
        trade-offs. A smaller, well-understood build will score higher than an unexplainable AI-generated dump.
      </p>
      <h5>Submission Checklist</h5>
      <ul>
        <li>Live deployed URL</li>
        <li>GitHub repo with 8–10+ spaced commits</li>
        <li>README.md with live link, tech stack, asset source/license, and 1 modification screenshot</li>
        <li>Custom asset (.glb/.gltf or 3 custom SVGs) — not just primitive shapes</li>
        <li>1 scroll-pinned section + 1 synced era/colorway control + mobile fallback</li>
      </ul>
      <h5>Recommended Tech Stack &amp; Resources</h5>
      <h6>Tech Stack</h6>
      <ul>
        <li><strong>Core:</strong> Vite + React (or vanilla HTML/JS + TypeScript)</li>
        <li><strong>3D:</strong> Three.js (GLTFLoader, DRACOLoader) or React Three Fiber</li>
        <li><strong>Motion:</strong> GSAP (ScrollTrigger) or Framer Motion (useScroll)</li>
        <li><strong>Styling:</strong> CSS Custom Properties (easiest for theme/era switching) + Google Fonts</li>
        <li><strong>Hosting:</strong> Vercel, Netlify, or GitHub Pages</li>
      </ul>
      <h6>Resources</h6>
      <ul>
        <li><strong>3D Models:</strong> Sketchfab (filter Downloadable, check CC license)</li>
        <li><strong>Model Editing &amp; Compression:</strong> Blender (re-texture/re-export), gltf-transform / Draco</li>
        <li><strong>SVG Animations:</strong> Figma (export clean paths) + CSS stroke-dasharray / stroke-dashoffset</li>
        <li><strong>Docs:</strong> Three.js GLTFLoader Docs, GSAP ScrollTrigger Docs, Framer Motion useScroll Docs</li>
      </ul>
    </div>
  ),
};

export function WebTaskBrief() {
  return (
    <TaskBriefPager
      navigationLabel="Web task pages"
      showStepButtons={false}
      tasks={[fullStack, backend, frontend]}
      intro={
        <p className="border-2 border-[#38229E] bg-[#EAE6FF] px-4 py-3">
          <strong>Complete at least one of the three tasks.</strong> You can focus on one well-executed submission or
          take on additional tasks to show a wider range of skills.
        </p>
      }
    />
  );
}
