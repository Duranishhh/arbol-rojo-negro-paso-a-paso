import { definir, numero, presente, opcion } from '../../../nucleo/definir.js';
import { CircularSimple, CircularDoble, CircularCentinela } from './modelo.js';
import { dibujarAnillo } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const alFinal = (...valores) => valores.map(valor => ['insertarFinal', { valor }]);
const valores = m => m.nodos.map(n => n.v);
const veces = numero('veces', 'Cuántos nodos', { min: 1, max: 12, proponer: (m, azar) => azar.entre(1, 4) });
const salto = numero('salto', 'Contar hasta', { min: 1, max: 9, proponer: (m, azar) => azar.entre(2, 4) });
const sentido = opcion('sentido', 'Sentido', [['adelante', 'Hacia delante'], ['atras', 'Hacia atrás']]);

const insertarYQuitar = {
	insertarInicio: { titulo: 'Insertar al inicio', principal: true, campos: [numero()] },
	insertarFinal: { titulo: 'Insertar al final', campos: [numero()] },
	buscar: { titulo: 'Buscar', campos: [presente(valores)] },
	eliminar: { titulo: 'Eliminar', campos: [presente(valores)], ayuda: 'Quita el primer nodo con ese valor' },
	eliminarInicio: { titulo: 'Quitar el primero' },
	eliminarFinal: { titulo: 'Quitar el último' }
};
const SIN_ERROR = ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'visitado'];
const josefo = { titulo: 'Josefo', campos: [salto], ayuda: 'Se cuenta en corro y va saliendo quien cierra la cuenta, hasta que queda uno.' };
const vaciar = { titulo: 'Vaciar' };

// ---- Reglas ---------------------------------------------------------------------

const daLaVuelta = {
	texto: 'Siguiendo los enlaces se pasa una vez por cada nodo y se vuelve al de partida.',
	revisar: m => {
		const inicio = m.centinela || m.primero;
		const total = m.tamano + (m.centinela ? 1 : 0);
		let n = inicio;
		for (let i = 0; n && i < total; i++) {
			n = n.sig;
		}
		return n === inicio && m.nodos.length === m.tamano;
	}
};
const punteroDentro = {
	texto: 'El puntero señala siempre a un nodo del anillo.',
	revisar: m => {
		const destino = m.puntero === 'primero' ? m.primero : m.ultimo;
		const enElAnillo = m.circulo.filter(n => n !== m.suelto?.nodo && !m.salidos.includes(n));
		return destino === null ? enElAnillo.length === 0 : enElAnillo.includes(destino) || [destino];
	}
};
const vecinosDeAcuerdo = {
	texto: 'Si uno es el siguiente de otro, ese otro es su anterior.',
	revisar: m => {
		const mal = [...m.nodos, ...(m.centinela ? [m.centinela] : [])].filter(n => n.sig.ant !== n || n.ant.sig !== n);
		return mal.length === 0 || mal;
	}
};

export default definir({
	id: 'lista-circular',
	textos,
	guia,
	estados: [...SIN_ERROR, 'error'],
	variantes: {
		simple: {
			titulo: 'Simple',
			resumen: 'Un enlace por nodo y un único puntero, al último.',
			modelo: CircularSimple,
			dibujar: dibujarAnillo,
			operaciones: {
				...insertarYQuitar,
				recorrer: { titulo: 'Recorrer', campos: [opcion('parada', 'Parar', [['vuelta', 'Al volver al primero'], ['nulo', 'Al encontrar un nulo']])] },
				girar: { titulo: 'Girar', campos: [veces], ayuda: 'Avanza el puntero, sin mover ningún nodo.' },
				josefo,
				vaciar
			},
			reglas: [daLaVuelta, punteroDentro],
			costes: [
				{ operacion: 'Insertar al inicio o al final', medio: '1', peor: '1', porque: 'El puntero al último da los dos extremos: él y su siguiente.' },
				{ operacion: 'Quitar el primero', medio: '1', peor: '1' },
				{ operacion: 'Quitar el último', medio: 'n', peor: 'n', porque: 'Hay que dar la vuelta para encontrar al penúltimo.' },
				{ operacion: 'Buscar o eliminar un valor', mejor: '1', medio: 'n', peor: 'n' },
				{ operacion: 'Girar un nodo', medio: '1', peor: '1' }
			],
			escenarios: [
				{ titulo: 'Al final y al inicio, por el mismo hueco', texto: 'Se cambian los mismos dos enlaces. Lo único distinto es si se mueve el puntero.', preparar: alFinal(12, 25, 40), mostrar: [...alFinal(31), ['insertarInicio', { valor: 8 }]], muestra: ['insertar.cierra', 'insertar.mueve', 'insertar.noMueve'] },
				{ titulo: 'El primer nodo se señala a sí mismo', texto: 'De vacía a un nodo, y de un nodo a dos.', mostrar: alFinal(7, 9), muestra: ['insertar.aSiMismo', 'insertar.unico'] },
				{ titulo: 'Una vuelta justa y otra sin fin', texto: 'Primero se para al volver al principio. Después, esperando un nulo que no llega.', preparar: alFinal(3, 14, 15, 9), mostrar: [['recorrer', { parada: 'vuelta' }], ['recorrer', { parada: 'nulo' }]], muestra: ['recorrer.vuelta', 'sinFin.corta'] },
				{ titulo: 'Josefo: siete en corro, de dos en dos', texto: 'Se cuenta hasta 2 y quien lo dice, sale. ¿Quién queda?', preparar: alFinal(1, 2, 3, 4, 5, 6, 7), mostrar: [['josefo', { salto: 2 }]], muestra: ['josefo.toca', 'josefo.ronda', 'josefo.fin'] },
				{ titulo: 'Quitar el último cuesta una vuelta', texto: 'Está a un paso, pero falta saber quién lo señala.', preparar: alFinal(5, 8, 13, 21), mostrar: [['eliminarFinal', {}]], muestra: ['eliminar.faltaPenultimo', 'eliminar.mudaPuntero'] },
				{ titulo: 'Turnos entre cuatro', texto: 'Avanzar el puntero pasa el turno. Tras cuatro avances le vuelve a tocar al que empezó.', preparar: alFinal(1, 2, 3, 4), mostrar: [['girar', { veces: 4 }]], muestra: ['girar.avanza', 'girar.fin'] }
			],
			retos: [
				{
					titulo: 'Que se salve el 4', texto: 'Siete en corro. Elige hasta cuánto contar para que el último en quedar sea el 4.', preparar: alFinal(1, 2, 3, 4, 5, 6, 7), limite: 1,
					pista: 'Con 2 se salva el 7. Prueba a contar un poco más.', solucion: [['josefo', { salto: 3 }]],
					logrado: ({ modelo, claves }) => claves.includes('josefo.fin') && modelo.primero.v === 4
				},
				{
					titulo: 'Otro último sin tocar enlaces', texto: 'Consigue que el último sea el 30 con una sola operación y sin cambiar ni un enlace.', preparar: alFinal(10, 20, 30, 40), limite: 1,
					pista: 'Ser el último solo depende de dónde está el puntero.', solucion: [['girar', { veces: 3 }]],
					logrado: ({ modelo, operaciones }) => operaciones.every(o => o === 'girar') && modelo.ultimo.v === 30
				}
			],
			casosLimite: [
				[['vaciar', {}], ['eliminarFinal', {}], ['eliminarInicio', {}], ['eliminar', { valor: 4 }], ['buscar', { valor: 4 }], ['recorrer', { parada: 'nulo' }], ['girar', { veces: 2 }], ['josefo', { salto: 3 }]],
				[...alFinal(4), ['girar', { veces: 2 }], ['josefo', { salto: 3 }], ['recorrer', { parada: 'vuelta' }], ['recorrer', { parada: 'nulo' }], ['eliminarFinal', {}]],
				[...alFinal(4), ['eliminar', { valor: 4 }], ...alFinal(5), ['eliminarInicio', {}]],
				[...alFinal(...Array.from({ length: 13 }, (_, i) => i)), ['josefo', { salto: 9 }]],
				[...alFinal(6, 6, 6, 6), ['josefo', { salto: 1 }]]
			]
		},
		doble: {
			titulo: 'Doble',
			estados: SIN_ERROR,
			resumen: 'Cada nodo conoce a sus dos vecinos, y hay un puntero al primero.',
			modelo: CircularDoble,
			dibujar: dibujarAnillo,
			operaciones: {
				...insertarYQuitar,
				recorrer: { titulo: 'Recorrer', campos: [sentido] },
				girar: { titulo: 'Girar', campos: [veces, sentido], ayuda: 'Mueve el puntero, sin mover ningún nodo.' },
				josefo,
				vaciar
			},
			reglas: [vecinosDeAcuerdo, daLaVuelta, punteroDentro],
			costes: [
				{ operacion: 'Insertar al inicio o al final', medio: '1', peor: '1' },
				{ operacion: 'Quitar el primero o el último', medio: '1', peor: '1', porque: 'El último es el anterior del primero, y conoce a su propio anterior.' },
				{ operacion: 'Buscar o eliminar un valor', mejor: '1', medio: 'n', peor: 'n' },
				{ operacion: 'Girar un nodo en cualquier sentido', medio: '1', peor: '1' }
			],
			escenarios: [
				{ titulo: 'Los cuatro enlaces', texto: 'Entrar en el anillo cambia dos enlaces propios y dos de los vecinos.', preparar: alFinal(12, 25, 40), mostrar: alFinal(31), muestra: ['cuatro.suAnterior', 'cuatro.vecinoIzquierdo', 'insertar.noMueve'] },
				{ titulo: 'Quitar el último sin dar la vuelta', texto: 'Lo que en la simple costaba un recorrido, aquí es un salto hacia atrás.', preparar: alFinal(5, 8, 13, 21), mostrar: [['eliminarFinal', {}]], muestra: ['eliminar.ultimoDirecto', 'eliminar.saltaIzquierda'] },
				{ titulo: 'De dos nodos a uno', texto: 'El que queda es su propio siguiente y su propio anterior.', preparar: alFinal(6, 17), mostrar: [['eliminarInicio', {}], ['eliminarInicio', {}]], muestra: ['eliminar.saltaDerecha', 'eliminar.mudaPuntero', 'eliminar.solo'] },
				{ titulo: 'Girar hacia atrás', texto: 'En la simple, para retroceder dos nodos de cinco habría que avanzar tres.', preparar: alFinal(1, 2, 3, 4, 5), mostrar: [['girar', { veces: 2, sentido: 'atras' }]], muestra: ['girar.retrocede', 'girar.fin'] },
				{ titulo: 'Josefo de tres en tres', texto: 'Ocho en corro. Cuando sale uno, sus dos vecinos se dan la mano.', preparar: alFinal(1, 2, 3, 4, 5, 6, 7, 8), mostrar: [['josefo', { salto: 3 }]], muestra: ['josefo.saleDoble', 'josefo.mudaPuntero', 'josefo.fin'] }
			],
			retos: [
				{
					titulo: 'Por el camino corto', texto: 'Haz que el primero sea el 7 en una sola operación y moviendo el puntero solo dos veces.', preparar: alFinal(1, 2, 3, 4, 5, 6, 7, 8), limite: 1,
					pista: 'Por delante está a seis saltos.', solucion: [['girar', { veces: 2, sentido: 'atras' }]],
					logrado: ({ modelo, pasos }) => modelo.primero?.v === 7 && modelo.tamano === 8 && pasos.at(-1).cuenta.saltos === 2
				}
			],
			casosLimite: [
				[['vaciar', {}], ['eliminarFinal', {}], ['eliminarInicio', {}], ['eliminar', { valor: 4 }], ['recorrer', { sentido: 'atras' }], ['girar', { veces: 2, sentido: 'atras' }], ['josefo', { salto: 3 }]],
				[...alFinal(4), ['girar', { veces: 2, sentido: 'atras' }], ['josefo', { salto: 3 }], ['recorrer', { sentido: 'atras' }], ['eliminarFinal', {}]],
				[...alFinal(...Array.from({ length: 13 }, (_, i) => i)), ['josefo', { salto: 9 }]]
			]
		},
		centinela: {
			titulo: 'Con centinela',
			estados: SIN_ERROR,
			resumen: 'Un nodo sin dato que nunca se quita: se acabaron los casos especiales.',
			modelo: CircularCentinela,
			dibujar: dibujarAnillo,
			operaciones: { ...insertarYQuitar, recorrer: { titulo: 'Recorrer', campos: [sentido] }, vaciar },
			reglas: [
				vecinosDeAcuerdo,
				daLaVuelta,
				{ texto: 'El centinela está siempre en el anillo, aunque no haya ningún dato.', revisar: m => m.circulo.includes(m.centinela) && m.centinela.sig !== null && m.centinela.ant !== null }
			],
			costes: [
				{ operacion: 'Insertar al inicio o al final', medio: '1', peor: '1' },
				{ operacion: 'Quitar el primero o el último', medio: '1', peor: '1' },
				{ operacion: 'Buscar o eliminar un valor', mejor: '1', medio: 'n', peor: 'n', porque: 'El centinela ahorra una pregunta en cada nodo, pero hay que mirar los mismos nodos.' }
			],
			escenarios: [
				{ titulo: 'De vacía a dos nodos, sin casos especiales', texto: 'El primero en llegar cambia los mismos cuatro enlaces que cualquier otro.', mostrar: alFinal(7, 20), muestra: ['cuatro.suAnterior', 'cuatro.vecinoIzquierdo'] },
				{ titulo: 'Quitar hasta vaciarla', texto: 'Tampoco el último que queda necesita un trato distinto.', preparar: alFinal(7, 20), mostrar: [['eliminarFinal', {}], ['eliminarFinal', {}], ['eliminarFinal', {}]], muestra: ['centinela.extremo', 'eliminar.saltaDerecha', 'centinela.vacia'] },
				{ titulo: 'Buscar algo que no está', texto: 'El valor buscado se deja en el centinela para no preguntar por el final.', preparar: alFinal(11, 4, 26), mostrar: [['buscar', { valor: 9 }]], muestra: ['centinela.clave', 'centinela.tope'] }
			],
			retos: [
				{
					titulo: 'Solo el centinela', texto: 'Deja la lista sin datos en tres operaciones, quitando siempre el de más atrás.', preparar: alFinal(3, 6, 9), limite: 3,
					pista: 'Al centinela se le puede preguntar por su anterior.', solucion: [['eliminarFinal', {}], ['eliminarFinal', {}], ['eliminarFinal', {}]],
					logrado: ({ modelo, operaciones }) => modelo.tamano === 0 && operaciones.length === 3 && operaciones.every(o => o === 'eliminarFinal')
				}
			],
			casosLimite: [
				[['vaciar', {}], ['buscar', { valor: 1 }], ['eliminar', { valor: 1 }], ['recorrer', { sentido: 'atras' }], ['eliminarInicio', {}]],
				alFinal(...Array.from({ length: 13 }, (_, i) => i))
			]
		}
	}
});
