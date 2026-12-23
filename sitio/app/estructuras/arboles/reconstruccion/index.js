import { definir, texto } from '../../../nucleo/definir.js';
import { DesdePreorden, DesdePostorden, MAX_LETRAS, arbolAlAzar } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

/** Los dos campos: el recorrido que dice la raíz y el inorden. */
function camposDe(Clase) {
	const { recorrido } = new Clase();
	const comun = { largo: 3 * MAX_LETRAS, patron: /^[\p{L}\d\s,]+$/u, ayuda: 'usa solo letras o números.' };
	return [
		texto(recorrido, recorrido === 'preorden' ? 'Preorden' : 'Postorden', comun),
		texto('inorden', 'Inorden', comun)
	];
}

/** Propone los dos campos a la vez, porque tienen que salir del mismo árbol. */
const proponerPara = Clase => (_, azar) => {
	const modelo = new Clase();
	const { otro, ino } = modelo.recorridosDe(arbolAlAzar(azar.entre(4, 8), azar.entero));
	return { [modelo.recorrido]: otro, inorden: ino };
};

const juntas = letras => letras.join('');

const reglas = recorrido => [
	{ texto: 'Leído de izquierda a derecha, el árbol da siempre el inorden.', revisar: m => !m.raiz || juntas(m.inordenActual()) === juntas(m.ino.map(d => d.v)) },
	{ texto: `Recorrido en ${recorrido}, da siempre el ${recorrido}.`, revisar: m => !m.raiz || juntas(m.otroActual()) === juntas(m.otro.map(d => d.v)) }
];

const forma = n => (n ? `${n.v}(${forma(n.izq)},${forma(n.der)})` : '');

/** Todo lo que cambia entre las dos variantes: el nombre del recorrido y los ejemplos. */
function variante({ titulo, resumen, modelo, recorrido, clave, ejemplos }) {
	const desde = (otro, inorden) => ['reconstruir', { [recorrido]: otro, inorden }];
	const extremo = clave === 'pre' ? 'primera' : 'última';
	const ladoVacio = clave === 'pre' ? 'izquierdo' : 'derecho';
	return {
		titulo, resumen, modelo, dibujar,
		operaciones: {
			reconstruir: { titulo: 'Reconstruir', principal: true, campos: camposDe(modelo), proponer: proponerPara(modelo), ayuda: 'Escribe los dos recorridos del mismo árbol, con una letra por nodo.' },
			inventar: { titulo: 'Con un árbol al azar', ayuda: 'Recorre un árbol inventado y lo vuelve a armar a partir de sus recorridos' },
			dudar: { titulo: '¿Y sin el inorden?', ayuda: 'Por qué un solo recorrido no basta', frecuencia: 1 }
		},
		reglas: reglas(recorrido),
		escenarios: [
			{ titulo: 'Siete letras', texto: `La ${extremo} letra del ${recorrido} dice quién es la raíz; el inorden, qué cuelga a cada lado.`, mostrar: [desde(...ejemplos.siete)], muestra: [`${clave}.primera`, 'partir.dos', `${clave}.repartir`, 'partir.soloDer', 'hoja', 'fin'] },
			{ titulo: 'El inorden en orden alfabético', texto: 'Nueve letras. Si el inorden sale ordenado, el árbol es de búsqueda.', mostrar: [desde(...ejemplos.nueve)], muestra: [`${clave}.raiz`, 'partir.soloIzq'] },
			{ titulo: 'Siempre un lado vacío', texto: `Los dos recorridos son iguales: eso solo pasa si ningún nodo tiene hijo ${ladoVacio}.`, mostrar: [desde(...ejemplos.lista)], muestra: [ejemplos.casoLista, 'fin'] },
			{ titulo: 'Dos recorridos que no encajan', texto: 'Tienen las mismas letras, pero ningún árbol las da en esos dos órdenes.', mostrar: [desde(...ejemplos.imposible)], muestra: [`${clave}.noEncaja`] },
			{ titulo: '¿Por qué hacen falta dos?', texto: `Con solo el ${recorrido}, dos árboles distintos se confunden.`, mostrar: [['dudar', {}]], muestra: ['duda.der', 'duda.fin'] }
		],
		retos: [
			{
				titulo: 'Escribe tú los recorridos', texto: 'Queremos este árbol: A es la raíz, B está a su izquierda, C a su derecha, y D a la izquierda de C. ¿Cuáles son sus dos recorridos?', limite: 1,
				pista: 'Empieza por el inorden: es el árbol leído de izquierda a derecha.', solucion: [desde(...ejemplos.dictado)],
				logrado: ({ modelo: m, claves }) => claves.includes('fin') && forma(m.raiz) === 'A(B(,),C(D(,),))'
			},
			{
				titulo: 'Solo hacia la derecha', texto: 'Escribe dos recorridos de cuatro letras o más que den un árbol sin ningún hijo izquierdo.', limite: 1,
				pista: 'En el inorden nunca puede haber nada antes de la raíz de cada trozo.', solucion: [desde(...ejemplos.derecha)],
				logrado: ({ modelo: m, claves }) => claves.includes('fin') && m.nodos().length >= 4 && m.nodos().every(n => !n.izq)
			}
		],
		casosLimite: [
			[desde('A', 'A'), desde('AB', 'BA'), desde('ba', 'b, a')],
			[desde('ABC', 'AB'), desde('ABA', 'ABA'), desde('ABC', 'ABB'), desde('ABC', 'ABD'), desde('ABCDEFGHIJ', 'ABCDEFGHIJ'), desde(',', ','), ['inventar', {}]]
		]
	};
}

export default definir({
	id: 'reconstruccion',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'visitado', 'error'],
	leyenda: { visitado: 'Ya tiene su nodo', error: 'No encaja' },
	variantes: {
		preIn: variante({
			titulo: 'Preorden e inorden', resumen: 'La raíz es siempre la primera letra del preorden.', modelo: DesdePreorden, recorrido: 'preorden', clave: 'pre',
			ejemplos: {
				siete: ['ABDEGCF', 'DBGEACF'], nueve: ['FBADCEGIH', 'ABCDEFGHI'], lista: ['ABCDE', 'ABCDE'], casoLista: 'partir.soloDer', imposible: ['ABCDE', 'DBCAE'],
				dictado: ['ABCD', 'BADC'], derecha: ['ABCD', 'ABCD']
			}
		}),
		postIn: variante({
			titulo: 'Postorden e inorden', resumen: 'La raíz es siempre la última letra del postorden.', modelo: DesdePostorden, recorrido: 'postorden', clave: 'post',
			ejemplos: {
				siete: ['DGEBFCA', 'DBGEACF'], nueve: ['ACEDBHIGF', 'ABCDEFGHI'], lista: ['ABCDE', 'ABCDE'], casoLista: 'partir.soloIzq', imposible: ['CDBEA', 'DBCAE'],
				dictado: ['BDCA', 'BADC'], derecha: ['DCBA', 'ABCD']
			}
		})
	}
});
