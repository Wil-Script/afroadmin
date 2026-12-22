// Pages d'erreur du back office : erreur d'une section (le menu reste
// utilisable), erreur de toute l'application, page introuvable.
import { Link, type ErrorComponentProps } from '@tanstack/react-router';
import { AlertTriangle, Compass, LayoutDashboard, RotateCw } from 'lucide-react';
import { errorText } from '@/lib/api';

// Message compréhensible pour une erreur de chargement.
export function friendlyError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (/Failed to fetch|NetworkError|Load failed/i.test(raw)) return 'Le serveur ne répond pas. Vérifiez la connexion, puis rechargez la page.';
  if (/dynamically imported module|Importing a module script failed|useContext|Invalid hook call/i.test(raw)) {
    return 'Le back office a été mis à jour pendant que la page était ouverte. Rechargez la page pour continuer.';
  }
  const text = errorText(error);
  return text && text !== 'Erreur inconnue.' ? text : 'Un problème inattendu a empêché l’affichage de cette page.';
}

function Details({ error }: { error: unknown }) {
  const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error ?? '');
  if (!detail) return null;
  return (
    <details className="error-details">
      <summary>Détails techniques</summary>
      <pre>{detail}</pre>
    </details>
  );
}

function ErrorBody({ error, reset, standalone }: { error: unknown; reset?: () => void; standalone?: boolean }) {
  return (
    <div className={standalone ? 'error-page standalone' : 'error-page'} role="alert">
      <div className="error-card">
        <span className="error-icon"><AlertTriangle size={26} /></span>
        <div className="eyebrow"><span />ERREUR</div>
        <h1>Cette page n’a pas pu s’afficher</h1>
        <p>{friendlyError(error)}</p>
        <div className="error-actions">
          <button type="button" className="error-button primary" onClick={() => window.location.reload()}><RotateCw size={16} />Recharger la page</button>
          {reset && !standalone && <button type="button" className="error-button" onClick={reset}>Réessayer</button>}
          <a className="error-button" href="/"><LayoutDashboard size={16} />Retour au tableau de bord</a>
        </div>
        <Details error={error} />
      </div>
    </div>
  );
}

// Erreur d'une section : affichée dans le cadre du back office.
export function SectionError({ error, reset }: ErrorComponentProps) {
  console.error(error);
  return <ErrorBody error={error} reset={reset} />;
}

// Erreur de toute l'application (le cadre lui-même n'a pas pu s'afficher).
export function AppError({ error }: ErrorComponentProps) {
  console.error(error);
  return <ErrorBody error={error} standalone />;
}

export function NotFoundPage({ standalone }: { standalone?: boolean }) {
  return (
    <div className={standalone ? 'error-page standalone' : 'error-page'}>
      <div className="error-card">
        <span className="error-icon"><Compass size={26} /></span>
        <div className="eyebrow"><span />404</div>
        <h1>Page introuvable</h1>
        <p>Cette adresse ne correspond à aucune page du back office. Elle a peut-être changé, ou le lien est incomplet.</p>
        <div className="error-actions">
          <Link to="/" className="error-button primary"><LayoutDashboard size={16} />Retour au tableau de bord</Link>
        </div>
      </div>
    </div>
  );
}
