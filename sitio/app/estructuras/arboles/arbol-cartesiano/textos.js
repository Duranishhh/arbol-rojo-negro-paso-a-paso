const AL_LLEGAR = { t: 'Llega {nuevo} y arriba de la pila está {cima}. ¿Qué toca?', opciones: ['{cima} sale de la pila', '{nuevo} cuelga a la derecha de {cima}'] };
const AL_SUBIR = { t: 'Ahora arriba de la pila está {cima}. ¿Qué toca con {nuevo}?', opciones: ['También sale {cima}', 'Parar: {nuevo} va debajo de {cima}'] };
const AL_BUSCAR = { t: 'Estamos en {nodo}, que viene de la posición {posicion}. El tramo {tramo}. ¿Qué toca?', opciones: ['Es la respuesta', 'Seguir por su izquierda', 'Seguir por su derecha'] };

export default {
	'vacio': { t: 'El árbol está vacío: no hay ningún valor que comparar.' },
	'vaciar': { t: 'Se quitan los valores y el árbol. Todo queda listo para empezar.' },
	'lleno': { t: 'El dibujo admite {maximo} valores. Vacíalo o construye otro para seguir.' },

	// ---- Construir ----------------------------------------------------------------
	'construir.valores': {
		t: '{cuantos|Aquí está el único valor. Lo meteremos en el árbol|Aquí están los valores, en fila. Los iremos metiendo en el árbol de izquierda a derecha, sin cambiarlos de orden}.',
		porque: 'Se buscan dos cosas a la vez: que el menor quede arriba, como en un montículo, y que cada nodo siga debajo de su casilla.'
	},
	'primero': {
		t: 'El primer valor, {nuevo}, es la raíz. Entra también en la pila, que guardará siempre la rama derecha del árbol.',
		porque: 'La rama derecha es la raíz, su hijo derecho, el hijo derecho de este y así hasta el final. Lo que llega nuevo va siempre a la derecha de todo, así que solo puede tocar esa rama.'
	},
	'directo': {
		t: 'Llega {nuevo}. Arriba de la pila está {cima}, que es menor: puede quedar por encima. {nuevo} cuelga a su derecha y entra en la pila.',
		caso: 'No sale nadie', pregunta: AL_LLEGAR
	},
	'empate': {
		t: 'Llega otro {nuevo}, igual que el de arriba de la pila. En un empate manda el que estaba antes: el nuevo cuelga a su derecha y entra en la pila.',
		caso: 'Empate', porque: 'Hace falta una regla fija. Sin ella, la misma fila de valores podría dar árboles distintos.',
		pregunta: { t: 'Llega otro {nuevo}, igual que el de arriba de la pila. ¿Qué toca?', opciones: ['El antiguo sale de la pila', 'El nuevo cuelga a la derecha del antiguo'] }
	},
	'saca': {
		t: 'Llega {nuevo}. Arriba de la pila está {cima}, que es mayor y no puede quedar por encima: sale de la pila.',
		caso: 'Salen los mayores', pregunta: AL_LLEGAR,
		porque: 'Los que salen no vuelven a entrar. A partir de ahora tienen a su derecha a uno menor, así que ya no están en la rama derecha.'
	},
	'sacaOtro': { t: 'Ahora arriba está {cima}, que también es mayor que {nuevo}: tampoco puede quedar por encima, así que sale.', caso: 'Salen los mayores', pregunta: AL_SUBIR },
	'para': { t: 'Ahora arriba está {cima}, que no es mayor que {nuevo}: puede quedarse por encima. Ya no sale nadie más.', caso: 'Salen los mayores', pregunta: AL_SUBIR },
	'izquierda': {
		t: '{salidos|El que ha salido|El último en salir}, {ultimo}, pasa a ser el hijo izquierdo de {nuevo}, con todo lo que cuelgue de él.',
		caso: 'Salen los mayores',
		porque: '{salidos|El que ha salido es mayor|Los que han salido son mayores} que {nuevo} y {salidos|estaba|estaban} antes en la fila: {salidos|le|les} toca debajo y a la izquierda. {salidos|Lo que ya colgaba de él no cambia|Con enganchar al último basta, porque los demás cuelgan de él}.',
		pregunta: { t: 'Los que han salido van a la izquierda de {nuevo}. ¿Cuál hay que enganchar?', opciones: ['{primero}, el primero en salir', '{ultimo}, el último en salir'] }
	},
	'hueco': { t: 'Y {cima} cambia su hijo derecho: ya no es {ultimo}, sino {nuevo}, que entra en la pila.', caso: 'Salen los mayores' },
	'raizNueva': { t: 'La pila se ha vaciado: ninguno de los anteriores puede quedar por encima de {nuevo}. Es la nueva raíz y entra en la pila.', caso: 'Nueva raíz' },
	'construir.fin': {
		t: 'Árbol terminado. Arriba está el menor, {raiz}{cuantos|, que es el único|, y leído de izquierda a derecha da los valores tal como venían}.',
		porque: 'Cada valor entra en la pila una sola vez y sale, como mucho, otra. Aquí, entradas: {cuantos}; salidas: {salidas}. Por eso construirlo es tan barato.'
	},

	// ---- El menor de un tramo -----------------------------------------------------
	'minimo.pedido': {
		t: '¿Cuál es el menor entre las posiciones {desde} y {hasta}? Bajaremos desde la raíz hasta el primer nodo que caiga dentro de la franja.',
		porque: 'Los nodos están ordenados por posición, así que siempre se sabe hacia qué lado queda el tramo.'
	},
	'minimo.una': {
		t: 'El tramo es solo la posición {desde}. Bajaremos desde la raíz hasta el nodo que viene de ella.',
		porque: 'Los nodos están ordenados por posición, así que siempre se sabe hacia qué lado queda la que buscamos.'
	},
	'minimo.izq': {
		t: '{nodo} viene de la posición {posicion}, a la derecha del tramo. Él y todo lo de su derecha quedan fuera: seguimos por la izquierda.', pregunta: AL_BUSCAR
	},
	'minimo.der': {
		t: '{nodo} viene de la posición {posicion}, a la izquierda del tramo. Él y todo lo de su izquierda quedan fuera: seguimos por la derecha.', pregunta: AL_BUSCAR
	},
	'minimo.fin': {
		t: '{nodo} viene de la posición {posicion}, dentro del tramo. {cuantos|No hay nadie más en él, así que es el menor|Es el menor: todos los demás del tramo cuelgan de él}.', pregunta: AL_BUSCAR,
		porque: '{cuantos|Con una sola posición no hay nada que comparar: basta con llegar a su nodo|Es el último nodo por el que pasan los caminos hacia los dos extremos del tramo: su ancestro común más bajo. Y nadie es menor que el nodo del que cuelga}.'
	}
};
