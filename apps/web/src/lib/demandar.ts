// Cópia do UUID de lib/obras (que é só do servidor): este arquivo roda no navegador
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Link do botão Demandar (RN-49x): volta para a tela de origem e, na ficha da obra, já traz a obra. */
export function linkDemandar(caminho: string): string {
  const params = new URLSearchParams({ de: caminho });
  const obra = /^\/obras\/([^/]+)/.exec(caminho)?.[1];
  if (obra && UUID.test(obra)) params.set("obra", obra);
  return `/demandar?${params.toString()}`;
}
