export default {
	idea: 'Un torneo por eliminatorias: cuando el campeón se va, solo hay que repetir los partidos que él jugó.',
	analogia: 'Como el cuadro de un torneo de tenis pegado en la pared: si el ganador se retira, no se empieza de cero, se rehace solo su línea.',
	partes: [
		['Hojas', 'A la izquierda. En cada una está el primero que espera en su lista.'],
		['Nodos', 'Uno por partido. En un árbol de ganadores guardan al que ganó; en uno de perdedores, al que perdió.'],
		['Campeón', 'El menor de todos. En el árbol de ganadores está en la raíz, que es la final; en el de perdedores tiene su propia casilla.'],
		['Letras', 'Dicen de qué lista viene cada uno. Sin ellas no se sabría a qué lista pedir el relevo.'],
		['Infinito (∞)', 'Un valor mayor que cualquiera. Ocupa el sitio de las listas agotadas y pierde siempre.']
	],
	costes: [
		{ operacion: 'Jugar el torneo inicial', medio: 'n', peor: 'n', porque: 'Aquí n es el número de listas. Cada partido elimina a uno, así que hacen falta tantos partidos como listas, menos uno.' },
		{ operacion: 'Saber quién es el campeón', medio: '1', peor: '1' },
		{ operacion: 'Sacar al campeón', medio: 'log n', peor: 'log n', porque: 'Un partido por ronda. Con ocho listas son tres comparaciones; un montículo de ocho puede necesitar casi el doble. Mezclarlo todo cuesta eso mismo por cada valor que sale.' }
	],
	memoria: 'Un nodo por partido y una hoja por lista. Las listas pueden ser enormes y estar en disco: basta con tener a mano el primero de cada una.',
	usos: [
		'Mezclar muchos ficheros ya ordenados en uno solo, cuando no caben todos en memoria.',
		'Ordenar en bases de datos: se ordena por trozos y después se mezclan.',
		'Juntar en una sola lista los mensajes de varias fuentes, por fecha.'
	],
	evitar: [
		'Una cola de prioridad en la que entran y salen valores sueltos: el número de hojas es fijo y conviene más un montículo.',
		'Mezclar solo dos listas: con comparar los dos primeros basta.'
	],
	errores: [
		'Volver a jugar el torneo entero después de cada salida. Los partidos del resto del árbol siguen valiendo.',
		'Poner en la hoja del campeón al siguiente mejor. Le toca al siguiente de su misma lista.',
		'En el árbol de perdedores, guardar en el nodo al que gana. Allí se queda el que pierde; el otro sigue adelante.',
		'Olvidar el ∞: una lista agotada tiene que seguir perdiendo sus partidos hasta que se acaben todas.'
	]
};
