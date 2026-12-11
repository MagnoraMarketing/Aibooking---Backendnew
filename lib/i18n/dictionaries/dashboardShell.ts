import type { Namespace } from "./types";

// components/dashboard/header.tsx + app/dashboard/layout.tsx — the chrome
// wrapping every Dashboard page.
export const dashboardShell: Namespace = {
  "nav.gettingStarted": {
    da: "Kom i gang",
    en: "Getting Started",
    es: "Primeros pasos",
    fr: "Prise en main",
    pt: "Primeiros passos",
    de: "Erste Schritte",
  },
  "nav.dashboard": { da: "Overblik", en: "Dashboard", es: "Panel", fr: "Tableau de bord", pt: "Painel", de: "Dashboard" },

  // Grouping header for the "Agenter" dropdown (Widget/Inbound/Outbound/Dialer)
  // in the header nav — keeps the four agent types together instead of
  // scattered flat in the nav bar, so they read as one family.
  "nav.agentsGroup": { da: "Agenter", en: "Agents", es: "Agentes", fr: "Agents", pt: "Agentes", de: "Agenten" },
  "nav.widgetAgents": {
    da: "Chat-widget",
    en: "Chat widget",
    es: "Widget de chat",
    fr: "Widget de chat",
    pt: "Widget de chat",
    de: "Chat-Widget",
  },
  "nav.inbound": { da: "Indgående opkald", en: "Inbound (incoming calls)", es: "Entrantes (llamadas)", fr: "Entrant (appels)", pt: "Recebidas (chamadas)", de: "Inbound (eingehende Anrufe)" },
  "nav.outbound": { da: "Udgående opkald", en: "Outbound (outgoing calls)", es: "Salientes (llamadas)", fr: "Sortant (appels)", pt: "Efetuadas (chamadas)", de: "Outbound (ausgehende Anrufe)" },
  "nav.dialer": { da: "Manuelle opkald", en: "Dialer", es: "Marcador", fr: "Numéroteur", pt: "Discador", de: "Dialer" },
  "nav.knowledgeBase": {
    da: "Vidensbase",
    en: "Knowledge Base",
    es: "Base de conocimiento",
    fr: "Base de connaissances",
    pt: "Base de conhecimento",
    de: "Wissensdatenbank",
  },
  "nav.analytics": { da: "Statistik", en: "Analytics", es: "Analítica", fr: "Statistiques", pt: "Análises", de: "Analysen" },
  "nav.integrations": {
    da: "Integrationer",
    en: "Integrations",
    es: "Integraciones",
    fr: "Intégrations",
    pt: "Integrações",
    de: "Integrationen",
  },
  "nav.billing": { da: "Betaling", en: "Billing", es: "Facturación", fr: "Facturation", pt: "Faturamento", de: "Abrechnung" },
  "nav.agency": { da: "Bureau", en: "Agency", es: "Agencia", fr: "Agence", pt: "Agência", de: "Agentur" },
  openMenu: { da: "Åbn menu", en: "Open menu", es: "Abrir menú", fr: "Ouvrir le menu", pt: "Abrir menu", de: "Menü öffnen" },
  notifications: {
    da: "Notifikationer",
    en: "Notifications",
    es: "Notificaciones",
    fr: "Notifications",
    pt: "Notificações",
    de: "Benachrichtigungen",
  },
  credits: { da: "Minutter", en: "Minutes", es: "Minutos", fr: "Minutes", pt: "Minutos", de: "Minuten" },
  defaultUserLabel: { da: "Bruger", en: "User", es: "Usuario", fr: "Utilisateur", pt: "Usuário", de: "Benutzer" },
  profile: { da: "Profil", en: "Profile", es: "Perfil", fr: "Profil", pt: "Perfil", de: "Profil" },
  logout: { da: "Log ud", en: "Log out", es: "Cerrar sesión", fr: "Se déconnecter", pt: "Sair", de: "Abmelden" },
  loggingOut: {
    da: "Logger ud…",
    en: "Logging out…",
    es: "Cerrando sesión…",
    fr: "Déconnexion…",
    pt: "Saindo…",
    de: "Wird abgemeldet…",
  },

  // ---------------------------------------------------------------------
  // trial-ended-banner.tsx — shown once hasEmbedCodeAccess (lib/billing/
  // trial.ts) goes false: the free trial is over and nothing has been
  // bought yet. Deliberately short — this renders on every dashboard page.
  // ---------------------------------------------------------------------
  "trialMeeting.title": {
    da: "Få din gratis taletid: book et kort intromøde",
    en: "Get your free talk time: book a short intro meeting",
    es: "Consigue tu tiempo de conversación gratis: reserva una breve reunión de introducción",
    fr: "Obtenez votre temps de parole gratuit : réservez un court rendez-vous de présentation",
    pt: "Obtenha o seu tempo de conversação gratuito: marque uma breve reunião de introdução",
    de: "Holen Sie sich Ihre kostenlose Sprechzeit: Buchen Sie ein kurzes Kennenlerngespräch",
  },
  "trialMeeting.body": {
    da: "Kontoen er gratis og uforpligtende i 7 dage. Book et intromøde om ca. 7 dage, så åbner vi for {minutes} gratis minutter med det samme. Du har ugen til at prøve det af, og på mødet ser vi sammen på, hvordan det gik.",
    en: "Your account is free with no obligation for 7 days. Book an intro meeting about 7 days from now and we unlock {minutes} free minutes straight away. You have the week to try it out, and at the meeting we look at how it went together.",
    es: "Tu cuenta es gratuita y sin compromiso durante 7 días. Reserva una reunión de introducción dentro de unos 7 días y desbloqueamos {minutes} minutos gratis al momento. Tienes la semana para probarlo y en la reunión vemos juntos cómo ha ido.",
    fr: "Votre compte est gratuit et sans engagement pendant 7 jours. Réservez un rendez-vous de présentation dans environ 7 jours et nous débloquons {minutes} minutes gratuites tout de suite. Vous avez la semaine pour l'essayer, et au rendez-vous nous faisons le point ensemble.",
    pt: "A sua conta é gratuita e sem compromisso durante 7 dias. Marque uma reunião de introdução daqui a cerca de 7 dias e desbloqueamos {minutes} minutos gratuitos de imediato. Tem a semana para experimentar e na reunião vemos juntos como correu.",
    de: "Ihr Konto ist 7 Tage kostenlos und unverbindlich. Buchen Sie ein Kennenlerngespräch in etwa 7 Tagen, und wir schalten sofort {minutes} kostenlose Minuten frei. Sie haben die Woche zum Ausprobieren, und im Gespräch schauen wir gemeinsam, wie es lief.",
  },
  "trialMeeting.cta": {
    da: "Book møde og få gratis taletid",
    en: "Book a meeting and get free talk time",
    es: "Reserva la reunión y consigue minutos gratis",
    fr: "Réserver et obtenir le temps gratuit",
    pt: "Marcar reunião e obter minutos grátis",
    de: "Termin buchen und Sprechzeit erhalten",
  },
  "trialMeeting.pick": {
    da: "Vælg et tidspunkt til jeres intromøde",
    en: "Pick a time for your intro meeting",
    es: "Elige una hora para tu reunión de introducción",
    fr: "Choisissez un créneau pour votre rendez-vous",
    pt: "Escolha uma hora para a reunião de introdução",
    de: "Wählen Sie einen Termin für Ihr Kennenlerngespräch",
  },
  "trialMeeting.none": {
    da: "Der er ingen ledige tider lige nu. Skriv til mail@aibooking.dk, så finder vi en tid og åbner for din taletid.",
    en: "There are no free times right now. Email mail@aibooking.dk and we will find a time and unlock your talk time.",
    es: "Ahora mismo no hay horas libres. Escribe a mail@aibooking.dk y buscamos una hora y desbloqueamos tus minutos.",
    fr: "Aucun créneau libre pour le moment. Écrivez à mail@aibooking.dk : nous trouverons un créneau et débloquerons votre temps de parole.",
    pt: "Não há horas livres neste momento. Escreva para mail@aibooking.dk e encontramos uma hora e desbloqueamos os seus minutos.",
    de: "Gerade sind keine Termine frei. Schreiben Sie an mail@aibooking.dk, dann finden wir einen Termin und schalten Ihre Sprechzeit frei.",
  },
  "trialMeeting.confirm": {
    da: "Book dette tidspunkt",
    en: "Book this time",
    es: "Reservar esta hora",
    fr: "Réserver ce créneau",
    pt: "Marcar esta hora",
    de: "Diesen Termin buchen",
  },
  "trialMeeting.done": {
    da: "Mødet er booket, og dine {minutes} gratis minutter er klar. Du får en bekræftelse på mail.",
    en: "Your meeting is booked and your {minutes} free minutes are ready. You will get a confirmation by email.",
    es: "La reunión está reservada y tus {minutes} minutos gratis están listos. Recibirás una confirmación por correo.",
    fr: "Le rendez-vous est réservé et vos {minutes} minutes gratuites sont prêtes. Vous recevrez une confirmation par e-mail.",
    pt: "A reunião está marcada e os seus {minutes} minutos gratuitos estão prontos. Vai receber uma confirmação por e-mail.",
    de: "Der Termin ist gebucht und Ihre {minutes} kostenlosen Minuten sind bereit. Sie erhalten eine Bestätigung per E-Mail.",
  },
  "trialMeeting.error": {
    da: "Tidspunktet kunne ikke bookes. Prøv et andet.",
    en: "That time could not be booked. Please try another.",
    es: "No se pudo reservar esa hora. Prueba con otra.",
    fr: "Ce créneau n'a pas pu être réservé. Essayez-en un autre.",
    pt: "Não foi possível marcar essa hora. Tente outra.",
    de: "Dieser Termin konnte nicht gebucht werden. Bitte wählen Sie einen anderen.",
  },
  "trialEndedBanner.title": {
    da: "Jeres gratis prøveperiode er slut",
    en: "Your free trial has ended",
    es: "Su periodo de prueba gratuito ha terminado",
    fr: "Votre essai gratuit est terminé",
    pt: "O seu período de teste gratuito terminou",
    de: "Ihre kostenlose Testphase ist abgelaufen",
  },
  "trialEndedBanner.body": {
    da: "Køb en pakke for at gå live: agenten svarer 24/7, håndterer bookinger direkte i kalenderen, og I betaler kun for aktiv taletid.",
    en: "Buy a package to go live: the agent answers 24/7, handles bookings straight into the calendar, and you only pay for active talk time.",
    es: "Compre un paquete para salir en producción: el agente responde 24/7, gestiona reservas directamente en el calendario, y solo paga por el tiempo de conversación activo.",
    fr: "Achetez un forfait pour passer en ligne : l'agent répond 24 h/24 et 7 j/7, gère les réservations directement dans le calendrier, et vous ne payez que le temps de parole actif.",
    pt: "Compre um pacote para entrar em produção: o agente atende 24/7, gere reservas diretamente no calendário, e paga apenas pelo tempo de conversação ativo.",
    de: "Kaufen Sie ein Paket, um live zu gehen: Der Agent antwortet 24/7, verwaltet Buchungen direkt im Kalender, und Sie zahlen nur für aktive Sprechzeit.",
  },
  "trialEndedBanner.cta": {
    da: "Se pakker →",
    en: "See packages →",
    es: "Ver paquetes →",
    fr: "Voir les forfaits →",
    pt: "Ver pacotes →",
    de: "Pakete ansehen →",
  },

  // ---------------------------------------------------------------------
  // support-widget.tsx — the floating onboarding/support voice button.
  // ---------------------------------------------------------------------
  "supportWidget.label": {
    da: "Tal med support",
    en: "Talk to support",
    es: "Hablar con soporte",
    fr: "Parler au support",
    pt: "Falar com o suporte",
    de: "Mit dem Support sprechen",
  },
  "supportWidget.connecting": {
    da: "Forbinder …",
    en: "Connecting …",
    es: "Conectando…",
    fr: "Connexion…",
    pt: "A ligar…",
    de: "Verbindung wird hergestellt …",
  },
  "supportWidget.active": {
    da: "Afslut samtale",
    en: "End call",
    es: "Finalizar llamada",
    fr: "Terminer l'appel",
    pt: "Terminar chamada",
    de: "Anruf beenden",
  },
  "supportWidget.error": {
    da: "Der opstod en fejl — prøv igen",
    en: "Something went wrong — try again",
    es: "Ha ocurrido un error — inténtelo de nuevo",
    fr: "Une erreur est survenue — réessayez",
    pt: "Ocorreu um erro — tente novamente",
    de: "Etwas ist schiefgelaufen — versuchen Sie es erneut",
  },
};
