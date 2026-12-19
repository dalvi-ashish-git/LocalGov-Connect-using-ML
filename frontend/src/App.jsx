import GovLayout from './layouts/GovLayout';
import CitizenLayout from './layouts/CitizenLayout';
import { Login, LandingPage, Notifications } from './utils/systemPages.js';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Home, Report, Profile, Updates } from './utils/citizenPages.js';
import { GovDashboard, GovIssues, GovProfile, GovIssueDetails, Departments, Services, Analytics } from './utils/govPages.js';

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route path="/citizen/login" element={<Login userType="citizen" />} />
        <Route path="/gov/login" element={<Login userType="gov" />} />

        <Route path="/citizen/*" element={<CitizenLayout />}>
          <Route index element={<Navigate to="home" replace />} />
          <Route path="home" element={<Home />} />
          <Route path="report/*" element={<Report />} />
          <Route path="updates" element={<Updates />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        <Route path="/gov/*" element={<GovLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<GovDashboard />} />
          <Route path="issues" element={<GovIssues />} />
          <Route path="departments" element={<Departments />} />
          <Route path="services" element={<Services />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<GovProfile />} />
        </Route>

        <Route path="/govlayout/*" element={<GovLayout />}>
          <Route path="issues/:id" element={<GovIssueDetails />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;
