import { Routes, Route } from 'react-router-dom';
import ReportList from './ReportList';
import ReportForm from './ReportForm';
import ReportDetails from './ReportDetails';
import './Report.css';

function Report() {
  return (
    <div className="report-page-wrapper">
      <Routes>
        <Route path="" element={<ReportList />} />
        <Route path="new" element={<ReportForm />} />
        <Route path=":id" element={<ReportDetails />} />
      </Routes>
    </div>
  );
}

export default Report;
