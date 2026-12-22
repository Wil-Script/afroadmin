// Champ mot de passe du back office, avec son libellé et un bouton pour
// afficher ou masquer ce qui est tapé. Utilisé par tous les champs mot de passe
// (connexion, choix du mot de passe). Le bouton reste hors du <label> : le champ
// garde le libellé comme seul nom accessible.
import { useId, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id'> & { label: string };

export function PasswordInput({ label, ...props }: Props) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const action = visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe';
  return (
    <div className="password-label">
      <label htmlFor={id}>{label}</label>
      <span className="password-field">
        <input {...props} id={id} type={visible ? 'text' : 'password'} />
        <button type="button" className="icon-button password-toggle" aria-pressed={visible} aria-controls={id}
          aria-label={action} title={action} onClick={() => setVisible((v) => !v)}>
          {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
      </span>
    </div>
  );
}
