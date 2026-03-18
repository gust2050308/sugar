import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Certificate } from '../lib/supabase';
import {
  Award,
  MapPin,
  Calendar,
  Leaf,
  ExternalLink,
  CheckCircle2,
  Copy,
  ShoppingCart,
} from 'lucide-react';
import { toast } from "sonner";

interface CertificateDetailProps {
  certificateId: string;
  onNavigate: (page: string) => void;
}

interface CertificateWithDetails extends Certificate {
  producer: {
    location_municipality: string;
    location_state: string;
    cane_variety: string;
    hectares: number;
    user_id: string;
  };
  profile: {
    full_name: string;
  };
  report: {
    water_used_m3: number;
    avg_temperature_celsius: number;
    agrochemicals_used: boolean;
    report_month: string;
  };
  token?: {
    id: string;
    price_usd: number;
    is_available: boolean;
  };
}

export default function CertificateDetail({ certificateId, onNavigate }: CertificateDetailProps) {
  const { user, profile } = useAuth();
  const [certificate, setCertificate] = useState<CertificateWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [purchasing, setPurchasing] = useState(false);

  useEffect(() => {
    loadCertificate();
  }, [certificateId]);

  const loadCertificate = async () => {
    try {
      const { data: certData, error } = await supabase
        .from('certificates')
        .select(
          `
          *,
          producer:producers!inner (
            location_municipality,
            location_state,
            cane_variety,
            hectares,
            user_id
          ),
          report:reports!inner (
            water_used_m3,
            avg_temperature_celsius,
            agrochemicals_used,
            report_month
          )
        `
        )
        .eq('id', certificateId)
        .maybeSingle();

      if (error) throw error;
      if (!certData) return;

      const { data: profileData } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', certData.producer.user_id)
        .maybeSingle();

      const { data: tokenData } = await supabase
        .from('tokens')
        .select('*')
        .eq('certificate_id', certificateId)
        .maybeSingle();

      setCertificate({
        ...certData,
        profile: profileData || { full_name: 'Productor' },
        token: tokenData || undefined,
      });
    } catch (error) {
      console.error('Error loading certificate:', error);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePurchase = async () => {
    if (!user || !profile || !certificate?.token) return;

    setPurchasing(true);
    try {
      const mockBlockchainHash = `STELLAR_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const { error: purchaseError } = await supabase.from('purchases').insert([
        {
          token_id: certificate.token.id,
          enterprise_id: user.id,
          certificate_id: certificate.id,
          price_paid_usd: certificate.token.price_usd,
          blockchain_hash: mockBlockchainHash,
        },
      ]);

      if (purchaseError) throw purchaseError;

      await supabase
        .from('tokens')
        .update({ is_available: false })
        .eq('id', certificate.token.id);

      await supabase
        .from('certificates')
        .update({ is_sold: true })
        .eq('id', certificate.id);

      toast.success("Compra realizada con éxito. Transacción registrada en blockchain.");
      onNavigate('enterprise');
    } catch (error) {
      console.error('Error purchasing token:', error);
      toast.error("Error al procesar la compra");
    } finally {
      setPurchasing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-lg text-gray-600">Cargando certificado...</div>
      </div>
    );
  }

  if (!certificate) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg text-gray-600 mb-4">Certificado no encontrado</p>
          <button
            onClick={() => onNavigate('marketplace')}
            className="px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition"
          >
            Volver al Marketplace
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => onNavigate('marketplace')}
          className="mb-6 text-green-600 hover:text-green-700 font-medium"
        >
          ← Volver al Marketplace
        </button>

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-green-600 to-green-700 p-8 text-white">
            <div className="flex items-center space-x-3 mb-4">
              <div className="flex items-center justify-center w-12 h-12 bg-white/20 rounded-full">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <p className="text-green-100 text-sm font-medium">Certificado Verificado</p>
                <h1 className="text-2xl font-bold">#{certificate.certificate_number}</h1>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <CheckCircle2 className="h-5 w-5" />
              <span className="text-green-100">Certificado por {certificate.certifier_name}</span>
            </div>
          </div>

          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div>
                <h2 className="text-lg font-bold text-gray-900 mb-4">Información del Productor</h2>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">Nombre</p>
                    <p className="font-semibold text-gray-900">{certificate.profile.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Ubicación</p>
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-4 w-4 text-gray-400" />
                      <p className="font-semibold text-gray-900">
                        {certificate.producer.location_municipality},{' '}
                        {certificate.producer.location_state}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Variedad de Caña</p>
                    <p className="font-semibold text-gray-900">{certificate.producer.cane_variety}</p>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-lg font-bold text-gray-900 mb-4">Impacto Ambiental</h2>
                <div className="space-y-3">
                  <div className="bg-green-50 rounded-lg p-4">
                    <div className="flex items-center space-x-3 mb-2">
                      <Leaf className="h-8 w-8 text-green-600" />
                      <div>
                        <p className="text-sm text-gray-600">CO₂ Reducido</p>
                        <p className="text-3xl font-bold text-green-600">
                          {certificate.co2_reduced_tons} tCO₂
                        </p>
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Hectáreas Certificadas</p>
                    <p className="font-semibold text-gray-900">{certificate.hectares}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Fecha de Emisión</p>
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <p className="font-semibold text-gray-900">
                        {new Date(certificate.issued_at).toLocaleDateString('es-MX', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-6 mb-8">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Datos del Reporte</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Mes del Reporte</p>
                  <p className="font-semibold text-gray-900">
                    {new Date(certificate.report.report_month).toLocaleDateString('es-MX', {
                      year: 'numeric',
                      month: 'long',
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Agua Usada</p>
                  <p className="font-semibold text-gray-900">
                    {certificate.report.water_used_m3} m³
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Temperatura Promedio</p>
                  <p className="font-semibold text-gray-900">
                    {certificate.report.avg_temperature_celsius}°C
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Agroquímicos</p>
                  <p className="font-semibold text-gray-900">
                    {certificate.report.agrochemicals_used ? 'Sí' : 'No'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-green-50 rounded-xl p-6 mb-8">
              <h2 className="text-lg font-bold text-gray-900 mb-3">
                Verificación en Blockchain
              </h2>
              <p className="text-sm text-gray-600 mb-4">
                Este certificado está registrado en la red Stellar para garantizar su autenticidad
                e inmutabilidad.
              </p>

              {certificate.blockchain_hash ? (
                <>
                  <div className="flex items-center space-x-2 mb-4">
                    <code className="flex-1 bg-white px-4 py-3 rounded-lg text-xs font-mono text-gray-800 overflow-x-auto">
                      {certificate.blockchain_hash}
                    </code>
                    <button
                      onClick={() => copyToClipboard(certificate.blockchain_hash)}
                      className="p-3 bg-white hover:bg-gray-50 rounded-lg transition"
                      title="Copiar hash"
                    >
                      <Copy className="h-4 w-4 text-gray-600" />
                    </button>
                  </div>
                  {copied && (
                    <p className="text-sm text-green-600 font-medium mb-4">Hash copiado</p>
                  )}
                  <button
                    onClick={() =>
                      window.open(
                        `https://stellar.expert/explorer/public/tx/${certificate.blockchain_hash}`,
                        '_blank'
                      )
                    }
                    className="flex items-center space-x-2 text-green-600 hover:text-green-700 font-medium"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Ver transacción en Stellar Explorer</span>
                  </button>
                </>
              ) : (
                <p className="text-sm text-gray-600">Registro blockchain pendiente</p>
              )}
            </div>

            {certificate.token && certificate.token.is_available && profile?.role === 'enterprise' && (
              <div className="border-t pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Precio del Token</p>
                    <p className="text-3xl font-bold text-green-600">
                      ${certificate.token.price_usd}
                      <span className="text-lg text-gray-600 font-normal"> USD</span>
                    </p>
                  </div>
                  <button
                    onClick={handlePurchase}
                    disabled={purchasing}
                    className="flex items-center space-x-2 px-8 py-4 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ShoppingCart className="h-5 w-5" />
                    <span>{purchasing ? 'Procesando...' : 'Comprar Token'}</span>
                  </button>
                </div>
              </div>
            )}

            {certificate.is_sold && (
              <div className="border-t pt-6">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="text-yellow-800 font-medium">
                    Este token ya ha sido vendido y no está disponible.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
