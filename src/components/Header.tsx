import { Sprout, Wallet } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useState } from 'react';
import WalletButton from './WalletButton';

interface HeaderProps {
  onNavigate: (page: string) => void;
  currentPage: string;
}

export default function Header({ onNavigate, currentPage }: HeaderProps) {
  const { user, profile, signOut } = useAuth();

  
  return (
    <header className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <button
            onClick={() => onNavigate('landing')}
            className="flex items-center space-x-2 hover:opacity-80 transition"
          >
            <Sprout className="h-8 w-8 text-green-600" />
            <span className="text-2xl font-bold text-gray-900">SugarCane</span>
          </button>

          <nav className="hidden md:flex items-center space-x-6">
            {user && profile && (
              <>
                <button
                  onClick={() => onNavigate('marketplace')}
                  className={`text-sm font-medium transition ${
                    currentPage === 'marketplace'
                      ? 'text-green-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Marketplace
                </button>

                {profile.role === 'producer' && (
                  <button
                    onClick={() => onNavigate('producer')}
                    className={`text-sm font-medium transition ${
                      currentPage === 'producer'
                        ? 'text-green-600'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Mi Panel
                  </button>
                )}

                {profile.role === 'enterprise' && (
                  <button
                    onClick={() => onNavigate('enterprise')}
                    className={`text-sm font-medium transition ${
                      currentPage === 'enterprise'
                        ? 'text-green-600'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Mi Panel
                  </button>
                )}

                {profile.role === 'verifier' && (
                  <button
                    onClick={() => onNavigate('verifier')}
                    className={`text-sm font-medium transition ${
                      currentPage === 'verifier'
                        ? 'text-green-600'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Panel Admin
                  </button>
                )}
              </>
            )}
          </nav>

          <div className="flex items-center space-x-4">

            <WalletButton />
            
            {user && profile ? (
              <div className="flex items-center space-x-4">
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-medium text-gray-900">{profile.full_name}</p>
                  <p className="text-xs text-gray-500 capitalize">{profile.role}</p>
                </div>
                <button
                  onClick={signOut}
                  className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg font-medium hover:bg-red-200 transition"
                >
                  Salir
                </button>
              </div>
            ) : (
              <button
                onClick={() => onNavigate('auth')}
                className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition"
              >
                Iniciar Sesión
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
