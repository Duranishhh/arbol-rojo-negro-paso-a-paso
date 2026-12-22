import { definir, numero, lista } from '../../../nucleo/definir.js';
import { MonticuloMinimo, MonticuloMaximo } from './modelo.js';
import { dibujarAmbos, dibujarSoloArbol } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);

const comun = {
	dibujar: dibujarAmbos,
	vistas: { ambos: { titulo: 'Árbol y arreglo', dibujar: dibujarAmbos }, arbol: { titulo: 'Solo el árbol', dibujar: dibujarSoloArbol } },
	operaciones: {
		insertar: { titulo: 'Insertar', principal: true, campos: [numero()], ayuda: 'Añade un valor' },
		extraer: { titulo: 'Sacar la raíz', ayuda: 'Quita el valor más importante' },
		consultar: { titulo: 'Consultar', ayuda: 'Mira la raíz sin sacarla' },
		construir: { titulo: 'Construir', campos: [lista('valores', 'Valores', { maximo: 15 })], ayuda: 'Convierte de una vez una lista desordenada.' },
		ordenar: { titulo: 'Ordenar', ayuda: 'Ordenación por montículo' },
		vaciar: { titulo: 'Vaciar' }
	},
	casosLimite: [
		[['construir', { valores: [5] }]],
		Array.from({ length: 32 }, (_, i) => ['insertar', { valor: i }])
	]
};

const reglas = (texto, cumple) => [
	{
		texto,
		revisar: m => {
			const mal = m.datos.filter((d, i) => i > 0 && !cumple(m.datos[(i - 1) >> 1].v, d.v));
			return mal.length === 0 || mal;
		}
	}
];

export default definir({
	id: 'monticulo',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'descartado'],
	comun,
	variantes: {
		minimo: {
			titulo: 'De mínimos',
			resumen: 'En la raíz está el menor: cada padre es menor o igual que sus hijos.',
			modelo: MonticuloMinimo,
			reglas: reglas('Cada padre es menor o igual que sus hijos.', (padre, hijo) => padre <= hijo),
			escenarios: [
				{ titulo: 'Un valor que sube hasta la raíz', texto: 'Entra el menor de todos por abajo y va ganando a cada padre.', preparar: insertar(12, 20, 15, 34, 28, 17), mostrar: insertar(4), muestra: ['subir.cambio', 'subir.raiz'] },
				{ titulo: 'Sacar la raíz', texto: 'El último ocupa su lugar y baja por el lado del hijo que gana.', preparar: insertar(3, 9, 5, 14, 11, 8, 20), mostrar: [['extraer', {}]], muestra: ['extraer.ultimo', 'bajar.cambio'] },
				{ titulo: 'Construirlo de una vez', texto: 'Una lista desordenada se arregla de abajo arriba, sin insertar uno a uno.', mostrar: [['construir', { valores: [29, 14, 31, 7, 22, 3, 18] }]], muestra: ['construir.hojas', 'construir.padre'] },
				{ titulo: 'Inserción sin trabajo', texto: 'Si llega un valor grande, se queda donde entra.', preparar: insertar(2, 6, 4), mostrar: insertar(50), muestra: ['subir.para'] }
			],
			retos: [
				{
					titulo: 'Tres intercambios de una vez', texto: 'Inserta un solo valor que suba tres niveles.', preparar: insertar(10, 20, 15, 30, 25, 18, 22, 40), limite: 1,
					pista: 'Tiene que ganar a todos los que encuentre por el camino.', solucion: insertar(5),
					logrado: ({ claves }) => claves.filter(c => c === 'subir.cambio').length === 3
				},
				{
					titulo: 'Sin moverse', texto: 'Inserta un valor que no haga ni un intercambio.', preparar: insertar(10, 20, 15), limite: 1,
					pista: 'Entrará como hijo de 20.', solucion: insertar(25), logrado: ({ claves }) => claves.includes('insertar.fin') && !claves.includes('subir.cambio')
				}
			]
		},
		maximo: {
			titulo: 'De máximos',
			resumen: 'En la raíz está el mayor: cada padre es mayor o igual que sus hijos.',
			modelo: MonticuloMaximo,
			reglas: reglas('Cada padre es mayor o igual que sus hijos.', (padre, hijo) => padre >= hijo),
			escenarios: [
				{ titulo: 'Ordenar un arreglo', texto: 'El máximo sale una y otra vez y se guarda al final: queda de menor a mayor.', preparar: [['construir', { valores: [12, 4, 19, 7, 15, 2] }]], mostrar: [['ordenar', {}]], muestra: ['ordenar.saca', 'ordenar.fin'] },
				{ titulo: 'Un valor que sube', texto: 'El mayor de todos llega hasta la raíz.', preparar: insertar(30, 22, 25, 10, 14), mostrar: insertar(41), muestra: ['subir.raiz'] },
				{ titulo: 'Sacar el máximo', texto: 'La raíz sale y el último valor baja a su sitio.', preparar: insertar(40, 31, 36, 12, 25, 20), mostrar: [['extraer', {}]], muestra: ['extraer.fin'] }
			],
			retos: [
				{
					titulo: 'Baja por la derecha', texto: 'Saca la raíz de forma que el sustituto baje por el hijo derecho.', preparar: insertar(20, 10), limite: 3,
					pista: 'Antes de sacar, inserta un hijo derecho mayor que el izquierdo.', solucion: [...insertar(15, 5), ['extraer', {}]],
					logrado: ({ pasos }) => pasos.some(p => p.clave === 'bajar.hijos' && p.respuesta === 1)
				}
			]
		}
	}
});
