import { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from "react-router-dom";
import { useAuth } from "./components/services/useAuth";
import userSession from "./components/services/UserSession";

import Home from "./pages/home/Home";
import Register from "./pages/register/Register";
import Login from "./pages/login/Login";
import ForgotPassword from "./pages/forgotpassword/ForgotPassword";
import ResetPassword from "./pages/resetpassword/ResetPassword";
import About from "./pages/about/About";
import Footer from "./components/bars/Footer";
import Profile from "./pages/profile/Profile";
import NavBar from "./components/bars/Navbar";

import Layout from "./pages/dashboard/layout/Layout";
import Dashboard from "./pages/dashboard/dashboard/Dashboard";
import GradingPage from "./pages/dashboard/dashboard/GradingPage";
// student
import Assignments from "./pages/dashboard/student/assignments/Assignments";
import QuestionList from "./pages/dashboard/student/assignments/QuestionList";
import Quizzes from "./pages/dashboard/student/quizzes/Quizzes";
import QuizDetail from "./pages/dashboard/student/quizzes/QuizDetail";
import Results from "./pages/dashboard/student/results/Results";
import SubmittedQuestions from "./pages/dashboard/student/results/SubmittedQuestions";
//import AntiCheatingAssignmentDetail from "./pages/dashboard/student/assignments/AntiCheatingAssignmentDetail";
// teacher
import DatabaseLoader from "./pages/dashboard/teacher/datasets/dbLoader"
import AssignmentForm from "./pages/dashboard/teacher/assignmentform/AssignmentForm"
import AssignmentList from "./pages/dashboard/teacher/assignmentform/AssignmentList"
import AssignmentCohortResults from "./pages/dashboard/teacher/assignmentform/AssignmentCohortResults"
import QuizForm from "./pages/dashboard/teacher/quizform/QuizForm"
import QuizList from "./pages/dashboard/teacher/quizform/QuizList"
import CohortManager from "./pages/dashboard/teacher/cohorts/CohortManager"
import SubmissionStatusPage from "./pages/dashboard/teacher/submissionstatus/SubmissionStatusPage";
import { checkTeacherCanCreate } from "./components/model/subscriptions";


import "./App.css";
import AssignmentDetail from "./pages/dashboard/student/assignments/AntiCheatingQuestionDetail";
import Cohort from "./pages/dashboard/student/cohort/Cohort";
import SqlTutor from "./pages/dashboard/student/tutor/SqlTutor";

function RoleRoute({ student, teacher }) {
  const { loading } = useAuth();
  if (loading) return <div style={{display:'flex',justifyContent:'center',marginTop:'4rem'}}>Loading...</div>;
  return userSession.role === "student" ? student : teacher;
}

function TeacherAssignments() {
  const [creating, setCreating] = useState(false);
  const [blocked, setBlocked] = useState("");

  const handleCreate = async () => {
    const { allowed, reason } = await checkTeacherCanCreate(userSession.uid, "assignment");
    if (!allowed) {
      setBlocked(reason);
      window.setTimeout(() => setBlocked(""), 8000);
      return;
    }
    setBlocked("");
    setCreating(true);
  };

  return creating
    ? <AssignmentForm onDone={() => setCreating(false)} />
    : (
      <div>
        {blocked && (
          <div className="alert alert-warning d-flex align-items-center mx-3 mt-3 mb-0">
            <i className="fas fa-lock mr-2"></i>
            <span>{blocked}</span>
            <Link to="/dashboard/profile" className="ml-2 font-weight-bold">Upgrade</Link>
          </div>
        )}
        <AssignmentList onCreate={handleCreate} />
      </div>
    );
}
function TeacherQuizzes() {
  const [creating, setCreating] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [blocked, setBlocked] = useState("");

  const handleCreate = async () => {
    const { allowed, reason } = await checkTeacherCanCreate(userSession.uid, "quiz");
    if (!allowed) {
      setBlocked(reason);
      window.setTimeout(() => setBlocked(""), 8000);
      return;
    }
    setBlocked("");
    setCreating(true);
  };

  return creating
    ? <QuizForm onDone={() => { setCreating(false); setRefreshKey(k => k + 1); }} />
    : (
      <div>
        {blocked && (
          <div className="alert alert-warning d-flex align-items-center mx-3 mt-3 mb-0">
            <i className="fas fa-lock mr-2"></i>
            <span>{blocked}</span>
            <Link to="/dashboard/profile" className="ml-2 font-weight-bold">Upgrade</Link>
          </div>
        )}
        <QuizList key={refreshKey} onCreate={handleCreate} />
      </div>
    );
}

function App() {
  const { loading } = useAuth();

  const ProtectedRoute = ({ children }) => {
    if (loading) return <div style={{display:'flex',justifyContent:'center',marginTop:'4rem'}}>Loading...</div>;
    if (!userSession.role) return <Navigate to="/login" />;
    return children;
  };

  return (
    <Router>
      <div className="app-wrapper">
        <NavBar/>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/register" element={<Register />} />


            <Route path="/dashboard" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route index element={<Dashboard/>} />
              <Route path="grade/:student_assignment_id" element={<GradingPage />} />
              <Route path="assignments" element={<RoleRoute student={<Assignments />} teacher={<TeacherAssignments />} />} />
              <Route path="assignments/:assignment_id/cohort-results" element={<AssignmentCohortResults />} />
              <Route path="assignments/:id" element={<AssignmentDetail />} />
              <Route path="questions/:assignment_id" element={<QuestionList />} />
              <Route path="questions/:assignment_id/question-view/:question_id" element={<AssignmentDetail />} />
              <Route path="quizzes" element={<RoleRoute student={<Quizzes />} teacher={<TeacherQuizzes />} />} />
              <Route path="quizzes/:quiz_id" element={<QuizDetail />} />
              <Route path="results" element={<Results />} />
              <Route path="results/:assignment_id" element={<SubmittedQuestions />} />
              {/* <Route path="questions" element={<CreateQuestionSet />} /> */}
              {/* <Route path="datasets" element={<Datasets />} /> */}
              <Route path="datasets" element={<DatabaseLoader />} />
              <Route path="cohorts" element={<RoleRoute student={<Cohort />} teacher={<CohortManager />} />} />
              <Route path="submissionstatus" element={<SubmissionStatusPage />} />
              <Route path="tutor" element={<SqlTutor />} />
              <Route path="profile" element={<Profile />} />
            </Route>



            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/about" element={<About />} />
          </Routes>
        </main>
        <Footer/>
      </div>
    </Router>
  );
}

export default App;