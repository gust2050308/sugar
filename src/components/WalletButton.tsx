    import React, { useState } from 'react';
    import { Wallet } from 'lucide-react';

    declare global {
    interface Window {
        freighterApi?: {
        isConnected: () => Promise<boolean>;
        getPublicKey: () => Promise<string>;
        };
    }
    }

    export default function WalletButton() {
    const [walletConnected, setWalletConnected] = useState(false);
    const [publicKey, setPublicKey] = useState<string | null>(null);

    const handleConnectWallet = async () => {
        try {
        // Verificar si Freighter está disponible
        if (!window.freighterApi) {
            alert("⚠ No se detectó Freighter Wallet. Instálala desde: https://www.freighter.app");
            return;
        }

        const isConnected = await window.freighterApi.isConnected();
        if (!isConnected) {
            alert("🔒 Por favor, desbloquea tu Freighter Wallet.");
            return;
        }

        // Obtener clave pública
        const pk = await window.freighterApi.getPublicKey();
        console.log("✅ Wallet conectada. Public Key:", pk);

        setPublicKey(pk);
        setWalletConnected(true);

        } catch (error) {
        console.error("❌ Error al conectar con Freighter:", error);
        }
    };

    const handleDisconnect = () => {
        setWalletConnected(false);
        setPublicKey(null);
    };

    return (
        <div>
            <button
            type="button"
            onClick={walletConnected ? handleDisconnect : handleConnectWallet}
            className={`flex items-center gap-2 px-4 py-2 rounded ${
                walletConnected
                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
            >
            <Wallet className="h-4 w-4" />
            <span className="hidden sm:inline">
                {walletConnected
                ? `Conectada: ${publicKey?.slice(0, 6)}...${publicKey?.slice(-4)}`
                : 'Conectar Wallet'}
            </span>
            </button>
        </div>
    );
    }