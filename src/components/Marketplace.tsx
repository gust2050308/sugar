import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Leaf, MapPin, Award, ExternalLink, Filter } from 'lucide-react';
import { toast } from 'sonner';

interface MarketplaceProps {
  onNavigate: (page: string, id?: string) => void;
}

interface TokenWithDetails {
  id: string;
  price_usd: number;
  certificate_id: string;
  producer_id: string;
  certificate: {
    certificate_number: string;
    co2_reduced_tons: number;
    hectares: number;
    certifier_name: string;
    blockchain_hash: string;
  };
  producer: {
    location_municipality: string;
    location_state: string;
    cane_variety: string;
  };
  profile: {
    full_name: string;
  };
}

export default function Marketplace({ onNavigate }: MarketplaceProps) {
  const [tokens, setTokens] = useState<TokenWithDetails[]>([]);
  const [filteredTokens, setFilteredTokens] = useState<TokenWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    region: '',
    priceMax: '',
    certifier: '',
  });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadTokens();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [tokens, filters]);

  const loadTokens = async () => {
    try {
      const { data, error } = await supabase
        .from('tokens')
        .select(
          `
          *,
          certificate:certificates!inner (
            certificate_number,
            co2_reduced_tons,
            hectares,
            certifier_name,
            blockchain_hash,
            producer_id
          ),
          producer:producers!inner (
            location_municipality,
            location_state,
            cane_variety,
            user_id
          )
        `
        )
        .eq('is_available', true);

      if (error) throw error;

      const tokensWithProfiles = await Promise.all(
        (data || []).map(async (token) => {
          const { data: profile } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', token.producer.user_id)
            .maybeSingle();

          return {
            ...token,
            profile: profile || { full_name: 'Productor' },
          };
        })
      );

      setTokens(tokensWithProfiles);
    } catch (error) {
      console.error('Error loading tokens:', error);
      toast.error('No se pudieron cargar los tokens. Intenta recargar la página.');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...tokens];

    if (filters.region) {
      filtered = filtered.filter(
        (token) =>
          token.producer.location_state.toLowerCase().includes(filters.region.toLowerCase()) ||
          token.producer.location_municipality.toLowerCase().includes(filters.region.toLowerCase())
      );
    }

    if (filters.priceMax) {
      filtered = filtered.filter((token) => token.price_usd <= parseFloat(filters.priceMax));
    }

    if (filters.certifier) {
      filtered = filtered.filter((token) =>
        token.certificate.certifier_name.toLowerCase().includes(filters.certifier.toLowerCase())
      );
    }

    setFilteredTokens(filtered);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-lg text-gray-600">Cargando marketplace...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Marketplace de Tokens Verdes</h1>
            <p className="text-gray-600">
              Cada token representa 10 toneladas de CO₂ reducidas y verificadas
            </p>
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center space-x-2 px-6 py-3 bg-white border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition"
          >
            <Filter className="h-5 w-5" />
            <span>Filtros</span>
          </button>
        </div>

        {showFilters && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-8">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Filtrar Tokens</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Región</label>
                <input
                  type="text"
                  placeholder="Estado o municipio"
                  value={filters.region}
                  onChange={(e) => setFilters({ ...filters, region: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Precio Máximo (USD)
                </label>
                <input
                  type="number"
                  placeholder="100"
                  value={filters.priceMax}
                  onChange={(e) => setFilters({ ...filters, priceMax: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Certificador</label>
                <input
                  type="text"
                  placeholder="Protocolo Tucán"
                  value={filters.certifier}
                  onChange={(e) => setFilters({ ...filters, certifier: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        )}

        <div className="mb-6">
          <p className="text-sm text-gray-600">
            Mostrando <span className="font-semibold">{filteredTokens.length}</span> tokens
            disponibles
          </p>
        </div>

        {filteredTokens.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <Leaf className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              No hay tokens disponibles en este momento
            </h3>
            <p className="text-gray-600">Intenta ajustar tus filtros o vuelve más tarde</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTokens.map((token) => (
              <div
                key={token.id}
                className="bg-white rounded-xl shadow-md hover:shadow-xl transition overflow-hidden group cursor-pointer"
                onClick={() => onNavigate('certificate', token.certificate_id)}
              >
                <div className="relative h-48 bg-gradient-to-br from-green-400 to-green-600 overflow-hidden">
                  <div className="absolute inset-0 opacity-20">
                    <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMtNi42MjcgMC0xMiA1LjM3My0xMiAxMnM1LjM3MyAxMiAxMiAxMiAxMi01LjM3MyAxMi0xMi01LjM3My0xMi0xMi0xMnptMCAxOGMtMy4zMTQgMC02LTIuNjg2LTYtNnMyLjY4Ni02IDYtNiA2IDIuNjg2IDYgNi0yLjY4NiA2LTYgNnoiIGZpbGw9IiNGRkYiLz48L2c+PC9zdmc+')] animate-pulse"></div>
                  </div>
                  <div className="absolute top-4 right-4 bg-white px-3 py-1 rounded-full">
                    <span className="text-sm font-bold text-green-600">
                      {token.certificate.co2_reduced_tons} tCO₂
                    </span>
                  </div>
                  <div className="absolute bottom-4 left-4">
                    <Leaf className="h-16 w-16 text-white opacity-80" />
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex items-center space-x-2 mb-3">
                    <Award className="h-4 w-4 text-green-600" />
                    <span className="text-xs font-medium text-green-600">
                      {token.certificate.certifier_name}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-gray-900 mb-2">{token.profile.full_name}</h3>

                  <div className="flex items-center space-x-2 text-sm text-gray-600 mb-4">
                    <MapPin className="h-4 w-4" />
                    <span>
                      {token.producer.location_municipality}, {token.producer.location_state}
                    </span>
                  </div>

                  <div className="border-t border-gray-200 pt-4 mb-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600 mb-1">Hectáreas</p>
                        <p className="font-semibold text-gray-900">{token.certificate.hectares}</p>
                      </div>
                      <div>
                        <p className="text-gray-600 mb-1">Variedad</p>
                        <p className="font-semibold text-gray-900">{token.producer.cane_variety}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Precio</p>
                      <p className="text-2xl font-bold text-green-600">
                        ${token.price_usd}
                        <span className="text-sm text-gray-600 font-normal"> USD</span>
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate('certificate', token.certificate_id);
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition group-hover:scale-105"
                    >
                      Ver Detalles
                    </button>
                  </div>

                  {token.certificate.blockchain_hash && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(
                            `https://stellar.expert/explorer/public/tx/${token.certificate.blockchain_hash}`,
                            '_blank'
                          );
                        }}
                        className="flex items-center space-x-2 text-xs text-green-600 hover:text-green-700 font-medium"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>Ver en Blockchain</span>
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
  );
}
