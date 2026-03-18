import { useEffect, useState } from 'react';
import { supabase, Report } from '../lib/supabase';
import { FileText, CheckCircle2, XCircle, Clock, Award } from 'lucide-react';
import { toast } from 'sonner';


interface VerifierDashboardProps {
  onNavigate: (page: string) => void;
}

interface ReportWithProducer extends Report {
  producer: {
    location_municipality: string;
    location_state: string;
    cane_variety: string;
    user_id: string;
  };
  profile: {
    full_name: string;
  };
}

export default function VerifierDashboard({ onNavigate }: VerifierDashboardProps) {
  const [reports, setReports] = useState<ReportWithProducer[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  useEffect(() => {
    loadReports();
  }, [filter]);

  const loadReports = async () => {
    try {
      let query = supabase
        .from('reports')
        .select(
          `
          *,
          producer:producers!inner (
            location_municipality,
            location_state,
            cane_variety,
            user_id
          )
        `
        )
        .order('created_at', { ascending: false });

      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;

      if (error) throw error;

      const reportsWithProfiles = await Promise.all(
        (data || []).map(async (report) => {
          const { data: profile } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', report.producer.user_id)
            .maybeSingle();

          return {
            ...report,
            profile: profile || { full_name: 'Productor' },
          };
        })
      );

      setReports(reportsWithProfiles);
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (reportId: string, producerId: string) => {
    setProcessingId(reportId);
    try {
      const { error: updateError } = await supabase
        .from('reports')
        .update({
          status: 'approved',
          verifier_notes: notes[reportId] || 'Reporte aprobado',
        })
        .eq('id', reportId);

      if (updateError) throw updateError;

      const certificateNumber = `CC-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
      const mockBlockchainHash = `STELLAR_CERT_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const { data: reportData } = await supabase
        .from('reports')
        .select('reported_hectares')
        .eq('id', reportId)
        .maybeSingle();

      const { data: certificate, error: certError } = await supabase
        .from('certificates')
        .insert([
          {
            report_id: reportId,
            producer_id: producerId,
            certificate_number: certificateNumber,
            co2_reduced_tons: 10,
            hectares: reportData?.reported_hectares || 0,
            certifier_name: 'Protocolo Tucán',
            blockchain_hash: mockBlockchainHash,
          },
        ])
        .select()
        .single();

      if (certError) throw certError;

      const tokenPrice = 50 + Math.random() * 50;

      const { error: tokenError } = await supabase.from('tokens').insert([
        {
          certificate_id: certificate.id,
          producer_id: producerId,
          price_usd: Math.round(tokenPrice * 100) / 100,
          is_available: true,
        },
      ]);

      if (tokenError) throw tokenError;

      toast.success('Reporte aprobado y certificado creado exitosamente');
      loadReports();
    } catch (error) {
      console.error('Error approving report:', error);
      toast.error('Error al aprobar el reporte');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (reportId: string) => {
    setProcessingId(reportId);
    try {
      const { error } = await supabase
        .from('reports')
        .update({
          status: 'rejected',
          verifier_notes: notes[reportId] || 'Reporte rechazado',
        })
        .eq('id', reportId);

      if (error) throw error;

      toast.success('Reporte rechazado');
      loadReports();
    } catch (error) {
      console.error('Error rejecting report:', error);
      toast.error('Error al rechazar el reporte');
    } finally {
      setProcessingId(null);
    }
  };

  const stats = {
    total: reports.length,
    pending: reports.filter((r) => r.status === 'pending').length,
    approved: reports.filter((r) => r.status === 'approved').length,
    rejected: reports.filter((r) => r.status === 'rejected').length,
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-lg text-gray-600">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Panel de Verificación</h1>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center space-x-3 mb-2">
              <FileText className="h-5 w-5 text-gray-600" />
              <p className="text-sm font-medium text-gray-600">Total Reportes</p>
            </div>
            <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center space-x-3 mb-2">
              <Clock className="h-5 w-5 text-yellow-600" />
              <p className="text-sm font-medium text-gray-600">Pendientes</p>
            </div>
            <p className="text-3xl font-bold text-yellow-600">{stats.pending}</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center space-x-3 mb-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <p className="text-sm font-medium text-gray-600">Aprobados</p>
            </div>
            <p className="text-3xl font-bold text-green-600">{stats.approved}</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center space-x-3 mb-2">
              <XCircle className="h-5 w-5 text-red-600" />
              <p className="text-sm font-medium text-gray-600">Rechazados</p>
            </div>
            <p className="text-3xl font-bold text-red-600">{stats.rejected}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <div className="flex space-x-2">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  filter === status
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {status === 'all'
                  ? 'Todos'
                  : status === 'pending'
                  ? 'Pendientes'
                  : status === 'approved'
                  ? 'Aprobados'
                  : 'Rechazados'}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Reportes para Revisión</h2>

          {reports.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No hay reportes en esta categoría</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reports.map((report) => (
                <div
                  key={report.id}
                  className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition"
                >
                  <div className="flex flex-col lg:flex-row gap-6">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-4">
                        <div className="flex items-center justify-center w-10 h-10 bg-green-100 rounded-lg">
                          <Award className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900">{report.profile.full_name}</h3>
                          <p className="text-sm text-gray-600">
                            {report.producer.location_municipality}, {report.producer.location_state}
                          </p>
                        </div>
                        <span
                          className={`ml-auto px-3 py-1 rounded-full text-xs font-medium ${
                            report.status === 'approved'
                              ? 'bg-green-100 text-green-700'
                              : report.status === 'rejected'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-yellow-100 text-yellow-700'
                          }`}
                        >
                          {report.status === 'approved'
                            ? 'Aprobado'
                            : report.status === 'rejected'
                            ? 'Rechazado'
                            : 'Pendiente'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                        <div>
                          <p className="text-gray-600">Mes</p>
                          <p className="font-semibold">
                            {new Date(report.report_month + 'T00:00:00').toLocaleDateString('es-MX', {
                              year: 'numeric',
                              month: 'short',
                              timeZone: 'UTC',
                            })}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-600">Hectáreas</p>
                          <p className="font-semibold">{report.reported_hectares}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Certificado Parcelario</p>
                          <p className="font-semibold">{report.certificate_number || 'No registrado'}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Agua (m³)</p>
                          <p className="font-semibold">{report.water_used_m3}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Temperatura</p>
                          <p className="font-semibold">{report.avg_temperature_celsius}°C</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Variedad</p>
                          <p className="font-semibold">{report.cane_variety}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Agroquímicos</p>
                          <p className="font-semibold">{report.agrochemicals_used ? 'Sí' : 'No'}</p>
                        </div>
                        {report.agrochemicals_used && (
                          <div>
                            <p className="text-gray-600">Tipo</p>
                            <p className="font-semibold">{report.agrochemical_type}</p>
                          </div>
                        )}
                      </div>

                      {report.status === 'pending' && (
                        <div className="mt-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Notas del Verificador
                          </label>
                          <textarea
                            value={notes[report.id] || ''}
                            onChange={(e) =>
                              setNotes({ ...notes, [report.id]: e.target.value })
                            }
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                            rows={2}
                            placeholder="Agregar observaciones..."
                          />
                        </div>
                      )}

                      {report.verifier_notes && report.status !== 'pending' && (
                        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                          <p className="text-xs text-gray-600 mb-1">Notas:</p>
                          <p className="text-sm text-gray-800">{report.verifier_notes}</p>
                        </div>
                      )}
                    </div>

                    {report.status === 'pending' && (
                      <div className="flex flex-col space-y-3 lg:w-48">
                        <button
                          onClick={() => handleApprove(report.id, report.producer_id)}
                          disabled={processingId === report.id}
                          className="flex items-center justify-center space-x-2 px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>{processingId === report.id ? 'Procesando...' : 'Aprobar'}</span>
                        </button>
                        <button
                          onClick={() => handleReject(report.id)}
                          disabled={processingId === report.id}
                          className="flex items-center justify-center space-x-2 px-4 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition disabled:opacity-50"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>{processingId === report.id ? 'Procesando...' : 'Rechazar'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
