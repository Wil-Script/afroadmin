// Page renvoyée par le serveur quand le rendu lui-même échoue (aucun React
// disponible) : en français, aux couleurs du back office Afrolingo.
export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <title>Page indisponible · Back office Afrolingo</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <style>
      body { font: 16px/1.6 Lora, Georgia, serif; background: oklch(.981 .004 116); color: oklch(.265 .016 151); display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; box-sizing: border-box; }
      .card { max-width: 35rem; width: 100%; background: #fff; border: 1px solid oklch(.918 .007 130); border-radius: 14px; padding: 2.25rem 2rem; }
      .eyebrow { color: oklch(.538 .162 34.9); font-size: 14px; font-weight: 650; letter-spacing: 1.35px; }
      h1 { font: 700 28px/1.25 Fraunces, Georgia, serif; margin: .5rem 0 .6rem; letter-spacing: -.6px; }
      p { color: oklch(.555 .016 145); margin: 0 0 1.5rem; }
      .actions { display: flex; gap: .6rem; flex-wrap: wrap; }
      a, button { height: 40px; padding: 0 1rem; border-radius: 8px; font: 600 15px Lora, Georgia, serif; cursor: pointer; text-decoration: none; border: 1px solid oklch(.918 .007 130); display: inline-flex; align-items: center; background: #fff; color: inherit; }
      .primary { background: oklch(.538 .162 34.9); border-color: oklch(.538 .162 34.9); color: #fff; }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="eyebrow">ERREUR</div>
      <h1>Le back office n’a pas pu s’afficher</h1>
      <p>Le serveur a rencontré un problème en préparant cette page. Rechargez-la ; si l’erreur revient, prévenez l’équipe technique.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Recharger la page</button>
        <a href="/">Retour au tableau de bord</a>
      </div>
    </div>
  </body>
</html>`;
}
