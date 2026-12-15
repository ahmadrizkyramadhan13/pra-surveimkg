import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SidebarProvider } from './context/SidebarContext';
import { LegacyRedirect, PortalLayout } from './portal/PortalLayout';
import PortalLogin from './Pages/Auth/PortalLogin';
import SurveyQueuePage from './Pages/Portal/SurveyQueuePage';
import HistoryPage from './Pages/Portal/HistoryPage';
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
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <SidebarProvider>
            <Routes>
              {/* Root otomatis mengarah ke halaman Login Petugas Survei */}
              <Route path="/" element={<Navigate to="/portal/login" replace />} />

              {/* Halaman Login Terpisah */}
              <Route path="/portal/login" element={<PortalLogin portal="user" />} />
              <Route path="/portal/admin/login" element={<PortalLogin portal="admin" />} />

              {/* PORTAL USER — Petugas / Ketua Tim Survei (Terproteksi bmkg_user_session) */}
              <Route path="/portal/user" element={<PortalLayout portal="user" />}>
                <Route index element={<DashboardIndex />} />
                <Route
                  path="surveys/create"
                  element={<Navigate to="/portal/user/surveys/create/step1" replace />}
                />
                <Route path="surveys/create/step1" element={<Step1LocationTeam />} />
                <Route path="surveys/:surveyCode/step1" element={<Step1LocationTeam />} />
                <Route path="surveys/:surveyCode/step2" element={<Step2UploadLetters />} />
                <Route path="surveys/:surveyCode/step3" element={<Step3EquipmentTest />} />
                <Route path="surveys/:surveyCode/step4" element={<Step4ReviewSubmit />} />
                <Route path="surveys/:surveyCode/revision" element={<RevisionDetail />} />
                <Route path="surveys/:surveyCode/approved" element={<DepartureApproved />} />
                <Route
                  path="return-checklist"
                  element={<SurveyQueuePage mode="return-checklist" />}
                />
                <Route path="return-checklist/:surveyCode" element={<UserReturnChecklist />} />
                <Route
                  path="surveys/:surveyCode/return-checklist"
                  element={<UserReturnChecklist />}
                />
                <Route
                  path="print-checklist"
                  element={<SurveyQueuePage mode="print-checklist" />}
                />
                <Route path="print-checklist/:surveyCode" element={<PrintChecklistA4 />} />
                <Route path="surveys/:surveyCode/print-checklist" element={<PrintChecklistA4 />} />
                <Route path="history" element={<HistoryPage />} />
                <Route path="*" element={<Navigate to="/portal/user" replace />} />
              </Route>

              {/* PORTAL ADMIN — Verifikator & Pengelola (Terproteksi bmkg_admin_session) */}
              <Route path="/portal/admin" element={<PortalLayout portal="admin" />}>
                <Route index element={<DashboardIndex />} />
                <Route path="verification" element={<SurveyQueuePage mode="verification" />} />
                <Route path="verification/:surveyCode" element={<VerifyDeparture />} />
                <Route path="catalog" element={<ConfirmReturnAndCatalog />} />
                <Route
                  path="surveys/:surveyCode/confirm-return"
                  element={<ConfirmReturnAndCatalog />}
                />
                <Route path="surveys/:surveyCode/approved" element={<DepartureApproved />} />
                <Route
                  path="print-checklist"
                  element={<SurveyQueuePage mode="print-checklist" />}
                />
                <Route path="print-checklist/:surveyCode" element={<PrintChecklistA4 />} />
                <Route path="surveys/:surveyCode/print-checklist" element={<PrintChecklistA4 />} />
                <Route path="history" element={<HistoryPage />} />
                <Route path="*" element={<Navigate to="/portal/admin" replace />} />
              </Route>

              {/* Kompatibilitas rute lama */}
              <Route path="/login" element={<Navigate to="/portal/login" replace />} />
              <Route path="/dashboard" element={<Navigate to="/portal/user" replace />} />
              <Route path="/surveys/*" element={<LegacyRedirect />} />
              <Route path="/admin/*" element={<LegacyRedirect />} />
              <Route path="*" element={<Navigate to="/portal/login" replace />} />
            </Routes>
          </SidebarProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
