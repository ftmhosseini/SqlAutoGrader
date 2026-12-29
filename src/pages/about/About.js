import './About.css';

const About = () => {
  return (
    <div className="about-container">
      <div className="about-card">

        <section className="about-section">
          <h1>About SQL Auto Grader</h1>
          <p className="description">
            SQL Auto Grader is an educational platform that lets students write and run real SQL
            queries directly in their browser — no installation, no setup, no server-side database.
            Teachers create assignments and datasets; students get instant, automatic feedback on
            every query they submit.
          </p>
        </section>

        <section className="about-section">
          <h3>How It Works</h3>
          <p className="description">
            SQL runs entirely in your browser using SQLite compiled to WebAssembly. When you submit
            an answer, your query and the expected query are both executed against the same
            in-memory database, and the result sets are compared — so correct answers in different
            valid SQL styles are all accepted.
          </p>
        </section>

        <section className="about-section">
          <h3>For Teachers</h3>
          <ul className="feature-list">
            <li>
              <strong>Dataset Manager</strong> — build custom datasets with your own tables and
              seed data, tailored to your course content.
            </li>
            <li>
              <strong>AI-Generated Questions</strong> — generate SQL questions automatically from
              your dataset schema using a built-in AI assistant (Groq / Llama 3.3).
            </li>
            <li>
              <strong>Assignments &amp; Quizzes</strong> — create multi-question assignments with
              per-question mark values, attempt limits, due dates, and grading policies (best,
              first, or latest attempt).
            </li>
            <li>
              <strong>Cohort Management</strong> — organise students into class cohorts and
              distribute assignments with a simple join code.
            </li>
            <li>
              <strong>Submission Status</strong> — track every student's progress, view their
              submitted SQL, and override scores when needed.
            </li>
          </ul>
        </section>

        <section className="about-section">
          <h3>For Students</h3>
          <ul className="feature-list">
            <li>
              <strong>SQL Editor</strong> — write and run SQL queries in a syntax-highlighted
              editor powered by CodeMirror, with instant execution and result display.
            </li>
            <li>
              <strong>Instant Feedback</strong> — your query is graded automatically against the
              expected result set; you see correct or incorrect immediately, with no waiting.
            </li>
            <li>
              <strong>SQL Tutor</strong> — seven structured lessons covering SQL fundamentals,
              each with a live sandbox to experiment in and an AI chat assistant to answer
              questions.
            </li>
            <li>
              <strong>Results &amp; Progress</strong> — view scores across all your assignments
              and track your improvement over time.
            </li>
          </ul>
        </section>

        <section className="about-section">
          <h3>Tech Stack</h3>
          <p className="description">
            Built with React 19, Firebase (Authentication, Firestore, Cloud Functions, Cloud
            Messaging), sql.js (SQLite WebAssembly), and the Groq API. SQL queries run in a Web
            Worker so the UI never freezes. Push notifications are delivered via Firebase Cloud
            Messaging with a background service worker.
          </p>
        </section>

        <section className="about-section">
          <h3>Our Mission</h3>
          <p className="description">
            We believe database skills are a core pillar of modern software engineering. SQL Auto
            Grader removes every barrier between a student and a live SQL environment — giving
            instructors a powerful tool to assign, assess, and guide SQL learning at scale.
          </p>
        </section>

        <div className="contact-grid">
          <div className="contact-item">
            <strong>General Inquiries</strong>
            <a href="mailto:info@sql-grader.com">info@sql-grader.com</a>
          </div>
          <div className="contact-item">
            <strong>Technical Support</strong>
            <a href="mailto:support@sql-grader.com">support@sql-grader.com</a>
          </div>
        </div>

      </div>
    </div>
  );
};

export default About;
