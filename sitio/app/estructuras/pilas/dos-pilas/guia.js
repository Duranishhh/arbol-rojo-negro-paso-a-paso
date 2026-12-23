export default {
	idea: 'Dos pilas viven en el mismo arreglo. Cada una empieza por un extremo y crecen una hacia la otra, así que el hueco de en medio es de las dos.',
	analogia: 'Como dos personas que llenan la misma estantería, una desde la izquierda y otra desde la derecha. Nadie reparte los huecos: solo se acaban cuando se encuentran.',
	partes: [
		['Base de A', 'La primera casilla. Desde ahí, A crece hacia la derecha.'],
		['Base de B', 'La última casilla. Desde ahí, B crece hacia la izquierda, como una pila vista en un espejo.'],
		['Cimas', 'Una por pila. Señalan el valor que está encima, el primero que saldría. Con la pila vacía quedan justo fuera del arreglo.'],
		['Hueco', 'Las casillas que hay entre las dos cimas. En la variante por mitades hay uno en cada mitad.']
	],
	costes: [
		{ operacion: 'Apilar en cualquiera', medio: '1', peor: '1', porque: 'Se comprueba si cabe, se mueve una cima y se guarda. Los demás no se tocan.' },
		{ operacion: 'Desapilar de cualquiera', medio: '1', peor: '1' },
		{ operacion: 'Mirar una cima', medio: '1', peor: '1' },
		{ operacion: 'Saber si está lleno', medio: '1', peor: '1', porque: 'Si están enfrentadas, basta con ver si las dos cimas son vecinas. Por mitades, si la cima de esa pila ha llegado a la pared.' }
	],
	usos: [
		'Muchos programas reparten así su memoria: por un lado crecen las llamadas pendientes y por el otro, los datos que se van creando.',
		'Aparatos con muy poca memoria que necesitan dos pilas y no saben cuál crecerá más.'
	],
	evitar: [
		'Con tres pilas o más: solo hay dos extremos, y las de en medio habría que ir moviéndolas.',
		'Si las dos suelen llenarse a la vez: comparten sitio, no lo multiplican.'
	],
	errores: [
		'Creer que está lleno cuando las dos cimas marcan lo mismo. Entonces ya es tarde: una pila ha pisado a la otra. Hay que parar cuando son vecinas.',
		'Mover la cima de B hacia la derecha al apilar. B crece al revés: hacia la izquierda.',
		'Olvidar que la base de B es la última casilla, no la primera.',
		'Repartir el arreglo por la mitad «para que sea justo». Una pila puede quedarse sin sitio con la otra vacía.'
	]
};
