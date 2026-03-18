import { Leaf, Building2, Link2, TrendingUp, Users, CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

interface LandingPageProps {
  onNavigate: (page: string) => void;
}

export default function LandingPage({ onNavigate }: LandingPageProps) {
  const [metrics, setMetrics] = useState({
    totalCO2: 0,
    activeProducers: 0,
    enterprises: 0,
  });

  useEffect(() => {
    loadMetrics();
  }, []);

  const loadMetrics = async () => {
    try {
      const { data: certificates, error: certError } = await supabase
        .from('certificates')
        .select('co2_reduced_tons');
      if (certError) throw certError;

      const { data: producers, error: prodError } = await supabase
        .from('producers')
        .select('id')
        .eq('is_verified', true);
      if (prodError) throw prodError;

      const { data: enterprises, error: entError } = await supabase
        .from('profiles')
        .select('id')
        .eq('role', 'enterprise');
      if (entError) throw entError;

      const totalCO2 = certificates?.reduce((sum, cert) => sum + cert.co2_reduced_tons, 0) || 0;

      setMetrics({
        totalCO2,
        activeProducers: producers?.length || 0,
        enterprises: enterprises?.length || 0,
      });
    } catch (error) {
      console.error('Error cargando métricas:', error);
      toast.error('No se pudieron cargar las métricas. Intenta recargar la página.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-20">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-6 animate-pulse">
            <Leaf className="h-10 w-10 text-green-600" />
          </div>
          <h1 className="text-5xl sm:text-6xl font-bold text-gray-900 mb-6">
            Transforma la caña
            <br />
            en un{' '}
            <span className="text-green-600 relative">
              activo verde
              <svg
                className="absolute -bottom-2 left-0 w-full"
                height="8"
                viewBox="0 0 200 8"
                fill="none"
              >
                <path
                  d="M1 5C40 2 80 1 120 3C160 5 180 6 199 5"
                  stroke="#00B37E"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed">
            Cada hectárea captura CO₂, cada token representa{' '}
            <span className="font-semibold text-green-600">10 toneladas reducidas</span>.
            Conectamos productores con empresas para un futuro más limpio.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button
              onClick={() => onNavigate('marketplace')}
              className="px-8 py-4 bg-green-600 text-white rounded-xl font-semibold text-lg hover:bg-green-700 transition transform hover:scale-105 shadow-lg hover:shadow-xl"
            >
              Explorar Marketplace
            </button>
            <button
              onClick={() => onNavigate('auth')}
              className="px-8 py-4 bg-white text-green-600 border-2 border-green-600 rounded-xl font-semibold text-lg hover:bg-green-50 transition transform hover:scale-105 shadow-lg hover:shadow-xl"
            >
              Comenzar Ahora
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
          <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition border border-gray-100">
            <div className="flex items-center justify-center w-14 h-14 bg-green-100 rounded-xl mb-4">
              <TrendingUp className="h-7 w-7 text-green-600" />
            </div>
            <h3 className="text-3xl font-bold text-green-600 mb-2">
              +{metrics.totalCO2.toLocaleString()}
            </h3>
            <p className="text-gray-600 font-medium">Toneladas de CO₂ Tokenizadas</p>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition border border-gray-100">
            <div className="flex items-center justify-center w-14 h-14 bg-green-100 rounded-xl mb-4">
              <Users className="h-7 w-7 text-green-600" />
            </div>
            <h3 className="text-3xl font-bold text-green-600 mb-2">{metrics.activeProducers}</h3>
            <p className="text-gray-600 font-medium">Productores Activos</p>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition border border-gray-100">
            <div className="flex items-center justify-center w-14 h-14 bg-green-100 rounded-xl mb-4">
              <Building2 className="h-7 w-7 text-green-600" />
            </div>
            <h3 className="text-3xl font-bold text-green-600 mb-2">{metrics.enterprises}</h3>
            <p className="text-gray-600 font-medium">Empresas Participantes</p>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-xl p-12 mb-20">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
            ¿Cómo funciona SugarCane?
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div className="text-center">
              <div className="flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-6 mx-auto">
                <Leaf className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Productores</h3>
              <p className="text-gray-600 leading-relaxed">
                Registran sus cultivos de caña y envían reportes mensuales sobre uso de recursos y
                prácticas agrícolas sostenibles.
              </p>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-6 mx-auto">
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Verificación</h3>
              <p className="text-gray-600 leading-relaxed">
                Organismos certificadores validan los datos y emiten certificados digitales
                respaldados por blockchain.
              </p>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-6 mx-auto">
                <Building2 className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Empresas</h3>
              <p className="text-gray-600 leading-relaxed">
                Compran tokens certificados en el marketplace para compensar su huella de carbono
                con total trazabilidad.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-600 to-green-700 rounded-3xl p-12 text-white text-center shadow-2xl">
          <div className="flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-6 mx-auto">
            <Link2 className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-3xl font-bold mb-4">Blockchain garantiza confianza</h2>
          <p className="text-xl text-green-50 mb-8 max-w-2xl mx-auto leading-relaxed">
            Cada token está respaldado por un certificado verificable en la red Stellar. Total
            transparencia, seguridad inmutable y trazabilidad completa.
          </p>
          <button
            onClick={() => onNavigate('marketplace')}
            className="px-8 py-4 bg-white text-green-600 rounded-xl font-semibold text-lg hover:bg-green-50 transition transform hover:scale-105 shadow-lg"
          >
            Ver Tokens Disponibles
          </button>
        </div>
      </div>
    </div>
  );
}
