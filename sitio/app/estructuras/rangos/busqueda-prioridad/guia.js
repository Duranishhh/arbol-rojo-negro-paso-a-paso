export default {
	idea: 'Un solo árbol con dos órdenes a la vez: de arriba abajo, por la altura de los puntos; de izquierda a derecha, por su x. Así responde de golpe a «entre estas dos x y por debajo de esta y».',
	analogia: 'Como un torneo por regiones en el que gana el precio más bajo. Si el más barato de una región ya se sale de tu presupuesto, no preguntas por ningún otro de esa región.',
	partes: [
		['Nodo', 'Un punto del plano. Es el más bajo de todos los de su rama, y está una sola vez en el árbol.'],
		['Pareja de números', 'La x y la y de ese punto.'],
		['Número en la caja', 'La x en la que se reparten los de debajo: los de la izquierda no pasan de ella y ninguno de los de la derecha tiene una x menor.'],
		['Raíz', 'El punto más bajo de todos. Ojo: abajo del todo en el plano, arriba del todo en el árbol.'],
		['Líneas del plano', 'La horizontal pasa por el punto de un nodo, con toda su rama por encima. La vertical es su reparto: deja a la izquierda la x que anota el nodo.'],
		['Zona de tres lados', 'Lo que se pide: un límite a la izquierda, otro a la derecha y otro arriba. Por abajo está abierta.']
	],
	costes: [
		{ operacion: 'Consultar una zona', mejor: '1', medio: 'log n + k', peor: 'log n + k', porque: 'La k son los puntos que salen. Se baja junto a los dos lados y, en las ramas que quedan entre ellos, solo se mira de más el primero que se pasa de alto. Si la raíz ya es demasiado alta, se acaba ahí.' },
		{ operacion: 'Construir', medio: 'n log n', peor: 'n log n', porque: 'En cada nivel se miran todos los puntos que quedan para buscar el más bajo de cada grupo.' }
	],
	memoria: 'un nodo por punto, sin copias. El árbol de rangos, en cambio, apunta cada punto una vez por nivel.',
	usos: [
		'Buscar con un tope: «hoteles entre los kilómetros 20 y 50 por menos de 80 euros».',
		'Saber qué intervalos contienen un instante: cada intervalo es un punto con su inicio y su final, y se piden los que empiezan antes y acaban después.',
		'Programas de geometría que barren un plano con una línea y guardan lo que esa línea va cortando.'
	],
	evitar: [
		'Si la zona tiene cuatro lados, con un límite también por abajo: ahí el orden de montículo no ayuda. Para eso está el árbol de rangos.',
		'Si se añaden y quitan puntos a menudo: este se construye de una vez. Hay versiones que lo admiten, pero son más delicadas.',
		'Si solo importa una coordenada: basta con una lista ordenada.'
	],
	errores: [
		'Confundirlo con el treap. Allí el propio nodo separa a sus hijos y la prioridad se sortea; aquí la y viene con el punto y se reparte por la mitad de los que quedan.',
		'Descartar una rama porque la x de su punto cae fuera. Eso solo descarta ese punto; la rama se descarta con la x del reparto.',
		'Seguir bajando cuando un punto es demasiado alto. Todo lo que cuelga de él lo es también.',
		'Olvidar los empates: dos puntos con la misma x pueden quedar uno a cada lado, así que hay que mirar los dos cuando el borde coincide con el reparto.'
	]
};
