import { definir } from '../../../nucleo/definir.js';
import { insertar, operacionesArbol, reglaOrden, casosLimiteArbol } from '../../_comun/arbol.js';
import { RojoNegro } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

/** Altura negra de cada rama; anota dónde no coincide. */
function alturaNegra(n, mal) {
	if (!n || n.hoja) {
		return 0;
	}
	const [i, d] = [alturaNegra(n.izq, mal), alturaNegra(n.der, mal)];
	if (i !== d) {
		mal.push(n);
	}
	return Math.max(i, d) + (n.negro > 0 ? 1 : 0);
}

export default definir({
	id: 'rojo-negro',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'visitado'],
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Se arregla de abajo arriba, con recoloreos y rotaciones.',
			modelo: RojoNegro,
			dibujar,
			ajustes: { nulos: { titulo: 'Mostrar hojas nulas', inicial: false } },
			operaciones: operacionesArbol,
			reglas: [
				{ texto: 'La raíz es negra.', revisar: m => !m.raiz || m.raiz.negro === 1 || [m.raiz] },
				{
					texto: 'Un rojo no tiene hijos rojos.',
					revisar: m => {
						const mal = m.nodos().filter(n => n.negro === 0 && n.padre && n.padre.negro === 0);
						return mal.length === 0 || mal;
					}
				},
				{
					texto: 'Todos los caminos hacia abajo tienen los mismos negros.',
					revisar: m => {
						const mal = [];
						alturaNegra(m.raiz, mal);
						return mal.length === 0 || mal;
					}
				},
				reglaOrden
			],
			escenarios: [
				{ titulo: 'El tío es rojo: basta con pintar', texto: 'Entra el 1 y el problema se resuelve sin girar nada.', preparar: insertar(10, 5, 15), mostrar: insertar(1), muestra: ['ins1.pinta'] },
				{ titulo: 'Un triángulo: dos giros', texto: 'Primero se endereza y después se gira el abuelo.', preparar: insertar(10, 5), mostrar: insertar(7), muestra: ['ins2.gira', 'ins3.gira'] },
				{ titulo: 'Eliminar un nodo negro', texto: 'Falta un negro en ese camino y un giro lo devuelve.', preparar: insertar(35, 40, 55, 5), mostrar: [['eliminar', { valor: 55 }]], muestra: ['eliminar.hojaNegra', 'del4.gira'] },
				{ titulo: 'Un borrado con tres giros', texto: 'El peor caso posible: hermano rojo, sobrino cercano y sobrino lejano.', preparar: insertar(60, 10, 55, 20, 15, 30), mostrar: [['eliminar', { valor: 60 }]], muestra: ['del1.gira', 'del3.gira', 'del4.gira'] },
				{ titulo: 'La deuda sube al padre', texto: 'Sin ningún rojo cerca, el doble negro cambia de sitio.', preparar: insertar(45, 5, 55, 30, 10, 40, 15, 35), mostrar: [['eliminar', { valor: 5 }]], muestra: ['del2.ver'] },
				{ titulo: 'Valores en orden', texto: 'Un árbol corriente se volvería una lista. Este no.', preparar: insertar(1, 2, 3, 4, 5, 6, 7), mostrar: insertar(8), muestra: ['ins1.pinta', 'ins3.gira'] },
				{ titulo: 'Eliminar la raíz', texto: 'Con dos hijos, su lugar lo ocupa el predecesor.', preparar: insertar(20, 10, 30, 5, 15, 25, 35, 12), mostrar: [['eliminar', { valor: 20 }]], muestra: ['eliminar.dosHijos', 'eliminar.copia'] }
			],
			retos: [
				{
					titulo: 'Provoca un triángulo', texto: 'Con tres inserciones, haz que hagan falta dos giros seguidos.', limite: 3,
					pista: 'El tercero tiene que quedar por dentro, entre los otros dos.', solucion: insertar(10, 20, 15), logrado: ({ claves }) => claves.includes('ins2.gira')
				},
				{
					titulo: 'Un borrado gratis', texto: 'Elimina un valor sin que aparezca ningún doble negro.', preparar: insertar(10, 5, 15, 3), limite: 1,
					pista: 'Quitar un rojo no cambia la cuenta de negros.', solucion: [['eliminar', { valor: 3 }]], logrado: ({ claves }) => claves.includes('eliminar.fin') && !claves.includes('eliminar.hojaNegra')
				}
			],
			casosLimite: casosLimiteArbol
		}
	}
});
