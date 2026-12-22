// Champs de formulaire génériques et conversions valeur de la base ↔ formulaire.
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, ChevronsUpDown } from 'lucide-react';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { errorText, select, updateRow } from '@/lib/api';
import { atLeast, useStaff } from '@/lib/auth';
import { UploadButton } from '../media/upload';
import { SingleMediaPreview } from '../media/preview';
import { i18nText, languageStatuses, mascotStates, partOfSpeech, sortLanguages, type Field, type Option, type RefKind } from '@/lib/resources';

// ---------- Listes de référence ----------

export async function loadRef(kind: RefKind, languageId: string | null): Promise<Option[]> {
  switch (kind) {
    case 'languages': {
      // Actives d'abord, puis en préparation, puis archivées, par nom français ;
      // « Fang · Faŋ » (nom français · nom dans la langue) quand les deux diffèrent.
      const rows = sortLanguages(await select('languages', (q) => q, 'id,local_name,name,status'));
      return rows.map((r) => {
        const fr = i18nText(r.name);
        const status = languageStatuses.find((o) => o.value === r.status)?.label ?? r.status;
        return { value: r.id, label: fr && fr !== r.local_name ? `${fr} · ${r.local_name}` : r.local_name, group: status, badge: status };
      });
    }
    case 'levels':
      return (await select('difficulty_levels', (q) => q.order('rank'), 'id,name,code')).map((r) => ({ value: String(r.id), label: i18nText(r.name) || r.code }));
    case 'tale_categories':
      return (await select('tale_categories', (q) => q.order('name->>fr'), 'id,name')).map((r) => ({ value: r.id, label: i18nText(r.name) || 'Sans nom' }));
    case 'themes':
      return (await select('themes', (q) => q.order('name->>fr'), 'id,name')).map((r) => ({ value: r.id, label: i18nText(r.name) || 'Sans nom' }));
    case 'countries':
      return (await select('countries', (q) => q.order('code'), 'code,name')).map((r) => ({ value: r.code, label: `${i18nText(r.name)} (${r.code})` }));
    case 'media:audio':
    case 'media:image':
    case 'media:visual': {
      const types = kind === 'media:audio' ? ['audio'] : kind === 'media:image' ? ['image'] : ['image', 'lottie', 'animation'];
      return (await select('media_assets', (q) => q.in('media_type', types).order('created_at', { ascending: false }).limit(2000), 'id,storage_key,access_level'))
        .map((r) => ({ value: r.id, label: `${r.storage_key}${r.access_level === 'premium' ? ' · premium' : ''}` }));
    }
    case 'currencies':
      return (await select('currencies', (q) => q.order('code'), 'code,name')).map((r) => ({ value: r.code, label: `${r.code} · ${i18nText(r.name)}` }));
    case 'mascot_states': // émotions de la mascotte de la fiche (portée = la mascotte)
      return (await select('mascot_emotional_states', (q) => (languageId ? q.eq('mascot_id', languageId) : q).order('state'), 'id,state'))
        .map((r) => ({ value: r.id, label: mascotStates.find((o) => o.value === r.state)?.label ?? r.state }));
    case 'mascots':
      return (await select('mascots', (q) => q.order('position'), 'id,name')).map((r) => ({ value: r.id, label: i18nText(r.name) || 'Sans nom' }));
    case 'words':
      // Homonymes : même écriture, distingués par la nature et la traduction principale.
      // Jamais de mot archivé dans les suggestions.
      return (await select('words', (q) => (languageId ? q.eq('language_id', languageId) : q).neq('status', 'archived').order('writing').limit(3000),
        'id,writing,status,part_of_speech,word_translations(locale_code,translation,position)'))
        .map((r) => {
          const fr = (r.word_translations ?? []).filter((t: any) => t.locale_code === 'fr').sort((a: any, b: any) => a.position - b.position)[0]?.translation;
          const pos = partOfSpeech.find((o) => o.value === r.part_of_speech)?.label;
          const extra = [pos, fr].filter(Boolean).join(', ');
          return { value: r.id, label: `${r.writing}${extra ? ` · ${extra}` : ''}${r.status === 'published' ? '' : ` (${r.status})`}` };
        });
    case 'phrases':
      return (await select('phrases', (q) => (languageId ? q.eq('language_id', languageId) : q).order('text').limit(3000), 'id,text'))
        .map((r) => ({ value: r.id, label: r.text }));
    case 'chapters': {
      const rows = await select('chapters', (q) => (languageId ? q.eq('language_id', languageId) : q).order('position'), 'id,title,position,languages(local_name)');
      return rows.map((r) => ({ value: r.id, label: `${r.position}. ${i18nText(r.title) || 'Sans titre'}${languageId ? '' : ` · ${r.languages?.local_name ?? ''}`}` }));
    }
  }
}

// Listes limitées à la portée de la fiche : sa langue, ou la mascotte pour ses émotions.
const scoped = (k: RefKind) => k === 'words' || k === 'phrases' || k === 'chapters' || k === 'mascot_states';

export function useRefOptions(kind: RefKind | undefined, languageId: string | null) {
  const lang = kind && scoped(kind) ? languageId : null;
  return useQuery({
    queryKey: ['ref', kind, lang],
    queryFn: () => loadRef(kind as RefKind, lang),
    enabled: !!kind,
    staleTime: 60_000,
  });
}

// Listes longues : choix avec recherche (les autres restent des listes simples).
const searchable = (k: RefKind | undefined) =>
  k === 'languages' || k === 'words' || k === 'phrases' || k === 'chapters' || k === 'countries' || !!k?.startsWith('media:');

export function RefCombobox({ field, value, onChange, disabled, options, pending }: {
  field: Field; value: string; onChange: (v: string) => void; disabled?: boolean | undefined; options: Option[]; pending: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  const groups = [...new Set(options.map((o) => o.group ?? ''))];
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild>
      <button type="button" className="ref-combobox" role="combobox" aria-expanded={open} aria-label={field.label} disabled={disabled}>
        <span className={current ? '' : 'placeholder'}>{current ? current.label : pending ? 'Chargement…' : field.required ? 'Choisir…' : '—'}</span>
        {current?.badge && <span className="language-tag">{current.badge}</span>}
        <ChevronsUpDown size={14} />
      </button>
    </PopoverTrigger>
    <PopoverContent className="ref-combobox-content" align="start">
      <Command filter={(v, search) => (v.toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr')) ? 1 : 0)}>
        <CommandInput placeholder="Rechercher…" />
        <CommandList>
          <CommandEmpty>Aucun résultat.</CommandEmpty>
          {!field.required && <CommandItem value="— aucun" onSelect={() => { onChange(''); setOpen(false); }}>—</CommandItem>}
          {groups.map((g) => <CommandGroup key={g} heading={g || undefined}>
            {options.filter((o) => (o.group ?? '') === g).map((o) => <CommandItem key={o.value} value={`${o.label} ${o.value}`} onSelect={() => { onChange(o.value); setOpen(false); }}>
              <Check size={14} className={o.value === value ? 'opacity-100' : 'opacity-0'} />{o.label}
            </CommandItem>)}
          </CommandGroup>)}
        </CommandList>
      </Command>
    </PopoverContent>
  </Popover>;
}

// ---------- Conversions ----------

type I18n = { fr: string; en: string };

function docToText(doc: any): string {
  if (!doc || typeof doc !== 'object') return '';
  const walk = (n: any): string => (n.type === 'text' ? n.text ?? '' : (n.content ?? []).map(walk).join(''));
  return (doc.content ?? []).map(walk).join('\n\n');
}
function textToDoc(text: string) {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return { type: 'doc', content: paragraphs.map((p) => ({ type: 'paragraph', content: [{ type: 'text', text: p }] })) };
}

// Date ISO → valeur d'un champ datetime-local (heure locale du navigateur).
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

// Valeur de la base → valeur du formulaire.
export function toForm(field: Field, raw: any): any {
  switch (field.type) {
    case 'i18n': case 'i18n-area':
      return { fr: raw?.fr ?? '', en: raw?.en ?? '' } satisfies I18n;
    case 'i18n-rich':
      return { fr: docToText(raw?.fr), en: docToText(raw?.en) } satisfies I18n;
    case 'i18n-list':
      return { fr: Array.isArray(raw?.fr) ? raw.fr.join('\n') : '', en: Array.isArray(raw?.en) ? raw.en.join('\n') : '' } satisfies I18n;
    case 'bool': return !!raw;
    case 'tags': return Array.isArray(raw) ? raw.join(' ') : '';
    case 'time': return raw ? String(raw).slice(0, 5) : '';
    case 'datetime': return raw ? toLocalInput(raw) : '';
    case 'json': return raw === undefined ? '' : JSON.stringify(raw, null, 2);
    case 'int': case 'ref': return raw === null || raw === undefined ? '' : String(raw);
    default: return raw ?? '';
  }
}

// Valeur du formulaire → valeur envoyée à la base.
export function fromForm(field: Field, v: any): any {
  switch (field.type) {
    case 'i18n': case 'i18n-area': {
      const out: Record<string, string> = {};
      for (const k of ['fr', 'en'] as const) if (v?.[k]?.trim()) out[k] = v[k].trim();
      return out;
    }
    case 'i18n-rich': {
      const out: Record<string, unknown> = {};
      for (const k of ['fr', 'en'] as const) if (v?.[k]?.trim()) out[k] = textToDoc(v[k]);
      return out;
    }
    case 'i18n-list': {
      const out: Record<string, string[]> = {};
      for (const k of ['fr', 'en'] as const) {
        const items = String(v?.[k] ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
        if (items.length) out[k] = items;
      }
      return out;
    }
    case 'time': return v ? `${v}`.slice(0, 5) + ':00' : null;
    case 'datetime': return v ? new Date(v).toISOString() : null;
    case 'json': {
      if (String(v ?? '').trim() === '') return null;
      try { return JSON.parse(v); } catch { throw new Error(`« ${field.label} » : JSON invalide.`); }
    }
    case 'color': return v === '' ? null : v;
    case 'int': return v === '' || v === null ? null : Number(v);
    case 'ref': return v === '' ? null : field.ref === 'levels' ? Number(v) : v;
    case 'tags': { const t = String(v ?? '').split(/\s+/).filter(Boolean); return t; } // liste vide, jamais null (colonne obligatoire)
    case 'text': case 'textarea': { const t = String(v ?? '').trim(); return t === '' ? null : t; }
    case 'select': return v === '' ? null : v;
    default: return v;
  }
}

export function initialValues(fields: Field[], row: any) {
  const out: Record<string, any> = {};
  for (const f of fields) out[f.name] = toForm(f, row?.[f.name]);
  return out;
}

// Champs modifiés uniquement (comparaison des valeurs converties).
export function changedValues(fields: Field[], row: any, values: Record<string, any>) {
  const out: Record<string, any> = {};
  for (const f of fields) {
    const next = fromForm(f, values[f.name]);
    const prev = fromForm(f, toForm(f, row?.[f.name]));
    if (JSON.stringify(next) !== JSON.stringify(prev)) out[f.name] = next;
  }
  return out;
}

export function allValues(fields: Field[], values: Record<string, any>) {
  const out: Record<string, any> = {};
  for (const f of fields) {
    const v = fromForm(f, values[f.name]);
    if (v !== null && !(f.type.startsWith('i18n') && Object.keys(v).length === 0)) out[f.name] = v;
  }
  return out;
}

// ---------- Rendu ----------

export function FieldInput({ field, value, onChange, disabled, languageId, first }: {
  field: Field; value: any; onChange: (v: any) => void; disabled?: boolean | undefined; languageId: string | null;
  /** Suggestions d'abord (mots de la leçon), puis le reste de la liste sous « Dictionnaire » (liste avec recherche seulement ; les archivés sont déjà exclus par loadRef). */
  first?: { ids: string[]; label: string } | undefined;
}) {
  const refs = useRefOptions(field.type === 'ref' ? field.ref : undefined, languageId);
  const refOptions = !first || !first.ids.length ? refs.data ?? [] : [
    ...(refs.data ?? []).filter((o) => first.ids.includes(o.value)).map((o) => ({ ...o, group: first.label })),
    ...(refs.data ?? []).filter((o) => !first.ids.includes(o.value)).map((o) => ({ ...o, group: 'Dictionnaire' })),
  ];
  // Valeur absente (formulaire pas encore initialisé) : champ vide, toujours contrôlé.
  if (value === undefined || value === null) value = field.type === 'bool' ? false : field.type.startsWith('i18n') ? { fr: '', en: '' } : '';
  const label = <span>{field.label}{field.required && <span aria-hidden="true"> *</span>}</span>;
  const help = field.help && <small className="field-help">{field.help}</small>;
  const common = { disabled, required: field.required };

  switch (field.type) {
    case 'i18n':
    case 'i18n-area':
    case 'i18n-list':
    case 'i18n-rich': {
      const area = field.type !== 'i18n';
      return <fieldset className="i18n-field wide" disabled={disabled}>
        <legend>{label}</legend>
        <div className="form-grid">
          {(['fr', 'en'] as const).map((k) => <label key={k}><span className="i18n-tag">{k.toUpperCase()}</span>
            {area
              ? <textarea rows={field.type === 'i18n-rich' ? 6 : 3} value={value?.[k] ?? ''} maxLength={field.maxLength} required={field.required && k === 'fr'} onChange={(e) => onChange({ ...value, [k]: e.target.value })} />
              : <input value={value?.[k] ?? ''} maxLength={field.maxLength} required={field.required && k === 'fr'} onChange={(e) => onChange({ ...value, [k]: e.target.value })} />}
          </label>)}
        </div>
        {help}
      </fieldset>;
    }
    case 'time':
      return <label>{label}<input type="time" value={value} {...common} onChange={(e) => onChange(e.target.value)} />{help}</label>;
    case 'datetime':
      return <label>{label}<input type="datetime-local" value={value} {...common} onChange={(e) => onChange(e.target.value)} />{help}</label>;
    case 'color':
      return <label>{label}<span className="color-field"><input type="color" value={value || '#000000'} disabled={disabled} aria-label={`${field.label} (sélecteur)`} onChange={(e) => onChange(e.target.value)} />
        <input value={value} pattern="#[0-9A-Fa-f]{6}" maxLength={7} {...common} onChange={(e) => onChange(e.target.value)} /></span>{help}</label>;
    case 'json':
      return <label className="wide">{label}<textarea className="code-input" rows={6} value={value} spellCheck={false} {...common} onChange={(e) => onChange(e.target.value)} />{help}</label>;
    case 'textarea':
      return <label className={field.wide ? 'wide' : undefined}>{label}<textarea rows={5} value={value} maxLength={field.maxLength} {...common} onChange={(e) => onChange(e.target.value)} />{help}</label>;
    case 'int':
      return <label>{label}<input type="number" inputMode="numeric" value={value} min={field.min} max={field.max} {...common} onChange={(e) => onChange(e.target.value)} />{help}</label>;
    case 'bool':
      return <label className="check-field"><input type="checkbox" checked={!!value} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />{field.label}{help}</label>;
    case 'select':
      return <label>{label}<select value={value} {...common} onChange={(e) => onChange(e.target.value)}>
        {!field.required && <option value="">—</option>}
        {field.required && value === '' && <option value="" disabled>Choisir…</option>}
        {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>{help}</label>;
    case 'ref': {
      const refField = <label className={field.wide ? 'wide' : undefined}>{label}{searchable(field.ref)
        ? <RefCombobox field={field} value={value} onChange={onChange} disabled={disabled} options={refOptions} pending={refs.isPending} />
        : <select value={value} {...common} onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled={field.required}>{refs.isPending ? 'Chargement…' : field.required ? 'Choisir…' : '—'}</option>
        {refs.data?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>}{help}
        {disabled && field.readOnlyAfterCreate && <small className="field-help">Fixé à la création : ne se change plus ensuite.</small>}
        {field.ref?.startsWith('media:') && <SingleMediaPreview id={value || null} />}
        {!disabled && field.ref?.startsWith('media:') && <UploadButton accept={field.ref === 'media:audio' ? 'audio/*' : 'image/*'} purpose={field.uploadPurpose} onUploaded={(m) => onChange(m.media_id)} />}
      </label>;
      // Image : son texte alternatif (porté par le média) se lit et se corrige ici.
      return field.ref === 'media:image' && value ? <>{refField}<MediaAltField mediaId={value} /></> : refField;
    }
    default:
      return <label className={field.wide ? 'wide' : undefined}>{label}<input value={value} maxLength={field.maxLength} pattern={field.pattern} {...common} onChange={(e) => onChange(e.target.value)} />{help}</label>;
  }
}

// Texte alternatif d'une image (media_assets.alt_text) : obligatoire en
// français et en anglais pour mettre en ligne ce qui l'utilise.
function MediaAltField({ mediaId }: { mediaId: string }) {
  const staff = useStaff();
  const qc = useQueryClient();
  const canEdit = atLeast(staff.role, 'content_admin');
  const saved = useQuery({
    queryKey: ['media-alt', mediaId],
    queryFn: async () => ((await select('media_assets', (q) => q.eq('id', mediaId), 'id,alt_text'))[0]?.alt_text ?? null) as Record<string, string> | null,
  });
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const alt = draft ?? { fr: saved.data?.['fr'] ?? '', en: saved.data?.['en'] ?? '' };
  const save = useMutation({
    mutationFn: () => updateRow('media_assets', { id: mediaId }, { alt_text: { fr: alt['fr']!.trim(), en: alt['en']!.trim() } }, 'id'),
    onSuccess: () => { toast.success('Texte alternatif enregistré.'); setDraft(null); void qc.invalidateQueries({ queryKey: ['media-alt', mediaId] }); },
    onError: (e) => toast.error(errorText(e)),
  });
  const missing = !saved.data?.['fr']?.trim() || !saved.data?.['en']?.trim();
  return <fieldset className="i18n-field wide"><legend>Texte alternatif de l’image</legend><div className="form-grid">
    {(['fr', 'en'] as const).map((k) => <label key={k}><span className="i18n-tag">{k.toUpperCase()}</span>
      <input value={alt[k] ?? ''} maxLength={300} disabled={!canEdit || saved.isPending} onChange={(e) => setDraft({ ...alt, [k]: e.target.value })} /></label>)}
  </div>
    {!saved.isPending && missing && <small className="field-help">Manquant : obligatoire en français et en anglais pour mettre en ligne.</small>}
    {canEdit && draft && <button type="button" className="field-action" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Enregistrement…' : 'Enregistrer le texte alternatif'}</button>}
  </fieldset>;
}

export function FieldGrid({ fields, values, setValues, disabled, languageId, row }: {
  fields: Field[]; values: Record<string, any>; setValues: (v: Record<string, any>) => void;
  disabled?: boolean | undefined; languageId: string | null; row?: any;
}) {
  const current = { ...row, ...Object.fromEntries(fields.map((f) => [f.name, fromForm(f, values[f.name])])) };
  return <div className="form-grid content-form">
    {fields.filter((f) => !f.showIf || f.showIf(current)).map((f) =>
      <FieldInput key={f.name} field={f} value={values[f.name]} languageId={languageId}
        disabled={disabled || (!!row?.id && f.readOnlyAfterCreate)}
        onChange={(v) => setValues({ ...values, [f.name]: v })} />)}
  </div>;
}
