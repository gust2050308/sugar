import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Header from './components/Header';
import LandingPage from './components/LandingPage';
import AuthPage from './components/AuthPage';
import ProducerDashboard from './components/ProducerDashboard';
import EnterpriseDashboard from './components/EnterpriseDashboard';
import VerifierDashboard from './components/VerifierDashboard';
import Marketplace from './components/Marketplace';
import CertificateDetail from './components/CertificateDetail';
import { Toaster } from "@/components/ui/sonner";

function AppContent() {
  const [currentPage, setCurrentPage] = useState('landing');
  const [selectedCertificateId, setSelectedCertificateId] = useState<string | null>(null);
  const { user, profile, loading } = useAuth();

  useEffect(() => {
    if (!loading && user && profile && currentPage === 'landing') {
      if (profile.role === 'producer') {
        setCurrentPage('producer');
      } else if (profile.role === 'enterprise') {
        setCurrentPage('marketplace');
      } else if (profile.role === 'verifier') {
        setCurrentPage('verifier');
      }
    }
  }, [user, profile, loading, currentPage]);

  const handleNavigate = (page: string, id?: string) => {
    if (page === 'certificate' && id) {
      setSelectedCertificateId(id);
      setCurrentPage('certificate');
    } else {
      setCurrentPage(page);
      setSelectedCertificateId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-lg text-gray-600">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {
        
      }
      <Header onNavigate={handleNavigate} currentPage={currentPage} />

      {currentPage === 'landing' && <LandingPage onNavigate={handleNavigate} />}
      {currentPage === 'auth' && <AuthPage onNavigate={handleNavigate} />}
      {currentPage === 'marketplace' && <Marketplace onNavigate={handleNavigate} />}
      {currentPage === 'certificate' && selectedCertificateId && (
        <CertificateDetail certificateId={selectedCertificateId} onNavigate={handleNavigate} />
      )}

      {user && profile && (
        <>
          {currentPage === 'producer' && profile.role === 'producer' && (
            <ProducerDashboard onNavigate={handleNavigate} />
          )}
          {currentPage === 'enterprise' && profile.role === 'enterprise' && (
            <EnterpriseDashboard onNavigate={handleNavigate} />
          )}
          {currentPage === 'verifier' && profile.role === 'verifier' && (
            <VerifierDashboard onNavigate={handleNavigate} />
          )}
        </>
      )}
      <Toaster position="top-center" />

      
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
