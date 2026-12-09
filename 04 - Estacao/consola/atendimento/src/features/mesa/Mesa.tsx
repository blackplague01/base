import { Mercurio } from '../mercurio/Mercurio'

/**
 * Casa Mesa (#/mesa): o que se pede e o que se deve entre Raven e Mercúrio.
 * Absorve os chamados, a Mesa do Debate e o Mapa & Regras.
 */
export function Mesa({ aoAtualizarClientes }: { aoAtualizarClientes?: () => void }) {
  return <Mercurio vistaForcada="painel" aoAtualizarClientes={aoAtualizarClientes} />
}
