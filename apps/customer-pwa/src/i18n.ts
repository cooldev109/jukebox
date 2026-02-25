import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const pt = {
  nav: {
    songs: 'Musicas',
    queue: 'Fila',
    wallet: 'Carteira',
    profile: 'Perfil',
  },
  common: {
    cancel: 'Cancelar',
    close: 'Fechar',
    loading: 'Carregando...',
    logout: 'Sair',
  },
  auth: {
    email: 'Email',
    password: 'Senha',
    login: 'Entrar',
    loggingIn: 'Entrando...',
    loginSuccess: 'Login realizado!',
    invalidCredentials: 'Email ou senha incorretos. Tente novamente.',
    rateLimit: 'Muitas tentativas. Aguarde um momento.',
    connectionFailed: 'Nao foi possivel conectar. Tente novamente.',
  },
  login: {
    subtitle: 'Faca login para escolher suas musicas',
    emailPlaceholder: 'seu@email.com',
    noAccount: 'Nao tem conta?',
    registerLink: 'Cadastre-se',
  },
  register: {
    subtitle: 'Crie sua conta',
    name: 'Nome',
    namePlaceholder: 'Seu nome',
    phone: 'Telefone (opcional)',
    phonePlaceholder: '+5511999999999',
    confirmPassword: 'Confirmar senha',
    passwordPlaceholder: 'Minimo 6 caracteres',
    confirmPasswordPlaceholder: 'Repita a senha',
    passwordMismatch: 'As senhas nao coincidem.',
    emailExists: 'Este email ja esta cadastrado. Tente fazer login.',
    failed: 'Nao foi possivel criar a conta. Tente novamente.',
    success: 'Conta criada com sucesso!',
    submitting: 'Criando conta...',
    submit: 'Cadastrar',
    hasAccount: 'Ja tem conta?',
    loginLink: 'Faca login',
  },
  landing: {
    loading: 'Carregando...',
    notFound: 'Jukebox nao encontrada',
    checkQR: 'Verifique o QR code e tente novamente.',
    login: 'Entrar',
    register: 'Criar Conta',
  },
  songs: {
    searchPlaceholder: 'Buscar musicas, artistas...',
    allGenres: 'Todos',
    loadError: 'Erro ao carregar musicas',
    insufficientBalance: 'Saldo insuficiente. Adicione creditos!',
    addedToQueue: '"{{title}}" adicionada a fila!',
    addError: 'Erro ao adicionar a fila',
    emptyState: 'Nenhuma musica encontrada',
    addToQueue: 'Adicionar a fila',
    skipQueue: 'Fura-fila',
  },
  queue: {
    title: 'Fila de Musicas',
    nowPlaying: 'Tocando agora',
    empty: 'Fila vazia',
    emptySubtext: 'Escolha uma musica para comecar!',
    upcoming: 'Proximas ({{count}})',
  },
  wallet: {
    balance: 'Saldo disponivel',
    addCredits: 'Adicionar Creditos',
    history: 'Historico',
    noTransactions: 'Nenhuma transacao ainda',
    pixGenerating: 'Gerando Pix...',
    pixPay: 'Pagar com Pix',
    cardSoon: 'Cartao (em breve)',
    pixScanInstruction: 'Escaneie o QR Code com seu banco',
    pixCopyPasteLabel: 'Codigo Pix copia e cola:',
    pixCopied: 'Codigo copiado!',
    pixCopyButton: 'Copiar codigo',
    pixWaiting: 'Aguardando confirmacao do pagamento...',
    pixError: 'Erro ao gerar Pix',
    txCredit: 'Credito adicionado',
    txSong: 'Musica',
    txSkip: 'Fura-fila',
    txRefund: 'Reembolso',
  },
  profile: {
    title: 'Perfil',
    myWallet: 'Minha Carteira',
    language: 'Idioma',
  },
};

const en = {
  nav: {
    songs: 'Songs',
    queue: 'Queue',
    wallet: 'Wallet',
    profile: 'Profile',
  },
  common: {
    cancel: 'Cancel',
    close: 'Close',
    loading: 'Loading...',
    logout: 'Log out',
  },
  auth: {
    email: 'Email',
    password: 'Password',
    login: 'Sign in',
    loggingIn: 'Signing in...',
    loginSuccess: 'Logged in!',
    invalidCredentials: 'Incorrect email or password. Please try again.',
    rateLimit: 'Too many attempts. Please wait a moment.',
    connectionFailed: 'Unable to connect. Please try again.',
  },
  login: {
    subtitle: 'Sign in to choose your songs',
    emailPlaceholder: 'your@email.com',
    noAccount: "Don't have an account?",
    registerLink: 'Sign up',
  },
  register: {
    subtitle: 'Create your account',
    name: 'Name',
    namePlaceholder: 'Your name',
    phone: 'Phone (optional)',
    phonePlaceholder: '+5511999999999',
    confirmPassword: 'Confirm password',
    passwordPlaceholder: 'Minimum 6 characters',
    confirmPasswordPlaceholder: 'Repeat password',
    passwordMismatch: "Passwords don't match.",
    emailExists: 'This email is already registered. Try signing in.',
    failed: 'Could not create account. Please try again.',
    success: 'Account created successfully!',
    submitting: 'Creating account...',
    submit: 'Sign up',
    hasAccount: 'Already have an account?',
    loginLink: 'Sign in',
  },
  landing: {
    loading: 'Loading...',
    notFound: 'Jukebox not found',
    checkQR: 'Check the QR code and try again.',
    login: 'Sign in',
    register: 'Create Account',
  },
  songs: {
    searchPlaceholder: 'Search songs, artists...',
    allGenres: 'All',
    loadError: 'Error loading songs',
    insufficientBalance: 'Insufficient balance. Add credits!',
    addedToQueue: '"{{title}}" added to queue!',
    addError: 'Error adding to queue',
    emptyState: 'No songs found',
    addToQueue: 'Add to queue',
    skipQueue: 'Skip queue',
  },
  queue: {
    title: 'Song Queue',
    nowPlaying: 'Now playing',
    empty: 'Queue empty',
    emptySubtext: 'Choose a song to get started!',
    upcoming: 'Upcoming ({{count}})',
  },
  wallet: {
    balance: 'Available balance',
    addCredits: 'Add Credits',
    history: 'History',
    noTransactions: 'No transactions yet',
    pixGenerating: 'Generating Pix...',
    pixPay: 'Pay with Pix',
    cardSoon: 'Card (coming soon)',
    pixScanInstruction: 'Scan the QR Code with your bank app',
    pixCopyPasteLabel: 'Pix copy and paste code:',
    pixCopied: 'Code copied!',
    pixCopyButton: 'Copy code',
    pixWaiting: 'Waiting for payment confirmation...',
    pixError: 'Error generating Pix',
    txCredit: 'Credit added',
    txSong: 'Song',
    txSkip: 'Skip queue',
    txRefund: 'Refund',
  },
  profile: {
    title: 'Profile',
    myWallet: 'My Wallet',
    language: 'Language',
  },
};

// Read persisted language from Zustand localStorage
function getPersistedLanguage(): 'pt' | 'en' {
  try {
    const stored = localStorage.getItem('jukebox-store');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.state?.language === 'en') return 'en';
    }
  } catch {}
  return 'pt';
}

i18n.use(initReactI18next).init({
  resources: {
    pt: { translation: pt },
    en: { translation: en },
  },
  lng: getPersistedLanguage(),
  fallbackLng: 'pt',
  interpolation: { escapeValue: false },
});

export default i18n;
