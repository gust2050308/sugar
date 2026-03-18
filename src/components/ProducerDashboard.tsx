import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Producer, Report } from '../lib/supabase';
import { MapPin, Sprout, FileText, Award, Plus, Calendar } from 'lucide-react';
import { toast } from 'sonner';

interface ProducerDashboardProps {
  onNavigate: (page: string) => void;
}

export default function ProducerDashboard({ onNavigate }: ProducerDashboardProps) {
  const { user } = useAuth();
  const [producer, setProducer] = useState<Producer | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [showRegistration, setShowRegistration] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    producer_id_number: '',
    hectares: '',
    cane_variety: '',
    location_municipality: '',
    location_state: '',
  });

  const [reportData, setReportData] = useState({
    report_month: '',
    water_used_m3: '',
    avg_temperature_celsius: '',
    agrochemicals_used: false,
    agrochemical_type: '',
    reported_hectares: '',
    cane_variety: '',
    certificate_number: '',
  });

  useEffect(() => {
    loadProducerData();
  }, [user]);

  const loadProducerData = async () => {
    if (!user) return;

    try {
      const { data: producerData } = await supabase
        .from('producers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (producerData) {
        setProducer(producerData);
        loadReports(producerData.id);
      } else {
        setShowRegistration(true);
      }
    } catch (error) {
      console.error('Error loading producer:', error);
      toast.error('No se pudo cargar tu información. Intenta recargar la página.');
    } finally {
      setLoading(false);
    }
  };

  const loadReports = async (producerId: string) => {
    const { data } = await supabase
      .from('reports')
      .select('*')
      .eq('producer_id', producerId)
      .order('created_at', { ascending: false });

    if (data) setReports(data);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('producers')
        .insert([
          {
            user_id: user.id,
            ...formData,
            hectares: parseFloat(formData.hectares),
          },
        ])
        .select()
        .single();

      if (error) throw error;
      setProducer(data);
      setShowRegistration(false);
      toast.success('Registro completado correctamente');
    } catch (error) {
      console.error('Error registering:', error);
      toast.error('No se pudo registrar el productor. Revisa tus datos.');
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!producer) return;

    try {
      const { error } = await supabase.from('reports').insert([
  {
    producer_id: producer.id,
    report_month: `${reportData.report_month}-01`,
    water_used_m3: parseFloat(reportData.water_used_m3),
    avg_temperature_celsius: parseFloat(reportData.avg_temperature_celsius),
    reported_hectares: parseFloat(reportData.reported_hectares),
    agrochemicals_used: reportData.agrochemicals_used,
    agrochemical_type: reportData.agrochemical_type,
    cane_variety: reportData.cane_variety,
    certificate_number: reportData.certificate_number,
  },
])


      if (error) throw error;
      setShowReportForm(false);
      loadReports(producer.id);
      setReportData({
        report_month: '',
        water_used_m3: '',
        avg_temperature_celsius: '',
        agrochemicals_used: false,
        agrochemical_type: '',
        reported_hectares: '',
        cane_variety: '',
        certificate_number: '',
      });
      toast.success('Reporte enviado correctamente');
    } catch (error) {
      console.error('Error submitting report:', error);
      toast.error('No se pudo enviar el reporte. Intenta de nuevo.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-lg text-gray-600">Cargando...</div>
      </div>
    );
  }

  if (showRegistration) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-lg p-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Registro de Productor</h2>
          <p className="text-gray-600 mb-8">
            Completa tu perfil para comenzar a generar tokens verdes
          </p>

          <form onSubmit={handleRegister} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ID de Productor / RFC
              </label>
              <input
                type="text"
                required
                value={formData.producer_id_number}
                onChange={(e) =>
                  setFormData({ ...formData, producer_id_number: e.target.value })
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Hectáreas Cultivadas
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.hectares}
                  onChange={(e) => setFormData({ ...formData, hectares: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Variedad de Caña
                </label>
                <select
                  required
                  value={formData.cane_variety}
                  onChange={(e) => setFormData({ ...formData, cane_variety: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="">Seleccionar...</option>
                  <option value="CO 997">CO 997</option>
                  <option value="CP 72-2086">CP 72-2086</option>
                  <option value="Mex 69-290">Mex 69-290</option>
                  <option value="Mex 79-431">Mex 79-431</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Municipio</label>
                <input
                  type="text"
                  required
                  value={formData.location_municipality}
                  onChange={(e) =>
                    setFormData({ ...formData, location_municipality: e.target.value })
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
                <input
                  type="text"
                  required
                  value={formData.location_state}
                  onChange={(e) => setFormData({ ...formData, location_state: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex items-start">
              <input type="checkbox" required className="mt-1 mr-3" />
              <label className="text-sm text-gray-600">
                Acepto que mis datos sean verificados por la autoridad competente para la emisión de
                certificados digitales.
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition"
            >
              Registrarme como Productor
            </button>
          </form>

          <p className="mt-6 text-sm text-gray-600 text-center">
            Tu cuenta será verificada antes de poder generar tokens.
          </p>
        </div>
      </div>
    );
  }

  if (!producer) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Panel del Productor</h1>
          <button
            onClick={() => setShowReportForm(true)}
            className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition"
          >
            <Plus className="h-5 w-5" />
            <span>Enviar Reporte</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center space-x-3 mb-2">
              <Sprout className="h-5 w-5 text-green-600" />
              <p className="text-sm font-medium text-gray-600">Hectáreas Activas</p>
            </div>
            <p className="text-3xl font-bold text-gray-900">{producer.hectares}</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center space-x-3 mb-2">
              <FileText className="h-5 w-5 text-green-600" />
              <p className="text-sm font-medium text-gray-600">Reportes Enviados</p>
            </div>
            <p className="text-3xl font-bold text-gray-900">{reports.length}</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center space-x-3 mb-2">
              <Award className="h-5 w-5 text-green-600" />
              <p className="text-sm font-medium text-gray-600">Estado</p>
            </div>
            <p className="text-lg font-bold text-gray-900">
              {producer.is_verified ? 'Verificado' : 'Pendiente'}
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center space-x-3 mb-2">
              <MapPin className="h-5 w-5 text-green-600" />
              <p className="text-sm font-medium text-gray-600">Ubicación</p>
            </div>
            <p className="text-sm font-bold text-gray-900">{producer.location_municipality}</p>
            <p className="text-xs text-gray-600">{producer.location_state}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Mis Reportes</h2>

          {reports.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No has enviado reportes aún</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reports.map((report) => (
                <div
                  key={report.id}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="text-sm font-semibold text-gray-900">
                          {new Date(report.report_month + 'T00:00:00').toLocaleDateString('es-MX', {
                            year: 'numeric',
                            month: 'long',
                            timeZone: 'UTC',
                          })}
                        </span>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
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
                            : 'En Revisión'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">Hectáreas</p>
                          <p className="font-semibold">{report.reported_hectares}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Agua (m³)</p>
                          <p className="font-semibold">{report.water_used_m3}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Temperatura (°C)</p>
                          <p className="font-semibold">{report.avg_temperature_celsius}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Agroquímicos</p>
                          <p className="font-semibold">
                            {report.agrochemicals_used ? 'Sí' : 'No'}
                          </p>
                        </div>
                      </div>
                      {report.verifier_notes && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                          <p className="text-xs text-gray-600 mb-1">Notas del Verificador:</p>
                          <p className="text-sm text-gray-800">{report.verifier_notes}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showReportForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-8 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Enviar Reporte Mensual</h2>

            <form onSubmit={handleSubmitReport} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mes del Reporte
                </label>
                <input
                  type="month"
                  required
                  value={reportData.report_month}
                  onChange={(e) => setReportData({ ...reportData, report_month: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Agua Utilizada (m³)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={reportData.water_used_m3}
                    onChange={(e) =>
                      setReportData({ ...reportData, water_used_m3: e.target.value })
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Temperatura Promedio (°C)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={reportData.avg_temperature_celsius}
                    onChange={(e) =>
                      setReportData({ ...reportData, avg_temperature_celsius: e.target.value })
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Hectáreas Reportadas
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={reportData.reported_hectares}
                    onChange={(e) =>
                      setReportData({ ...reportData, reported_hectares: e.target.value })
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Variedad de Caña
                  </label>
                  <select
                    required
                    value={reportData.cane_variety}
                    onChange={(e) =>
                      setReportData({ ...reportData, cane_variety: e.target.value })
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  >
                    <option value="">Seleccionar...</option>
                    <option value="CO 997">CO 997</option>
                    <option value="CP 72-2086">CP 72-2086</option>
                    <option value="Mex 69-290">Mex 69-290</option>
                    <option value="Mex 79-431">Mex 79-431</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Número de Certificado Parcelario
                </label>
                <input
                  type="text"
                  placeholder="Ej. CERT-123456"
                  value={reportData.certificate_number}
                  required
                  onChange={(e) =>
                    setReportData({ ...reportData, certificate_number: e.target.value})
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
              </div>

              <div>
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={reportData.agrochemicals_used}
                    onChange={(e) =>
                      setReportData({ ...reportData, agrochemicals_used: e.target.checked })
                    }
                    className="w-5 h-5 text-green-600 rounded focus:ring-green-500"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    ¿Se utilizaron agroquímicos?
                  </span>
                </label>
              </div>

              {reportData.agrochemicals_used && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tipo de Agroquímicos
                  </label>
                  <input
                    type="text"
                    value={reportData.agrochemical_type}
                    onChange={(e) =>
                      setReportData({ ...reportData, agrochemical_type: e.target.value })
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="Especificar tipo de agroquímicos"
                  />
                </div>
              )}

              <div className="flex space-x-4">
                <button
                  type="button"
                  onClick={() => setShowReportForm(false)}
                  className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition"
                >
                  Enviar Reporte
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
