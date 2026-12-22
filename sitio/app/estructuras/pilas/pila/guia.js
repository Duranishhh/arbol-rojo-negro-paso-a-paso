export default {
	idea: 'Solo se toca la parte de arriba: el último que entra es el primero que sale.',
	analogia: 'Como un montón de platos. Se pone uno encima de todos y se coge el de encima; para llegar al de abajo hay que quitar los demás.',
	partes: [
		['Cima', 'Señala el valor de más arriba, el último en entrar de los que siguen dentro. Es el único que se puede mirar o sacar.'],
		['Base', 'El sitio de abajo del todo. Quien está ahí entró antes que los demás y saldrá el último.'],
		['Apilar', 'Poner un valor encima de los demás. En inglés, «push».'],
		['Desapilar', 'Sacar el valor de la cima. En inglés, «pop».'],
		['Desbordamiento', 'Querer apilar cuando ya no cabe nadie más. En la estática pasa al llenarse el arreglo; en la dinámica, solo si se acaba la memoria.'],
		['Subdesbordamiento', 'Querer sacar un valor de una pila vacía.'],
		['Resto', 'Solo en la estática. Un valor que ya no está en la pila pero sigue escrito por encima de la cima; se dibuja en gris porque no cuenta.'],
		['Enlace', 'Solo en la dinámica. Lleva de cada nodo al que tiene debajo; el de la base es nulo.']
	],
	usos: [
		'Las llamadas de un programa: la última función que empezó es la primera que termina.',
		'Deshacer en un editor: se deshace siempre lo último que se hizo.',
		'Comprobar que cada paréntesis se cierra con el suyo.',
		'Salir de un laberinto volviendo sobre los propios pasos.'
	],
	evitar: [
		'Si hay que atender por orden de llegada: para eso está la cola.',
		'Si hay que buscar o cambiar valores de en medio: solo se llega rápido al de la cima.'
	],
	errores: [
		'Desapilar o mirar la cima sin comprobar antes si la pila está vacía.',
		'Guardar el valor antes de subir la cima: se escribe encima del que ya estaba.',
		'Mezclar dos acuerdos: que la cima marque el último valor, como aquí, o la primera casilla libre. Los dos valen, pero hay que elegir uno y no cambiarlo.',
		'En la dinámica, mover la cima antes de enlazar el nodo nuevo: se pierde todo lo que había debajo.',
		'En la dinámica, poner la cima al final de la lista. Para sacar un valor habría que recorrerla entera cada vez.'
	]
};
