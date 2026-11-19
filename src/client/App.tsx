import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SidebarProvider } from './context/SidebarContext';
import { LegacyRedirect, PortalLayout } from './portal/PortalLayout';
import PortalGateway from './Pages/Portal/PortalGateway';
import SurveyQueuePage from './Pages/Portal/SurveyQueuePage';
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
    <BrowserRouter>
      <AuthProvider>
        <SidebarProvider>
          <Routes>
            {/* Gerbang Masuk: pilih portal */}
            <Route path="/" element={<PortalGateway />} />

            {/* PORTAL USER — Petugas / Ketua Tim Survei */}
            <Route path="/portal/user" element={<PortalLayout />}>
              <Route index element={<DashboardIndex />} />
              <Route path="surveys/create" element={<Navigate to="/portal/user/surveys/create/step1" replace />} />
              <Route path="surveys/create/step1" element={<Step1LocationTeam />} />
              <Route path="surveys/:surveyCode/step1" element={<Step1LocationTeam />} />
              <Route path="surveys/:surveyCode/step2" element={<Step2UploadLetters />} />
              <Route path="surveys/:surveyCode/step3" element={<Step3EquipmentTest />} />
              <Route path="surveys/:surveyCode/step4" element={<Step4ReviewSubmit />} />
              <Route path="surveys/:surveyCode/revision" element={<RevisionDetail />} />
              <Route path="surveys/:surveyCode/approved" element={<DepartureApproved />} />
              <Route path="return-checklist" element={<SurveyQueuePage mode="return-checklist" />} />
              <Route path="return-checklist/:surveyCode" element={<UserReturnChecklist />} />
              <Route path="surveys/:surveyCode/return-checklist" element={<UserReturnChecklist />} />
              <Route path="print-checklist" element={<SurveyQueuePage mode="print-checklist" />} />
              <Route path="print-checklist/:surveyCode" element={<PrintChecklistA4 />} />
              <Route path="surveys/:surveyCode/print-checklist" element={<PrintChecklistA4 />} />
              <Route path="*" element={<Navigate to="/portal/user" replace />} />
            </Route>

            {/* PORTAL ADMIN — Verifikator & Pengelola */}
            <Route path="/portal/admin" element={<PortalLayout />}>
              <Route index element={<DashboardIndex />} />
              <Route path="verification" element={<SurveyQueuePage mode="verification" />} />
              <Route path="verification/:surveyCode" element={<VerifyDeparture />} />
              <Route path="catalog" element={<ConfirmReturnAndCatalog />} />
              <Route path="surveys/:surveyCode/confirm-return" element={<ConfirmReturnAndCatalog />} />
              <Route path="surveys/:surveyCode/approved" element={<DepartureApproved />} />
              <Route path="print-checklist" element={<SurveyQueuePage mode="print-checklist" />} />
              <Route path="print-checklist/:surveyCode" element={<PrintChecklistA4 />} />
              <Route path="surveys/:surveyCode/print-checklist" element={<PrintChecklistA4 />} />
              <Route path="*" element={<Navigate to="/portal/admin" replace />} />
            </Route>

            {/* Kompatibilitas rute lama tanpa prefix portal */}
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/dashboard" element={<Navigate to="/" replace />} />
            <Route path="/surveys/*" element={<LegacyRedirect />} />
            <Route path="/admin/*" element={<LegacyRedirect />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SidebarProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
