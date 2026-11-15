import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SidebarProvider } from './context/SidebarContext';
import Login from './Pages/Auth/Login';
import DashboardIndex from './Pages/Dashboard/Index';
import PrintChecklistA4 from './Pages/Survey/PrintChecklistA4';
import Step1LocationTeam from './Pages/Survey/Step1LocationTeam';
import Step2UploadLetters from './Pages/Survey/Step2UploadLetters';
import Step3EquipmentTest from './Pages/Survey/Step3EquipmentTest';
import Step4ReviewSubmit from './Pages/Survey/Step4ReviewSubmit';
import RevisionDetail from './Pages/Survey/RevisionDetail';
import VerifyDeparture from './Pages/Admin/VerifyDeparture';
import DepartureApproved from './Pages/Survey/DepartureApproved';
import UserReturnChecklist from './Pages/Return/UserReturnChecklist';
import ConfirmReturnAndCatalog from './Pages/Admin/ConfirmReturnAndCatalog';

export function App() {
  return (
    <AuthProvider>
      <SidebarProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<DashboardIndex />} />
          <Route path="/dashboard" element={<DashboardIndex />} />
          <Route path="/surveys/create/step1" element={<Step1LocationTeam />} />
          <Route path="/surveys/:surveyCode/step1" element={<Step1LocationTeam />} />
          <Route path="/surveys/:surveyCode/step2" element={<Step2UploadLetters />} />
          <Route path="/surveys/:surveyCode/step3" element={<Step3EquipmentTest />} />
          <Route path="/surveys/:surveyCode/step4" element={<Step4ReviewSubmit />} />
          <Route path="/surveys/:surveyCode/revision" element={<RevisionDetail />} />
          <Route path="/surveys/:surveyCode/verify" element={<VerifyDeparture />} />
          <Route path="/admin/surveys/:surveyCode/verify" element={<VerifyDeparture />} />
          <Route path="/surveys/:surveyCode/approved" element={<DepartureApproved />} />
          <Route path="/surveys/:surveyCode/return-checklist" element={<UserReturnChecklist />} />
          <Route path="/admin/surveys/:surveyCode/confirm-return" element={<ConfirmReturnAndCatalog />} />
          <Route path="/admin/catalog" element={<ConfirmReturnAndCatalog />} />
          <Route path="/surveys/:surveyCode/print-checklist" element={<PrintChecklistA4 />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </SidebarProvider>
    </AuthProvider>
  );
}

export default App;
