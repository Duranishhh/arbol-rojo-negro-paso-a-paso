export default {
	idea: 'Una fila en la que se puede entrar y salir por los dos extremos, pero nunca por en medio.',
	analogia: 'Como un tren con una puerta en cada punta: se sube y se baja por delante o por detrás, y los del centro esperan a que se vacíe alguno de los lados.',
	partes: [
		['Frente', 'Señala al primero. Al entrar alguien por ahí se mueve hacia fuera; al salir, hacia dentro.'],
		['Final', 'Señala al último y se mueve igual, pero en el otro extremo.'],
		['Contador', 'Solo en el arreglo. Dice cuántos hay dentro, porque los punteros quedan igual con la bicola llena que con la bicola vacía.'],
		['Dos enlaces por nodo', 'Solo en la lista. El siguiente lleva hacia el final y el anterior, hacia el frente. Hacen falta los dos para quitar por cualquier lado sin recorrerla.'],
		['Entrada restringida', 'Se entra por un solo extremo y se sale por los dos.'],
		['Salida restringida', 'Se entra por los dos extremos y se sale por uno solo.']
	],
	usos: [
		'Hacer de pila o de cola con la misma estructura: si se entra y se sale por el mismo lado es una pila; si se sale por el otro, una cola.',
		'Repartir trabajo entre procesadores. Cada uno mete y saca sus tareas por el final, y el que se queda sin nada le quita a otro la más antigua, por el frente.',
		'Guardar las últimas acciones para deshacer: se deshace por un lado y, al llegar al límite, se olvida la más vieja por el otro.',
		'Comprobar si algo se lee igual al derecho y al revés, comparando los dos extremos.'
	],
	evitar: [
		'Si solo se usa un lado para cada cosa: una pila o una cola dicen mejor lo que se pretende.',
		'Si hay que buscar, o quitar a alguien de en medio: solo se llega rápido a los extremos.'
	],
	errores: [
		'Retroceder desde la posición 0 restando uno sin más: da −1. Hay que sumar la capacidad antes de calcular el resto.',
		'Montarla sobre una lista simple y creer que quitar por el final es inmediato: sin enlace al anterior hay que recorrerla entera.',
		'Confundir las dos restricciones. El nombre dice qué se limita: en la de entrada restringida se entra por un solo lado.',
		'Dejar sin anular el enlace del vecino al quitar un nodo: seguiría señalando a uno que ya no existe.',
		'Confundir en inglés «deque», que es esta estructura, con «dequeue», que es sacar de una cola.'
	]
};
