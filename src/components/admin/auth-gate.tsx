// Écrans d'accès : connexion, enrôlement et vérification du second facteur,
// compte refusé. Le reste du back office ne s'affiche qu'à l'étape « ready ».
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ShieldCheck, LogOut, KeyRound, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrandMark } from './brand';
import { PasswordInput } from './password-input';
import { useAuth } from '@/lib/auth';
import { clearPendingEmailConfirmation, emailLinkError, setMustChoosePassword, supabase, type EmailConfirmation } from '@/lib/supabase';
import { errorText, rpc } from '@/lib/api';

function Screen({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="login-brand"><BrandMark /></div>
        <h1>{title}</h1>
        <p className="auth-subtitle">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}

function CodeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label>Code à 6 chiffres
      <input autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required
        value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="123456" />
    </label>
  );
}

// Lien d'e-mail refusé par l'Auth : message lisible plutôt qu'une page d'erreur.
function linkErrorText(code: string | null): string {
  if (!code) return '';
  if (code === 'otp_expired') return 'Ce lien a expiré ou a déjà servi. Demandez un nouveau lien ci-dessous, ou une nouvelle invitation à un super administrateur.';
  return 'Ce lien n’est pas valide. Demandez un nouveau lien ci-dessous, ou une nouvelle invitation à un super administrateur.';
}

function SignIn() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [sent, setSent] = useState(false);
  useEffect(() => { setError(linkErrorText(emailLinkError())); }, []); // après l'hydratation : le serveur ne voit pas l'adresse
  async function submit(e: FormEvent) {
    e.preventDefault(); setPending(true); setError('');
    try { await signIn(email.trim(), password); } catch (err) { setError(errorText(err)); } finally { setPending(false); }
  }
  async function sendLink(e: FormEvent) {
    e.preventDefault(); setPending(true); setError('');
    // Réponse identique que l'adresse existe ou non : rien n'indique qui fait partie de l'équipe.
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
    setPending(false);
    if (err) {
      // Un compte inconnu ne renvoie pas d'erreur : ici, l'envoi a vraiment échoué.
      setError(err.status === 429
        ? 'Trop de demandes. Attendez une minute avant de redemander un lien.'
        : 'L’e-mail n’a pas pu être envoyé. Vérifiez votre connexion (un VPN peut gêner), puis réessayez dans quelques minutes.');
      return;
    }
    setSent(true);
  }
  if (forgot) {
    return (
      <Screen title="Mot de passe oublié" subtitle="Saisissez l’e-mail de votre compte staff : vous recevrez un lien pour choisir un nouveau mot de passe.">
        {sent ? (
          <div className="auth-form">
            <p className="editor-notice" role="status"><MailCheck size={16} />Si un compte existe pour {email.trim()}, un e-mail vient de partir. Le lien ne sert qu’une fois.</p>
            <Button variant="outline" onClick={() => { setForgot(false); setSent(false); }}>Retour à la connexion</Button>
          </div>
        ) : (
          <form className="auth-form editor-fields" onSubmit={sendLink}>
            <label>E-mail<input type="email" autoComplete="username" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            {error && <p className="editor-notice" role="alert">{error}</p>}
            <Button type="submit" disabled={pending}>{pending ? 'Envoi…' : 'Recevoir le lien'}</Button>
            <button className="auth-link" type="button" onClick={() => { setForgot(false); setError(''); }}>Retour à la connexion</button>
          </form>
        )}
      </Screen>
    );
  }
  return (
    <Screen title="Back office Afrolingo" subtitle="Réservé à l’équipe. Connectez-vous avec votre compte staff.">
      <form className="auth-form editor-fields" onSubmit={submit}>
        <label>E-mail<input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <PasswordInput label="Mot de passe" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="editor-notice" role="alert">{error}</p>}
        <Button type="submit" disabled={pending}>{pending ? 'Connexion…' : 'Se connecter'}</Button>
        <button className="auth-link" type="button" onClick={() => { setForgot(true); setError(''); }}>Mot de passe oublié ?</button>
      </form>
    </Screen>
  );
}

// Lien reçu par e-mail : le jeton n'est échangé qu'ici, au clic.
function ConfirmLink({ link }: { link: EmailConfirmation }) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const invite = link.type === 'invite';
  async function go() {
    setPending(true); setError('');
    const { error: err } = await supabase.auth.verifyOtp({ token_hash: link.tokenHash, type: link.type });
    if (err) {
      setPending(false);
      setError(err.code === 'otp_expired' || err.status === 403
        ? 'Ce lien a expiré ou a déjà servi. Demandez un nouveau lien depuis l’écran de connexion (« Mot de passe oublié ? »), ou une nouvelle invitation à un super administrateur.'
        : 'Ce lien n’a pas pu être vérifié. Réessayez, ou demandez un nouveau lien.');
      return;
    }
    if (link.type !== 'magiclink') setMustChoosePassword(true);
    clearPendingEmailConfirmation();
    window.location.replace('/');
  }
  function leave() { clearPendingEmailConfirmation(); window.location.replace('/'); }
  return (
    <Screen title={invite ? 'Bienvenue dans l’équipe' : 'Nouveau mot de passe'}
      subtitle={invite || link.type === 'recovery'
        ? 'Continuez pour choisir votre mot de passe, puis activer le second facteur.'
        : 'Continuez pour vous connecter au back office.'}>
      <div className="auth-form">
        {error && <p className="editor-notice" role="alert">{error}</p>}
        {!error && <Button onClick={() => void go()} disabled={pending}>{pending ? 'Vérification…' : 'Continuer'}</Button>}
        {error && <Button variant="outline" onClick={leave}>Aller à l’écran de connexion</Button>}
      </div>
    </Screen>
  );
}

// Longueur minimale de l'Auth (password_min_length) : 12 caractères.
const PASSWORD_MIN = 12;

function ChoosePassword({ email }: { email: string }) {
  const { refresh, signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setError('');
    if (password.length < PASSWORD_MIN) { setError(`Le mot de passe doit faire au moins ${PASSWORD_MIN} caractères.`); return; }
    if (password !== confirm) { setError('Les deux mots de passe ne sont pas identiques.'); return; }
    setPending(true);
    // Choix fait avant l'appel : la vérification lancée par l'Auth à la mise à jour
    // passe directement à l'étape suivante. Remis si l'enregistrement échoue.
    setMustChoosePassword(false);
    const { error: err } = await supabase.auth.updateUser({ password });
    setPending(false);
    if (err) {
      setMustChoosePassword(true);
      setError(err.code === 'weak_password' ? 'Mot de passe trop faible : allongez-le ou mélangez lettres, chiffres et symboles.'
        : err.code === 'same_password' ? 'Choisissez un mot de passe différent de l’ancien.'
        : 'Le mot de passe n’a pas pu être enregistré. Réessayez, ou demandez un nouveau lien.');
      return;
    }
    // Le lien peut ramener sur une autre adresse (ancienne adresse de retour) : accueil.
    if (window.location.pathname !== '/') { window.location.replace('/'); return; }
    await refresh();
  }
  return (
    <Screen title="Choisissez votre mot de passe" subtitle={`${email} — il vous servira à chaque connexion au back office. Étape suivante : le second facteur.`}>
      <form className="auth-form editor-fields" onSubmit={submit}>
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <PasswordInput label="Nouveau mot de passe" autoComplete="new-password" required autoFocus minLength={PASSWORD_MIN} value={password} onChange={(e) => setPassword(e.target.value)} />
        <PasswordInput label="Confirmez le mot de passe" autoComplete="new-password" required minLength={PASSWORD_MIN} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <p className="auth-subtitle">Au moins {PASSWORD_MIN} caractères.</p>
        {error && <p className="editor-notice" role="alert">{error}</p>}
        <Button type="submit" disabled={pending}><KeyRound size={16} />{pending ? 'Enregistrement…' : 'Enregistrer le mot de passe'}</Button>
      </form>
      <button className="auth-link" onClick={() => void signOut()}><LogOut size={14} />Se déconnecter</button>
    </Screen>
  );
}

function Enroll({ email }: { email: string }) {
  const { refresh, signOut } = useAuth();
  const [factor, setFactor] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  // Une seule création de facteur, même si React rejoue l'effet (mode strict) :
  // deux enrôlements simultanés font échouer le second.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      // Facteurs non vérifiés d'une tentative précédente : supprimés avant d'en créer un.
      const { data } = await supabase.auth.mfa.listFactors();
      for (const f of data?.all ?? []) if (f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id });
      const { data: enrolled, error: err } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Back office Afrolingo' });
      if (err || !enrolled) { setError('Impossible de créer le second facteur.'); return; }
      setFactor({ id: enrolled.id, qr: enrolled.totp.qr_code, secret: enrolled.totp.secret });
    })();
  }, []);
  async function submit(e: FormEvent) {
    e.preventDefault(); if (!factor) return; setPending(true); setError('');
    const { error: err } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    setPending(false);
    if (err) { setError('Code incorrect ou expiré. Réessayez avec le code affiché.'); setCode(''); return; }
    await refresh();
  }
  return (
    <Screen title="Activez le second facteur" subtitle={`${email} — la MFA est obligatoire pour l’équipe. Scannez ce code avec une application d’authentification (Google Authenticator, Authy, 1Password…).`}>
      {factor ? (
        <form className="auth-form editor-fields" onSubmit={submit}>
          <img className="auth-qr" src={factor.qr} alt="QR code du second facteur" />
          <p className="auth-secret">Ou saisissez la clé : <code>{factor.secret}</code></p>
          <CodeInput value={code} onChange={setCode} />
          {error && <p className="editor-notice" role="alert">{error}</p>}
          <Button type="submit" disabled={pending || code.length !== 6}><ShieldCheck size={16} />Activer</Button>
        </form>
      ) : <p className="auth-subtitle">{error || 'Préparation…'}</p>}
      <button className="auth-link" onClick={() => void signOut()}><LogOut size={14} />Se déconnecter</button>
    </Screen>
  );
}

function Verify({ email, factorId }: { email: string; factorId: string }) {
  const { refresh, signOut } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [help, setHelp] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setPending(true); setError('');
    const { error: err } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    setPending(false);
    if (err) { setError('Code incorrect ou expiré.'); setCode(''); return; }
    await refresh();
  }
  return (
    <Screen title="Vérification en deux étapes" subtitle={`${email} — saisissez le code de votre application d’authentification.`}>
      <form className="auth-form editor-fields" onSubmit={submit}>
        <CodeInput value={code} onChange={setCode} />
        {error && <p className="editor-notice" role="alert">{error}</p>}
        <Button type="submit" disabled={pending || code.length !== 6}><KeyRound size={16} />Valider</Button>
      </form>
      {/* Un facteur vérifié ne peut être retiré qu'en session aal2 : sans l'appli,
          seul un super administrateur peut réinitialiser la MFA du compte. */}
      <button className="auth-link" type="button" aria-expanded={help} onClick={() => setHelp(!help)}>Je n’ai pas encore configuré mon appli</button>
      {help && <p className="editor-notice">Ce compte a déjà un second facteur enregistré. Si vous n’avez pas l’appli qui le porte, demandez à un super administrateur de réinitialiser votre second facteur : un nouveau QR code s’affichera à votre prochaine connexion.</p>}
      <button className="auth-link" onClick={() => void signOut()}><LogOut size={14} />Se déconnecter</button>
    </Screen>
  );
}

function NotStaff({ email, reason }: { email: string; reason: string }) {
  const { signOut, refresh } = useAuth();
  const [error, setError] = useState('');
  async function accept() {
    setError('');
    try { await rpc('staff_accept_invite'); await refresh(); } catch (e) { setError(errorText(e)); }
  }
  return (
    <Screen title="Accès refusé" subtitle={`${email} — ${reason}`}>
      <div className="auth-form">
        <Button variant="outline" onClick={() => void accept()}>J’ai reçu une invitation : l’accepter</Button>
        {error && <p className="editor-notice" role="alert">{error}</p>}
        <Button onClick={() => void signOut()}><LogOut size={16} />Se déconnecter</Button>
      </div>
    </Screen>
  );
}

export function AuthGate({ children }: { children: ReactNode }) {
  const { state } = useAuth();
  switch (state.step) {
    case 'loading': return <div className="auth-screen"><p className="auth-subtitle">Chargement…</p></div>;
    case 'signed_out': return <SignIn />;
    case 'choose_password': return <ChoosePassword email={state.email} />;
    case 'confirm_link': return <ConfirmLink link={state.link} />;
    case 'mfa_enroll': return <Enroll email={state.email} />;
    case 'mfa_verify': return <Verify email={state.email} factorId={state.factorId} />;
    case 'not_staff': return <NotStaff email={state.email} reason={state.reason} />;
    case 'ready': return <>{children}</>;
  }
}
