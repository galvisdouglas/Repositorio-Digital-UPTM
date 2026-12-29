import React, { useState } from 'react';
import {
  BookMarked,
  FolderArchive,
  Server,
  FileDown,
  FileText,
  Eye,
  X,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { downloadAdminUserManualDocx } from '../utils/userManualDocx';
import { downloadHostingAndDatabaseGuideDocx } from '../utils/hostingGuideDocx';
import { downloadFirebaseDataDictionaryDocx } from '../utils/dataDictionaryDocx';
import { downloadUmlTechnicalReportPdf } from '../utils/umlReportPdf';
import GitHubSyncCard from '../components/GitHubSyncCard';

type DocActionKey = 'manual' | 'source' | 'hosting' | 'dictionary' | 'uml';

export default function AdminDocumentation() {
  const [activeDownload, setActiveDownload] = useState<DocActionKey | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<{ title: string; url: string } | null>(null);

  const handleDownloadUserManual = async () => {
    if (activeDownload) return;
    setActiveDownload('manual');
    setFeedback(null);
    try {
      await downloadAdminUserManualDocx();
      setFeedback({
        type: 'success',
        message: 'Manual de Usuario (.docx) generado y descargado correctamente.',
      });
    } catch (err) {
      console.error('Error generando manual de usuario en Word:', err);
      setFeedback({
        type: 'error',
        message: 'No se pudo generar el Manual de Usuario en formato Word (.docx). Intenta nuevamente.',
      });
    } finally {
      setActiveDownload(null);
    }
  };

  const handleDownloadSourceZip = async () => {
    if (activeDownload) return;
    setActiveDownload('source');
    setFeedback(null);
    try {
      const response = await fetch('/repositorio_digital_uptm_codigo_fuente.zip');
      if (!response.ok) {
        throw new Error('Archivo comprimido no encontrado en el servidor.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'repositorio_digital_uptm_codigo_fuente.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setFeedback({
        type: 'success',
        message: 'Paquete completo de Código Fuente (.zip) descargado correctamente.',
      });
    } catch (err) {
      console.error('Error downloading source code zip:', err);
      setFeedback({
        type: 'error',
        message: 'No se pudo descargar el archivo comprimido (.zip) del código fuente.',
      });
    } finally {
      setActiveDownload(null);
    }
  };

  const handleDownloadHostingGuide = async () => {
    if (activeDownload) return;
    setActiveDownload('hosting');
    setFeedback(null);
    try {
      await downloadHostingAndDatabaseGuideDocx();
      setFeedback({
        type: 'success',
        message: 'Guía de Hosting y Base de Datos (.docx) generada y descargada correctamente.',
      });
    } catch (err) {
      console.error('Error generating Hosting & DB Guide Word:', err);
      setFeedback({
        type: 'error',
        message: 'No se pudo generar la Guía de Hosting y Base de Datos en Word (.docx).',
      });
    } finally {
      setActiveDownload(null);
    }
  };

  const handleDownloadWordDictionary = async () => {
    if (activeDownload) return;
    setActiveDownload('dictionary');
    setFeedback(null);
    try {
      await downloadFirebaseDataDictionaryDocx();
      setFeedback({
        type: 'success',
        message: 'Diccionario de Datos en Word (.docx) generado y descargado correctamente.',
      });
    } catch (err) {
      console.error('Error generating Word Data Dictionary:', err);
      setFeedback({
        type: 'error',
        message: 'No se pudo generar el archivo Word (.docx) del diccionario de datos.',
      });
    } finally {
      setActiveDownload(null);
    }
  };

  const handleDownloadUmlReport = async () => {
    if (activeDownload) return;
    setActiveDownload('uml');
    setFeedback(null);
    try {
      await downloadUmlTechnicalReportPdf();
      setFeedback({
        type: 'success',
        message: 'Informe Técnico de Análisis y Modelado UML (.pdf) descargado correctamente.',
      });
    } catch (err) {
      console.error('Error downloading UML Technical Report PDF:', err);
      setFeedback({
        type: 'error',
        message: 'No se pudo descargar el Informe Técnico de Análisis y Modelado UML (.pdf).',
      });
    } finally {
      setActiveDownload(null);
    }
  };

  const documents = [
    {
      key: 'manual' as DocActionKey,
      title: 'Manual de Usuario',
      meta: 'Documento Word (.docx) · Panel de Administración',
      description:
        'Guía paso a paso para operar todos los módulos del repositorio: proyectos, carreras, usuarios, reportes, respaldos y configuración institucional.',
      buttonLabel: 'Manual de Usuario',
      loadingLabel: 'Generando Manual...',
      icon: BookMarked,
      iconTone: 'bg-sky-50 text-sky-700',
      buttonTone: 'bg-slate-900 text-white hover:bg-slate-800',
      onClick: handleDownloadUserManual,
      previewUrl: undefined as string | undefined,
    },
    {
      key: 'source' as DocActionKey,
      title: 'Código Fuente',
      meta: 'Archivo comprimido (.zip) · Proyecto completo y Firebase',
      description:
        'Paquete organizado con todo el código fuente actual del frontend, servidor, reglas de seguridad y archivos de conexión a Cloud Firestore.',
      buttonLabel: 'Código Fuente',
      loadingLabel: 'Preparando ZIP...',
      icon: FolderArchive,
      iconTone: 'bg-indigo-50 text-indigo-700',
      buttonTone: 'bg-blue-600 text-white hover:bg-blue-700',
      onClick: handleDownloadSourceZip,
      previewUrl: undefined as string | undefined,
    },
    {
      key: 'hosting' as DocActionKey,
      title: 'Guía Hosting',
      meta: 'Documento Word (.docx) · Despliegue privado y Base de Datos',
      description:
        'Procedimiento detallado para instalar el repositorio en un hosting privado, configurar variables de entorno y crear la base de datos en Firebase.',
      buttonLabel: 'Guía Hosting',
      loadingLabel: 'Generando Guía...',
      icon: Server,
      iconTone: 'bg-emerald-50 text-emerald-700',
      buttonTone: 'bg-slate-900 text-white hover:bg-slate-800',
      onClick: handleDownloadHostingGuide,
      previewUrl: undefined as string | undefined,
    },
    {
      key: 'dictionary' as DocActionKey,
      title: 'Diccionario Word',
      meta: 'Documento Word (.docx) · Colecciones Cloud Firestore',
      description:
        'Especificación técnica de las colecciones, campos, tipos de datos, relaciones y reglas de acceso del modelo de datos en Firebase Firestore.',
      buttonLabel: 'Diccionario Word',
      loadingLabel: 'Generando Word...',
      icon: FileDown,
      iconTone: 'bg-blue-50 text-blue-700',
      buttonTone: 'bg-slate-900 text-white hover:bg-slate-800',
      onClick: handleDownloadWordDictionary,
      previewUrl: undefined as string | undefined,
    },
    {
      key: 'uml' as DocActionKey,
      title: 'Informe Técnico de Análisis y Modelado UML',
      meta: 'Documento PDF (.pdf) · 18 páginas · Casos de Uso, Swimlanes, Comunicación y PlantUML',
      description:
        'Compila la especificación formal UML del Repositorio Digital UPTMKR: casos de uso (CU-01 a CU-08), diagrama general e individuales, diagrama de actividades con carriles, diagrama de comunicación y código fuente PlantUML.',
      buttonLabel: 'Informe UML (.pdf)',
      loadingLabel: 'Descargando PDF...',
      icon: FileText,
      iconTone: 'bg-amber-50 text-amber-700',
      buttonTone: 'bg-slate-900 text-white hover:bg-slate-800',
      onClick: handleDownloadUmlReport,
      previewUrl: '/informe_analisis_y_modelado_uml_UPTMKR.pdf',
    },
  ];

  return (
    <div className="p-6 space-y-8">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Documentación del Software
        </h2>
        <p className="text-sm text-slate-500 font-medium mt-1">
          Descarga los manuales técnicos, el informe de análisis y modelado UML, la guía de despliegue en hosting privado, el diccionario de datos, el código fuente y sincroniza tus cambios con GitHub.
        </p>
      </div>

      <GitHubSyncCard />

      {feedback && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between gap-3 text-sm font-semibold border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <div className="flex items-center space-x-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            ) : (
              <AlertTriangle className="h-5 w-5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-bold hover:underline shrink-0 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {documents.map((doc) => {
          const isBusy = activeDownload === doc.key;
          const isDisabled = activeDownload !== null;
          const Icon = doc.icon;

          return (
            <div
              key={doc.key}
              className={`bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between gap-6 ${
                doc.key === 'uml' ? 'md:col-span-2' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl shrink-0 ${doc.iconTone}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                      {doc.title}
                    </h3>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      {doc.meta}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {doc.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
                {doc.previewUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewPdfUrl({ title: doc.title, url: doc.previewUrl! })
                    }
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Eye className="h-4 w-4 shrink-0" />
                    <span>Ver PDF</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={doc.onClick}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer ${doc.buttonTone}`}
                >
                  {isBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                  ) : (
                    <Icon className="h-4 w-4 shrink-0" />
                  )}
                  <span>{isBusy ? doc.loadingLabel : doc.buttonLabel}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {previewPdfUrl && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          onClick={() => setPreviewPdfUrl(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 truncate">
                  {previewPdfUrl.title}
                </h3>
                <p className="text-xs text-slate-500">Vista previa del documento PDF</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadUmlReport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>Descargar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewPdfUrl(null)}
                  className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Cerrar vista previa"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <iframe
              src={previewPdfUrl.url}
              title={previewPdfUrl.title}
              className="w-full flex-1 bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
