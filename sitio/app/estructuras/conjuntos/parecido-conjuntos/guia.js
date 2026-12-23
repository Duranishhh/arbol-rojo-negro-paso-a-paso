export default {
	idea: 'Resume cada conjunto en unos pocos números, su firma. Mirando en cuántos coinciden dos firmas se estima cuánto se parecen los conjuntos.',
	analogia: 'Como comparar dos equipos sin leer las listas de jugadores. Se sortea un orden entre todos y cada equipo dice quién de los suyos ha salido antes. Si dicen el mismo nombre, es que lo comparten. Repitiendo el sorteo muchas veces, cuanto más coincidan, más jugadores tienen en común.',
	partes: [
		['Conjunto', 'Las palabras de un documento, sin repetir y sin orden.'],
		['Parecido', 'Palabras que están en los dos conjuntos, divididas entre todas las distintas. Se llama índice de Jaccard: 0 % es nada en común y 100 %, iguales.'],
		['Baraja', 'Un orden al azar de todas las palabras posibles, el mismo para los dos conjuntos. En los libros se llama permutación.'],
		['Puesto', 'El lugar en el que sale una palabra en una baraja.'],
		['Firma', 'Un número por baraja: el puesto más bajo entre las palabras del conjunto. De ahí el nombre inglés, MinHash.'],
		['Estimación', 'La parte de las barajas en las que las dos firmas tienen el mismo número.']
	],
	costes: [
		{ operacion: 'Construir una firma', medio: 'n', peor: 'n', porque: 'Con un número fijo de barajas, cada palabra se mira una vez por baraja.' },
		{ operacion: 'Comparar dos firmas', medio: '1', peor: '1', porque: 'Tantas comparaciones como barajas, tengan los conjuntos las palabras que tengan.' },
		{ operacion: 'Añadir una palabra', medio: '1', peor: '1', porque: 'Su puesto se compara con el apuntado en cada baraja.' },
		{ operacion: 'Quitar una palabra', mejor: '1', medio: 'n', peor: 'n', porque: 'Si su puesto era el apuntado, hay que volver a mirar las que quedan. Para eso hay que haber guardado las palabras.' }
	],
	memoria: 'un número por baraja y conjunto. Con 256 barajas y 4 bytes por número, 1 kB por documento, sea corto o largo.',
	usos: [
		'Los buscadores, para encontrar páginas casi repetidas. Con esta idea se compararon millones de páginas en AltaVista.',
		'Comparar genomas: cada uno se trocea en fragmentos cortos y se comparan las firmas.',
		'Limpiar grandes colecciones de textos, quitando los que son casi copias.',
		'Con millones de firmas, ni siquiera se comparan todas: se agrupan por trozos iguales de firma y solo se miran las que caen juntas.'
	],
	evitar: [
		'Si los conjuntos son pequeños: contar las palabras comunes es fácil y exacto.',
		'Si importa el orden o cuántas veces sale cada palabra. La firma no lo ve.',
		'Si hace falta el parecido exacto: la firma siempre es una estimación.'
	],
	errores: [
		'Confundirla con un hash de todo el documento. Ese cambia por completo con una sola letra; esta firma cambia poco si el conjunto cambia poco.',
		'Usar barajas distintas para cada conjunto. Entonces los números no se pueden comparar.',
		'Fiarse de una firma corta. Con 4 barajas es fácil desviarse 25 puntos.',
		'Creer que dos firmas iguales aseguran dos conjuntos iguales.',
		'Dividir las comunes entre las palabras de un solo conjunto, en vez de entre todas las distintas.'
	]
};
