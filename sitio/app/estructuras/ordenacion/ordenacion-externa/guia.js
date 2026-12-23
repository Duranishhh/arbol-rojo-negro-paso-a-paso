export default {
	idea: 'Para ordenar un archivo que no cabe en la memoria, se ordena a trozos y luego se mezclan los trozos leyendo solo el principio de cada uno.',
	analogia: 'Como ordenar mil exámenes en una mesa pequeña. Haces montones que quepan en la mesa y ordenas cada uno. Después miras solo la hoja de arriba de cada montón y vas cogiendo la que toca.',
	partes: [
		['Disco', 'Donde está el archivo. Cabe todo, pero cada lectura y cada escritura es muy lenta.'],
		['Memoria', 'Muy rápida, pero pequeña. Solo se puede comparar lo que está aquí.'],
		['Tramo', 'Un trozo del archivo que ya está ordenado por dentro. Cada uno lleva una letra.'],
		['Casilla de salida', 'El sitio de la memoria que se reserva para el valor que se va a escribir.'],
		['Vuelta', 'Pasar una vez por todo el archivo: leerlo, mezclar y escribirlo.'],
		['Hueco', 'Un valor que ya se ha leído se dibuja como una casilla vacía. En un disco real seguiría ahí hasta que se escribiera encima.']
	],
	costes: [
		{ operacion: 'Crear los tramos', medio: 'n', peor: 'n', porque: 'Cada valor se lee una vez y se escribe una vez.' },
		{ operacion: 'Una vuelta de mezcla', medio: 'n', peor: 'n', porque: 'Como mucho, otra lectura y otra escritura por valor, haya los tramos que haya.' },
		{ operacion: 'Ordenar el archivo', medio: 'n log n', peor: 'n log n', porque: 'Cada vuelta divide el número de tramos. En la práctica bastan una o dos vueltas, porque con mucha memoria se mezclan cientos de tramos a la vez. Por reemplazo, un archivo casi ordenado puede salir en un solo tramo y no necesitar ninguna.' }
	],
	memoria: 'fija y pequeña: la que haya. En el disco hace falta sitio para una segunda copia del archivo.',
	usos: [
		'Las bases de datos, cuando se pide una tabla enorme en orden.',
		'El programa que ordena archivos de texto en Linux: si no caben en la memoria, escribe trozos ordenados en archivos temporales y los mezcla.',
		'Repartir un trabajo entre muchos ordenadores: cada uno ordena su parte y al final se mezclan.'
	],
	evitar: ['Si todo cabe en la memoria. Una ordenación normal es más sencilla y no toca el disco.'],
	errores: [
		'Leer los tramos enteros para mezclarlos. Basta con tener en la memoria el primero que le queda a cada uno.',
		'Reponer el hueco con un valor de otro tramo. Tiene que venir del mismo que acaba de salir.',
		'Olvidar el sitio de la salida: con cuatro casillas se mezclan tres tramos, no cuatro.',
		'Medir el trabajo en comparaciones. Aquí manda el disco: lo que importa es cuántas vueltas se dan.',
		'Buscar el menor mirando siempre todos los tramos. Con tres da igual; con cientos se usa un montículo o un árbol de torneo, que recuerda quién iba ganando.'
	]
};
