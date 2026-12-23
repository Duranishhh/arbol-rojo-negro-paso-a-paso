export default {
	idea: 'Una lista que nunca se modifica: cada cambio crea otra versión, y las dos comparten los nodos que tienen en común.',
	analogia: 'Como varios ríos que desembocan en el mismo: cada uno tiene su nacimiento, pero del cruce en adelante es la misma agua y nadie la duplica.',
	partes: [
		['Nodo', 'Un valor y el enlace al siguiente. Se crea con los dos puestos y ya no cambia nunca.'],
		['Versión', 'Un nombre que señala al primer nodo: v0, v1, v2… Siguiendo los enlaces desde ahí se lee la lista entera, tal como era cuando se creó.'],
		['Final compartido', 'Varias versiones pueden llegar a los mismos nodos. No hay peligro, porque nadie los va a cambiar.'],
		['Color', 'En el dibujo, cada nodo lleva el color de la versión que lo creó. Si en una lista ves otro color, ese trozo es prestado.'],
		['Basura', 'Los nodos a los que ya no lleva ninguna versión.']
	],
	costes: [
		{ operacion: 'Añadir al inicio', medio: '1', peor: '1', porque: 'Un nodo que señala a la lista de antes.' },
		{ operacion: 'Quitar el primero', medio: '1', peor: '1', porque: 'La lista sin el primero ya está hecha: basta con señalar al segundo.' },
		{ operacion: 'Cambiar el de una posición', mejor: '1', medio: 'n', peor: 'n', porque: 'Se copian ese nodo y los que van delante. Cuanto más al principio, más barato.' },
		{ operacion: 'Añadir al final', medio: 'n', peor: 'n', porque: 'Se copia todo: no hay nada que compartir.' },
		{ operacion: 'Unir dos listas', medio: 'n', peor: 'n', porque: 'Se copia la de delante (la n es su largo) y se comparte la de detrás, por larga que sea.' },
		{ operacion: 'Volver a una versión antigua', medio: '1', peor: '1', porque: 'Nunca se fue: solo hay que mirar desde su nombre.' }
	],
	memoria: 'cada versión nueva solo ocupa los nodos que ha tenido que crear.',
	usos: [
		'La lista de siempre en Haskell, Scala o Clojure: allí las listas son así. En Lisp, de donde viene la idea, también comparten el final.',
		'Deshacer sin apuntar qué se hizo: basta con guardar el nombre de cada versión.',
		'Varias tareas leyendo la lista a la vez: como nadie cambia nada, no hace falta esperar turno.',
		'Probar varios caminos desde un mismo punto, como en un juego o al buscar una solución.',
		'Como pieza de otras: con dos listas de estas, una para entrar y otra para salir, se hace una cola que tampoco cambia nunca.'
	],
	evitar: [
		'Si se añade o se cambia sobre todo por el final: cada vez se copia la lista entera, o casi.',
		'Si hace falta saltar a una posición cualquiera: hay que recorrerla, como en toda lista enlazada.',
		'Si las versiones antiguas no interesan: una lista normal hace lo mismo sin crear nodos de más.'
	],
	errores: [
		'Creer que cada versión es una copia completa. Solo son nuevos el nodo que cambia y los que van delante; el resto se comparte.',
		'Cambiar un nodo «porque es solo un enlace». Ese nodo puede estar en otras cinco versiones, y cambiarían todas.',
		'Confundirla con guardar en disco. Aquí «persistente» quiere decir que las versiones antiguas persisten, no que los datos aguanten un apagón.',
		'Borrar el primer nodo al quitarlo. Otra versión puede empezar en él.',
		'Usarla sin nadie que recoja la basura. Si no hay recolector, hay que contar cuántos señalan a cada nodo para saber cuándo sobra.'
	]
};
