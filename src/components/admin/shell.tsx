// Cadre du back office : menu filtré par le rôle, barre du haut, compte.
import { useToHandleItems } from './content/to-handle';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronsUpDown, ChevronRight, Search, Bell, CircleHelp, Sun, Moon, PanelLeftClose, Menu, ArrowUpRight, LogOut, Command, Languages } from 'lucide-react';
import { useCrumb, useFiltersSummary, useWorkingLanguage } from '@/lib/navigation';
import { useRefOptions } from './content/fields';
import { statusLabels } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { WorkspaceProvider, useWorkspace } from './workspace-context';
import { BrandMark } from './brand';
import { groups, sections } from '@/lib/sections';
import { atLeast, roleLabels, useAuth, useStaff } from '@/lib/auth';
import { rpc } from '@/lib/api';

type Stats = { pending: { language_requests: number; teacher_applications: number; in_review: number }; content?: Record<string, Record<string, number>> };

export function AdminShell({ children }: { children: ReactNode }) {
  return <WorkspaceProvider><ShellBody>{children}</ShellBody></WorkspaceProvider>;
}

function initials(email: string) {
  return email.slice(0, 2).toUpperCase();
}

function ShellBody({ children }: { children: ReactNode }) {
  const location = useLocation();
  const slug = location.pathname.split('/')[1] ?? '';
  // Adresse inconnue : le fil d'Ariane dit « Page introuvable », pas « Tableau de bord ».
  const unknown = slug !== '' && !sections[slug];
  const current = unknown ? 'Page introuvable' : sections[slug]?.title ?? 'Tableau de bord';
  // Fil d'Ariane d'une fiche et langue de travail (lib/navigation, série 2 lot 9).
  const crumb = useCrumb();
  const filtersSummary = useFiltersSummary(crumb?.tab ?? '', (st) => statusLabels[st] ?? st);
  const [workingLang, setWorkingLang] = useWorkingLanguage();
  const langs = useRefOptions('languages', null);
  const { dark, toggleTheme } = useWorkspace();
  const { state, signOut } = useAuth();
  const staff = useStaff();
  const email = state.step === 'ready' ? state.email : '';
  const [mobile, setMobile] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [closed, setClosed] = useState<string[]>([]);
  const [search, setSearch] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [help, setHelp] = useState(false);
  // Raccourci de la recherche : ⌘K sur macOS, Ctrl K ailleurs.
  const [isMac, setIsMac] = useState(false);
  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
    const onKey = (e: KeyboardEvent) => {
      if (e.key?.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) { e.preventDefault(); setSearch(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const [account, setAccount] = useState(false);
  const stats = useQuery({ queryKey: ['stats'], queryFn: () => rpc<Stats>('admin_get_stats'), staleTime: 60_000 });
  const pending = stats.data?.pending;
  const canHandleRequests = atLeast(staff.role, 'content_admin');
  const alerts = pending ? [
    { count: pending.in_review, label: 'contenus attendent une relecture', to: 'relecture', show: true },
    { count: pending.language_requests, label: 'noms de langue à rattacher', to: 'demandes', show: canHandleRequests },
    { count: pending.teacher_applications, label: 'candidatures d’enseignants à traiter', to: 'demandes', show: canHandleRequests },
  ].filter((a) => a.show && a.count > 0) : [];
  // À traiter : contenus prêts à publier, plus les demandes pour qui peut y répondre.
  const toHandleItems = useToHandleItems();
  const toHandle = pending ? (toHandleItems.data?.length ?? 0)
    + (canHandleRequests ? pending.language_requests + pending.teacher_applications : 0) : 0;
  const visible = Object.entries(sections).filter(([, s]) => atLeast(staff.role, s.minRole));

  return <div className={`admin-shell ${collapsed ? 'sidebar-compact' : ''}`}>
    {mobile && <button className="mobile-scrim" aria-label="Fermer le menu" onClick={() => setMobile(false)} />}
    <aside className={`sidebar ${mobile ? 'mobile-open' : ''}`}>
      <Link to="/" className="brand"><span className="brand-mark"><BrandMark /></span><span className="brand-word">Afro<span>lingo</span><small>BACK OFFICE</small></span></Link>
      <nav aria-label="Navigation principale">
        {groups.map((g) => {
          const items = visible.filter(([, s]) => s.group === g);
          if (!items.length) return null;
          return <section className="nav-group" key={g}>
            <button className="nav-section-title" onClick={() => setClosed((p) => p.includes(g) ? p.filter((x) => x !== g) : [...p, g])}>{g}<ChevronDown size={11} className={closed.includes(g) ? 'rotated' : ''} /></button>
            {!closed.includes(g) && items.map(([key, item]) => <Link key={key} to={key ? '/$section' : '/'} params={key ? { section: key } : {}} title={item.title} className={`nav-item ${slug === key ? 'active' : ''}`} onClick={() => setMobile(false)}>
              <item.icon size={17} /><span>{item.title}</span>
              {key === 'relecture' && !!pending?.in_review && <span className="nav-count">{pending.in_review}</span>}
              {key === 'a-traiter' && toHandle > 0 && <span className="nav-count">{toHandle}</span>}
            </Link>)}
          </section>;
        })}
      </nav>
      <div className="sidebar-bottom">
        <button className="profile" onClick={() => setAccount(true)}><span className="avatar">{initials(email)}<i /></span><span>{email.split('@')[0]}<small>{roleLabels[staff.role]}</small></span><ChevronsUpDown size={14} /></button>
      </div>
    </aside>
    <div className="app-main">
      <header className="topbar">
        <div className="breadcrumb">
          <button className="icon-button desktop-toggle" aria-label="Réduire la navigation" onClick={() => setCollapsed((v) => !v)}><PanelLeftClose size={17} /></button>
          <button className="icon-button mobile-toggle" aria-label="Ouvrir le menu" onClick={() => setMobile(true)}><Menu size={20} /></button>
          <span>{unknown ? 'ERREUR 404' : sections[slug]?.group ?? 'VUE D’ENSEMBLE'}</span><ChevronRight size={13} />
          {crumb && crumb.section === slug
            ? <><Link to="/$section" params={{ section: slug }}>{current}</Link>{filtersSummary && <span className="crumb-filter">{`(filtre : ${filtersSummary})`}</span>}<ChevronRight size={13} /><strong>{crumb.label}</strong></>
            : <strong>{current}</strong>}
        </div>
        <div className="topbar-actions">
          <label className="period-filter working-language"><Languages size={15} /><span>Langue de travail</span>
            <select aria-label="Langue de travail" value={workingLang} onChange={(e) => setWorkingLang(e.target.value)}>
              <option value="">Toutes les langues</option>{langs.data?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select></label>
          <button className="global-search" onClick={() => setSearch(true)}><Search size={16} /><span>Aller à un module…</span><kbd aria-label={isMac ? 'Commande K' : 'Contrôle K'}>{isMac ? '⌘K' : 'Ctrl K'}</kbd></button>
          <button className="icon-button theme-button" aria-label={dark ? 'Activer le thème clair' : 'Activer le thème sombre'} onClick={toggleTheme}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button className="icon-button help-button" aria-label="Aide" onClick={() => setHelp(true)}><CircleHelp size={18} /></button>
          <button className="icon-button notification-button" aria-label="À traiter" onClick={() => setNotifications(true)}><Bell size={18} />{alerts.length > 0 && <i />}</button>
          <span className="topbar-divider" />
          <button className="top-avatar" aria-label="Mon compte" onClick={() => setAccount(true)}>{initials(email)}</button>
        </div>
      </header>
      <main className="page-content">{children}</main>
      <footer className="app-footer"><span>© 2026 Afrolingo · Back office</span><span>{roleLabels[staff.role]}</span></footer>
    </div>
    <GlobalSearch open={search} onOpenChange={setSearch} items={visible} />
    <Dialog open={notifications} onOpenChange={setNotifications}>
      <DialogContent>
        <DialogTitle>À traiter</DialogTitle>
        <DialogDescription>Ce qui attend une action de l’équipe.</DialogDescription>
        <div className="notification-list">
          {alerts.map((a) => <Link key={a.label} to="/$section" params={{ section: a.to }} onClick={() => setNotifications(false)}><span className="activity-icon"><Bell size={17} /></span><p>{a.count} {a.label}</p><ArrowUpRight size={14} /></Link>)}
          {!alerts.length && <p className="empty-state">{stats.isLoading ? 'Chargement…' : 'Rien à traiter pour le moment.'}</p>}
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={help} onOpenChange={setHelp}>
      <DialogContent>
        <DialogTitle>Aide</DialogTitle>
        <DialogDescription>Les règles du back office Afrolingo.</DialogDescription>
        <div className="help-content">
          <h3>Circuit de publication</h3><p>Un contenu passe par Brouillon, À relire, Prêt à publier, En ligne, puis Retiré ; la base refuse tout saut d’étape. Les relecteurs le font avancer jusqu’à « Prêt à publier » ; les administrateurs de contenu le mettent en ligne et le retirent. Un contenu en ligne se retire avant de repasser en brouillon.</p>
          <h3>Complétude</h3><p>La publication est refusée tant qu’un contenu est incomplet (audio d’un mot, traductions, exercices d’une leçon…). Le message indique ce qui manque.</p>
          <h3>Sécurité</h3><p>Chaque action est enregistrée dans le journal d’activité. La vérification en deux étapes est demandée à chaque connexion.</p>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={account} onOpenChange={setAccount}>
      <DialogContent>
        <DialogTitle>Mon compte</DialogTitle>
        <DialogDescription>{email}</DialogDescription>
        <p>Rôle : <strong>{roleLabels[staff.role]}</strong>. Session vérifiée en deux étapes.</p>
        <Button variant="outline" onClick={() => { setAccount(false); void signOut(); }}><LogOut size={16} />Se déconnecter</Button>
      </DialogContent>
    </Dialog>
  </div>;
}

function GlobalSearch({ open, onOpenChange, items }: { open: boolean; onOpenChange: (v: boolean) => void; items: [string, (typeof sections)[string]][] }) {
  const [q, setQ] = useState('');
  const results = items.filter(([, s]) => `${s.title} ${s.subtitle}`.toLocaleLowerCase('fr').includes(q.toLocaleLowerCase('fr')));
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="search-dialog">
      <DialogTitle>Aller à un module</DialogTitle>
      <DialogDescription>Les modules ouverts à votre rôle.</DialogDescription>
      <div className="search-field"><Search size={18} /><input aria-label="Rechercher un module" placeholder="Que recherchez-vous ?" value={q} onChange={(e) => setQ(e.target.value)} /><Command size={14} /></div>
      <div className="search-results">
        {results.map(([key, s]) => <Link key={key} to={key ? '/$section' : '/'} params={key ? { section: key } : {}} onClick={() => onOpenChange(false)}><span className="activity-icon"><s.icon size={15} /></span><span>{s.title}<small>{s.subtitle}</small></span><ArrowUpRight size={15} /></Link>)}
        {!results.length && <p className="empty-state">Aucun module ne correspond.</p>}
      </div>
    </DialogContent>
  </Dialog>;
}
