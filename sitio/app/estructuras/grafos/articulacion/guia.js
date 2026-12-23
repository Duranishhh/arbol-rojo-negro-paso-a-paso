export default {
	idea: 'Buscar los vértices y las aristas de los que depende que todo siga unido: si falla uno, el grafo se parte.',
	analogia: 'Como un pueblo al que solo se llega por una carretera. Si la cortan, se queda aislado. Si hay otra que da un rodeo, no pasa nada.',
	partes: [
		['Punto de articulación', 'Un vértice que, si falla, deja a otros sin camino entre ellos.'],
		['Puente', 'Una arista que, si falla, deja a sus dos puntas sin camino entre ellas. Nunca está en un ciclo.'],
		['Número de llegada', 'El orden en que el recorrido en profundidad llega a cada vértice. El 1 es el primero.'],
		['Alcance', 'El número más bajo al que se sabe volver desde un vértice: bajando lo que haga falta por el recorrido y dando después un solo salto por una arista a trazos.'],
		['Arista a trazos', 'La que lleva a un vértice al que ya se había llegado. El recorrido no la necesita, y por eso sirve de rodeo.'],
		['Rama', 'Todo lo que cuelga de un vértice al que se llegó desde el del principio. Entre dos ramas distintas nunca hay aristas.'],
		['Bloque', 'Un trozo del grafo, lo más grande posible, en el que ningún vértice es imprescindible. Los bloques se tocan justo en los puntos de articulación.']
	],
	costes: [
		{ operacion: 'Buscar todos los puntos débiles', medio: 'V + A', peor: 'V + A', porque: 'V es el número de vértices y A, el de aristas. Es un solo recorrido en profundidad: se llega una vez a cada vértice y se mira una vez cada arista.' },
		{ operacion: 'Probar qué pasa si falla uno', medio: 'V + A', peor: 'V + A', porque: 'Hay que recorrer lo que queda para ver si sigue unido. Hacerlo con todos, uno por uno, cuesta muchísimo más que buscarlos de una vez.' }
	],
	memoria: 'dos números por vértice y la pila del recorrido, donde esperan los que siguen a medias.',
	usos: [
		'Encontrar el punto único de fallo de una red de ordenadores o eléctrica: el equipo o el cable sin repuesto.',
		'Decidir dónde construir una carretera para que ningún pueblo dependa de una sola.',
		'Saber qué estación de metro no se puede cerrar sin partir la línea en dos.',
		'Dividir un grafo grande en bloques y resolver cada uno por separado.'
	],
	evitar: [
		'Si las aristas tienen un solo sentido. Estas reglas valen para grafos no dirigidos; con flechas, la pregunta parecida es la de las componentes fuertemente conexas.',
		'Si la red cambia sin parar: habría que repetir el recorrido después de cada cambio.'
	],
	errores: [
		'Juzgar al vértice del principio como a los demás. Desde sus ramas no se puede volver más atrás, así que saldría siempre señalado: solo es punto de articulación si de él salen dos ramas o más.',
		'Confundir las dos comparaciones. Volver justo hasta el vértice salva a la arista, pero no al vértice: si es él quien falla, llegar hasta él no sirve.',
		'Al encontrar una arista a trazos, apuntar el alcance del otro extremo en vez de su número. Se pierden puntos de articulación.',
		'Con dos aristas entre los mismos vértices, descartar las dos por llevar al vértice de donde se viene. Solo se descarta la que se usó para llegar: la otra es un rodeo.',
		'Creer que en un punto de articulación siempre hay un puente. Dos triángulos que comparten un vértice dependen de él, y no tienen ningún puente.',
		'Creer que las dos puntas de un puente son siempre puntos de articulación. Si a una no llega ninguna otra arista, quitarla no separa a nadie.'
	]
};
