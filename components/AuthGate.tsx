'use client';

import Image from 'next/image';
import React, { useState } from 'react';
import { ShieldCheck, BookOpen, Wallet, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from './AuthProvider';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeToggle } from './ThemeToggle';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, authReady, signingIn, authError, signInWithEmail, registerWithEmail } = useAuth();
  const [registerMode, setRegisterMode] = useState(false);

  async function handleAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    try {
      if (registerMode) await registerWithEmail(String(form.get('displayName') ?? ''), email, password);
      else await signInWithEmail(email, password);
    } catch {
      // The provider keeps the user-facing error in authError.
    }
  }

  if (!authReady) {
    return <div className="min-h-screen bg-light-surface flex flex-col items-center justify-center gap-gutter-md p-gutter-xl"><Image src="/pwa-192x192.png" alt="Carnet de Suivi" width={48} height={48} className="w-12 h-12 rounded-md" priority /><p className="font-label text-label-md text-light-on-surface-variant">Chargement du Carnet de Suivi…</p></div>;
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-light-surface flex flex-col">
        <header className="bg-light-surface-container-lowest border-b border-light-outline-variant">
          <div className="max-w-300 mx-auto px-gutter-lg md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md min-w-0"><Image src="/pwa-192x192.png" alt="Carnet de Suivi" width={40} height={40} className="w-10 h-10 rounded-md shrink-0" priority /><div className="min-w-0"><h1 className="font-headline text-headline-md text-light-on-surface truncate">Carnet de Suivi</h1><p className="font-label text-label-sm text-light-on-surface-variant truncate">Gestion des cours de renforcement par année</p></div></div>
            <div className="flex items-center gap-gutter-xs shrink-0"><PWAInstallButton variant="header" /><ThemeToggle variant="icon" /></div>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center px-gutter-lg py-gutter-xl">
          <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }} className="w-full max-w-130 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-xl">
            <div className="flex flex-col gap-gutter-sm"><h2 className="font-headline text-headline-lg text-light-on-surface text-balance">Suivez vos paiements mensuels en toute clarté</h2><p className="font-body text-body-lg text-light-on-surface-variant text-pretty">Centralisez vos cours de renforcement, les effectifs par classe, les arriérés et l’historique des reçus dans votre espace privé.</p></div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs"><BookOpen className="w-4 h-4 text-light-primary" aria-hidden="true" /><span className="font-label text-label-md text-light-on-surface">Cours par année</span></div>
              <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs"><Users className="w-4 h-4 text-light-primary" aria-hidden="true" /><span className="font-label text-label-md text-light-on-surface">Suivi des élèves</span></div>
              <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs"><Wallet className="w-4 h-4 text-light-primary" aria-hidden="true" /><span className="font-label text-label-md text-light-on-surface">Reçus et arriérés</span></div>
            </div>
            <form onSubmit={handleAuth} className="flex flex-col gap-gutter-sm">
              {registerMode && <label className="flex flex-col gap-gutter-xs font-label text-label-md text-light-on-surface">Nom complet<input name="displayName" type="text" minLength={2} maxLength={100} required autoComplete="name" className="min-h-11 rounded-md border border-light-outline-variant bg-light-surface px-gutter-md text-body-md" /></label>}
              <label className="flex flex-col gap-gutter-xs font-label text-label-md text-light-on-surface">Adresse e-mail<input name="email" type="email" required autoComplete="email" className="min-h-11 rounded-md border border-light-outline-variant bg-light-surface px-gutter-md text-body-md" /></label>
              <label className="flex flex-col gap-gutter-xs font-label text-label-md text-light-on-surface">Mot de passe<input name="password" type="password" minLength={registerMode ? 10 : 1} maxLength={200} required autoComplete={registerMode ? 'new-password' : 'current-password'} className="min-h-11 rounded-md border border-light-outline-variant bg-light-surface px-gutter-md text-body-md" />{registerMode && <span className="text-label-sm text-light-on-surface-variant">10 caractères minimum</span>}</label>
              <button type="submit" disabled={signingIn} className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-12 px-gutter-xl py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"><ShieldCheck className="w-5 h-5" aria-hidden="true" /><span>{signingIn ? 'Veuillez patienter…' : registerMode ? 'Créer mon compte' : 'Se connecter'}</span></button>
              <button type="button" onClick={() => setRegisterMode((value) => !value)} className="min-h-10 font-label text-label-md text-light-primary hover:underline">{registerMode ? 'J’ai déjà un compte' : 'Créer un compte'}</button>
              {authError && <p role="alert" className="font-body text-body-md text-light-error text-center">{authError}</p>}
              <p className="font-label text-label-sm text-light-on-surface-variant text-center">Vos données élèves et paiements restent liées à votre compte.</p>
            </form>
          </motion.section>
        </main>
      </div>
    );
  }
  return <>{children}</>;
}
