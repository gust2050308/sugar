import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { TrendingUp, Award, ShoppingBag, ExternalLink, Calendar } from 'lucide-react';
import { toast } from 'sonner';

interface Purchase {
  id: string;
  price_paid_usd: number;
  blockchain_hash: string;
  purchased_at: string;
  certificate: {
    certificate_number: string;
    co2_reduced_tons: number;
    certifier_name: string;
  };
}

interface EnterpriseDashboardProps {
  onNavigate: (page: string) => void;
}

export default function EnterpriseDashboard({ onNavigate }: EnterpriseDashboardProps) {
  const { user } = useAuth();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalTokens: 0,
    totalCO2: 0,
    totalSpent: 0,
  });

  useEffect(() => {
    loadPurchases();
  }, [user]);

  const loadPurchases = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('purchases')
        .select(
          `
          *,
          certificate:certificates (
            certificate_number,
            co2_reduced_tons,
            certifier_name
          )
        `
        )
        .eq('enterprise_id', user.id)
        .order('purchased_at', { ascending: false });

      if (error) throw error;

      setPurchases(data || []);

      const totalTokens = data?.length || 0;
      const totalCO2 = data?.reduce((sum, p) => sum + p.certificate.co2_reduced_tons, 0) || 0;
      const totalSpent = data?.reduce((sum, p) => sum + p.price_paid_usd, 0) || 0;

      setStats({ totalTokens, totalCO2, totalSpent });
    } catch (error) {
      console.error('Error loading purchases:', error);
      toast.error("No se pudieron cargar las compras. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const monthlyData = purchases.reduce((acc, purchase) => {
    const month = new Date(purchase.purchased_at).toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'short',
    });
    acc[month] = (acc[month] || 0) + purchase.certificate.co2_reduced_tons;
    return acc;
  }, {} as Record<string, number>);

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
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Panel Empresarial</h1>
          <button
            onClick={() => onNavigate('marketplace')}
            className="px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition"
          >
            Comprar Más Tokens
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center space-x-3 mb-2">
              <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">CO₂ Compensado</p>
                <p className="text-3xl font-bold text-green-600">{stats.totalCO2}</p>
                <p className="text-xs text-gray-500">toneladas</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center space-x-3 mb-2">
              <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg">
                <Award className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Tokens Adquiridos</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalTokens}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center space-x-3 mb-2">
              <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg">
                <ShoppingBag className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Inversión Total</p>
                <p className="text-3xl font-bold text-gray-900">
                  ${stats.totalSpent.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500">USD</p>
              </div>
            </div>
          </div>
        </div>

        {Object.keys(monthlyData).length > 0 && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Compensación por Mes</h2>
            <div className="space-y-4">
              {Object.entries(monthlyData).map(([month, tons]) => (
                <div key={month} className="flex items-center space-x-4">
                  <div className="w-24 text-sm font-medium text-gray-600">{month}</div>
                  <div className="flex-1">
                    <div className="bg-gray-200 rounded-full h-8 overflow-hidden">
                      <div
                        className="bg-green-600 h-full flex items-center justify-end px-3 rounded-full transition-all"
                        style={{
                          width: `${Math.min((tons / stats.totalCO2) * 100, 100)}%`,
                        }}
                      >
                        <span className="text-white text-xs font-bold">{tons} tCO₂</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Mis Certificados</h2>

          {purchases.length === 0 ? (
            <div className="text-center py-12">
              <Award className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">No has adquirido tokens todavía</p>
              <button
                onClick={() => onNavigate('marketplace')}
                className="px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition"
              >
                Explorar Marketplace
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {purchases.map((purchase) => (
                <div
                  key={purchase.id}
                  className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="flex items-center justify-center w-10 h-10 bg-green-100 rounded-lg">
                          <Award className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900">
                            Certificado #{purchase.certificate.certificate_number}
                          </h3>
                          <p className="text-sm text-gray-600">
                            {purchase.certificate.certifier_name}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">CO₂ Compensado</p>
                          <p className="font-bold text-green-600">
                            {purchase.certificate.co2_reduced_tons} tCO₂
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-600">Precio Pagado</p>
                          <p className="font-semibold text-gray-900">
                            ${purchase.price_paid_usd} USD
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-600">Fecha de Compra</p>
                          <div className="flex items-center space-x-1">
                            <Calendar className="h-3 w-3 text-gray-400" />
                            <p className="font-semibold text-gray-900">
                              {new Date(purchase.purchased_at).toLocaleDateString('es-MX')}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-start">
                          {purchase.blockchain_hash && (
                            <button
                              onClick={() =>
                                window.open(
                                  `https://stellar.expert/explorer/public/tx/${purchase.blockchain_hash}`,
                                  '_blank'
                                )
                              }
                              className="flex items-center space-x-1 text-xs text-green-600 hover:text-green-700 font-medium"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>Ver en Blockchain</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {purchase.blockchain_hash && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <p className="text-xs text-gray-600 mb-2">Hash de Transacción:</p>
                      <code className="block bg-gray-50 px-3 py-2 rounded text-xs font-mono text-gray-800 overflow-x-auto">
                        {purchase.blockchain_hash}
                      </code>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
