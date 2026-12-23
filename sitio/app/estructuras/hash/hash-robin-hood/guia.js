export default {
	idea: 'Cada clave recuerda a cuántos pasos está de su casa. Si llega otra que viene de más lejos, le cede la casilla y sigue buscando.',
	analogia: 'Como en una sala de espera donde la silla es para quien viene de más lejos: si llega alguien que ha caminado más que tú, te levantas y buscas otra.',
	partes: [
		['Casa', 'La casilla natural de la clave: el resto de dividirla entre el número de casillas.'],
		['Pasos a casa', 'Las casillas que hay que avanzar desde la casa hasta donde está la clave. A 0 pasos, está en su casa.'],
		['Quitar el sitio', 'Solo puede hacerlo una clave que esté a más pasos que la que ocupa la casilla. Si empatan, no.'],
		['Retroceder', 'Al eliminar, las claves que siguen se acercan una casilla a su casa. Así no hacen falta marcas de borrado.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: '1', peor: 'n', porque: 'Los pasos están muy igualados, así que casi todas las búsquedas cuestan parecido. Si todas las claves tienen la misma casa, hay que mirarlas todas.' },
		{ operacion: 'Insertar', mejor: '1', medio: '1', peor: 'n', porque: 'Una sola clave puede hacer que se muevan varias.' },
		{ operacion: 'Eliminar', mejor: '1', medio: '1', peor: 'n', porque: 'Después de encontrarla, retroceden las que siguen hasta una vacía o una que esté en su casa.' }
	],
	memoria: 'el arreglo y, junto a cada clave, un número pequeño con sus pasos. También se pueden calcular cada vez a partir de la posición.',
	usos: [
		'Los diccionarios de Rust funcionaron así durante años, hasta 2019.',
		'Tablas que tienen que ir rápidas estando muy llenas.',
		'Cuando se pregunta a menudo por claves que no están: se sabe pronto.'
	],
	evitar: [
		'Si se inserta mucho y se busca poco: mover claves de sitio cuesta trabajo.',
		'Si otra parte del programa recuerda en qué casilla está una clave: puede cambiar en cualquier momento.'
	],
	errores: [
		'Quitar el sitio también cuando empatan: se mueven claves sin ganar nada.',
		'Olvidarse de actualizar los pasos de una clave que cambia de casilla.',
		'Buscar hasta una casilla vacía. Se acierta igual, pero se pierde la parada temprana.',
		'Creer que las claves quedan más cerca de media. La media no cambia; lo que mejora es el peor caso.',
		'Dejar vacía la casilla al eliminar, sin hacer retroceder a las que siguen: algunas dejan de encontrarse.'
	]
};
