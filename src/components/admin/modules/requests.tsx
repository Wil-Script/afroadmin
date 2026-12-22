// Demandes (content_admin).
// Langues demandées (série 2, lot 6) : une demande sert aussi de vote ; tableau
// par langue (demandes, personnes à prévenir, case « Imminent ») et noms libres
// « À rattacher » : admin_language_requests_summary ; détail avec les contacts
// (MFA) : admin_language_request_list ; rattacher un nom à une langue :
// admin_attach_language_requests ; contacts prévenus à la main :
// admin_mark_language_requests_notified. Les apprenants de l'app sont prévenus
// par notification à l'activation de la langue.
// Contacts enseignants (série 2, lot 7) : journal en lecture seule
// (apprenant × enseignant × voie × date) et compteur par enseignant :
// admin_teacher_contacts_summary, admin_teacher_contact_log.
// Candidatures enseignants : admin_list_teacher_applications, examen,
// « Accepter » (fiche brouillon préremplie), « Refuser » avec une note ;
// justificatif par un lien signé (admin-media-preview { application_id }).
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Inbox, Link2, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Constants } from '@/lib/database.types';
import { errorText, invoke, rpc, updateRow, type Page, type Row } from '@/lib/api';
import { atLeast, useStaff } from '@/lib/auth';
import { formatDate } from '@/lib/labels';
import { FieldInput } from '../content/fields';
import { locales, proficiencies, teacherProfileTypes, teachingModes } from '@/lib/resources';
import { PageHeading } from '../module-page';
import { Empty, ErrorNotice, Fact, Loading, Pagination, StatusBadge } from './common';

const LIMIT = 50;
const E = Constants.public.Enums;

type I18n = { fr?: string; en?: string } | null;
export type LanguageRow = { language_id: string; local_name: string; name: I18n; status: string; is_imminent: boolean; requests: number; to_notify: number; last_request_at: string | null };
export type UnattachedRow = { name: string; requests: number; to_notify: number; last_request_at: string };
export type LanguageSummary = { languages: LanguageRow[]; unattached: UnattachedRow[] };
export type LanguageRequest = { id: string; language_name: string | null; source: 'app' | 'site'; notify: boolean; contact_email: string | null; contact_phone: string | null;
  created_at: string; notified_at: string | null; learner_name: string | null; learner_code: string | null };

export const languageRequestActions = {
  summary: () => rpc<LanguageSummary>('admin_language_requests_summary'),
  list: (target: { languageId?: string; name?: string }, offset: number) => rpc<Page<LanguageRequest>>('admin_language_request_list', {
    ...(target.languageId ? { p_language_id: target.languageId } : {}), ...(target.name ? { p_name: target.name } : {}), p_limit: LIMIT, p_offset: offset }),
  attach: (name: string, languageId: string) => rpc<{ language_id: string; attached: number; merged: number }>('admin_attach_language_requests', { p_name: name, p_language_id: languageId }),
  markNotified: (languageId: string) => rpc<{ language_id: string; notified: number }>('admin_mark_language_requests_notified', { p_language_id: languageId }),
  setImminent: (languageId: string, value: boolean) => updateRow('languages', { id: languageId }, { is_imminent: value }, 'id'),
};

export type ContactSummary = { teacher_id: string; full_name: string; status: string; total: number; email: number; whatsapp: number; last_30_days: number; last_contact_at: string | null };
export type ContactLog = { id: string; created_at: string; channel: 'email' | 'whatsapp'; teacher_id: string; teacher_name: string; profile_id: string; learner_name: string | null; learner_code: string | null };
type I18nList = { fr?: string[]; en?: string[] } | null;
export type Application = Omit<Row<'teacher_applications'>, 'proof_storage_key' | 'bio' | 'credentials' | 'lesson_mode' | 'teaching_topics' | 'languages' | 'instruction_locales' | 'rates'> & {
  bio: I18n; credentials: I18n; lesson_mode: I18n; teaching_topics: I18nList;
  languages: { language_id: string; proficiency: string }[]; instruction_locales: { locale_code: string; proficiency: string }[];
  rates: { hours_per_week: number; monthly_price_minor: number; currency_code: string }[];
  has_proof: boolean; handled_by_name: string | null; language_names: string[];
};

export const teacherContactActions = {
  summary: () => rpc<ContactSummary[]>('admin_teacher_contacts_summary'),
  log: (teacherId: string, offset: number) => rpc<Page<ContactLog>>('admin_teacher_contact_log', { ...(teacherId ? { p_teacher_id: teacherId } : {}), p_limit: LIMIT, p_offset: offset }),
};
export const applicationActions = {
  list: (status: string, offset: number) => rpc<Page<Application>>('admin_list_teacher_applications', {
    ...(status ? { p_status: status as (typeof E.teacher_application_status)[number] } : {}), p_limit: LIMIT, p_offset: offset }),
  review: (id: string) => rpc<{ id: string; status: string }>('admin_review_teacher_application', { p_id: id }),
  accept: (id: string) => rpc<{ id: string; status: string; teacher_id: string }>('admin_accept_teacher_application', { p_id: id }),
  refuse: (id: string, note: string) => rpc<{ id: string; status: string }>('admin_refuse_teacher_application', { p_id: id, p_note: note }),
  proof: (id: string) => invoke<{ url: string; mime_type: string; expires_at: string }>('admin-media-preview', { application_id: id }),
};

const channelText: Record<string, string> = { email: 'E-mail', whatsapp: 'WhatsApp' };
const applicationText: Record<string, string> = { new: 'Nouvelle', under_review: 'En examen', accepted: 'Acceptée', refused: 'Refusée' };
const applicationTone = (s: string) => (s === 'new' || s === 'under_review' ? 'review' : s === 'accepted' ? 'published' : 'draft');
const optionLabel = (options: { value: string; label: string }[], v: unknown) => options.find((o) => o.value === String(v))?.label ?? String(v ?? '');

type Tab = 'language' | 'contacts' | 'applications';
const tabs: [Tab, string][] = [['language', 'Langues demandées'], ['contacts', 'Contacts enseignants'], ['applications', 'Candidatures enseignants']];

export function Requests() {
  const [tab, setTab] = useState<Tab>('language');
  return <>
    <PageHeading eyebrow="COMMUNAUTÉ" title="Demandes" subtitle="Les langues demandées, les contacts pris avec les enseignants et les candidatures d’enseignants." />
    <div className="profile-tabs" role="tablist">{tabs.map(([k, label]) =>
      <button key={k} role="tab" aria-selected={k === tab} className={k === tab ? 'selected' : ''} onClick={() => setTab(k)}>{label}</button>)}</div>
    {tab === 'language' ? <LanguageRequests /> : tab === 'contacts' ? <TeacherContacts /> : <Applications />}
  </>;
}

const languageLabel = (l: { local_name: string; name: I18n }) => l.name?.fr && l.name.fr !== l.local_name ? `${l.local_name} (${l.name.fr})` : l.local_name;
type Detail = { languageId?: string; name?: string; title: string; toNotify: number };

function LanguageRequests() {
  const qc = useQueryClient();
  const staff = useStaff();
  const canEdit = atLeast(staff.role, 'content_admin');
  const [detail, setDetail] = useState<Detail | null>(null);
  const [attach, setAttach] = useState<UnattachedRow | null>(null);
  const q = useQuery({ queryKey: ['admin_language_requests_summary'], queryFn: languageRequestActions.summary });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ['admin_language_requests_summary'] }); void qc.invalidateQueries({ queryKey: ['admin_language_request_list'] }); void qc.invalidateQueries({ queryKey: ['stats'] }); };
  const imminent = useMutation({
    mutationFn: ({ id, value }: { id: string; value: boolean }) => languageRequestActions.setImminent(id, value),
    onSuccess: (_d, v) => { refresh(); toast.success(v.value ? 'Langue marquée imminente.' : 'Langue retirée des imminentes.'); },
    onError: (e) => toast.error(errorText(e)),
  });

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNotice error={q.error} retry={() => q.refetch()} />;
  const langs = [...q.data.languages].sort((a, b) => b.requests - a.requests || a.local_name.localeCompare(b.local_name));
  return <>
    {langs.length === 0 ? <Empty icon={<Inbox size={34} />} title="Aucune langue demandée" text="Les demandes de l’app et du site apparaîtront ici." /> :
      <div className="panel child-panel table-wrap"><table>
        <thead><tr><th>LANGUE</th><th>STATUT</th><th>DEMANDES</th><th>À PRÉVENIR</th><th>IMMINENTE</th><th>DERNIÈRE DEMANDE</th><th /></tr></thead>
        <tbody>{langs.map((l) => <tr key={l.language_id}>
          <td><Link to="/$section/$id" params={{ section: 'langues', id: l.language_id }}><strong>{languageLabel(l)}</strong></Link></td>
          <td><StatusBadge status={l.status} /></td>
          <td>{l.requests}</td>
          <td>{l.to_notify}</td>
          <td className="select-cell"><input type="checkbox" aria-label={`${l.local_name} : imminente`} checked={l.is_imminent} disabled={!canEdit || imminent.isPending || l.status === 'active'}
            onChange={(e) => imminent.mutate({ id: l.language_id, value: e.target.checked })} /></td>
          <td className="table-date">{l.last_request_at ? formatDate(l.last_request_at, true) : '—'}</td>
          <td>{l.requests > 0 && <Button size="sm" variant="outline" onClick={() => setDetail({ languageId: l.language_id, title: languageLabel(l), toNotify: l.to_notify })}>Détail</Button>}</td>
        </tr>)}</tbody>
      </table></div>}
    <div className="panel child-panel">
      <div className="panel-heading"><div><h2>À rattacher <span className="count-badge">{q.data.unattached.length}</span></h2>
        <p>Noms saisis librement, sans langue de la base. Rattacher un nom à une langue regroupe ses demandes (une par personne).</p></div></div>
      {q.data.unattached.length === 0 ? <p className="child-empty">Aucun nom à rattacher.</p> : <div className="table-wrap"><table>
        <thead><tr><th>NOM DEMANDÉ</th><th>DEMANDES</th><th>À PRÉVENIR</th><th>DERNIÈRE DEMANDE</th><th /></tr></thead>
        <tbody>{q.data.unattached.map((u) => <tr key={u.name}>
          <td><strong>{u.name}</strong></td><td>{u.requests}</td><td>{u.to_notify}</td>
          <td className="table-date">{formatDate(u.last_request_at, true)}</td>
          <td><div className="row-actions">
            <Button size="sm" variant="outline" onClick={() => setDetail({ name: u.name, title: `« ${u.name} »`, toNotify: 0 })}>Détail</Button>
            {canEdit && <Button size="sm" onClick={() => setAttach(u)}><Link2 size={14} />Rattacher</Button>}
          </div></td>
        </tr>)}</tbody>
      </table></div>}
    </div>
    {detail && <DetailDialog d={detail} canEdit={canEdit} onDone={refresh} onClose={() => setDetail(null)} />}
    {attach && <AttachDialog u={attach} onDone={refresh} onClose={() => setAttach(null)} />}
  </>;
}

function DetailDialog({ d, canEdit, onDone, onClose }: { d: Detail; canEdit: boolean; onDone: () => void; onClose: () => void }) {
  const [offset, setOffset] = useState(0);
  const q = useQuery({ queryKey: ['admin_language_request_list', d.languageId ?? null, d.name ?? null, offset], queryFn: () => languageRequestActions.list(d, offset), placeholderData: keepPreviousData });
  const mark = useMutation({
    mutationFn: () => languageRequestActions.markNotified(d.languageId!),
    onSuccess: (r) => { onDone(); toast.success(r.notified === 0 ? 'Aucune personne à marquer.' : `${r.notified} personne${r.notified > 1 ? 's' : ''} marquée${r.notified > 1 ? 's' : ''} comme prévenue${r.notified > 1 ? 's' : ''}.`); },
    onError: (e) => toast.error(errorText(e)),
  });
  const pending = q.data?.items.filter((r) => r.notify && !r.notified_at).length ?? 0;
  return <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
    <DialogContent className="record-dialog wide-dialog">
      <DialogTitle>{`Demandes : ${d.title}`}</DialogTitle>
      <DialogDescription>Les apprenants de l’app sont prévenus par une notification à l’activation de la langue ; les contacts du site sont à prévenir par l’équipe.</DialogDescription>
      {q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} retry={() => q.refetch()} /> : <>
        <div className="editor-fields"><div className="table-wrap"><table>
          <thead><tr><th>DEMANDEUR</th><th>SOURCE</th><th>ME PRÉVENIR</th><th>CONTACT</th><th>REÇUE LE</th></tr></thead>
          <tbody>{q.data.items.map((r) => <tr key={r.id}>
            <td>{r.learner_name ? <span><strong>{r.learner_name}</strong><small>{r.learner_code}</small></span> : '—'}{d.languageId == null && r.language_name && <small>{r.language_name}</small>}</td>
            <td>{r.source === 'app' ? 'App' : 'Site'}</td>
            <td>{!r.notify ? 'Non' : r.notified_at ? `Prévenu le ${formatDate(r.notified_at)}` : 'Oui, pas encore prévenu'}</td>
            <td className="table-date">{r.contact_email ?? r.contact_phone ?? '—'}</td>
            <td className="table-date">{formatDate(r.created_at, true)}</td>
          </tr>)}</tbody>
        </table></div></div>
        <Pagination offset={offset} limit={LIMIT} total={q.data.total} onChange={setOffset} />
      </>}
      <div className="dialog-actions">
        <Button type="button" variant="outline" onClick={onClose}>Fermer</Button>
        {d.languageId && canEdit && <Button type="button" disabled={mark.isPending || (d.toNotify === 0 && pending === 0)} onClick={() => mark.mutate()}>Marquer tout le monde prévenu</Button>}
      </div>
    </DialogContent>
  </Dialog>;
}

function AttachDialog({ u, onDone, onClose }: { u: UnattachedRow; onDone: () => void; onClose: () => void }) {
  const [languageId, setLanguageId] = useState('');
  const save = useMutation({
    mutationFn: () => languageRequestActions.attach(u.name, languageId),
    onSuccess: (r) => {
      onDone(); onClose();
      toast.success(`${r.attached + r.merged} demande${r.attached + r.merged > 1 ? 's' : ''} rattachée${r.attached + r.merged > 1 ? 's' : ''}${r.merged ? ` (dont ${r.merged} regroupée${r.merged > 1 ? 's' : ''} avec une demande existante)` : ''}.`);
    },
    onError: (e) => toast.error(errorText(e)),
  });
  return <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
    <DialogContent className="record-dialog">
      <DialogTitle>{`Rattacher « ${u.name} »`}</DialogTitle>
      <DialogDescription>{`${u.requests} demande${u.requests > 1 ? 's' : ''} passe${u.requests > 1 ? 'nt' : ''} sur la langue choisie. Une personne qui l’avait déjà demandée garde une seule demande.`}</DialogDescription>
      <form onSubmit={(e) => { e.preventDefault(); if (languageId) save.mutate(); }}>
        <div className="editor-fields"><div className="form-grid content-form">
          <FieldInput field={{ name: 'language_id', label: 'Langue', type: 'ref', ref: 'languages', required: true, wide: true }} value={languageId}
            onChange={(v) => setLanguageId(String(v ?? ''))} languageId={null} />
        </div></div>
        <div className="dialog-actions">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit" disabled={!languageId || save.isPending}>Rattacher</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}

function TeacherContacts() {
  const [teacher, setTeacher] = useState<ContactSummary | null>(null);
  const [offset, setOffset] = useState(0);
  const sum = useQuery({ queryKey: ['admin_teacher_contacts_summary'], queryFn: teacherContactActions.summary });
  const log = useQuery({ queryKey: ['admin_teacher_contact_log', teacher?.teacher_id ?? null, offset], queryFn: () => teacherContactActions.log(teacher?.teacher_id ?? '', offset), placeholderData: keepPreviousData });
  if (sum.isPending) return <Loading />;
  if (sum.isError) return <ErrorNotice error={sum.error} retry={() => sum.refetch()} />;
  return <>
    {sum.data.length === 0 ? <Empty icon={<Inbox size={34} />} title="Aucun enseignant" text="Les contacts pris depuis l’app apparaîtront ici." /> :
      <div className="panel child-panel table-wrap"><table>
        <thead><tr><th>ENSEIGNANT</th><th>STATUT</th><th>CONTACTS</th><th>E-MAIL</th><th>WHATSAPP</th><th>30 DERNIERS JOURS</th><th>DERNIER CONTACT</th><th /></tr></thead>
        <tbody>{sum.data.map((t) => <tr key={t.teacher_id} className={teacher?.teacher_id === t.teacher_id ? 'selected-row' : undefined}>
          <td><Link to="/$section/$id" params={{ section: 'enseignants', id: t.teacher_id }} search={{ tab: 'teachers' }}><strong>{t.full_name}</strong></Link></td>
          <td><StatusBadge status={t.status} /></td>
          <td>{t.total}</td><td>{t.email}</td><td>{t.whatsapp}</td><td>{t.last_30_days}</td>
          <td className="table-date">{t.last_contact_at ? formatDate(t.last_contact_at, true) : '—'}</td>
          <td>{t.total > 0 && <Button size="sm" variant="outline" onClick={() => { setTeacher(t); setOffset(0); }}>Journal</Button>}</td>
        </tr>)}</tbody>
      </table></div>}
    <div className="panel child-panel">
      <div className="panel-heading"><div><h2>{teacher ? `Journal : ${teacher.full_name}` : 'Journal des contacts'}</h2>
        <p>Chaque fois qu’un apprenant affiche l’e-mail ou ouvre WhatsApp d’un enseignant. Lecture seule.</p></div>
        {teacher && <Button size="sm" variant="outline" onClick={() => { setTeacher(null); setOffset(0); }}>Tous les enseignants</Button>}</div>
      {log.isPending ? <Loading /> : log.isError ? <ErrorNotice error={log.error} retry={() => log.refetch()} /> :
        log.data.items.length === 0 ? <p className="child-empty">Aucun contact pour l’instant.</p> : <>
          <div className="table-wrap"><table>
            <thead><tr><th>DATE</th><th>APPRENANT</th><th>ENSEIGNANT</th><th>VOIE</th></tr></thead>
            <tbody>{log.data.items.map((r) => <tr key={r.id}>
              <td className="table-date">{formatDate(r.created_at, true)}</td>
              <td><span><strong>{r.learner_name ?? '—'}</strong><small>{r.learner_code}</small></span></td>
              <td>{r.teacher_name}</td>
              <td>{channelText[r.channel] ?? r.channel}</td>
            </tr>)}</tbody>
          </table></div>
          <Pagination offset={offset} limit={LIMIT} total={log.data.total} onChange={setOffset} />
        </>}
    </div>
  </>;
}

function Applications() {
  const [f, setF] = useState({ status: '', offset: 0 });
  const [open, setOpen] = useState<Application | null>(null);
  const q = useQuery({ queryKey: ['admin_list_teacher_applications', f], queryFn: () => applicationActions.list(f.status, f.offset), placeholderData: keepPreviousData });
  return <>
    <div className="workspace-toolbar"><div className="workspace-filters"><span><SlidersHorizontal size={15} /></span>
      <select aria-label="Filtrer par statut" value={f.status} onChange={(e) => setF({ status: e.target.value, offset: 0 })}>
        <option value="">Tous les statuts</option>{E.teacher_application_status.map((s) => <option key={s} value={s}>{applicationText[s]}</option>)}
      </select></div></div>
    {q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} retry={() => q.refetch()} /> :
      q.data.items.length === 0 ? <Empty icon={<Inbox size={34} />} title="Aucune candidature" text="Aucune candidature ne correspond à ce filtre." /> : <>
        <div className="panel table-wrap"><table>
          <thead><tr><th>CANDIDAT</th><th>PROFIL</th><th>LANGUES</th><th>REÇUE LE</th><th>STATUT</th><th /></tr></thead>
          <tbody>{q.data.items.map((a) => <tr key={a.id}>
            <td><span><strong>{a.full_name}</strong><small>{a.email}</small></span></td>
            <td>{optionLabel(teacherProfileTypes, a.profile_type)}</td>
            <td className="list-cell">{a.language_names.join(', ') || '—'}</td>
            <td className="table-date">{formatDate(a.created_at, true)}</td>
            <td><span className={`status-badge ${applicationTone(a.status)}`}><i />{applicationText[a.status]}</span></td>
            <td><Button size="sm" variant="outline" onClick={() => setOpen(a)}>Ouvrir</Button></td>
          </tr>)}</tbody>
        </table></div>
        <Pagination offset={f.offset} limit={LIMIT} total={q.data.total} onChange={(offset) => setF({ ...f, offset })} />
      </>}
    {open && <ApplicationDialog a={open} onClose={() => setOpen(null)} />}
  </>;
}

const i18nBoth = (v: I18n | undefined) => [v?.fr, v?.en].filter(Boolean).join(' / ');
const listBoth = (v: I18nList | undefined) => [...(v?.fr ?? []), ...(v?.en ?? []).map((x) => `${x} (en)`)].join(', ');

function ApplicationDialog({ a, onClose }: { a: Application; onClose: () => void }) {
  const qc = useQueryClient();
  const [refusing, setRefusing] = useState(false);
  const [note, setNote] = useState('');
  const refresh = () => { void qc.invalidateQueries({ queryKey: ['admin_list_teacher_applications'] }); void qc.invalidateQueries({ queryKey: ['stats'] }); };
  const done = (msg: string) => { refresh(); toast.success(msg); onClose(); };
  const onError = (e: unknown) => toast.error(errorText(e));
  const review = useMutation({ mutationFn: () => applicationActions.review(a.id), onSuccess: () => done('Candidature passée en examen.'), onError });
  const refuse = useMutation({ mutationFn: () => applicationActions.refuse(a.id, note.trim()), onSuccess: () => done('Candidature refusée.'), onError });
  const accept = useMutation({
    mutationFn: () => applicationActions.accept(a.id),
    // La fenêtre reste ouverte pour donner le lien vers la fiche créée.
    onSuccess: (r) => { void qc.invalidateQueries({ queryKey: ['list', 'teachers'] }); refresh(); setCreated(r.teacher_id); toast.success('Candidature acceptée : fiche brouillon créée, à compléter puis publier.'); },
    onError,
  });
  const [created, setCreated] = useState<string | null>(null);
  const proof = useMutation({ mutationFn: () => applicationActions.proof(a.id), onError });
  const pending = review.isPending || refuse.isPending || accept.isPending;
  const open = !created && (a.status === 'new' || a.status === 'under_review');
  const teacherId = created ?? a.teacher_id;
  return <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
    <DialogContent className="record-dialog wide-dialog">
      <DialogTitle>{`Candidature : ${a.full_name}`}</DialogTitle>
      <DialogDescription>{`Reçue le ${formatDate(a.created_at, true)} · ${created ? 'Acceptée à l’instant' : applicationText[a.status]}${!created && a.handled_at ? ` · traitée le ${formatDate(a.handled_at, true)}` : ''}${!created && a.handled_by_name ? ` par ${a.handled_by_name}` : ''}. Aucun e-mail n’est envoyé au candidat.`}</DialogDescription>
      <div className="editor-fields">
        <div className="profile-facts">
          <Fact label="E-mail" value={a.email} />
          <Fact label="WhatsApp" value={a.whatsapp} />
          <Fact label="Ville" value={[a.city, a.country_code].filter(Boolean).join(', ')} />
          <Fact label="Profil" value={optionLabel(teacherProfileTypes, a.profile_type)} />
          <Fact label="Cours" value={optionLabel(teachingModes, a.teaching_mode)} />
          <Fact label="Langues enseignées" value={a.languages.map((l, i) => `${a.language_names[i] ?? l.language_id} (${optionLabel(proficiencies, l.proficiency)})`).join(', ')} />
          <Fact label="Langues d’enseignement" value={a.instruction_locales.map((l) => `${optionLabel(locales, l.locale_code)} (${optionLabel(proficiencies, l.proficiency)})`).join(', ')} />
          <Fact label="Tarifs" value={a.rates.map((r) => `${r.hours_per_week} h/sem. : ${r.monthly_price_minor} ${r.currency_code}`).join(' ; ')} />
          <Fact label="Présentation" value={i18nBoth(a.bio)} />
          <Fact label="Références" value={i18nBoth(a.credentials)} />
          <Fact label="Déroulement des cours" value={i18nBoth(a.lesson_mode)} />
          <Fact label="Sujets enseignés" value={listBoth(a.teaching_topics)} />
          <Fact label="Diplôme" value={[a.diploma_title, a.diploma_institution, a.diploma_year].filter((x) => x != null && x !== '').join(' · ')} />
          <Fact label="Affichage des coordonnées" value={a.consent_display_contacts ? 'Accepté' : 'Refusé'} />
          {a.refusal_note && <Fact label="Motif du refus" value={a.refusal_note} />}
        </div>
        {a.has_proof && <div>{proof.data
          ? <a className="media-open" href={proof.data.url} target="_blank" rel="noreferrer"><ExternalLink size={13} />Ouvrir le justificatif (lien valable quelques minutes)</a>
          : <Button type="button" size="sm" variant="outline" disabled={proof.isPending} onClick={() => proof.mutate()}>Préparer le lien du justificatif</Button>}</div>}
        {teacherId && <small className="table-date">Fiche créée : <Link to="/$section/$id" params={{ section: 'enseignants', id: teacherId }} search={{ tab: 'teachers' }}>ouvrir la fiche de l’enseignant</Link></small>}
        {refusing && <div className="form-grid content-form">
          <FieldInput field={{ name: 'refusal_note', label: 'Motif du refus (jamais envoyé au candidat)', type: 'textarea', required: true, wide: true, maxLength: 2000 }}
            value={note} onChange={(v) => setNote(String(v ?? ''))} languageId={null} /></div>}
      </div>
      <div className="dialog-actions">
        <Button type="button" variant="outline" onClick={onClose}>Fermer</Button>
        {open && !refusing && a.status === 'new' && <Button type="button" variant="outline" disabled={pending} onClick={() => review.mutate()}>Passer en examen</Button>}
        {open && (refusing
          ? <Button type="button" variant="outline" disabled={pending || !note.trim()} onClick={() => refuse.mutate()}>Confirmer le refus</Button>
          : <Button type="button" variant="outline" disabled={pending} onClick={() => setRefusing(true)}>Refuser</Button>)}
        {open && !refusing && <Button type="button" disabled={pending} onClick={() => accept.mutate()}>Accepter</Button>}
      </div>
    </DialogContent>
  </Dialog>;
}
