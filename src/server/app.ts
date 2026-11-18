import 'dotenv/config';
import fs from 'fs';
import http from 'http';
import path from 'path';
import express, { Request, Response, NextFunction } from 'express';
import session from 'express-session';
import cors from 'cors';
import { prisma } from './prisma';
import { inertiaMiddleware } from './middleware/inertia';
import { uploadCatalogPhoto, uploadSurveyDocument } from './middleware/upload';
import { verifyServiceToken } from './middleware/serviceToken';
import { login, demoSwitch, me, logout } from './controllers/authController';
import { getDashboardData } from './controllers/dashboardController';
import {
  getNextSurveyCode,
  getStations,
  getSurveyDetail,
  createSurveyStep1,
  updateSurveyStep1,
  uploadSurveyLetter,
  updateDocumentMeta,
  saveSurveyStep3EquipmentTest,
  submitSurveyForVerification,
} from './controllers/surveyController';
import {
  getVerifyDepartureEvaluation,
  verifySurveyDocumentByAdmin,
  rejectSurveyForRevision,
  approveSurveyDeparture,
} from './controllers/adminVerifyController';
import {
  submitUserReturnChecklist,
  confirmReturnByAdmin,
  returnChecklistToOnSurvey,
} from './controllers/returnChecklistController';
import {
  getEquipmentCatalog,
  createMainEquipmentUnit,
  updateMainEquipmentUnit,
  recoverMainEquipmentUnit,
  createSupportEquipmentCatalog,
  updateSupportEquipmentCatalog,
} from './controllers/catalogController';
import {
  getBasicSurveyForSync,
  listPublicSurveysForSync,
} from './controllers/publicSyncController';

export const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'bmkg-presurvei-session-secret-key-2026',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 12, // 12 hours
    },
  })
);

app.use(inertiaMiddleware('2.0.0'));

// Static files for uploaded documents and catalog images
const publicDir = path.resolve(process.cwd(), 'public');
app.use(express.static(publicDir));

// Health check endpoint (Fase F0)
app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    const [surveyCount, mainUnitCount, supportCatalogCount, stationCount] = await Promise.all([
      prisma.survey.count(),
      prisma.mainEquipmentUnit.count(),
      prisma.supportEquipmentCatalog.count(),
      prisma.station.count(),
    ]);

    return res.status(200).json({
      status: 'ok',
      service: 'bmkg-presurvei-app',
      database: 'db_presurvei',
      version: '2.0.0',
      counts: {
        surveys: surveyCount,
        mainUnits: mainUnitCount,
        supportCatalog: supportCatalogCount,
        stations: stationCount,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      service: 'bmkg-presurvei-app',
      message: error instanceof Error ? error.message : 'Database connection error',
    });
  }
});

// Fase F1 — Authentication & Quick Demo Switcher Routes
app.post('/api/auth/login', login);
app.post('/api/auth/demo-switch', demoSwitch);
app.get('/api/auth/me', me);
app.post('/api/auth/logout', logout);

// Fase F1 — Dashboard Data Route
app.get('/api/dashboard', getDashboardData);

// Fase F2 — Survey Wizard Step 1 & Step 2 Routes
app.get('/api/stations', getStations);
app.get('/api/surveys/next-code', getNextSurveyCode);
app.get('/api/surveys/:idOrCode', getSurveyDetail);
app.post('/api/surveys', createSurveyStep1);
app.put('/api/surveys/:idOrCode/step1', updateSurveyStep1);
app.post(
  '/api/surveys/:idOrCode/documents',
  uploadSurveyDocument.single('file'),
  uploadSurveyLetter
);
app.patch('/api/surveys/:idOrCode/documents/:docType', updateDocumentMeta);

// Fase F3 — Katalog Bergambar, Uji Kesiapan Alat (Step 3), & Pengajuan ke Admin (Step 4)
app.get('/api/catalog', getEquipmentCatalog);
app.get('/api/catalog/equipment', getEquipmentCatalog);
app.put('/api/surveys/:idOrCode/step3', saveSurveyStep3EquipmentTest);
app.post('/api/surveys/:idOrCode/step3', saveSurveyStep3EquipmentTest);
app.put('/api/surveys/:idOrCode/equipment-test', saveSurveyStep3EquipmentTest);
app.post('/api/surveys/:idOrCode/submit', submitSurveyForVerification);

// Fase F4 — Verifikasi Keberangkatan ADMIN & Transaksi Atomik
app.get('/api/admin/surveys/:idOrCode/evaluation', getVerifyDepartureEvaluation);
app.get('/api/admin/surveys/:idOrCode/verify-evaluation', getVerifyDepartureEvaluation);
app.patch('/api/admin/surveys/:idOrCode/documents/:docType/verify', verifySurveyDocumentByAdmin);
app.post('/api/admin/surveys/:idOrCode/reject', rejectSurveyForRevision);
app.post('/api/admin/surveys/:idOrCode/revision', rejectSurveyForRevision);
app.post('/api/admin/surveys/:idOrCode/approve', approveSurveyDeparture);

// Fase F5 — Ceklis Pengembalian Alat (USER), Konfirmasi Pengembalian & CRUD Katalog (ADMIN)
app.post('/api/surveys/:idOrCode/return-checklist', submitUserReturnChecklist);
app.put('/api/surveys/:idOrCode/return-checklist', submitUserReturnChecklist);
app.post('/api/admin/surveys/:idOrCode/confirm-return', confirmReturnByAdmin);
app.post('/api/admin/surveys/:idOrCode/return-correction', returnChecklistToOnSurvey);

app.post('/api/admin/catalog/main', uploadCatalogPhoto.single('photo'), createMainEquipmentUnit);
app.put(
  '/api/admin/catalog/main/:idOrCode',
  uploadCatalogPhoto.single('photo'),
  updateMainEquipmentUnit
);
app.post('/api/admin/catalog/main/:idOrCode/recover', recoverMainEquipmentUnit);

app.post(
  '/api/admin/catalog/support',
  uploadCatalogPhoto.single('photo'),
  createSupportEquipmentCatalog
);
app.put(
  '/api/admin/catalog/support/:id',
  uploadCatalogPhoto.single('photo'),
  updateSupportEquipmentCatalog
);

// Fase F6 — Endpoint Antar-Layanan Berpengaman Token (Auto-Fill Pasca-Survei)
app.get('/api/public/surveys', verifyServiceToken, listPublicSurveysForSync);
app.get('/api/public/surveys/:surveyCode/basic', verifyServiceToken, getBasicSurveyForSync);

// Unmatched API routes return JSON 404 instead of falling through to SPA HTML
app.use('/api', (_req: Request, res: Response) => {
  return res.status(404).json({
    status: 'error',
    error: 'API endpoint tidak ditemukan.',
    message: 'API endpoint tidak ditemukan.',
  });
});

// Frontend router (populated at server startup with Vite middleware in dev or static dist/client in prod)
const frontendRouter = express.Router();
app.use(frontendRouter);

// Global error handler (including Multer upload errors)
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  return res.status(400).json({
    status: 'error',
    error: err.message || 'Terjadi kesalahan pada server.',
    message: err.message || 'Terjadi kesalahan pada server.',
  });
});

const PORT = Number(process.env.PORT || 3001);

function mountStaticFallback() {
  const clientDistDir = path.resolve(process.cwd(), 'dist/client');
  const indexHtmlPath = path.join(clientDistDir, 'index.html');

  if (!fs.existsSync(indexHtmlPath)) {
    console.warn(
      `⚠️ Build frontend tidak ditemukan di ${indexHtmlPath}. Jalankan "npm run build" terlebih dahulu.`
    );
    return;
  }

  frontendRouter.use(express.static(clientDistDir));
  frontendRouter.get('*', (_req: Request, res: Response) => {
    return res.sendFile(indexHtmlPath);
  });
}

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV === 'production') {
    mountStaticFallback();
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    frontendRouter.use(vite.middlewares);
  }

  httpServer.listen(PORT, () => {
    console.log(`🚀 Server BMKG Pra-Survei berjalan di http://localhost:${PORT}`);
  });
}

if (process.env.NODE_ENV !== 'test') {
  startServer().catch((err) => {
    console.error('❌ Gagal menjalankan server:', err);
    process.exit(1);
  });
}

export default app;
