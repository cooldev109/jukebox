import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Wallet, CreditCard, Music, Zap, RotateCcw, FileText, Smartphone, Copy, Plus } from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { formatBRL } from '@jukebox/shared';
import api from '../services/api.js';
import toast from 'react-hot-toast';
import type { Transaction } from '@jukebox/shared';
import BottomSheet from '../components/BottomSheet.js';

const TOPUP_AMOUNTS = [500, 1000, 2000, 5000];

export default function WalletPage() {
  const { t, i18n } = useTranslation();
  const walletBalance = useStore((s) => s.walletBalance);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showTopup, setShowTopup] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [pixData, setPixData] = useState<{
    pixQrCode: string;
    pixQrCodeBase64: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get('/wallet/transactions')
      .then(({ data }) => {
        setTransactions(data.data);
      })
      .catch(() => {});
  }, [walletBalance]);

  async function handlePixTopup() {
    if (!selectedAmount) return;
    setLoading(true);
    try {
      const { data } = await api.post('/wallet/topup/pix', { amount: selectedAmount });
      setPixData(data.data);
    } catch (err: any) {
      toast.error(err.response?.data?.error || t('wallet.pixError'));
    } finally {
      setLoading(false);
    }
  }

  function getTransactionLabel(tx: Transaction) {
    switch (tx.type) {
      case 'CREDIT_PURCHASE':
        return t('wallet.txCredit');
      case 'SONG_PAYMENT':
        return tx.description || t('wallet.txSong');
      case 'SKIP_QUEUE':
        return t('wallet.txSkip');
      case 'REFUND':
        return t('wallet.txRefund');
      default:
        return tx.type;
    }
  }

  function getTransactionIcon(tx: Transaction) {
    switch (tx.type) {
      case 'CREDIT_PURCHASE':
        return <CreditCard className="w-5 h-5 text-accent-green" />;
      case 'SONG_PAYMENT':
        return <Music className="w-5 h-5 text-primary-light" />;
      case 'SKIP_QUEUE':
        return <Zap className="w-5 h-5 text-amber-400" />;
      case 'REFUND':
        return <RotateCcw className="w-5 h-5 text-accent-blue" />;
      default:
        return <FileText className="w-5 h-5 text-gray-400" />;
    }
  }

  function getTransactionIconBg(tx: Transaction) {
    switch (tx.type) {
      case 'CREDIT_PURCHASE':
        return 'bg-gradient-to-br from-emerald-500/10 to-green-400/5';
      case 'SONG_PAYMENT':
        return 'bg-gradient-to-br from-violet-500/10 to-indigo-400/5';
      case 'SKIP_QUEUE':
        return 'bg-gradient-to-br from-amber-500/10 to-yellow-400/5';
      case 'REFUND':
        return 'bg-gradient-to-br from-blue-500/10 to-cyan-400/5';
      default:
        return 'bg-white/5';
    }
  }

  return (
    <div className="p-4">
      {/* Ambient background */}
      <div
        className="bg-ambient-image"
        style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1557683316-973673baf926?w=1200&q=60)' }}
      />

      {/* Balance card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card-glow p-6 text-center mb-6"
        style={{
          background:
            'linear-gradient(135deg, rgba(124,58,237,0.12) 0%, rgba(6,182,212,0.06) 30%, rgba(99,102,241,0.06) 60%, rgba(236,72,153,0.08) 100%)',
        }}
      >
        {/* Decorative gradient line */}
        <div className="h-0.5 bg-gradient-to-r from-transparent via-violet-500/50 to-transparent rounded-full mb-4" />

        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500/20 to-indigo-500/15 border border-violet-500/20 flex items-center justify-center mx-auto mb-3 animate-glow-pulse">
          <Wallet className="w-6 h-6 text-primary-light" />
        </div>
        <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-1">
          {t('wallet.balance')}
        </p>
        <p className="text-5xl font-extrabold gradient-text-shine mb-5">
          {formatBRL(walletBalance, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
        </p>
        <button
          onClick={() => {
            setShowTopup(true);
            setPixData(null);
            setSelectedAmount(null);
          }}
          className="text-white font-semibold px-6 py-2.5 rounded-xl transition-all duration-300 inline-flex items-center gap-2"
          style={{
            background: 'linear-gradient(135deg, #7c3aed, #06b6d4, #7c3aed)',
            backgroundSize: '200% 200%',
            boxShadow: '0 0 25px -5px rgba(124,58,237,0.4), 0 0 40px -10px rgba(6,182,212,0.15)',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>{t('wallet.addCredits')}</span>
        </button>
      </motion.div>

      {/* Transaction history heading with decorative divider */}
      <div className="flex items-center gap-3 mb-4">
        <h3 className="text-white font-semibold">{t('wallet.history')}</h3>
        <div className="flex-1 h-px bg-gradient-to-r from-white/10 to-transparent" />
      </div>

      {transactions.length === 0 ? (
        <p className="text-gray-600 text-center py-8 text-sm">{t('wallet.noTransactions')}</p>
      ) : (
        <motion.div
          className="space-y-2"
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
        >
          {transactions.map((tx) => (
            <motion.div
              key={tx.id}
              className="glass-card-hover p-3 flex items-center gap-3"
              variants={{
                hidden: { opacity: 0, x: -10 },
                visible: { opacity: 1, x: 0 },
              }}
            >
              <div
                className={`w-10 h-10 rounded-xl ${getTransactionIconBg(tx)} flex items-center justify-center flex-shrink-0`}
              >
                {getTransactionIcon(tx)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">
                  {getTransactionLabel(tx)}
                </p>
                <p className="text-gray-600 text-xs">
                  {new Date(tx.createdAt).toLocaleString(i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                </p>
              </div>
              <span
                className={`text-sm font-semibold ${
                  tx.type === 'CREDIT_PURCHASE' || tx.type === 'REFUND'
                    ? 'text-accent-green'
                    : 'text-red-400'
                }`}
              >
                {tx.type === 'CREDIT_PURCHASE' || tx.type === 'REFUND' ? '+' : '-'}
                {formatBRL(tx.amount, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
              </span>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Top-up bottom sheet */}
      <BottomSheet
        open={showTopup}
        onClose={() => setShowTopup(false)}
      >
        <h3 className="text-white font-bold text-lg mb-4">{t('wallet.addCredits')}</h3>

        {!pixData ? (
          <>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {TOPUP_AMOUNTS.map((amount) => (
                <button
                  key={amount}
                  onClick={() => setSelectedAmount(amount)}
                  className={`py-3 rounded-xl font-semibold transition-all duration-300 ${
                    selectedAmount === amount
                      ? 'text-white'
                      : 'bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10'
                  }`}
                  style={
                    selectedAmount === amount
                      ? {
                          background: 'linear-gradient(135deg, #7c3aed, #6366f1)',
                          boxShadow: '0 0 20px -5px rgba(124,58,237,0.4)',
                        }
                      : undefined
                  }
                >
                  {formatBRL(amount, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                </button>
              ))}
            </div>

            {selectedAmount && (
              <>
                {/* Decorative divider */}
                <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent my-4" />

                <div className="space-y-3">
                  <button
                    onClick={handlePixTopup}
                    disabled={loading}
                    className="w-full font-semibold py-3 rounded-xl transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2 text-accent-green"
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(16,185,129,0.12), rgba(5,150,105,0.08))',
                      border: '1px solid rgba(16,185,129,0.2)',
                      boxShadow: '0 0 20px -5px rgba(16,185,129,0.15)',
                    }}
                  >
                    <Smartphone className="w-4 h-4" />
                    {loading ? t('wallet.pixGenerating') : `${t('wallet.pixPay')} — ${formatBRL(selectedAmount, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}`}
                  </button>

                  {/* Decorative divider */}
                  <div className="h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />

                  <button
                    disabled
                    className="w-full bg-white/5 text-gray-600 py-3 rounded-xl cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    <CreditCard className="w-4 h-4" />
                    {t('wallet.cardSoon')}
                  </button>
                </div>
              </>
            )}
          </>
        ) : (
          <div className="text-center">
            <p className="text-gray-400 text-sm mb-3">{t('wallet.pixScanInstruction')}</p>
            {pixData.pixQrCodeBase64 ? (
              <img
                src={pixData.pixQrCodeBase64}
                alt="Pix QR Code"
                className="w-48 h-48 mx-auto mb-4 rounded-xl"
              />
            ) : (
              <div className="w-48 h-48 mx-auto mb-4 bg-white/5 rounded-xl flex items-center justify-center text-gray-600">
                QR Code
              </div>
            )}
            <div className="glass-card p-3 mb-4 text-left">
              <p className="text-xs text-gray-500 mb-1">{t('wallet.pixCopyPasteLabel')}</p>
              <p className="text-white text-xs break-all font-mono">{pixData.pixQrCode}</p>
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(pixData.pixQrCode);
                toast.success(t('wallet.pixCopied'));
              }}
              className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium inline-flex items-center gap-2 shadow-glow-sm"
            >
              <Copy className="w-4 h-4" />
              {t('wallet.pixCopyButton')}
            </button>
            <p className="text-gray-600 text-xs mt-3">
              {t('wallet.pixWaiting')}
            </p>
          </div>
        )}

        <button
          onClick={() => setShowTopup(false)}
          className="w-full text-gray-500 py-2 mt-3 text-sm hover:text-gray-300 transition-colors"
        >
          {t('common.close')}
        </button>
      </BottomSheet>
    </div>
  );
}
