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

export function WebTaskBrief() {
  return (
    <TaskBriefPager
      navigationLabel="Web task pages"
      tasks={[fullStack]}
      intro={
        <p className="border-2 border-[#38229E] bg-[#EAE6FF] px-4 py-3">
          <strong>Complete at least one of the three tasks.</strong> You can focus on one well-executed submission or
          take on additional tasks to show a wider range of skills.
        </p>
      }
    />
  );
}
